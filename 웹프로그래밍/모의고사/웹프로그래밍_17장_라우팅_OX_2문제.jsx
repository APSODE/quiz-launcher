// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"17장","title":"17장 라우팅 OX 2문제","topic":"라우팅","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8ttuq8s0","category":"공통 레이아웃","question":"Header·Footer처럼 웹 사이트 전반에 보이는 컴포넌트는 공통 레이아웃으로 분리하지 않고 모든 화면 컴포넌트에 각각 포함하는 것이 효율적이다.","answer":false,"explanation":"모든 화면에 중복 포함하는 것은 비효율적이므로 공통 레이아웃을 만들고 본문 컴포넌트만 교체한다 [p.2]","difficulty":"기초","source":"17장 [p.2]"},
  {"id":"umxec8ttvr4px","category":"useParams","question":"`Route`의 path가 `/users/:userId`이고 현재 URL이 `/users/7`이면 `useParams()`는 `{ userId: \"7\" }` 형태의 객체를 반환한다.","answer":true,"explanation":"`useParams()`는 동적 경로 파라미터 이름을 키로 하는 객체를 반환하며 URL에서 추출한 값은 항상 문자열이다 [p.21]","difficulty":"표준","source":"17장 [p.21]"},
];
