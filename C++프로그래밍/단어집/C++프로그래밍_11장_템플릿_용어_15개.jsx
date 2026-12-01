// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"11장","title":"11장 템플릿 용어 15개","topic":"템플릿","uploader":"apsode"};

const TERMS = [
  {"terms":["일반화","Generalization"],"group":"11장","desc":"자료형은 다르지만 실질적인 프로그램 논리가 같은 처리를 하나의 코드로 작성해 여러 상황에 적용하는 방법"},
  {"terms":["템플릿","Template"],"group":"11장","desc":"실제 자료형 대신 형 매개변수를 사용하여 함수와 클래스를 일반적으로 정의하는 C++ 기능(Java의 generic에 대응)"},
  {"terms":["템플릿 전위문","템플릿전위문","Template Prefix"],"group":"11장","desc":"template<typename T>처럼 뒤따라 나오는 정의가 템플릿임을 컴파일러에게 알리는 첫 번째 줄"},
  {"terms":["형 매개변수","형매개변수","Type Parameter"],"group":"11장","desc":"템플릿에서 실제 자료형 이름 대신 사용하는 매개변수(주로 T 사용)"},
  {"terms":["플레이스홀더","Placeholder"],"group":"11장","desc":"템플릿 자료형 위치에 사용하는 기호로, 주로 대문자 T(ype), E(lement), K(ey), N(umber), V(alue), R(esult) 등을 사용"},
  {"terms":["템플릿 인스턴스화","템플릿인스턴스화","Template Instantiation"],"group":"11장","desc":"컴파일 시점에 함수 호출에 필요한 자료형에 대해서만 컴파일러가 개별 함수 정의를 자동 생성하는 과정"},
  {"terms":["명시적 자료형 결정","명시적자료형결정"],"group":"11장","desc":"템플릿 호출 시 <자료형>을 직접 지정하여 형 매개변수의 타입을 결정하는 방법(예: smaller<double>(23, 67.2))"},
  {"terms":["알고리즘 추상화","알고리즘추상화"],"group":"11장","desc":"부수적인 세부 사항을 무시하고 핵심 논리에 집중해 어떤 유형의 변수에도 적용할 수 있도록 일반화하는 것"},
  {"terms":["템플릿 함수 특수화","템플릿함수특수화","특수화","Specialization","Template Function Specialization"],"group":"11장","desc":"template<>을 사용하여 특정 자료형(예: C 문자열 const char*)에 대해 별도의 함수 구현을 제공하는 기능"},
  {"terms":["함수 템플릿 오버로딩","함수템플릿오버로딩","오버로딩","Overloading","Function Template Overloading"],"group":"11장","desc":"이름은 같지만 매개변수 개수 등 시그니처가 다른 여러 개의 템플릿 함수를 정의하는 기능"},
  {"terms":["클래스 템플릿","클래스템플릿","Class Template"],"group":"11장","desc":"데이터 멤버와 멤버 함수를 모두 형 매개변수 T로 일반화하여 정의한 클래스"},
  {"terms":["basic_string","std::basic_string"],"group":"11장","desc":"<string> 라이브러리(std 네임스페이스)에 정의된 사전 정의 템플릿 클래스로, string은 이 클래스에 char를 지정한 별칭"},
  {"terms":["비타입 템플릿 매개변수","비타입템플릿매개변수","Non-type Template Parameter"],"group":"11장","desc":"typename 대신 char, int, long, enum, 포인터, 레퍼런스 등 고정된 자료형의 값을 템플릿 매개변수로 전달하는 것"},
  {"terms":["코드 생성","코드생성","Code Generation"],"group":"11장","desc":"C++ 템플릿이 실제 사용할 때마다 해당 타입에 맞는 구현을 컴파일 타임에 만들어 내는 방식"},
  {"terms":["타입 소거","타입소거","Type Erasure"],"group":"11장","desc":"Java 제네릭에서 타입 파라미터가 컴파일 시 타입 검증에만 쓰이고 실제 바이트코드에서는 타입 정보가 제거되는 방식"},
];
