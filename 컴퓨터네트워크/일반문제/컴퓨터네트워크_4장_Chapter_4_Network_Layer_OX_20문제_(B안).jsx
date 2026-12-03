// 교체 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"4장","title":"4장 Chapter 4 Network Layer OX 20문제 (B안)","topic":"Chapter 4 Network Layer","scopeRev":5,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umwux3xxmzpaq","category":"IP 단편화","question":"Fragment Offset 필드의 단위는 8바이트이다.","answer":true,"explanation":"Fragment Offset은 13비트이며 8바이트 단위로 재조립 위치를 나타낸다. [p.4-9]"},
  {"id":"umwux3xxn9vfu","category":"IP 데이터그램","question":"IPv4의 TTL 값은 라우터를 하나 지날 때마다 증가한다.","answer":false,"explanation":"TTL은 남은 최대 홉 수로, 라우터마다 감소한다. [p.4-4]"},
  {"id":"umwux3xxo5dsz","category":"NAT","question":"172.16.0.0/12 대역은 Class B 사설주소 대역에 해당한다.","answer":true,"explanation":"사설주소 대역은 Class A 10.0.0.0/8, Class B 172.16.0.0/12, Class C 192.168.0.0/16이다. [p.7]"},
  {"id":"umwux3xxpkyox","category":"IP 데이터그램","question":"MTU 값은 링크 계층 종류와 관계없이 모두 같다.","answer":false,"explanation":"링크 종류마다 MTU가 다르며 이더넷 MTU는 1500바이트이다. [p.4-8]"},
  {"id":"umwux3xxri6p5","category":"IPv6","question":"IPv6에서는 홉마다 처리 시간을 줄이기 위해 헤더 checksum을 없앴다.","answer":true,"explanation":"IPv6는 각 홉의 처리 시간을 줄이려고 checksum을 완전히 제거했다. [p.4-16]"},
  {"id":"umwux3xxuv7xi","category":"IPv6","question":"IPv6에서 options는 헤더 밖에 두고 Next Header 필드로 표시한다.","answer":true,"explanation":"options는 허용되지만 헤더 바깥에 있으며 Next Header 필드가 이를 가리킨다. [p.4-16]"},
  {"id":"umwux3xxyxtrd","category":"NAT","question":"NAT는 내부 IP 주소를 외부에 숨겨 보안성을 높이는 장점이 있다.","answer":true,"explanation":"NAT는 사설망 내부 IP를 외부로부터 숨겨 보안성을 높인다. [p.9]"},
  {"id":"umwux3xxzebok","category":"NAT","question":"Inside Global은 내부 컴퓨터가 실제로 쓰는 사설 IP 주소이다.","answer":false,"explanation":"Inside Global은 외부로 나갈 때 변환되는 공인 주소이고, 실제 사설 주소는 Inside Local이다. [p.10]"},
];
