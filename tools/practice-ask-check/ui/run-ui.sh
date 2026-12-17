#!/bin/sh
# 실제 브라우저 키 입력 검사: naver-whale 헤드리스 + 개발자 프로토콜(Input.dispatchKeyEvent), 검사 스크립트는 도커 node 로 돌린다.
# 사용: tools/practice-ask-check/ui/run-ui.sh <플러그인 경로> <과목> <검사 스크립트(.cjs)> [창 크기 1280,900]
# 예:   tools/practice-ask-check/ui/run-ui.sh 플러그인/운영체제/10_디스크접근시간.js 운영체제 test-calc-keys.cjs
set -e
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$HERE/../../.." && pwd); TMP=$(mktemp -d)
cd "$REPO"
python3 "$HERE/serve.py" "$1" > "$TMP/port" 2>&1 &
SRV=$!
sleep 2; P=$(head -1 "$TMP/port")
SUBJ=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$2")
/usr/bin/naver-whale --headless=new --disable-gpu --no-first-run --user-data-dir="$TMP/prof" --remote-debugging-port=9333 --window-size="${4:-1280,900}" \
  "http://127.0.0.1:$P/tools/practice-ask-check/ui/ui.html?subject=$SUBJ" >/dev/null 2>&1 &
BR=$!
sleep 4
docker run --rm --network host -e SHOT_DIR=/shots -v "$HERE":/t -v "$TMP":/shots -w /t node:22 node "$3" 9333 || true
kill $BR $SRV 2>/dev/null; echo "(스크린샷: $TMP)"
