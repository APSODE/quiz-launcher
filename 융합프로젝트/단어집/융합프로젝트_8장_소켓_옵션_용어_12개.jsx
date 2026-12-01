// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"8장","title":"8장 소켓 옵션 용어 12개","topic":"소켓 옵션","uploader":"apsode"};

const TERMS = [
  {"terms":["TCP_NODELAY","TCP NODELAY"],"group":"8장","desc":"TCP의 버퍼링 구조인 Nagle 알고리즘 사용 여부를 제어하는 소켓 옵션"},
  {"terms":["Nagle 알고리즘","Nagle알고리즘","네이글 알고리즘","네이글알고리즘","Nagle"],"group":"8장","desc":"이전 데이터의 ACK를 받기 전까지 작은 데이터를 전송하지 않고 대기했다가, ACK 도착 전에 발생한 작은 데이터를 모아 한 번에 전송하여 전송 효율을 높이는 방식"},
  {"terms":["SO_LINGER","SO LINGER"],"group":"8장","desc":"close() 호출 시 송신버퍼에 남아있는 미전송 데이터의 처리 방법을 결정하는 소켓 옵션"},
  {"terms":["SO_TIMEOUT","SO TIMEOUT"],"group":"8장","desc":"ServerSocket의 accept()나 Socket의 read()에서 연결 요청 또는 데이터 수신을 기다리는 블록 시간을 제한하는 소켓 옵션"},
  {"terms":["SO_SNDBUF","SO SNDBUF"],"group":"8장","desc":"TCP 송신버퍼의 크기를 확인 및 설정하는 소켓 옵션"},
  {"terms":["SO_RCVBUF","SO RCVBUF"],"group":"8장","desc":"TCP 수신버퍼의 크기를 확인 및 설정하는 소켓 옵션"},
  {"terms":["SO_KEEPALIVE","SO KEEPALIVE"],"group":"8장","desc":"일정 시간 동안 데이터 송수신이 없을 때 TCP 연결이 정상적으로 유지되는지 주기적으로 확인하는 소켓 옵션"},
  {"terms":["OOBINLINE","OOB INLINE"],"group":"8장","desc":"TCP에서 단일 바이트를 긴급하게 즉시 전송하는 기능(OOB: Out Of Band)을 제공하는 소켓 옵션"},
  {"terms":["IP_TOS","IP TOS"],"group":"8장","desc":"트래픽의 우선 순위(TOS: Type Of Service)를 결정하는 소켓 옵션"},
  {"terms":["SO_REUSEADDR","SO REUSEADDR"],"group":"8장","desc":"소켓 종료 후 아직 해제되지 않은 로컬 포트의 재사용(다른 소켓의 바인딩)을 허용하는 소켓 옵션"},
  {"terms":["MSL","Maximum Segment Lifetime","MSL(Maximum Segment Lifetime)"],"group":"8장","desc":"TCP 세그먼트의 최대 생존 시간으로, 표준 값은 2분이며 실제 구현은 보통 30초, 1분, 2분 중 하나를 사용함"},
  {"terms":["Active Close","ActiveClose","액티브 클로즈","액티브클로즈"],"group":"8장","desc":"TCP 연결 종료 과정에서 먼저 close()를 요청하는 쪽으로, TIME_WAIT 상태에서 2MSL 동안 대기한 뒤 최종 종료함"},
];
