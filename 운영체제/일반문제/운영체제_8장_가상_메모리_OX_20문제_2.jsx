// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"8장","title":"8장 가상 메모리 OX 20문제","topic":"가상 메모리","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb7dzd39d6","category":"가상 메모리 필요성","question":"프로세스 주소 공간의 범위가 물리 메모리 크기를 초과하면 그 내용을 디스크에 저장할 필요가 생긴다.","answer":true,"explanation":"주소 공간이 물리 메모리보다 크면 다 올릴 수 없으므로 일부를 디스크에 저장해야 하며, 이것이 가상 메모리가 필요한 이유이다. [p.4]","source":"8장 [p.4]","difficulty":"기초"},
  {"id":"umxdb7dze4rna","category":"가상 메모리 장점","question":"코드 공유는 가상 메모리의 장점에 해당한다.","answer":true,"explanation":"가상 메모리의 장점은 효율적 메모리 사용, 프로세스 간 독립성, 보안(메모리 격리), 다중 작업 지원, 코드 공유이다. [p.11]","source":"8장 [p.11]","difficulty":"기초"},
  {"id":"umxdb7dzf51nj","category":"가상 메모리 단점","question":"가상 메모리에서 페이지 폴트가 발생하면 디스크 접근이 필요해 성능이 저하된다.","answer":true,"explanation":"페이지 폴트 시 디스크(스왑 공간)에 접근해야 하므로 성능 저하가 가상 메모리의 단점으로 꼽힌다. [p.12]","source":"8장 [p.12]","difficulty":"기초"},
  {"id":"umxdb7dzgaf1m","category":"스레싱 방지","question":"스왑 공간의 효율성을 개선하는 것은 스레싱 방지 방법에 해당한다.","answer":true,"explanation":"스레싱 방지 방법으로 작업 세트 크기 조절과 스왑 공간 효율성 개선이 제시된다. [p.13]","source":"8장 [p.13]","difficulty":"기초"},
  {"id":"umxdb7dzhvlq2","category":"공간적 지역성","question":"코드의 순차적 실행은 공간적 지역성의 예이다.","answer":true,"explanation":"공간적 지역성의 예는 배열의 연속된 요소 접근과 코드의 순차적 실행이다. [p.21]","source":"8장 [p.21]","difficulty":"기초"},
  {"id":"umxdb7dzibx3y","category":"지역성 활용","question":"지역성은 명령어 파이프라이닝에도 활용된다.","answer":true,"explanation":"지역성은 가상 메모리, 캐시 메모리, 압축, 명령어 파이프라이닝 등에 활용된다. [p.19]","source":"8장 [p.19]","difficulty":"기초"},
  {"id":"umxdb7dzjtn21","category":"페이징 장점","question":"페이징은 비연속 메모리 관리가 용이하다.","answer":true,"explanation":"페이징은 외부 단편화가 없고 비연속 메모리 관리가 용이하다는 장점이 있다. [p.33]","source":"8장 [p.33]","difficulty":"기초"},
  {"id":"umxdb7dzk3y1d","category":"일반 vs 역 페이지 테이블","question":"일반(기본) 페이지 테이블은 페이지 번호로 해당 항목을 직접 조회할 수 있다.","answer":true,"explanation":"일반 페이지 테이블은 프로세스마다 1개씩 두고 페이지 번호로 직접 조회하며, 테이블 전체 검색이 필요한 것은 역 페이지 테이블이다. [p.30, 31]","source":"8장 [p.30]","difficulty":"표준"},
  {"id":"umxdb7dzlji4n","category":"TLB","question":"TLB는 지역성 특성을 이용해 메모리 접근 횟수를 줄인다.","answer":true,"explanation":"TLB는 CPU 캐시 메모리와 유사하게 동작하며 지역성 특성으로 메모리 접근 횟수를 줄여 성능을 높인다. [p.41]","source":"8장 [p.41]","difficulty":"기초"},
  {"id":"umxdb7dzmkzec","category":"멀티 태스킹 페이징","question":"멀티 태스킹 환경의 기본 페이징 방식에서 여러 프로세스는 물리 메모리를 공유한다.","answer":true,"explanation":"기본 페이징 방식에서는 프로세스마다 개별 페이지 매핑 테이블이 필요하지만 물리 메모리는 공유한다. [p.30]","source":"8장 [p.30]","difficulty":"표준"},
  {"id":"umxdb7dzntnuv","category":"프레임 할당","question":"프로세스에 프레임을 너무 많이 할당하면 페이지 부재가 빈번히 발생한다.","answer":false,"explanation":"프레임을 너무 적게 할당하면 페이지 부재가 빈번해지고, 너무 많이 할당하면 메모리 낭비가 발생한다. [p.14]","source":"8장 [p.14]","difficulty":"표준"},
  {"id":"umxdb7dzooyed","category":"균등 할당","question":"균등 할당은 프로세스 크기에 비례하여 프레임 수를 정하는 방식이다.","answer":false,"explanation":"균등 할당은 프로세스 크기와 상관없이 모든 프로세스에 같은 수의 프레임을 주며, 크기에 비례해 주는 것은 비례 할당이다. [p.14]","source":"8장 [p.14]","difficulty":"표준"},
  {"id":"umxdb7dzp01vj","category":"Optimal","question":"Optimal 페이지 교체 알고리즘은 과거 접근 기록을 기반으로 교체할 페이지를 고른다.","answer":false,"explanation":"Optimal은 앞으로 가장 오랫동안 사용되지 않을 페이지를 교체하므로 이론상 가장 효율적이지만 실제 구현이 어렵다. [p.10]","source":"8장 [p.10]","difficulty":"표준"},
  {"id":"umxdb7dzqgzw0","category":"스왑 공간","question":"스왑 공간은 RAM에 위치한 가상 메모리의 일부이다.","answer":false,"explanation":"스왑 공간은 디스크에 위치한 가상 메모리의 일부로, RAM이 부족할 때 임시 저장소로 쓰인다. [p.5, 7]","source":"8장 [p.5]","difficulty":"표준"},
  {"id":"umxdb7dzrou3c","category":"시간적 vs 공간적 지역성","question":"자주 호출되는 함수는 공간적 지역성의 대표적인 예이다.","answer":false,"explanation":"자주 호출되는 함수는 반복문 변수와 함께 시간적 지역성의 예이며, 공간적 지역성의 예는 배열의 연속 요소 접근이다. [p.20, 21]","source":"8장 [p.20]","difficulty":"표준"},
  {"id":"umxdb7dzswfui","category":"세그멘테이션","question":"세그멘테이션은 메모리를 고정 크기 블록으로 분할한다.","answer":false,"explanation":"세그멘테이션은 코드·데이터·스택 같은 논리적 단위의 가변 크기 블록으로 분할하며, 고정 크기 블록은 페이징이다. [p.34, 38]","source":"8장 [p.38]","difficulty":"표준"},
  {"id":"umxdb7dzt1b20","category":"페이징 vs 세그멘테이션 목적","question":"페이징의 주된 목적은 프로그램의 논리적 구조를 반영하는 것이다.","answer":false,"explanation":"페이징의 목적은 메모리 관리의 효율성과 단순성이고, 논리적 구조 반영은 세그멘테이션의 목적이다. [p.38]","source":"8장 [p.38]","difficulty":"표준"},
  {"id":"umxdb7dzu7swr","category":"TLB miss vs 페이지 폴트","question":"TLB miss가 발생하면 디스크의 스왑 공간에서 페이지를 불러와야 한다.","answer":false,"explanation":"TLB miss 시에는 메모리에 있는 페이지 테이블에 접근해 물리 주소를 얻으며, 디스크에서 불러와야 하는 것은 페이지가 물리 메모리에 없는 페이지 폴트이다. [p.41, 12]","source":"8장 [p.41]","difficulty":"심화"},
  {"id":"umxdb7dzvvz0a","category":"세그멘테이션 단편화","question":"세그멘테이션에서는 마지막 블록의 남는 공간 때문에 내부 단편화가 발생한다.","answer":false,"explanation":"세그멘테이션은 필요한 크기만큼 가변 블록을 쓰므로 내부 단편화가 없고, 대신 외부 단편화가 발생한다. [p.37]","source":"8장 [p.37]","difficulty":"심화"},
  {"id":"umxdb7dzwzibo","category":"페이징 단편화","question":"페이징은 고정 크기 블록을 사용하므로 단편화가 전혀 발생하지 않는다.","answer":false,"explanation":"페이징은 외부 단편화는 없지만 마지막 페이지의 여유 공간 낭비로 내부 단편화가 발생한다. [p.33]","source":"8장 [p.33]","difficulty":"심화"},
];
