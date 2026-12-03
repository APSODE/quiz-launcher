// 교체 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"4장","title":"4장 Linux 명령 1 OX 20문제","topic":"Linux 명령 1","scopeRev":3,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42qwkw7mzd","category":"파일 종류","question":"리눅스에서는 디렉터리도 파일로 취급한다.","answer":true,"explanation":"리눅스에서 디렉터리는 파일을 효과적으로 관리하기 위한 파일로, 파일의 한 종류로 취급된다. [p.2]","difficulty":"기초","source":"4장 [p.2]"},
  {"id":"umx42qwkxgxx7","category":"디렉터리 구조","question":"`etc` 디렉터리는 리눅스 설정 파일을 저장한다.","answer":true,"explanation":"`etc`는 리눅스 설정 파일이 저장되는 디렉터리다. [p.4]","difficulty":"기초","source":"4장 [p.4]"},
  {"id":"umx42qwkyadxa","category":"디렉터리 구조","question":"`var` 디렉터리는 부팅에 필요한 커널 파일을 저장한다.","answer":false,"explanation":"부팅용 커널 파일은 `boot`에 있고, `var`는 운영 중 발생하는 데이터·로그 등 자주 바뀌는 파일을 저장한다. [p.4]","difficulty":"표준","source":"4장 [p.4]"},
  {"id":"umx42qwkz06i4","category":"파일 이름","question":"리눅스 파일 이름은 영문 대문자와 소문자를 구별하지 않는다.","answer":false,"explanation":"리눅스 파일 이름은 대문자와 소문자를 다른 글자로 취급한다. [p.6]","difficulty":"기초","source":"4장 [p.6]"},
  {"id":"umx42qwl0b2ft","category":"파일 이름","question":"리눅스 파일 이름에는 밑줄(`_`)을 사용할 수 있다.","answer":true,"explanation":"파일·디렉터리 이름에는 알파벳, 숫자, 붙임표, 밑줄, 마침표가 허용된다. [p.6]","difficulty":"기초","source":"4장 [p.6]"},
  {"id":"umx42qwl1enwt","category":"디렉터리 삭제","question":"비어 있지 않은 디렉터리도 `rmdir` 명령으로 바로 삭제할 수 있다.","answer":false,"explanation":"`rmdir`은 빈 디렉터리만 삭제할 수 있고, 내용이 있는 디렉터리는 `rm -r`로 삭제해야 한다. [p.9, p.14]","difficulty":"표준","source":"4장 [p.9]"},
  {"id":"umx42qwl2u9ra","category":"파일 복사","question":"`cp dir1 dir2`처럼 옵션 없이 `cp`로 디렉터리를 복사할 수 있다.","answer":false,"explanation":"디렉터리를 복사하려면 `-r` 옵션(`cp -r dir1 dir2`)이 필요하다. [p.12]","difficulty":"표준","source":"4장 [p.12]"},
  {"id":"umx42qwl3zdav","category":"작업 제어","question":"`Ctrl+Z`로 정지된 작업은 `bg` 명령으로 백그라운드에서 다시 실행할 수 있다.","answer":true,"explanation":"정지된 작업은 `bg [%작업번호]`로 백그라운드에서 재개한다. [p.35~36]","difficulty":"기초","source":"4장 [p.35~36]"},
  {"id":"umx42qwl42wfv","category":"하드 링크","question":"하드 링크는 원본 파일과 같은 inode 번호를 가진다.","answer":true,"explanation":"하드 링크는 원본과 동일한 inode 번호와 내용을 공유하고 링크 수가 증가한다. [p.16]","difficulty":"기초","source":"4장 [p.16]"},
  {"id":"umx42qwl58sud","category":"ls 옵션","question":"`ls -F` 출력에서 디렉터리는 이름 뒤에 `*`가 붙어 표시된다.","answer":false,"explanation":"`ls -F`에서 디렉터리는 `/`, 심볼릭 링크는 `@`, 실행 파일은 `*`로 표시된다. [p.8]","difficulty":"표준","source":"4장 [p.8]"},
  {"id":"umx42qwl63k08","category":"명령 위치 검색","question":"`which` 명령은 `PATH` 환경변수로 지정된 경로에서 명령을 검색한다.","answer":true,"explanation":"`which`는 `PATH` 경로에서 검색하고, 정해진 디렉터리에서만 검색하는 것은 `whereis`다. [p.19]","difficulty":"기초","source":"4장 [p.19]"},
  {"id":"umx42qwl7frti","category":"find","question":"`find`의 `-ok 명령 {} \\;`는 검색된 파일에 사용자 확인 없이 명령을 바로 실행한다.","answer":false,"explanation":"바로 실행하는 것은 `-exec`이고, `-ok`는 실행 전에 사용자에게 확인한 뒤 실행한다. [p.18]","difficulty":"표준","source":"4장 [p.18]"},
  {"id":"umx42qwl8z1p2","category":"프로세스","question":"리눅스의 모든 프로세스는 예외 없이 부모 프로세스를 가진다.","answer":false,"explanation":"`systemd`와 `kthreadd`를 제외한 모든 프로세스가 부모 프로세스를 가진다. [p.24]","difficulty":"표준","source":"4장 [p.24]"},
  {"id":"umx42qwl9kwwh","category":"프로세스 종류","question":"자식 프로세스가 실행 중인데 부모 프로세스가 먼저 종료되면 그 자식 프로세스를 zombie process라 한다.","answer":false,"explanation":"부모가 먼저 종료된 경우는 orphan process이고, zombie process는 자식이 종료되었는데 프로세스 테이블 목록에 남아 있는 프로세스다. [p.24]","difficulty":"표준","source":"4장 [p.24]"},
  {"id":"umx42qwlaqm5b","category":"시그널","question":"`kill` 명령이 기본으로 보내는 시그널은 강제 종료 시그널인 `SIGKILL`이다.","answer":false,"explanation":"`kill`의 기본 시그널은 `SIGTERM`(15)이며, 강제 종료하려면 `SIGKILL`을 명시해야 한다. [p.28, p.30]","difficulty":"표준","source":"4장 [p.28]"},
  {"id":"umx42qwlbtljm","category":"시그널","question":"`SIGKILL` 시그널은 프로세스가 무시할 수 없다.","answer":true,"explanation":"`SIGKILL`은 강제 종료 시그널로, 프로세스가 무시할 수 없다. [p.28]","difficulty":"기초","source":"4장 [p.28]"},
  {"id":"umx42qwlc2zvr","category":"시그널","question":"`kill PID`처럼 시그널을 지정하지 않고 보내면 어떤 프로세스든 반드시 종료된다.","answer":false,"explanation":"기본 시그널 `SIGTERM`으로는 `sh`처럼 종료되지 않는 프로세스가 있어, 이런 경우 `SIGKILL`로 강제 종료해야 한다. [p.28~30]","difficulty":"표준","source":"4장 [p.28~30]"},
  {"id":"umx7eabp31kqb","category":"접근 권한","question":"리눅스 파일 접근 권한은 소유자(u), 그룹(g), 기타 사용자(o)의 세 범주로 나누어 표기한다.","answer":true,"explanation":"리눅스의 파일 접근 권한은 소유자(u), 그룹(g), 기타 사용자(o) 각 3비트로 구분하여 표기한다. [p.21]","difficulty":"기초","source":"4장 [p.21]"},
  {"id":"umx42qwlekxtq","category":"파일 내용 출력","question":"`tail -f`는 행이 계속 추가되는 로그 파일을 모니터링하는 데 유용하다.","answer":true,"explanation":"`tail -f`는 파일 뒷부분에 지속적으로 추가되는 행을 계속 보여 주어 로그 모니터링에 쓰인다. [p.11]","difficulty":"기초","source":"4장 [p.11]"},
  {"id":"umx42qwlfyqfv","category":"시그널·작업 제어","question":"실행 중인 포그라운드 작업을 `Ctrl+C`로 종료하면 그 프로세스에는 `SIGINT` 시그널이 전달된다.","answer":true,"explanation":"포그라운드 작업은 `Ctrl+C`로 종료하며, `Ctrl+C`에 해당하는 시그널이 `SIGINT`(2)다. [p.28, p.36]","difficulty":"표준","source":"4장 [p.28, p.36]"},
];
