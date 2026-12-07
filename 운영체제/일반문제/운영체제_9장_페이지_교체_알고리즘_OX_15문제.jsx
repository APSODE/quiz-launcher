// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"9장","title":"9장 페이지 교체 알고리즘 OX 15문제","topic":"페이지 교체 알고리즘","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb7h2hu5p6","category":"요구 페이징","question":"요구 페이징의 단점에는 스래싱 발생 가능성이 포함된다.","answer":true,"explanation":"요구 페이징의 단점은 페이지 폴트 오버헤드(디스크 I/O)와 스래싱 발생 가능성이다. [p.6]","source":"9장 [p.6]","difficulty":"기초"},
  {"id":"umxdb7h2iusbk","category":"선 페이징","question":"선 페이징은 요구 페이징에 비해 실행 중 성능을 일관되게 유지하는 장점이 있다.","answer":true,"explanation":"선 페이징은 필요한 페이지를 미리 로드해 두므로 페이지 폴트 감소와 일관된 실행 성능 유지가 장점이다. [p.8]","source":"9장 [p.8]","difficulty":"표준"},
  {"id":"umxdb7h2j1wl3","category":"요구 페이징","question":"요구 페이징은 메모리가 제한적인 환경에 적합하다.","answer":true,"explanation":"요구 페이징은 필요할 때만 로드해 메모리 낭비가 적으므로 메모리가 제한적이고 디스크 접근이 빠른 환경에 적합하다(참조 예측이 가능한 환경은 선 페이징).","source":"9장","difficulty":"표준"},
  {"id":"umxdb7h2k7mbk","category":"수정 비트","question":"수정 비트(Dirty Bit)가 0인 페이지는 교체될 때 디스크 기록이 필요하다.","answer":false,"explanation":"수정 비트가 0이면 페이지가 수정되지 않았다는 뜻이고, 디스크 기록이 필요한 것은 수정 비트가 1인 경우이다. [p.14]","source":"9장 [p.14]","difficulty":"기초"},
  {"id":"umxdb7h2lm1jb","category":"페이지 폴트 원인","question":"물리 메모리에 여유가 충분하면 페이지 폴트는 발생하지 않는다.","answer":false,"explanation":"페이지 폴트 원인에는 물리 메모리 부족뿐 아니라 처음 데이터 참조와 메모리 접근 패턴의 비효율성도 있으므로, 메모리가 넉넉해도 처음 참조하는 페이지에서는 폴트가 발생한다. [p.22]","source":"9장 [p.22]","difficulty":"심화"},
  {"id":"umxdb7h2muo5g","category":"페이지 교체 과정","question":"페이지 교체 과정에서 대상 페이지(Victim Page)는 페이지 테이블을 업데이트한 뒤에 선택된다.","answer":false,"explanation":"페이지 교체는 페이지 폴트 발생 → 교체 필요 확인 → 대상 페이지 선택 → 스와핑 → 페이지 테이블 업데이트 순으로 진행되어, 대상 페이지 선택이 먼저이다. [p.24]","source":"9장 [p.24]","difficulty":"표준"},
  {"id":"umxdb7h2nndoi","category":"페이지 부재 처리","question":"페이지 폴트가 발생하면 프로그램 실행이 멈추고 페이지 부재 처리가 진행된다.","answer":true,"explanation":"페이지 부재 처리 과정에서 페이지 폴트가 발생하면 실행이 멈추고, 스와핑과 PTE 업데이트를 마친 뒤 실행이 재개된다. [p.21]","source":"9장 [p.21]","difficulty":"기초"},
  {"id":"umxdb7h2o7v08","category":"페이지 교체","question":"페이지 폴트가 발생하면 물리 메모리에 빈 공간이 남아 있더라도 항상 기존 페이지 하나를 제거하는 페이지 교체가 수행된다.","answer":false,"explanation":"페이지 교체는 물리 메모리가 가득 차 새 페이지를 적재할 때 기존 페이지 하나를 제거하는 과정이며, 교체 과정에도 '교체 필요 확인' 단계가 있다. [p.23~24]","source":"9장 [p.23~24]","difficulty":"심화"},
  {"id":"umxdb7h2pliw4","category":"스래싱","question":"스래싱이 발생하면 CPU는 대부분의 시간을 실제 작업 수행에 사용한다.","answer":false,"explanation":"스래싱은 페이지 교체가 과도하게 발생해 CPU가 대부분 시간을 페이지 교체에 소비하고 실제 작업은 거의 수행하지 못하는 현상이다. [p.27]","source":"9장 [p.27]","difficulty":"기초"},
  {"id":"umxdb7h2q7xel","category":"알고리즘 분류","question":"NUR 알고리즘은 페이지 교체 알고리즘 유형 분류에서 FIFO 변형 알고리즘으로 분류된다.","answer":false,"explanation":"NUR은 LRU·LFU 등과 함께 최적 근접 알고리즘으로 분류되며, 참조 비트와 수정 비트로 교체 대상을 고른다. [p.29, 45]","source":"9장 [p.29]","difficulty":"표준"},
  {"id":"umxdb7h2runj5","category":"FIFO","question":"FIFO 알고리즘은 오래전에 적재된 페이지가 자주 쓰이는 페이지여도 교체하므로 성능이 저하될 수 있다.","answer":true,"explanation":"FIFO는 적재 순서만 보므로 오래된 자주 쓰는 페이지를 교체할 때 성능 저하가 발생할 수 있다. [p.32]","source":"9장 [p.32]","difficulty":"표준"},
  {"id":"umxdb7h2sk4nk","category":"OPT","question":"OPT 알고리즘에서 교체 후보들의 우선순위가 같으면 FIFO 우선순위 적용 같은 추가 정책이 필요하다.","answer":true,"explanation":"OPT에서 우선순위가 동일한 경우 FIFO 우선순위 적용, 최근 추가 페이지 교체, 임의 교체 등 추가 정책이 필요하다. [p.36]","source":"9장 [p.36]","difficulty":"표준"},
  {"id":"umxdb7h2tumcb","category":"OPT","question":"OPT 알고리즘은 과거에 가장 오랫동안 사용되지 않은 페이지를 교체한다.","answer":false,"explanation":"OPT는 앞으로(미래 기준) 가장 오랫동안 사용하지 않을 페이지를 교체하며, 과거 접근 시간 기준으로 교체하는 것은 LRU이다. [p.25, 36]","source":"9장 [p.25, 36]","difficulty":"표준"},
  {"id":"umxdb7h2upsjo","category":"MFU","question":"MFU 알고리즘은 자주 참조된 페이지일수록 앞으로도 참조될 가능성이 높다고 가정한다.","answer":false,"explanation":"MFU는 자주 참조된 페이지는 앞으로 참조될 가능성이 낮을 수 있다는 가정하에 참조 횟수가 많은 페이지를 교체한다. [p.51]","source":"9장 [p.51]","difficulty":"심화"},
  {"id":"umxdb7h2vo4qm","category":"페이지 폴트 최소화","question":"가상 메모리 설정 최적화는 페이지 폴트를 최소화하는 방법에 해당한다.","answer":true,"explanation":"페이지 폴트 최소화 방법은 충분한 물리 메모리 확보, 메모리 접근 패턴 개선, 운영체제 튜닝(적절한 교체 알고리즘), 가상 메모리 설정 최적화이다. [p.22]","source":"9장 [p.22]","difficulty":"기초"},
];
