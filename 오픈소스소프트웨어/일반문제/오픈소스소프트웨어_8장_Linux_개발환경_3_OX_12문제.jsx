// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"8장","title":"8장 Linux 개발환경 3 OX 12문제","topic":"Linux 개발환경 3","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb3linjrpp","category":"패키지 관리","question":"우분투 패키지는 의존성 정보를 확인해 필요한 패키지를 사전·일괄 설치할 수 있다.","answer":true,"explanation":"우분투 패키지는 설치 상태 검증, 패키지 정보 제공, 의존성 정보 확인을 통한 사전·일괄 설치를 지원한다. [p.3]","source":"8장 [p.3]","difficulty":"기초"},
  {"id":"umxdb3lioplyu","category":"패키지 관리 도구","question":"Debian 계열(Ubuntu)에서 `dpkg`는 의존성 해결과 패키지 검색을 맡는 고수준 패키지 관리 도구이다.","answer":false,"explanation":"`dpkg`는 실제 설치·업데이트·삭제를 수행하는 저수준 도구이고, Debian 계열의 고수준 도구는 `apt-get`, `apt-cache`, `apt`이다. [p.4]","source":"8장 [p.4]","difficulty":"표준"},
  {"id":"umxdb3lippxq1","category":"패키지 관리 도구","question":"`dnf`는 RedHat 계열(Fedora, CentOS)의 고수준 패키지 관리 도구이다.","answer":true,"explanation":"RedHat 계열의 저수준 도구는 `rpm`, 고수준 도구는 `yum`과 `dnf`이다. [p.4]","source":"8장 [p.4]","difficulty":"기초"},
  {"id":"umxdb3liq75kf","category":"tar","question":"`tar` 명령 형식에서 묶을 대상 파일명은 아카이브 파일 이름보다 앞에 적는다.","answer":false,"explanation":"`tar` 명령 형식은 `tar 기능[옵션] [아카이브 파일] 파일명`으로, 아카이브 파일 이름이 대상 파일명보다 앞에 온다. [p.5]","source":"8장 [p.5]","difficulty":"표준"},
  {"id":"umxdb3lirbrex","category":"tar","question":"`tar` 명령은 압축 옵션을 주지 않아도 아카이브를 만들면서 항상 압축까지 수행한다.","answer":false,"explanation":"`tar`는 여러 파일을 하나로 묶는 아카이브 명령이며, 압축은 `z`(`gzip`)나 `j`(`bzip2`) 옵션을 줄 때 함께 수행된다. [p.5]","source":"8장 [p.5]","difficulty":"표준"},
  {"id":"umxdb3lisp2f3","category":"make","question":"`make`는 실행 파일 생성에 필요한 파일 간 상호 의존 관계를 파악해 빌드를 자동화한다.","answer":true,"explanation":"`make`는 파일 간 상호 의존 관계를 파악해 빌드를 자동화하고 불필요한 파일 제거를 돕는 시스템이다. [p.18]","source":"8장 [p.18]","difficulty":"기초"},
  {"id":"umxdb3lit97ca","category":"makefile 매크로","question":"일반적인 `makefile`에서 `CC` 매크로는 사용할 컴파일러를 지정한다.","answer":true,"explanation":"일반적인 `makefile`에서 `CC`는 컴파일러, `CFLAGS`는 컴파일 옵션을 나타내는 매크로이다. [p.21]","source":"8장 [p.21]","difficulty":"기초"},
  {"id":"umxdb3liucmab","category":"gdb 기능","question":"`gdb`는 프로그램을 한 줄씩 실행하는 기능이 없고 중단점 사이 단위로만 실행할 수 있다.","answer":false,"explanation":"`gdb`는 한 줄씩 실행, 변수 접근 및 수정, 함수 탐색, 중단점 설정, 코드 추적 기능을 제공한다. [p.22]","source":"8장 [p.22]","difficulty":"표준"},
  {"id":"umxdb3livmfv9","category":"gdb 기능","question":"`gdb`에서는 디버깅 중 변수 값을 확인만 할 수 있고 수정할 수는 없다.","answer":false,"explanation":"`gdb`는 변수 접근뿐 아니라 변수 수정 기능도 제공한다. [p.22]","source":"8장 [p.22]","difficulty":"표준"},
  {"id":"umxdb3liwchci","category":"gdb 중단점","question":"`gdb`에서 `b 함수명` 명령은 해당 함수의 시작 부분에 중단점을 설정한다.","answer":true,"explanation":"`b [파일:]함수명`은 함수 시작 부분에, `b n`은 특정 줄에 중단점을 설정한다. [p.25]","source":"8장 [p.25]","difficulty":"기초"},
  {"id":"umxdb3lix6vpp","category":"gdb 중단점","question":"`gdb`에서 부호 없이 쓴 `b n` 명령은 현재 줄로부터 n줄 뒤에 중단점을 설정한다.","answer":false,"explanation":"`b n`은 n번째 줄에 중단점을 설정하며, 현재 줄 기준 상대 위치는 `b +n`, `b -n`으로 지정한다. [p.25]","source":"8장 [p.25]","difficulty":"심화"},
  {"id":"umxdb3liy3t1z","category":"gdb 실행 제어","question":"`gdb`에서 `return` 명령은 현재 함수를 빠져나온다.","answer":true,"explanation":"`return`은 현재 함수를 빠져나오고, `finish`는 현재 함수의 끝으로 이동한다. [p.26]","source":"8장 [p.26]","difficulty":"기초"},
];
