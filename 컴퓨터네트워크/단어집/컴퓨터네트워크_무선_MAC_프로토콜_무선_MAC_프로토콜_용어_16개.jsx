// 업로드: 이건보(apsode) · 2026-12-04
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"무선 MAC 프로토콜","title":"무선 MAC 프로토콜 무선 MAC 프로토콜 용어 16개","topic":"무선 MAC 프로토콜","scopeRev":7,"uploader":"apsode"};

const TERMS = [
  {"terms":["LLC","Logical Link Control","논리 링크 제어"],"group":"무선 MAC 프로토콜","desc":"다양한 매체 접근 방식 간 차이를 보완해 하위 부계층과의 독립성을 유지하고 네트워크 계층과의 접속·에러제어·흐름제어를 담당하는 데이터 링크 부계층"},
  {"terms":["MAC","Medium Access Control","매체 접근 제어"],"group":"무선 MAC 프로토콜","desc":"장치의 물리적 주소 지정과 공유 매체에서의 전송 방법(ALOHA, CSMA, CSMA/CD, CSMA/CA 등)을 제어하는 데이터 링크 부계층"},
  {"terms":["CSMA/CD","Carrier Sense Multiple Access with Collision Detection"],"group":"무선 MAC 프로토콜","desc":"유선랜(이더넷)에서 사용하는 충돌 감지 기반 매체 접근 제어 프로토콜"},
  {"terms":["CSMA/CA","Carrier Sense Multiple Access with Collision Avoidance"],"group":"무선 MAC 프로토콜","desc":"무선랜(Wi-Fi, IEEE 802.11)에서 데이터 전송 전 충돌 회피 절차를 수행하는 매체 접근 제어 프로토콜"},
  {"terms":["멀티 패스","멀티패스","Multi-Path","Multipath"],"group":"무선 MAC 프로토콜","desc":"송신 신호가 건물 등에 반사되어 여러 경로의 신호가 서로 다른 시간에 목적지에 도착하는 무선 통신 현상"},
  {"terms":["숨은 단말 문제","숨은단말문제","Hidden Terminal Problem"],"group":"무선 MAC 프로토콜","desc":"산·건물 등 장애물로 인해 두 단말이 서로의 신호를 수신하지 못해 충돌 감지가 불가능한 문제"},
  {"terms":["DCF","Distributed Coordination Function"],"group":"무선 MAC 프로토콜","desc":"제어 장치 없이 경쟁 기반 접속으로 최선형 서비스를 제공하는 Wi-Fi의 기본(필수) 동작 모드"},
  {"terms":["PCF","Point Coordination Function"],"group":"무선 MAC 프로토콜","desc":"제어 장치(AP)가 폴링 기반 비경쟁 접속으로 실시간 서비스를 제공하는 Wi-Fi의 선택 동작 모드"},
  {"terms":["DIFS","DCF Inter Frame Space"],"group":"무선 MAC 프로토콜","desc":"충돌 회피 1단계에서 전파지연 시간 차이로 인한 채널 사용 미감지를 피하기 위해 여러 번 채널을 감지하는 일정 시간"},
  {"terms":["백오프 타이머","백오프타이머","Backoff Timer"],"group":"무선 MAC 프로토콜","desc":"충돌 회피 2단계에서 채널이 미사용(Idle)으로 감지되어도 전송 전 추가로 대기하는 무작위 타임 슬롯 기반 타이머"},
  {"terms":["BEB","Binary Exponential Backoff","이진 지수 백오프"],"group":"무선 MAC 프로토콜","desc":"충돌 횟수 m에 따라 0부터 2^m - 1 범위에서 무작위 타임 슬롯 수를 뽑아 대기 타이머를 설정하는 기법"},
  {"terms":["AP","Access Point","액세스 포인트","공유기"],"group":"무선 MAC 프로토콜","desc":"무선(802.11)과 유선(802.3) 네트워크를 링크 계층에서 연결·중계하는 장치"},
  {"terms":["Address 1","Address1","주소 1"],"group":"무선 MAC 프로토콜","desc":"802.11 프레임에서 무선 프레임을 수신하는 무선 단말 또는 AP의 MAC 주소를 담는 6바이트 필드"},
  {"terms":["Address 2","Address2","주소 2"],"group":"무선 MAC 프로토콜","desc":"802.11 프레임에서 무선 프레임을 송신하는 무선 단말 또는 AP의 MAC 주소를 담는 6바이트 필드"},
  {"terms":["Address 3","Address3","주소 3"],"group":"무선 MAC 프로토콜","desc":"802.11 프레임에서 AP와 연결된 라우터 인터페이스의 MAC 주소를 담는 6바이트 필드"},
  {"terms":["Address 4","Address4","주소 4"],"group":"무선 MAC 프로토콜","desc":"802.11 프레임에서 Ad Hoc 모드에서만 사용되는 6바이트 주소 필드"},
];
