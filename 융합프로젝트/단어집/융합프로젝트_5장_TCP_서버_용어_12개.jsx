// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"5장","title":"5장 TCP 서버 용어 12개","topic":"TCP 서버","uploader":"apsode"};

const TERMS = [
  {"terms":["ServerSocket","대기 소켓","대기소켓"],"group":"5장","desc":"TCP 서버에서 클라이언트 접속 요청 대기 및 수락 기능만 수행하며 입·출력 스트림 메소드가 없는 서버용 소켓 클래스 객체"},
  {"terms":["Socket","통신 소켓","통신소켓"],"group":"5장","desc":"서버와 클라이언트 사이에서 실제 데이터 송·수신을 담당하며, 서버에서는 accept()가 반환하는 클래스 객체"},
  {"terms":["InetAddress"],"group":"5장","desc":"IP 주소를 저장·관리하고 DNS 변환 메소드를 제공하며 포트 번호는 관리하지 않는 java.net 클래스"},
  {"terms":["SocketAddress"],"group":"5장","desc":"IP 주소(호스트 이름)와 포트 번호를 함께 관리하는(InetAddress + 포트 번호) java.net 클래스"},
  {"terms":["Multihomed Host","MultihomedHost","멀티홈드 호스트","멀티홈드호스트"],"group":"5장","desc":"여러 개의 네트워크 인터페이스(NIC)를 갖는 호스트"},
  {"terms":["listen()","listen"],"group":"5장","desc":"C/C++에서 소켓을 수동 연결 대기 상태로 전환하는 시스템 호출 (자바에는 없으며 bind()가 내부 수행)"},
  {"terms":["accept()","accept"],"group":"5장","desc":"클라이언트 접속 요청을 대기하다가 연결 요청이 들어오면 수락하고 통신을 담당할 새로운 Socket 객체를 반환하는 메소드"},
  {"terms":["SYN Queue","SYNQueue","SYN 큐","SYN큐"],"group":"5장","desc":"TCP 연결 요청을 받았지만 아직 3-way handshake가 완료되지 않은 요청이 대기하는 운영체제 관리 큐"},
  {"terms":["Accept Queue","AcceptQueue","Accept 큐","Accept큐"],"group":"5장","desc":"TCP 연결(3-way handshake)은 완료되었지만 아직 서버가 수락하지 않은 연결이 대기하는 운영체제 관리 큐"},
  {"terms":["queueLimit","queue limit"],"group":"5장","desc":"ServerSocket 생성자 또는 bind()에서 Accept Queue의 대기 규모(최대 클라이언트 수)를 지정하는 파라미터"},
  {"terms":["반복 서버","반복서버","Iterative 서버","Iterative서버","반복(Iterative) 서버","Iterative Server"],"group":"5장","desc":"클라이언트 요청을 순서대로 한 번에 하나씩 서비스하는 서버 구현 방식"},
  {"terms":["동시 서버","동시서버","Concurrent 서버","Concurrent서버","동시(Concurrent) 서버","Concurrent Server"],"group":"5장","desc":"다중처리 기술을 이용해 여러 클라이언트의 요청을 함께 서비스하는 서버 구현 방식"},
];
