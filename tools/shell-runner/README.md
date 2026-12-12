# 리눅스 명령 연습 실행기 (집 PC)

오픈소스소프트웨어 플러그인 「리눅스 명령 완성 · 실행」(`플러그인/오픈소스소프트웨어/1_리눅스_명령.js`)과
「쉘 스크립트 작성 · 실행」(`2_쉘_스크립트.js`, `bc` 사용)의 진짜 우분투 터미널. 두 연습이 같은 세션(사람마다 하나)을 쓴다.

```
브라우저 ⇄ wss /api/shell/term ⇄ 서버(apps/server/src/shell.ts) ⇄ wss /api/shell/runner ⇄ runner.mjs ⇄ 도커 API ⇄ 사람별 컨테이너
```

- 실행기가 서버로 **나가는 연결만** 쓴다(집 PC에 열린 포트 없음). 토큰 = 서버 `SHELL_RUNNER_TOKEN`, 헤더 `X-Shell-Token`.
- 사람마다 컨테이너 하나. 문제를 넘기면 미리 띄워 둔 새 컨테이너로 바꿔 끼우고 준비 스크립트를 돌린다.
- 끊긴 뒤 5분 유예(같은 컨테이너로 다시 붙고 지난 출력 64KB를 다시 보여 줌) · 무입력 10분 · 최대 30분 → 지움. 동시 20명.
- 친 명령은 기록하지 않는다(서버 · 실행기 모두 세션 열기 · 닫기만 로그).

## 격리

| 항목 | 값 |
|---|---|
| 런타임 | **gVisor(`runsc-suid` = `runsc --allow-suid`)** — 컨테이너 안 root(sudo)는 가짜 커널 위의 root. 기본 runsc 는 setuid 를 막아 sudo 가 "effective uid is not 0" 으로 실패하므로 이 런타임을 따로 등록한다. gVisor 런타임이 없으면 실행기가 시작하지 않는다 |
| 네트워크 | 없음(`--network none`) — `apt install` 은 실패 |
| 자원 | 메모리 256MB(스왑 없음) · CPU 0.5 · 프로세스 128 · 열린 파일 1024 · 파일 크기 128MB |
| 권한 | `CAP_DROP ALL` 후 sudo · useradd · chown · kill 에 필요한 것만(CHOWN · DAC_OVERRIDE · FOWNER · FSETID · KILL · SETUID · SETGID · SETPCAP · AUDIT_WRITE) |
| 기타 | 호스트 폴더 마운트 없음 · 도커 소켓 연결 없음 · 로그 없음 · 끝나면 자동 삭제(`AutoRemove`) |

사용자가 친 글자는 터미널 스트림으로만 들어간다. 도커 API 요청(경로 · JSON)에는 절대 섞이지 않는다.
준비 · 검사 스크립트(플러그인이 보냄)는 **그 사람 컨테이너 안**의 bash 인자로만 넘기므로 터미널에 직접 치는 것과 같은 권한이다.

실행기 컨테이너는 도커 소켓을 쓰므로 호스트 root 와 같은 권한이다 — 코드는 정해진 동작(컨테이너 만들기 · exec · 지우기)만 한다.

## 준비 (한 번)

1. **gVisor 설치** (호스트 sudo 필요) — <https://gvisor.dev/docs/user_guide/install/>

       sudo apt-get install -y apt-transport-https ca-certificates curl gnupg
       curl -fsSL https://gvisor.dev/archive.key | sudo gpg --dearmor -o /usr/share/keyrings/gvisor-archive-keyring.gpg
       echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/gvisor-archive-keyring.gpg] https://storage.googleapis.com/gvisor/releases release main" | sudo tee /etc/apt/sources.list.d/gvisor.list
       sudo apt-get update && sudo apt-get install -y runsc
       sudo runsc install          # /etc/docker/daemon.json 에 runtimes.runsc 추가 (기존 nvidia 런타임은 그대로)
       # sudo 용 런타임 추가: daemon.json 의 runtimes 에
       #   "runsc-suid": { "path": "/usr/bin/runsc", "runtimeArgs": ["--allow-suid"] }
       sudo systemctl reload docker    # 재시작이 아니라 설정 다시 읽기 → 다른 컨테이너는 멈추지 않는다

   확인: `docker run --rm --runtime=runsc-suid --network none quiz-oss-ubuntu:1 runuser -u oss -- sudo -n id` → uid=0(root)

2. **이미지**

       docker build -t quiz-oss-ubuntu:1 tools/shell-runner/image     # 연습용 우분투 24.04 (약 370MB)
       docker build -t quiz-shell-runner:1 tools/shell-runner          # 실행기

3. **토큰**: 서버 `.env` 의 `SHELL_RUNNER_TOKEN` 과 같은 값을 `~/.config/shell-runner/token` 에 (권한 600)

## 실행

    docker run -d --name shell-runner --restart unless-stopped \
      -v /var/run/docker.sock:/var/run/docker.sock \
      -v ~/.config/shell-runner/token:/token:ro -e TOKEN_FILE=/token \
      quiz-shell-runner:1

환경 변수(기본값): `SHELL_SERVER`(쉼표로 여러 개, 앞에서부터 시도: ws://100.82.127.35:8788/api/shell/runner → wss://quiz.apsode.co.kr/api/shell/runner) · `SHELL_MAX`(20) · `SHELL_POOL`(3, 미리 띄울 컨테이너)
· `SHELL_GRACE_S`(300) · `SHELL_IDLE_S`(600) · `SHELL_LIFE_S`(1800) · `SHELL_MEM_MB`(256) · `SHELL_CPUS`(0.5) · `SHELL_PIDS`(128)
· `SHELL_INSTANCE`(main — 시작할 때 이 이름의 남은 컨테이너만 정리, 시험용 실행기는 다른 이름으로) · `SHELL_IMAGE`(quiz-oss-ubuntu:1) · `SHELL_RUNTIME`(runsc-suid).

- 실행기가 꺼지면 학생 화면에 '실행 서버 꺼짐'이 뜨고 빈칸은 글자 비교로 채점된다. 다시 켜지면 10초 안에 저절로 연결된다.
- 시작할 때 지난 실행에서 남은 컨테이너(`label quiz-shell=1`)를 지운다.
- 시험용으로만 `SHELL_RUNTIME=runc SHELL_ALLOW_RUNC=1` (gVisor 없이) — 친구들에게 열지 말 것.

## 문항 확인

문항(`LX_Q`)을 고치면 `check-questions.mjs`(사용법은 파일 머리말)로 모든 문항을 실제 컨테이너에서 정답 · 다른 정답 · 틀린 답으로 돌려 보는 것이 좋다(2026-12-11 runc 로 195회 전부 일치).
gVisor 로 바꾼 뒤에도 한 번 더 돌린다(`/proc/<pid>/cwd` · `df` 처럼 커널 흉내에 기대는 검사가 있음).

쉘 스크립트 문항(`SHP_Q`)은 `check-scripts.mjs`(사용법은 파일 머리말)로 확인한다(2026-12-12 gVisor 로 374회 전부 일치).

## Tailscale 직결 (키 입력 반응)

Cloudflare 접속 지점이 도쿄라, 실행기가 Cloudflare 로 붙으면 키 하나가 도쿄를 두 번 왕복한다(약 0.2~0.3초).
오라클에서 Tailscale 안에만 앱 포트를 열어 실행기가 직결한다(약 0.1초):

    ssh oracle 'sudo tailscale serve --bg --tcp 8788 tcp://127.0.0.1:8080'   # 끄기: sudo tailscale serve --tcp 8788 off

실행기는 직결 주소가 안 되면 자동으로 Cloudflare 주소로 붙는다. 직결이 다시 열려도 저절로 갈아타지 않으므로 `docker restart shell-runner`.
