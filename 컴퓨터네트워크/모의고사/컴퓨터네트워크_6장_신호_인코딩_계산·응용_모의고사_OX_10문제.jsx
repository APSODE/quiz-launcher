// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 신호 인코딩 계산·응용 모의고사 OX 10문제","topic":"신호 인코딩","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb7x4xziuz","category":"신호 인코딩 분류","question":"신호 인코딩은 데이터와 신호의 형태(디지털·아날로그)에 따라 디지털→디지털, 디지털→아날로그, 아날로그→디지털, 아날로그→아날로그의 4가지로 분류된다.","answer":true,"explanation":"신호 인코딩은 데이터와 신호 형태 조합에 따라 4가지로 나뉜다. [p.5]","source":"6장 신호 인코딩 [p.5]","difficulty":"기초"},
  {"id":"umxdb7x4yi5jl","category":"ASCII 코드","question":"ASCII 코드는 1바이트의 8비트를 모두 문자 코드로 사용하여 한 문자를 표현한다.","answer":false,"explanation":"ASCII의 1바이트는 7비트 코드와 1비트 패리티로 구성된다. [p.8]","source":"6장 신호 인코딩 [p.8]","difficulty":"표준"},
  {"id":"umxdb7x4zjarc","category":"DC Component","question":"비트 1을 +5V, 비트 0을 -5V로 변조하면 두 전압의 평균이 0이므로 DC Component 문제가 발생하지 않는다.","answer":true,"explanation":"비트 1과 0을 나타내는 전압의 평균이 0이면(예: +5V와 -5V) DC Component 문제가 생기지 않는다. [p.15~16]","source":"6장 신호 인코딩 [p.15~16]","difficulty":"기초"},
  {"id":"umxdb7x50tmm4","category":"기준선","question":"비트 1을 10V, 비트 0을 0V로 변조하는 경우, 수신자가 한 비트 시간의 평균 전압과 비교하는 기준선(Base line)은 10V이다.","answer":false,"explanation":"1을 10V, 0을 0V로 변조하면 기준선은 5V이며, 수신자는 한 비트 시간의 평균 전압을 이 값과 비교해 복조한다. [p.13]","source":"6장 신호 인코딩 [p.13]","difficulty":"기초"},
  {"id":"umxdb7x51m2y6","category":"맨체스터 인코딩","question":"맨체스터 인코딩에서는 비트 값이 1인 비트에서만 비트 시간 중앙에 전압 전이가 발생한다.","answer":false,"explanation":"맨체스터 인코딩은 비트 값과 관계없이 매 비트 시간 중앙에서 전압 전이가 발생하며(0과 1은 전이 방향으로 구분), 그래서 자기 동기화가 쉽다. [p.20~21]","source":"6장 신호 인코딩 [p.20~21]","difficulty":"표준"},
  {"id":"umxdb7x52s4o1","category":"QAM","question":"QAM은 반송파의 진폭과 위상뿐 아니라 주파수도 함께 변화시켜 전송 속도를 높이는 변조 방식이다.","answer":false,"explanation":"QAM은 ASK와 PSK를 섞어 진폭과 위상만 바꾸고 주파수는 고정한다. [p.34]","source":"6장 신호 인코딩 [p.34]","difficulty":"표준"},
  {"id":"umxdb7x53399p","category":"변조 방식 판별","question":"반송파의 진폭과 주파수는 일정하고, 비트 값에 따라 시각 0시에 대한 파형의 상대적 위치만 달라지는 디지털-아날로그 변조 방식은 PSK이다.","answer":true,"explanation":"PSK는 진폭과 주파수를 고정하고 시각 0시에 대한 상대적 위상(θ) 차이로 비트를 표현한다. [p.31]","source":"6장 신호 인코딩 [p.31]","difficulty":"표준"},
  {"id":"umxdb7x54371f","category":"PCM 단계","question":"PCM은 양자화 → 표본화 → 부호화 순서로 아날로그 데이터를 2진 디지털 데이터로 변환한다.","answer":false,"explanation":"PCM은 1단계 표본화, 2단계 양자화, 3단계 부호화 순서로 동작한다. [p.39]","source":"6장 신호 인코딩 [p.39]","difficulty":"기초"},
  {"id":"umxdb7x55mdjm","category":"양자화 비트 수","question":"PCM에서 동적 범위 D가 같을 때 양자화 비트 수 n을 3에서 2로 줄이면 양자화 단위 δ는 2배가 된다.","answer":true,"explanation":"δ = D/2^n 이므로 D=10이면 n=3일 때 1.25, n=2일 때 2.5로 2배가 되고 양자화 오차도 커진다. [p.44]","source":"6장 신호 인코딩 [p.44]","difficulty":"표준"},
  {"id":"umxdb7x56z072","category":"AM 변조","question":"AM 변조에서 원 신호 m(t)에 음수 구간이 있으면, 직류 성분 A_c를 더해 전체를 양수로 만든 뒤 반송파와 곱한다.","answer":true,"explanation":"음수 구간을 그대로 곱하면 반송파 위상이 반전되므로 A_c를 더한 A_c+m(t)를 반송파와 곱한다. [p.58~60]","source":"6장 신호 인코딩 [p.58~60]","difficulty":"기초"},
];
