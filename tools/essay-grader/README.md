# 서술형 AI 채점기 (집 PC)

서버(`apps/server/src/essay.ts`)의 채점 대기열에서 작업을 가져와 로컬 ollama 모델로 채점한다.
서버로 나가는 HTTPS 연결만 쓰므로 집 PC에 포트를 열 필요가 없다.

## 준비
1. ollama 컨테이너 (127.0.0.1 에만 열기 — ollama API 는 인증이 없다)

       docker run -d --name ollama --restart unless-stopped --gpus all \
         -p 127.0.0.1:11434:11434 -v ollama:/root/.ollama \
         -e OLLAMA_KEEP_ALIVE=10m ollama/ollama:latest
       docker exec ollama ollama pull gemma4:31b

2. 토큰: 서버 환경 변수 `ESSAY_GRADER_TOKEN` 과 같은 값을 `~/.config/essay-grader/token` 에 (권한 600)

## 실행 (컨테이너)

    docker run -d --name essay-grader --restart unless-stopped --network host --gpus all --pid=host \
      -v ~/.config/essay-grader/token:/token:ro -e TOKEN_FILE=/token \
      -v "$PWD/tools/essay-grader/relay.py:/relay.py:ro" python:3.13-slim python -u /relay.py

- 채점기가 꺼지거나 ollama 가 없으면 서버가 45초 안에 '채점기 꺼짐'으로 보고, 학생 화면의 서술형 문제가 흐려진다. 다시 켜지면 저절로 돌아온다.
- `--pid=host` 는 ollama 컨테이너의 프로세스를 보여 모델이 실제로 쓰는 VRAM 을 재기 위한 것이다(ollama `/api/ps` 의 size_vram 은 gemma4:31b 를 2.5GB 로 틀리게 알려 줌). 빼면 ollama 가 알려 준 값으로 보인다.
- `--gpus all` 은 그래픽카드 상태(사용률 · VRAM · 온도 · 전력 · 팬)를 재는 `nvidia-smi` 용이다. 채점기는 2초마다 재어 6초마다 서버(`/api/grader/gpu`)로 보내고, 관리자 → AI 채점 탭의 '그래픽카드' 패널에 1분~2시간 그래프로 나온다(서버 메모리에만 2시간, 재시작하면 비었다가 다시 쌓임). 빼도 채점은 그대로 된다.
- 최고 관리자는 관리자 → AI 채점 탭에서 채점을 끄고 켤 수 있다.
- 모델 · 지시문은 실험(`~/.local/share/quiz-tools/cpp-essay-test/`)에서 Opus 채점과 요소 30/31 일치한 설정(gemma4:31b, 온도 0, 생각 끔, JSON 형식 고정)이다.
