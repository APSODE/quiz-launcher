// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"8장","title":"8장 리액트 기초 OX 4문제","topic":"리액트 기초","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec95j3lnd9","category":"AJAX와 SPA","question":"AJAX 기반 SPA의 통신 흐름에서 최초 요청(Initial Request)에 대한 서버의 응답은 JSON이다.","answer":false,"explanation":"최초 요청(Initial Request)에는 HTML이 응답되고, 그 이후의 AJAX 요청에 JSON이 응답된다. [p.3]","source":"8장 [p.3]","difficulty":"표준"},
  {"id":"umxec95j4clx6","category":"Virtual DOM","question":"Virtual DOM 방식은 작은 변경이 생길 때마다 화면 전체가 다시 렌더링되는 것을 막아 준다.","answer":true,"explanation":"Virtual DOM은 dirty 체크된 요소를 확인해 한 번에 실제 DOM에 업데이트하므로 작은 변경에 전체가 재렌더링되는 것을 막는다. [p.6]","source":"8장 [p.6]","difficulty":"표준"},
  {"id":"umxec95j52iq7","category":"React 특징","question":"React와 비교할 때, 다른 JavaScript 라이브러리는 사용하지 않는 기술까지 포함하고 있어 사이즈가 크다.","answer":true,"explanation":"React는 핵심 기능만 포함해 작은 반면, 다른 JS 라이브러리는 사용하지 않는 기술까지 포함해 사이즈가 크다. [p.7]","source":"8장 [p.7]","difficulty":"기초"},
  {"id":"umxec95j6iyry","category":"Virtual DOM","question":"Virtual DOM은 실제 DOM에 직접 접근하지 않는 객체이므로, React에서 데이터가 바뀌어도 실제 DOM(Browser DOM)에는 아무 변경도 반영되지 않는다.","answer":false,"explanation":"데이터가 바뀌면 Virtual DOM을 리렌더링한 뒤 실제 DOM과 달라진 부분만 실제 DOM에 반영한다(마지막 단계 '실제돔 적용'). [p.5]","source":"8장 [p.5]","difficulty":"심화"},
];
