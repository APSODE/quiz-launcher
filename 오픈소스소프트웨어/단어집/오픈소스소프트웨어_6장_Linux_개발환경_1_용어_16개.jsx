// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"6장","title":"6장 Linux 개발환경 1 용어 16개","topic":"Linux 개발환경 1","uploader":"apsode"};

const TERMS = [
  {"terms":["Shell"],"group":"6장","desc":"커널(Kernel)과 사용자 간의 인터페이스 역할을 수행하며, 사용자 명령을 해석하여 프로그램을 실행하는 소프트웨어"},
  {"terms":["로그인 쉘","로그인쉘","Login Shell","LoginShell"],"group":"6장","desc":"사용자가 로그인할 때 /etc/passwd에 지정되어 기본으로 실행되는 쉘"},
  {"terms":["서브 쉘","서브쉘","Sub Shell","SubShell"],"group":"6장","desc":"로그인 쉘 내부에서 다른 쉘 명령을 실행하여 진입하는 하위 쉘"},
  {"terms":["쉘 스크립트","쉘스크립트","Shell Script","ShellScript"],"group":"6장","desc":"반복적으로 수행하는 작업을 하나의 프로그램으로 작성한 쉘 프로그램"},
  {"terms":["본 쉘","본쉘","Bourne shell","sh"],"group":"6장","desc":"유닉스 V7에 등장한 최초의 쉘(Stephen Bourne 개발)로, 단순하고 처리 속도가 빠르나 history, alias, 작업 제어 기능이 없는 쉘"},
  {"terms":["C 쉘","C쉘","C shell","csh"],"group":"6장","desc":"버클리대 Bill Joy가 개발하여 BSD 유닉스에 포함된 쉘로, history, alias를 제공하며 스크립트 구문이 C언어와 유사한 쉘"},
  {"terms":["콘 쉘","콘쉘","Korn shell","ksh"],"group":"6장","desc":"AT&T 벨연구소 David Korn이 개발하여 유닉스 SVR-4에 포함된 쉘로, 본 쉘과 호환되면서 history, alias를 제공하고 처리 속도가 빠른 쉘"},
  {"terms":["배시 쉘","배시쉘","Bourne-Again shell","bash"],"group":"6장","desc":"본 쉘 기반으로 Brian Fox가 개발(1988)한 GPL 라이선스 쉘로, sh, csh, ksh의 기능을 통합하여 리눅스 기본 쉘로 채택된 쉘"},
  {"terms":["대시 쉘","대시쉘","dash shell","dash"],"group":"6장","desc":"본 쉘 기반으로 POSIX 표준을 준수하며 크기가 작은 쉘로, 암키스트 쉘(ash)의 NetBSD 버전을 리눅스에 이식하여 우분투 6.10부터 /bin/sh로 사용되는 쉘"},
  {"terms":["별명","alias"],"group":"6장","desc":"특정 명령을 옵션과 함께 짧은 별칭으로 정의하는 기능"},
  {"terms":["내장 명령","내장명령","Built-in","builtin"],"group":"6장","desc":"쉘 자체에 포함되어 실행되는 명령(예: cd, echo, pwd, printf)"},
  {"terms":["일반 명령","일반명령"],"group":"6장","desc":"파일 시스템(/usr/bin, /usr/sbin)에 바이너리 실행 파일로 존재하는 명령(예: ls, grep, man, cal)"},
  {"terms":["쉘 메타 문자","쉘메타문자","메타 문자","메타문자"],"group":"6장","desc":"리다이렉션, 파이프, 와일드카드, 조건부 실행 등 쉘에서 특별한 의미를 가지는 문자"},
  {"terms":["vi","Visual Editor"],"group":"6장","desc":"ed 편집기를 개선하여 빌 조이(Bill Joy)가 개발('76)한 UNIX 기본 화면 단위 텍스트 편집기"},
  {"terms":["vim","vi improved"],"group":"6장","desc":"리눅스에서 vi의 기능을 향상시켜 제공하는 텍스트 편집기"},
  {"terms":[".exrc"],"group":"6장","desc":"vi 실행 시 자동으로 설정(set)이 적용되도록 사용자가 직접 생성하는 환경 설정 파일"},
];
