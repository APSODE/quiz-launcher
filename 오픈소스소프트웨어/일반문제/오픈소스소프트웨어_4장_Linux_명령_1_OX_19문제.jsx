// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"4장","title":"4장 Linux 명령 1 OX 19문제","topic":"Linux 명령 1","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4g91t9kz","category":"파일 종류","question":"리눅스의 파일 종류는 일반 파일, 디렉터리, 심볼릭 링크, 장치 파일의 4가지로 나뉜다.","answer":true,"explanation":"리눅스의 4가지 파일 종류는 일반 파일, 디렉터리, 심볼릭 링크, 장치 파일이다. [p.2]","difficulty":"기초","source":"4장 [p.2]"},
  {"id":"umxdb4g92sdqq","category":"디렉터리 구조","question":"리눅스 디렉터리 `mnt`는 파일 시스템을 임시로 마운트하는 디렉터리이다.","answer":true,"explanation":"`mnt`는 파일 시스템 임시 마운트 디렉터리이고, 외부 장치 마운트는 `media`가 맡는다. [p.4]","difficulty":"기초","source":"4장 [p.4]"},
  {"id":"umxdb4g93haob","category":"디렉터리 구조","question":"리눅스 디렉터리 `tmp`는 리눅스 설정 파일을 저장하는 디렉터리이다.","answer":false,"explanation":"`tmp`는 임시 데이터를 저장하며, 리눅스 설정 파일은 `etc`에 저장한다. [p.4]","difficulty":"표준","source":"4장 [p.4]"},
  {"id":"umxdb4g94nyde","category":"파일 이름 규칙","question":"리눅스 파일 이름에는 특수문자 `#`을 사용할 수 있다.","answer":false,"explanation":"파일 이름에는 알파벳, 숫자, 붙임표, 밑줄, 마침표만 허용되며 `#` 같은 특수문자는 쓸 수 없다. [p.6]","difficulty":"표준","source":"4장 [p.6]"},
  {"id":"umxdb4g95anx5","category":"경로","question":"`~/src/debug`는 루트 디렉터리(`/`)부터 시작하는 절대 경로명의 예이다.","answer":false,"explanation":"`~/src/debug`는 `./src/debug`, `../../etc/init.d/`와 함께 상대 경로명의 예로 분류된다. [p.5]","difficulty":"심화","source":"4장 [p.5]"},
  {"id":"umxdb4g966jtf","category":"ls 옵션","question":"`ls -d`는 지정한 디렉터리 안에 들어 있는 파일 목록을 출력한다.","answer":false,"explanation":"`ls -d`는 디렉터리 안의 목록이 아니라 디렉터리 자체의 정보를 출력한다. [p.8]","difficulty":"심화","source":"4장 [p.8]"},
  {"id":"umxdb4g97rf7m","category":"파일 종류 기호","question":"`ls -l` 출력의 파일 종류 기호 `c`는 블록 단위 장치 파일을 뜻한다.","answer":false,"explanation":"블록 단위 장치 파일은 `b`이고, `c`는 섹터 단위 문자 장치 파일이다. [p.8]","difficulty":"표준","source":"4장 [p.8]"},
  {"id":"umxdb4g984tnt","category":"파일 출력","question":"`more` 명령은 파일 내용을 화면 단위로 나누지 않고 끝까지 연속 출력한다.","answer":false,"explanation":"연속 출력은 `cat`이고, `more`와 `less`는 화면 단위로 출력한다. [p.10]","difficulty":"표준","source":"4장 [p.10]"},
  {"id":"umxdb4g996f0a","category":"inode","question":"리눅스 파일은 파일명, inode, 데이터 블록으로 구성된다.","answer":true,"explanation":"리눅스 파일은 `파일명 + inode + 데이터 블록`으로 구성된다. [p.15]","difficulty":"기초","source":"4장 [p.15]"},
  {"id":"umxdb4g9aqt5c","category":"링크","question":"`ln 원본파일 링크파일`로 하드 링크를 만들면 `ls -l`에 표시되는 링크 수가 증가한다.","answer":true,"explanation":"하드 링크는 원본과 같은 inode를 공유하며 링크 수가 증가하고 일반 파일(`-`)로 표시된다. [p.16]","difficulty":"표준","source":"4장 [p.16]"},
  {"id":"umxdb4g9bpr0c","category":"touch","question":"`touch` 명령의 `-t` 옵션으로 파일의 수정 시간을 특정 시간으로 지정할 수 있다.","answer":true,"explanation":"`touch`는 빈 파일 생성이나 수정 시간 변경에 쓰이며 `-t`로 특정 시간을 지정한다. [p.17]","difficulty":"기초","source":"4장 [p.17]"},
  {"id":"umxdb4g9cbj70","category":"umask","question":"`umask`는 파일을 생성할 때 부여할 기본 접근 권한을 지정하는 명령이다.","answer":false,"explanation":"`umask`는 파일 생성 시 부여하지 않을 기본 접근 권한을 확인·변경한다. [p.23]","difficulty":"심화","source":"4장 [p.23]"},
  {"id":"umxdb4g9dislr","category":"프로세스","question":"자식 프로세스는 작업을 마친 뒤 부모 프로세스에 결과를 반환하고 종료된다.","answer":true,"explanation":"자식 프로세스는 작업 완료 후 부모 프로세스에 결과를 반환하고 종료된다. [p.24]","difficulty":"기초","source":"4장 [p.24]"},
  {"id":"umxdb4g9en1v2","category":"ps 옵션","question":"`ps a`는 터미널과 관계없이 시스템 전체에서 실행 중인 프로세스를 출력한다.","answer":false,"explanation":"`ps a`/`au`는 터미널에서 실행한 프로세스를 출력하고, 시스템 전체는 `ps ax`/`aux`로 출력한다. [p.26]","difficulty":"표준","source":"4장 [p.26]"},
  {"id":"umxdb4g9fxzmh","category":"pgrep","question":"`pgrep` 명령은 패턴에 맞는 프로세스의 PID를 검색한다.","answer":true,"explanation":"`pgrep`은 패턴에 맞는 프로세스의 PID를 검색하는 명령이다. [p.27]","difficulty":"기초","source":"4장 [p.27]"},
  {"id":"umxdb4g9geyrc","category":"프로세스 상태","question":"`ps` 출력의 `STAT` 항목에 붙는 `+`는 포그라운드 프로세스 그룹에 속한 프로세스임을 뜻한다.","answer":true,"explanation":"`STAT`의 `+`는 포그라운드 프로세스 그룹을 나타낸다. [p.27]","difficulty":"기초","source":"4장 [p.27]"},
  {"id":"umxdb4g9h1tgl","category":"작업 제어","question":"포그라운드 작업은 입력한 명령의 실행 결과가 출력될 때까지 기다려야 한다.","answer":true,"explanation":"포그라운드 작업은 결과 출력까지 대기해야 하며, 백그라운드 작업은 그동안 다른 작업을 병행할 수 있다. [p.33]","difficulty":"기초","source":"4장 [p.33]"},
  {"id":"umxdb4g9i3t83","category":"작업 제어","question":"실행 중인 백그라운드 작업은 `kill %작업번호` 형식으로 종료한다.","answer":true,"explanation":"포그라운드 작업은 `Ctrl+C`로, 백그라운드 작업은 `kill %작업번호`로 종료한다. [p.36]","difficulty":"표준","source":"4장 [p.36]"},
  {"id":"umxdb4g9j3t1w","category":"리디렉션","question":"셸 리디렉션 `2>&1`은 표준출력을 표준오류로 리디렉션한다는 뜻이다.","answer":false,"explanation":"`2>&1`은 반대로 표준오류(2)를 표준출력(1)으로 리디렉션한다. [p.37]","difficulty":"심화","source":"4장 [p.37]"},
];
