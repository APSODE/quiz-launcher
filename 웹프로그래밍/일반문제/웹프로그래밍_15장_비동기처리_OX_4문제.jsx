// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"15장","title":"15장 비동기처리 OX 4문제","topic":"비동기처리","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8ofekwcy","category":"Promise 상태","question":"거부(rejected)된 Promise도 성공·실패를 떠나 결과가 판명된 settled 상태에 해당한다.","answer":true,"explanation":"settled는 성공·실패를 떠나 Promise의 결과가 판명된 상태이므로 fulfilled뿐 아니라 rejected도 포함된다. [p.6, p.16]","source":"15장 [p.16]","difficulty":"표준"},
  {"id":"umxec8off40n5","category":"Promise.any","question":"Promise.any에 전달한 Promise 중 먼저 거부된 것이 있더라도, Promise.any는 가장 먼저 이행(fulfilled)된 Promise의 결과를 반환한다.","answer":true,"explanation":"Promise.any는 가장 먼저 fulfilled되는 Promise 하나의 결과를 반환하며, 성공·실패 무관하게 가장 먼저 settled된 결과를 반환하는 것은 Promise.race이다. [p.17]","source":"15장 [p.17]","difficulty":"표준"},
  {"id":"umxec8ofgsa4s","category":"Promise.all","question":"Promise.all은 전달된 Promise들을 앞의 Promise가 완료된 뒤에 다음 Promise를 실행하는 방식으로 순차 실행한다.","answer":false,"explanation":"Promise.all은 여러 Promise를 병렬 실행해 모두 완료될 때까지 기다리는 메서드이다. [p.14]","source":"15장 [p.14]","difficulty":"기초"},
  {"id":"umxec8ofhcyp5","category":"Promise.allSettled","question":"Promise.allSettled는 전달된 Promise 중 가장 먼저 settled된 Promise 하나의 결과만 반환한다.","answer":false,"explanation":"Promise.allSettled는 모든 Promise가 settled될 때까지 기다려 각 결과를 객체 배열로 반환하며, 가장 먼저 settled된 하나의 결과를 반환하는 것은 Promise.race이다. [p.16, p.17]","source":"15장 [p.16]","difficulty":"표준"},
];
