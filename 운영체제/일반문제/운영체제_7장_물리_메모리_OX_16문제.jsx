// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"7장","title":"7장 물리 메모리 OX 16문제","topic":"물리 메모리","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb7aw9kdds","category":"메모리 주소 공간","question":"메모리 주소 공간은 프로세스가 접근 가능한 메모리의 논리적 맵이다.","answer":true,"explanation":"주소 공간은 메모리를 관리·접근하기 위한 논리적 구조로, 프로세스가 접근 가능한 메모리의 논리적 맵이다. [p.7~8]","source":"7장 [p.7~8]","difficulty":"기초"},
  {"id":"umxdb7awag7gk","category":"메모리 주소 공간","question":"주소 공간의 크기는 시스템에 설치된 물리 메모리(RAM) 용량에 따라 결정된다.","answer":false,"explanation":"주소 공간의 크기는 CPU 아키텍처에 따라 결정된다(예: 32비트는 최대 2^32개 주소). [p.8]","source":"7장 [p.8]","difficulty":"표준"},
  {"id":"umxdb7awbj545","category":"메모리 주소 공간","question":"함수의 지역 변수는 데이터 세그먼트에 저장된다.","answer":false,"explanation":"데이터 세그먼트에는 정적 변수와 전역 변수가 저장되고, 지역 변수와 복귀 주소는 스택에 저장된다. [p.9]","source":"7장 [p.9]","difficulty":"표준"},
  {"id":"umxdb7awcs3ra","category":"메모리 주소 공간","question":"힙 영역에 동적으로 할당한 메모리는 프로그래머가 직접 해제한다.","answer":true,"explanation":"힙은 `malloc`, `new` 등으로 동적 할당하며 프로그래머가 직접 해제하는 영역이다. [p.9]","source":"7장 [p.9]","difficulty":"기초"},
  {"id":"umxdb7awdjzh0","category":"메모리 주소 공간","question":"스택 영역은 크기 제한 없이 필요한 만큼 늘어날 수 있다.","answer":false,"explanation":"스택은 LIFO 구조로 작동하며 크기가 제한적이다. [p.9]","source":"7장 [p.9]","difficulty":"표준"},
  {"id":"umxdb7awemvd6","category":"물리 주소","question":"물리 주소는 프로세스마다 0번지부터 독립적으로 매겨진다.","answer":false,"explanation":"0번지부터 프로세스마다 독립적으로 쓰는 것은 논리 주소이고, 물리 주소는 시스템 전체에서 고유하다. [p.10~12]","source":"7장 [p.10~12]","difficulty":"표준"},
  {"id":"umxdb7awf5tpc","category":"물리 주소","question":"물리 주소는 MMU의 변환을 거쳐야만 하드웨어가 사용할 수 있다.","answer":false,"explanation":"MMU 변환이 필요한 것은 논리 주소이며, 물리 주소는 변환 없이 하드웨어가 직접 사용한다. [p.10]","source":"7장 [p.10]","difficulty":"표준"},
  {"id":"umxdb7awgss4d","category":"MMU","question":"MMU는 운영체제 커널이 실행하는 소프트웨어 모듈이다.","answer":false,"explanation":"MMU(메모리 관리 장치)는 논리 주소를 물리 주소로 변환하고 메모리 보호 등을 관리하는 하드웨어이다. [p.10, p.13]","source":"7장 [p.10, p.13]","difficulty":"표준"},
  {"id":"umxdb7awhaf1i","category":"MMU","question":"MMU는 주소 변환뿐 아니라 메모리 보호도 관리한다.","answer":true,"explanation":"MMU는 논리 주소를 물리 주소로 변환하고 메모리 보호·캐시 등을 관리하는 하드웨어이다. [p.13]","source":"7장 [p.13]","difficulty":"기초"},
  {"id":"umxdb7awimf25","category":"가상 메모리","question":"가상 메모리는 논리 주소를 활용해 물리 메모리보다 더 큰 메모리 공간을 프로세스에 제공한다.","answer":true,"explanation":"가상 메모리는 논리 주소를 활용해 물리 메모리보다 더 큰 메모리 공간을 프로세스에 제공하는 기술이다. [p.13]","source":"7장 [p.13]","difficulty":"기초"},
  {"id":"umxdb7awjq2mi","category":"단순 메모리 보호","question":"단순 메모리 보호 기법은 동적 메모리 요청에 대응하기 어렵다.","answer":true,"explanation":"단순 메모리 보호 기법은 고정 크기 할당을 쓰므로 동적 메모리 요청 대응이 어렵다는 단점이 있다. [p.18~19]","source":"7장 [p.18~19]","difficulty":"기초"},
  {"id":"umxdb7awkb9fq","category":"메모리 오버레이","question":"메모리 오버레이는 개발자가 프로그램을 직접 분할해야 하는 부담이 있다.","answer":true,"explanation":"오버레이의 단점은 개발자의 분할 작업 부담과 적재/제거로 인한 실행 시간 증가이다. [p.25~26]","source":"7장 [p.25~26]","difficulty":"표준"},
  {"id":"umxdb7awlf2y0","category":"메모리 오버레이","question":"메모리 오버레이를 사용하면 메모리 용량을 초과하는 큰 프로그램도 실행할 수 있다.","answer":true,"explanation":"오버레이는 필요한 부분만 적재하므로 메모리 용량을 초과하는 큰 프로그램을 실행할 수 있게 한다. [p.25~26]","source":"7장 [p.25~26]","difficulty":"기초"},
  {"id":"umxdb7awm0ke4","category":"스왑 영역","question":"스왑 영역은 물리 메모리(RAM)의 일부를 따로 떼어 둔 공간이다.","answer":false,"explanation":"스왑 영역은 RAM 부족 시 사용하지 않는 데이터를 일시적으로 저장하는 디스크(SSD/HDD) 공간이다. [p.29~30]","source":"7장 [p.29~30]","difficulty":"표준"},
  {"id":"umxdb7awnqzgx","category":"스왑 영역","question":"스왑 파일은 스왑 파티션보다 크기 조정이 유연하다.","answer":true,"explanation":"스왑 파티션은 성능이 우수하고, 스왑 파일은 크기 조정이 유연하다는 장점이 있다. [p.32]","source":"7장 [p.32]","difficulty":"표준"},
  {"id":"umxdb7awo5wzs","category":"스래싱","question":"멀티 프로그래밍 정도가 임계점을 넘으면 페이지 폴트가 줄어든다.","answer":false,"explanation":"임계점을 넘으면 메모리 부족으로 페이지 폴트가 증가해 CPU 사용률이 급락하는 스래싱이 발생한다. [p.34]","source":"7장 [p.34]","difficulty":"표준"},
];
