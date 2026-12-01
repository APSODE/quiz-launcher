// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"3장","title":"3장 Linux 개요 용어 17개","topic":"Linux 개요","uploader":"apsode"};

const TERMS = [
  {"terms":["Linux","리눅스"],"group":"3장","desc":"1991년 리누스 베네딕트 토르발스가 교육용 OS인 MINIX를 참조해 개발한 공개 운영체제"},
  {"terms":["MINIX","미닉스"],"group":"3장","desc":"리누스 토르발스가 리눅스 개발 시 참조한 교육용 운영체제로, 리눅스에 이 운영체제의 코드는 포함되지 않음"},
  {"terms":["GNU/리눅스","GNU/Linux","GNU 리눅스","GNU리눅스"],"group":"3장","desc":"리눅스 커널에 GNU 프로젝트가 응용 프로그램(문서 편집기, 컴파일러, 웹 서버 등)을 제공하여 결합된 형태"},
  {"terms":["리눅스 배포판","리눅스배포판","Distribution","배포판"],"group":"3장","desc":"리눅스 커널과 관련 응용 프로그램을 독자적으로 엮어서 제공하는 형태"},
  {"terms":["SLS","Softlanding Linux System"],"group":"3장","desc":"1992년 5월 피터 맥도날드가 만든 리눅스 최초의 배포판"},
  {"terms":["POSIX"],"group":"3장","desc":"Portable Operating System Interface + Unix의 약자로, 리눅스의 유연성과 확장성을 높이는 표준 인터페이스"},
  {"terms":["장치의 파일화","장치의파일화"],"group":"3장","desc":"특정 하드웨어에 대한 명령을 지정된 장치 파일(예: tty, /dev/pts/0 ~ /dev/pts/63)에 대해 수행하는 리눅스의 특징"},
  {"terms":["파이프","Pipe"],"group":"3장","desc":"어떤 프로세스의 출력을 다른 프로세스의 입력으로 전달하는 기능(기호 |, 예: ls | grep snap)"},
  {"terms":["리디렉션","Redirection"],"group":"3장","desc":"프로세스의 입출력을 표준 입출력이 아닌 파일 등 다른 입출력으로 변경하는 출력 방향 수정 기능(기호 >, >>, <)"},
  {"terms":["커널","Kernel"],"group":"3장","desc":"리눅스의 핵심 계층으로 프로세스·메모리·파일·장치 관리와 모든 자원의 초기화 및 제어를 담당"},
  {"terms":["Shell"],"group":"3장","desc":"사용자 인터페이스 계층으로 입력된 명령을 해석·실행(bash, csh, ksh, sh, tcsh, zsh 등)하고 프로그래밍 라이브러리를 지원"},
  {"terms":["Ubuntu","우분투"],"group":"3장","desc":"영국 캐노니컬(Canonical)사가 지원하는 Debian 계열 리눅스 배포판으로 GNOME을 기본 데스크톱 환경으로 사용"},
  {"terms":["GNOME","그놈"],"group":"3장","desc":"GNU Network Object Model Environment의 약자로, Ubuntu의 기본 GUI 데스크톱 환경"},
  {"terms":["터미널","Terminal"],"group":"3장","desc":"리눅스의 유일한 CLI(Command Line Interface) 역할을 수행하는 환경"},
  {"terms":["프롬프트","Prompt"],"group":"3장","desc":"터미널에서 사용자의 명령 입력을 기다리는 표시(bash 일반 사용자 $, 시스템 관리자 #)"},
  {"terms":["sudo"],"group":"3장","desc":"superuser do에서 유래하여 substitute user do를 의미하는 권한 전환 명령"},
  {"terms":["su"],"group":"3장","desc":"superuser를 의미하는 권한 전환 명령"},
];
