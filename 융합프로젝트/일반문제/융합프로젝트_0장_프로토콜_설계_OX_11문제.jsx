// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"0장","title":"0장 프로토콜 설계 OX 11문제","topic":"프로토콜 설계","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5xksqocb","category":"프로토콜 구성 요소","question":"프로토콜 3대 구성 요소 중 '어떻게' 통신할 것인가에 해당하는 요소는 의미(Semantics)이다.","answer":true,"explanation":"구문은 '무엇을', 의미는 '어떻게', 타이밍은 '언제'에 해당한다. [p.4~5]","source":"0장 [p.4~5]","difficulty":"기초"},
  {"id":"umxdb5xktic59","category":"프로토콜 구성 요소","question":"데이터를 얼마나 빠른 속도로 전송할 것인가는 프로토콜의 구문(Syntax) 요소에 해당한다.","answer":false,"explanation":"전송 시점과 전송 속도는 타이밍(Timing) 요소에 해당하며, 구문은 데이터 형식·부호화·신호 크기를 다룬다. [p.4~5]","source":"0장 [p.4~5]","difficulty":"표준"},
  {"id":"umxdb5xkue5lq","category":"프로토콜 설계 원칙","question":"명확하게 정의하는 것은 프로토콜 설계의 기본 원칙 중 하나이다.","answer":true,"explanation":"프로토콜 설계의 기본 원칙은 최대한 간단하게, 명확하게, 확장 가능하게 정의하는 것이다. [p.8]","source":"0장 [p.8]","difficulty":"기초"},
  {"id":"umxdb5xkv53q1","category":"프로토콜 형태","question":"바이너리 기반 프로토콜은 사람이 읽을 수 있는 문자로 구성되어 이해하기 쉽다.","answer":false,"explanation":"사람이 읽을 수 있어 이해하기 쉬운 것은 텍스트 기반 프로토콜이며, 바이너리 기반은 바이너리 데이터 블록으로 구성되어 이해하기 어렵다. [p.13]","source":"0장 [p.13]","difficulty":"기초"},
  {"id":"umxdb5xkw36d2","category":"프로토콜 형태","question":"HTTP는 바이너리 기반 프로토콜의 예로 제시된다.","answer":false,"explanation":"HTTP는 IRC와 함께 텍스트 기반 프로토콜의 예이며, 바이너리 기반의 예는 일반 온라인 게임과 UDP이다. [p.11~12]","source":"0장 [p.11~12]","difficulty":"기초"},
  {"id":"umxdb5xkx5pom","category":"HTTP 요청 메시지","question":"HTTP 요청 메시지의 request line은 method, URL, version 순으로 구성된다.","answer":true,"explanation":"request line은 `method sp URL sp version cr lf` 형식이다. [p.11~12]","source":"0장 [p.11~12]","difficulty":"기초"},
  {"id":"umxdb5xkyy66c","category":"HTTP 요청 메시지","question":"HTTP 요청 메시지의 header lines에서 각 줄은 cr lf로 끝난다.","answer":true,"explanation":"header lines는 `header field name: value cr lf` 형식으로 구성된다. [p.11~12]","source":"0장 [p.11~12]","difficulty":"기초"},
  {"id":"umxdb5xkzunad","category":"TLV 포맷","question":"TLV 포맷에서 Length 필드는 값(Value)의 데이터 길이를 나타내므로 바디(Body) 영역에 속한다.","answer":false,"explanation":"TLV 포맷에서 Type과 Length는 헤더를 이루는 고정 길이 필드이고, 바디에 속하는 것은 Value뿐이다. [p.16~17]","source":"0장 [p.16~17]","difficulty":"심화"},
  {"id":"umxdb5xl0tn3t","category":"TLV 포맷","question":"TLV 포맷에서 Length 필드의 기본 길이는 4바이트이다.","answer":true,"explanation":"Length는 기본 4바이트 고정 길이 필드이며, 데이터가 아주 길면 더 큰 길이를 쓸 수 있다. [p.16~17]","source":"0장 [p.16~17]","difficulty":"기초"},
  {"id":"umxdb5xl1ju2i","category":"TLV 포맷","question":"TLV 포맷에서 Type 필드는 값 필드에 담긴 데이터의 길이를 나타낸다.","answer":false,"explanation":"Type은 값 필드의 데이터 종류(자료형)를 이진 코드로 표현하며, 데이터 길이를 나타내는 것은 Length 필드이다. [p.16~17]","source":"0장 [p.16~17]","difficulty":"표준"},
  {"id":"umxdb5xl2ixaa","category":"요청과 응답","question":"모든 프로토콜은 요청이 있으면 그 요청에 대응하는 응답이 필요하다.","answer":true,"explanation":"모든 프로토콜은 요청에 대응하는 응답이 필요하며, 응답에는 성공·실패 여부 플래그와 요청된 데이터가 포함된다. [p.19]","source":"0장 [p.19]","difficulty":"기초"},
];
