// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"11장","title":"11장 디스크 스케줄링 OX 13문제","topic":"디스크 스케줄링","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb6m6iznuu","category":"회전 지연 시간","question":"디스크의 회전 속도(RPM)가 빨라질수록 원하는 섹터가 헤드 아래로 회전해 올 때까지 기다리는 회전 지연 시간은 길어진다.","answer":false,"explanation":"디스크의 회전 속도(RPM)가 빨라질수록 원판이 더 빨리 회전하므로 회전 지연 시간은 감소한다. [p.6]","difficulty":"표준","source":"11장 [p.5, p.6]"},
  {"id":"umxdb6m6j7x3d","category":"선형 vs 평균 탐색 시간","question":"평균 탐색 시간은 헤드가 디스크의 처음부터 끝까지 이동할 때 걸리는 시간이다.","answer":false,"explanation":"처음부터 끝까지 이동하는 시간은 선형 탐색 시간이고, 평균 탐색 시간은 데이터가 저장된 트랙을 찾을 때 평균적으로 걸리는 시간이다. [p.5]","difficulty":"표준","source":"11장 [p.5]"},
  {"id":"umxdb6m6k7emg","category":"디스크 물리 구조","question":"디스크 물리 구조에서 헤드와 액추에이터 암은 트랙 사이를 이동하며 데이터를 읽고 쓰는 역할을 한다.","answer":true,"explanation":"헤드(Head)/액추에이터 암(Actuator Arm)은 트랙 간 이동하며 데이터를 읽고 쓰는 장치이다. [p.9]","difficulty":"기초","source":"11장 [p.9]"},
  {"id":"umxdb6m6l8jeo","category":"임의 vs 연속 섹터 접근","question":"연속된 k개 섹터에 접근할 때는 탐색 시간·회전 지연 시간과 마찬가지로 블록 전송 시간도 1회만 발생한다.","answer":false,"explanation":"연속 접근은 탐색 1회 + 회전 지연 1회 후 k개 블록을 연속 전송하므로 전송 시간은 1블록 전송 × k로 k번 더해진다. [p.11]","difficulty":"심화","source":"11장 [p.11]"},
  {"id":"umxdb6m6m8xuq","category":"접근시간 개선","question":"더 빠른 탐색 알고리즘을 사용하는 것은 디스크 접근시간을 개선하는 방법 중 하나이다.","answer":true,"explanation":"디스크 접근시간 개선 방법은 더 빠른 회전 속도(RPM 증가), 빠른 탐색 알고리즘, 캐시 메모리 세 가지다. [p.8]","difficulty":"기초","source":"11장 [p.8]"},
  {"id":"umxdb6m6ncxpe","category":"FCFS","question":"FCFS는 요청을 도착 순서대로 처리하므로 공정하다는 장점이 있다.","answer":true,"explanation":"FCFS는 구현이 간단하고 공정하지만 비효율적인 헤드 이동이 발생할 수 있다. [p.14, p.17]","difficulty":"기초","source":"11장 [p.14, p.17]"},
  {"id":"umxdb6m6oqe5t","category":"SSTF","question":"SSTF는 디스크 헤드의 이동이 최소화된다는 장점이 있다.","answer":true,"explanation":"SSTF는 현재 헤드에서 탐색 거리가 가장 작은 요청부터 처리해 헤드 이동이 최소화되지만, 특정 요청이 계속 대기할 수 있다. [p.14, p.17]","difficulty":"기초","source":"11장 [p.14, p.17]"},
  {"id":"umxdb6m6pm67w","category":"Block SSTF","question":"Block SSTF는 블록 경계와 관계없이 남은 전체 요청 가운데 현재 헤드에서 가장 가까운 요청을 다음으로 처리한다.","answer":false,"explanation":"Block SSTF는 요청을 블록 단위로 묶은 뒤 그 블록 안에서만 탐색 거리가 작은 요청부터 처리한다. [p.26]","difficulty":"표준","source":"11장 [p.26]"},
  {"id":"umxdb6m6qpc49","category":"SCAN vs C-SCAN","question":"SCAN은 디스크 마지막 트랙에 도달한 뒤 반대 방향으로 이동할 때에도 요청을 처리한다.","answer":true,"explanation":"SCAN은 양방향 모두 이동하며 요청을 서비스하고, 한 방향으로만 서비스하는 것은 C-SCAN이다. [p.15, p.28]","difficulty":"표준","source":"11장 [p.15, p.28]"},
  {"id":"umxdb6m6r4r32","category":"LOOK vs C-LOOK","question":"LOOK은 C-LOOK처럼 한 방향으로만 요청을 서비스한다.","answer":false,"explanation":"LOOK은 SCAN과 유사하게 해당 방향의 마지막 요청까지 간 뒤 즉시 방향을 전환해 반대 방향의 요청도 처리한다. [p.16, p.31]","difficulty":"표준","source":"11장 [p.16, p.31]"},
  {"id":"umxdb6m6sajmc","category":"C-LOOK 단점","question":"C-LOOK은 디스크 끝 트랙까지 가는 불필요한 이동을 제거했으므로, 한 방향 서비스를 마친 뒤 시작점 쪽 첫 요청으로 되돌아가는 이동 시간이 전혀 필요 없다.","answer":false,"explanation":"C-LOOK은 불필요한 이동을 제거하지만 헤드가 시작점 쪽 첫 요청으로 돌아가는 시간이 추가될 수 있다. [p.16, p.17]","difficulty":"심화","source":"11장 [p.16, p.17]"},
  {"id":"umxdb6m6tf72a","category":"N-Step SCAN","question":"N-Step SCAN은 요청이 많은 경우에도 안정적인 성능을 제공한다.","answer":true,"explanation":"N-Step SCAN은 요청을 일정한 크기(N)로 나누어 처리해 요청이 많은 경우에도 안정적인 성능을 제공한다. [p.16]","difficulty":"기초","source":"11장 [p.16]"},
  {"id":"umxdb6m6u4qs0","category":"FSCAN","question":"FSCAN은 현재 요청을 처리하는 도중 새로 도착한 요청도 진행 중인 스캔에 바로 포함해 처리한다.","answer":false,"explanation":"FSCAN은 처리 중 새로 들어온 요청을 다음 스캔 주기에 처리한다. [p.16]","difficulty":"표준","source":"11장 [p.16]"},
];
