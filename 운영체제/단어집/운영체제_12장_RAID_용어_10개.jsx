// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"12장","title":"12장 RAID 용어 10개","topic":"RAID","scopeRev":2,"uploader":"apsode"};

const TERMS = [
  {"terms":["RAID","Redundant Array of Independent Disks","Redundant Array of Inexpensive Disks"],"group":"12장_12_일반추가","desc":"여러 개의 물리적 디스크를 하나의 논리적 디스크 배열로 묶어 성능 향상·데이터 보호·가용성을 제공하는 기술"},
  {"terms":["스트라이핑","Striping"],"group":"12장_12_일반추가","desc":"하나의 데이터를 비트·바이트·블록 단위로 나누어 여러 저장 장치에 동시에 분산 저장해 읽기·쓰기 성능을 향상하는 기법"},
  {"terms":["미러링","Mirroring"],"group":"12장_12_일반추가","desc":"동일한 데이터를 여러 저장 장치에 중복 복제하여 데이터의 신뢰성과 가용성을 높이는 기법"},
  {"terms":["패리티","Parity"],"group":"12장_12_일반추가","desc":"디스크 장애 시 오류 검출 및 데이터 복구를 위해 추가 생성해 저장하는 중복 정보"},
  {"terms":["해밍 코드","해밍코드","Hamming Code"],"group":"12장_12_일반추가","desc":"RAID 2에서 비트 단위 스트라이핑 데이터의 오류 정정(ECC)을 위해 사용하는 부호 방식(M+1개 데이터 디스크와 M개 패리티 디스크로 구성)"},
  {"terms":["전용 패리티","전용패리티","Dedicated Parity"],"group":"12장_12_일반추가","desc":"RAID 3·4에서 모든 패리티 정보를 1개의 디스크에 집중 저장하는 방식"},
  {"terms":["분산 패리티","분산패리티","Distributed Parity"],"group":"12장_12_일반추가","desc":"RAID 5에서 1개 디스크 분량의 패리티 블록을 특정 디스크에 고정하지 않고 배열 내 모든 디스크에 순환하며 나누어 저장하는 방식"},
  {"terms":["이중 분산 패리티","이중분산패리티","Double Distributed Parity"],"group":"12장_12_일반추가","desc":"RAID 6에서 2개 디스크 분량의 패리티 정보를 모든 디스크에 나누어 저장해 2개 디스크 동시 고장을 복구하는 방식"},
  {"terms":["중첩 RAID","중첩RAID","Nested RAID"],"group":"12장_12_일반추가","desc":"두 가지 이상의 기본 RAID 레벨을 계층적으로 결합한 구성(RAID 0+1, RAID 1+0, RAID 5+0, RAID 6+0)"},
  {"terms":["고장 허용성","고장허용성","Fault Tolerance"],"group":"12장_12_일반추가","desc":"디스크 장애 발생 시 데이터 손실 없이 정상 동작 및 복구가 가능한 최대 디스크 고장 수"},
];
