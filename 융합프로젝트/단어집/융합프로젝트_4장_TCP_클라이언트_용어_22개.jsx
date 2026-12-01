// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"4장","title":"4장 TCP 클라이언트 용어 22개","topic":"TCP 클라이언트","uploader":"apsode"};

const TERMS = [
  {"terms":["java.io"],"group":"4장","desc":"데이터 입·출력 관련 클래스 모음 패키지"},
  {"terms":["java.net"],"group":"4장","desc":"전송 계층의 네트워크 프로그래밍 관련 클래스 모음 패키지"},
  {"terms":["java.rmi","RMI","Remote Method Invocation"],"group":"4장","desc":"응용 계층의 네트워크 프로그래밍 관련 클래스 모음 패키지"},
  {"terms":["InetAddress"],"group":"4장","desc":"IP 주소를 저장·관리하며 DNS 관련 메소드(호스트 이름 → IP 주소 변환)를 제공하는 클래스(포트 번호는 관리하지 않음)"},
  {"terms":["SocketAddress"],"group":"4장","desc":"IP 주소(호스트 이름)와 포트 번호를 함께 관리하는 추상 클래스(InetAddress + 포트 번호)"},
  {"terms":["InetSocketAddress"],"group":"4장","desc":"추상 클래스인 SocketAddress의 서브 클래스로, 주소 객체를 생성하기 위해 사용하는 클래스"},
  {"terms":["Socket"],"group":"4장","desc":"TCP 클라이언트 소켓을 구현하는 클래스"},
  {"terms":["ServerSocket"],"group":"4장","desc":"TCP 서버 소켓을 구현하는 클래스"},
  {"terms":["DatagramPacket"],"group":"4장","desc":"UDP 송·수신 데이터 패킷을 생성 및 보관하는 클래스"},
  {"terms":["DatagramSocket"],"group":"4장","desc":"UDP 클라이언트 및 서버 소켓을 구현하는 클래스"},
  {"terms":["URL"],"group":"4장","desc":"웹 자원의 주소를 표현하기 위해 사용되는 java.net 클래스"},
  {"terms":["URLConnection"],"group":"4장","desc":"URL 객체와 응용프로그램 간의 통신을 담당하는 클래스"},
  {"terms":["URLEncoder"],"group":"4장","desc":"URL 포맷으로 인코딩을 담당하는 클래스"},
  {"terms":["URLDecoder"],"group":"4장","desc":"URL 포맷으로 디코딩을 담당하는 클래스"},
  {"terms":["지역 IP 주소","지역IP주소","Local IP 주소","Local IP Address","지역 IP"],"group":"4장","desc":"서버와 클라이언트를 구분하지 않고 통신 당사자(자신, 현재 컴퓨터)의 IP 주소"},
  {"terms":["지역 포트 번호","지역포트번호","Local 포트 번호","Local Port","지역 포트"],"group":"4장","desc":"서버와 클라이언트를 구분하지 않고 통신 당사자(자신, 현재 컴퓨터)의 포트 번호"},
  {"terms":["원격 IP 주소","원격IP주소","Remote IP 주소","Remote IP Address","원격 IP"],"group":"4장","desc":"통신 상대방의 IP 주소"},
  {"terms":["원격 포트 번호","원격포트번호","Remote 포트 번호","Remote Port","원격 포트"],"group":"4장","desc":"통신 상대방의 포트 번호"},
  {"terms":["송신 버퍼","송신버퍼"],"group":"4장","desc":"운영체제 소켓 구조체 내부에서 원격으로 보낼 데이터를 임시 저장하는 공간"},
  {"terms":["수신 버퍼","수신버퍼"],"group":"4장","desc":"운영체제 소켓 구조체 내부에서 원격으로부터 받은 데이터를 임시 저장하는 공간"},
  {"terms":["와일드카드 IP 주소","와일드카드IP주소","Wildcard IP 주소","Wildcard IP Address","와일드카드 IP"],"group":"4장","desc":"컴퓨터에 있는 여러 IP 주소 중 하나를 임의로 선택하여 사용하는 주소(루프백 IP 주소 127.0.0.1 포함 가능)"},
  {"terms":["에코 클라이언트","에코클라이언트","Echo Client","EchoClient"],"group":"4장","desc":"키보드로 입력한 데이터를 서버에 전송하고 서버가 그대로 반환한 데이터를 수신하는 과정을 반복하는 프로그램"},
];
