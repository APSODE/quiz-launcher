// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"0장","title":"0장 프로토콜 설계 계산·응용 모의고사","topic":"프로토콜 설계","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7p1se88ano","category":"TLV 포맷","question":"TLV 포맷에서 Type과 Length 필드를 각각 기본 길이로 사용할 때, 헤더 전체는 몇 바이트인가? (숫자만)","answers":["5","5바이트","5 바이트"],"displayAnswer":"5","explanation":"Type 기본 1바이트 + Length 기본 4바이트 = 5바이트가 고정 길이 헤더가 된다. [p.16~17]","difficulty":"표준","source":"0장 [p.16~17]"},
  {"id":"umx7p1se9twus","category":"그룹 채팅 예제","question":"그룹 채팅 프로그램 예제에서 USER ID가 \"KIM\"일 때, USER ID 필드에 0x00으로 채워지는(패딩) 바이트는 몇 개인가? (숫자만)","answers":["5","5개","5바이트","5 바이트"],"displayAnswer":"5","explanation":"USER ID 필드는 8바이트이고 \"KIM\"이 3바이트(4B 49 4D)를 차지하므로 나머지 5바이트가 00으로 채워진다. [p.33~34]","difficulty":"표준","source":"0장 [p.33~34]"},
  {"id":"umx7p1seac376","category":"그룹 채팅 예제","question":"그룹 채팅 프로그램 예제에서 Version = 1, CMD = MSG, USER ID = \"KIM\", DATA = \"Hello\"인 메시지의 직렬 전송 데이터는 전체 몇 바이트인가? (숫자만)","answers":["17","17바이트","17 바이트"],"displayAnswer":"17","explanation":"헤더 Version 1 + CMD 1 + LENGTH 2 + USER ID 8 = 12바이트에 DATA \"Hello\" 5바이트를 더해 17바이트이다(01 02 00 05 4B 49 4D 00 00 00 00 00 48 65 6C 6C 6F). [p.33, p.35]","difficulty":"심화","source":"0장 [p.33, p.35]"},
];
