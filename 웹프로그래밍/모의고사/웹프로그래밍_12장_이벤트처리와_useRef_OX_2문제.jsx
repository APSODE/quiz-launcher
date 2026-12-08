// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"12장","title":"12장 이벤트처리와 useRef OX 2문제","topic":"이벤트처리와 useRef","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec9inboqhc","category":"useRef 렌더링","question":"`const countRef = useRef(0);`을 만들고 버튼 클릭 핸들러에서 `countRef.current = countRef.current + 1;`만 실행하며 JSX에 `<p>{countRef.current}</p>`를 표시하는 컴포넌트(다른 state 변경 없음)에서는, 버튼을 누를 때마다 화면의 숫자가 바로 1씩 늘어난다.","answer":false,"explanation":"state와 달리 ref의 `current` 값이 바뀌어도 리렌더링이 발생하지 않으므로 화면의 숫자는 갱신되지 않는다. [p.16]","source":"12장 [p.16]","difficulty":"표준"},
  {"id":"umxec9incwira","category":"객체 상태 관리","question":"`form = { id: \"\", pw: \"\" }`를 `setForm({ ...form, [e.target.name]: e.target.value })` 단일 핸들러로 갱신할 때, 비밀번호 `<input>`의 `name` 속성 값이 `\"pw\"`여야 입력 시 `form.pw`가 갱신된다.","answer":true,"explanation":"단일 핸들러는 `e.target.name`(input의 `name` 속성 값)을 계산된 속성 이름으로 써서 해당 키만 덮어쓰므로, `name`이 state의 키와 같아야 그 속성이 갱신된다. [p.9~10] [p.12]","source":"12장 [p.12]","difficulty":"표준"},
];
