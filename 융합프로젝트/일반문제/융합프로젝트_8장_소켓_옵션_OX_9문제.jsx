// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"8장","title":"8장 소켓 옵션 OX 9문제","topic":"소켓 옵션","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb5j4n9zlz","category":"ServerSocket 지원 옵션","question":"자바의 ServerSocket 클래스는 SO_KEEPALIVE 옵션을 지원한다.","answer":false,"explanation":"ServerSocket은 SO_TIMEOUT, SO_REUSEADDR, SO_RCVBUF 3가지 옵션만 지원하며 SO_KEEPALIVE는 Socket에서만 지원한다. [p.2]","difficulty":"표준","source":"8장 [p.2]"},
  {"id":"umxdb5j4o8vlq","category":"SO_LINGER","question":"SO_LINGER의 기본 동작(on=false)에서 close()를 호출하면 송신 버퍼에 남은 데이터는 백그라운드로 모두 전송된다.","answer":true,"explanation":"on=false이면 close()가 바로 리턴되고 송신 버퍼 데이터를 백그라운드로 모두 보낸 뒤 TCP 연결을 정상 종료한다. [p.5]","difficulty":"기초","source":"8장 [p.5]"},
  {"id":"umxdb5j4pskvt","category":"SO_LINGER · SO_TIMEOUT 비교","question":"SO_LINGER의 대기 시간은 SO_TIMEOUT과 마찬가지로 밀리초 단위로 지정한다.","answer":false,"explanation":"SO_TIMEOUT은 밀리초 단위이지만 SO_LINGER의 대기 시간은 초 단위(최대 65,535초)이다. [p.6, p.7]","difficulty":"심화","source":"8장 [p.6]"},
  {"id":"umxdb5j4qyn2w","category":"SO_TIMEOUT","question":"SO_TIMEOUT 옵션은 송신버퍼가 가득 차서 write()가 블록되는 시간을 제한한다.","answer":false,"explanation":"SO_TIMEOUT은 ServerSocket의 accept()와 Socket의 read()에서 연결 요청·데이터 수신을 기다리는 블록 시간을 제한한다. [p.2, p.7]","difficulty":"표준","source":"8장 [p.7]"},
  {"id":"umxdb5j4ru4yi","category":"송신버퍼","question":"TCP에서 write()를 호출하면 데이터는 송신버퍼로 복사된 뒤 시스템에 의해 전송된다.","answer":true,"explanation":"write() 호출 시 데이터를 송신버퍼로 복사하고 실제 전송은 시스템이 수행한다. [p.10]","difficulty":"기초","source":"8장 [p.10]"},
  {"id":"umxdb5j4s6rq6","category":"SO_KEEPALIVE","question":"SO_KEEPALIVE를 true로 설정하면 데이터 송수신이 계속 이루어지는 중에도 Keep Alive Probe를 주기적으로 보낸다.","answer":false,"explanation":"Keep Alive Probe는 일정 시간(2시간) 동안 데이터 송수신이 없을 때 전송된다. [p.12~13]","difficulty":"표준","source":"8장 [p.12~13]"},
  {"id":"umxdb5j4t7z2t","category":"SO_REUSEADDR","question":"클라이언트 소켓에서 SO_REUSEADDR 옵션은 connect() 호출 이전에 설정해야 한다.","answer":true,"explanation":"SO_REUSEADDR은 서버는 bind() 호출 이전, 클라이언트는 connect() 호출 이전에 설정해야 한다. [p.17]","difficulty":"표준","source":"8장 [p.17]"},
  {"id":"umxdb5j4ucxgq","category":"Socket 생성자","question":"new Socket(\"example.com\", 8080)처럼 호스트와 포트를 주어 생성한 Socket은 생성과 동시에 서버에 연결된다.","answer":true,"explanation":"이 생성자는 생성과 동시에 connect()까지 수행하므로, 이후 setReuseAddress(true)처럼 connect() 이전에 해야 할 설정은 의미가 없다. [p.19]","difficulty":"표준","source":"8장 [p.19]"},
  {"id":"umxdb5j4v5yme","category":"포트 재사용","question":"SO_REUSEADDR을 설정하지 않아도 소켓을 종료한 직후 같은 로컬 포트에 다른 소켓을 바로 바인딩할 수 있다.","answer":false,"explanation":"소켓 종료 시 로컬 포트가 바로 해제되지 않아 2MSL 동안 재사용할 수 없으며, SO_REUSEADDR이 이 포트의 재사용을 허용한다. [p.16]","difficulty":"표준","source":"8장 [p.16]"},
];
