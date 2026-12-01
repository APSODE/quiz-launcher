// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"9장","title":"9장 JDBC 프로그래밍과 MVC 모델 용어 13개","topic":"JDBC 프로그래밍과 MVC 모델","uploader":"apsode"};

const TERMS = [
  {"terms":["ResultSet"],"group":"9장","desc":"SELECT 구문으로 DB에서 조회한 레코드 결과를 담는 객체"},
  {"terms":["Statement"],"group":"9장","desc":"SQL문을 데이터베이스에 전송하고 실행하는 데 사용하는 인터페이스(객체)"},
  {"terms":["PreparedStatement"],"group":"9장","desc":"Statement를 상속받아 보완한 인터페이스로, ?(placeholder)를 이용해 런타임에 결정되는 동적 쿼리나 인수가 많은 복잡한 SQL문을 안전하고 빠르게 처리하며 바이너리 데이터 저장을 지원"},
  {"terms":["CallableStatement"],"group":"9장","desc":"PreparedStatement를 상속받는 인터페이스"},
  {"terms":["Placeholder","플레이스홀더"],"group":"9장","desc":"PreparedStatement의 SQL문에서 값이 바인딩될 자리를 표시하는 ? 기호(인덱스는 1부터 시작)"},
  {"terms":["try-with-resources","try with resources"],"group":"9장","desc":"Java 7 이후 권장되는 구문으로, finally 블록 없이도 try (...)에 선언한 자원을 선언의 역순으로 자동 해제"},
  {"terms":["StringBuilder"],"group":"9장","desc":"문자열 조합 시 새로운 String 객체를 매번 생성하는 + 연산의 메모리 낭비를 줄이고 가독성 높게 SQL문을 작성할 때 사용하는 클래스"},
  {"terms":["커서","Cursor"],"group":"9장","desc":"ResultSet의 특정 행을 가리키는 포인터 역할을 하는 요소"},
  {"terms":["DTO","Data Transfer Object","DataTransferObject"],"group":"9장","desc":"여러 데이터를 하나로 묶고 getter와 setter로 조작하는 JavaBean 형태의 클래스"},
  {"terms":["DAO","Data Access Object","DataAccessObject"],"group":"9장","desc":"DB 연결, CRUD(SELECT, INSERT, UPDATE, DELETE) 작업 수행 및 연결 해제를 담당하는 객체"},
  {"terms":["Lombok","롬복"],"group":"9장","desc":"생성자, getter, setter, toString 등 객체 정의 시 자주 쓰이는 코드를 어노테이션 하나로 자동 생성해주는 라이브러리"},
  {"terms":["싱글톤 패턴","싱글톤패턴","싱글톤","Singleton Pattern","Singleton"],"group":"9장","desc":"애플리케이션 내에서 인스턴스가 단 하나만 존재하도록 강제하고 전역적으로 접근·공유할 수 있게 하는 설계 패턴"},
  {"terms":["의존성 주입","의존성주입","Dependency Injection","DI"],"group":"9장","desc":"Service 객체가 필요로 하는 DAO 객체를 내부에서 직접 생성하지 않고 생성자 등을 통해 외부에서 전달받는 방식"},
];
