// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"13장","title":"13장 STL 용어 20개","topic":"STL","uploader":"apsode"};

const TERMS = [
  {"terms":["컨테이너","Container"],"group":"13장","desc":"객체를 저장하는 STL 구성 요소로, 시퀀스·어댑터·연관·의사 종류로 구분됨"},
  {"terms":["알고리즘","Algorithm"],"group":"13장","desc":"컨테이너 내부에 연산을 따로 정의하지 않고 반복자를 사용해 모든 컨테이너에 적용할 수 있는 전역 함수"},
  {"terms":["반복자","Iterator"],"group":"13장","desc":"포인터를 추상화한 객체로, 데이터 멤버로 포인터와 이를 활용하는 멤버 함수를 가지며 컨테이너 요소 접근 및 알고리즘 연결에 사용됨"},
  {"terms":["내부 반복자","내부반복자"],"group":"13장","desc":"컨테이너 안에 존재하여 사용자가 직접 조작할 수 없으며, 외부 반복자를 처리할 때 사용되는 반복자"},
  {"terms":["외부 반복자","외부반복자"],"group":"13장","desc":"애플리케이션(사용자)이 컨테이너 내부의 요소에 접근하기 위해 사용하는 반복자"},
  {"terms":["입력 반복자","입력반복자","InIter"],"group":"13장","desc":"컨테이너에서 요소를 읽기만 할 수 있는 반복자(*, ++, ==, != 지원)"},
  {"terms":["출력 반복자","출력반복자","OutIter"],"group":"13장","desc":"컨테이너에 요소를 쓰기만 할 수 있는 반복자(*, ++ 지원)"},
  {"terms":["전방 반복자","전방반복자","FwdIter"],"group":"13장","desc":"입력 반복자와 출력 반복자가 결합되어 요소를 읽고 쓸 수 있는 반복자"},
  {"terms":["양방향 반복자","양방향반복자","BidIter"],"group":"13장","desc":"++와 -- 연산자를 사용해 전방 또는 후방으로 모두 이동할 수 있는 반복자"},
  {"terms":["임의 접근 반복자","임의접근반복자","임의접근 반복자","RandIter"],"group":"13장","desc":"양방향 이동에 더해 <, <=, >, >= 비교와 +, - 이동까지 모두 지원하는 반복자"},
  {"terms":["역 반복자","역반복자","reverse_iterator"],"group":"13장","desc":"컨테이너의 끝(rbegin())에서 시작하며 ++, + 연산 시 앞쪽(왼쪽)으로 이동하는 반복자"},
  {"terms":["시퀀스 컨테이너","시퀀스컨테이너","Sequence Container"],"group":"13장","desc":"요소를 저장하고 찾는 순서를 제어할 수 있는 컬렉션(vector, deque, list)"},
  {"terms":["컨테이너 어댑터","컨테이너어댑터","Container Adapter"],"group":"13장","desc":"반복자를 생성하는 멤버 함수(begin, end 등)를 제공하지 않아 STL 알고리즘을 적용할 수 없는 컨테이너(stack, queue, priority_queue)"},
  {"terms":["연관 컨테이너","연관컨테이너","Associate Container"],"group":"13장","desc":"키(key)를 기반으로 값(value)을 저장·접근하며 일반적으로 이진 탐색 트리로 구현되는 컨테이너(set, map)"},
  {"terms":["set<K>","set"],"group":"13장","desc":"키와 값이 동일한 연관 컨테이너"},
  {"terms":["map<K, T>","map<K,T>","map"],"group":"13장","desc":"키(K)와 값(T)이 서로 다른 연관 컨테이너"},
  {"terms":["함수 객체","함수객체","Functor"],"group":"13장","desc":"함수 호출 연산자(operator())를 오버로드하여 함수처럼 호출할 수 있는 객체로, 일반 함수와 달리 상태를 계속 유지할 수 있음"},
  {"terms":["비변경 알고리즘","비변경알고리즘","Non-mutating Algorithm"],"group":"13장","desc":"컨테이너의 순서를 변경하지 않는 알고리즘(요소 값 자체는 변경할 수도, 하지 않을 수도 있음)"},
  {"terms":["조건자","Predicate","pred"],"group":"13장","desc":"true 또는 false(불 값)를 리턴하는 함수"},
  {"terms":["변경 알고리즘","변경알고리즘","Mutating Algorithm"],"group":"13장","desc":"컨테이너의 구조를 바꾸는 알고리즘(generate, reverse, rotate, random_shuffle, transform 등)"},
];
