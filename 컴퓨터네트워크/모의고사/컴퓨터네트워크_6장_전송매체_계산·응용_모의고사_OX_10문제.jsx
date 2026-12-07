// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 전송매체 계산·응용 모의고사 OX 10문제","topic":"전송매체","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb7yoh5vya","category":"광섬유 케이블","question":"광섬유 케이블은 구리 전도체를 통해 전기적 신호로 데이터를 전달한다.","answer":false,"explanation":"구리 전도체로 전기적 신호를 전달하는 것은 꼬임선·동축 케이블이고, 광섬유 케이블은 유리섬유 속에서 빛(레이저광)의 전반사로 데이터를 전달한다. [p.6, 11]","source":"6장 전송매체 [p.6, 11]","difficulty":"기초"},
  {"id":"umxdb7yoiv3jz","category":"동축 케이블","question":"동축 케이블은 차폐가 없는(Unshielded) UTP 케이블과 달리 전자기장 차폐 효과로 잡음 간섭을 줄인다.","answer":true,"explanation":"동축 케이블은 원통 형태의 바깥 도체가 전자기장 차폐 효과를 내 잡음 간섭을 줄이며, UTP는 이름대로 차폐가 없다. [p.10]","source":"6장 전송매체 [p.10]","difficulty":"기초"},
  {"id":"umxdb7yojzfat","category":"광섬유 케이블","question":"광섬유 케이블은 탭(Tap)을 이용해 분기선을 만들기 쉽다.","answer":false,"explanation":"광섬유 케이블은 가격이 비싸고 탭을 이용해 분기선을 만들기 어렵다는 단점이 있다. [p.12]","source":"6장 전송매체 [p.12]","difficulty":"기초"},
  {"id":"umxdb7yokknko","category":"주파수 계산","question":"주기 T가 0.2초인 주기 신호의 주파수는 5 Hz이다.","answer":true,"explanation":"f = 1/T 이므로 1 ÷ 0.2초 = 5 Hz, 즉 1초에 같은 모양이 5번 반복된다. [p.17]","source":"6장 전송매체 [p.17]","difficulty":"표준"},
  {"id":"umxdb7yolgvw8","category":"대역폭 계산","question":"어떤 신호의 주파수 범위가 2,000 Hz ~ 10,000 Hz일 때, 이 신호의 대역폭은 12,000 Hz이다.","answer":false,"explanation":"대역폭은 최고 주파수에서 최저 주파수를 뺀 값이므로 10,000 − 2,000 = 8,000 Hz이다(더하면 안 된다). [p.25]","source":"6장 전송매체 [p.25]","difficulty":"표준"},
  {"id":"umxdb7yomozo0","category":"회절","question":"사람이 보이지 않는 길모퉁이 너머에서도 소리가 들리는 것은 회절의 예이다.","answer":true,"explanation":"회절은 파동이 장애물을 만나면 돌아서 나가거나 넓게 퍼지는 현상으로, 문틈·복도·길모퉁이 너머로 소리가 들리는 것이 일상의 예이다. [p.23~24]","source":"6장 전송매체 [p.23~24]","difficulty":"기초"},
  {"id":"umxdb7yoncvty","category":"저주파수와 고주파수","question":"고주파수 신호는 저주파수 신호보다 거리에 따른 감쇄가 작다.","answer":false,"explanation":"고주파수는 에너지는 많지만 감쇄가 크고 회절이 작으며, 감쇄가 작은 쪽은 저주파수이다. [p.19, 21]","source":"6장 전송매체 [p.19, 21]","difficulty":"표준"},
  {"id":"umxdb7yoonf34","category":"주파수 스펙트럼","question":"주파수 스펙트럼에서 적외선은 마이크로파보다 높은 주파수 대역에 있다.","answer":true,"explanation":"저주파에서 고주파 순서는 라디오파 → 마이크로파 → 적외선 → 가시광선 → 자외선 → X선 → 감마선이다. [p.26]","source":"6장 전송매체 [p.26]","difficulty":"기초"},
  {"id":"umxdb7yoplmtg","category":"무선 대역 선택","question":"라디오파·마이크로파·적외선 가운데, 넓은 지역에 전방향으로 퍼지고 장애물 뒤까지 잘 전달되어야 하는 장거리 방송에 가장 알맞은 대역은 라디오파이다.","answer":true,"explanation":"라디오파는 장거리 통신·전방향 전파·회절이 좋아 라디오·TV에 쓰이고, 마이크로파와 적외선은 단방향 전파이다. [p.26]","source":"6장 전송매체 [p.26]","difficulty":"표준"},
  {"id":"umxdb7yoqvgml","category":"주기와 회절","question":"주기가 20 ms인 신호는 주기가 5 ms인 신호보다 회절이 작다.","answer":false,"explanation":"f = 1/T 로 바꾸면 각각 50 Hz와 200 Hz이고, 주파수가 낮을수록(파장이 길수록) 회절이 크므로 주기 20 ms 신호의 회절이 더 크다. [p.17, 23~24]","source":"6장 전송매체 [p.17, 23~24]","difficulty":"심화"},
];
