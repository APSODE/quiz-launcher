// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"3장","title":"3장 Linux 개요 단답 5문제","topic":"Linux 개요","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4dxpn8y2","category":"리디렉션","question":"`sort ___ list.txt`처럼 파일의 내용을 프로세스의 입력으로 넘길 때 쓰는 리디렉션 기호는? (기호만)","answers":["<"],"displayAnswer":"<","hint":"출력을 파일로 보내는 기호와 방향이 반대입니다.","explanation":"`sort < list.txt`는 list.txt의 내용을 sort 프로세스의 입력으로 사용한다 [p.7]","difficulty":"표준","source":"3장 [p.7]"},
  {"id":"umxdb4dxq7pir","category":"리디렉션","question":"프로그램의 출력 결과를 파일로 저장하되, 기존 내용 끝에 추가하지 않고 새로 쓰는 리디렉션 기호는? (기호만)","answers":[">"],"displayAnswer":">","hint":"파일 끝에 첨삭하는 리디렉션 기호와 비교해 보세요.","explanation":"`ls > list.txt`는 출력 결과를 파일로 저장하며, 덮어쓰지 않고 끝에 추가하려면 `>>`를 쓴다 [p.7, p.20]","difficulty":"표준","source":"3장 [p.7]"},
  {"id":"umxdb4dxr259m","category":"기초 명령어","question":"달력(부활절 날짜 포함)을 출력하는 리눅스 기초 명령어는? (영문 소문자)","answers":["cal"],"displayAnswer":"cal","hint":"날짜·시간을 출력하는 명령(date)과는 다른 명령입니다.","explanation":"`cal`은 달력 및 부활절 날짜를 출력한다 [p.19]","difficulty":"기초","source":"3장 [p.19]"},
  {"id":"umxdb4dxsj3bt","category":"기초 명령어","question":"터미널 화면에 출력된 내용을 지우는 리눅스 기초 명령어는? (영문 소문자)","answers":["clear"],"displayAnswer":"clear","hint":"터미널 에뮬레이터를 종료하는 명령(exit)과 혼동하지 마세요.","explanation":"`clear`는 터미널 화면을 지우고, `exit`는 터미널 에뮬레이터를 종료한다 [p.19]","difficulty":"기초","source":"3장 [p.19]"},
  {"id":"umxdb4dxtrz5c","category":"리눅스 구조","question":"리눅스 4계층 구조의 최상위 계층으로, 문서 편집·네트워크/시스템 관리·개발 도구 등이 속하는 계층은?","answers":["응용 프로그램","응용프로그램","응용","Application","애플리케이션","어플리케이션","응용 프로그램(Application)","응용프로그램(Application)","응용 프로그램 계층","응용프로그램 계층"],"displayAnswer":"응용 프로그램","hint":"하드웨어에서 가장 먼 바깥쪽 계층으로, 바로 아래에 명령을 해석하는 쉘이 있습니다.","explanation":"리눅스는 하드웨어 → 커널 → 쉘 → 응용 프로그램 순이며, 응용 프로그램 계층에 문서 편집·관리·개발 도구가 속한다 [p.8]","difficulty":"표준","source":"3장 [p.8]"},
];
