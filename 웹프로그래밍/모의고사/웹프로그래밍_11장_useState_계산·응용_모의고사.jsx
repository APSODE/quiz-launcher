// 업로드: 이건보(apsode) · 2026-12-04
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"11장","title":"11장 useState 계산·응용 모의고사","topic":"useState","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx8pfa2tiaxa","category":"리액트 캡처링","question":"부모에는 캡처링 단계의 클릭 핸들러를, 자식에는 `onClick`을 등록하고 자식을 클릭하면 부모의 핸들러가 자식의 `onClick`보다 먼저 실행된다.","answer":true,"explanation":"캡처링 단계는 부모 → 자식 방향이므로 부모의 캡처링 핸들러가 먼저 실행되고 자식 `onClick`이 이어서 실행된다 [p.7]","difficulty":"표준","source":"11장 [p.7]"},
  {"id":"umx8pfa2ua4n9","category":"연속 setState","question":"`count`가 0일 때 한 이벤트 핸들러 안에서 `setCount(count + 1)`을 연속 세 번 호출하면 다음 렌더링에서 `count` 값은? (숫자만)","answers":["1"],"displayAnswer":"1","explanation":"값을 직접 전달하는 `setState`를 연속 호출하면 한 배치 단위에서 마지막 호출만 반영되어 `0 + 1`만 적용된다 [p.21]","difficulty":"표준","source":"11장 [p.21]"},
  {"id":"umx8pfa2vwur3","category":"함수형 업데이트","question":"`count`가 0일 때 한 이벤트 핸들러 안에서 `setCount(prev => prev + 1)`을 연속 세 번 호출하면 다음 렌더링에서 `count` 값은? (숫자만)","answers":["3"],"displayAnswer":"3","explanation":"이전 state를 받아 새 state를 계산하는 콜백을 전달하면 연속 호출이 모두 누적 반영된다 [p.22]","difficulty":"표준","source":"11장 [p.22]"},
  {"id":"umx8pfa2w4932","category":"이벤트 전파 순서","question":"중첩 요소 `one` > `two` > `three` 각각에 캡처링 핸들러와 버블링 핸들러를 모두 등록했다. `three`를 클릭했을 때 두 번째로 실행되는 핸들러가 등록된 요소는? (요소 이름만)","answers":["two"],"displayAnswer":"two","explanation":"캡처링이 `one → two → three` 순으로 먼저 진행된 뒤 버블링이 `three → two → one` 순으로 이어지므로 두 번째는 `two`의 캡처링 핸들러다 [p.4~6]","difficulty":"심화","source":"11장 [p.4~6]"},
  {"id":"umx8pfa2x9ccu","category":"useState 비동기","question":"`count`가 0일 때 이벤트 핸들러에서 `setCount(count + 1)`을 호출한 직후 같은 핸들러 안에서 `console.log(count)`를 실행하면 출력되는 값은? (숫자만)","answers":["0"],"displayAnswer":"0","explanation":"`useState`는 비동기로 동작해 state를 갱신해도 그 즉시 값이 변경되지 않으므로 갱신 전 값이 출력된다 [p.20]","difficulty":"표준","source":"11장 [p.20]"},
];
