// 업로드: 445 나무젓가락 도둑(ronaldo) · 2026-11-30
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"4장","title":"4장 LINUX명령(1) OX 15문제","topic":"파일·디렉터리 · 권한 · 프로세스","scopeRev":2,"uploader":"ronaldo"};

const QUESTIONS = [
  {"id":"umx3d9ivyzue8","category":"파일","question":"리눅스에서는 디렉터리도 파일로 취급한다.","answer":true,"explanation":"리눅스에서 디렉터리는 파일로 취급되며 저장된 파일·하위 디렉터리 정보를 보관한다. [p.2]","source":"4장 p.2","difficulty":"기초"},
  {"id":"umx3d9ivzpxx6","category":"파일 이름","question":"리눅스는 파일 이름의 영문 대문자와 소문자를 같은 글자로 취급한다.","answer":false,"explanation":"리눅스 파일·디렉터리 이름은 대문자와 소문자를 구별하여 다른 글자로 취급한다. [p.6]","source":"4장 p.6","difficulty":"기초"},
  {"id":"umx3d9iw00nll","category":"경로","question":"상대 경로명은 항상 루트 디렉터리(`/`)부터 시작한다.","answer":false,"explanation":"루트부터 시작하는 것은 절대 경로명이고, 상대 경로명은 현재 디렉터리를 기준으로 시작한다. [p.5]","source":"4장 p.5","difficulty":"표준"},
  {"id":"umx3d9iw1drma","category":"cd","question":"`cd` 명령을 인자 없이 실행하면 사용자의 홈 디렉터리로 이동한다.","answer":true,"explanation":"인자 없는 `cd`는 홈 디렉터리(`~`)로 이동한다. [p.7]","source":"4장 p.7","difficulty":"기초"},
  {"id":"umx3d9iw2yjwg","category":"파일 이름","question":"리눅스 파일 이름에는 공백 문자를 사용할 수 있다.","answer":false,"explanation":"파일·디렉터리 이름에는 알파벳, 숫자, `-`, `_`, `.`만 허용되며 공백 문자는 사용할 수 없다. [p.6]","source":"4장 p.6","difficulty":"기초"},
  {"id":"umx3d9iw3jc33","category":"inode","question":"`ls -i` 명령으로 파일의 inode 번호를 확인할 수 있다.","answer":true,"explanation":"리눅스 파일은 파일명 + inode + 데이터 블록으로 구성되며 `ls -i`로 inode 번호를 확인한다. [p.15]","source":"4장 p.15","difficulty":"기초"},
  {"id":"umx3d9iw4caks","category":"파일 출력","question":"`less`는 `more`를 개선한 화면 단위 파일 출력 명령이다.","answer":true,"explanation":"`less`는 `more`를 개선한 명령으로 이전·다음 행과 화면 양방향 이동을 지원한다. [p.10]","source":"4장 p.10","difficulty":"기초"},
  {"id":"umx3d9iw5d2jl","category":"명령 위치 검색","question":"`whereis` 명령은 `PATH` 환경변수에 등록된 경로를 검색한다.","answer":false,"explanation":"`PATH` 환경변수 경로를 검색하는 것은 `which`이고, `whereis`는 `/bin`, `/usr/bin`, `/etc` 등 정해진 디렉터리만 검색한다. [p.19]","source":"4장 p.19","difficulty":"표준"},
  {"id":"umx3d9iw6zsep","category":"프로세스","question":"`systemd`와 `kthreadd`를 제외한 모든 프로세스는 부모 프로세스를 가진다.","answer":true,"explanation":"`systemd`와 `kthreadd`를 제외한 모든 프로세스는 부모 프로세스를 가지며, 자식은 작업을 마치면 부모에 결과를 반환한다. [p.24]","source":"4장 p.24","difficulty":"기초"},
  {"id":"umx3d9iw7ix5x","category":"프로세스 종료","question":"`pkill`은 PID를 지정하여 프로세스를 종료하는 명령이다.","answer":false,"explanation":"PID를 지정해 시그널을 보내는 것은 `kill`이고, `pkill`은 프로세스 이름(명령 이름)으로 종료한다. [p.29, p.31]","source":"4장 p.31","difficulty":"표준"},
  {"id":"umx3d9iw8u8zl","category":"시그널","question":"`SIGQUIT(3)` 시그널의 기본 처리는 종료와 함께 코어덤프를 수행한다.","answer":true,"explanation":"`SIGINT(2)`는 종료만, `SIGQUIT(3)`은 종료 및 코어덤프를 수행한다. [p.28]","source":"4장 p.28","difficulty":"기초"},
  {"id":"umx3d9iw99ahs","category":"작업 제어","question":"`jobs` 출력에서 `-` 기호는 가장 최근에 접근한 작업을 의미한다.","answer":false,"explanation":"가장 최근에 접근한 작업은 `+`이고, `-`는 `+`보다 이전에 접근한 작업이다. [p.34]","source":"4장 p.34","difficulty":"표준"},
  {"id":"umx3d9iwake3n","category":"프로세스 구분","question":"daemon process는 특정 기능을 수행하기 위해 부모 프로세스가 실행하는 프로세스이다.","answer":false,"explanation":"부모 프로세스가 특정 기능 수행용으로 실행하는 것은 general process이고, daemon process는 특정 서비스를 제공하기 위해 커널이 실행한다. [p.24]","source":"4장 p.24","difficulty":"표준"},
  {"id":"umx3d9iwbr9jj","category":"디렉터리 생성","question":"`mkdir -p` 옵션을 사용하면 상위 디렉터리를 포함한 다중 계층 디렉터리를 한 번에 생성할 수 있다.","answer":true,"explanation":"`mkdir -p`는 중간 상위 디렉터리까지 포함해 여러 계층을 한 번에 만든다. [p.9]","source":"4장 p.9","difficulty":"기초"},
  {"id":"umx3d9iwc6u6l","category":"ps 옵션","question":"`ps --pid`처럼 붙임표 2개로 시작하는 옵션은 GNU 옵션 형식이다.","answer":true,"explanation":"`ps`는 유닉스 옵션(`-` 1개), BSD 옵션(붙임표 없음), GNU 옵션(`--` 2개)을 지원한다. [p.25]","source":"4장 p.25","difficulty":"기초"},
];
