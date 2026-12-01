// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"11장","title":"11장 useState 용어 10개","topic":"useState","uploader":"apsode"};

const TERMS = [
  {"terms":["캡처링","Capturing","이벤트 캡처링","Event Capturing"],"group":"11장","desc":"최상위(document → html → body)에서 하위 요소(부모 → 자식)로 이벤트를 탐색하는 흐름"},
  {"terms":["버블링","Bubbling","이벤트 버블링","Event Bubbling"],"group":"11장","desc":"타깃에서 상위 요소(자식 → 부모)로 이벤트를 전파하는 흐름"},
  {"terms":["target","event.target","e.target"],"group":"11장","desc":"발생한 이벤트와 가장 밀접한 관련이 있는, 최초에 이벤트를 감지한 요소"},
  {"terms":["currentTarget","event.currentTarget","e.currentTarget"],"group":"11장","desc":"현재 이벤트 처리가 적용되고 있는 요소"},
  {"terms":["stopPropagation()","stopPropagation","e.stopPropagation()","event.stopPropagation()"],"group":"11장","desc":"버블링이나 캡처링으로 다른 요소의 이벤트까지 트리거되는 것을 막는 메서드"},
  {"terms":["Component State","State","컴포넌트 상태","컴포넌트상태","상태"],"group":"11장","desc":"컴포넌트 안에서 관리되는 데이터를 유지하기 위한 JS 오브젝트로, 값 변경 시 해당 HTML을 재렌더링함"},
  {"terms":["Hook","Hooks","React Hook","리액트 훅","리액트훅"],"group":"11장","desc":"함수형 컴포넌트에서 상태 관리 및 여러 기능을 사용할 수 있도록 React 16.8부터 추가된 기능"},
  {"terms":["useState","useState()"],"group":"11장","desc":"[상태 변수, Setter 함수]를 반환하여 함수형 컴포넌트의 상태를 관리하는 Basic Hook"},
  {"terms":["배치 처리","배치처리","Batch","배치","Batch 처리"],"group":"11장","desc":"성능 이슈를 방지하기 위해 여러 setState() 호출을 하나로 모아 한꺼번에 처리하는 방식"},
  {"terms":["확산 연산자","확산연산자","...","전개 연산자","전개연산자","Spread Operator"],"group":"11장","desc":"기존 객체나 배열의 속성을 복사해 새로운 객체·배열을 만들고 변경할 속성만 재정의할 때 사용하는 연산자"},
];
