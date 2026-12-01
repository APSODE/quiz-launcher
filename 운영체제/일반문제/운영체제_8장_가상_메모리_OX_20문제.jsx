// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"운영체제","exam":"기말고사","unit":"8장","title":"8장 가상 메모리 OX 20문제","topic":"가상 메모리","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42qry8kwyg","category":"가상 메모리","question":"가상 주소는 실제 메모리(RAM) 또는 디스크의 스왑 공간에 매핑된다.","answer":true,"explanation":"가상 메모리에서 가상 주소는 RAM 또는 디스크의 스왑 공간에 매핑된다. [p.5]","difficulty":"기초","source":"8장 [p.5]"},
  {"id":"umx42qry9or0q","category":"스와핑","question":"스왑인(Swap-in)은 메모리의 데이터를 디스크의 스왑 공간으로 옮기는 동작이다.","answer":false,"explanation":"스왑인은 디스크 → 메모리 이동이고, 메모리 → 디스크 이동은 스왑아웃이다. [p.5~6]","difficulty":"표준","source":"8장 [p.5~6]"},
  {"id":"umx42qryanzr3","category":"주소 변환","question":"프로세스가 메모리에 접근할 때 CPU는 물리 주소를 직접 사용한다.","answer":false,"explanation":"CPU는 가상 주소를 사용하고, MMU가 페이지 테이블을 참조해 물리 주소로 변환한다. [p.6]","difficulty":"기초","source":"8장 [p.6]"},
  {"id":"umx42qryb2mnm","category":"가상 메모리 단점","question":"매핑 테이블 관리 및 주소 변환 오버헤드는 가상 메모리의 단점에 해당한다.","answer":true,"explanation":"가상 메모리의 단점은 페이지 폴트 시 성능 저하, 매핑 테이블 관리·주소 변환 오버헤드, 스레싱 발생이다. [p.12]","difficulty":"기초","source":"8장 [p.12]"},
  {"id":"umx42qrycpkz9","category":"스레싱","question":"멀티 프로그래밍 정도를 계속 높이면 CPU 이용률도 계속 상승한다.","answer":false,"explanation":"CPU 이용률은 상승하다가 메모리 부족으로 페이지 폴트가 급증하면 급락하며 스레싱 구간에 진입한다. [p.13]","difficulty":"표준","source":"8장 [p.13]"},
  {"id":"umx42qrydtg3s","category":"프레임 할당","question":"비례 할당은 프로세스 실행 중에 필요한 프레임 변화를 유동적으로 반영한다.","answer":false,"explanation":"비례 할당은 정적 할당이므로 실행 중 필요한 프레임 변화를 반영하지 못한다. [p.14]","difficulty":"표준","source":"8장 [p.14]"},
  {"id":"umx42qrye35su","category":"PFF","question":"PFF에서 페이지 폴트율이 Upper bound를 초과하면 프레임 수를 줄인다.","answer":false,"explanation":"Upper bound를 초과하면 프레임 수를 증가시키고, Lower bound 미만이면 감소시킨다. [p.16]","difficulty":"표준","source":"8장 [p.16]"},
  {"id":"umx42qryfz3sp","category":"프레임 할당","question":"작업 집합 모델은 동적 프레임 할당 방식에 속한다.","answer":true,"explanation":"프레임 할당은 정적 할당(균등·비례)과 동적 할당(작업 집합 모델·페이지 폴트 주기)으로 나뉜다. [p.14~16]","difficulty":"기초","source":"8장 [p.14~16]"},
  {"id":"umx42qryga04m","category":"세그멘테이션-페이징","question":"세그멘테이션-페이징에서는 세그먼트 테이블을 거친 뒤 해당 세그먼트의 페이지 테이블에서 물리 프레임을 찾는다.","answer":true,"explanation":"가상 주소를 세그먼트 번호와 페이지 번호로 나눈 뒤 세그먼트 테이블 → 해당 세그먼트의 페이지 테이블 순으로 물리 프레임을 찾는다. [p.39]","difficulty":"기초","source":"8장 [p.39]"},
  {"id":"umx42qryh6qfv","category":"지역성","question":"LRU 페이지 교체 알고리즘은 공간적 지역성을 활용한다.","answer":false,"explanation":"LRU는 시간적 지역성을 활용하며, 공간적 지역성은 메모리 프리페치와 캐시 라인 설계에 활용된다. [p.20]","difficulty":"표준","source":"8장 [p.20]"},
  {"id":"umx42qryiryv6","category":"지역성","question":"반복문 변수는 시간적 지역성의 예이다.","answer":true,"explanation":"시간적 지역성의 예는 반복문 변수와 자주 호출되는 함수이다. [p.20]","difficulty":"기초","source":"8장 [p.20]"},
  {"id":"umx42qryjyo89","category":"페이징","question":"페이징에서 페이지 크기와 프레임 크기는 같다.","answer":true,"explanation":"페이징에서 가상 메모리의 페이지와 물리 메모리의 프레임은 같은 고정 크기이다. [p.26, 28]","difficulty":"기초","source":"8장 [p.26, 28]"},
  {"id":"umx42qryk4ck1","category":"매핑 테이블","question":"페이지/세그먼트 매핑 테이블의 invalid 표시는 해당 블록이 스왑 공간에 있음을 뜻한다.","answer":true,"explanation":"invalid는 주소 오류가 아니라 해당 블록이 현재 스왑 공간(디스크)에 위치함을 표시한다. [p.28, 35]","difficulty":"표준","source":"8장 [p.28, 35]"},
  {"id":"umx42qrylyng0","category":"역 페이지 테이블","question":"역 페이지 테이블은 크기가 작으므로 주소 변환 속도가 일반 페이지 테이블보다 빠르다.","answer":false,"explanation":"역 페이지 테이블은 크기는 작지만 주소 변환 시 테이블 전체 검색이 필요해 탐색 비용이 증가한다. [p.31]","difficulty":"표준","source":"8장 [p.31]"},
  {"id":"umx42qrymfa8u","category":"역 페이지 테이블","question":"역 페이지 테이블은 프로세스 개수와 상관없이 시스템에 1개만 존재한다.","answer":true,"explanation":"역 페이지 테이블은 시스템에 1개만 존재하므로 매핑 테이블 크기가 작다. [p.31]","difficulty":"기초","source":"8장 [p.31]"},
  {"id":"umx42qrynf2b2","category":"단편화","question":"페이징에서는 마지막 페이지의 여유 공간 낭비 때문에 외부 단편화가 발생한다.","answer":false,"explanation":"마지막 페이지 여유 공간 낭비는 내부 단편화이며, 페이징에는 외부 단편화가 없다. [p.33]","difficulty":"표준","source":"8장 [p.33]"},
  {"id":"umx42qryoemo6","category":"페이지 교체","question":"FIFO 페이지 교체 알고리즘은 가장 오랫동안 사용되지 않은 페이지를 교체한다.","answer":false,"explanation":"FIFO는 가장 먼저 메모리에 들어온 페이지를 교체하고, 가장 오랫동안 사용되지 않은 페이지를 교체하는 것은 LRU이다. [p.10]","difficulty":"표준","source":"8장 [p.10]"},
  {"id":"umx42qryppq5z","category":"매핑 테이블","question":"페이지 및 세그먼트 매핑 테이블은 물리 메모리의 사용자 영역에 저장된다.","answer":false,"explanation":"매핑 테이블은 메모리의 운영체제 영역(시스템 영역)에 위치한다. [p.40]","difficulty":"표준","source":"8장 [p.40]"},
  {"id":"umx42qryqeyar","category":"TLB","question":"TLB는 CPU 내부에 위치한다.","answer":true,"explanation":"TLB는 CPU 내부에 위치해 CPU 캐시 메모리와 유사하게 동작한다. [p.41]","difficulty":"기초","source":"8장 [p.41]"},
  {"id":"umx42qryrzb1r","category":"TLB","question":"TLB miss가 발생하면 TLB 검색 다음 단계로 페이지 테이블에 접근한다.","answer":true,"explanation":"TLB 동작 순서는 TLB 검색 → (miss 시) 페이지 테이블 접근 → 물리 주소 프로세스 접근이다. [p.41]","difficulty":"기초","source":"8장 [p.41]"},
];
