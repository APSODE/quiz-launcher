// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"6장","title":"6장 UDP 단답 2문제","topic":"UDP","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5dq7in7t","category":"UDP 수신 동작","question":"UDP가 인터넷에서 받은 데이터를, 응용프로그램이 `receive()`로 가져가기 전에 저장해 두는 소켓의 저장 공간은?","answers":["수신 버퍼","수신버퍼","소켓 수신 버퍼","소켓수신버퍼","receive buffer","리시브 버퍼"],"displayAnswer":"수신 버퍼","hint":"운영체제의 UDP 소켓 구조체가 지역 IP 주소·포트 번호와 함께 관리하는 공간 중 하나다","explanation":"UDP는 인터넷에서 받은 데이터를 소켓 수신 버퍼에 저장하고, 응용프로그램은 `receive()`로 이를 `rxPacket`에 복사한다. [p.24, p.26]","source":"6장 [p.24, p.26]","difficulty":"기초"},
  {"id":"umxdb5dq88nty","category":"Connected UDP","question":"일반(Unconnected) UDP의 `send()` 3단계 가운데, Connected UDP 소켓에서도 생략되지 않고 남는 단계는? (단계 이름)","answers":["데이터 전송","데이터전송","전송","②","②데이터 전송","② 데이터 전송"],"displayAnswer":"데이터 전송","hint":"Connected UDP가 생략하는 두 단계는 모두 소켓 구조체의 원격 정보를 다루는 단계다","explanation":"일반 UDP는 ① 원격 정보 설정 → ② 데이터 전송 → ③ 원격 정보 삭제를 반복하며, Connected UDP는 ①과 ③만 생략한다. [p.40, p.42~43]","source":"6장 [p.40, p.42~43]","difficulty":"표준"},
];
