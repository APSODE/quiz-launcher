// 업로드: 이건보(apsode) · 2026-12-04
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"17장","title":"17장 라우팅 계산·응용 모의고사","topic":"라우팅","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx8pfbmdmmjl","category":"리다이렉트와 와일드카드","question":"`Navigate` 컴포넌트에서 `replace` 속성을 생략해도 `/about` → `/` → `/posts` 이동 후 뒤로가기 시 `/about`으로 바로 돌아간다.","answer":false,"explanation":"`replace`가 없으면 `/`가 방문 기록에 남아 뒤로가기 시 `/`로 돌아갔다가 다시 `/posts`로 자동 이동되는 문제가 생긴다 [p.17].","source":"17장 p.17","difficulty":"심화"},
  {"id":"umx8pfbmeoekv","category":"상태 유지와 UX","question":"URL에 검색 조건이나 페이지 번호를 남기고 싶지 않으면 `useLocation`에 상태를 보관해야 한다.","answer":false,"explanation":"URL에 상태를 남기고 싶지 않으면 React Context, Zustand / Redux, `sessionStorage` 등 컴포넌트 외부 저장소에 보관한다 [p.24].","source":"17장 p.24","difficulty":"표준"},
  {"id":"umx8pfbmft73h","category":"리다이렉트와 와일드카드","question":"`Navigate`에 `replace`를 추가하면 `/about` → `/` → `/posts` 리다이렉트 후 뒤로가기 시 `/about`으로 정상 복귀한다.","answer":true,"explanation":"`replace`를 지정하면 방문 기록이 `/about` → `/posts`로 교체되어 뒤로가기 시 `/about`으로 돌아갈 수 있다 [p.17].","source":"17장 p.17","difficulty":"표준"},
  {"id":"umx8pfbmgy0yx","category":"내비게이션과 Hook","question":"`navigate(\"/posts\", { replace: true })`를 사용하면 로그인 성공 후 뒤로가기 시 로그인 페이지가 다시 나타나는 상황을 줄일 수 있다.","answer":true,"explanation":"`{ replace: true }` 옵션은 현재 방문 기록 항목을 교체하며 이동하므로 로그인 페이지가 히스토리에 남지 않는다 [p.21].","source":"17장 p.21","difficulty":"표준"},
];
