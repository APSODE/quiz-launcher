// 교체 업로드: 이건보(apsode) · 2026-12-04
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 신호 인코딩 OX 15문제","topic":"신호 인코딩","scopeRev":8,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx8pett5dnzu","category":"신호 인코딩 개요","question":"신호 인코딩은 TCP/IP 계층 중 물리 계층에서 전송 매체를 통한 장치 간 비트 단위 전송을 담당한다.","answer":true,"explanation":"신호 인코딩은 TCP/IP 최하위 계층인 물리 계층에서 비트 데이터를 신호로 바꿔 장치 간 비트 단위 전송을 담당한다 [p.2~4].","source":"신호 인코딩 [p.2~4]","difficulty":"기초"},
  {"id":"umx8pett60gr3","category":"디지털-디지털 변환","question":"디지털-디지털 변환은 디지털 데이터 1과 0을 연속적인 전압 파형으로 변환한다.","answer":false,"explanation":"디지털-디지털 변환은 1과 0을 불연속적인 전압(전기 에너지 펄스)으로 바꾸며, 연속 전압 파형으로 바꾸는 것은 디지털-아날로그 변조다 [p.12].","source":"신호 인코딩 [p.12]","difficulty":"표준"},
  {"id":"umx8pett7ygmi","category":"문자 코드","question":"ASCII 코드는 1문자를 8비트 데이터 코드로 표현하여 256개의 문자를 나타낸다.","answer":false,"explanation":"ASCII 코드의 1바이트는 7비트 코드와 1비트 패리티로 구성된다 [p.8].","source":"신호 인코딩 [p.8]","difficulty":"표준"},
  {"id":"umx8pett89ezk","category":"문자 코드","question":"유니코드(UNI)는 한글의 조합형·완성형·옛 글자를 모두 표현할 수 있다.","answer":true,"explanation":"UNI는 국제 표준 2바이트 코드로 한글의 조합형·완성형·옛 글자를 모두 표현할 수 있다 [p.9].","source":"신호 인코딩 [p.9]","difficulty":"기초"},
  {"id":"umx8pett9q41q","category":"직류와 교류","question":"컴퓨터 내부에서는 교류(AC)만 사용한다.","answer":false,"explanation":"컴퓨터 내부는 직류(DC)만 사용하므로 파워서플라이가 일상의 교류를 직류로 변환한다 [p.14].","source":"신호 인코딩 [p.14]","difficulty":"기초"},
  {"id":"umx8pettarutc","category":"DC Component","question":"디지털-디지털 인코딩에서 비트 1과 0을 나타내는 전압의 평균이 0이면 DC Component 문제가 발생한다.","answer":false,"explanation":"두 전압의 평균이 0이면(예: +5V와 −5V) DC Component 문제가 발생하지 않는다 [p.15~16].","source":"신호 인코딩 [p.15~16]","difficulty":"표준"},
  {"id":"umx8pettbs4vq","category":"맨체스터 인코딩","question":"클락(Clock) 신호와 데이터를 XOR 연산해 만드는 방식의 맨체스터 인코딩에서, 비트 0은 비트 중간에서 상향 천이(Low→High)가 일어난다.","answer":false,"explanation":"클락과 데이터를 XOR하는 방식(원천의 정의)을 전제로 하면 비트 0은 하향 천이(High→Low), 비트 1은 상향 천이(Low→High)다. 천이 방향은 표기 방식에 따라 반대로 정하기도 하므로 이 전제가 필요하다 [p.19~20].","source":"신호 인코딩 [p.19~20]","difficulty":"표준"},
  {"id":"umx8pettcgu37","category":"신호 인코딩 분류","question":"신호 인코딩은 데이터와 신호의 형태(디지털·아날로그)에 따라 4가지로 분류된다.","answer":true,"explanation":"디지털→디지털, 디지털→아날로그, 아날로그→디지털, 아날로그→아날로그의 4가지로 분류된다 [p.5].","source":"신호 인코딩 [p.5]","difficulty":"기초"},
  {"id":"umx8pettdz7ty","category":"FSK","question":"FSK 변조에서는 비트 값과 관계없이 반송파의 진폭이 일정하다.","answer":true,"explanation":"FSK는 서로 다른 두 주파수로 비트를 표현하며 진폭과 위상은 변하지 않는다 [p.29].","source":"신호 인코딩 [p.29]","difficulty":"기초"},
  {"id":"umx8pettev30o","category":"QAM","question":"QAM은 반송파의 진폭·주파수·위상을 모두 변화시키는 변조 방식이다.","answer":false,"explanation":"QAM은 ASK와 PSK를 혼합해 진폭과 위상만 바꾸며 주파수는 고정한다 [p.34].","source":"신호 인코딩 [p.34]","difficulty":"심화"},
  {"id":"umx8pettfd3b5","category":"멀티레벨","question":"멀티레벨 기법은 신호 종류 수를 늘려 심볼당 데이터 비트 수를 늘림으로써 데이터 전송 속도를 높인다.","answer":true,"explanation":"신호 종류 수 S를 늘리면 심볼당 비트 수(L = log₂S)가 늘어 전송 속도가 향상된다 [p.27~28].","source":"신호 인코딩 [p.27~28]","difficulty":"표준"},
  {"id":"umx8pettgxe0g","category":"표본화","question":"아날로그 신호를 원래대로 복원하려면 그 신호의 최고 주파수와 같은 빈도로 샘플링하면 충분하다.","answer":false,"explanation":"나이퀴스트-섀넌 샘플링 정리에 따라 최고 주파수의 2배 이상으로 샘플링해야 원 데이터를 복원할 수 있다 [p.41].","source":"신호 인코딩 [p.41]","difficulty":"표준"},
  {"id":"umx8petthc5r0","category":"양자화 비트 수","question":"아날로그 진폭 값을 이산 값으로 근사할 때, 표현에 쓰는 비트 수가 클수록 인접 레벨 간 진폭 간격이 커져 근사 오차가 늘어난다.","answer":false,"explanation":"양자화 비트 수 n이 클수록 양자화 단위(δ = D/2ⁿ)가 작아져 더 세밀하게 근사하고 양자화 오차가 줄어든다 [p.44, 53].","source":"신호 인코딩 [p.44, 53]","difficulty":"표준"},
  {"id":"umx8pettihmnu","category":"AM","question":"AM 변조에서 음수 구간이 있는 원 신호 m(t)에 반송파를 그대로 곱하면 그 구간에서 반송파의 위상이 반전된다.","answer":true,"explanation":"m(t)가 음수인 구간에서는 곱한 결과의 부호가 뒤집혀 반송파 위상이 반전되므로 그대로 곱해 보내면 안 된다 [p.58~60].","source":"신호 인코딩 [p.58~60]","difficulty":"표준"},
  {"id":"umx8pettjmui1","category":"맨체스터 인코딩","question":"맨체스터 인코딩에서는 같은 비트가 여러 번 연속되어도 각 비트 시간 중앙에서 전압 전이가 일어난다.","answer":true,"explanation":"맨체스터 인코딩은 비트 값과 관계없이 매 비트 시간 중앙에서 전압 전이가 발생해 동기화가 쉽다 [p.21].","source":"신호 인코딩 [p.21]","difficulty":"표준"},
];
