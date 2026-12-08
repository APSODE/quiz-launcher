// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"4장","title":"4장 라우팅 프로토콜 기본 개념 OX 10문제","topic":"라우팅 프로토콜 기본 개념","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec7f8913oq","category":"라우터 기능","question":"라우터는 라우팅 테이블을 참고해 패킷을 전달할 다음 홉(Next Hop)을 선정한다.","answer":true,"explanation":"라우터의 주요 기능은 라우팅 테이블 생성·유지와, 그 테이블을 참고해 Next Hop을 선정하는 패킷 전달이다. [p.3]","source":"4장 [p.3]","difficulty":"기초"},
  {"id":"umxec7f8aok60","category":"라우팅 테이블","question":"라우팅 테이블은 패킷의 출발지 네트워크까지의 경로 정보를 저장하는 표이다.","answer":false,"explanation":"라우팅 테이블은 목적지 네트워크까지의 최적 경로 정보를 저장한다. [p.3]","source":"4장 [p.3]","difficulty":"표준"},
  {"id":"umxec7f8b8gjv","category":"라우팅 프로토콜","question":"라우팅 프로토콜은 라우터에 직접 연결된 네트워크의 정보를 찾아 라우팅 테이블에 추가하는 규약이다.","answer":false,"explanation":"직접 연결된 네트워크는 라우터가 시작할 때부터 알고 있고, 라우팅 프로토콜은 직접 연결되지 않은 네트워크 정보를 찾아 추가한다. [p.7]","source":"4장 [p.7]","difficulty":"심화"},
  {"id":"umxec7f8cvnh0","category":"정적 라우팅","question":"정적 라우팅은 경로가 고정된 네트워크에 주로 사용된다.","answer":true,"explanation":"정적 라우팅은 소규모 네트워크나 경로가 고정된 네트워크에 주로 쓰인다. [p.28~29]","source":"4장 [p.28~29]","difficulty":"기초"},
  {"id":"umxec7f8dltm0","category":"범위별 분류","question":"IS-IS는 범위별 분류에서 서로 다른 AS 간 경로를 설정하는 EGP에 속한다.","answer":false,"explanation":"IS-IS는 RIP·IGRP·OSPF·EIGRP와 함께 IGP에 속하며, EGP에 속하는 것은 BGP이다. [p.16~17]","source":"4장 [p.16~17]","difficulty":"표준"},
  {"id":"umxec7f8erye9","category":"Classful/Classless","question":"EIGRP는 서브넷 마스크 교환 여부에 따른 분류에서 Classless 라우팅 프로토콜에 속한다.","answer":true,"explanation":"Classful은 RIPv1·IGRP뿐이고, EIGRP는 RIPv2·OSPF·IS-IS·BGP와 함께 Classless로 분류된다. [p.17~19]","source":"4장 [p.17~19]","difficulty":"표준"},
  {"id":"umxec7f8f9c1o","category":"관리 거리","question":"같은 목적지에 대해 IS-IS 경로와 RIP 경로가 함께 있으면 관리 거리 기준으로 IS-IS 경로가 선택된다.","answer":true,"explanation":"IS-IS의 AD(115)가 RIP의 AD보다 작으므로 IS-IS 경로가 선택된다. [p.26]","source":"4장 [p.26]","difficulty":"표준"},
  {"id":"umxec7f8gownu","category":"메트릭","question":"동적 라우팅 메트릭 중 홉은 목적지까지 지나가는 라우터의 수를 나타낸다.","answer":true,"explanation":"메트릭 종류 중 홉은 지나가는 라우터 수, 대역폭은 전송 속도, Load는 활용률, 안정도는 링크 오류율을 뜻한다. [p.35]","source":"4장 [p.35]","difficulty":"기초"},
  {"id":"umxec7f8hmweo","category":"Classful/Classless","question":"Classful 라우팅 프로토콜은 네트워크 정보를 교환할 때 서브넷 마스크를 함께 보낸다.","answer":false,"explanation":"Classful 프로토콜은 서브넷 마스크를 포함하지 않고 클래스 기반 마스크(/8, /16, /24)를 사용한다. [p.18]","source":"4장 [p.18]","difficulty":"표준"},
  {"id":"umxec7f8iwcd2","category":"알고리즘별 분류","question":"IGRP는 알고리즘별 분류에서 RIP와 같은 방식에 속한다.","answer":true,"explanation":"RIP와 IGRP는 모두 Distance Vector 방식으로 분류된다. [p.16~17]","source":"4장 [p.16~17]","difficulty":"표준"},
];
