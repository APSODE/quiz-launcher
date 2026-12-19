// 업로드: 데굴데굴데굴데굴데굴데굴데굴데굴(ahfoqksmf) · 2026-12-19
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"추가10: 신호 인코딩 (OX)","topic":"추가10 신호 인코딩","scopeRev":12,"uploader":"ahfoqksmf"};

const QUESTIONS = [
  {"id":"umxu5p53immsy","category":"인코딩 분류","question":"디지털 데이터를 디지털 신호로 바꾸는 대표 방식으로 맨체스터 인코딩이 있다.","answer":true,"explanation":"디지털 → 디지털은 맨체스터(RZ, NRZ, AMI 등), 디지털 → 아날로그는 ASK·FSK·PSK·QAM, 아날로그 → 디지털은 PCM, 아날로그 → 아날로그는 AM·FM·PM이다.","source":"추가10 신호 인코딩 p.1~10","difficulty":"기초"},
  {"id":"umxu5p53jnyt5","category":"인코딩 분류","question":"ASK, FSK, PSK, QAM은 아날로그 데이터를 아날로그 신호로 바꾸는 방식이다.","answer":false,"explanation":"ASK·FSK·PSK·QAM은 디지털 데이터를 아날로그 신호로 바꾸는 방식이다. 아날로그 → 아날로그는 AM·FM·PM이다.","source":"추가10 신호 인코딩 p.1~10","difficulty":"기초"},
  {"id":"umxu5p53krwza","category":"인코딩 고려사항","question":"1과 0을 나타내는 전압의 평균이 0이 아니면 DC Component 문제가 생길 수 있다.","answer":true,"explanation":"전압이 한동안 일정하면 매우 낮은 주파수의 직류 성분이 생기는데, 평균이 0이면 이 문제가 없다.","source":"추가10 신호 인코딩 p.11~21","difficulty":"표준"},
  {"id":"umxu5p53l58pe","category":"인코딩 고려사항","question":"0V와 10V로 0과 1을 표현하면 DC Component 문제가 생기지 않는다.","answer":false,"explanation":"평균이 0이 아니므로 문제가 있다. −5V와 +5V처럼 평균이 0이어야 문제가 없다.","source":"추가10 신호 인코딩 p.11~21","difficulty":"표준"},
  {"id":"umxu5p53m3fdq","category":"인코딩 고려사항","question":"자기 동기화가 되지 않으면 수신자가 비트의 시작과 끝을 잘못 판단할 수 있다.","answer":true,"explanation":"동기가 어긋나면 101100을 110011110000처럼 잘못 읽는다.","source":"추가10 신호 인코딩 p.11~21","difficulty":"기초"},
  {"id":"umxu5p53narib","category":"맨체스터","question":"맨체스터 인코딩은 클럭과 데이터를 AND 연산한 결과이다.","answer":false,"explanation":"맨체스터 인코딩은 클럭과 데이터를 XOR 연산한 결과다.","source":"추가10 신호 인코딩 p.11~21","difficulty":"표준"},
  {"id":"umxu5p53odx5s","category":"맨체스터","question":"비트 0을 맨체스터 인코딩하면 비트 중간에서 하향 천이가 발생한다.","answer":true,"explanation":"비트 0은 중간에서 High → Low, 비트 1은 Low → High로 바뀐다.","source":"추가10 신호 인코딩 p.11~21","difficulty":"표준"},
  {"id":"umxu5p53pd53s","category":"맨체스터","question":"맨체스터 인코딩은 IEEE 802.3 이더넷에서 사용한다.","answer":true,"explanation":"매 비트 중앙에 전이가 있어 동기화가 쉽고 DC Component 문제가 없다.","source":"추가10 신호 인코딩 p.11~21","difficulty":"기초"},
  {"id":"umxu5p53qbx05","category":"디지털 변조","question":"PSK는 반송파의 진폭을 바꾸어 데이터를 표현한다.","answer":false,"explanation":"PSK는 위상을 바꾼다. 진폭을 바꾸는 것은 ASK다.","source":"추가10 신호 인코딩 p.22~36","difficulty":"기초"},
  {"id":"umxu5p53rq70m","category":"디지털 변조","question":"QAM은 반송파의 진폭과 위상을 함께 바꾸는 방식이다.","answer":true,"explanation":"QAM은 ASK와 PSK를 결합한 방식이며 주파수는 그대로 둔다.","source":"추가10 신호 인코딩 p.22~36","difficulty":"기초"},
  {"id":"umxu5p53scsxb","category":"디지털 변조","question":"8-QAM은 ASK 2레벨과 PSK 4레벨을 조합한 것이다.","answer":true,"explanation":"2 × 4 = 8가지 신호로 신호 하나에 3비트를 싣는다.","source":"추가10 신호 인코딩 p.22~36","difficulty":"심화"},
  {"id":"umxu5p53toumo","category":"멀티레벨","question":"멀티 레벨 시그널 인코딩 방법을 사용할 경우, 에러가 증가할 수 있다.","answer":true,"explanation":"신호 종류가 많아지면 신호 사이 차이가 작아져 잡음에 약해진다.","source":"추가10 신호 인코딩 p.22~36","difficulty":"표준"},
  {"id":"umxu5p53u20ed","category":"멀티레벨","question":"신호 종류가 16개이면 신호 하나에 16비트를 실을 수 있다.","answer":false,"explanation":"L = log₂S이므로 신호 16개면 4비트다.","source":"추가10 신호 인코딩 p.22~36","difficulty":"표준"},
  {"id":"umxu5p53vf4j7","category":"PCM","question":"PCM은 부호화 → 양자화 → 표본화 순서로 진행된다.","answer":false,"explanation":"PCM은 표본화 → 양자화 → 부호화 순서다.","source":"추가10 신호 인코딩 p.37~54","difficulty":"기초"},
  {"id":"umxu5p53wuy76","category":"PCM","question":"표본화 정리에 따르면 최고 주파수와 같은 횟수로만 샘플링해도 원래 신호를 복원할 수 있다.","answer":false,"explanation":"최고 주파수의 2배 이상으로 샘플링해야 복원할 수 있다(예: 음성 4,000Hz → 초당 8,000번).","source":"추가10 신호 인코딩 p.37~54","difficulty":"표준"},
  {"id":"umxu5p53xwz8i","category":"PCM","question":"PCM에서 양자화 비트 수가 클수록 데이터 품질은 좋아진다.","answer":true,"explanation":"비트 수가 많으면 레벨 간격 δ = D / 2^n이 작아져 양자화 오차가 줄어든다.","source":"추가10 신호 인코딩 p.37~54","difficulty":"표준"},
  {"id":"umxu5p53ycvzr","category":"PCM","question":"16비트 PCM은 8비트 PCM보다 동적 범위가 작다.","answer":false,"explanation":"비트 수가 클수록 동적 범위가 크다(8bit 48.16dB, 16bit 96.33dB).","source":"추가10 신호 인코딩 p.37~54","difficulty":"표준"},
  {"id":"umxu5p53z0eue","category":"AM","question":"AM에서 아날로그 데이터에 DC 값을 더하는 이유는 데이터가 음수일 때 생기는 문제를 막기 위해서이다.","answer":true,"explanation":"m(t)·sin(2πft)만 쓰면 m(t)가 음수일 때 문제가 생겨, m(t)에 Ac를 더해 양수로 만든 뒤 곱한다.","source":"추가10 신호 인코딩 p.55~65","difficulty":"심화"},
  {"id":"umxu5p540dimi","category":"PM/FM","question":"PM은 아날로그 데이터에 대해 미분 계산 과정을 포함한다.","answer":true,"explanation":"PM 신호의 주파수 변화는 아날로그 데이터의 기울기(미분)에 비례한다.","source":"추가10 신호 인코딩 p.55~65","difficulty":"심화"},
  {"id":"umxu5p541w14x","category":"PM/FM","question":"FM에서는 아날로그 데이터의 기울기가 클수록 높은 주파수가 된다.","answer":false,"explanation":"FM은 아날로그 데이터 값(크기)이 클수록 고주파다. 기울기에 따라 주파수가 바뀌는 것은 PM이다.","source":"추가10 신호 인코딩 p.55~65","difficulty":"표준"},
];
