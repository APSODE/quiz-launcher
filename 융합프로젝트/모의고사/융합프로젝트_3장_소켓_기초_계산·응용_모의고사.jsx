// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"3장","title":"3장 소켓 기초 계산·응용 모의고사","topic":"소켓 기초","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7p1txs0ylu","category":"바이트 순서","question":"Intel CPU 컴퓨터가 32비트 정수 `0x12345678`을 메모리에 저장할 때 첫 번째로 저장되는 바이트는? (0x로 시작하는 16진수)","answers":["0x78","78"],"displayAnswer":"0x78","explanation":"Intel은 리틀 엔디안을 사용하므로 최하위 바이트부터 `0x78 0x56 0x34 0x12` 순으로 저장된다. [p.20, p.22]","difficulty":"심화","source":"3장 [p.20, p.22]"},
  {"id":"umx7p1txtfs5v","category":"자료형 길이","question":"자바 프로그램이 `short` 1개, `int` 1개, `long` 1개를 기본 유형 그대로 C 프로그램에 보낼 때 전송되는 총 바이트 수는? (숫자만)","answers":["14","14B","14바이트","14 바이트"],"displayAnswer":"14","explanation":"자바 `short`는 2B, `int`는 4B, `long`은 8B이므로 2 + 4 + 8 = 14바이트이다. [p.29]","difficulty":"심화","source":"3장 [p.29]"},
  {"id":"umx7p1txu2x3i","category":"네트워크 바이트 순서","question":"32비트 정수 `0x12345678`을 네트워크 바이트 순서로 전송할 때 두 번째로 전송되는 바이트는? (0x로 시작하는 16진수)","answers":["0x34","34"],"displayAnswer":"0x34","explanation":"네트워크 바이트 순서는 빅 엔디안이므로 최상위 바이트부터 `0x12 0x34 0x56 0x78` 순으로 보낸다. [p.20, p.22]","difficulty":"심화","source":"3장 [p.20, p.22]"},
];
