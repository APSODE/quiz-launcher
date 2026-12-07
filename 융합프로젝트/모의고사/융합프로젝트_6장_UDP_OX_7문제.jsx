// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"6장","title":"6장 UDP OX 7문제","topic":"UDP","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5ehzspfm","category":"UDP 데이터 크기","question":"데이터 부분이 540바이트인 UDP 데이터그램은 안정적인 송수신을 위한 데이터 부분 크기 기준을 충족한다.","answer":false,"explanation":"안정적인 송수신을 위해 데이터 부분은 512바이트 이하로 유지해야 하므로 540바이트는 기준을 넘는다. [p.18]","source":"6장 [p.18]","difficulty":"표준"},
  {"id":"umxdb5ei08hxr","category":"UDP 데이터 크기","question":"20,000바이트 데이터는 UDP 이론적 최대 데이터 크기(65,507바이트)보다 작으므로 많은 플랫폼에서 잘리지 않고 그대로 전송된다.","answer":false,"explanation":"이론적 최대 크기와 별개로 많은 플랫폼은 데이터그램 크기를 8,192(8K)바이트로 제한하고 이를 초과하는 데이터는 잘라서 전송한다. [p.18]","source":"6장 [p.18]","difficulty":"심화"},
  {"id":"umxdb5ei1nj4k","category":"TCP와 UDP 비교","question":"TCP는 연결 후 통신 소켓의 소켓 구조체에 지역·원격 IP 주소와 포트 번호를 저장한다.","answer":true,"explanation":"TCP는 연결 후 통신 소켓에 지역·원격 정보를 저장하지만, UDP는 원격 IP·포트를 저장하지 않고 전송 시마다 임시 저장 후 삭제한다. [p.6]","source":"6장 [p.6]","difficulty":"표준"},
  {"id":"umxdb5ei2iri7","category":"Connected UDP","question":"Connected UDP 소켓은 `DatagramSocket`이 아닌 별도의 소켓 클래스로 생성한다.","answer":false,"explanation":"Connected UDP 소켓은 `DatagramSocket` 생성자로 만든 Unconnected 소켓에 `connect()`를 호출해 전환한 것이다. [p.41]","source":"6장 [p.41]","difficulty":"표준"},
  {"id":"umxdb5ei3oliu","category":"DatagramPacket 생성자","question":"`byte[] buf = new byte[64];`일 때 `new DatagramPacket(buf, 16, 50)`을 호출하면 `IllegalArgumentException`이 발생한다.","answer":true,"explanation":"`length`는 `buffer.length - offset` = 64 − 16 = 48 이하여야 하는데 50은 이를 초과하므로 예외가 발생한다. [p.15]","source":"6장 [p.15]","difficulty":"표준"},
  {"id":"umxdb5ei4zry9","category":"자바 UDP 절차","question":"일반(Unconnected) 자바 UDP 클라이언트 절차에서는 `send()`를 호출하기 전에 서버와 연결을 맺는 단계를 거친다.","answer":false,"explanation":"일반 자바 UDP 클라이언트는 `DatagramSocket()` → `DatagramPacket()` → `send()`/`receive()` 반복 → `close()` 순서로, 연결 단계가 없다. [p.7, p.13]","source":"6장 [p.7, p.13]","difficulty":"표준"},
  {"id":"umxdb5ei51hrs","category":"DatagramPacket 메소드","question":"UDP 서버가 수신한 패킷의 `getSocketAddress()` 반환값을 응답용 송신 패킷의 `setSocketAddress()`에 넣으면, 요청을 보낸 클라이언트를 목적지로 지정할 수 있다.","answer":true,"explanation":"수신용 데이터그램의 `getSocketAddress()`는 송신자의 IP 주소·포트 번호를 반환하고, 송신용 데이터그램의 `setSocketAddress()`는 목적지를 설정한다. [p.19]","source":"6장 [p.19]","difficulty":"심화"},
];
