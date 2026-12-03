// 교체 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"운영체제","exam":"기말고사","unit":"9장","title":"9장 페이지 교체 알고리즘 OX 20문제","topic":"페이지 교체 알고리즘","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42jaohi1wu","category":"요구 페이징","question":"요구 페이징은 초기 상태에서 프로세스의 모든 페이지가 디스크에 저장된 상태로 시작한다.","answer":true,"explanation":"요구 페이징은 모든 페이지가 디스크에 있는 상태에서 시작해 페이지 폴트가 날 때만 적재한다. [p.5]","source":"9장 [p.5]","difficulty":"기초"},
  {"id":"umx42jaoikmgb","category":"요구 페이징","question":"요구 페이징은 선 페이징보다 초기 로드 시간이 느리다.","answer":false,"explanation":"요구 페이징은 필요할 때만 로드하므로 초기화가 빠르고, 초기 로드가 느린 쪽은 선 페이징이다. [p.6]","source":"9장 [p.6]","difficulty":"표준"},
  {"id":"umx42jaojl7fg","category":"선 페이징","question":"선 페이징의 단점 중 하나는 미사용 페이지 적재에 따른 메모리 낭비이다.","answer":true,"explanation":"선 페이징은 미리 예측해 적재하므로 쓰지 않는 페이지까지 올라와 메모리가 낭비될 수 있다. [p.8]","source":"9장 [p.8]","difficulty":"기초"},
  {"id":"umx42jaokp6da","category":"하이브리드 페이징","question":"현대 운영체제는 초기 실행 시 요구 페이징, 실행 중에는 선 페이징을 결합해 사용한다.","answer":false,"explanation":"하이브리드 페이징은 초기 실행 시 선 페이징, 실행 중 요구 페이징을 결합한 방식으로 순서가 반대다. [p.10]","source":"9장 [p.10]","difficulty":"심화"},
  {"id":"umx42jaoldwz9","category":"PTE 비트","question":"유효 비트(Valid Bit)가 0이면 해당 페이지는 물리 메모리에 존재한다.","answer":false,"explanation":"유효 비트가 0이면 페이지가 스왑 공간에 있어 페이지 폴트가 발생하며, 1일 때 메모리에 존재한다. [p.14]","source":"9장 [p.14]","difficulty":"표준"},
  {"id":"umx42jaomzqqr","category":"PTE 역할","question":"페이지 테이블 엔트리(PTE)의 역할에는 메모리 보호가 포함된다.","answer":true,"explanation":"PTE의 역할은 주소 변환, 페이지 상태 관리, 메모리 보호, 캐시 관리 4가지이다. [p.17]","source":"9장 [p.17]","difficulty":"기초"},
  {"id":"umx42jaonlqag","category":"PTE 관리 기법","question":"역페이지 테이블은 물리적 프레임 중심으로 페이지 정보를 관리하여 메모리 사용량을 절감한다.","answer":true,"explanation":"역페이지 테이블은 물리 프레임 중심 관리로 메모리를 절감하고, 다단계 페이지 테이블은 계층 구조로 테이블 크기를 줄인다. [p.18]","source":"9장 [p.18]","difficulty":"기초"},
  {"id":"umx42jaoo8urc","category":"PTE 관리 기법","question":"TLB는 PTE를 캐싱하여 주소 변환 속도를 높이는 소프트웨어 자료구조이다.","answer":false,"explanation":"TLB는 PTE를 캐싱해 주소 변환 속도를 높이는 하드웨어 지원 캐시이다. [p.18]","source":"9장 [p.18]","difficulty":"표준"},
  {"id":"umx42jaopawvt","category":"페이지 부재 처리","question":"요청한 페이지가 물리 메모리에 없어 이를 처리하는 과정에서 PTE 업데이트는 스와핑보다 먼저 수행된다.","answer":false,"explanation":"처리 과정은 페이지 폴트 발생(실행 멈춤) → 스와핑 → PTE 업데이트 → 실행 재개 순으로, PTE 업데이트는 스와핑 뒤에 한다. [p.21]","source":"9장 [p.21]","difficulty":"표준"},
  {"id":"umx42jaoq89nq","category":"페이지 교체 문제점","question":"페이지 교체로 인한 문제점에는 디스크 I/O 과부하가 포함된다.","answer":true,"explanation":"페이지 교체로 인한 문제점은 스래싱과 디스크 I/O 과부하이다. [p.27]","source":"9장 [p.27]","difficulty":"기초"},
  {"id":"umx42jaoruan7","category":"알고리즘 분류","question":"2차 기회 알고리즘과 Clock 알고리즘은 FIFO 변형 알고리즘으로 분류된다.","answer":true,"explanation":"알고리즘 유형 분류에서 2차 기회와 Clock은 FIFO 변형(동시에 최적 근접)으로 분류된다. [p.29]","source":"9장 [p.29]","difficulty":"표준"},
  {"id":"umx42jaosygk3","category":"LRU · LFU","question":"LRU와 LFU는 과거 접근 패턴을 기반으로 동작하지만, 하드웨어 구현이 어렵고 과거 기록 관리 오버헤드가 발생한다.","answer":true,"explanation":"LRU와 LFU는 과거 접근 패턴을 활용해 현실적이고 효율적이지만, 하드웨어 구현이 어렵고 과거 기록 관리 오버헤드가 단점이다. [p.40, 43]","source":"9장 [p.40, 43]","difficulty":"기초"},
  {"id":"umx42jaotj1a9","category":"FIFO","question":"FIFO 알고리즘에서는 프레임 수가 늘어나도 페이지 폴트가 오히려 증가할 수 있다.","answer":true,"explanation":"FIFO에서는 벨라디 이상현상으로 프레임을 늘려도 페이지 폴트가 증가할 수 있다. [p.32, p.35]","source":"9장 [p.32]","difficulty":"표준"},
  {"id":"umx42jaoue9k5","category":"OPT","question":"OPT 알고리즘은 성능이 가장 좋아 실제 운영체제에서 표준으로 구현된다.","answer":false,"explanation":"OPT는 이론적 최적이지만 미래 요청 예측이 어려워 실제 구현이 어렵다. [p.36]","source":"9장 [p.36]","difficulty":"표준"},
  {"id":"umx42jaovkb2q","category":"LRU","question":"LRU는 참조 횟수가 가장 적은 페이지를 교체한다.","answer":false,"explanation":"LRU는 접근 시간 기준(가장 오랫동안 사용되지 않은 페이지)으로 교체하며, 참조 횟수 기준은 LFU이다. [p.26, p.39]","source":"9장 [p.26]","difficulty":"표준"},
  {"id":"umx42jaowzcx6","category":"LRU","question":"LRU는 카운터나 참조 비트를 활용하여 구현할 수 있다.","answer":true,"explanation":"LRU는 카운터나 참조 비트를 활용해 구현할 수 있다. [p.40]","source":"9장 [p.40]","difficulty":"기초"},
  {"id":"umx42jaoxiyte","category":"NUR","question":"NUR에서 (참조 비트, 수정 비트)가 (1, 0)인 페이지는 (0, 1)인 페이지보다 먼저 교체된다.","answer":false,"explanation":"NUR 교체 우선순위는 (0, 0) → (0, 1) → (1, 0) → (1, 1) 순이라 (0, 1)이 먼저 교체된다. [p.45]","source":"9장 [p.45]","difficulty":"표준"},
  {"id":"umx42jaoyqwgy","category":"Clock","question":"Clock 알고리즘은 교체 위치의 참조 비트가 1이면 0으로 바꾼 뒤 다음 프레임으로 이동한다.","answer":true,"explanation":"Clock은 참조 비트가 0인 페이지를 교체하고, 1이면 0으로 바꾼 뒤 다음 프레임으로 교체 위치를 옮긴다. [p.49]","source":"9장 [p.49]","difficulty":"표준"},
  {"id":"umx42jaoz6jhh","category":"Clock","question":"Clock 알고리즘은 LRU 수준의 최적화를 달성한다.","answer":false,"explanation":"Clock은 하드웨어 비용이 낮지만 LRU 수준의 최적화는 어렵다. [p.49]","source":"9장 [p.49]","difficulty":"표준"},
  {"id":"umx768fr5chs0","category":"2차 기회 · Clock","question":"2차 기회(Second Chance) 알고리즘은 원형 큐와 참조 비트를 사용해 참조 비트가 0인 페이지를 찾아 교체한다.","answer":false,"explanation":"원형 큐와 참조 비트를 순회하며 참조 비트가 0인 페이지를 교체하는 것은 Clock 알고리즘이며, 2차 기회 알고리즘은 FIFO 방식에서 페이지 접근에 성공(Hit)하면 큐의 제일 뒤로 이동시킨다. [p.46~49]","difficulty":"표준","source":"9장 [p.46~49]"},
];
