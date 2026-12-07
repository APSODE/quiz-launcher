// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"3장","title":"3장 Linux 개요 단답 4문제","topic":"Linux 개요","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4fh9qyuz","category":"리눅스 특징","question":"한 리눅스 시스템을 여러 명이 함께 쓸 수 있다는 리눅스의 특징을 무엇이라 하는가? (한글 또는 영문)","answers":["다중 사용자","다중사용자","Multi-User","MultiUser","Multi User","멀티유저","멀티 유저","다중 사용자(Multi-User)"],"displayAnswer":"다중 사용자","hint":"작업(태스크) 수가 아니라 사람 수에 관한 특징이다.","explanation":"리눅스는 다중 사용자(Multi-User)와 다중 처리(Multi-Tasking)를 지원한다. [p.5]","source":"3장 [p.5]","difficulty":"기초"},
  {"id":"umxdb4fhapd41","category":"리눅스 특징","question":"리눅스의 이식성이 뛰어난 이유는 대부분 어떤 프로그래밍 언어로 작성되었기 때문인가? (언어 이름만)","answers":["C","C언어","C 언어"],"displayAnswer":"C","hint":"특정 CPU에 묶인 어셈블리가 아니라 운영체제 구현에 널리 쓰이는 고급 언어를 떠올린다.","explanation":"리눅스는 대부분 C언어로 작성되어 이식성이 뛰어나다. [p.5]","source":"3장 [p.5]","difficulty":"기초"},
  {"id":"umxdb4fhb7311","category":"파일 구조","question":"리눅스의 계층적 트리(Tree) 파일 구조에서 정점(꼭대기)에 있는 디렉터리를 기호로 쓰면? (기호만)","answers":["/"],"displayAnswer":"/","hint":"사용자마다 다른 홈(~)이 아니라, 모든 디렉터리를 품는 트리 전체의 맨 위 지점을 가리키는 기호이다.","explanation":"리눅스는 root(/)를 정점으로 한 계층적 트리(Tree) 파일 구조를 가지므로 정점 디렉터리의 기호는 `/`이다. [p.7]","source":"3장 [p.7]","difficulty":"기초"},
  {"id":"umxdb4fhc1gmg","category":"리눅스 개요","question":"리눅스 커널에 문서 편집기·컴파일러·웹 서버 같은 응용 프로그램을 제공한 프로젝트의 이름을 함께 붙여 부르는, 결합된 형태의 리눅스 명칭은?","answers":["GNU/리눅스","GNU/Linux","GNU 리눅스","GNU리눅스","GNU / 리눅스","GNU Linux","그누/리눅스","그누 리눅스","그누리눅스"],"displayAnswer":"GNU/리눅스","hint":"커널 개발자뿐 아니라 응용 프로그램을 제공한 쪽까지 이름에 드러낸 표기다.","explanation":"GNU 프로젝트가 리눅스 커널에 응용 프로그램을 제공하면서 GNU/리눅스가 형성되었다. [p.3]","source":"3장 [p.3]","difficulty":"기초"},
];
