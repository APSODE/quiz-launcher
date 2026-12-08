// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"9장","title":"9장 모듈 시스템과 JSX OX 4문제","topic":"모듈 시스템과 JSX","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec9a5r2zzt","category":"Default Export 가져오기","question":"`export default App;`으로 내보낸 컴포넌트는 `import { App } from './App'`처럼 중괄호 안에 이름을 써서 가져와야 한다.","answer":false,"explanation":"중괄호 안에 정확한 이름을 쓰는 것은 Named Export이고, Default Export는 `{}` 없이 가져온다. [p.4~5]","source":"9장 [p.4~5]","difficulty":"표준"},
  {"id":"umxec9a5skpya","category":"Named Export 이름 변경","question":"math.js에서 `export { add as plus };`로 내보냈다면, 다른 파일에서는 `import { plus } from './math'`처럼 바뀐 이름으로 가져와야 한다.","answer":true,"explanation":"`export { 이름 as 다른이름 }`으로 정해진 이름이 내보내지는 이름이 되고, Named Export는 `{}` 안에 그 정확한 이름을 써야 하며 다르면 오류가 난다. [p.4, p.5]","source":"9장 [p.5]","difficulty":"표준"},
  {"id":"umxec9a5t0dpf","category":"인라인 스타일","question":"JSX에서 `<p style={{ color: 'red', font-size: '20px' }}>`처럼 인라인 스타일 객체 안에 CSS 속성명을 하이픈 표기 그대로 써도 된다.","answer":false,"explanation":"JSX 인라인 스타일은 JavaScript 객체로 작성하며 속성명은 `fontSize`처럼 카멜 표기법을 쓴다. [p.12]","source":"9장 [p.12]","difficulty":"표준"},
  {"id":"umxec9a5un96r","category":"Default Export 작성","question":"`export default function App() { ... }`처럼 함수 선언문 앞에 `export default`를 붙여 기본 내보내기를 할 수 있다.","answer":true,"explanation":"Default Export는 `export default 선언문 또는 값` 형태를 가장 많이 쓴다. [p.5]","source":"9장 [p.5]","difficulty":"기초"},
];
