// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"7장","title":"7장 프로그램 구현 개선 계산·응용 모의고사","topic":"프로그램 구현 개선","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7p1vhcg845","category":"패킷 직렬화","question":"4비트 Type이 00000101(5)이고 Code가 00000010(2)일 때, (0x0F & Type) << 4 | (0x0F & Code) << 0 연산으로 1바이트로 결합한 8비트 이진수 결과는? (8비트 이진수만)","answers":["01010010","0101 0010"],"displayAnswer":"01010010","explanation":"(0x0F & Type) << 4는 01010000이고 (0x0F & Code) << 0은 00000010이므로 두 값을 OR(|) 연산하면 01010010이 된다 [p.76~77].","source":"7장 p.76~77","difficulty":"심화"},
];
