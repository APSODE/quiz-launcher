#!/bin/sh
# 이 PC(x86_64)에서 이미지를 빌드해 서버로 보낸다. 서버에서 빌드하지 않으므로 1GB 서버도 안전하다.
# 사용: deploy/oracle/push-image.sh [ssh 호스트, 기본 oracle]
#
# 바뀐 층만 보낸다: 배포하는 동안만 서버에 작은 레지스트리(registry:2, 127.0.0.1 전용)를 띄우고
# SSH 터널로 docker push → 서버에서 docker pull. 코드만 바뀌면 수 MB 만 오간다.
# (첫 배포 · 의존성 · 베이스 이미지가 바뀐 배포는 그만큼 더 보낸다)
# 배포 직전 이미지는 quiz-launcher:prev 로 남는다 — 원복:
#   ssh oracle 'sudo docker tag quiz-launcher:prev quiz-launcher:local && cd /opt/quiz && sudo docker compose up -d'
set -eu
HOST=${1:-oracle}
PORT=5055                                   # 이 PC · 서버 모두 127.0.0.1 에서만
REG=localhost:$PORT/quiz-launcher:latest
cd "$(dirname "$0")/../.."

docker build -t quiz-launcher:local .

ssh "$HOST" "sudo docker rm -f quiz-registry >/dev/null 2>&1 || true
  sudo docker run -d --rm --name quiz-registry -p 127.0.0.1:$PORT:5000 \
    -e REGISTRY_STORAGE_DELETE_ENABLED=true -v /opt/quiz/registry:/var/lib/registry registry:2 >/dev/null"

TUNNEL_PID=
cleanup() {
  [ -n "$TUNNEL_PID" ] && kill "$TUNNEL_PID" 2>/dev/null || true
  ssh "$HOST" 'sudo docker stop quiz-registry >/dev/null 2>&1 || true'
}
trap cleanup EXIT INT TERM
ssh -N -o ExitOnForwardFailure=yes -L "127.0.0.1:$PORT:127.0.0.1:$PORT" "$HOST" &
TUNNEL_PID=$!
i=0; until curl -fs "http://127.0.0.1:$PORT/v2/" >/dev/null; do
  i=$((i + 1)); [ "$i" -gt 30 ] && { echo "레지스트리 터널 연결 실패" >&2; exit 1; }; sleep 1
done

docker tag quiz-launcher:local "$REG"
docker push -q "$REG" >/dev/null
docker rmi "$REG" >/dev/null

ssh "$HOST" "set -e
  sudo docker pull -q $REG >/dev/null
  if sudo docker image inspect quiz-launcher:local >/dev/null 2>&1; then sudo docker tag quiz-launcher:local quiz-launcher:prev; fi
  sudo docker tag $REG quiz-launcher:local   # $REG 태그는 남겨 둔다 — 다음 pull 이 이미 있는 층을 알아보게
  cd /opt/quiz && sudo docker compose up -d
  sudo docker image prune -f >/dev/null"

# 레지스트리를 멈추고, 태그가 떨어진 옛 층을 디스크에서 지운다
cleanup; trap - EXIT INT TERM
ssh "$HOST" 'sudo docker run --rm -v /opt/quiz/registry:/var/lib/registry registry:2 \
  bin/registry garbage-collect --delete-untagged /etc/docker/registry/config.yml >/dev/null'
echo "배포 완료: $HOST (원복용 quiz-launcher:prev)"
