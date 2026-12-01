// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"운영체제","exam":"기말고사","unit":"10장","title":"10장 입출력 및 저장장치 OX 20문제","topic":"입출력 및 저장장치","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42j3qhiko1","category":"입출력 장치","question":"USB와 SATA는 여러 비트를 동시에 전송하는 병렬 통신 방식이다.","answer":false,"explanation":"USB와 SATA는 데이터를 한 비트씩 전송하는 직렬 통신 방식이며, 병렬 통신의 대표적인 예는 프린터 포트이다. [p.11]","source":"10장 p.11","difficulty":"기초"},
  {"id":"umx42j3qit3vk","category":"입출력 장치","question":"터치스크린은 입력과 출력을 동시에 수행하는 입출력 겸용 장치에 속한다.","answer":true,"explanation":"터치스크린은 외장 SSD, 사운드카드, 통신 장치 등과 함께 입력과 출력을 모두 수행하는 입출력 겸용 장치이다. [p.4, 7]","source":"10장 p.4, 7","difficulty":"기초"},
  {"id":"umx42j3qj8a18","category":"입출력 버스","question":"입출력 제어기를 활용하는 버스 구조는 시스템 버스와 입출력 버스로 분리된다.","answer":true,"explanation":"입출력 제어기 활용 구조에서는 CPU·메모리·제어기를 잇는 시스템 버스와 제어기·주변장치를 잇는 입출력 버스가 분리된다. [p.14]","source":"10장 p.14","difficulty":"표준"},
  {"id":"umx42j3qk8cee","category":"DMA","question":"투과 모드에서는 DMA 컨트롤러가 시스템 버스를 독점하여 데이터를 전송한다.","answer":false,"explanation":"투과 모드는 CPU가 시스템 버스를 독점하고 CPU가 버스를 사용하지 않을 때만 DMA가 전송하는 방식이며, DMA가 버스를 독점하는 것은 버스트 모드이다. [p.17]","source":"10장 p.17","difficulty":"심화"},
  {"id":"umx42j3qly9t9","category":"DMA","question":"버스트 모드는 전송 속도가 빠르지만 CPU가 메모리 버스를 사용하지 못해 시스템 응답성이 낮아질 수 있다.","answer":true,"explanation":"버스트 모드는 DMA 컨트롤러가 메모리 버스를 독점해 대량 데이터를 한 번에 전송하므로 CPU의 응답성이 떨어질 수 있다. [p.17]","source":"10장 p.17","difficulty":"심화"},
  {"id":"umx42j3qmsf4o","category":"DMA","question":"DMA는 소규모 데이터 전송에서도 CPU 직접 처리보다 항상 효율적이다.","answer":false,"explanation":"DMA는 대용량 데이터 처리에 적합하며, 소규모 데이터 전송에는 비효율적이므로 CPU가 직접 처리하는 것이 더 적합하다. [p.20]","source":"10장 p.20","difficulty":"표준"},
  {"id":"umx42j3qnr8wb","category":"DMA","question":"DMA를 도입하면 DMA 컨트롤러 추가로 인해 하드웨어 복잡성이 증가한다.","answer":true,"explanation":"DMA는 CPU 부하를 줄여주지만 별도의 DMA 컨트롤러가 추가되어 하드웨어 복잡성이 증가하는 단점이 있다. [p.20]","source":"10장 p.20","difficulty":"기초"},
  {"id":"umx42j3qo1rte","category":"DMA","question":"DMA 데이터 전송이 완료되면 CPU가 직접 장치 상태를 확인하여 완료 여부를 파악한다.","answer":false,"explanation":"DMA 전송이 완료되면 DMA 컨트롤러가 CPU에 인터럽트를 보내 작업 완료를 알린다. [p.16]","source":"10장 p.16","difficulty":"표준"},
  {"id":"umx42j3qpehri","category":"인터럽트","question":"시스템 콜은 소프트웨어 인터럽트의 예시이다.","answer":true,"explanation":"시스템 콜과 예외 처리는 소프트웨어 명령어에 의해 내부에서 발생하는 소프트웨어 인터럽트에 해당한다. [p.24]","source":"10장 p.24","difficulty":"기초"},
  {"id":"umx42j3qqi08s","category":"인터럽트","question":"페이지 폴트와 잘못된 연산은 외부 장치의 이벤트로 발생하는 비동기 인터럽트이다.","answer":false,"explanation":"페이지 폴트와 잘못된 연산은 프로그램의 명령어 실행 중에 발생하는 동기 인터럽트이다. [p.24]","source":"10장 p.24","difficulty":"표준"},
  {"id":"umx42j3qr3epr","category":"인터럽트","question":"인터럽트 처리 과정에서는 레지스터 값과 프로그램 카운터 등의 컨텍스트를 저장한 뒤 해당 처리 루틴을 실행한다.","answer":true,"explanation":"인터럽트 신호를 확인한 뒤 현재 작업의 컨텍스트를 저장해야 처리 루틴 실행 후 원래 작업으로 안전하게 복귀할 수 있다. [p.25]","source":"10장 p.25","difficulty":"표준"},
  {"id":"umx42j3qs52mq","category":"인터럽트","question":"인터럽트가 발생하면 어떤 환경에서든 반드시 문맥 교환이 일어난다.","answer":false,"explanation":"단순 처리 루틴 호출이나 커널 모드 처리, 단일 스레드 환경에서는 문맥 교환이 필요하지 않다. [p.26]","source":"10장 p.26","difficulty":"심화"},
  {"id":"umx42j3qtjegv","category":"인터럽트","question":"멀티태스킹 환경에서 중첩 인터럽트가 발생하면 문맥 교환이 필요할 수 있다.","answer":true,"explanation":"멀티태스킹 환경에서 스케줄링이 유발되거나 중첩 인터럽트가 발생한 경우 문맥 교환이 필요하다. [p.26]","source":"10장 p.26","difficulty":"심화"},
  {"id":"umx42j3qu1lt3","category":"보조저장장치","question":"SSD는 쓰기 횟수 제한이 있는 저장장치이다.","answer":true,"explanation":"SSD는 플래시 메모리 기반으로 속도가 빠르고 충격에 강하지만 용량 대비 고가이며 쓰기 횟수 제한이 있다. [p.32]","source":"10장 p.32","difficulty":"기초"},
  {"id":"umx42j3qvtcxk","category":"보조저장장치","question":"광학 디스크의 Pit 영역은 레이저 빛을 부분 산란한다.","answer":true,"explanation":"광학 디스크는 레이저로 데이터를 읽으며 Flat area는 빛을 반사하고 Pit 영역은 빛을 부분 산란한다. [p.33]","source":"10장 p.33","difficulty":"심화"},
  {"id":"umx42j3qwj9ov","category":"HDD 구조 및 기록 방식","question":"HDD의 읽기/쓰기 헤드는 디스크 표면에 직접 접촉한 상태로 데이터를 읽고 쓴다.","answer":false,"explanation":"읽기/쓰기 헤드는 디스크 표면과 접촉하지 않고 미세한 공기 쿠션 위에 떠서 동작한다. [p.39]","source":"10장 p.39","difficulty":"표준"},
  {"id":"umx42j3qxcq1a","category":"HDD 구조 및 기록 방식","question":"실린더는 하나의 디스크 표면에 있는 모든 트랙의 집합을 의미한다.","answer":false,"explanation":"실린더는 여러 개의 원형 디스크에서 같은 트랙 번호를 가진 트랙들의 집합이다. [p.40]","source":"10장 p.40","difficulty":"표준"},
  {"id":"umx42j3qyb86e","category":"HDD 구조 및 기록 방식","question":"등각 속도(CAV) 방식은 모든 트랙에서 데이터 읽기 속도가 동일하다.","answer":false,"explanation":"등각 속도(CAV) 방식은 회전 속도가 일정하므로 안쪽 트랙의 읽기 속도가 느리고 바깥쪽 트랙의 읽기 속도가 빠르다. [p.41]","source":"10장 p.41","difficulty":"심화"},
  {"id":"umx42j3qzv742","category":"HDD 구조 및 기록 방식","question":"동선 속도(CLV) 방식은 HDD와 같은 자기 저장장치에 주로 사용된다.","answer":false,"explanation":"동선 속도(CLV) 방식은 CD-ROM과 같은 광학 저장장치에 쓰이며, HDD는 등각 속도(CAV) 방식을 사용한다. [p.41]","source":"10장 p.41","difficulty":"표준"},
  {"id":"umx42j3r0n3ko","category":"HDD 구조 및 기록 방식","question":"동선 속도(CLV) 방식은 트랙 위치에 따라 회전 속도를 제어하기 어려워 고속 구현이 어렵다.","answer":true,"explanation":"동선 속도(CLV) 방식은 트랙 위치별로 회전 속도를 계속 변경해야 하므로 제어가 까다롭고 고속 구현이 어렵다. [p.41]","source":"10장 p.41","difficulty":"표준"},
];
