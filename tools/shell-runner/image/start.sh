#!/bin/sh
# 컨테이너 1번 프로세스(root). 터미널 셸은 실행기가 docker exec 로 oss 계정에 따로 연다.
# 네트워크 없음(--network none)이라 docker 가 /etc/hosts 에 호스트 이름을 안 넣을 수 있다 → sudo 의 "unable to resolve host" 경고 방지
# 강의 예제(cp /etc/hosts …)와 같은 내용 · 권한으로 다시 쓴다
printf '127.0.0.1\tlocalhost\n127.0.1.1\tUbuntu\n\n# The following lines are desirable for IPv6 capable hosts\n::1     ip6-localhost ip6-loopback\nff02::1 ip6-allnodes\nff02::2 ip6-allrouters\n' > /etc/hosts 2>/dev/null
chmod 644 /etc/hosts 2>/dev/null
exec quiz-idle infinity    # sleep 복사본 — 이름이 sleep 이면 연습 문제(pkill sleep · pgrep -x sleep)에 걸린다
