// 교체 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"1장","title":"1장 기초·제어·함수 OX 19문제","topic":"기초·제어·함수","uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42omni7qrg","category":"자료형","question":"C++에는 `byte` 자료형이 없다.","answer":true,"explanation":"C++에는 `byte` 자료형이 존재하지 않는다. [기초+제어 p.8~9]","difficulty":"기초","source":"1장 기초+제어 p.8~9"},
  {"id":"umx42omnjghxf","category":"자료형","question":"`string`은 C++의 기본 자료형이다.","answer":false,"explanation":"`string`은 기본 자료형이 아니라 `#include <string>`이 필요한 미리 정의된 클래스이다. [기초+제어 p.8~9]","difficulty":"표준","source":"1장 기초+제어 p.8~9"},
  {"id":"umx42omnkbl7d","category":"콘솔 입출력","question":"`cerr` 객체는 `<iostream>` 라이브러리에 정의되어 있다.","answer":true,"explanation":"`cin`, `cout`, `cerr`는 모두 `<iostream>`에 정의되어 있으며 `cerr`는 오류 출력을 구분할 때 쓴다. [기초+제어 p.18, p.22]","difficulty":"기초","source":"1장 기초+제어 p.18, p.22"},
  {"id":"umx42omnljp3q","category":"자동 형 변환","question":"`17 / 5.5`를 계산할 때 컴파일러는 `17`을 `17.0`으로 자동 변환한다.","answer":true,"explanation":"연산 시 컴파일러가 피연산자의 자료형을 자동으로 변환하며, 이 예에서 `17`은 `17.0`이 된다. [기초+제어 p.16]","difficulty":"기초","source":"1장 기초+제어 p.16"},
  {"id":"umx42omnmy76f","category":"부울 변환","question":"부울 값으로 변환할 때 0이 아닌 음수 값은 `false`로 평가된다.","answer":false,"explanation":"`0`만 `false`이고 `0`이 아닌 모든 값은 `true`로 평가된다. [기초+제어 p.35]","difficulty":"표준","source":"1장 기초+제어 p.35"},
  {"id":"umx42omnnwcox","category":"단락회로 평가","question":"`x`가 0일 때 `(x > 1) && (y++)`를 평가하면 `y`는 1 증가한다.","answer":false,"explanation":"앞 조건 `(x > 1)`이 거짓이면 단락회로 평가로 뒤의 `(y++)`가 평가되지 않아 `y`는 그대로이다. [기초+제어 p.35]","difficulty":"표준","source":"1장 기초+제어 p.35"},
  {"id":"umx42omnoqto9","category":"부작용","question":"`myArray[i] = i++;`는 컴파일러에 따라 동작이 달라질 수 있다.","answer":true,"explanation":"후위 증가 시점이 컴파일러마다 다를 수 있는 부작용(Side Effect)이 있으므로 `myArray[i] = i; i++;`처럼 분리해야 한다. [기초+제어 p.46]","difficulty":"표준","source":"1장 기초+제어 p.46"},
  {"id":"umx42omnpgc4m","category":"switch문","question":"`switch`문에서 `case` 끝의 `break;`를 생략하면 다음 `case` 문장까지 계속 실행된다.","answer":true,"explanation":"`break;`가 없으면 실행이 다음 `case`로 이어진다. [기초+제어 p.37]","difficulty":"기초","source":"1장 기초+제어 p.37"},
  {"id":"umx42omnqs5oe","category":"반복문","question":"`do-while` 루프는 조건이 처음부터 거짓이면 본체를 한 번도 실행하지 않는다.","answer":false,"explanation":"`do-while`은 항상 1회 이상 본체를 실행한다. [기초+제어 p.39]","difficulty":"표준","source":"1장 기초+제어 p.39"},
  {"id":"umx42omnro0of","category":"break와 continue","question":"`continue`는 반복문을 즉시 탈출한다.","answer":false,"explanation":"반복문을 즉시 탈출하는 것은 `break`이고, `continue`는 남은 본문을 건너뛰고 반복 제어 처음으로 이동한다. [기초+제어 p.42]","difficulty":"표준","source":"1장 기초+제어 p.42"},
  {"id":"umx42omnsl72h","category":"중첩 반복문 탈출","question":"중첩 반복문을 빠져나갈 때는 `goto` 사용이 권장된다.","answer":false,"explanation":"`goto`는 제어 흐름을 해치므로 절대 사용하지 않으며 `break`, 반복 변수 변경, `flag` 변수를 사용한다. [기초+제어 p.43]","difficulty":"기초","source":"1장 기초+제어 p.43"},
  {"id":"umx42omnt91x7","category":"C++11 초기화","question":"C++11에서 `unsigned val6 = {-3};`은 오류 없이 컴파일된다.","answer":false,"explanation":"`{}` 초기화는 데이터 손실(축소 변환)이 발생하면 컴파일 오류를 내며, 음수를 `unsigned`에 넣는 것도 이에 해당한다. [기초+제어 p.45]","difficulty":"심화","source":"1장 기초+제어 p.45"},
  {"id":"umx42omnur9pb","category":"전처리 지시자","question":"`#include` 전처리 지시자는 프로그램이 컴파일된 뒤에 실행된다.","answer":false,"explanation":"전처리 지시자는 컴파일되기 전에 먼저 실행되어 라이브러리 파일을 복사한다. [기초+제어 p.29]","difficulty":"기초","source":"1장 기초+제어 p.29"},
  {"id":"umx42omnvacuo","category":"연산자 우선순위","question":"논리 연산자 `&&`는 `||`보다 우선순위가 높다.","answer":true,"explanation":"논리 연산은 `&&` → `||` 순으로 우선순위가 정해져 있다. [기초+제어 p.33~34]","difficulty":"표준","source":"1장 기초+제어 p.33~34"},
  {"id":"umx42omnwx4ux","category":"함수 오버로딩","question":"오버로딩된 함수 호출을 해결할 때 컴파일러는 호환되는 시그니처보다 정확히 일치하는 시그니처를 먼저 찾는다.","answer":true,"explanation":"1단계로 정확히 일치하는 시그니처를, 2단계로 호환되는 시그니처를 찾는다. [함수 p.30]","difficulty":"표준","source":"1장 함수 p.30"},
  {"id":"umx42omnxny61","category":"main 함수","question":"`main()` 함수는 운영체제가 호출한다.","answer":true,"explanation":"`main()`은 프로그램에 오직 하나 존재하며 운영체제가 호출한다. [함수 p.13]","difficulty":"기초","source":"1장 함수 p.13"},
  {"id":"umx42omny57z7","category":"Call-by-Value","question":"Call-by-Value 매개변수로 작성한 `swap` 함수는 호출한 쪽의 두 변수 값을 서로 바꾼다.","answer":false,"explanation":"Call-by-Value는 실제 인자의 복사본을 전달하므로 원본을 수정할 수 없어 `swap`이 동작하지 않는다. [함수 p.19]","difficulty":"표준","source":"1장 함수 p.19"},
  {"id":"umx42omnzagvl","category":"매개변수 전달","question":"하나의 함수 매개변수 리스트에는 Call-by-Value와 Call-by-Reference를 혼합해 사용할 수 없다.","answer":false,"explanation":"한 함수의 매개변수 리스트에 두 방식을 혼합하여 사용할 수 있다. [함수 p.26]","difficulty":"표준","source":"1장 함수 p.26"},
  {"id":"umx42omo0px5f","category":"디폴트 인자","question":"디폴트 인자는 함수 선언부와 함수 정의부 모두에 동일하게 표기해야 한다.","answer":false,"explanation":"디폴트 인자는 함수 선언(프로토타입)에만 명시하며 정의부에 중복 표기하지 않는다. [함수 p.31~32]","difficulty":"표준","source":"1장 함수 p.31~32"},
];
