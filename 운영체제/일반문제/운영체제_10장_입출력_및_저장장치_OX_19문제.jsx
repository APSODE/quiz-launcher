// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"10장","title":"10장 입출력 및 저장장치 OX 19문제","topic":"입출력 및 저장장치","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb6j3e4mqq","category":"입출력 장치","question":"AGP는 그래픽카드 연결에 쓰이는 인터페이스이다.","answer":true,"explanation":"그래픽카드 인터페이스에는 PCI, AGP(Accelerated Graphic Port), PCI-Express가 있다. [p.8]","source":"10장 [p.8]","difficulty":"기초"},
  {"id":"umxdb6j3ff8si","category":"입출력 장치","question":"웹캠은 출력 장치에 속한다.","answer":false,"explanation":"웹캠은 키보드·마우스·스캐너·마이크·카메라와 함께 입력 장치의 예시이다. [p.4~5]","source":"10장 [p.4~5]","difficulty":"기초"},
  {"id":"umxdb6j3gurvy","category":"입출력 제어","question":"운영체제는 장치 드라이버를 통해 입출력 장치 간 자원 충돌을 방지한다.","answer":true,"explanation":"운영체제는 장치 드라이버로 입출력 장치를 제어하고 자원 충돌을 방지한다. [p.11]","source":"10장 [p.11]","difficulty":"기초"},
  {"id":"umxdb6j3hku6f","category":"입출력 버스","question":"최근 입출력 버스 구조에서 NIC는 키보드·마우스와 같은 저속 장치 쪽으로 분류된다.","answer":false,"explanation":"최근 추세는 HDD·NIC 같은 고속 장치와 키보드·마우스 같은 저속 장치를 분리하며, NIC는 고속 장치 쪽이다. [p.15]","source":"10장 [p.15]","difficulty":"표준"},
  {"id":"umxdb6j3ib7mi","category":"입출력 버스","question":"사우스브릿지는 저속 입출력 장치만 담당한다.","answer":false,"explanation":"사우스브릿지는 PCI·USB·ISA·IDE·BIOS·Legacy 등 고속과 저속 입출력 장치를 함께 담당한다. [p.15]","source":"10장 [p.15]","difficulty":"심화"},
  {"id":"umxdb6j3jrq20","category":"DMA","question":"DMA 방식에서는 CPU 개입이 없으므로 데이터 전송 요청도 CPU를 거치지 않고 DMA 컨트롤러가 스스로 시작한다.","answer":false,"explanation":"DMA는 ① CPU가 DMAC에 전송을 요청한 뒤 ② DMAC가 CPU 개입 없이 직접 전송하고 ③ 완료 시 인터럽트로 알린다. [p.16]","source":"10장 [p.16]","difficulty":"심화"},
  {"id":"umxdb6j3kh2hu","category":"DMA","question":"DMA 방식에서 입출력 장치의 데이터는 CPU를 거쳐 메모리로 전달된다.","answer":false,"explanation":"DMA는 장치와 메모리 사이를 직접 전송하며, 장치↔메모리를 중계하는 것은 DMA를 쓰지 않을 때의 CPU 방식이다. [p.16]","source":"10장 [p.16]","difficulty":"표준"},
  {"id":"umxdb6j3lwyix","category":"DMA 전송 모드","question":"사이클 스틸링 모드에서는 DMA 전송이 진행되는 동안 CPU가 메모리 버스를 전혀 사용할 수 없다.","answer":false,"explanation":"사이클 스틸링 모드는 DMA 컨트롤러와 CPU가 버스를 교대로 사용해 CPU 작업을 병행할 수 있으며, 버스를 독점하는 것은 버스트 모드이다. [p.17]","source":"10장 [p.17]","difficulty":"심화"},
  {"id":"umxdb6j3ml6g3","category":"DMA 전송 모드","question":"DMA 버스트 모드는 CPU 작업에 영향을 주지 않는 전송 방식이다.","answer":false,"explanation":"버스트 모드는 DMA가 버스를 독점해 CPU 응답성이 낮아질 수 있으며, CPU 작업에 영향을 주지 않는 것은 투과 모드이다. [p.17]","source":"10장 [p.17]","difficulty":"심화"},
  {"id":"umxdb6j3nno2a","category":"DMA","question":"DMA는 CPU와 동시에 메모리 버스를 사용할 때 버스 충돌이 생길 수 있다.","answer":true,"explanation":"CPU와 동시 사용 시 메모리 버스 충돌 가능성은 DMA의 단점이다. [p.20]","source":"10장 [p.20]","difficulty":"표준"},
  {"id":"umxdb6j3ozo62","category":"DMA","question":"DMA를 사용하면 CPU의 부하가 감소한다.","answer":true,"explanation":"DMA는 데이터 전송을 DMA 컨트롤러가 전담하므로 CPU 부하가 줄어든다. [p.18]","source":"10장 [p.18]","difficulty":"기초"},
  {"id":"umxdb6j3pq4qh","category":"인터럽트","question":"인터럽트 처리 과정에서 ISR 실행이 끝나면 저장해 둔 컨텍스트를 복원하고 원래 작업으로 복귀한다.","answer":true,"explanation":"인터럽트 처리의 마지막 단계는 ⑤ 컨텍스트 복원 및 복귀이다. [p.25]","source":"10장 [p.25]","difficulty":"기초"},
  {"id":"umxdb6j3q8nm0","category":"보조저장장치","question":"보조저장장치는 기본저장장치에 비해 비용이 비싸다.","answer":false,"explanation":"보조저장장치는 기본저장장치보다 느리지만 비용이 저렴하고 대용량이다. [p.29]","source":"10장 [p.29]","difficulty":"표준"},
  {"id":"umxdb6j3rft2r","category":"보조저장장치","question":"자기테이프(DAT·DLT)는 보조저장장치 매체 분류에서 자기 매체에 속한다.","answer":true,"explanation":"자기 매체에는 HDD, FDD, 자기테이프(DAT·DLT)가 속한다. [p.30]","source":"10장 [p.30]","difficulty":"기초"},
  {"id":"umxdb6j3skb4a","category":"HDD·SSD","question":"SSD는 HDD보다 충격에 약하다.","answer":false,"explanation":"SSD는 충격에 강하고, 기계적 움직임이 있는 HDD가 충격에 취약하다. [p.31~32]","source":"10장 [p.32]","difficulty":"표준"},
  {"id":"umxdb6j3t93ys","category":"광학 디스크","question":"광학 디스크는 스크래치에 민감하다.","answer":true,"explanation":"광학 디스크는 읽기/쓰기 속도가 느리고 용량이 제한적이며 스크래치에 민감하다. [p.33]","source":"10장 [p.33]","difficulty":"기초"},
  {"id":"umxdb6j3uxrbl","category":"광학 디스크","question":"광학 디스크는 기록 매체를 N/S로 자화시켜 데이터를 기록한다.","answer":false,"explanation":"광학 디스크는 레이저로 읽고 기록하며(Pit·Flat area의 빛 반사 차이), N/S 자화로 저장하는 것은 HDD 같은 자기 저장장치이다. [p.31, 33]","source":"10장 [p.33]","difficulty":"표준"},
  {"id":"umxdb6j3va3rd","category":"디스크 기록 방식","question":"동선 속도(CLV) 방식은 낭비 공간 없이 데이터를 균일하게 저장한다.","answer":true,"explanation":"CLV는 데이터 읽기 속도가 동일하고 낭비 공간 없이 균일하게 저장한다. [p.41]","source":"10장 [p.41]","difficulty":"표준"},
  {"id":"umxdb6j3wbt8x","category":"디스크 기록 방식","question":"동선 속도(CLV) 방식은 트랙 위치와 관계없이 디스크 회전 속도를 일정하게 유지한다.","answer":false,"explanation":"CLV는 트랙 위치에 따라 회전 속도를 바꾸며, 회전 속도를 일정하게 유지하는 것은 등각 속도(CAV)이다. [p.41]","source":"10장 [p.41]","difficulty":"심화"},
];
