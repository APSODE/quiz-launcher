// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 신호 인코딩 OX 17문제","topic":"신호 인코딩","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec6lns1zh9","category":"데이터 종류별 전송","question":"멀티미디어(디지털) 데이터는 별도의 코드 변환 없이 바로 변조해 전송한다.","answer":true,"explanation":"멀티미디어(디지털)는 코드 변환 없이 바로 변조·전송하고, 문자(디지털)는 코드 변환 후 변조·전송한다. [p.6]","source":"6장 [p.6]","difficulty":"기초"},
  {"id":"umxec6lntuzuw","category":"데이터 종류별 전송","question":"음성(아날로그) 데이터는 2진 데이터로 바꾸지 않고 바로 아날로그 변조해 전송할 수도 있다.","answer":true,"explanation":"음성은 바로 아날로그 변조·전송하거나, 표본화→양자화→부호화로 2진 데이터로 바꾼 뒤 변조·전송한다. [p.6]","source":"6장 [p.6]","difficulty":"표준"},
  {"id":"umxec6lnurdx5","category":"음성의 2진 변환","question":"DPCM과 ADPCM은 음성을 2진 데이터로 변환하는 기법에 속한다.","answer":true,"explanation":"음성을 2진 데이터로 변환하는 기법에는 PCM, DPCM, ADPCM, DM, ADM이 있다. [p.10]","source":"6장 [p.10]","difficulty":"기초"},
  {"id":"umxec6lnve2f1","category":"문자 코드","question":"주로 PC에서 쓰이는 미국 표준 문자 코드는 유니코드(UNI)이다.","answer":false,"explanation":"주로 PC에서 쓰이는 미국 표준 코드는 ASCII이고, 유니코드(UNI)는 국제 표준 2바이트 코드이다. [p.8~9]","source":"6장 [p.8~9]","difficulty":"표준"},
  {"id":"umxec6lnww2mw","category":"직류와 교류","question":"직류(DC)는 시간에 따라 극성(+, -)이 주기적으로 바뀌는 전류이다.","answer":false,"explanation":"극성이 주기적으로 바뀌는 것은 교류(AC)이고, 직류는 극성과 크기가 시간에 따라 변하지 않는다. [p.14]","source":"6장 [p.14]","difficulty":"표준"},
  {"id":"umxec6lnxgxpe","category":"디지털-디지털 인코딩 종류","question":"AMI와 MLT-3는 디지털-디지털 인코딩 방법에 속한다.","answer":true,"explanation":"디지털-디지털 인코딩 방법에는 RZ, NRZ, Manchester, Differential Manchester, AMI, 2B/1Q, 8B/6T, MLT-3이 있다. [p.18]","source":"6장 [p.18]","difficulty":"기초"},
  {"id":"umxec6lnya2hc","category":"디지털-디지털 인코딩 종류","question":"QAM은 RZ·NRZ와 같은 디지털-디지털 인코딩 방법에 속한다.","answer":false,"explanation":"QAM은 진폭과 위상을 함께 바꾸는 디지털-아날로그 변조 방식이며, 디지털-디지털 인코딩 목록(RZ, NRZ, Manchester 등)에 없다. [p.18, 34]","source":"6장 [p.18, 34]","difficulty":"표준"},
  {"id":"umxec6lnzp6eg","category":"맨체스터 인코딩","question":"맨체스터 인코딩은 DC Component 문제가 생기는 인코딩 방식이다.","answer":false,"explanation":"맨체스터 인코딩은 DC Component 문제가 없고 자기 동기화를 제공한다. [p.21]","source":"6장 [p.21]","difficulty":"표준"},
  {"id":"umxec6lo0pw2k","category":"맨체스터 인코딩","question":"맨체스터 인코딩은 IEEE 802.3(이더넷)에서 사용된다.","answer":true,"explanation":"맨체스터 인코딩은 매 비트 중앙의 전압 전이로 동기화가 쉬워 IEEE 802.3(이더넷)에서 사용한다. [p.21]","source":"6장 [p.21]","difficulty":"기초"},
  {"id":"umxec6lo17iog","category":"디지털-아날로그 변조","question":"디지털-아날로그 변조는 고주파 사인파의 진폭·주파수·위상 중 하나 이상을 변화시켜 연속 전압 파형을 만든다.","answer":true,"explanation":"디지털-아날로그 변조는 A·sin(2πft+θ)의 진폭(A), 주파수(f), 위상(θ) 중 하나 이상을 바꿔 연속 전압 파형으로 변환한다. [p.23~25]","source":"6장 [p.23~25]","difficulty":"기초"},
  {"id":"umxec6lo2dv8a","category":"PSK 성좌도","question":"PSK 성좌도에서 신호점들은 원점을 중심으로 균일한 각도(2π/n) 간격으로 놓인다.","answer":true,"explanation":"PSK 성좌도는 원점에서 같은 거리(동일 진폭)에 균일 각도(2π/n) 간격의 점으로 표현된다. [p.33]","source":"6장 [p.33]","difficulty":"표준"},
  {"id":"umxec6lo3kq7f","category":"QAM","question":"8-QAM은 4가지 진폭과 2가지 위상을 조합해 신호를 만든다.","answer":false,"explanation":"8-QAM은 2가지 진폭(ASK 2레벨)과 4가지 위상(PSK 4레벨)을 조합한다. [p.35]","source":"6장 [p.35]","difficulty":"표준"},
  {"id":"umxec6lo4hrho","category":"PCM 단계","question":"PCM의 표본화 단계는 연속적인 진폭 값을 진폭 축의 가장 가까운 이산 값으로 근사하는 과정이다.","answer":false,"explanation":"이산 값으로 근사하는 것은 2단계 양자화이고, 표본화는 일정한 시간 간격으로 진폭 값을 측정해 추출하는 1단계이다. [p.39~42]","source":"6장 [p.39~42]","difficulty":"표준"},
  {"id":"umxec6lo5352c","category":"양자화 레벨 수","question":"PCM에서 양자화 비트 수가 n이면 구분할 수 있는 양자화 레벨 수는 2n개이다.","answer":false,"explanation":"n비트로 구분할 수 있는 양자화 레벨 수는 L = 2^n개이다. [p.44]","source":"6장 [p.44]","difficulty":"표준"},
  {"id":"umxec6lo6yl44","category":"아날로그-아날로그 변조","question":"아날로그-아날로그 변조에서 FM은 진폭 변조(AM)와 같은 계열로 분류된다.","answer":false,"explanation":"아날로그-아날로그 변조는 진폭 변조(AM)와 각도 변조(FM, PM)로 나뉘며, FM은 각도 변조에 속한다. [p.56]","source":"6장 [p.56]","difficulty":"표준"},
  {"id":"umxec6lo7m6qi","category":"AM 대역폭","question":"원 신호의 대역폭이 B일 때, AM 변조 신호의 대역폭은 원 신호와 같은 B이다.","answer":false,"explanation":"원 신호 대역폭이 B이면 AM 변조 신호의 대역폭은 B_AM = 2B이다. [p.57]","source":"6장 [p.57]","difficulty":"표준"},
  {"id":"umxec6lo8m9fr","category":"FM·PM 파형","question":"각도 변조 파형에서 s_FM(t)는 원 신호 m(t)의 기울기(dm/dt)가 클 때 조밀해진다.","answer":false,"explanation":"s_FM(t)는 m(t)의 진폭 값이 클 때 조밀해지고, 기울기(dm/dt)가 클 때 조밀해지는 것은 s_PM(t)이다. [p.65]","source":"6장 [p.65]","difficulty":"심화"},
];
