// 업로드: 건보(apsode) · 2026-12-03
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"4장","title":"4장 IP 주소 OX 10문제 (검토용)","topic":"IP 주소","scopeRev":5,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx6v5rptfjad","category":"IP 할당 대상","question":"IP 주소는 장치 자체가 아니라 장치의 각 인터페이스에 할당된다.","answer":true,"explanation":"IP 주소는 인터페이스별로 할당되므로 인터페이스가 여러 개인 장치는 그 수만큼 IP 주소를 갖는다. [p.3~5]","source":"4장 [p.3~5]","difficulty":"기초"},
  {"id":"umx6v5rpups76","category":"IP 할당 대상","question":"2계층 장치인 스위치에도 네트워크에 연결된 인터페이스마다 IP 주소를 할당한다.","answer":false,"explanation":"IP 주소는 네트워크 계층을 포함하는 장치(라우터·PC·서버 등)에 할당하며, 2계층 장치인 스위치에는 할당하지 않는다. [p.3]","source":"4장 [p.3]","difficulty":"표준"},
  {"id":"umx6v5rpvd03s","category":"서브넷","question":"하나의 서브넷 내부의 인터페이스들은 라우터 같은 3계층 장치 없이 서로 통신할 수 있다.","answer":true,"explanation":"서브넷 내부는 3계층 장치 없이 통신하고, 다른 서브넷과는 3계층 장치를 거쳐 통신한다. [p.8]","source":"4장 [p.8]","difficulty":"기초"},
  {"id":"umx6v5rpwakz2","category":"클래스","question":"IP 주소 클래스 중 클래스 D는 실험용 주소로 사용된다.","answer":false,"explanation":"클래스 D는 멀티캐스트 그룹 주소이고, 실험용 주소는 클래스 E이다. [p.13~14]","source":"4장 [p.13~14]","difficulty":"표준"},
  {"id":"umx6v5rpxzwsj","category":"사용 가능 호스트 수","question":"Host ID가 n비트일 때 호스트에 할당 가능한 주소 수가 2^n−2개인 이유는 Network ID(모두 0)와 Broadcast 주소(모두 1)를 호스트에 할당할 수 없기 때문이다.","answer":true,"explanation":"Host ID가 모두 0인 네트워크 주소와 모두 1인 브로드캐스트 주소 2개는 호스트에 할당할 수 없어 2^n−2개가 된다. [p.16, 34]","source":"4장 [p.16, 34]","difficulty":"표준"},
  {"id":"umx6v5rpy755q","category":"사설 주소","question":"사설 IP 주소는 중앙 기관의 할당 없이 사설 네트워크에서 임의로 사용할 수 있다.","answer":true,"explanation":"사설 주소는 사용자가 사설 네트워크에서 임의로 쓸 수 있지만 인터넷 접속은 불가하다. [p.19]","source":"4장 [p.19]","difficulty":"기초"},
  {"id":"umx6v5rpzt9iz","category":"VLSM","question":"VLSM 계산은 지원해야 하는 호스트 수가 가장 적은 서브넷부터 오름차순으로 수행한다.","answer":false,"explanation":"VLSM 계산은 호스트 수가 가장 많은 서브넷부터 내림차순으로 정렬해 수행한다. [p.51~52]","source":"4장 [p.51~52]","difficulty":"표준"},
  {"id":"umx6v5rq0rqo4","category":"Classful vs Classless","question":"Classless 할당 방식은 클래스(A~C) 단위로 주소를 고정 할당한다.","answer":false,"explanation":"클래스 단위 고정 할당은 Classful 방식이고, Classless는 클래스 구분 없이 비트 단위로 할당한다(서브넷팅). [p.26]","source":"4장 [p.26]","difficulty":"표준"},
  {"id":"umx6v5rq1gci1","category":"Subnet Zero","question":"서브넷팅에서 Subnet Zero는 원본 네트워크와 브로드캐스트 주소가 같아 사용이 권장되지 않는다.","answer":false,"explanation":"Subnet Zero(첫 번째, 모두 0)는 원본과 네트워크 주소가 같아 혼란을 주고, 브로드캐스트 주소가 같아 비권장되는 것은 Broadcast Subnet(마지막, 모두 1)이다. [p.42~43]","source":"4장 [p.42~43]","difficulty":"심화"},
  {"id":"umx6v5rq2enp0","category":"Limited Broadcast","question":"DHCP 클라이언트가 DHCP 서버를 찾을 때는 Limited Broadcast 주소인 255.255.255.255를 사용한다.","answer":true,"explanation":"Limited Broadcast 주소 255.255.255.255는 DHCP 클라이언트가 DHCP 서버를 찾을 때 등에 사용된다. [p.18]","source":"4장 [p.18]","difficulty":"기초"},
];
