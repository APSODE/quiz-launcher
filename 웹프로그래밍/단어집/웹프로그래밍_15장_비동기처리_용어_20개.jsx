// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"15장","title":"15장 비동기처리 용어 20개","topic":"비동기처리","uploader":"apsode"};

const TERMS = [
  {"terms":["동기적 처리","동기적처리","동기 처리","동기처리"],"group":"15장","desc":"요청한 순서와 코드가 나타나는 순서대로 순차적으로 작업을 처리하는 방식"},
  {"terms":["비동기적 처리","비동기적처리","비동기 처리","비동기처리"],"group":"15장","desc":"특정 작업이 끝나기 전에 다음 작업을 수행하는 방식"},
  {"terms":["콜백 함수","콜백함수","Callback Function","Callback"],"group":"15장","desc":"다른 함수의 실행이 완료된 후 실행되도록 전달되는 함수"},
  {"terms":["콜백지옥","콜백 지옥","Callback Hell"],"group":"15장","desc":"콜백 함수 안에 콜백 함수를 중첩 호출하여 가독성과 유지보수성이 떨어지는 상태"},
  {"terms":["Promise","프로미스"],"group":"15장","desc":"비동기 작업을 간편하게 처리하기 위해 JS에서 제공하는 객체"},
  {"terms":["Executor"],"group":"15장","desc":"new Promise()에 인자로 전달되어 생성 즉시 자동 실행되는 콜백 함수"},
  {"terms":["resolve"],"group":"15장","desc":"JS 엔진이 미리 만들어 둔 함수로, 작업 성공 시 결과 값을 전달하는 함수"},
  {"terms":["reject"],"group":"15장","desc":"JS 엔진이 미리 만들어 둔 함수로, 작업 실패 시 오류 객체를 전달하는 함수"},
  {"terms":["pending"],"group":"15장","desc":"Promise 내부 state의 초기(대기) 상태"},
  {"terms":["fulfilled"],"group":"15장","desc":"Promise 내부 state의 이행(성공) 상태"},
  {"terms":["rejected"],"group":"15장","desc":"Promise 내부 state의 거부(실패) 상태"},
  {"terms":["Promise Consumer","Consumer","프로미스 컨슈머","컨슈머"],"group":"15장","desc":"Promise의 처리 결과를 받아 사용하는 메서드(then, catch, finally)"},
  {"terms":["settled"],"group":"15장","desc":"성공·실패를 떠나 Promise의 결과가 판명된 상태"},
  {"terms":["Promise.all"],"group":"15장","desc":"여러 Promise를 병렬 실행해 모두 완료될 때까지 기다리며, 배열 순서대로 결과를 반환하는 메서드"},
  {"terms":["Promise.allSettled"],"group":"15장","desc":"성공·실패 여부와 무관하게 모든 Promise가 settled될 때까지 기다려 각 결과를 객체 배열로 반환하는 메서드"},
  {"terms":["Promise.race"],"group":"15장","desc":"성공·실패 여부와 무관하게 가장 먼저 settled되는 Promise 하나의 결과를 반환하는 메서드"},
  {"terms":["Promise.any"],"group":"15장","desc":"가장 먼저 fulfilled되는 Promise 하나의 결과를 반환하는 메서드"},
  {"terms":["Syntactic Sugar","SyntacticSugar","문법적 설탕"],"group":"15장","desc":"새로운 기능이 아니라 기존 문법(Promise)을 더 쉽게 표현하고 읽기 위해 제공하는 문법"},
  {"terms":["async"],"group":"15장","desc":"함수 선언 앞에 붙여 해당 함수가 항상 Promise 객체를 반환하도록 하는 키워드"},
  {"terms":["await"],"group":"15장","desc":"Promise가 처리될 때까지 async 함수의 실행을 일시 중단하고 결과 값을 반환하는 키워드"},
];
