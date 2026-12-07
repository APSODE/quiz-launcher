// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"0장","title":"0장 프로토콜 설계 OX 9문제","topic":"프로토콜 설계","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5z4cn386","category":"프로토콜 구성 요소","question":"송신 측이 '특정 이벤트가 발생했을 때 데이터를 보낸다'고 정한 규칙은 프로토콜 3대 구성 요소 중 구문(Syntax)에 해당한다.","answer":false,"explanation":"데이터를 언제 전송할 것인가(이벤트 발생)는 타이밍(Timing)에 해당하며, 구문은 데이터 형식·부호화 등 '무엇을'에 관한 요소이다. [p.4~5]","source":"0장 [p.4~5]","difficulty":"표준"},
  {"id":"umxdb5z4dz3dg","category":"프로토콜 형태","question":"텍스트 기반 프로토콜로 분류되는 HTTP의 요청 메시지를 처리하려면 문자열 기반 파서가 필요하다.","answer":true,"explanation":"HTTP는 텍스트 기반 프로토콜의 예이고, 텍스트 기반 프로토콜은 문자열 기반 파서가 필요하다. [p.10~12]","source":"0장 [p.10~12]","difficulty":"표준"},
  {"id":"umxdb5z4emfmj","category":"HTTP 요청 메시지","question":"HTTP 요청 메시지의 request line에서 method, URL, version은 서로 cr lf로 구분된다.","answer":false,"explanation":"request line은 `method sp URL sp version cr lf` 형식으로, 항목 사이는 sp(공백)로 구분하고 줄 끝에만 cr lf가 온다. [p.11~12]","source":"0장 [p.11~12]","difficulty":"표준"},
  {"id":"umxdb5z4ft32r","category":"기본 패킷 구조","question":"TYPE과 BODY LENGTH, DATA로 이루어진 기본 패킷 구조에서 BODY LENGTH는 바디 영역에 속한다.","answer":false,"explanation":"기본 패킷 구조에서 헤더는 TYPE과 BODY LENGTH로, 바디는 DATA로 구성된다. [p.5]","source":"0장 [p.5]","difficulty":"기초"},
  {"id":"umxdb5z4g0nt7","category":"프로토콜 구조","question":"프로토콜 구조에서 패킷 타입과 명령어들 같은 패킷에 대한 정보는 트레일러(Trailer)에 담긴다.","answer":false,"explanation":"패킷 전체 길이·패킷 타입·명령어들·데이터 길이 등 패킷 정보는 헤더에 담기며, 트레일러는 Checksum·CRC 같은 에러 검출 코드 영역이다. [p.15, p.18]","source":"0장 [p.15, p.18]","difficulty":"기초"},
  {"id":"umxdb5z4hof1f","category":"프로토콜 구조","question":"프로토콜 구조에서 바디(Body)는 요청한 기능과 관계없이 항상 같은 크기로 고정된 영역이다.","answer":false,"explanation":"바디는 요청한 기능을 수행하기 위한 가변 길이 데이터 영역이다. [p.15, p.18]","source":"0장 [p.15, p.18]","difficulty":"기초"},
  {"id":"umxdb5z4i51gl","category":"TLV 포맷 계산","question":"TLV 포맷에서 Type과 Length를 기본 길이로 쓸 때, Value가 10바이트인 TLV 항목 하나의 전체 길이는 15바이트이다.","answer":true,"explanation":"Type 1바이트 + Length 4바이트 + Value 10바이트 = 15바이트이다. [p.16~17]","source":"0장 [p.16~17]","difficulty":"표준"},
  {"id":"umxdb5z4jzh0y","category":"TLV 포맷","question":"TLV 포맷에서 Value가 6바이트이면 Length 필드에는 Type과 Length 필드의 길이까지 더한 값인 11이 들어간다.","answer":false,"explanation":"Length는 값(Value) 필드의 데이터 길이만 나타내므로 6이 들어간다. [p.16~17]","source":"0장 [p.16~17]","difficulty":"심화"},
  {"id":"umxdb5z4kpb3z","category":"직렬 데이터 해석","question":"헤더가 Version(1바이트)·CMD(1바이트)·LENGTH(2바이트, DATA의 바이트 수)·USER ID(8바이트) 순서이고 그 뒤에 DATA가 오는 프로토콜에서, 수신한 바이트 열의 3~4번째 바이트가 `00 07`이면 USER ID 뒤에 오는 DATA는 7바이트이다.","answer":true,"explanation":"3~4번째 바이트는 LENGTH 필드이고 LENGTH는 DATA의 길이를 나타내므로 DATA는 7바이트이다(LENGTH = 5일 때 DATA \"Hello\" 5바이트인 예와 같은 방식). [p.33, p.35]","source":"0장 [p.33, p.35]","difficulty":"표준"},
];
