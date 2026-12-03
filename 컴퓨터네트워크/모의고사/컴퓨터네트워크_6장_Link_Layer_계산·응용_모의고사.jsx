// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 Link Layer 계산·응용 모의고사","topic":"Chapter 6 Link Layer and LANs","scopeRev":5,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx768yr3kt7e","category":"CRC 계산","question":"데이터 D = 101110, 생성자 G = 1001일 때 송신자가 계산하는 CRC 나머지 R은? (3비트 이진수로)","answers":["011"],"displayAnswer":"011","hint":"D 뒤에 (G 길이 − 1)개의 0을 붙인 뒤 XOR 나눗셈을 한다.","explanation":"101110000을 1001로 모듈로-2 나눗셈하면 몫 101011, 나머지 011이다 [p.15]","source":"6장 [p.15]","difficulty":"심화"},
  {"id":"umx768yr465ld","category":"CRC 검증","question":"수신자가 받은 <D, R> = 100100001을 생성자 G = 1101로 모듈로-2 나눗셈했을 때의 나머지는? (3비트 이진수로)","answers":["000"],"displayAnswer":"000","explanation":"100100001 ÷ 1101(XOR)의 몫은 111101, 나머지는 000이므로 오류 없음으로 수락한다 [p.14]","source":"6장 [p.14]","difficulty":"심화"},
  {"id":"umx768yr55mrb","category":"CSMA/CD 효율","question":"최대 전파 지연 t_prop과 최대 프레임 전송 시간 t_trans의 비(t_prop/t_trans)가 0.2일 때 CSMA/CD의 효율은? (소수로)","answers":["0.5",".5","1/2","50%","50 %","0.50"],"displayAnswer":"0.5","explanation":"효율 = 1/(1 + 5×0.2) = 1/2 = 0.5다 [p.43]","source":"6장 [p.43]","difficulty":"표준"},
  {"id":"umx768yr6kwpd","category":"이진 지수 백오프","question":"이더넷 CSMA/CD에서 2번째 충돌 후 고를 수 있는 K 값 중 가장 큰 값이 선택되었다면 대기 시간은 몇 비트 시간인가? (숫자만)","answers":["1536","1536비트","1536 비트","1536비트시간","1536 비트 시간","1536 비트시간"],"displayAnswer":"1536","explanation":"m=2이면 K ∈ {0, 1, 2, 3}이므로 최대 K=3, 대기 시간은 3 × 512 = 1536 비트 시간이다 [p.42]","source":"6장 [p.42]","difficulty":"표준"},
];
