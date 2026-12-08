// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"7장","title":"7장 네임스페이스·스트림 및 파일 입출력 OX 11문제","topic":"네임스페이스·스트림 및 파일 입출력","scopeRev":7,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxeuie2y9d6u","category":"이름 제한","question":"NS::name 형태로 이름의 출처를 직접 명시하는 이름 제한을 쓰려면 그 전에 반드시 using 구문이 있어야 한다.","answer":false,"explanation":"이름 제한은 using 지시자·선언 없이 쓸 수 있어, 이름을 한두 번만 쓰거나 함수 매개변수 형식을 지정할 때 유용하다. [네임스페이스 p.8]","source":"7장 [네임스페이스 p.8]","difficulty":"표준"},
  {"id":"umxeuie2zviyf","category":"중첩된 네임스페이스","question":"네임스페이스 S1 안에 네임스페이스 S2가 정의되어 있고 S2 안에 함수 sample()이 있으면, 이 함수는 S2::S1::sample()로 호출한다.","answer":false,"explanation":"바깥 네임스페이스부터 차례로 제한해 S1::S2::sample() 형태로 호출한다. [네임스페이스 p.11]","source":"7장 [네임스페이스 p.11]","difficulty":"표준"},
  {"id":"umxeuie305vno","category":"파일 열기","question":"파일 입력 스트림 객체를 선언하면서 생성자 인자로 파일명을 전달하면 선언과 동시에 파일을 열 수 있다.","answer":true,"explanation":"ifstream inStream(\"infile.txt\");처럼 객체 선언과 동시에 생성자 인자로 파일명을 넘겨 파일을 열 수 있다. [스트림 p.14]","source":"7장 [스트림 p.14]","difficulty":"기초"},
  {"id":"umxeuie313kkx","category":"파일 닫기","question":"close()를 호출하지 않은 파일은 프로그램이 종료되어도 자동으로 닫히지 않는다.","answer":false,"explanation":"파일은 프로그램 종료 시 자동으로 닫히지만, close()를 명시적으로 호출하는 것이 바람직하다. [스트림 p.9]","source":"7장 [스트림 p.9]","difficulty":"표준"},
  {"id":"umxeuie325a6f","category":"파일 열기 모드","question":"ios::app 모드로 열려는 파일이 존재하지 않으면 그 파일이 새로 생성된다.","answer":true,"explanation":"ios::app은 기존 파일 끝에 이어 쓰는 모드이며, 파일이 없으면 새로 생성한다. [스트림 p.12]","source":"7장 [스트림 p.12]","difficulty":"표준"},
  {"id":"umxeuie334sux","category":"파일 열기 모드","question":"ifstream을 ios::in | ios::ate 모드로 열면 초기 마커 위치는 파일의 시작이다.","answer":false,"explanation":"ios::ate는 파일을 연 뒤 마커를 즉시 파일의 가장 끝으로 이동시키므로 초기 마커 위치는 파일 끝이다. [스트림 p.12~13]","source":"7장 [스트림 p.12~13]","difficulty":"심화"},
  {"id":"umxeuie346ex3","category":"파일 열기 모드","question":"fstream을 ios::in | ios::out 모드로 열면 기존 파일 내용이 유지된다.","answer":true,"explanation":"fstream의 ios::in | ios::out 모드는 기존 내용을 유지하며 초기 마커는 파일 시작에 놓인다(ofstream의 ios::out 모드와 다름). [스트림 p.12]","source":"7장 [스트림 p.12]","difficulty":"심화"},
  {"id":"umxeuie35l5jb","category":"파일 끝 확인","question":"while (inStream >> next)처럼 읽기 연산이 반환하는 bool 값을 이용해 파일 끝을 확인할 수 있다.","answer":true,"explanation":"파일 끝 확인은 eof() 멤버 함수를 쓰거나 읽기 연산의 bool 반환값을 활용하는 두 가지 방법이 있다. [스트림 p.16]","source":"7장 [스트림 p.16]","difficulty":"표준"},
  {"id":"umxeuie36wy6g","category":"스트림 계층","question":"C++ 스트림 계층에서 iostream은 istream과 ostream을 다중 상속한다.","answer":true,"explanation":"istream과 ostream은 ios를 virtual 상속하고, iostream은 이 둘을 다중 상속한다. [스트림 p.21]","source":"7장 [스트림 p.21]","difficulty":"기초"},
  {"id":"umxeuie37suxm","category":"스트림 계층","question":"ostringstream은 istream에서 파생된 클래스이다.","answer":false,"explanation":"ofstream과 ostringstream은 ostream에서 파생되며, istream에서 파생되는 것은 ifstream과 istringstream이다. [스트림 p.21]","source":"7장 [스트림 p.21]","difficulty":"표준"},
  {"id":"umxeuie380jn5","category":"출력 형식","question":"flags()를 인자 없이 호출하면 모든 출력 형식 플래그가 기본값으로 초기화된다.","answer":false,"explanation":"flags()를 인자 없이 호출하면 현재 설정값을 반환하므로, 저장해 두었다가 나중에 복원할 수 있다. [스트림 p.31]","source":"7장 [스트림 p.31]","difficulty":"표준"},
];
