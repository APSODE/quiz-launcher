// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"3장","title":"3장 Linux 개요 OX 10문제","topic":"Linux 개요","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4ephpolk","category":"리디렉션","question":"같은 디렉터리에서 `ls > list.txt`를 연달아 두 번 실행하면 list.txt에는 ls의 출력 결과가 한 번만 남는다.","answer":true,"explanation":"`>`는 출력 결과를 파일로 새로 저장(덮어쓰기)하며, 기존 내용 끝에 추가하는 것은 `>>`이다. [p.7, p.20]","source":"3장 [p.7]","difficulty":"표준"},
  {"id":"umxdb4epimxz8","category":"리디렉션","question":"`ls > list.txt`를 실행한 뒤 `sort < list.txt`를 실행하면, ls의 출력 결과가 sort의 입력으로 사용된다.","answer":true,"explanation":"`>`로 ls 결과가 list.txt에 저장되고, `<`는 그 파일의 내용을 sort의 입력으로 넘긴다. [p.7]","source":"3장 [p.7]","difficulty":"심화"},
  {"id":"umxdb4epjm7kb","category":"명령 조합","question":"홈 디렉터리에서 `ls -a`를 실행하면 `ls`에서 보이던 Desktop 같은 항목은 빠지고 `.`으로 시작하는 숨김 파일만 출력된다.","answer":false,"explanation":"`ls -a`는 일반 항목에 더해 `.`으로 시작하는 숨김 파일까지 출력한다. [p.17~18]","source":"3장 [p.17~18]","difficulty":"표준"},
  {"id":"umxdb4epkbki6","category":"프롬프트","question":"프롬프트가 `\\u@\\h:\\w` 형식으로 `root@Ubuntu:/home/oss#`처럼 표시될 때, 현재 작업 디렉터리는 `/home/oss`이다.","answer":true,"explanation":"`\\w`는 working directory를 뜻하므로 `:` 뒤의 `/home/oss`가 현재 작업 디렉터리이다. [p.14]","source":"3장 [p.14]","difficulty":"표준"},
  {"id":"umxdb4epluwch","category":"프롬프트","question":"프롬프트가 `\\u@\\h:\\w` 형식으로 `root@Ubuntu:/home/oss#`처럼 표시될 때, 맨 앞의 `root`는 hostname을 나타낸다.","answer":false,"explanation":"`\\u`는 username, `\\h`는 hostname이므로 `root`는 사용자 이름이고 hostname은 `Ubuntu`이다. [p.14]","source":"3장 [p.14]","difficulty":"표준"},
  {"id":"umxdb4epmve2j","category":"터미널","question":"Ubuntu의 기본 데스크톱 환경인 GNOME은 리눅스에서 유일한 CLI(Command Line Interface) 역할을 수행한다.","answer":false,"explanation":"GNOME은 GUI 데스크톱 환경이고, 리눅스의 유일한 CLI 역할을 하는 것은 터미널이다. [p.9, p.13]","source":"3장 [p.13]","difficulty":"표준"},
  {"id":"umxdb4epn2kqe","category":"쉘 설정 파일","question":"`.bashrc`와 `.bash_history`는 모두 사용자의 홈 디렉터리에 있는 파일이다.","answer":true,"explanation":"쉘 리소스 파일과 명령 기록 파일은 모두 사용자 홈 디렉터리에 위치한다. [p.14, p.15]","source":"3장 [p.14]","difficulty":"기초"},
  {"id":"umxdb4epop1rh","category":"쉘 설정 파일","question":"zsh를 쓰는 사용자가 프롬프트 모양을 바꾸려면 홈 디렉터리의 `.zshrc` 파일을 수정한다.","answer":true,"explanation":"프롬프트는 홈 디렉터리의 쉘 리소스 파일 `.<쉘이름>rc`에서 변경하므로 zsh는 `.zshrc`이다. [p.14]","source":"3장 [p.14]","difficulty":"표준"},
  {"id":"umxdb4eppr6gd","category":"리디렉션","question":"`ls >> file.txt`는 ls의 출력 결과를 file.txt의 맨 앞에 추가한다.","answer":false,"explanation":"`>>`는 기존 파일을 덮어쓰지 않고 파일 끝에 출력 결과를 추가(첨삭)한다. [p.20]","source":"3장 [p.20]","difficulty":"심화"},
  {"id":"umxdb4epqefw2","category":"리눅스 구조","question":"리눅스 4계층 구조에서 가장 안쪽(하위) 계층은 커널이다.","answer":false,"explanation":"안쪽부터 하드웨어 → 커널 → 쉘 → 응용 프로그램 순이므로 가장 안쪽은 하드웨어이고 커널은 그 바로 위이다. [p.8]","source":"3장 [p.8]","difficulty":"심화"},
];
