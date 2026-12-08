// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"11장","title":"11장 템플릿 OX 10문제","topic":"템플릿","scopeRev":7,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxeuhni7lkma","category":"템플릿 인스턴스화","question":"템플릿 인스턴스화는 클래스로부터 객체를 생성하는 클래스 인스턴스화와 같은 개념이다.","answer":false,"explanation":"템플릿 인스턴스화는 컴파일 시점에 호출된 자료형에 맞는 정의를 컴파일러가 자동 생성하는 과정으로, 클래스 인스턴스화와 전혀 다른 개념이다. [p.9]","source":"11장 [p.9]","difficulty":"표준"},
  {"id":"umxeuhni8kla0","category":"템플릿 헤더","question":"템플릿 헤더에서 형 매개변수를 선언할 때 최근에는 `class T`보다 `typename T`가 선호된다.","answer":true,"explanation":"`class T`도 쓸 수 있지만 최근에는 `typename`이 선호된다. [p.8]","source":"11장 [p.8]","difficulty":"기초"},
  {"id":"umxeuhni9a226","category":"여러 형 매개변수","question":"하나의 템플릿 헤더에 `template<typename T1, typename T2>`처럼 형 매개변수를 둘 이상 선언할 수 있다.","answer":true,"explanation":"여러 개의 형 매개변수를 선언할 수 있으며, 선언한 형 매개변수는 모두 정의 안에서 사용해야 한다. [p.12]","source":"11장 [p.12]","difficulty":"기초"},
  {"id":"umxeuhniabeu2","category":"템플릿과 연산자","question":"두 값을 `<`로 비교해 작은 값을 돌려주는 `smaller` 템플릿 함수에, `<` 연산자가 오버로드되지 않은 사용자 정의 `Rectangle` 자료형 객체 두 개를 넘기면 컴파일 오류가 발생한다.","answer":true,"explanation":"템플릿 함수 내부에서 쓰는 연산자가 정의되지 않은 자료형은 그 템플릿에 사용할 수 없으므로 `Rectangle`은 컴파일 오류가 난다. [p.14~15]","source":"11장 [p.15]","difficulty":"심화"},
  {"id":"umxeuhnibokvq","category":"특수화와 오버로딩","question":"함수 템플릿 오버로딩은 `template<>` 구문을 사용해 정의한다.","answer":false,"explanation":"`template<>`은 특정 자료형용 구현을 주는 템플릿 함수 특수화의 구문이고, 오버로딩은 `template <typename T>`로 매개변수 목록을 다르게 정의한다. [p.15~17]","source":"11장 [p.15~17]","difficulty":"표준"},
  {"id":"umxeuhnicpeww","category":"클래스 템플릿","question":"클래스 템플릿에서 형 매개변수 `T`는 멤버 함수에만 쓸 수 있고 데이터 멤버의 자료형으로는 쓸 수 없다.","answer":false,"explanation":"클래스 템플릿은 데이터 멤버와 멤버 함수를 모두 형 매개변수 `T`로 일반화해 정의한 클래스이다. [p.18]","source":"11장 [p.18]","difficulty":"표준"},
  {"id":"umxeuhnid2bpi","category":"템플릿 클래스 상속","question":"`template <class T> class PFArrayBak : public PFArray<T>`처럼 템플릿 클래스로부터 파생한 클래스는 일반 클래스가 된다.","answer":false,"explanation":"템플릿 클래스로부터 파생된 클래스도 템플릿 클래스이다. [p.26]","source":"11장 [p.26]","difficulty":"표준"},
  {"id":"umxeuhnieslfo","category":"비타입 템플릿 매개변수","question":"비타입 템플릿 매개변수로는 `int`·`long`·`enum` 같은 값뿐 아니라 포인터나 레퍼런스도 전달할 수 있다.","answer":true,"explanation":"비타입 템플릿 매개변수에는 `char`, `int`, `long`, `enum`, 포인터, 레퍼런스 등 고정된 자료형의 값을 전달한다. [p.27~28]","source":"11장 [p.27~28]","difficulty":"표준"},
  {"id":"umxeuhnif7cfw","category":"비타입 템플릿 매개변수","question":"`template <typename T, int MAX>`로 선언한 템플릿에서 `MAX` 자리에는 `double` 같은 자료형 이름이 전달된다.","answer":false,"explanation":"`int MAX`는 비타입 템플릿 매개변수이므로 자료형이 아니라 `int` 값이 전달되며, 자료형은 `typename T` 자리로 전달된다. [p.27~28]","source":"11장 [p.27~28]","difficulty":"표준"},
  {"id":"umxeuhniggl0a","category":"템플릿의 템플릿","question":"템플릿 자체를 다른 템플릿의 매개변수로 받는 템플릿은 C++에서 구성할 수 없다.","answer":false,"explanation":"템플릿 자체를 매개변수로 받는 템플릿의 템플릿도 구성할 수 있다. [p.27]","source":"11장 [p.27]","difficulty":"기초"},
];
