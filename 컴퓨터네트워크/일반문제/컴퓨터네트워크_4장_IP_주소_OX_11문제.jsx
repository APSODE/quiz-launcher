// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"4장","title":"4장 IP 주소 OX 11문제","topic":"IP 주소","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec7c55o00q","category":"서브넷","question":"서로 다른 서브넷에 속한 인터페이스끼리는 라우터 같은 3계층 장치를 거치지 않고 직접 통신할 수 있다.","answer":false,"explanation":"하나의 서브넷 내부는 3계층 장치 없이 통신하지만, 다른 서브넷과는 3계층 장치(라우터)를 통해 통신한다. [p.8]","source":"4장 [p.8]","difficulty":"표준"},
  {"id":"umxec7c56071h","category":"루프백 주소","question":"루프백 주소로 쓰이는 주소는 127.0.0.1 하나뿐이다.","answer":false,"explanation":"루프백 주소의 범위는 127.0.0.0~127.255.255.255이며, 그중 주로 127.0.0.1을 사용할 뿐이다. [p.17]","source":"4장 [p.17]","difficulty":"표준"},
  {"id":"umxec7c57o0nx","category":"클래스","question":"클래스 E가 전체 IPv4 주소 공간에서 차지하는 비율은 클래스 D가 차지하는 비율과 같다.","answer":true,"explanation":"클래스 D(첫 바이트 1110 xxxx)와 클래스 E(1111 xxxx)는 각각 전체 주소 공간의 1/16을 차지한다. [p.15]","source":"4장 [p.15]","difficulty":"표준"},
  {"id":"umxec7c587o37","category":"클래스","question":"첫 바이트의 상위 4비트가 모두 1인 IPv4 주소는 클래스 E에 속한다.","answer":true,"explanation":"클래스 E는 첫 바이트의 2진수 형태가 1111 xxxx(10진수 240~255)이므로 상위 4비트가 모두 1이다. [p.15]","source":"4장 [p.15]","difficulty":"표준"},
  {"id":"umxec7c59d53y","category":"기본 서브넷 마스크","question":"클래스 A의 기본 서브넷 마스크 255.0.0.0을 적용하면 Host ID는 24비트이다.","answer":true,"explanation":"클래스 A는 기본 마스크 255.0.0.0(/8)으로 Network ID 8비트, Host ID 24비트로 나뉜다. [p.12~13, 16]","source":"4장 [p.12~13, 16]","difficulty":"기초"},
  {"id":"umxec7c5ara9h","category":"사설 주소","question":"192.169.1.1은 사설 IP 주소 범위에 속한다.","answer":false,"explanation":"클래스 C 사설 주소 범위는 192.168.0.0~192.168.255.255이므로 192.169.1.1은 이 범위 밖이다. [p.19]","source":"4장 [p.19]","difficulty":"심화"},
  {"id":"umxec7c5bzhpy","category":"IP 주소 할당 기관","question":"APNIC은 국가별 인터넷 번호 관리 기관인 Local IRs에 속한다.","answer":false,"explanation":"APNIC은 AfriNIC·ARIN·RIPE NCC·LACNIC과 함께 대륙별 관리 기관인 Regional IRs에 속하며, Local IRs의 예는 KRNIC·JPNIC이다. [p.23~24]","source":"4장 [p.23~24]","difficulty":"표준"},
  {"id":"umxec7c5cl8bh","category":"주소 할당 방식","question":"클래스(A~C) 단위로 주소를 고정 할당하는 방식은 서브넷팅처럼 비트 단위로 할당하는 방식보다 주소 낭비가 적다.","answer":false,"explanation":"클래스 단위 고정 할당은 주소 낭비가 생기므로, 클래스 구분 없이 비트 단위로 할당하는 서브넷팅을 쓴다. [p.26]","source":"4장 [p.26]","difficulty":"표준"},
  {"id":"umxec7c5djf30","category":"Subnet ID 비트 수 결정","question":"지원할 호스트 개수를 기준으로 Host ID 비트 수 m을 정할 때는 2^m ≥ 지원할 호스트 개수를 만족하는 최소 정수 m을 고른다.","answer":false,"explanation":"호스트 개수 기준은 Network ID와 Broadcast 주소 2개를 뺀 2^m − 2 ≥ 지원할 호스트 개수를 만족하는 최소 정수 m이다. [p.36]","source":"4장 [p.36]","difficulty":"심화"},
  {"id":"umxec7c5e04qt","category":"클래스","question":"IPv4 클래스 B 주소는 첫 바이트를 2진수로 나타냈을 때 10으로 시작한다.","answer":true,"explanation":"클래스 B는 첫 바이트의 2진수 표현이 10xx xxxx(10진수 128~191)로 시작한다. [p.15]","source":"4장 [p.15]","difficulty":"기초"},
  {"id":"umxec7c5f9xsz","category":"클래스","question":"클래스 A에서 첫 바이트가 0인 주소는 일반 IP 주소로 사용하지 않는다.","answer":true,"explanation":"클래스 A는 첫 바이트 0과 127을 일반 IP 주소로 쓰지 않아 사용 가능한 Network ID가 2^7 − 2 = 126개이다. [p.16]","source":"4장 [p.16]","difficulty":"표준"},
];
