// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"13장","title":"13장 유용한 Hook 단답 3문제","topic":"유용한 Hook","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8nnm48mx","category":"useEffect 실행 횟수","question":"두 번째 인자를 생략한 `useEffect(() => { console.log(\"run\"); });`가 있는 컴포넌트가 처음 렌더링된 뒤, state 변경으로 3번 더 리렌더링되었다. \"run\"은 총 몇 번 출력되는가? (숫자만)","answers":["4","4번","4회"],"displayAnswer":"4","hint":"두 번째 인자가 없을 때 Effect가 어느 렌더링에서 실행되는지 떠올려 처음 렌더링까지 포함해 세어 보세요.","explanation":"의존성 배열을 생략하면 모든 렌더링마다 실행되므로 처음 1번 + 리렌더링 3번 = 4번이다 [p.3~4]","source":"13장 [p.3~4]","difficulty":"표준"},
  {"id":"umxec8nnnpz0l","category":"useEffect 실행 횟수","question":"`useEffect(() => { console.log(\"run\"); }, [count]);`가 있는 컴포넌트가 처음 렌더링된 뒤, count를 바꾸는 setCount가 2번, text를 바꾸는 setText가 3번 따로 호출되어 매번 리렌더링되었다(값은 매번 이전과 다르다). \"run\"은 총 몇 번 출력되는가? (숫자만)","answers":["3","3번","3회"],"displayAnswer":"3","hint":"마운트 시점의 실행과, 리렌더링 때 의존성 배열 안의 값이 실제로 바뀐 경우만 따로 세어 보세요.","explanation":"마운트 후 1번 실행되고, 이후에는 의존성 count가 바뀐 2번의 리렌더링에서만 재실행되어 1 + 2 = 3번이다 [p.2, p.4]","source":"13장 [p.4]","difficulty":"심화"},
  {"id":"umxec8nnodlxn","category":"useMemo","question":"`const double = useMemo(() => num * 2, []);`에서 num의 초깃값은 1이었고, 이후 setNum(5)로 num이 5가 되어 리렌더링되었다. 이때 화면에 `{double}`로 표시되는 값은? (숫자만)","answers":["2"],"displayAnswer":"2","hint":"두 번째 인자가 빈 배열일 때 계산 결과가 언제 정해지고 이후 어떻게 되는지 생각해 보세요.","explanation":"의존성 배열이 []이면 최초 렌더링에서 계산한 결과(1 * 2)를 계속 재사용하므로 num이 바뀌어도 2가 표시된다 [p.11]","source":"13장 [p.11]","difficulty":"표준"},
];
