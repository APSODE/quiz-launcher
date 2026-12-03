// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"6장","title":"6장 UDP 계산·응용 모의고사","topic":"UDP","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7p1upk3xtp","category":"UDP 데이터 크기","question":"UDP 길이 필드가 16비트(최대 65,535바이트)이고 UDP 헤더가 8바이트, 옵션을 제외한 IP 헤더가 20바이트일 때, 이론적으로 송수신할 수 있는 최대 데이터 크기는 몇 바이트인가? (숫자만)","answers":["65507","65,507","65507바이트","65,507바이트","65507 바이트","65,507 바이트","65507B","65,507B"],"displayAnswer":"65,507","hint":"65,535에서 두 헤더 크기의 합을 뺀 값","explanation":"65,535바이트에서 UDP 헤더(8바이트)와 IP 헤더(20바이트)를 빼면 이론적 최대 데이터 크기는 65,507바이트이다. [p.18]","source":"6장 p.18","difficulty":"심화"},
];
