// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"7장","title":"7장 Linux 개발환경 2 OX 13문제","topic":"Linux 개발환경 2","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb3jz33kkb","category":"expr 연산","question":"쉘 스크립트에서 `` a=4; b=`expr $a \\* 3` ``를 실행하면 변수 `b`에 12가 저장된다.","answer":true,"explanation":"`$a`로 4를 참조하고, 역따옴표로 묶은 `expr` 식에서 곱셈을 `\\*`로 표기했으므로 4×3=12가 `b`에 저장된다. [p.5, p.8]","source":"7장 [p.8]","difficulty":"표준"},
  {"id":"umxdb3jz4u9zl","category":"expr 연산","question":"`` result=`expr 4 * 2` ``는 `expr`의 곱셈 표기 규칙에 맞게 작성된 식이다.","answer":false,"explanation":"`expr`에서 곱셈은 `*`를 그대로 쓰지 않고 `\\*`로 표기해야 한다. [p.8]","source":"7장 [p.8]","difficulty":"표준"},
  {"id":"umxdb3jz564lt","category":"expr vs bc","question":"`expr 7 / 2`를 실행하면 결과로 3.5가 출력된다.","answer":false,"explanation":"`expr`은 정수 연산 전용이므로 소수 결과를 내지 못하며, 실수 결과가 필요하면 `bc`를 사용한다. [p.8~9]","source":"7장 [p.8]","difficulty":"표준"},
  {"id":"umxdb3jz62r1u","category":"수치 비교","question":"변수 `A`와 `B`에 모두 5가 저장되어 있을 때 조건식 `[ $A -ge $B ]`는 참이다.","answer":true,"explanation":"`-ge`는 `>=`를 뜻하므로 두 값이 같으면 참이다. [p.10]","source":"7장 [p.10]","difficulty":"표준"},
  {"id":"umxdb3jz7cvul","category":"수치 비교","question":"변수 `A`와 `B`에 모두 7이 저장되어 있을 때 조건식 `[ $A -lt $B ]`는 참이다.","answer":false,"explanation":"`-lt`는 `<`(같음 미포함)를 뜻하므로 두 값이 같으면 거짓이다. [p.10]","source":"7장 [p.10]","difficulty":"심화"},
  {"id":"umxdb3jz8gjr5","category":"echo -n","question":"`echo -n \"A\"; echo \"B\"`를 실행하면 두 명령의 출력이 한 줄에 `AB`로 이어져 나타난다.","answer":true,"explanation":"`echo -n`은 개행문자 없이 `A`만 출력하므로 다음 `echo`의 `B`가 같은 줄에 이어진다. [p.6]","source":"7장 [p.6]","difficulty":"표준"},
  {"id":"umxdb3jz9w70r","category":"변수 참조","question":"`name=kim`으로 값을 배정한 뒤 `echo name`을 실행하면 `kim`이 출력된다.","answer":false,"explanation":"변수의 값을 참조하려면 `$변수명` 형식(`echo $name`)을 써야 한다. [p.5]","source":"7장 [p.5]","difficulty":"표준"},
  {"id":"umxdb3jzasu3d","category":"while","question":"`while [ 1 ]`로 작성한 `while` 반복문은 무한 루프가 된다.","answer":true,"explanation":"`while`의 무한 루프는 `while [ 1 ]` 또는 `while true`로 작성한다. [p.13]","source":"7장 [p.13]","difficulty":"기초"},
  {"id":"umxdb3jzbyiiz","category":"while vs until","question":"변수 `i`를 1로 시작해 반복할 때마다 1씩 증가시킨다면, `while [ $i -lt 4 ]` 반복문과 `until [ $i -ge 4 ]` 반복문은 문장을 같은 횟수만큼 반복 실행한다.","answer":true,"explanation":"`while`은 조건이 참인 동안, `until`은 조건이 거짓인 동안 반복하므로 두 반복문 모두 `i`가 1, 2, 3일 때 3번 실행된다. [p.13~14]","source":"7장 [p.13~14]","difficulty":"심화"},
  {"id":"umxdb3jzcc651","category":"계정 확인","question":"`cat /etc/passwd | grep ^$username`은 `/etc/passwd`에서 `$username` 계정명으로 시작하는 행을 검색한다.","answer":true,"explanation":"`useradd $username`으로 만든 계정은 이 명령으로 해당 계정명으로 시작하는 행을 찾아 확인한다. [p.7]","source":"7장 [p.7]","difficulty":"기초"},
  {"id":"umxdb3jzda1qr","category":"함수 반환","question":"`return`으로 값을 반환하는 함수를 `add 200 55`로 호출한 뒤 `echo hi`를 실행하고 그다음에 `echo $?`를 실행하면 `add`의 반환 값이 출력된다.","answer":false,"explanation":"`$?`는 직전에 실행한 함수나 명령의 반환 값을 담으므로, 반환 값을 보려면 함수 호출 바로 뒤에 `echo $?`를 실행해야 한다. [p.18]","source":"7장 [p.18]","difficulty":"심화"},
  {"id":"umxdb3jzeja0w","category":"select","question":"`select` 문을 쓸 때는 메뉴 항목 앞의 번호를 개발자가 `echo`로 직접 출력해야 한다.","answer":false,"explanation":"`select` 문은 명령 목록에 메뉴 번호와 `#?` 프롬프트를 자동으로 생성한다. [p.16]","source":"7장 [p.16]","difficulty":"표준"},
  {"id":"umxdb3jzfdvta","category":"주석 vs 인터프리터 지정","question":"쉘 스크립트 첫 줄의 `#!/bin/bash`는 `#`으로 시작하므로 일반 주석문처럼 아무 역할도 하지 않는다.","answer":false,"explanation":"주석문은 `#`으로 시작하지만, 첫 줄의 `#!인터프리터`는 스크립트를 처리할 인터프리터를 정의하는 구문이다. [p.4]","source":"7장 [p.4]","difficulty":"심화"},
];
