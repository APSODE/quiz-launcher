// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"3장","title":"3장 Linux 개요 OX 9문제","topic":"Linux 개요","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4d5xjgzv","category":"리눅스 개요","question":"리눅스(Linux)라는 이름은 개발자 이름 Linus와 운영체제 이름 Unix를 합쳐 만든 것이다.","answer":true,"explanation":"Linux는 `Linus + Unix`에서 온 이름이다 [p.2]","difficulty":"기초","source":"3장 [p.2]"},
  {"id":"umxdb4d5yi7gr","category":"리눅스 특징","question":"리눅스는 공개 SW이므로 공개 SW의 단점 때문에 안전성과 보안성이 떨어진다.","answer":false,"explanation":"리눅스는 많은 개발자의 참여로 공개 SW의 단점을 극복해 안전성과 보안성이 뛰어나다 [p.5]","difficulty":"표준","source":"3장 [p.5]"},
  {"id":"umxdb4d5z98mg","category":"리눅스 특징","question":"리눅스는 원시 코드를 쉽게 얻고 수정할 수 있어 유연성과 확장성이 높다.","answer":true,"explanation":"POSIX 지원과 원시 코드의 용이한 획득·수정 덕분에 리눅스는 유연성과 확장성이 높다 [p.5]","difficulty":"기초","source":"3장 [p.5]"},
  {"id":"umxdb4d6079sp","category":"리눅스 특징","question":"리눅스는 UNIX를 x86 시스템에 최적화한 운영체제로, 고가형 서버에 적합하다는 것이 장점이다.","answer":false,"explanation":"UNIX를 x86 시스템에 최적화해 가격 대비 성능이 우수하므로 저가형 서버에 적합하다 [p.5]","difficulty":"표준","source":"3장 [p.5]"},
  {"id":"umxdb4d618nn8","category":"리눅스 특징","question":"리눅스는 가상 메모리를 사용한다.","answer":true,"explanation":"리눅스는 가상 메모리를 사용하고 동적 라이브러리를 지원한다 [p.7]","difficulty":"기초","source":"3장 [p.7]"},
  {"id":"umxdb4d62nyr8","category":"프롬프트","question":"프롬프트 설정 형식 `\\u@\\h:\\w`에서 `\\w`는 현재 작업 디렉터리(working directory)를 의미한다.","answer":true,"explanation":"`\\u@\\h:\\w`는 각각 username, hostname, working directory를 의미한다 [p.14]","difficulty":"기초","source":"3장 [p.14]"},
  {"id":"umxdb4d63gqx1","category":"쉘 설정 파일","question":"bash 사용자가 터미널에 입력한 모든 명령의 기록은 홈 디렉터리의 `.bashrc` 파일에 저장된다.","answer":false,"explanation":"입력한 명령은 `.bash_history`에 저장되며, `.bashrc`는 쉘 리소스·프롬프트 설정 파일이다 [p.14, p.15]","difficulty":"표준","source":"3장 [p.15]"},
  {"id":"umxdb4d64t0c5","category":"명령 구조","question":"리눅스 명령어의 옵션은 영문 소문자로만 구성된다.","answer":false,"explanation":"옵션은 `-` 또는 `--`로 시작하며 영문 대소문자로 구성된다 [p.16]","difficulty":"심화","source":"3장 [p.16]"},
  {"id":"umxdb4d650uxi","category":"기초 명령어","question":"리눅스 기초 명령어 `date`는 날짜와 시간을 출력만 할 수 있고 설정할 수는 없다.","answer":false,"explanation":"`date`는 날짜와 시간을 출력하거나 설정하는 명령이다 [p.19]","difficulty":"표준","source":"3장 [p.19]"},
];
