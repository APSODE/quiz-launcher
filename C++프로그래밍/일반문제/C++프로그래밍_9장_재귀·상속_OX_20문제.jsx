// 교체 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"9장","title":"9장 재귀·상속 OX 16문제","topic":"재귀·상속","uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42nbtsuynr","category":"재귀","question":"재귀적으로 생각할 때 스택 동작이나 중단된 계산 같은 세부 사항은 컴퓨터에 맡기는 것은 추상화와 은닉 원칙에 해당한다.","answer":true,"explanation":"재귀적 사고는 세부 구현을 컴퓨터에 맡기고 전체적인 상황만 고려하는 추상화와 은닉 원칙을 따른다. [재귀 p.9]","source":"9장 재귀 p.9","difficulty":"표준"},
  {"id":"umx42nbtt9f75","category":"재귀","question":"재귀 함수는 void형 함수로만 작성할 수 있다.","answer":false,"explanation":"재귀 함수는 void 함수에 제한되지 않으며 어떤 자료형의 값도 반환할 수 있다. [재귀 p.7]","source":"9장 재귀 p.7","difficulty":"기초"},
  {"id":"umx42nbtu5pwg","category":"재귀","question":"재귀로 해결할 수 있는 문제 중에는 반복문으로 해결할 수 없는 문제가 있다.","answer":false,"explanation":"재귀로 완수되는 모든 과제는 반복(비재귀) 버전으로도 완수할 수 있다. [재귀 p.6]","source":"9장 재귀 p.6","difficulty":"표준"},
  {"id":"umx42nbtv5woa","category":"재귀","question":"재귀 함수는 반복문보다 실행 속도가 빠르고 기억장소를 적게 사용한다.","answer":false,"explanation":"재귀는 함수 스택을 사용하므로 반복에 비해 느리게 동작하고 더 많은 기억장소를 사용한다. [재귀 p.5~6]","source":"9장 재귀 p.6","difficulty":"기초"},
  {"id":"umx42nbtwf6rb","category":"재귀","question":"재귀 호출이 스택에 쌓이면 가장 먼저 호출된 함수부터 스택에서 제거된다.","answer":false,"explanation":"각 재귀 호출은 스택에 쌓였다가 완료되면 가장 마지막에 쌓인 호출부터 스택에서 제거된다. [재귀 p.5]","source":"9장 재귀 p.5","difficulty":"표준"},
  {"id":"umx42nbtxcg5y","category":"재귀","question":"종료 조건이 없는 재귀 함수는 컴파일 오류를 발생시킨다.","answer":false,"explanation":"컴파일 오류가 아니라 실행 중 무한 재귀에 빠져 스택 크기를 초과함으로써 스택 오버플로우가 발생한다. [재귀 p.4~5]","source":"9장 재귀 p.5","difficulty":"표준"},
  {"id":"umx42nbtzrfv2","category":"재귀","question":"꼬리 재귀는 컴파일러가 반복 함수로 자동 변환할 수 있다.","answer":true,"explanation":"꼬리 재귀는 재귀 호출 후 추가 계산 없이 즉시 반환되므로 컴파일러가 효과적인 반복 함수로 자동 변환할 수 있다. [재귀 p.10]","source":"9장 재귀 p.10","difficulty":"표준"},
  {"id":"umx42nbu2liyf","category":"접근 제어","question":"파생 클래스는 기반 클래스의 private 멤버 변수에 이름으로 직접 접근할 수 있다.","answer":false,"explanation":"파생 클래스는 기반 클래스의 private 멤버를 상속받지만 이름으로 직접 접근할 수 없다. [상속 p.11, p.28]","source":"9장 상속 p.11","difficulty":"기초"},
  {"id":"umx42nbu3w56g","category":"접근 제어","question":"파생 클래스에서 기반 클래스의 private 멤버 변수는 기반 클래스의 accessor나 mutator 함수를 통해 간접적으로 접근해야 한다.","answer":true,"explanation":"private 멤버 변수는 직접 접근이 불가하므로 기반 클래스가 제공하는 accessor 또는 mutator 멤버 함수를 통해 접근해야 한다. [상속 p.11]","source":"9장 상속 p.11","difficulty":"표준"},
  {"id":"umx42nbu4o1jn","category":"접근 제어","question":"기반 클래스의 private 멤버 함수는 파생 클래스에 상속되지 않는다.","answer":true,"explanation":"기반 클래스의 private 멤버 함수는 해당 클래스 내부의 협조자 함수이므로 파생 클래스에서 사용할 수 없으며 상속되지 않는다. [상속 p.11, p.28]","source":"9장 상속 p.11","difficulty":"표준"},
  {"id":"umx42nbu5z89r","category":"접근 제어","question":"private 상속 시 기반 클래스의 public 멤버는 파생 클래스에서 private으로 상속된다.","answer":true,"explanation":"private 상속에서는 기반 클래스의 public과 protected 멤버가 모두 파생 클래스의 private으로 상속된다. [상속 p.20~21]","source":"9장 상속 p.20","difficulty":"심화"},
  {"id":"umx42nbu7w0xc","category":"생성자·소멸자","question":"기반 클래스의 생성자, 소멸자, 복사 생성자, 할당 연산자는 파생 클래스에 상속된다.","answer":false,"explanation":"기반 클래스의 생성자, 소멸자, 복사 생성자, 할당 연산자는 파생 클래스에 상속되지 않는다. [상속 p.17]","source":"9장 상속 p.17","difficulty":"표준"},
  {"id":"umx42nbu87hrk","category":"생성자·소멸자","question":"파생 클래스 생성자에서 기반 클래스 생성자를 명시적으로 호출하지 않으면 디폴트 기반 클래스 생성자가 자동으로 호출된다.","answer":true,"explanation":"파생 클래스 생성자는 기반 클래스 생성자를 먼저 호출하며, 명시하지 않으면 디폴트 기반 클래스 생성자가 자동 호출된다. [상속 p.10]","source":"9장 상속 p.10","difficulty":"기초"},
  {"id":"umx42nbu94iei","category":"생성자·소멸자","question":"파생 클래스의 객체가 소멸될 때는 기반 클래스의 소멸자가 파생 클래스의 소멸자보다 먼저 실행된다.","answer":false,"explanation":"소멸자는 생성자 호출 순서의 역순으로 실행되므로 파생 클래스 소멸자가 먼저 실행된 뒤 기반 클래스 소멸자가 자동 호출된다. [상속 p.19]","source":"9장 상속 p.19","difficulty":"심화"},
  {"id":"umx42nbuay92b","category":"생성자·소멸자","question":"파생 클래스에 포인터 멤버가 있는 경우 복사 생성자와 할당 연산자를 직접 정의해야 한다.","answer":true,"explanation":"정의하지 않으면 디폴트 버전이 자동 생성되지만, 포인터 멤버가 있는 경우에는 직접 정의해야 한다. [상속 p.17]","source":"9장 상속 p.17","difficulty":"심화"},
  {"id":"umx42nbubmcg8","category":"클래스 관계","question":"한 클래스가 다른 클래스의 객체를 멤버 변수로 포함하는 has-a 관계에서도 상속을 사용하는 것이 적절하다.","answer":false,"explanation":"상속은 is-a 관계에서만 사용해야 하며, 다른 클래스 객체를 멤버로 포함하는 경우는 연관(has-a) 관계로 설계한다. [상속 p.23~25]","source":"9장 상속 p.23","difficulty":"표준"},
];
