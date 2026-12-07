// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"5장","title":"5장 TCP 서버 단답 2문제","topic":"TCP 서버","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5an3wrii","category":"통신 소켓 지역 포트","question":"서버에서 accept()로 생성된 통신 소켓의 지역 포트 번호는 어떤 소켓의 포트 번호와 동일한가? (소켓 종류 이름)","answers":["대기 소켓","대기소켓","ServerSocket","서버 소켓","서버소켓","listenSocket"],"displayAnswer":"대기 소켓","hint":"서버에 있는 두 종류의 소켓 중 접속 요청을 받아들이는 역할을 하는 쪽을 떠올려 보세요.","explanation":"accept()로 생성된 통신 소켓의 지역 포트 번호는 대기 소켓(ServerSocket)의 포트 번호와 같다. [p.25~26]","source":"5장 [p.25~26]","difficulty":"표준"},
  {"id":"umxdb5an4kxt4","category":"통신 소켓 원격 정보","question":"서버 측 통신 소켓 구조체에서 '원격 포트 번호'는 서버와 클라이언트 중 어느 쪽의 포트 번호인가? (서버 또는 클라이언트)","answers":["클라이언트","Client","client","클라이언트 쪽"],"displayAnswer":"클라이언트","hint":"서버가 통신 소켓을 구분하는 4가지 정보(IP 주소·포트 번호를 각각 지역과 원격으로 나눔)를 떠올려 보세요.","explanation":"서버 통신 소켓의 원격 IP 주소·원격 포트 번호는 클라이언트의 정보이며, 클라이언트가 보낸 접속 요청 패킷을 기반으로 채워진다. [p.25~27]","source":"5장 [p.25~27]","difficulty":"기초"},
];
