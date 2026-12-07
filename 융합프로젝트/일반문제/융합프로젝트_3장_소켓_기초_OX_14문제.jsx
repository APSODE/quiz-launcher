// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"3장","title":"3장 소켓 기초 OX 14문제","topic":"소켓 기초","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb66u4xnu5","category":"소켓 개념","question":"소켓은 네트워크 상에서 수행되는 두 프로그램 간 단방향 통신 링크의 한쪽 끝단이다.","answer":false,"explanation":"소켓은 두 프로그램 간 양방향 통신 링크의 한쪽 끝단으로, 소켓을 통해 데이터를 송신하고 수신한다. [p.6]","source":"3장 [p.6]","difficulty":"표준"},
  {"id":"umxdb66u5llod","category":"소켓 개념","question":"소켓은 특정 포트 번호와 연결되어 있다.","answer":true,"explanation":"소켓은 데이터를 송수신하는 통신 API로, 특정 포트 번호와 연결되어 있다. [p.6]","source":"3장 [p.6]","difficulty":"기초"},
  {"id":"umxdb66u6fpag","category":"소켓 동작","question":"데이터 송신 시 응용프로그램은 포트 번호를 이용해 소켓에 데이터를 전송한다.","answer":false,"explanation":"응용프로그램은 소켓 객체로 소켓에 데이터를 전송하고, 포트 번호를 이용해 소켓에서 데이터를 읽는 쪽은 TCP/UDP이다. [p.9]","source":"3장 [p.9]","difficulty":"심화"},
  {"id":"umxdb66u7qom3","category":"소켓 제공","question":"자바는 네트워크(Network) 관련 클래스로 소켓을 제공한다.","answer":true,"explanation":"소켓은 유닉스 운영체제에서 제공되며, Windows는 Winsock으로, Java는 Network 관련 클래스로 제공한다. [p.3]","source":"3장 [p.3]","difficulty":"기초"},
  {"id":"umxdb66u8z2ho","category":"InetAddress","question":"자바의 `InetAddress` 클래스는 IP 주소를 `String`형 필드에 저장한다.","answer":false,"explanation":"`InetAddress`는 호스트 이름은 `String hostname` 필드에, IP 주소는 `int address` 필드에 저장한다. [p.15]","source":"3장 [p.15]","difficulty":"심화"},
  {"id":"umxdb66u91teb","category":"InetAddress","question":"`InetAddress.equals(InetAddress other)`는 현재 객체가 `other` 객체와 같은 주소를 가지면 `true`를 반환한다.","answer":true,"explanation":"`equals()`는 두 객체의 주소가 같으면 `true`, 다르면 `false`를 반환한다. [p.16]","source":"3장 [p.16]","difficulty":"기초"},
  {"id":"umxdb66uag6tl","category":"InetAddress","question":"`InetAddress.getByName(String hostName)`은 하나의 도메인 이름에 대응하는 모든 IP를 `InetAddress[]` 배열로 반환한다.","answer":false,"explanation":"`getByName()`은 지정된 호스트의 IP를 `InetAddress` 객체 하나로 반환하며, 모든 IP를 배열로 반환하는 것은 `getAllByName()`이다. [p.16~17]","source":"3장 [p.16~17]","difficulty":"표준"},
  {"id":"umxdb66ub9906","category":"포트 번호 분류","question":"등록된 포트(1024~49151)는 중복 사용을 막기 위해 서비스 개발업체가 국제기관에 등록해 사용하는 포트 번호이다.","answer":true,"explanation":"등록된 포트는 국제기관이 할당·관리하지 않지만, 중복 사용 방지를 위해 서비스 개발업체가 등록해 사용한다. [p.13]","source":"3장 [p.13]","difficulty":"표준"},
  {"id":"umxdb66ucv5q1","category":"바이트 순서","question":"바이트 순서의 차이는 데이터 내부의 비트(bit) 배열 순서가 다른 것을 의미한다.","answer":false,"explanation":"바이트 순서는 데이터 내부의 비트 순서가 아니라 2바이트 이상의 데이터를 메모리에 저장할 때 바이트를 배치하는 순서가 다른 것이다. [p.20]","source":"3장 [p.20]","difficulty":"표준"},
  {"id":"umxdb66udingw","category":"바이트 순서 변환","question":"C/C++의 `htons` 함수는 수신한 데이터를 네트워크 바이트 순서에서 호스트 바이트 순서로 바꿀 때 사용한다.","answer":false,"explanation":"`htons`는 송신 전 Host→Network 방향으로 바꾸는 함수이고, Network→Host 방향의 16비트 변환은 `ntohs`이다. [p.24]","source":"3장 [p.24]","difficulty":"표준"},
  {"id":"umxdb66uecbk4","category":"직렬화","question":"역직렬화는 병렬 형태를 직렬 형태로 바꾸는 과정이다.","answer":false,"explanation":"직렬화가 객체를 바이트 배열로 바꾸는 병렬 → 직렬 과정이고, 역직렬화는 바이트 배열을 객체로 되돌리는 직렬 → 병렬 과정이다. [p.25]","source":"3장 [p.25]","difficulty":"표준"},
  {"id":"umxdb66ufwmmk","category":"자료형 길이","question":"C/C++의 `char *` 자료형은 CPU에 따라 2바이트, 4바이트 또는 8바이트의 길이를 가진다.","answer":true,"explanation":"C/C++은 컴파일러·OS·CPU에 따라 자료형 길이가 다르며, `char *`는 CPU에 따라 2B·4B·8B이다. [p.28]","source":"3장 [p.28]","difficulty":"표준"},
  {"id":"umxdb66ugz18d","category":"자료형 길이","question":"C/C++의 `bool` 자료형은 플랫폼과 관계없이 항상 1바이트이다.","answer":false,"explanation":"C/C++의 `bool`은 보통 4B이지만 일부 환경에서는 8B로, 고정 길이가 아니다(1B 고정은 자바 `boolean`). [p.28]","source":"3장 [p.28]","difficulty":"심화"},
  {"id":"umxdb66uhyar6","category":"자료형 길이","question":"자바의 `boolean` 자료형은 1바이트 크기를 가진다.","answer":true,"explanation":"자바 `boolean`은 1B이며 `true`/`false` 값만 가질 수 있다. [p.29]","source":"3장 [p.29]","difficulty":"기초"},
];
