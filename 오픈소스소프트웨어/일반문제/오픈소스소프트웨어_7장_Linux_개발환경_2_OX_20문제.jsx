// 교체 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"7장","title":"7장 Linux 개발환경 2 OX 20문제","topic":"Linux 개발환경 2","scopeRev":3,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42lty6timq","category":"쉘 스크립트 기초","question":"쉘 스크립트 파일은 확장자를 가지지 않거나 .sh 확장자를 가진다.","answer":true,"explanation":"쉘 스크립트는 쉘 명령을 순차적으로 실행하는 배치 코드로, 파일 확장자가 없거나 .sh 확장자를 사용한다. [p.2]","source":"7장 p.2","difficulty":"기초"},
  {"id":"umx7ead8necrm","category":"쉘 스크립트 기초","question":"쉘 스크립트 첫 줄의 인터프리터 지정 구문(#!)에는 /bin/bash 같은 쉘뿐만 아니라 /usr/bin/python이나 /usr/bin/perl도 사용할 수 있다.","answer":true,"explanation":"쉘 스크립트 첫 줄의 인터프리터 지정에는 #!/bin/sh, #!/bin/bash 등의 쉘 외에도 #!/usr/bin/perl, #!/usr/bin/python 등을 사용할 수 있다. [p.4]","difficulty":"기초","source":"7장 p.4 [p.4]"},
  {"id":"umx7ead8orvlt","category":"쉘 스크립트 기초","question":"텍스트 편집기로 작성한 쉘 스크립트는 chmod로 실행 권한을 설정하지 않아도 ./스크립트명.sh 형태로 직접 실행할 수 있다.","answer":false,"explanation":"쉘 스크립트를 ./스크립트명.sh 형태로 직접 실행하려면 작성 및 저장 후 chmod 명령으로 실행 권한(711 또는 755)을 먼저 설정해야 한다. [p.3]","difficulty":"표준","source":"7장 p.3 [p.3]"},
  {"id":"umx42lty9b4go","category":"쉘 스크립트 기초","question":"쉘 스크립트에서 주석문은 #으로 시작한다.","answer":true,"explanation":"쉘 스크립트는 첫 줄 인터프리터 정의 이후 # 기호로 주석문을 작성한다. [p.4]","source":"7장 p.4","difficulty":"기초"},
  {"id":"umx42ltya4hu1","category":"변수와 입출력","question":"쉘 변수는 별도의 선언 과정 없이 변수명에 값을 곧바로 저장할 수 있다.","answer":true,"explanation":"쉘 변수는 사전 선언 없이 값을 바로 대입할 수 있으며, 참조할 때는 $변수명 형식을 사용한다. [p.5]","source":"7장 p.5","difficulty":"기초"},
  {"id":"umx42ltyb7m76","category":"변수와 입출력","question":"쉘 변수에 값을 배정할 때는 a = 10처럼 등호(=) 양쪽에 공백을 띄워야 한다.","answer":false,"explanation":"쉘 변수에 값을 배정할 때는 등호(=) 양쪽에 공백 없이 a=10처럼 붙여 써야 한다. [p.5]","source":"7장 p.5","difficulty":"기초"},
  {"id":"umx42ltyckl5i","category":"변수와 입출력","question":"세미콜론(;)을 사용하면 여러 명령을 한 줄에 이어서 작성할 수 있다.","answer":true,"explanation":"쉘 스크립트에서 세미콜론(;)은 여러 명령을 한 줄에 구분하여 연속 작성할 때 사용한다. [p.5]","source":"7장 p.5","difficulty":"표준"},
  {"id":"umx42ltyddwxb","category":"연산","question":"expr 연산식은 반드시 역따옴표(`)로 묶어서 작성해야 한다.","answer":true,"explanation":"expr을 이용한 정수 연산에서는 연산식을 역따옴표(`)로 묶고 연산자와 피연산자 사이에 공백을 두어야 한다. [p.8]","source":"7장 p.8","difficulty":"표준"},
  {"id":"umx42ltyes1z7","category":"연산","question":"expr 명령은 괄호가 포함된 복잡한 수식도 계산할 수 있다.","answer":false,"explanation":"expr은 정수 간 기본 사칙연산과 나머지 연산만 수행하며, 괄호를 포함해야 하는 복잡한 연산식은 처리할 수 없다. [p.8]","source":"7장 p.8","difficulty":"표준"},
  {"id":"umx42ltyfmy16","category":"연산","question":"bc 명령을 옵션 없이 단독 실행하면 1/6의 결과가 소수로 계산되어 출력된다.","answer":false,"explanation":"bc를 -l 옵션 없이 단독 실행하면 1/6의 결과는 0으로 출력된다. [p.9]","source":"7장 p.9","difficulty":"심화"},
  {"id":"umx42ltyg0gds","category":"연산","question":"bc는 거듭제곱(^)과 제곱근(sqrt()) 같은 복잡한 실수 연산을 지원한다.","answer":true,"explanation":"bc는 실수 연산을 비롯해 거듭제곱(^), 논리 연산, 괄호 연산, 제곱근(sqrt()) 등을 지원한다. [p.9]","source":"7장 p.9","difficulty":"표준"},
  {"id":"umx42ltyhjdhu","category":"조건문","question":"if 조건문에서 대괄호와 내부 조건식은 if [$A -eq $B]처럼 붙여 써야 한다.","answer":false,"explanation":"if 조건문의 대괄호([ ]) 안쪽은 반드시 공백 한 칸을 띄워 if [ $A -eq $B ]처럼 작성해야 한다. [p.10]","source":"7장 p.10","difficulty":"기초"},
  {"id":"umx42ltyiao00","category":"조건문","question":"문자열 비교 조건 연산자 -n은 문자열이 빈 문자열(null)일 때 참이 된다.","answer":false,"explanation":"-n은 문자열이 비어 있지 않을 때(not null) 참이 되는 조건 연산자이다. [p.10]","source":"7장 p.10","difficulty":"표준"},
  {"id":"umx42ltyj84vp","category":"반복문","question":"while 반복문에서 무한 루프는 while true로 작성할 수 있다.","answer":true,"explanation":"while 반복문은 조건식이 참(TRUE)인 동안 반복하므로 while [ 1 ] 또는 while true로 무한 루프를 만든다. [p.13]","source":"7장 p.13","difficulty":"기초"},
  {"id":"umx42ltykx78z","category":"반복문","question":"until 반복문은 조건식이 참(TRUE)인 동안 문장을 반복 실행한다.","answer":false,"explanation":"until 반복문은 조건식이 거짓(FALSE)인 동안 반복하며, 참인 동안 반복하는 것은 while이다. [p.14]","source":"7장 p.14","difficulty":"표준"},
  {"id":"umx42ltyl67f4","category":"반복문","question":"until 반복문에서 무한 루프는 until false로 작성할 수 있다.","answer":true,"explanation":"until은 조건식이 거짓인 동안 계속 실행되므로 until false로 무한 루프를 구현할 수 있다. [p.14]","source":"7장 p.14","difficulty":"심화"},
  {"id":"umx42ltym0uuw","category":"패턴 검색","question":"case 문의 전체 종료는 end로 표기한다.","answer":false,"explanation":"case 문은 전체 종료를 case를 거꾸로 쓴 esac로 표기한다. [p.15]","source":"7장 p.15","difficulty":"표준"},
  {"id":"umx42ltynruhw","category":"디버깅","question":"bash 스크립트 전체의 실행 과정을 추적할 때는 bash -x로 실행하거나 스크립트 첫 줄에 #!/bin/bash -x를 지정한다.","answer":true,"explanation":"-x 옵션은 bash 스크립트 전체의 실행 과정을 추적·디버깅할 때 사용한다. [p.17]","source":"7장 p.17","difficulty":"심화"},
  {"id":"umx42ltyo45rg","category":"함수","question":"함수를 정의할 때는 반드시 function 키워드를 생략하지 않고 명시해야 한다.","answer":false,"explanation":"함수는 [function] 함수명() { ... } 형식으로 정의하며 function 키워드는 생략할 수 있다. [p.18]","source":"7장 p.18","difficulty":"표준"},
  {"id":"umx42ltypadz0","category":"함수","question":"함수에서 return으로 반환한 값은 호출부에서 역따옴표(`함수명`)로 변수에 저장해 확인한다.","answer":false,"explanation":"역따옴표로 출력 값을 캡처하는 방식은 함수 내에서 echo로 출력할 때 사용하며, return 반환 값은 특수 변수로 확인한다. [p.18]","source":"7장 p.18","difficulty":"심화"},
];
