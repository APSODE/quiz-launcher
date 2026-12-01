// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"12장","title":"12장 예외처리 용어 14개","topic":"예외처리","uploader":"apsode"};

const TERMS = [
  {"terms":["예외 처리","예외처리","Exception Handling"],"group":"12장","desc":"프로그램의 정상적인 실행 흐름과 비정상적인 오류 대응 코드를 분리하여, 흔치 않은 일이 일어났다는 신호를 보내고 대응하는 C++ 메커니즘"},
  {"terms":["try 블록","try블록","try 절","try절","try"],"group":"12장","desc":"예외를 발생시킬 수 있는 일반적인(순조로운) 실행 코드를 포함하는 코드 영역"},
  {"terms":["throw 문","throw문","예외 던지기","throw"],"group":"12장","desc":"try 블록 안에서 예외적인 상황이 발생했을 때 예외 값을 발생시켜 즉시 블록을 벗어나 catch 블록으로 제어를 넘기는 문장"},
  {"terms":["catch 블록","catch블록","catch 절","catch절","catch"],"group":"12장","desc":"던져진 예외를 잡아 프로그램이 중단되는 것을 막고 예외적인 상황을 처리하는 코드 영역"},
  {"terms":["catch-블록 매개변수","catch 블록 매개변수","catch블록 매개변수","catch 매개변수"],"group":"12장","desc":"catch(자료형 변수)에서 잡을 수 있는 예외의 자료형을 명시하고, 잡은 값을 블록 내부에서 사용할 변수 이름을 제공하는 요소"},
  {"terms":["디폴트 예외 처리","디폴트예외처리","catch (...)","catch(...)"],"group":"12장","desc":"어떤 자료형의 예외라도 모두 잡는 catch 블록으로, 구체적으로 명시된 모든 catch 블록의 가장 마지막에 위치해야 하는 구문"},
  {"terms":["예외 클래스","예외클래스"],"group":"12장","desc":"throw로 던질 예외 정보를 표현하기 위해 정의하는 객체용 사용자 정의 타입(예: NoMilk, NegativeNumber)"},
  {"terms":["사소한 예외 클래스","사소한예외클래스"],"group":"12장","desc":"멤버 변수와 멤버 함수 없이 디폴트 생성자 정도만 가지며, 이름의 고유성만으로 가독성 있게 catch 블록에 도달하게 하는 예외용 타입(예: class DivideByZero {};)"},
  {"terms":["예외 명세","예외명세","Exception Specification"],"group":"12장","desc":"함수 헤더 뒤에 throw (예외형)을 붙여 해당 함수가 던질 수 있는 예외를 명시하는 구문"},
  {"terms":["예외 전파","예외전파","Exception Propagation"],"group":"12장","desc":"함수 내부에서 발생한 예외가 처리되지 않았을 때, 함수 호출 계층 구조를 역순으로 타고 올라가며 처리할 catch 블록을 찾는 과정"},
  {"terms":["예외 전달","예외전달","Re-throw","Rethrow"],"group":"12장","desc":"catch 블록에서 예외를 완전히 처리할 수 없거나 상위 함수로 넘겨야 할 때, catch 내부에서 throw;를 실행해 호출 함수로 예외를 다시 넘기는 것"},
  {"terms":["bad_alloc","std::bad_alloc"],"group":"12장","desc":"new 연산자로 동적 메모리 할당 시 메모리가 불충분할 때 던져지는 <new> 헤더, std 네임스페이스의 표준 예외 클래스"},
  {"terms":["스택 언와인딩","스택언와인딩","Unwinding","Stack Unwinding"],"group":"12장","desc":"생성자 내부 예외 발생 등으로 제어가 벗어날 때 스택에 할당된 메모리가 자동으로 해제되는 과정"},
  {"terms":["스마트 포인터","스마트포인터","Smart Pointer"],"group":"12장","desc":"메모리 할당과 해제를 하나의 작업으로 결합하여 자동 delete를 수행하는 객체(std::unique_ptr, std::shared_ptr)"},
];
