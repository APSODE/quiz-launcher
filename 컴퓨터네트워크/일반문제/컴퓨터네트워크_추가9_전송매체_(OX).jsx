// 업로드: 데굴데굴데굴데굴데굴데굴데굴데굴(ahfoqksmf) · 2026-12-19
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"추가9: 전송매체 (OX)","topic":"추가9 전송매체","scopeRev":12,"uploader":"ahfoqksmf"};

const QUESTIONS = [
  {"id":"umxu5p0guyzpu","category":"유선 매체","question":"꼬임선은 구리선 두 가닥을 균일하게 꼬아 다발로 묶고 피복을 씌운 케이블이다.","answer":true,"explanation":"가장 널리 쓰이는 유선 매체다.","source":"추가9 전송매체 p.7~8","difficulty":"기초"},
  {"id":"umxu5p0gv8m4t","category":"유선 매체","question":"최근 UTP는 4쌍 중 2쌍만 사용하고 나머지 2쌍은 예비로 둔다.","answer":false,"explanation":"예전에는 2쌍(송신·수신)만 썼지만, 최근에는 4쌍을 모두 사용한다(2쌍 송신, 2쌍 수신).","source":"추가9 전송매체 p.7~8","difficulty":"표준"},
  {"id":"umxu5p0gwq4g7","category":"유선 매체","question":"동축 케이블은 원통형 차폐로 잡음 간섭을 줄여 UTP보다 장거리·고속 전송에 유리하다.","answer":true,"explanation":"LAN과 케이블 TV에 쓰인다.","source":"추가9 전송매체 p.9~10","difficulty":"표준"},
  {"id":"umxu5p0gx0uvx","category":"유선 매체","question":"동축 케이블은 중심의 내부 도체가 아니라 그물형 외부 도체로 신호를 전송한다.","answer":false,"explanation":"신호는 중심의 내부 도체로 흐르고, 그물형 외부 도체는 원통형 차폐 역할을 한다.","source":"추가9 전송매체 p.9~10","difficulty":"심화"},
  {"id":"umxu5p0gycw35","category":"유선 매체","question":"광섬유에서 빛은 굴절을 반복하며 진행한다.","answer":false,"explanation":"광섬유는 밀도·굴절률이 다른 안팎의 유리 섬유로 만들어, 빛이 전반사로 진행한다.","source":"추가9 전송매체 p.11~12","difficulty":"표준"},
  {"id":"umxu5p0gzj8mq","category":"유선 매체","question":"광섬유는 전자기 간섭에 강하다.","answer":true,"explanation":"외부 전자기장의 영향을 받지 않아 오류가 매우 낮고, 감쇄도 매우 낮다.","source":"추가9 전송매체 p.11~12","difficulty":"기초"},
  {"id":"umxu5p0h0dt6a","category":"유선 매체","question":"광섬유는 탭을 이용해 분기선을 만들기 쉽다.","answer":false,"explanation":"탭으로 분기선을 만들기 어렵고 비싼 것이 광섬유의 단점이다.","source":"추가9 전송매체 p.11~12","difficulty":"표준"},
  {"id":"umxu5p0h1ozt0","category":"무선 기초 용어","question":"주파수는 주기의 역수이다.","answer":true,"explanation":"f = 1 / T이며 단위는 Hz다.","source":"추가9 전송매체 p.13~17","difficulty":"기초"},
  {"id":"umxu5p0h2kc9p","category":"무선 기초 용어","question":"대역폭은 신호를 보낼 수 있는 주파수 범위 또는 단위 시간당 전송량을 뜻한다.","answer":true,"explanation":"예: 음성 300~3,400Hz → 대역폭 3,100Hz, 또는 100Mbps. 차선 수에 비유된다.","source":"추가9 전송매체 p.13~17","difficulty":"기초"},
  {"id":"umxu5p0h396hg","category":"무선 기초 용어","question":"음성 신호의 주파수 범위가 300~3,400Hz이면 대역폭은 3,400Hz이다.","answer":false,"explanation":"대역폭은 주파수 범위의 폭이므로 3,400 − 300 = 3,100Hz다.","source":"추가9 전송매체 p.13~17","difficulty":"표준"},
  {"id":"umxu5p0h4ihes","category":"주파수 특징","question":"고주파수는 저주파수보다 에너지가 적다.","answer":false,"explanation":"주파수가 높을수록 에너지가 많다.","source":"추가9 전송매체 p.19~25","difficulty":"표준"},
  {"id":"umxu5p0h50t00","category":"주파수 특징","question":"저주파수는 고주파수보다 감쇄가 더 작다.","answer":true,"explanation":"고주파수일수록 거리에 따른 감쇄가 크다.","source":"추가9 전송매체 p.19~25","difficulty":"표준"},
  {"id":"umxu5p0h6d0hy","category":"주파수 특징","question":"저주파수가 고주파수보다 회절이 잘 발생한다.","answer":true,"explanation":"파장이 길수록(저주파수) 장애물을 돌아가거나 작은 구멍을 지나 잘 퍼진다.","source":"추가9 전송매체 p.19~25","difficulty":"표준"},
  {"id":"umxu5p0h7q2dy","category":"주파수 특징","question":"고주파수는 모든 방향으로 퍼지는 전방향성을 가진다.","answer":false,"explanation":"고주파수는 한 방향(단방향), 저주파수는 모든 방향으로 퍼진다.","source":"추가9 전송매체 p.19~25","difficulty":"표준"},
  {"id":"umxu5p0h8zbcx","category":"주파수 스펙트럼","question":"마이크로파는 라디오파보다 주파수가 낮다.","answer":false,"explanation":"주파수는 라디오파 < 마이크로파 < 적외선 순으로 높아진다.","source":"추가9 전송매체 p.18, p.26~27","difficulty":"표준"},
  {"id":"umxu5p0h9a29l","category":"주파수 스펙트럼","question":"무선 통신에는 라디오파, 마이크로파, 적외선이 사용된다.","answer":true,"explanation":"가시광선·자외선·X선·감마선은 조명, 살균, 검사, 치료 등에 쓰인다.","source":"추가9 전송매체 p.26~27","difficulty":"기초"},
  {"id":"umxu5p0hawbo0","category":"주파수 스펙트럼","question":"적외선은 회절이 잘 일어나 리모컨 신호가 벽 너머까지 전달된다.","answer":false,"explanation":"적외선은 초단거리·단방향이며 회절이 없다.","source":"추가9 전송매체 p.26~27","difficulty":"심화"},
  {"id":"umxu5p0hb8db6","category":"주파수 스펙트럼","question":"라디오파는 장거리·전방향 전송이 가능해 라디오와 TV 방송에 사용된다.","answer":true,"explanation":"회절도 좋아 신호가 잘 전달된다.","source":"추가9 전송매체 p.26~27","difficulty":"기초"},
  {"id":"umxu5p0hcz86h","category":"주파수 스펙트럼","question":"ITU 주파수 분류에서 3GHz~30GHz 대역(SHF)은 라디오파에 속한다.","answer":false,"explanation":"SHF(3~30GHz)와 EHF(30~300GHz)는 마이크로파이고, 라디오파는 VLF~UHF(3KHz~3GHz)다.","source":"추가9 전송매체 p.18","difficulty":"심화"},
];
