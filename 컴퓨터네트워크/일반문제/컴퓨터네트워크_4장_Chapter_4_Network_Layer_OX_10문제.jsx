// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"4장","title":"4장 Chapter 4 Network Layer OX 10문제","topic":"Chapter 4 Network Layer","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec7921u4wc","category":"IP 단편화","question":"이론상 UDP 데이터그램에 담을 수 있는 최대 페이로드는 1472바이트이다.","answer":false,"explanation":"이론상 UDP 최대 페이로드는 65,527B이고, 1472B는 이더넷에서 IP 단편화를 피하기 위해 권장하는 상한이다. [Ch.4 p.4-7]","source":"4장 [Ch.4 p.4-7]","difficulty":"심화"},
  {"id":"umxec7922xyrl","category":"IP 단편화","question":"UDP 데이터그램을 단편화하면 재조합 비용이 늘어 성능이 떨어질 수 있다.","answer":true,"explanation":"재조합 비용 증가에 따른 성능 저하는 UDP 단편화를 권장하지 않는 이유 중 하나이다. [Ch.4 p.4-7]","source":"4장 [Ch.4 p.4-7]","difficulty":"기초"},
  {"id":"umxec7923sx22","category":"IPv4 헤더","question":"IPv4 헤더 Flags 필드의 X 비트는 예약 비트로 항상 0이다.","answer":true,"explanation":"Flags는 X(예약, 항상 0)·DF·MF 세 비트로 이루어진다. [Ch.4 p.4-9]","source":"4장 [Ch.4 p.4-9]","difficulty":"기초"},
  {"id":"umxec7924lvx0","category":"IPv6","question":"ICMPv6에는 멀티캐스트 그룹 관리 기능이 포함되어 있다.","answer":true,"explanation":"ICMPv6는 \"Packet Too Big\" 메시지를 추가하고 멀티캐스트 그룹 관리 기능을 포함한다. [Ch.4 p.4-16]","source":"4장 [Ch.4 p.4-16]","difficulty":"기초"},
  {"id":"umxec7925dyap","category":"IPv4 vs IPv6","question":"IPv4 헤더는 IPv6 헤더와 마찬가지로 길이가 고정되어 있다.","answer":false,"explanation":"IPv4 헤더는 20바이트부터 시작하는 가변 길이이고, IPv6 헤더가 40바이트 고정 길이이다. [Ch.4 p.4-4, 4-13~14]","source":"4장 [Ch.4 p.4-4, 4-13~14]","difficulty":"표준"},
  {"id":"umxec7926xpcm","category":"NAT 종류","question":"PAT(NAT 오버로딩)는 사설 IP 하나에 공인 IP 하나를 1:1로 대응시키는 방식이다.","answer":false,"explanation":"PAT는 IP 주소와 TCP/UDP 포트 번호로 여러 사설 IP를 공인 IP 1개로 변환하는 1:N 방식이다. [NAT p.12, 17]","source":"4장 [NAT p.12, 17]","difficulty":"표준"},
  {"id":"umxec7927f1vo","category":"DHCP Agent","question":"DHCP Proxy Agent는 실제 DHCP 서버에 대해서는 DHCP 클라이언트 역할을 한다.","answer":true,"explanation":"Proxy Agent는 할당·연장·반납 전 절차에서 단말에는 서버, 서버에는 클라이언트 역할을 수행한다. [NAT p.45]","source":"4장 [NAT p.45]","difficulty":"표준"},
  {"id":"umxec7928w3hl","category":"공인/사설 주소","question":"공인 IP 주소는 서로 다른 네트워크에서라면 같은 주소를 중복해서 사용할 수 있다.","answer":false,"explanation":"공인주소는 공중망에서 쓰는 중복 불가 주소이며, 다른 사설망끼리 중복이 가능한 것은 사설주소이다. [NAT p.6]","source":"4장 [NAT p.6]","difficulty":"표준"},
  {"id":"umxec7929skey","category":"IPv4 헤더","question":"IPv4 헤더의 TTL 필드는 패킷이 살아 있을 수 있는 남은 시간(초)을 나타낸다.","answer":false,"explanation":"TTL은 이름과 달리 남은 최대 홉 수를 나타내며 라우터를 통과할 때마다 1씩 감소한다. [Ch.4 p.4-4]","source":"4장 [Ch.4 p.4-4]","difficulty":"심화"},
  {"id":"umxec792a3tzd","category":"IPv4 주소 부족","question":"IPv4 주소 부족 대책 가운데 주소 부족 문제를 근본적으로 해결하는 것은 IPv6이다.","answer":true,"explanation":"NAT·DHCP·IPv6 중 IPv6는 128비트 주소 체계로 주소 부족 문제를 근본적으로 해결한다. [NAT p.4]","source":"4장 [NAT p.4]","difficulty":"기초"},
];
