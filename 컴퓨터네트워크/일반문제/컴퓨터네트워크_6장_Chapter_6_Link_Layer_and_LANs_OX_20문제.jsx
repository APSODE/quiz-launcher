// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 Chapter 6 Link Layer and LANs OX 20문제","topic":"Chapter 6 Link Layer and LANs","scopeRev":3,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42qpmwe3l6","category":"프레임 주소","question":"링크 계층 프레임 헤더는 출발지·목적지를 식별하기 위해 MAC 주소를 사용한다.","answer":true,"explanation":"프레임 헤더에는 IP 주소가 아닌 MAC 주소로 출발지·목적지를 식별한다 [p.5]","source":"6장 [p.5]","difficulty":"기초"},
  {"id":"umx42qpmxzb7p","category":"신뢰적 전달","question":"링크 계층의 신뢰적 전달은 비트 오류율이 낮은 유선 링크에서 주로 사용된다.","answer":false,"explanation":"오류율이 낮은 유선(광섬유 등)에서는 드물게 쓰고, 오류율이 높은 무선 링크에서 주로 사용한다 [p.5]","source":"6장 [p.5]","difficulty":"기초"},
  {"id":"umx42qpmylbyt","category":"패리티","question":"단일 비트 패리티로 단일 비트 오류를 정정할 수 있다.","answer":false,"explanation":"단일 비트 패리티는 검출만 가능하며, 검출과 정정이 모두 가능한 것은 2차원 비트 패리티다 [p.8]","source":"6장 [p.8]","difficulty":"표준"},
  {"id":"umx42qpmzbuve","category":"CRC","question":"r비트 CRC는 r+1비트 이하의 모든 버스트 오류를 검출할 수 있다.","answer":false,"explanation":"r비트 CRC가 모두 검출하는 것은 r+1비트 \"미만\"의 버스트 오류다 [p.10]","source":"6장 [p.10]","difficulty":"심화"},
  {"id":"umx42qpn0xx7i","category":"CRC","question":"CRC 수신자는 수신한 <D, R>을 생성자 G로 나눈 나머지가 0이 아니면 오류로 판단해 거부한다.","answer":true,"explanation":"나머지가 0이면 수락하고, 0이 아니면 오류로 보고 거부한다 [p.10~11]","source":"6장 [p.10~11]","difficulty":"기초"},
  {"id":"umx42qpn1r69a","category":"다중 접속 프로토콜","question":"다중 접속 프로토콜은 채널 공유를 조정하기 위해 별도의 대역 외(out-of-band) 제어 채널을 사용한다.","answer":false,"explanation":"별도 제어 채널 없이 공유 채널 자체를 사용해 채널 공유를 조정한다 [p.19]","source":"6장 [p.19]","difficulty":"기초"},
  {"id":"umx42qpn2uff4","category":"채널 분할","question":"TDMA에서 보낼 프레임이 없는 스테이션에 할당된 슬롯은 유휴 상태로 낭비된다.","answer":true,"explanation":"TDMA와 FDMA는 미사용 슬롯·주파수 대역이 유휴 상태로 낭비된다 [p.24~25]","source":"6장 [p.24~25]","difficulty":"기초"},
  {"id":"umx42qpn35d5f","category":"ALOHA","question":"Pure ALOHA의 최대 효율은 Slotted ALOHA의 최대 효율보다 높다.","answer":false,"explanation":"Pure ALOHA는 충돌 구간이 [t0-1, t0+1]로 넓어 최대 효율이 1/(2e)≈18%로 Slotted ALOHA의 절반 수준이다 [p.32~33]","source":"6장 [p.32~33]","difficulty":"표준"},
  {"id":"umx42qpn4059y","category":"ALOHA","question":"Slotted ALOHA는 노드 간 클럭 동기화가 필요하다.","answer":true,"explanation":"Slotted ALOHA의 단점으로 충돌·유휴 슬롯과 함께 클럭 동기화 필요가 꼽힌다 [p.28]","source":"6장 [p.28]","difficulty":"기초"},
  {"id":"umx42qpn5d5d4","category":"CSMA","question":"CSMA는 전송 전에 채널을 감지하므로 충돌이 발생하지 않는다.","answer":false,"explanation":"전파 지연 때문에 다른 노드의 전송을 늦게 감지해 충돌이 발생할 수 있다 [p.35]","source":"6장 [p.35]","difficulty":"표준"},
  {"id":"umx42qpn6qrho","category":"CSMA/CD","question":"CSMA/CD는 전송 중 충돌을 감지하면 현재 프레임 전송을 끝까지 마친 뒤 재전송한다.","answer":false,"explanation":"CSMA/CD는 충돌을 감지하면 즉시 전송을 중단(abort)해 채널 낭비를 줄인다 [p.36~37]","source":"6장 [p.36~37]","difficulty":"기초"},
  {"id":"umx42qpn7wtax","category":"MAC 프로토콜 비교","question":"랜덤 접속 프로토콜은 고부하 상황에서 충돌 오버헤드가 커진다.","answer":true,"explanation":"랜덤 접속은 저부하에서 효율적이지만 고부하에서는 충돌 오버헤드가 크다 [p.44]","source":"6장 [p.44]","difficulty":"기초"},
  {"id":"umx42qpn855lp","category":"MAC 주소 vs IP 주소","question":"MAC 주소는 계층적 구조라서 서브넷에 종속된다.","answer":false,"explanation":"MAC 주소는 평면적 구조로 이동성이 있고(주민등록번호), 계층적·서브넷 종속인 것은 IP 주소다(우편 주소) [p.51]","source":"6장 [p.51]","difficulty":"표준"},
  {"id":"umx42qpn9f4g3","category":"ARP","question":"ARP Reply는 요청자의 MAC 주소로 유니캐스트 전송된다.","answer":true,"explanation":"ARP Request는 브로드캐스트로, ARP Reply는 요청자 MAC 주소로 유니캐스트 전송된다 [p.54~56]","source":"6장 [p.54~56]","difficulty":"표준"},
  {"id":"umx42qpnarfp0","category":"라우터 경유 전달","question":"호스트 A가 라우터 R을 거쳐 다른 LAN의 호스트 B로 데이터그램을 보낼 때, R→B 링크를 지나는 프레임의 출발지 MAC 주소는 A의 MAC 주소다.","answer":false,"explanation":"IP 주소는 끝까지 유지되지만 MAC 주소는 링크(홉)를 건널 때마다 바뀌므로 R→B 구간 프레임의 출발지 MAC은 A의 것이 아니다 [p.57~62]","source":"6장 [p.57~62]","difficulty":"표준"},
  {"id":"umx42qpnb5xt0","category":"이더넷 특성","question":"이더넷 수신 NIC는 프레임을 정상 수신하면 송신 NIC에 ACK를 보낸다.","answer":false,"explanation":"이더넷은 비연결형·비신뢰적이라 ACK/NACK이 없고, 손실은 상위 계층(TCP 등)이 복구한다 [p.69]","source":"6장 [p.69]","difficulty":"표준"},
  {"id":"umx42qpnc5xle","category":"이더넷 토폴로지","question":"스타 토폴로지에서는 중앙 스위치에 연결된 노드들끼리 충돌이 발생하지 않는다.","answer":true,"explanation":"스타 토폴로지는 스위치에 연결된 각 링크가 독립적으로 동작해 노드 간 충돌이 없다(버스는 단일 충돌 도메인 공유) [p.66]","source":"6장 [p.66]","difficulty":"기초"},
  {"id":"umx42qpndzx5d","category":"스위치 자가 학습","question":"스위치는 수신 프레임의 출발지 MAC 주소와 수신 인터페이스를 테이블에 기록해 자가 학습한다.","answer":true,"explanation":"자가 학습은 출발지 MAC 기준이며, 목적지 MAC은 포워딩·플러딩 판단에 쓴다 [p.75~76]","source":"6장 [p.75~76]","difficulty":"표준"},
  {"id":"umx42qpnebcph","category":"스위치 포워딩","question":"스위치 테이블을 조회한 결과 목적지 MAC이 프레임이 들어온 것과 같은 세그먼트에 있으면 스위치는 그 프레임을 폐기한다.","answer":true,"explanation":"같은 세그먼트면 폐기(drop), 다른 인터페이스면 포워딩, 엔트리가 없으면 플러딩한다 [p.76]","source":"6장 [p.76]","difficulty":"표준"},
  {"id":"umx42qpnfnnj0","category":"스위치 vs 라우터","question":"스위치와 라우터는 모두 저장 후 전달(Store-and-Forward) 방식으로 동작한다.","answer":true,"explanation":"스위치와 라우터는 모두 저장 후 전달 방식이며 포워딩 테이블을 갖는다 [p.81]","source":"6장 [p.81]","difficulty":"기초"},
];
