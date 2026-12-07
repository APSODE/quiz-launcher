// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"7장","title":"7장 Linux 개발환경 2 단답 5문제","topic":"Linux 개발환경 2","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb3j7bxlir","category":"expr 연산자","question":"`expr`을 이용한 정수 연산에서 나머지 연산을 표기하는 기호는? (기호만)","answers":["%"],"displayAnswer":"%","hint":"사칙연산 기호 네 가지와 함께 `expr`이 지원하는 다섯 번째 연산자다.","explanation":"`expr`에서 사용 가능한 연산자는 `+`, `-`, `\\*`, `/`, `%`이며 나머지 연산은 `%`로 표기한다. [p.8]","source":"7장 [p.8]","difficulty":"기초"},
  {"id":"umxdb3j7cfi4s","category":"문자열 비교 연산자","question":"`if` 조건문에서 문자열이 비어 있지 않을 때(not null) 참이 되는 조건 연산자는? (하이픈 포함)","answers":["-n"],"displayAnswer":"-n","hint":"빈 문자열(null)일 때 참이 되는 `-z`와 반대되는 연산자다.","explanation":"문자열 비교에서 `-z 문자열`은 null일 때, `-n 문자열`은 not null일 때 참이다. [p.10]","source":"7장 [p.10]","difficulty":"표준"},
  {"id":"umxdb3j7dkorv","category":"if 조건문","question":"`if [ 조건식 ]` 다음에 조건이 참일 때 실행할 문장들의 시작을 알리는 키워드는?","answers":["then"],"displayAnswer":"then","hint":"`elif [ 조건식 ]` 뒤에도 똑같이 이어서 쓰는 키워드다.","explanation":"조건문은 `if [ 조건식 ] then ... elif [ 조건식 ] then ... else ... fi` 형식으로 작성한다. [p.11]","source":"7장 [p.11]","difficulty":"기초"},
  {"id":"umxdb3j7emwya","category":"반복문","question":"`while` 반복문과 달리 조건식이 거짓(FALSE)인 동안 문장을 반복 실행하는 반복문 키워드는? (영문 소문자)","answers":["until"],"displayAnswer":"until","hint":"조건식이 참(TRUE)이 되면 반복을 멈추며, `false`를 조건으로 주면 무한 루프가 된다.","explanation":"`while`은 조건식이 참(TRUE)인 동안 반복하고, `until`은 조건식이 거짓(FALSE)인 동안 반복한다. [p.13~14]","source":"7장 [p.12~14]","difficulty":"기초"},
  {"id":"umxdb3j7fve8x","category":"select","question":"`select` 문으로 만든 메뉴 기반 스크립트에서 반복되는 메뉴 입력을 끝내고 빠져나올 때 내부에 사용하는 명령은?","answers":["break"],"displayAnswer":"break","hint":"`select`는 `#?` 프롬프트로 입력을 계속 받으므로, 반복을 멈추는 제어 명령이 필요하다.","explanation":"`select` 문은 메뉴를 반복 출력하므로 내부에 `case`와 `break`를 함께 사용해 메뉴 기반 스크립트를 구현한다. [p.16]","source":"7장 [p.16]","difficulty":"표준"},
];
