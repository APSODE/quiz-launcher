// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"13장","title":"13장 유용한 Hook OX 5문제","topic":"유용한 Hook","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8m42kr7p","category":"의존성 비교","question":"컴포넌트 안에서 `const option = { size: 10 };`을 선언하고 `useEffect(() => { ... }, [option]);`으로 지정하면, 다른 state가 바뀌어 리렌더링될 때마다 이 Effect가 다시 실행된다.","answer":true,"explanation":"렌더링마다 컴포넌트 함수가 다시 실행되어 option 객체가 새로 만들어지고, 참조가 바뀐 객체는 Object.is() 비교에서 다른 값으로 판단되기 때문이다 [p.5, p.8]","source":"13장 [p.5]","difficulty":"심화"},
  {"id":"umxec8m43lrlz","category":"useMemo","question":"`const double = useMemo(() => num * 2, [num]);`에서 num이 2에서 4로 바뀌어 리렌더링되면 double은 8로 다시 계산된다.","answer":true,"explanation":"useMemo는 의존성 배열의 값이 바뀌면 재계산하므로 num이 4가 된 시점에 4 * 2 = 8이 된다 [p.9, p.11]","source":"13장 [p.11]","difficulty":"기초"},
  {"id":"umxec8m4490n1","category":"useMemo","question":"`const result = useMemo(() => heavy(num), [num]);`가 있는 컴포넌트에서 text state만 바뀌어 리렌더링되면 heavy 함수가 다시 호출된다.","answer":false,"explanation":"의존성인 num이 이전과 같으므로 useMemo는 이전 결과를 재사용하고 heavy를 다시 호출하지 않는다 [p.9]","source":"13장 [p.9]","difficulty":"표준"},
  {"id":"umxec8m45zznr","category":"useCallback","question":"React.memo로 감싼 자식에게 `const handleClick = useCallback(() => { ... }, [count]);`로 만든 함수를 props로 넘기면, count가 바뀌어 부모가 리렌더링되어도 자식의 리렌더링은 생략된다.","answer":false,"explanation":"의존성 count가 바뀌면 함수가 새로 만들어져 참조가 달라지므로 React.memo는 props가 바뀐 것으로 보고 자식을 다시 렌더링한다 [p.12, p.13]","source":"13장 [p.13]","difficulty":"심화"},
  {"id":"umxec8m464zc3","category":"Styled Components","question":"`const Title = styled.h1` 뒤에 CSS를 작성해 만든 Title 컴포넌트는 h1 태그로 렌더링된다.","answer":true,"explanation":"Styled Components는 `styled.tagName` 문법으로 해당 태그에 스타일을 입힌 컴포넌트를 만든다 [p.15]","source":"13장 [p.15]","difficulty":"기초"},
];
