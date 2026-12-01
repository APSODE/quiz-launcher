// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"6장","title":"6장 UDP 용어 8개","topic":"UDP","uploader":"apsode"};

const TERMS = [
  {"terms":["DatagramSocket","Datagram Socket","데이터그램 소켓","데이터그램소켓"],"group":"6장","desc":"UDP 클라이언트와 서버 소켓을 모두 구현하는 java.net 패키지 클래스"},
  {"terms":["DatagramPacket","Datagram Packet","데이터그램 패킷","데이터그램패킷"],"group":"6장","desc":"UDP에서 송·수신할 데이터 버퍼와 원격 IP 주소 및 포트 번호를 포함하는 패킷 클래스"},
  {"terms":["InetAddress","Inet Address"],"group":"6장","desc":"IP 주소를 저장·관리하고 DNS 관련 메소드(호스트 이름 → IP 주소 변환)를 제공하지만 포트 번호는 관리하지 않는 클래스"},
  {"terms":["SocketAddress","Socket Address","소켓 주소","소켓주소"],"group":"6장","desc":"IP 주소(호스트 이름)와 포트 번호(InetAddress + 포트 번호)를 함께 관리하는 클래스"},
  {"terms":["송신용 데이터그램","송신용데이터그램","송신용 DatagramPacket","송신용DatagramPacket"],"group":"6장","desc":"생성자에 목적지 주소(InetAddress/remotePort 또는 SocketAddress)가 지정되어 네트워크로 송신하는 데 사용하는 DatagramPacket 객체"},
  {"terms":["수신용 데이터그램","수신용데이터그램","수신용 DatagramPacket","수신용DatagramPacket"],"group":"6장","desc":"생성자에 목적지 주소가 지정되지 않아 네트워크로부터 수신한 바이트 데이터를 저장하는 데 사용하는 DatagramPacket 객체"},
  {"terms":["Unconnected UDP 소켓","Unconnected UDP소켓","UnconnectedUDP소켓","Unconnected UDP"],"group":"6장","desc":"DatagramSocket 생성자로 생성된 일반 UDP 소켓으로, 소켓 구조체에 원격 IP 주소와 포트 번호가 설정되지 않은 소켓"},
  {"terms":["Connected UDP 소켓","Connected UDP소켓","ConnectedUDP소켓","Connected UDP"],"group":"6장","desc":"일반 UDP 소켓에 connect() 메소드를 호출해 소켓 구조체에 원격 IP 주소와 포트 번호를 미리 설정한 소켓"},
];
