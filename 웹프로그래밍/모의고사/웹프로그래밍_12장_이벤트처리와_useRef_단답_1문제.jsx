// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"12장","title":"12장 이벤트처리와 useRef 단답 1문제","topic":"이벤트처리와 useRef","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8lcau208","category":"useRef 렌더링","question":"다음 컴포넌트에서 처음 화면에는 0이 표시된다. 버튼 A를 3번 누른 뒤 버튼 B를 1번 누르면 `<p>`에 표시되는 값은? (숫자만) `const [num, setNum] = useState(0);` / `const countRef = useRef(0);` / 버튼 A 핸들러: `countRef.current = countRef.current + 1;` / 버튼 B 핸들러: `setNum(num + 1);` / JSX: `<p>{countRef.current}</p>`","answers":["3"],"displayAnswer":"3","hint":"ref 값 변경과 state 변경 중 어느 쪽이 다시 렌더링을 일으키는지, 그리고 다시 렌더링될 때 ref의 값이 어떻게 되는지 차례로 따져 본다.","explanation":"버튼 A로 바뀐 ref 값은 리렌더링을 일으키지 않지만 유실되지도 않으므로, 버튼 B의 state 변경으로 리렌더링될 때 누적된 3이 화면에 표시된다. [p.16]","source":"12장 [p.16]","difficulty":"심화"},
];
