// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"10장","title":"10장 컴포넌트 단답 3문제","topic":"컴포넌트","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec9e0n4h80","category":"defaultProps 적용","question":"다음 코드를 렌더링했을 때 화면에 출력되는 문자열은? (공백 없이) — `function Student(props) { return <p>{props.name}-{props.grade}</p>; }` / `Student.defaultProps = { name: \"손님\", grade: 1 };` / `<Student name=\"민수\" />`","answers":["민수-1"],"displayAnswer":"민수-1","hint":"부모가 실제로 넘긴 속성과 생략한 속성을 나누어 각각 어떤 값이 쓰이는지 생각한다.","explanation":"전달된 name은 \"민수\"가 쓰이고, 생략된 grade만 defaultProps의 기본값 1이 쓰인다. [p.11~12]","source":"10장 [p.11~12]","difficulty":"심화"},
  {"id":"umxec9e0osvyf","category":"map 반복 렌더링","question":"다음 코드에서 Menu 컴포넌트는 몇 번 렌더링되는가? (숫자만) — `const menus = [\"김밥\", \"라면\", \"우동\", \"쫄면\"];` / `return <ul>{menus.map(m => <Menu name={m} />)}</ul>;`","answers":["4","4번","4개"],"displayAnswer":"4","hint":"배열의 각 요소마다 콜백이 한 번씩 실행되어 컴포넌트를 하나씩 만든다.","explanation":"map은 배열 요소마다 Menu 컴포넌트를 하나씩 만들어 반복 렌더링을 간소화하므로 요소 수만큼 렌더링된다. [p.32~33]","source":"10장 [p.32~33]","difficulty":"표준"},
  {"id":"umxec9e0pp1qu","category":"구조분해 할당과 기본 파라미터","question":"다음 코드를 렌더링했을 때 화면에 출력되는 문자열은? (공백 없이) — `function Score({ subject, point = 0 }) { return <p>{subject}:{point}</p>; }` / `<Score subject=\"수학\" />`","answers":["수학:0"],"displayAnswer":"수학:0","hint":"매개변수 자리에서 꺼낸 속성 중 부모가 넘기지 않은 것이 무엇인지 확인한다.","explanation":"subject는 전달된 \"수학\"이 쓰이고, 생략된 point는 매개변수 자리에 지정한 기본 파라미터 0이 쓰인다. [p.10, p.14]","source":"10장 [p.10, p.14]","difficulty":"심화"},
];
