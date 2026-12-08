// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"9장","title":"9장 모듈 시스템과 JSX 객관식 2문제","topic":"모듈 시스템과 JSX","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec98m74s7l","category":"Named Export 작성 형태","question":"다음 중 Named Export를 작성하는 형태가 아닌 것은?","choices":["export const a = 1;","export { a };","export { a as b };","export default a;"],"answer":3,"hint":"이름을 정해 여러 개를 내보내는 방식과 한 파일에 하나만 내보내는 방식의 문법 차이를 떠올린다.","explanation":"Named Export는 선언문 앞 `export`, `export { 이름 }`, `export { 이름 as 다른이름 }` 형태로 쓰고, `export default ...`는 Default Export의 형태다. [p.5]","source":"9장 [p.5]","difficulty":"표준"},
  {"id":"umxec98m88vjg","category":"JSX 주석","question":"JSX 내부에 주석을 작성하는 올바른 형태는?","choices":["{<!-- 주석 내용 -->}","{/* 주석 내용 */}","<!-- 주석 내용 -->","/* 주석 내용 */"],"answer":1,"hint":"JSX 안에 쓰는 주석이 HTML 주석인지 JavaScript 주석인지, 그리고 JSX 안에서 JavaScript를 쓰려면 무엇이 필요한지 함께 따져 보자.","explanation":"JSX 내부의 주석은 HTML 주석(`<!-- -->`)이 아니라 중괄호 안에 JavaScript 블록 주석을 넣은 `{/* 주석 내용 */}` 형태로 작성한다. [p.12]","source":"9장 [p.12]","difficulty":"기초"},
];
