// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"7장","title":"7장 프로그램 구현 개선 용어 14개","topic":"프로그램 구현 개선","uploader":"apsode"};

const TERMS = [
  {"terms":["데이터 경계","데이터경계"],"group":"7장","desc":"연속으로 저장·전송된 여러 데이터를 원래의 개별 단위로 분리할 수 있는 구분"},
  {"terms":["바이트 스트림","바이트스트림","Byte Stream","ByteStream"],"group":"7장","desc":"데이터 경계를 구분하지 않고 연속적인 바이트들을 전송하는 TCP의 데이터 전송 방식"},
  {"terms":["TLV 포맷","TLV포맷","TLV","Type, Length, Value","Type Length Value","TLV Format"],"group":"7장","desc":"고정 길이 헤더(자료형·길이)와 가변 길이 바디(값)로 구성하여 데이터 경계를 구분하는 프로토콜 형식"},
  {"terms":["데이터그램","Datagram"],"group":"7장","desc":"송·수신 응용프로그램 간 데이터 단위가 일치하여 데이터 경계를 구분하는 UDP의 데이터 전송 방식"},
  {"terms":["소켓 종료","소켓종료"],"group":"7장","desc":"소켓과 관련된 모든 자원을 운영체제에 반환하는 것"},
  {"terms":["강제적인 종료","강제적인종료","강제 종료","강제종료","Abortive","Ungraceful","Abortive Close","Ungraceful Close"],"group":"7장","desc":"close() 메소드를 호출하여 입·출력 스트림을 모두 닫고 TCP 연결을 끝내며 자원을 즉시 반환하는 방식"},
  {"terms":["일반적인 종료","일반적인종료","일반 종료","일반종료","Half-Close","Half Close","Normal","Orderly","Graceful","Graceful Close"],"group":"7장","desc":"shutdownInput()과 shutdownOutput() 메소드를 이용해 입·출력 스트림을 선택적으로 닫는 방식"},
  {"terms":["직렬화","Serialization"],"group":"7장","desc":"응용프로그램의 병렬 구조 데이터(객체 등)를 파일 저장·네트워크 전송이 가능한 직렬 구조(바이트) 데이터로 변환하는 것"},
  {"terms":["역직렬화","Deserialization"],"group":"7장","desc":"직렬 구조(바이트) 데이터를 원래의 병렬 구조 데이터(객체 등)로 복원하는 것"},
  {"terms":["Serializable","java.io.Serializable"],"group":"7장","desc":"자바 java.io 패키지에서 객체 직렬화가 가능한 클래스를 정의할 때 구현하는 인터페이스"},
  {"terms":["serialVersionUID"],"group":"7장","desc":"직렬화·역직렬화 시 송·수신 양쪽 객체의 클래스 버전이 동일한지 명시·확인하기 위한 식별자"},
  {"terms":["transient"],"group":"7장","desc":"자바 직렬화 대상에서 특정 멤버 변수를 제외하기 위해 선언하는 키워드"},
  {"terms":["패킷","Packet"],"group":"7장","desc":"클라이언트와 서버 간에 교환되는 직렬화 구조의 데이터 단위로, 순수 데이터 값만 포함하는 것"},
  {"terms":["패킷 직렬화","패킷직렬화"],"group":"7장","desc":"응용프로그램에서 사용하는 객체의 멤버 변수 값을 정의된 통신 포맷에 맞게 바이트 배열로 저장하는 것"},
];
