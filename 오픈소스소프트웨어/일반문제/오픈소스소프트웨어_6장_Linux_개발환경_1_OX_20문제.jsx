// 교체 업로드: 이건보(apsode) · 2026-12-14
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"6장","title":"6장 Linux 개발환경 1 OX 20문제","topic":"Linux 개발환경 1","scopeRev":8,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42lrmu11q0","category":"쉘 개요","question":"쉘은 커널과 사용자 간의 인터페이스 역할을 수행한다.","answer":true,"explanation":"쉘은 커널과 사용자 사이의 인터페이스 역할을 하며 사용자 명령을 해석해 프로그램을 실행한다. [p.2]","source":"6장 p.2","difficulty":"기초"},
  {"id":"umx42lrmveg8b","category":"쉘 개요","question":"기본 쉘은 `/etc/passwd` 파일에서 해당 사용자 계정 행의 마지막 항목으로 확인할 수 있다.","answer":true,"explanation":"`grep <사용자계정> /etc/passwd` 결과의 가장 마지막 항목이 해당 사용자의 로그인 쉘이다. [p.5]","source":"6장 p.5","difficulty":"기초"},
  {"id":"umx42lrmwqfsc","category":"쉘 개요","question":"기본 쉘을 교체할 때 `chsh -s sh oss`처럼 쉘 이름만 입력해도 변경된다.","answer":false,"explanation":"기본 쉘을 교체할 때는 `/etc/shells`에 등록된 절대경로(예: `/bin/sh`)로 지정해야 한다. [p.6]","source":"6장 p.6","difficulty":"표준"},
  {"id":"umx42lrmxtldk","category":"쉘 개요","question":"로그인 쉘에서 `exit` 또는 `Ctrl+d`를 입력하면 로그아웃된다.","answer":true,"explanation":"서브 쉘에서 입력하면 상위 쉘로 복귀하지만, 로그인 쉘에서 실행하면 로그아웃된다. [p.7]","source":"6장 p.7","difficulty":"표준"},
  {"id":"umx42lrmyykfr","category":"쉘 종류","question":"본 쉘(`sh`)은 `history`와 `alias` 기능을 기본으로 제공한다.","answer":false,"explanation":"본 쉘은 단순하고 처리 속도가 빠르지만 `history`, `alias`, 작업 제어 기능이 없다. [p.3]","source":"6장 p.3","difficulty":"표준"},
  {"id":"umx42lrmzu0d5","category":"쉘 종류","question":"배시 쉘(`bash`)은 GPL 라이선스를 따르는 리눅스 기본 쉘이다.","answer":true,"explanation":"배시 쉘은 본 쉘 기반으로 개발된 GPL 라이선스 쉘이며 `sh`, `csh`, `ksh`의 기능을 통합해 리눅스 기본 쉘로 채택되었다. [p.4]","source":"6장 p.4","difficulty":"표준"},
  {"id":"umx42lrn09zk2","category":"쉘 종류","question":"C 쉘(`csh`)의 기본 프롬프트 모양은 `$`이다.","answer":false,"explanation":"`sh`, `bash`, `ksh`의 기본 프롬프트는 `$`이고, `csh`의 기본 프롬프트는 `%`이다. [p.5]","source":"6장 p.5","difficulty":"표준"},
  {"id":"umx42lrn1ngli","category":"쉘 명령 및 메타 문자","question":"쉘 명령 실행 우선순위에서 내장 명령은 `alias`보다 먼저 실행된다.","answer":false,"explanation":"쉘 명령의 실행 우선순위는 `alias` → 쉘 예약어 → 함수 → 내장 명령 → 일반 명령 순이다. [p.8]","source":"6장 p.8","difficulty":"심화"},
  {"id":"umx42lrn2k14z","category":"쉘 명령 및 메타 문자","question":"`ls` 같은 쉘 일반 명령의 실행 파일은 바이너리 파일이므로, `cat` 명령으로 출력하면 사람이 읽을 수 있는 내용이 아니라 알아보기 어려운 깨진 문자가 나온다.","answer":true,"explanation":"일반 명령은 바이너리(ELF) 실행 파일이라 `cat`으로 출력하면 글자가 깨져 내용을 읽을 수 없다. 파일 형식은 `file` 명령으로 확인한다. [p.9]","source":"6장 p.9","difficulty":"표준"},
  {"id":"umx42lrn3ks0q","category":"쉘 명령 및 메타 문자","question":"쉘 메타 문자 `>`는 표준 출력을 기존 파일의 끝에 추가한다.","answer":false,"explanation":"`>`는 표준 출력을 파일에 덮어쓰기하며, 파일 끝에 추가하는 기호는 `>>`이다. [p.10]","source":"6장 p.10","difficulty":"표준"},
  {"id":"umx42lrn4r8rb","category":"쉘 명령 및 메타 문자","question":"쉘 메타 문자 `&&`는 이전 명령이 성공했을 때 다음 명령을 실행한다.","answer":true,"explanation":"`&&`는 이전 명령 성공 시 실행하고, `||`는 이전 명령 실패 시 실행하는 조건부 실행 기호이다. [p.10]","source":"6장 p.10","difficulty":"표준"},
  {"id":"umx42lrn5lt7k","category":"환경 변수 및 별명","question":"`alias` 명령으로 별칭을 만들 때 `$1`, `$2`를 직접 넣어 인자를 전달할 수 있다.","answer":false,"explanation":"`alias`는 직접 인자를 전달할 수 없으므로 쉘 함수(`function`)를 작성해 위치 매개변수로 전달해야 한다. [p.14]","source":"6장 p.14","difficulty":"심화"},
  {"id":"umx42lrn6xhkl","category":"환경 변수 및 별명","question":"설정한 쉘 변수를 해제할 때는 `unset` 명령을 사용한다.","answer":true,"explanation":"쉘 변수는 `변수명=문자열`로 설정하고 `unset 변수명`으로 해제한다. [p.12]","source":"6장 p.12","difficulty":"기초"},
  {"id":"umx42lrn7cogz","category":"히스토리 및 환경 설정","question":"쉘에 입력된 명령은 로그아웃 시 `~/.bash_history` 파일에 기록된다.","answer":true,"explanation":"사용자가 쉘에 입력한 명령 내역은 로그아웃할 때 홈 디렉터리의 `~/.bash_history`에 저장된다. [p.15]","source":"6장 p.15","difficulty":"기초"},
  {"id":"umx42lrn8mdlr","category":"히스토리 및 환경 설정","question":"`/etc/profile`은 특정 사용자 한 명에게만 적용되는 개인 환경 설정 파일이다.","answer":false,"explanation":"`/etc/profile`은 시스템을 사용하는 전체 사용자에게 공통으로 적용되는 시스템 환경 설정 파일이다. [p.17]","source":"6장 p.17","difficulty":"심화"},
  {"id":"umx42lrn93ec5","category":"vi 편집기","question":"`vi`를 실행하면 텍스트를 바로 입력할 수 있는 입력 모드로 시작한다.","answer":false,"explanation":"`vi`는 시작 시 명령 모드로 진입하며 `i`, `a`, `o` 등을 눌러 입력 모드로 전환해야 한다. [p.22]","source":"6장 p.22","difficulty":"기초"},
  {"id":"umx42lrna5zqi","category":"vi 편집기","question":"`vi`의 실행 모드에서 `:q!`를 입력하면 변경 사항을 저장하지 않고 종료한다.","answer":true,"explanation":"`:q!`는 저장하지 않고 강제 종료하는 명령이며, 저장 후 종료는 `:wq`를 사용한다. [p.23]","source":"6장 p.23","difficulty":"기초"},
  {"id":"umx42lrnbcvlj","category":"vi 편집기","question":"`vi`의 `dd` 명령은 행을 영구 삭제하므로 붙여넣기(`p`)를 할 수 없다.","answer":false,"explanation":"`dd`는 행을 삭제하면서 동시에 버퍼에 잘라두기 기능을 수행하므로 `p`나 `P`로 붙여넣기할 수 있다. [p.26]","source":"6장 p.26","difficulty":"표준"},
  {"id":"umx42lrncgoa8","category":"vi 편집기","question":"`vi` 실행 모드에서 `?문자열`을 입력하면 현재 커서 위치에서 위 방향으로 검색한다.","answer":true,"explanation":"`vi`에서 `/문자열`은 아래 방향 검색, `?문자열`은 위 방향 검색을 수행한다. [p.31]","source":"6장 p.31","difficulty":"표준"},
  {"id":"umx42lrnd4qk6","category":"vi 편집기","question":"`.exrc` 파일에서 주석을 작성할 때는 행 첫 글자에 `#`을 사용한다.","answer":false,"explanation":"`.exrc` 파일의 주석은 쉘 스크립트와 달리 행 첫 글자에 이중따옴표(`\"`)를 사용한다. [p.36]","source":"6장 p.36","difficulty":"심화"},
];
