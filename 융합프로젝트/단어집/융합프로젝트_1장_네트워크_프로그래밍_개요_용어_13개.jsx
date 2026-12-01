// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"1장","title":"1장 네트워크 프로그래밍 개요 용어 13개","topic":"네트워크 프로그래밍 개요","uploader":"apsode"};

const TERMS = [
  {"terms":["응용 계층 프로그래밍","응용계층 프로그래밍","응용계층프로그래밍"],"group":"1장","desc":"이미 작성된 네트워크 패키지나 RPC, HTTP, Java RMI, CORBA 등의 프로토콜을 이용해 데이터 송수신을 구체적으로 다루지 않고 구현하는 방식"},
  {"terms":["트랜스포트 계층 프로그래밍","트랜스포트계층 프로그래밍","트랜스포트계층프로그래밍"],"group":"1장","desc":"Socket·Winsock 등을 이용해 TCP나 UDP의 기능을 직접 다루는 네트워크 구현 방식"},
  {"terms":["디바이스 드라이버 계층 프로그래밍","디바이스드라이버 계층 프로그래밍","디바이스드라이버계층프로그래밍","디바이스 드라이버 계층프로그래밍"],"group":"1장","desc":"NDIS API, Raw 소켓, 패킷 캡쳐 등을 이용해 OSI 계층 2 이하의 인터페이스를 직접 다루어 프레임 단위로 송수신하는 네트워크 구현 방식"},
  {"terms":["클라이언트-서버 모델","클라이언트-서버모델","클라이언트 서버 모델","클라이언트서버모델","Client-Server 모델","Client-Server model"],"group":"1장","desc":"서비스를 제공하는 장비와 서비스를 이용하는 장비로 구성되는 대부분의 네트워크 프로그램 구현 방식"},
  {"terms":["서버","Server","서버(Server)"],"group":"1장","desc":"네트워크에서 클라이언트에게 서비스를 제공하는 장비"},
  {"terms":["클라이언트","Client","클라이언트(Client)"],"group":"1장","desc":"네트워크에서 서버가 제공하는 서비스를 이용하는 장비"},
  {"terms":["연결형 서버","연결형서버","연결형 서버(TCP)","연결형(TCP) 서버","TCP 서버","TCP서버"],"group":"1장","desc":"Connection-Oriented 기반으로 각 클라이언트와 1:1 통신하며, 데이터 경계를 구분하지 않는 Byte Stream 방식으로 신뢰성과 전송 순서를 보장하는 서버"},
  {"terms":["비연결형 서버","비연결형서버","비연결형 서버(UDP)","비연결형(UDP) 서버","UDP 서버","UDP서버"],"group":"1장","desc":"Connectionless-Oriented 기반으로 사전 연결 없이 1:1 또는 1:n 통신하며, 데이터 경계를 구분하는 Datagram 방식으로 빠르게 전송하는 서버"},
  {"terms":["Stateful 서버","Stateful서버","Stateful"],"group":"1장","desc":"클라이언트의 과거 동작 결과(연결설정, 데이터 송수신 기록, 에러 등)인 상태 정보를 유지·추적하여 서비스를 제공하는 서버"},
  {"terms":["Stateless 서버","Stateless서버","Stateless"],"group":"1장","desc":"클라이언트의 상태 정보를 유지하지 않고, 처리에 필요한 모든 정보가 담긴 독립적인 요청 정보만으로 서비스를 제공하는 서버"},
  {"terms":["Iterative 서버","Iterative서버","Iterative"],"group":"1장","desc":"여러 클라이언트의 요청을 순서대로(순차적으로) 처리하며 각 서비스의 처리 시간이 짧을 때 적합한 서버"},
  {"terms":["Concurrent 서버","Concurrent서버","Concurrent"],"group":"1장","desc":"멀티프로세스·다중화 등 다중처리 기능을 이용해 여러 클라이언트의 요청을 동시에(병렬적으로) 처리하는 서버"},
  {"terms":["3 Tiered 구조","3 Tiered구조","3Tiered 구조","3Tiered구조","3-Tiered 구조","3 Tiered","3계층 구조","3계층구조"],"group":"1장","desc":"클라이언트(Presentation), 응용 서버(Processing), DB 서버(Data)의 세 계층으로 구성된 프로젝트 시스템 구조"},
];
