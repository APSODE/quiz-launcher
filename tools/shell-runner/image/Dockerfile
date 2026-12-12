# 리눅스 명령 연습용 우분투 (오픈소스소프트웨어 4·5장) — 실행기(runner.mjs)가 세션마다 gVisor 로 하나씩 띄운다.
# 강의 화면과 같게: 계정 oss · 호스트 이름 Ubuntu(실행기가 지정) · 한국어 메시지 · 서울 시간 · 색 있는 프롬프트
# 빌드: docker build -t quiz-oss-ubuntu:1 tools/shell-runner/image
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
# 최소 이미지가 지운 설명서(man) · 번역을 되살린다(unminimize = 일반 우분투 설치와 같게) — 강의 4장 p.29 `man ps`
RUN apt-get update \
 && apt-get install -y --no-install-recommends unminimize \
 && yes | unminimize \
 && apt-get install -y --no-install-recommends man-db manpages \
      sudo locales language-pack-ko tzdata bash-completion vim less procps psmisc file bc netbase adduser \
      passwd util-linux findutils grep sed gawk tar gzip bzip2 xz-utils tree nano ncurses-term \
 && locale-gen ko_KR.UTF-8 \
 && ln -sf /usr/share/zoneinfo/Asia/Seoul /etc/localtime && echo Asia/Seoul > /etc/timezone \
 && (userdel -r ubuntu 2>/dev/null || true) \
 && useradd -m -s /bin/bash -u 1000 -U oss \
 && usermod -aG adm,cdrom,sudo,dip,plugdev,users oss \
 && echo 'oss ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/oss && chmod 440 /etc/sudoers.d/oss \
 && su oss -c 'mkdir -p ~/Desktop ~/Documents ~/Downloads ~/Music ~/Pictures ~/Public ~/Templates ~/Videos ~/snap' \
 && rm -rf /var/lib/apt/lists/*
# 강의 예제 파일 (4장 p.10~11 · 18): /etc/services 가 netbase 로 들어 있다
ENV LANG=ko_KR.UTF-8 LANGUAGE=ko_KR:ko TZ=Asia/Seoul
COPY start.sh /usr/local/sbin/quiz-start
RUN chmod 755 /usr/local/sbin/quiz-start && cp /usr/bin/sleep /usr/local/sbin/quiz-idle
CMD ["/usr/local/sbin/quiz-start"]
