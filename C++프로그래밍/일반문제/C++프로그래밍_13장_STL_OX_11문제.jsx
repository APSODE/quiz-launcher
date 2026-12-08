// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"13장","title":"13장 STL OX 11문제","topic":"STL","scopeRev":7,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxeuhtofh6fn","category":"알고리즘","question":"STL 알고리즘은 각 컨테이너 클래스 내부에 멤버 함수로 따로 정의되어 있다.","answer":false,"explanation":"STL 알고리즘은 컨테이너 내부에 연산을 따로 정의하지 않고 모든 컨테이너에 적용할 수 있는 전역 함수로 제공된다. [p.2, p.28]","source":"13장 [p.2, p.28]","difficulty":"표준"},
  {"id":"umxeuhtogen5l","category":"시퀀스 컨테이너","question":"deque는 operator[]와 at()으로 요소에 접근할 수 있다.","answer":true,"explanation":"시퀀스 컨테이너 중 operator[]와 at()은 deque도 제공하며, list는 제공하지 않는다. [p.8]","source":"13장 [p.8]","difficulty":"표준"},
  {"id":"umxeuhtoh0u0d","category":"시퀀스 컨테이너","question":"list는 push_front()와 pop_front() 멤버 함수를 제공한다.","answer":true,"explanation":"push_front()와 pop_front()는 시퀀스 컨테이너 중 deque와 list가 제공한다. [p.8~9]","source":"13장 [p.8~9]","difficulty":"기초"},
  {"id":"umxeuhtoidmq5","category":"컨테이너 어댑터","question":"priority_queue는 top() 멤버 함수를 제공한다.","answer":true,"explanation":"top()은 stack과 priority_queue가 제공한다. [p.16]","source":"13장 [p.16]","difficulty":"기초"},
  {"id":"umxeuhtojtz8g","category":"컨테이너 어댑터","question":"stack은 back() 멤버 함수를 제공한다.","answer":false,"explanation":"front()와 back()은 queue만 제공하며, stack은 top()으로 요소에 접근한다. [p.16]","source":"13장 [p.16]","difficulty":"표준"},
  {"id":"umxeuhtokfn1s","category":"컨테이너 어댑터","question":"stack, queue, priority_queue는 모두 empty() 멤버 함수를 공통으로 제공한다.","answer":true,"explanation":"세 컨테이너는 size(), empty(), push(), pop()을 공통으로 제공한다. [p.16]","source":"13장 [p.16]","difficulty":"기초"},
  {"id":"umxeuhtoloycp","category":"연관 컨테이너","question":"set<K>는 키와 값이 동일한 연관 컨테이너이다.","answer":true,"explanation":"set은 키와 값이 동일하고, map은 키(K)와 값(T)이 서로 다르다. [p.18]","source":"13장 [p.18]","difficulty":"기초"},
  {"id":"umxeuhtomb1ez","category":"set","question":"정수를 저장한 set의 요소를 begin()부터 end()까지 차례로 출력하면 내림차순으로 출력된다.","answer":false,"explanation":"set을 begin()부터 end()까지 출력하면 오름차순이고, rbegin()부터 rend()까지 출력해야 내림차순이 된다. [p.21]","source":"13장 [p.21]","difficulty":"표준"},
  {"id":"umxeuhtonpu9n","category":"함수 객체","question":"STL 내장 함수 객체는 단항(Unary) 함수 객체와 이항(Binary) 함수 객체로 구분된다.","answer":true,"explanation":"STL 내장 함수 객체는 인자 개수에 따라 단항과 이항 함수 객체로 나뉜다. [p.27]","source":"13장 [p.27]","difficulty":"기초"},
  {"id":"umxeuhtookd17","category":"함수 객체","question":"STL 내장 함수 객체 logical_not<T>는 이항 함수 객체이다.","answer":false,"explanation":"logical_not<T>(!)는 negate<T>(-)와 함께 STL 내장 단항 함수 객체에 속한다. [p.27]","source":"13장 [p.27]","difficulty":"표준"},
  {"id":"umxeuhtopml70","category":"변경 알고리즘","question":"reverse()는 비변경 알고리즘에 속한다.","answer":false,"explanation":"reverse()는 generate(), rotate(), random_shuffle(), transform()과 함께 컨테이너의 구조를 바꾸는 변경 알고리즘이다. [p.30]","source":"13장 [p.30]","difficulty":"표준"},
];
