// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"4장","title":"4장 Linux 명령 1 OX 13문제","topic":"Linux 명령 1","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4hsl5tsn","category":"디렉터리 구조","question":"리눅스 디렉터리 `usr`에는 기본 실행 파일·라이브러리·헤더 파일이 저장된다.","answer":true,"explanation":"`usr`(Unix System Resource)는 기본 실행 파일, 라이브러리, 헤더 파일을 저장하는 디렉터리이다. [p.4]","source":"4장 [p.4]","difficulty":"기초"},
  {"id":"umxdb4hsm15x1","category":"디렉터리 구조","question":"리눅스 디렉터리 `sys`는 FTP·Web 등 시스템이 제공하는 서비스의 데이터를 저장한다.","answer":false,"explanation":"FTP·Web 등 서비스 데이터는 `srv`에 저장하며, `sys`는 커널 관련 파일을 저장한다. [p.4]","source":"4장 [p.4]","difficulty":"표준"},
  {"id":"umxdb4hsnupz3","category":"디렉터리 구조","question":"리눅스 디렉터리 `dev`에는 장치 파일이 저장된다.","answer":true,"explanation":"`dev`는 하드디스크나 키보드 같은 각종 장치를 취급하는 장치 파일을 저장하는 디렉터리이다. [p.4]","source":"4장 [p.4]","difficulty":"기초"},
  {"id":"umxdb4hso7v5w","category":"경로","question":"현재 작업 디렉터리가 `/home/user`일 때 상대 경로 `../../etc/init.d/`는 절대 경로 `/etc/init.d/`와 같은 디렉터리를 가리킨다.","answer":true,"explanation":"`/home/user`에서 `..` 두 번이면 루트(`/`)에 도달하므로 `/etc/init.d/`가 된다; 상대 경로는 현재 디렉터리를 기준으로 해석한다. [p.5]","source":"4장 [p.5]","difficulty":"표준"},
  {"id":"umxdb4hsp4xha","category":"경로","question":"절대 경로명 `/bin/ls`는 현재 작업 디렉터리가 바뀌면 가리키는 파일도 달라진다.","answer":false,"explanation":"절대 경로명은 항상 루트(`/`)부터 시작하므로 현재 위치와 무관하게 같은 파일을 가리키며, 위치에 따라 달라지는 것은 상대 경로명이다. [p.5]","source":"4장 [p.5]","difficulty":"표준"},
  {"id":"umxdb4hsqsiuh","category":"find","question":"`find` 명령의 `-exec`와 `-ok`는 모두 실행할 명령 뒤에 `{} \\;`를 붙여야 한다.","answer":true,"explanation":"`-exec 명령 {} \\;`(바로 실행)와 `-ok 명령 {} \\;`(확인 후 실행) 모두 `{} \\;`가 필수이다. [p.18]","source":"4장 [p.18]","difficulty":"기초"},
  {"id":"umxdb4hsr2ucl","category":"find","question":"`find / -user user1`은 파일 이름이 user1인 파일을 찾는다.","answer":false,"explanation":"`find`의 `-user`는 소유자를 조건으로 찾는 옵션이고, 파일명으로 찾는 조건은 `-name`이다. [p.18]","source":"4장 [p.18]","difficulty":"표준"},
  {"id":"umxdb4hssao1m","category":"pgrep·grep","question":"`pgrep -l`은 `grep -l`처럼 패턴이 포함된 파일의 이름만 출력한다.","answer":false,"explanation":"`grep -l`은 패턴이 포함된 파일명만 출력하지만, `pgrep -l`은 검색한 프로세스의 PID와 함께 이름을 출력한다. [p.18, p.27]","source":"4장 [p.27]","difficulty":"심화"},
  {"id":"umxdb4hsthzxa","category":"프로세스 상태","question":"`ps` 출력의 `STAT` 항목에서 대문자 `S`와 소문자 `s`는 같은 상태를 뜻한다.","answer":false,"explanation":"`S`는 인터럽트 가능한 대기 상태, `s`는 세션 리더를 뜻한다. [p.27]","source":"4장 [p.27]","difficulty":"표준"},
  {"id":"umxdb4hsukvff","category":"프로세스 상태","question":"`ps` 출력에서 `STAT`가 `Z`인 프로세스는 부모 프로세스가 먼저 종료된 채 자식 프로세스가 계속 실행 중인 프로세스이다.","answer":false,"explanation":"`Z`는 자식이 종료되었는데 프로세스 테이블에 남은 zombie(defunct) 상태이며, 부모가 먼저 종료된 채 실행 중인 것은 orphan process이다. [p.24, p.27]","source":"4장 [p.27]","difficulty":"심화"},
  {"id":"umxdb4hsvioyw","category":"ps 옵션","question":"`ps -ef`의 `-ef`는 붙임표 하나로 시작하는 유닉스 옵션 형식이다.","answer":true,"explanation":"`ps` 옵션 중 붙임표 1개로 시작하는 것(예: `-ef`)은 유닉스 옵션이다. [p.25]","source":"4장 [p.25]","difficulty":"기초"},
  {"id":"umxdb4hswvasw","category":"디렉터리 생성·삭제","question":"`mkdir -p a/b/c`를 실행한 직후 `rmdir a`를 실행하면 `a` 디렉터리가 삭제된다.","answer":false,"explanation":"`mkdir -p`로 `a` 안에 `b`(와 `c`)까지 생성되었으므로 `a`는 비어 있지 않고, `rmdir`은 빈 디렉터리만 삭제하므로 실패한다. [p.9]","source":"4장 [p.9]","difficulty":"심화"},
  {"id":"umxdb4hsxt034","category":"ls 옵션","question":"`ls -ld dir1`은 dir1 안의 파일 목록이 아니라 dir1 디렉터리 자체의 상세 정보를 출력한다.","answer":true,"explanation":"`-d`는 디렉터리 자체 정보를, `-l`은 상세 정보를 출력하므로 함께 쓰면 디렉터리 자체의 상세 정보가 출력된다. [p.8]","source":"4장 [p.8]","difficulty":"표준"},
];
