// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"8장","title":"8장 소켓 옵션 단답 3문제","topic":"소켓 옵션","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5jwfdyve","category":"ServerSocket 지원 옵션","question":"자바 ServerSocket 클래스가 지원하는 3가지 소켓 옵션 중 버퍼 크기와 관련된 옵션의 이름은?","answers":["SO_RCVBUF","SO RCVBUF","SO_RCVBUF 옵션","RCVBUF"],"displayAnswer":"SO_RCVBUF","hint":"송신버퍼와 수신버퍼 크기 옵션 중 한쪽만 ServerSocket에서 지원된다.","explanation":"ServerSocket은 SO_TIMEOUT, SO_REUSEADDR, SO_RCVBUF 3가지만 지원하며 송신버퍼 옵션(SO_SNDBUF)은 지원하지 않는다. [p.2]","difficulty":"표준","source":"8장 [p.2]"},
  {"id":"umxdb5jwg9fyc","category":"옵션 설정 시점","question":"서버에서 클라이언트와 실제로 데이터를 주고받는 서버 통신용 Socket의 옵션은 어떤 메소드 호출 직후 가능한 빨리 설정해야 하는가? (메소드 이름만)","answers":["accept","accept()","accept 메소드","accept()메소드","accept 메서드"],"displayAnswer":"accept","hint":"이미 연결된 Socket 객체를 반환하는 ServerSocket의 블로킹 메소드이다.","explanation":"서버 통신용 소켓은 accept()가 반환한 시점에 이미 연결되어 있으므로 accept() 직후 옵션을 설정해야 한다. [p.21, p.23~25]","difficulty":"표준","source":"8장 [p.21]"},
  {"id":"umxdb5jwh03kp","category":"SO_KEEPALIVE","question":"SO_KEEPALIVE의 연결 유지 확인 패킷(Keep Alive Probe)에 상대방이 RST로 응답했다면, 상대 호스트는 어떤 상태라고 판단하는가? (한 단어)","answers":["재부팅","재부팅된 상태","재부팅 상태","재부팅됨","재부팅된","리부팅","리부트","재시작","재시작됨","재가동","재기동","재시동","reboot","rebooted","rebooting"],"displayAnswer":"재부팅","hint":"이 응답을 받으면 TCP가 소켓을 종료한다는 점과 연결해 상대 호스트에 무슨 일이 있었는지 생각한다.","explanation":"RST 응답은 상대 호스트가 꺼진 후 재부팅된 상태임을 뜻하므로 TCP는 소켓을 종료한다. [p.12]","difficulty":"표준","source":"8장 [p.12]"},
];
