// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"4장","title":"4장 라우팅 프로토콜 기본 개념 OX 19문제 (세트 2)","topic":"라우팅 프로토콜 기본 개념","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42swwas9xn","category":"자율시스템","question":"자율시스템(AS)에는 전 세계에서 유일한 번호(ASN)가 부여된다.","answer":true,"explanation":"AS는 단일 기관이 관리·제어하는 하나의 네트워크로, 전 세계에서 유일한 ASN이 부여된다. [p.20]","difficulty":"기초","source":"4장 [p.20]"},
  {"id":"umx42swwbazyo","category":"자율시스템","question":"라우터가 자신이 속한 AS 내의 라우팅 정보만 유지·관리하면 라우터 간 정보 교환 트래픽이 늘어난다.","answer":false,"explanation":"AS 내 정보만 유지·관리하는 목적은 라우팅 테이블 증가를 막고 교환 트래픽을 최소화하는 것이다. [p.20]","difficulty":"기초","source":"4장 [p.20]"},
  {"id":"umx42swwcyeuq","category":"Classful·Classless","question":"IS-IS와 BGP는 서브넷 마스크 교환 여부에 따른 분류에서 같은 범주에 속한다.","answer":true,"explanation":"IS-IS와 BGP는 둘 다 서브넷 마스크를 포함해 교환하는 Classless 라우팅 프로토콜이다. [p.17~19]","difficulty":"표준","source":"4장 [p.17~19]"},
  {"id":"umx42swwdo9wp","category":"알고리즘별 분류","question":"IGRP는 알고리즘별 분류에서 Link State 방식에 속한다.","answer":false,"explanation":"IGRP는 RIP·EIGRP와 함께 Distance Vector 방식이며, Link State 방식은 OSPF·IS-IS이다. [p.16~17]","difficulty":"기초","source":"4장 [p.16~17]"},
  {"id":"umx42swweh4m1","category":"관리 거리","question":"관리 거리(AD)가 255(Unknown)인 경로의 트래픽은 폐기된다.","answer":true,"explanation":"AD 255는 Unknown으로, 해당 경로의 트래픽은 폐기된다. [p.26]","difficulty":"기초","source":"4장 [p.26]"},
  {"id":"umx42swwfrc3y","category":"관리 거리","question":"같은 목적지에 대해 Static 경로와 eBGP 경로가 함께 있으면 관리 거리 기준으로 Static 경로가 선택된다.","answer":true,"explanation":"Static의 AD는 1, eBGP의 AD는 20이므로 값이 작은 Static 경로가 우선 선택된다. [p.25~26]","difficulty":"표준","source":"4장 [p.26]"},
  {"id":"umx42swwgeiyj","category":"관리 거리","question":"정적 경로는 직접 연결된(Connected) 네트워크 경로보다 관리 거리 기준으로 우선 선택된다.","answer":false,"explanation":"Connected의 AD는 0, Static은 1이므로 직접 연결된 네트워크 경로가 우선이다. [p.26]","difficulty":"표준","source":"4장 [p.26]"},
  {"id":"umx42swwhe6jt","category":"관리 거리","question":"같은 목적지에 대해 Internal BGP 경로와 RIP 경로가 함께 있으면 관리 거리 기준으로 Internal BGP 경로가 선택된다.","answer":false,"explanation":"Internal BGP의 AD는 200으로 RIP(120)보다 크므로 RIP 경로가 선택된다(eBGP 20과 혼동 주의). [p.26]","difficulty":"표준","source":"4장 [p.26]"},
  {"id":"umx42swwi4e8k","category":"디폴트 라우팅","question":"디폴트 라우팅의 기본 경로는 라우터들이 서로 정보를 교환해 자동으로 설정한다.","answer":false,"explanation":"디폴트 라우팅은 목적지 경로 정보가 없을 때 쓸 기본 경로를 관리자가 직접 입력하는 방식이다. [p.8, 12]","difficulty":"기초","source":"4장 [p.8, 12]"},
  {"id":"umx42swwja4vm","category":"정적 라우팅","question":"정적 라우팅은 동적 라우팅보다 보안성이 낮다.","answer":false,"explanation":"정적 라우팅은 라우팅 정보를 외부로 전송하지 않으므로 보안성이 높다. [p.10]","difficulty":"기초","source":"4장 [p.10]"},
  {"id":"umx42swwkyozy","category":"정적 라우팅","question":"단일 경로로만 접근되는 지점 네트워크를 일반 네트워크에 연결할 때는 주로 정적 라우팅을 사용한다.","answer":true,"explanation":"단일 경로로 접근되는 스텁 네트워크와 일반 네트워크의 연결은 정적 라우팅의 주요 사용처이다. [p.28~29]","difficulty":"표준","source":"4장 [p.28~29]"},
  {"id":"umx42swwl5jt2","category":"정적 라우팅 설정","question":"정적 라우팅 설정 명령 `ip route`에서는 Next-Hop IP 대신 출력 인터페이스를 지정할 수도 있다.","answer":true,"explanation":"형식은 `ip route <목적지 네트워크> <서브넷 마스크> <Next-Hop IP 또는 인터페이스 출력>`이다. [p.30]","difficulty":"기초","source":"4장 [p.30]"},
  {"id":"umx42swwmcdqk","category":"동적 라우팅","question":"동적 라우팅은 네트워크의 추가·삭제를 자동으로 감지해 경로를 재설정한다.","answer":true,"explanation":"동적 라우팅은 네트워크 변경을 자동 감지해 경로를 재설정·갱신한다. [p.15]","difficulty":"기초","source":"4장 [p.15]"},
  {"id":"umx42swwn2ndu","category":"메트릭","question":"동적 라우팅 메트릭 중 링크 오류율(BER)로 나타내는 것은 대역폭이다.","answer":false,"explanation":"링크 오류율(BER)은 안정도이고, 대역폭은 전송 속도(bps)를 나타낸다. [p.35]","difficulty":"기초","source":"4장 [p.35]"},
  {"id":"umx42swwo22pd","category":"OSPF 비용","question":"OSPF에서는 인터페이스 대역폭이 클수록 인터페이스 비용이 작아진다.","answer":true,"explanation":"비용 = 10^8 / 인터페이스 대역폭(bps)이므로 대역폭이 클수록 비용이 작다. [p.37]","difficulty":"기초","source":"4장 [p.37]"},
  {"id":"umx42swwppzmd","category":"OSPF 비용","question":"OSPF 비용 계산에서 소수점 이하는 반올림한다.","answer":false,"explanation":"소수점은 버리고, 1 미만은 1로 처리한다. [p.37]","difficulty":"기초","source":"4장 [p.37]"},
  {"id":"umx42swwq9eo4","category":"OSPF 비용","question":"OSPF에서 T1(1.544Mbps) 인터페이스의 비용은 E1(2.048Mbps) 인터페이스의 비용보다 작다.","answer":false,"explanation":"T1은 64, E1은 48로 대역폭이 더 작은 T1의 비용이 더 크다. [p.37]","difficulty":"표준","source":"4장 [p.37]"},
  {"id":"umx42swwrxzs4","category":"OSPF 비용","question":"OSPF에서 E1(2.048Mbps) 인터페이스의 비용은 Ethernet(10Mbps) 인터페이스의 비용보다 크다.","answer":true,"explanation":"E1은 48, Ethernet은 10이므로 E1의 비용이 더 크다. [p.37]","difficulty":"표준","source":"4장 [p.37]"},
  {"id":"umx42swwskd42","category":"OSPF 경로 선택","question":"OSPF에서 E1 링크 1개로 된 경로는 Fast Ethernet 링크 3개로 된 경로보다 총 비용이 작다.","answer":false,"explanation":"E1 경로는 48, Fast Ethernet 3개 경로는 1+1+1=3이므로 홉이 더 많은 Fast Ethernet 경로의 비용이 더 작다. [p.37~38]","difficulty":"심화","source":"4장 [p.37~38]"},
];
