// 업로드: 이건보(apsode) · 2026-12-04
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"전송매체","title":"전송매체 전송매체 OX 10문제","topic":"전송매체","scopeRev":7,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx8pep6h6q55","category":"유선 매체","question":"꼬임선과 동축 케이블은 구리와 같은 전도체로 만들어져 전기적 신호를 전달한다.","answer":true,"explanation":"꼬임선과 동축 케이블은 구리 전도체로 전기적 신호를 전달하고, 광섬유만 빛으로 데이터를 전달한다 [p.6]","source":"전송매체 [p.6]","difficulty":"기초"},
  {"id":"umx8pep6imxkt","category":"광섬유 케이블","question":"광섬유 케이블은 외부 전자기장의 영향을 쉽게 받아 오류 발생이 잦다.","answer":false,"explanation":"광섬유 케이블은 감쇄가 상당히 낮고 외부 전자기장의 영향이 없어 오류 발생이 매우 낮다 [p.12]","source":"전송매체 [p.12]","difficulty":"표준"},
  {"id":"umx8pep6jfox2","category":"동축 케이블","question":"동축 케이블의 원통 형태 외부 도체는 전자기장 차폐 효과를 일으켜 잡음 간섭을 줄인다.","answer":true,"explanation":"원통 그물 형태의 외부 도체가 전자기장 차폐 효과를 내어 잡음 간섭을 감소시킨다 [p.10]","source":"전송매체 [p.10]","difficulty":"기초"},
  {"id":"umx8pep6kcbka","category":"광섬유 케이블","question":"광섬유 케이블은 탭(Tap)을 이용해 분기선을 만들기 쉽다는 장점이 있다.","answer":false,"explanation":"광섬유 케이블은 가격이 비싸고 탭을 이용해 분기선을 만들기 어렵다는 단점이 있다 [p.12]","source":"전송매체 [p.12]","difficulty":"기초"},
  {"id":"umx8pep6lcc92","category":"주파수 특성","question":"파장이 긴 신호일수록 감쇄가 크다.","answer":false,"explanation":"파장이 길수록 저주파수이고, 저주파수는 감쇄가 작다(감쇄가 큰 것은 파장이 짧은 고주파수) [p.21, 23~24]","source":"전송매체 [p.21]","difficulty":"심화"},
  {"id":"umx8pep6mg2tm","category":"회절","question":"파장이 짧을수록 회절이 잘 발생한다.","answer":false,"explanation":"회절은 파장이 길수록(저주파수일수록) 잘 발생한다 [p.23~24]","source":"전송매체 [p.23~24]","difficulty":"표준"},
  {"id":"umx8pep6nfjv3","category":"무선 주파수 대역","question":"무선 통신에 쓰이는 마이크로파는 단방향으로 전파된다.","answer":true,"explanation":"마이크로파는 단거리 통신·단방향 전파·회절 보통의 특성을 가지며, 전방향 전파는 라디오파의 특성이다 [p.26]","source":"전송매체 [p.26]","difficulty":"표준"},
  {"id":"umx8pep6oyvv6","category":"동축 케이블 구조","question":"동축 케이블에서 절연체는 원통 그물형 외부 도체의 바깥쪽을 감싼다.","answer":false,"explanation":"동축 케이블은 안쪽부터 중심 도체 → 절연체 → 원통 그물형 외부 도체 → 피복 순이므로 절연체는 외부 도체의 안쪽에 있다 [p.9]","source":"전송매체 [p.9]","difficulty":"표준"},
  {"id":"umx8pep6pmzra","category":"주파수 스펙트럼","question":"주파수 스펙트럼에서 X선은 자외선보다 주파수가 높다.","answer":true,"explanation":"저주파에서 고주파 순서는 라디오파 → 마이크로파 → 적외선 → 가시광선 → 자외선 → X선 → 감마선이다 [p.26]","source":"전송매체 [p.26]","difficulty":"기초"},
  {"id":"umx8pep6qwvu2","category":"동축 vs UTP","question":"동축 케이블은 UTP 케이블보다 장거리 전송이 가능하다.","answer":true,"explanation":"동축 케이블은 UTP 케이블보다 장거리 전송 및 고속 데이터 전송이 가능하다 [p.10]","source":"전송매체 [p.10]","difficulty":"표준"},
];
