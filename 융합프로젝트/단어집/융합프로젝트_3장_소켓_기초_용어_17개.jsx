// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"3장","title":"3장 소켓 기초 용어 17개","topic":"소켓 기초","uploader":"apsode"};

const TERMS = [
  {"terms":["소켓","Socket"],"group":"3장","desc":"응용 계층과 트랜스포트 계층(TCP, UDP) 간의 인터페이스이자, 네트워크 상에서 수행되는 두 프로그램 간 양방향 통신 링크의 한쪽 끝단"},
  {"terms":["Winsock","윈속"],"group":"3장","desc":"Windows 운영체제에서 제공하는 소켓 인터페이스"},
  {"terms":["IP 주소","IP주소","Internet Protocol Address"],"group":"3장","desc":"데이터그램을 목적지 호스트까지 전달하고 특정 호스트를 찾는 데 사용하는 숫자로 구성된 주소(IPv4 32비트, IPv6 128비트)"},
  {"terms":["포트 번호","포트번호","Port Number","포트","Port"],"group":"3장","desc":"데이터를 최종적으로 전달할 프로세스(호스트 내 소켓)를 구분하기 위해 사용하는 16비트 번호"},
  {"terms":["잘 알려진 포트","잘알려진포트","Well-Known Ports","Well-Known Port"],"group":"3장","desc":"0~1023 범위로, 국제기관(IANA)에서 주요 서비스(FTP 21·22, Mail 25, HTTP 80 등)에 할당하고 관리하는 포트 번호"},
  {"terms":["등록된 포트","등록된포트","Registered Ports","Registered Port"],"group":"3장","desc":"1024~49151 범위로, IANA가 할당·관리하지 않으나 중복 사용 방지를 위해 서비스 개발업체가 IANA에 등록해 사용하는 포트 번호"},
  {"terms":["동적 포트","동적포트","Dynamic Ports","Dynamic Port"],"group":"3장","desc":"49152~65535 범위로, 국제기관의 할당·관리·등록 없이 서비스 개발업체가 임의로 사용할 수 있는 포트 번호"},
  {"terms":["도메인 이름","도메인이름","Domain Name","도메인","Domain"],"group":"3장","desc":"사용자 편의를 위해 숫자 IP 주소 대신 사용하는 문자 중심의 주소(예: www.kumoh.ac.kr)로, IP 변환을 위해 DNS 동작이 필요함"},
  {"terms":["InetAddress"],"group":"3장","desc":"java.net 패키지에 속하며 호스트 이름을 DNS에서 검색해 IP 주소로 변환하고 IP 주소를 저장·관리하는 클래스(포트 번호는 관리하지 않음)"},
  {"terms":["SocketAddress"],"group":"3장","desc":"자바에서 포트 번호를 관리하는 클래스"},
  {"terms":["바이트 순서","바이트순서","Byte Order"],"group":"3장","desc":"컴퓨터에서 2바이트 이상의 데이터를 메모리에 저장할 때 바이트를 배치하는 순서(비트 순서가 아님)"},
  {"terms":["호스트 바이트 순서","호스트바이트순서","Host Byte Order"],"group":"3장","desc":"컴퓨터가 내부 메모리(RAM)에 숫자를 저장하는 순서로, CPU 종류에 따라 다름"},
  {"terms":["네트워크 바이트 순서","네트워크바이트순서","Network Byte Order"],"group":"3장","desc":"2바이트 이상으로 구성된 정보(포트 번호, IP 주소 등)를 바이트 단위로 전송하는 순서로, 빅 엔디안을 사용함"},
  {"terms":["빅 엔디안","빅엔디안","Big-endian","Big endian"],"group":"3장","desc":"2바이트 이상의 데이터를 최상위 바이트(MSB: Most Significant Byte)부터 차례대로 저장하는 방식"},
  {"terms":["리틀 엔디안","리틀엔디안","Little-endian","Little endian"],"group":"3장","desc":"2바이트 이상의 데이터를 최하위 바이트(LSB: Least Significant Byte)부터 차례대로 저장하는 방식"},
  {"terms":["직렬화","Serialization"],"group":"3장","desc":"바이트 형이 아닌 자바 객체를 스트림을 통해 파일·메모리·데이터베이스 저장 및 네트워크 전송이 가능하도록 바이트 배열로 변환하는 과정(병렬 → 직렬)"},
  {"terms":["역직렬화","Deserialization"],"group":"3장","desc":"직렬화된 바이트 배열을 다시 원래의 객체로 변환하는 과정(직렬 → 병렬)"},
];
