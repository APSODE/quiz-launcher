// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"7장","title":"7장 네임스페이스·스트림 및 파일 입출력 용어 16개","topic":"네임스페이스·스트림 및 파일 입출력","uploader":"apsode"};

const TERMS = [
  {"terms":["네임스페이스","Namespace"],"group":"7장","desc":"클래스 정의, 변수·함수 선언 등 이름 정의들의 집합으로, 중복 이름 충돌을 처리하는 영역"},
  {"terms":["std 네임스페이스","std네임스페이스","std","std namespace"],"group":"7장","desc":"<iostream> 등 C++ 표준 라이브러리 파일에 정의된 모든 이름(cin, cout 등)이 속한 영역"},
  {"terms":["전역 네임스페이스","전역네임스페이스","Global Namespace","GlobalNamespace"],"group":"7장","desc":"네임스페이스가 명시되지 않은 모든 코드가 속하며, 별도 using 지시자 없이 프로그램 전체에서 항상 사용 가능한 영역"},
  {"terms":["using 지시자","using지시자","using Directive"],"group":"7장","desc":"using namespace NS; 형태로 해당 네임스페이스의 모든 이름을 잠재적으로 사용 가능하게 하는 구문"},
  {"terms":["using 선언","using선언","using Declaration"],"group":"7장","desc":"using NS::name; 형태로 특정 이름 하나만 사용 가능하게 하며, 같은 이름의 다른 사용을 막는 구문"},
  {"terms":["이름 제한","이름제한","Qualification"],"group":"7장","desc":"제한자(qualifier)와 범위 해결 연산자(::)를 이용해 NS::name 형태로 이름의 출처를 직접 명시하는 방식"},
  {"terms":["명명되지 않은 네임스페이스","명명되지않은네임스페이스","Unnamed Namespace","UnnamedNamespace"],"group":"7장","desc":"namespace { ... } 형태로 이름 없이 정의하며, 해당 컴파일 단위(파일) 내부에서만 유효한 지역 정의를 두는 영역"},
  {"terms":["중첩된 네임스페이스","중첩된네임스페이스","중첩 네임스페이스","중첩네임스페이스","Nested Namespace","NestedNamespace"],"group":"7장","desc":"네임스페이스 내부에 또 다른 네임스페이스를 정의한 구조(S1::S2::sample() 형태로 호출)"},
  {"terms":["스트림","Stream"],"group":"7장","desc":"키보드·파일·화면 등과 프로그램 사이를 오가는 문자들의 흐름"},
  {"terms":["ifstream"],"group":"7장","desc":"<fstream>에 정의된 파일 입력 스트림 클래스"},
  {"terms":["ofstream"],"group":"7장","desc":"<fstream>에 정의된 파일 출력 스트림 클래스"},
  {"terms":["fstream"],"group":"7장","desc":"파일에서 입력과 출력을 모두 처리하는 파일 입출력 스트림 클래스"},
  {"terms":["flush()","flush"],"group":"7장","desc":"출력 스트림의 버퍼에 임시 저장된 데이터를 강제로 파일에 쓰도록 비우는 멤버 함수"},
  {"terms":["stringstream"],"group":"7장","desc":"<sstream>에 정의되고 iostream에서 파생된 클래스로, 문자열을 스트림처럼 읽고 쓰며 자료형 변환·필드 검출에 사용"},
  {"terms":["파일 임의 접근","파일임의접근","임의 접근","임의접근","Random Access","RandomAccess"],"group":"7장","desc":"파일의 처음부터 순차적으로 읽지 않고 fstream과 seekp/seekg를 이용해 특정 바이트 위치에 직접 접근하는 방식"},
  {"terms":["조작기","Manipulator"],"group":"7장","desc":"<iomanip>에 정의되어 삽입 연산자(<<) 뒤에 위치하며 출력 형식을 설정하는 도구(setw, setprecision 등)"},
];
