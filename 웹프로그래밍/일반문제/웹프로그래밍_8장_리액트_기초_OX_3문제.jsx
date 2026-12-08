// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"8장","title":"8장 리액트 기초 OX 3문제","topic":"리액트 기초","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec93zjyryb","category":"Virtual DOM","question":"Virtual DOM은 브라우저 네이티브 엔진 안에서 동작하는 객체이다.","answer":false,"explanation":"브라우저 네이티브 엔진에서 동작하는 것은 Browser DOM이고, Virtual DOM은 JS 인터프리터 안의 추상화 객체이다. [p.5]","source":"8장 [p.5]","difficulty":"표준"},
  {"id":"umxec93zk12oj","category":"Pre-render","question":"Pre-render는 사용자 요청이 들어올 때마다 서버에서 페이지를 렌더링하는 방법이다.","answer":false,"explanation":"Pre-render는 빌드 시 특정 페이지를 미리 렌더링해 HTML 파일로 만들어 두는 방법이며, 서버에서 렌더링하는 것은 SSR이다. [p.9]","source":"8장 [p.9]","difficulty":"표준"},
  {"id":"umxec93zl1tkg","category":"React 진입점","question":"index.js에서 ReactDOM.render(또는 createRoot(...).render(...))는 컴포넌트를 실제 브라우저 화면에 그리는 역할을 한다.","answer":true,"explanation":"index.js에서 React.createElement로 컴포넌트를 생성하고, ReactDOM.render(또는 createRoot(...).render(...))로 실제 브라우저에 화면을 그린다. [p.20]","source":"8장 [p.20]","difficulty":"표준"},
];
