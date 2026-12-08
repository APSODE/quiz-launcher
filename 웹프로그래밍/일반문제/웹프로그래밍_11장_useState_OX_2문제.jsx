// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"11장","title":"11장 useState OX 2문제","topic":"useState","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec9esflv72","category":"이벤트 전파 차단","question":"이벤트 객체의 `stopPropagation()`은 버블링에 의한 전파만 막을 수 있고, 캡처링에 의한 전파는 막지 못한다.","answer":false,"explanation":"`stopPropagation()`은 버블링이나 캡처링으로 다른 요소의 이벤트까지 트리거되는 것을 모두 막는 메서드이다. [p.8]","source":"11장 [p.8]","difficulty":"심화"},
  {"id":"umxec9esglb0n","category":"캡처링과 버블링","question":"자바스크립트에서 `addEventListener`의 세 번째 인자를 주지 않고 등록한 이벤트 핸들러는 버블링 단계(자식 → 부모)에서 실행된다.","answer":true,"explanation":"자바스크립트와 리액트 모두 기본값은 버블링이며, 캡처링으로 등록하려면 세 번째 인자로 `{ capture: true }` 또는 `true`를 전달해야 한다. [p.4]","source":"11장 [p.4]","difficulty":"표준"},
];
