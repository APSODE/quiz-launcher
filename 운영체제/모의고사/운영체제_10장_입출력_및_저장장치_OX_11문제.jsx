// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"10장","title":"10장 입출력 및 저장장치 OX 11문제","topic":"입출력 및 저장장치","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb6kmyafq1","category":"DMA 전송 모드","question":"CPU 작업에 영향을 주지 않는 것이 최우선이고 전송 속도는 느려도 되는 상황이라면 DMA 전송 방식으로 버스트 모드가 가장 알맞다.","answer":false,"explanation":"버스트 모드는 DMA 컨트롤러가 버스를 독점해 CPU 응답성이 낮아질 수 있으며, CPU 작업에 영향을 주지 않는 대신 느린 방식은 투과 모드이다. [p.17]","source":"10장 [p.17]","difficulty":"표준"},
  {"id":"umxdb6kmzw0mn","category":"DMA 전송 모드","question":"DMA 전송이 진행되는 동안에도 CPU 작업을 병행해야 한다면, CPU와 DMA 컨트롤러가 시스템 버스를 번갈아 쓰는 사이클 스틸링 모드를 쓸 수 있다.","answer":true,"explanation":"사이클 스틸링 모드는 DMA 컨트롤러와 CPU가 버스를 교대로 사용해 CPU 작업을 병행할 수 있다(대신 버스트 모드보다 느리다). [p.17]","source":"10장 [p.17]","difficulty":"표준"},
  {"id":"umxdb6kn0dber","category":"DMA vs CPU","question":"DMA를 쓰지 않고 CPU가 데이터 전송을 맡으면, CPU가 입출력 장치와 메모리 사이에서 데이터를 중계한다.","answer":true,"explanation":"DMA는 장치↔메모리를 직접 전송하지만, CPU는 장치↔메모리 사이를 중계하므로 전송에 시간을 소모한다.","source":"10장","difficulty":"표준"},
  {"id":"umxdb6kn1uc1t","category":"보조저장장치","question":"보조저장장치는 기본저장장치보다 데이터 접근 속도가 빠르다.","answer":false,"explanation":"보조저장장치는 비휘발성·대용량·저렴하지만 기본저장장치에 비해 속도가 느리다. [p.29]","source":"10장 [p.29]","difficulty":"표준"},
  {"id":"umxdb6kn2cpng","category":"플래시 메모리 장치","question":"USB 드라이브·SD 카드 같은 플래시 메모리 장치는 빠른 읽기/쓰기 속도를 제공한다.","answer":true,"explanation":"플래시 메모리 장치는 소형 휴대용으로 수 GB~1TB 이상 용량과 빠른 읽기/쓰기 속도를 제공한다. [p.34]","source":"10장 [p.34]","difficulty":"기초"},
  {"id":"umxdb6kn3g5pj","category":"입출력 장치 분류","question":"프로젝터는 입출력 겸용 장치에 속한다.","answer":false,"explanation":"프로젝터는 모니터·프린터·스피커와 함께 출력 장치 예시이며, 입출력 겸용 장치는 저장장치·사운드카드·통신 장치·터치스크린 등이다. [p.4, 6]","source":"10장 [p.4, 6]","difficulty":"기초"},
  {"id":"umxdb6kn4ls4v","category":"입출력 버스 구조","question":"CPU·주기억장치·보조기억장치·입출력장치가 하나의 버스에 연결된 초기 입출력 버스 구조에서는 입출력 제어기가 인터럽트와 버퍼링을 맡았다.","answer":false,"explanation":"초기 구조는 CPU가 직접 장치에서 데이터를 가져오는 폴링 기법을 썼고, 제어기가 인터럽트·버퍼링을 수행하는 것은 시스템 버스와 입출력 버스를 분리한 제어기 활용 구조이다. [p.13~14]","source":"10장 [p.13~14]","difficulty":"표준"},
  {"id":"umxdb6kn5q2vj","category":"HDD 구조","question":"HDD는 여러 장의 플래터가 쌓여 있는 구조이다.","answer":true,"explanation":"HDD 플래터는 여러 개가 쌓여 있으며 각 플래터의 양면에 데이터를 기록할 수 있다. [p.40]","source":"10장 [p.40]","difficulty":"기초"},
  {"id":"umxdb6kn6jvml","category":"NAS vs 클라우드 스토리지","question":"NAS는 인터넷을 통해 원격 서버에 데이터를 저장하는 방식을 말한다.","answer":false,"explanation":"NAS는 네트워크를 통해 여러 사용자가 접근하는 저장장치이고, 인터넷을 통해 원격 서버에 저장하는 방식은 클라우드 스토리지이다. [p.35]","source":"10장 [p.35]","difficulty":"표준"},
  {"id":"umxdb6kn760mj","category":"SSD","question":"SSD는 소음 없이 동작한다.","answer":true,"explanation":"SSD는 플래시 메모리 기반이라 HDD보다 빠르고 충격에 강하며 무소음이다. [p.32]","source":"10장 [p.32]","difficulty":"기초"},
  {"id":"umxdb6kn8bqt5","category":"HDD 장단점","question":"HDD는 기계적 부품을 쓰기 때문에 부품 마모가 단점으로 꼽힌다.","answer":true,"explanation":"HDD의 단점은 SSD 대비 느린 속도, 기계적 부품의 충격 취약 및 마모, 소음 발생이다. [p.42]","source":"10장 [p.42]","difficulty":"기초"},
];
