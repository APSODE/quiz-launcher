// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"13장","title":"13장 STL OX 20문제","topic":"STL","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42okc6bzui","category":"STL 개요","question":"STL은 컨테이너, 반복자, 알고리즘, 함수와 함수 객체의 4가지 구성 요소로 이루어진다.","answer":true,"explanation":"STL은 컨테이너, 반복자, 알고리즘, 함수와 함수 객체의 4가지 구성 요소로 구성된다. [p.2]","source":"13장 p.2","difficulty":"기초"},
  {"id":"umx42okc7ywjh","category":"반복자","question":"역 반복자(reverse_iterator)에 ++ 연산을 적용하면 컨테이너의 뒤쪽(오른쪽)으로 이동한다.","answer":false,"explanation":"역 반복자는 rbegin()에서 시작해 ++와 + 연산으로 앞쪽(왼쪽)으로 이동한다. [p.5]","source":"13장 p.5","difficulty":"표준"},
  {"id":"umx42okc8sr9g","category":"반복자","question":"반복자 계층에서 전방 반복자는 양방향 반복자의 부분 집합에 속한다.","answer":true,"explanation":"반복자 계층의 포함 관계는 입력/출력, 전방, 양방향, 임의 접근 순으로 확장된다. [p.4]","source":"13장 p.4","difficulty":"표준"},
  {"id":"umx42okc9fqoi","category":"반복자","question":"출력 반복자(OutIter)는 ==와 != 비교 연산을 지원한다.","answer":false,"explanation":"출력 반복자는 *와 ++ 연산만 지원하며 ==와 != 비교 연산은 지원하지 않는다. [p.4]","source":"13장 p.4","difficulty":"심화"},
  {"id":"umx42okca3y1p","category":"반복자","question":"컨테이너의 end() 멤버 함수는 마지막 요소 다음의 존재하지 않는 가상의 요소를 가리킨다.","answer":true,"explanation":"begin()은 첫 번째 존재하는 요소를, end()는 마지막 요소 다음의 가상의 요소를 가리킨다. [p.3, p.10]","source":"13장 p.3, p.10","difficulty":"기초"},
  {"id":"umx42okcbhtmp","category":"시퀀스 컨테이너","question":"list 컨테이너는 내부적으로 이중 링크드 리스트로 구현되어 있다.","answer":true,"explanation":"vector와 deque는 동적 배열로, list는 이중 링크드 리스트로 구현되어 있다. [p.6]","source":"13장 p.6","difficulty":"기초"},
  {"id":"umx42okcc4tnd","category":"시퀀스 컨테이너","question":"deque 컨테이너는 capacity()와 reserve() 멤버 함수를 제공한다.","answer":false,"explanation":"시퀀스 컨테이너 중 capacity()와 reserve()는 vector만 제공한다. [p.7]","source":"13장 p.7","difficulty":"표준"},
  {"id":"umx42okcd8ua6","category":"시퀀스 컨테이너","question":"list 컨테이너는 operator[]를 통해 요소에 임의 접근할 수 있다.","answer":false,"explanation":"operator[]와 at()은 vector와 deque만 제공하며 list는 제공하지 않는다. [p.8]","source":"13장 p.8","difficulty":"기초"},
  {"id":"umx42okce0udj","category":"시퀀스 컨테이너","question":"vector 컨테이너는 push_front() 멤버 함수를 제공한다.","answer":false,"explanation":"시퀀스 컨테이너 중 push_front()와 pop_front()는 deque와 list만 제공한다. [p.8~9]","source":"13장 p.8~9","difficulty":"기초"},
  {"id":"umx42okcf6fa4","category":"시퀀스 컨테이너","question":"시퀀스 컨테이너 중 splice()와 merge() 멤버 함수는 list만 제공한다.","answer":true,"explanation":"remove(), remove_if(), unique(), splice(), merge(), sort()는 시퀀스 컨테이너 중 list만 제공한다. [p.9]","source":"13장 p.9","difficulty":"표준"},
  {"id":"umx42okcgccy5","category":"시퀀스 컨테이너","question":"list 컨테이너는 양방향 반복자만 지원한다.","answer":true,"explanation":"list는 이중 링크드 리스트 구조이므로 양방향 반복자만 지원한다. [p.13]","source":"13장 p.13","difficulty":"표준"},
  {"id":"umx42okch44n4","category":"컨테이너 어댑터","question":"stack과 queue 같은 컨테이너 어댑터에도 STL 알고리즘을 적용할 수 있다.","answer":false,"explanation":"컨테이너 어댑터는 begin(), end() 등 반복자를 반환하는 멤버 함수를 제공하지 않아 STL 알고리즘을 적용할 수 없다. [p.15]","source":"13장 p.15","difficulty":"표준"},
  {"id":"umx42okciqoft","category":"컨테이너 어댑터","question":"queue의 맨 앞 요소는 top() 멤버 함수로 접근한다.","answer":false,"explanation":"queue는 front()와 back()을 제공하며, top()은 stack과 priority_queue만 제공한다. [p.16]","source":"13장 p.16","difficulty":"기초"},
  {"id":"umx42okcjgi6t","category":"연관 컨테이너","question":"set 컨테이너에서도 첨자 연산자 operator[]를 사용해 요소에 접근할 수 있다.","answer":false,"explanation":"연관 컨테이너 중 operator[]는 map만 제공하며 set은 제공하지 않는다. [p.19]","source":"13장 p.19","difficulty":"표준"},
  {"id":"umx42okckwx3c","category":"연관 컨테이너","question":"set 컨테이너에 중복된 값을 삽입해도 중복 저장되지 않는다.","answer":true,"explanation":"set은 중복된 값을 삽입해도 중복 저장하지 않으며 정렬된 순서로 유지한다. [p.21]","source":"13장 p.21","difficulty":"표준"},
  {"id":"umx42okcl42lk","category":"연관 컨테이너","question":"map을 반복자로 순회할 때 키(key)는 iter->first로 접근한다.","answer":true,"explanation":"map의 반복자 iter에서 키는 iter->first, 값은 iter->second로 접근한다. [p.23]","source":"13장 p.23","difficulty":"표준"},
  {"id":"umx42okcm1q70","category":"함수 객체","question":"함수 객체는 일반 함수와 달리 멤버 변수를 통해 호출 이후에도 상태를 계속 유지할 수 있다.","answer":true,"explanation":"일반 함수는 호출이 끝나면 상태가 사라지지만 함수 객체는 멤버 변수로 상태를 유지한다. [p.26]","source":"13장 p.26","difficulty":"심화"},
  {"id":"umx42okcnmu7e","category":"함수 객체","question":"STL 내장 함수 객체는 <algorithm> 헤더 파일에 정의되어 있다.","answer":false,"explanation":"STL 내장 함수 객체는 <functional> 헤더 파일에 정의되어 있다. [p.27]","source":"13장 p.27","difficulty":"표준"},
  {"id":"umx42okco8av9","category":"알고리즘","question":"sort() 알고리즘은 임의 접근 반복자(RndIter)를 매개변수로 요구한다.","answer":true,"explanation":"sort() 알고리즘은 임의 이동이 필요하므로 임의 접근 반복자를 매개변수로 요구한다. [p.28]","source":"13장 p.28","difficulty":"심화"},
  {"id":"umx42okcpt77l","category":"알고리즘","question":"비변경 알고리즘(Non-mutating Algorithm)은 컨테이너 요소의 값 자체를 절대 변경하지 않는다.","answer":false,"explanation":"비변경 알고리즘은 컨테이너의 순서를 변경하지 않을 뿐 요소의 값 자체는 변경할 수도 있다. [p.29]","source":"13장 p.29","difficulty":"심화"},
];
