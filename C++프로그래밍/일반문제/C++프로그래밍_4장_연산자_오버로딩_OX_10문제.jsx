// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"4장","title":"4장 연산자 오버로딩 OX 10문제","topic":"연산자 오버로딩","scopeRev":7,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxeuiazuk1id","category":"const 멤버 함수","question":"멤버 데이터를 수정하지 않는 멤버 함수에 const를 붙일 때는 클래스 안의 선언 끝과 클래스 밖의 정의 끝 양쪽에 모두 붙인다.","answer":true,"explanation":"const 멤버 함수는 선언과 정의의 끝에 모두 const 키워드를 붙인다(정의에서 빠뜨리면 선언과 일치하지 않아 컴파일 오류). [p.15]","source":"4장 [p.15]","difficulty":"표준"},
  {"id":"umxeuiazvsfsj","category":"멤버 vs 비멤버","question":"비멤버 함수로 오버로딩한 연산자는 멤버 함수로 오버로딩한 연산자보다 효율적이다.","answer":false,"explanation":"멤버 연산자는 접근자·변경자를 호출할 필요가 없어 비멤버 함수보다 효율적이다. [p.16]","source":"4장 [p.16]","difficulty":"표준"},
  {"id":"umxeuiazwno0y","category":"입출력 연산자","question":"출력 연산자 <<는 출력할 클래스(예: Money)의 멤버 함수로 구현한다.","answer":false,"explanation":"<<의 첫 번째 피연산자는 Money 객체가 아니라 cout(ostream)이므로 비멤버 함수로 구현한다. [p.23~24]","source":"4장 [p.23~24]","difficulty":"표준"},
  {"id":"umxeuiazxt26m","category":"후위 증가","question":"후위 ++(x++) 연산자는 값을 증가시키기 전에 기존 값을 임시로 저장해 둔다.","answer":true,"explanation":"후위 ++는 기존 값을 임시 저장한 뒤 값을 증가시키고, 저장해 둔 이전 값의 객체를 리턴한다. [p.27]","source":"4장 [p.27]","difficulty":"기초"},
  {"id":"umxeuiazy1ira","category":"디폴트 할당 연산자","question":"컴파일러가 제공하는 디폴트 할당 연산자는 포인터 멤버가 가리키는 메모리를 새로 할당해 그 내용까지 복사한다.","answer":false,"explanation":"디폴트 할당 연산자는 멤버 간 단순 복사만 하므로, 포인터 멤버가 있으면 = 연산자를 직접 오버로딩해야 한다. [p.25]","source":"4장 [p.25]","difficulty":"심화"},
  {"id":"umxeuiazzofn4","category":"익명 객체","question":"+ 연산자 함수에서 결과 객체를 리턴하려면 반드시 이름이 있는 지역 객체를 먼저 선언해야 한다.","answer":false,"explanation":"return Money(finalDollars, finalCents);처럼 생성자를 호출해 이름 없는 익명 객체를 바로 리턴할 수 있다. [p.8]","source":"4장 [p.8]","difficulty":"표준"},
  {"id":"umxeuib00nehy","category":"배열 연산자","question":"배열 연산자 []가 참조(char&)가 아닌 값(char)을 리턴하도록 오버로딩하면 a[1] = 'A';로 객체 안의 문자를 바꿀 수 없다.","answer":true,"explanation":"대입문 좌변에서 값을 수정할 수 있으려면 []가 참조(char&)를 리턴해야 하며, 값을 리턴하면 대입 자체가 컴파일되지 않는다. [p.28]","source":"4장 [p.28]","difficulty":"심화"},
  {"id":"umxeuib01lyap","category":"단항 연산자","question":"단항 - 연산자(부호 반전)를 비멤버 함수로 오버로딩할 때는 매개변수를 2개 선언한다.","answer":false,"explanation":"- 연산자는 이항(인자 2개)과 단항(인자 1개)으로 따로 오버로딩하며, 비멤버 단항 버전의 매개변수는 1개다. [p.11]","source":"4장 [p.11]","difficulty":"표준"},
  {"id":"umxeuib02vshd","category":"후위 감소","question":"후위 -- 연산자를 멤버 함수로 오버로딩할 때도 int형 매개변수를 추가해 전위 --와 구분한다.","answer":true,"explanation":"증가/감소 연산자 모두 후위 버전에 int형 매개변수를 추가해 전위 버전과 구분한다. [p.26~27]","source":"4장 [p.26~27]","difficulty":"표준"},
  {"id":"umxeuib03u752","category":"멤버 vs 비멤버","question":"멤버 함수로 오버로딩한 연산자는 접근자 함수를 거치지 않고 클래스의 private 멤버에 직접 접근할 수 있다.","answer":true,"explanation":"멤버 함수 오버로딩은 private 멤버에 직접 접근할 수 있고, 비멤버 함수는 접근자/변경자 호출이 필요하다. [p.14, p.16]","source":"4장 [p.14, p.16]","difficulty":"기초"},
];
