// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"9장","title":"9장 JDBC 프로그래밍과 MVC 모델 OX 12문제","topic":"JDBC 프로그래밍과 MVC 모델","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4nehsokc","category":"JDBC 절차","question":"JDBC 프로그래밍 절차의 마지막 단계는 DB 연결 끊기이다.","answer":true,"explanation":"JDBC 절차는 드라이버 로드 → DB 연결 → Statement 생성 → SQL문 전송 → 쿼리 결과 수신 → DB 연결 끊기 순서이다. [p.2]","difficulty":"기초","source":"9장 [p.2]"},
  {"id":"umxdb4neig82z","category":"JDBC 절차","question":"JDBC 프로그래밍 절차에서 SQL문 전송은 Statement 생성보다 먼저 수행된다.","answer":false,"explanation":"Statement를 먼저 생성한 뒤 그 Statement로 SQL문을 전송한다. [p.2]","difficulty":"표준","source":"9장 [p.2]"},
  {"id":"umxdb4nejcvik","category":"DB 연결 URL","question":"MySQL 연결 URL 옵션에서 serverTimezone 관련 엔티티 구분자 에러가 발생하면 & 대신 &amp;를 사용한다.","answer":true,"explanation":"URL 옵션에서 serverTimezone 관련 엔티티 구분자 에러가 나면 구분자 &를 &amp;로 바꿔 쓴다. [p.5]","difficulty":"기초","source":"9장 [p.5]"},
  {"id":"umxdb4nekigv8","category":"DB 연결 URL","question":"MySQL 연결 URL의 serverTimezone=UTC 옵션은 한글 깨짐을 방지하기 위해 사용한다.","answer":false,"explanation":"serverTimezone=UTC는 KST 타임존 미인식 문제 해결용이고, 한글 깨짐 방지는 characterEncoding=utf8 옵션이다. [p.5]","difficulty":"표준","source":"9장 [p.5]"},
  {"id":"umxdb4nel61on","category":"동적 쿼리","question":"Statement로 동적 쿼리를 작성할 때 문자열 + 연산을 사용하면 가독성이 떨어진다.","answer":true,"explanation":"Statement 동적 쿼리를 문자열 + 연산으로 조합하면 가독성이 떨어지고 에러 확률이 높아진다. [p.12]","difficulty":"기초","source":"9장 [p.12]"},
  {"id":"umxdb4nemax4i","category":"ResultSet Type","question":"TYPE_SCROLL_INSENSITIVE를 지정한 ResultSet은 전방으로만 탐색할 수 있다.","answer":false,"explanation":"전방으로만 탐색하는 것은 TYPE_FORWARD_ONLY이고, TYPE_SCROLL_INSENSITIVE는 전·후방 탐색이 모두 가능하다(다른 트랜잭션 변경만 미반영). [p.23]","difficulty":"심화","source":"9장 [p.23]"},
  {"id":"umxdb4nen3rg6","category":"ResultSet 속성","question":"ResultSet의 Concurrency 속성은 커서의 이동 방향을 결정한다.","answer":false,"explanation":"이동 방향과 변경 반영은 Type 속성이 다루고, Concurrency는 읽기 전용/수정 가능 여부를 다룬다. [p.22]","difficulty":"표준","source":"9장 [p.22]"},
  {"id":"umxdb4neow31z","category":"커서 조작","question":"ResultSet의 insertRow() 메서드는 현재 커서 위치의 기존 행을 삭제한다.","answer":false,"explanation":"insertRow()는 현재 커서 위치에 새로운 행을 삽입하는 메서드이다. [p.21]","difficulty":"심화","source":"9장 [p.21]"},
  {"id":"umxdb4nepzsmt","category":"MVC 계층","question":"MVC 아키텍처에서 Viewer는 Service Layer에 속한다.","answer":false,"explanation":"Viewer는 Client, Controller와 함께 Presentation Layer에 속하며, Service Layer는 Service(비즈니스 로직)로 구성된다. [p.28]","difficulty":"표준","source":"9장 [p.28]"},
  {"id":"umxdb4neqlm3q","category":"MVC 데이터 전달","question":"MVC 처리 흐름에서 Service와 DAO 사이에는 DTO로 데이터를 주고받는다.","answer":true,"explanation":"Service ↔ DAO ↔ DB 간과 Controller → Viewer 간에 DTO(Entity)로 데이터를 주고받는다. [p.28]","difficulty":"기초","source":"9장 [p.28]"},
  {"id":"umxdb4nernac1","category":"싱글톤 패턴","question":"싱글톤 패턴을 구현할 때 기본 생성자는 private으로 지정한다.","answer":true,"explanation":"싱글톤 구현 3요소는 기본 생성자 private 지정, 자신과 같은 타입의 static 필드 정의, getInstance() 메서드로 저장된 인스턴스 반환이다. [p.35]","difficulty":"기초","source":"9장 [p.35]"},
  {"id":"umxdb4nes92s5","category":"의존성 주입","question":"의존성 주입 방식에서는 Service 객체가 필요로 하는 DAO 객체를 Service 내부에서 직접 생성한다.","answer":false,"explanation":"의존성 주입은 Service가 DAO를 내부에서 직접 생성하지 않고 생성자 등을 통해 외부에서 전달받는 방식이다. [p.37]","difficulty":"표준","source":"9장 [p.37]"},
];
