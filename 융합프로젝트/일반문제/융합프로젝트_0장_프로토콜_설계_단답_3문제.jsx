// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"0장","title":"0장 프로토콜 설계 단답 3문제","topic":"프로토콜 설계","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5yckhp20","category":"TLV 포맷","question":"TLV 포맷에서 값 필드에 담긴 데이터의 종류(자료형)를 이진 코드로 표현하는 고정 길이 필드의 이름은? (영문으로)","answers":["Type","타입","형식"],"displayAnswer":"Type","hint":"헤더에 속하는 두 고정 길이 필드 중 데이터의 길이를 나타내지 않는 쪽이다.","explanation":"Type은 값 필드의 데이터 종류를 이진 코드로 표현하는 1바이트 고정 길이 필드이다. [p.16~17]","source":"0장 [p.16~17]","difficulty":"기초"},
  {"id":"umxdb5yclb6eg","category":"UDP 헤더","question":"UDP 헤더의 16비트 필드 4개 중 Source port, Destination port, Checksum을 제외한 나머지 필드의 이름은? (영문으로)","answers":["Length","길이"],"displayAnswer":"Length","hint":"데이터그램의 크기 정보를 담는 필드다.","explanation":"UDP 헤더는 Source port, Destination port, Length, Checksum(각 16비트)으로 구성된다. [p.14]","source":"0장 [p.14]","difficulty":"기초"},
  {"id":"umxdb5ycm79cs","category":"UDP 헤더","question":"바이너리 기반 프로토콜의 예로 제시된 UDP 헤더는 몇 비트 단위로 구성되는가? (숫자만)","answers":["32","32비트","32 비트","32bit"],"displayAnswer":"32","hint":"UDP 헤더 그림에서 가로 한 줄이 나타내는 폭을 떠올린다.","explanation":"UDP 헤더는 32비트 단위로 Source port·Destination port, Length·Checksum이 배치된다. [p.14]","source":"0장 [p.14]","difficulty":"기초"},
];
