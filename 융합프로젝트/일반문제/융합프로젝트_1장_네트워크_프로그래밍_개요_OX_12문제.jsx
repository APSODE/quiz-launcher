// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"1장","title":"1장 네트워크 프로그래밍 개요 OX 12문제","topic":"네트워크 프로그래밍 개요","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb60nwfbgj","category":"프로그래밍 계층 분류","question":"HTTP를 이용해 데이터 송수신을 구체적으로 다루지 않고 구현하는 프로그래밍은 트랜스포트 계층 프로그래밍에 해당한다.","answer":false,"explanation":"HTTP·RPC·Java RMI·CORBA 같은 응용 프로토콜을 이용하는 것은 응용 계층 프로그래밍이다. [p.4, p.7]","difficulty":"표준","source":"1장 [p.4, p.7]"},
  {"id":"umxdb60nxseau","category":"프로그래밍 계층 분류","question":"CORBA를 이용하는 네트워크 프로그래밍은 응용 계층 프로그래밍에 속한다.","answer":true,"explanation":"응용 계층 프로그래밍은 RPC, HTTP, Java RMI, CORBA 등 응용 패키지·프로토콜을 이용한다. [p.4, p.7]","difficulty":"기초","source":"1장 [p.4, p.7]"},
  {"id":"umxdb60ny62ih","category":"프로그래밍 계층 분류","question":"패킷 캡쳐를 이용하는 네트워크 프로그래밍은 트랜스포트 계층 프로그래밍에 해당한다.","answer":false,"explanation":"NDIS API, Raw 소켓, 패킷 캡쳐는 OSI 2계층 이하를 다루는 디바이스 드라이버 계층 프로그래밍에서 쓴다. [p.6~7]","difficulty":"표준","source":"1장 [p.6~7]"},
  {"id":"umxdb60nz10fw","category":"응용 계층 프로그래밍","question":"응용 계층 프로그래밍은 프로그램의 작성·변경·운영이 용이하다.","answer":true,"explanation":"이미 작성된 네트워크 패키지를 활용하므로 복잡한 서비스도 편리하게 구현하고 작성·변경·운영이 쉽다. [p.4, p.7]","difficulty":"기초","source":"1장 [p.4, p.7]"},
  {"id":"umxdb60o02l38","category":"디바이스 드라이버 계층 프로그래밍","question":"디바이스 드라이버 계층 프로그래밍은 데이터그램 단위로 데이터를 송수신한다.","answer":false,"explanation":"데이터그램 단위 송수신은 트랜스포트 계층이고, 디바이스 드라이버 계층은 LAN에서 프레임 단위로 송수신한다. [p.6~7]","difficulty":"표준","source":"1장 [p.6~7]"},
  {"id":"umxdb60o1seu3","category":"서버 구현 방식","question":"서버의 구현 방식은 네트워크 서비스 성능에 중요한 영향을 준다.","answer":true,"explanation":"서버 구현 방식은 서비스 성능에 중요한 영향을 주며 연결형/비연결형, Stateless/Stateful, Iterative/Concurrent로 분류된다. [p.10]","difficulty":"기초","source":"1장 [p.10]"},
  {"id":"umxdb60o2qvz2","category":"연결형·비연결형 서버","question":"비연결형(UDP) 서버는 신뢰성 있는 데이터 전송을 제공한다.","answer":false,"explanation":"신뢰성이 있는 것은 연결형(TCP) 서버이고, 비연결형(UDP) 서버는 신뢰성이 없는 대신 전송이 빠르다. [p.11]","difficulty":"표준","source":"1장 [p.11]"},
  {"id":"umxdb60o3xkcv","category":"연결형·비연결형 서버","question":"비연결형(UDP) 서버는 1:n 통신뿐 아니라 1:1 통신에도 사용할 수 있다.","answer":true,"explanation":"비연결형 서버는 연결 없이 1:1 또는 1:n(방송, 멀티캐스트) 통신을 한다. [p.11]","difficulty":"심화","source":"1장 [p.11]"},
  {"id":"umxdb60o4dufe","category":"TCP·UDP 응용","question":"웹 서비스는 지연을 허용하지 않으므로 전송 계층으로 UDP를 사용한다.","answer":false,"explanation":"웹은 파일 전송·이메일처럼 데이터 손실을 허용하지 않고 지연을 허용하므로 TCP를 사용한다. [p.14]","difficulty":"표준","source":"1장 [p.14]"},
  {"id":"umxdb60o58j2e","category":"TCP·UDP 응용","question":"파일 전송 서비스는 지연을 허용하는 서비스이다.","answer":true,"explanation":"파일 전송은 데이터 손실은 허용하지 않지만 지연은 허용하므로 TCP를 사용한다. [p.14]","difficulty":"기초","source":"1장 [p.14]"},
  {"id":"umxdb60o6rwon","category":"이상적인 서버","question":"이상적인 서버는 시스템 자원을 아끼기 위해 접속하는 클라이언트 수를 가능한 적게 제한해야 한다.","answer":false,"explanation":"이상적인 서버는 가능한 많은 클라이언트 접속을 지원하면서 시스템 자원 사용량은 최소화해야 한다. [p.18]","difficulty":"심화","source":"1장 [p.18]"},
  {"id":"umxdb60o7hru0","category":"프로젝트 응용 서버","question":"프로젝트의 응용 서버는 여러 클라이언트의 요청을 동시에 처리하는 Concurrent 방식으로 구현한다.","answer":true,"explanation":"프로젝트의 응용 서버 구현 기술은 연결형(TCP), Stateless, Concurrent이다. [p.19]","difficulty":"기초","source":"1장 [p.19]"},
];
