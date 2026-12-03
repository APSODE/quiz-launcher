// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"8장","title":"8장 소켓 옵션 계산·응용 모의고사","topic":"소켓 옵션","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7p1w941ryf","category":"옵션 설정 시점","question":"new Socket(\"example.com\", 8080)으로 소켓을 생성한 직후 setReuseAddress(true)를 호출하면 주소 재사용 옵션이 정상적으로 적용된다.","answer":false,"explanation":"해당 생성자는 생성과 동시에 이미 connect()를 수행하므로, 그 이후에 setReuseAddress(true)를 호출해도 의미가 없다. [p.19]","source":"8장 p.19","difficulty":"심화"},
];
