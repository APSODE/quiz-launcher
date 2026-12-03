// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"4장","title":"4장 Linux 명령 1 계산·응용 모의고사","topic":"Linux 명령 1","scopeRev":3,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7eaes7gqem","category":"접근 권한","question":"`chmod 444 파일`을 실행하면 권한은 `-r--r--r--`가 된다.","answer":true,"explanation":"`4`는 `r--`이므로 소유자·그룹·기타 사용자 모두 읽기 권한만 갖는다. [p.22]","difficulty":"표준","source":"4장 [p.22]"},
  {"id":"umx7eaes8v5j2","category":"접근 권한 계산","question":"접근 권한 `rw-r--r--`를 `chmod` 숫자 모드로 나타내면? (숫자만)","answers":["644","0644"],"displayAnswer":"644","explanation":"소유자 `rw-`=4+2=6, 그룹 `r--`=4, 기타 사용자 `r--`=4이므로 644다. [p.21]","difficulty":"표준","source":"4장 [p.21]"},
  {"id":"umx7eaes9g08o","category":"umask","question":"`umask 077`을 설정한 뒤 `touch`로 새 일반 파일을 만들었다. `ls -l`에 표시되는 이 파일의 권한 문자열은? (파일 종류 기호 포함 10글자)","answers":["-rw-------","rw-------"],"displayAnswer":"-rw-------","explanation":"마스크 `077`은 그룹과 기타 사용자에게 모든 권한을 주지 않으므로 일반 파일 기본 권한 `rw-rw-rw-`에서 그룹·기타 권한이 빠져 `-rw-------`가 된다. [p.23]","difficulty":"표준","source":"4장 [p.23]"},
  {"id":"umx7eaesaluke","category":"umask","question":"`umask`가 기본값 `0002`인 상태에서 `touch`로 새 일반 파일을 만들면 그 파일의 권한을 숫자 모드로 나타내면? (숫자만)","answers":["664","0664"],"displayAnswer":"664","explanation":"`0002`는 기타 사용자 쓰기 권한을 제외하므로 기본 권한 `rw-rw-rw-`가 `rw-rw-r--`가 되고, 이는 6·6·4로 664다. [p.21, p.23]","difficulty":"심화","source":"4장 [p.23]"},
  {"id":"umx7eaesbxspw","category":"링크","question":"어떤 파일의 링크를 만들었더니 `ls -i`로 본 inode 번호가 원본과 같고 `ls -l`에서 파일 종류가 `-`로 표시되며 링크 수가 늘었다. 이 링크를 만든 명령은? (옵션 없이 명령어만)","answers":["ln"],"displayAnswer":"ln","explanation":"원본과 inode 번호를 공유하고 일반 파일(`-`)로 표시되며 링크 수가 증가하는 것은 `ln`으로 만든 하드 링크다. [p.16]","difficulty":"표준","source":"4장 [p.16]"},
  {"id":"umx7eaescpepz","category":"ls 옵션","question":"`ls -F` 출력에서 이름 뒤에 `@`가 붙은 항목을 `ls -l`로 확인하면 권한 문자열 맨 앞에 표시되는 파일 종류 기호는? (영문자 하나)","answers":["l"],"displayAnswer":"l","explanation":"`ls -F`의 `@`는 심볼릭 링크를 뜻하며, 심볼릭 링크는 `ls -l`에서 `l`(`lrwxrwxrwx`)로 표시된다. [p.8, p.16]","difficulty":"심화","source":"4장 [p.8, p.16]"},
];
