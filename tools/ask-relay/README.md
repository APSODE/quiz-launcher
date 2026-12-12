# AI에게 물어보기 연결 프로그램

퀴즈 서버에 쌓인 질문을 **집 PC가 가져가서** `agy-fam2` 컨테이너에 물어보고 답을 돌려보낸다. 서버 쪽 코드는 `apps/server/src/ask.ts`.

- 집 PC에 열린 포트가 없다. 나가는 연결만 쓴다(서술형 채점기 `tools/essay-grader` 와 같은 방식, 토큰과 프로그램은 별개).
- 기존 도구 `~/.local/bin/gemini-sum` 의 `ask()` 를 그대로 불러 쓴다. 계정 잠금(`~/.local/state/gemini-locks`)을 출제 도구와 같이 쓰므로 둘이 동시에 묻지 않는다.
- 다시 시도 · 쉬기 · 멈추기는 모두 서버가 정한다. 이 프로그램에는 상태가 없어 언제 꺼도 된다.

## 처음 설치

```bash
# 1) 토큰 만들기 (서술형 채점기 토큰과 다른 값)
mkdir -p ~/.config/ask-relay && (umask 077; openssl rand -hex 32 > ~/.config/ask-relay/token)
# 2) 같은 값을 운영 서버 환경 변수 ASK_RELAY_TOKEN 에 넣고 앱을 다시 띄운다
# 3) 프로그램을 레포 밖에 복사 (고치면 다시 복사하고 서비스를 다시 시작)
mkdir -p ~/.local/share/ask-relay && cp tools/ask-relay/relay.py ~/.local/share/ask-relay/
```

`~/.config/systemd/user/ask-relay.service`

```ini
[Unit]
Description=퀴즈 AI에게 물어보기 연결

[Service]
ExecStart=/usr/bin/python3 %h/.local/share/ask-relay/relay.py
Restart=always
RestartSec=10
# 끌 때 묻는 중인 질문은 끝내고 나간다
KillMode=mixed
TimeoutStopSec=300

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload && systemctl --user enable --now ask-relay
journalctl --user -u ask-relay -f     # 기록: 질문 번호 · 종료 코드 · 걸린 시간 · 글자 수만 남는다
```

## 장애 때 (서버가 정하는 것)

| 일어난 일 | 처리 |
| --- | --- |
| 거절 · 빈 답 · 오류 문장 · 중간에 끊김 · 너무 짧거나 김 · 한국어 아님 · 시간 초과 | 확장 사고로 한 번만 더. 그래도 안 되면 그 질문은 실패 |
| 잇따라 3번 실패 | 10분 쉼 → 한 건으로 시험 → 되면 정상, 안 되면 20 · 40 · 80 · 120분으로 늘림 |
| 사용 한도(종료 코드 4) | 다시 묻지 않고 1시간 쉼(안 풀리면 2 · 4 · 6시간) |
| 로그인 만료(2) · 차단(5) | 다시 묻지 않고 멈춤. 고친 뒤 관리자 → AI 질문 → '다시 켜기' |
| 집 PC가 꺼짐 | 45초 뒤 '꺼짐'. 맡은 질문은 90초 뒤 대기열로 돌아가고, 30분 넘게 기다린 질문은 정리 |

저장된 답은 이 프로그램이 꺼져 있어도 보인다.

## 시험

`test_faults.py` 는 가짜 `docker` 명령으로 위 장애를 흉내 내 프로그램 전체(gemini-sum 포함)를 돌려 본다. 실제 컨테이너 · 계정은 쓰지 않는다.

```bash
python3 tools/ask-relay/test_faults.py
```
