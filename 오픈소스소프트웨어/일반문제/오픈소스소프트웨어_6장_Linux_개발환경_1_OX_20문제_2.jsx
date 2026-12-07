// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"6장","title":"6장 Linux 개발환경 1 OX 20문제","topic":"Linux 개발환경 1","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb3fcfqt4s","category":"쉘 기능","question":"쉘의 3대 기능 중 사용자 환경 설정 기능은 초기화 파일을 이용해 수행된다.","answer":true,"explanation":"쉘의 3대 기능은 명령어 해석기, 프로그래밍(쉘 스크립트), 사용자 환경 설정(초기화 파일) 기능이다. [p.2]","source":"6장 [p.2]","difficulty":"기초"},
  {"id":"umxdb3fcg5yd4","category":"환경 설정 파일","question":"`/etc/bash.bashrc`는 시스템 사용자 전체에 공통으로 적용되는 `.bashrc` 파일이다.","answer":true,"explanation":"`/etc/bash.bashrc`는 시스템 공통 `.bashrc`로, 시스템 환경 설정 파일에 속한다. [p.17]","source":"6장 [p.17]","difficulty":"기초"},
  {"id":"umxdb3fchxmew","category":"쉘 종류","question":"배시 쉘(`bash`)은 C 쉘(`csh`)을 기반으로 개발된 쉘이다.","answer":false,"explanation":"배시 쉘은 본 쉘(`sh`)을 기반으로 개발되었으며, `sh`·`csh`·`ksh`의 기능을 통합했다. [p.4]","source":"6장 [p.4]","difficulty":"표준"},
  {"id":"umxdb3fci52sa","category":"vi 쉘 명령","question":"`vi` 실행 모드에서 `:! <쉘명령>`으로 쉘 명령을 실행한 뒤에는 `Enter` 키를 눌러 `vi`로 복귀한다.","answer":true,"explanation":"`:!`는 `vi`를 일시 중단하고 쉘 명령을 실행하며, `Enter`를 누르면 `vi`로 돌아온다. [p.34]","source":"6장 [p.34]","difficulty":"기초"},
  {"id":"umxdb3fcj44my","category":"명령 실행 우선순위","question":"쉘 명령 실행 우선순위에서 쉘 함수는 내장 명령보다 먼저 실행된다.","answer":true,"explanation":"실행 우선순위는 `alias` → 쉘 예약어 → 함수 → 내장 명령 → 일반 명령 순이므로 함수가 내장 명령보다 앞선다. [p.8]","source":"6장 [p.8]","difficulty":"표준"},
  {"id":"umxdb3fckaie9","category":"쉘 명령 종류","question":"`ls`는 쉘 자체에 포함되어 실행되는 내장 명령이다.","answer":false,"explanation":"`ls`는 `/usr/bin`에 바이너리 실행 파일로 존재하는 일반 명령이고, `cd`·`echo`·`pwd` 등이 내장 명령이다. [p.8~9]","source":"6장 [p.8~9]","difficulty":"표준"},
  {"id":"umxdb3fclxsnh","category":"쉘 명령 종류","question":"쉘 일반 명령 파일의 파일 형식은 `file` 명령으로 확인할 수 있다.","answer":true,"explanation":"일반 명령은 바이너리(ELF) 실행 파일이라 `cat`으로는 볼 수 없고 `file` 명령으로 형식을 확인한다. [p.9]","source":"6장 [p.9]","difficulty":"기초"},
  {"id":"umxdb3fcmcmkw","category":"쉘 메타 문자","question":"쉘 메타 문자 `||`로 연결한 명령은 이전 명령이 실패했을 때 실행된다.","answer":true,"explanation":"`||`는 이전 명령 실패 시 실행, `&&`는 이전 명령 성공 시 실행하는 조건부 실행 기호이다. [p.10]","source":"6장 [p.10]","difficulty":"표준"},
  {"id":"umxdb3fcnt0sd","category":"쉘 메타 문자","question":"쉘 메타 문자 `;`는 명령을 백그라운드에서 실행하는 기호이다.","answer":false,"explanation":"`;`는 명령어 분리자(순차 실행)이고, 백그라운드 실행 기호는 `&`이다. [p.10]","source":"6장 [p.10]","difficulty":"표준"},
  {"id":"umxdb3fcozsx1","category":"쉘 메타 문자","question":"`cd -`에서 쉘 메타 문자 `-`는 `cd` 직전의 작업 디렉터리를 나타낸다.","answer":true,"explanation":"메타 문자 `-`는 `cd` 직전의 작업 디렉터리를 표시한다. [p.10]","source":"6장 [p.10]","difficulty":"기초"},
  {"id":"umxdb3fcpit68","category":"쉘 메타 문자","question":"쉘 메타 문자 `#`은 변수 값에 접근할 때 사용하는 기호이다.","answer":false,"explanation":"`#`은 주석 처리 기호이고, 변수 접근에는 `$`를 사용한다. [p.10]","source":"6장 [p.10]","difficulty":"표준"},
  {"id":"umxdb3fcqos1x","category":"히스토리","question":"쉘 히스토리에서 `!번호`를 입력하면 해당 번호의 명령을 다시 실행한다.","answer":true,"explanation":"`!번호`는 히스토리에서 그 번호에 해당하는 명령을 재실행한다. [p.15]","source":"6장 [p.15]","difficulty":"기초"},
  {"id":"umxdb3fcrsa21","category":"프롬프트","question":"`PS1` 프롬프트 설정에서 이스케이프 문자 `\\t`는 현재 시각을 12시간 형식으로 표시한다.","answer":false,"explanation":"`\\t`는 24시간 형식, `\\T`는 12시간 형식으로 시각을 표시한다. [p.16]","source":"6장 [p.16]","difficulty":"표준"},
  {"id":"umxdb3fcsack7","category":"환경 설정 파일","question":"`/etc/profile.d/*.sh`는 사용자 홈 디렉터리에 있는 사용자별 환경 설정 파일이다.","answer":false,"explanation":"`/etc/profile.d/*.sh`는 언어·명령별 환경을 설정하는 시스템 환경 설정 파일이며, 사용자 환경 설정 파일은 `~/.profile`·`~/.bashrc` 등 홈 디렉터리의 숨김 파일이다. [p.17~18]","source":"6장 [p.17]","difficulty":"표준"},
  {"id":"umxdb3fctzag6","category":"쉘별 초기화 파일","question":"C 쉘(`csh`)의 시스템 초기화 파일은 본 쉘(`sh`)과 같은 `/etc/profile`이다.","answer":false,"explanation":"`sh`·`ksh`의 시스템 초기화 파일은 `/etc/profile`이지만 `csh`는 `/etc/.login`을 사용한다.","source":"6장","difficulty":"심화"},
  {"id":"umxdb3fcu8wug","category":"텍스트 편집기","question":"`sed`는 `vi`와 같은 화면 단위 텍스트 편집기로 분류된다.","answer":false,"explanation":"`sed`는 `ed`·`ex`와 함께 행 단위 편집기이고, 화면 단위 편집기는 `vi`·`emacs`이다. [p.21]","source":"6장 [p.21]","difficulty":"표준"},
  {"id":"umxdb3fcvm031","category":"vi 모드","question":"`vi` 명령 모드에서 `/`를 입력하면 입력 모드로 전환된다.","answer":false,"explanation":"`:`, `/`, `?`는 명령 모드에서 실행 모드로 전환하는 키이고, 입력 모드 전환은 `i`·`a`·`o` 등이다. [p.23]","source":"6장 [p.23]","difficulty":"표준"},
  {"id":"umxdb3fcw2662","category":"vi 내용 수정","question":"`vi` 명령 모드에서 `C`는 커서 위치와 관계없이 현재 행 전체를 수정한다.","answer":false,"explanation":"`C`는 커서 위치부터 행 끝까지를 수정하고, 행 전체 수정은 `cc`이다. [p.25]","source":"6장 [p.25]","difficulty":"심화"},
  {"id":"umxdb3fcx0bvv","category":"vi 내용 삭제","question":"`vi` 명령 모드에서 `3dd`를 입력하면 현재 행부터 세 행이 삭제된다.","answer":true,"explanation":"삭제 키 앞에 숫자를 붙이면 반복 횟수가 지정되므로 `3dd`는 세 행을 삭제한다. [p.26, p.28]","source":"6장 [p.26]","difficulty":"표준"},
  {"id":"umxdb3fcy4970","category":"vi 바꾸기","question":"`vi` 바꾸기 명령 `:<범위>s/문자열1/문자열2/gc`에서 끝의 `c`는 바꿀 때마다 확인을 받도록 한다.","answer":true,"explanation":"`gc`를 붙이면 지정 범위 안에서 확인하며 전체를 교체한다. [p.32]","source":"6장 [p.32]","difficulty":"표준"},
];
