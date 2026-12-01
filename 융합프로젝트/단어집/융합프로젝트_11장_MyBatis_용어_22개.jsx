// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"11장","title":"11장 MyBatis 용어 22개","topic":"MyBatis","uploader":"apsode"};

const TERMS = [
  {"terms":["MyBatis","마이바티스"],"group":"11장","desc":"XML 기술자(descriptor)나 어노테이션을 사용해 Java 객체와 저장 프로시저 또는 SQL 문을 결합하는 Java 기반 영속성 프레임워크(SQL 매퍼)"},
  {"terms":["Hibernate","하이버네이트"],"group":"11장","desc":"Java 프로그래밍 언어를 위한 객체 관계 매핑(ORM) 프레임워크"},
  {"terms":["Spring Data JPA","SpringDataJPA","스프링 데이터 JPA"],"group":"11장","desc":"JPA 기반 리포지토리를 구현하는 데 사용되며, Spring 생태계의 일부로 JPA 기반 데이터 접근 계층을 강화 지원하는 프레임워크"},
  {"terms":["EclipseLink","이클립스링크"],"group":"11장","desc":"관계형, XML, 데이터베이스 웹 서비스를 다루는 포괄적 오픈소스 Java 영속성 솔루션"},
  {"terms":["Apache OpenJPA","OpenJPA","ApacheOpenJPA"],"group":"11장","desc":"독립 실행형 POJO 영속성 계층으로 사용하거나 Java EE 호환 컨테이너에 통합할 수 있는 영속성 프레임워크"},
  {"terms":["Apache Torque","Torque","ApacheTorque"],"group":"11장","desc":"ORM을 사용해 관계형 데이터베이스의 데이터를 접근·조작하게 해주는 프레임워크"},
  {"terms":["스태틱 블록","스태틱블록","static block","static 블록"],"group":"11장","desc":"클래스가 로딩되고 클래스 변수가 준비된 후 자동으로 실행되며 주로 클래스 변수 초기화에 사용되는 블록"},
  {"terms":["SqlSession"],"group":"11장","desc":"SQL 명령 실행에 필요한 모든 메서드를 포함하며 commit과 rollback 같은 세션 관리를 담당하는 객체"},
  {"terms":["SqlSessionFactory"],"group":"11장","desc":"SqlSession 인스턴스를 제공하는 팩토리 객체"},
  {"terms":["SqlSessionFactoryBuilder"],"group":"11장","desc":"XML 설정 파일 또는 Configuration 클래스로부터 SqlSessionFactory 인스턴스를 생성하는 빌더 객체"},
  {"terms":["<typeAliases>","typeAliases"],"group":"11장","desc":"전체 패키지 경로가 포함된 클래스명(fully qualified classname)의 반복 입력을 줄이기 위해 짧은 별칭을 지정하는 설정 요소"},
  {"terms":["<mappers>","mappers"],"group":"11장","desc":"매핑된 SQL 문이 위치한 매퍼 XML 파일의 경로를 MyBatis에 알리는 설정 요소"},
  {"terms":["resultType"],"group":"11장","desc":"쿼리 결과를 지정된 Java 객체 타입으로 자동 매핑하는 <select> 속성"},
  {"terms":["resultMap"],"group":"11장","desc":"쿼리 결과 컬럼과 객체 프로퍼티 간의 매핑을 명시적으로 정의하는 요소 및 <select> 속성"},
  {"terms":["Mapper 인터페이스","Mapper인터페이스","매퍼 인터페이스","매퍼인터페이스","Mapper interface"],"group":"11장","desc":"SqlSession 메서드와 매칭되는 메서드 정의를 가진 Java 인터페이스로, XML 기반 매퍼 대신 매핑된 SQL 문을 실행하는 방식"},
  {"terms":["@Result","Result"],"group":"11장","desc":"컬럼과 프로퍼티(필드) 간의 단일 결과 매핑을 정의하는 Setter 기반 매핑 어노테이션"},
  {"terms":["@Results","Results"],"group":"11장","desc":"컬럼과 프로퍼티(필드) 간의 단일 결과 매핑(@Result) 목록을 정의하는 Setter 기반 매핑 어노테이션"},
  {"terms":["@ConstructorArgs","ConstructorArgs"],"group":"11장","desc":"결과 객체의 생성자에 전달할 결과 그룹(@Arg)을 수집하는 생성자 기반 매핑 어노테이션"},
  {"terms":["@SelectKey","SelectKey"],"group":"11장","desc":"insert 또는 update 전후에 SQL 문을 실행해 값을 조회하고 파라미터 객체의 프로퍼티에 저장해 재사용하는 어노테이션"},
  {"terms":["@ResultMap","ResultMap"],"group":"11장","desc":"기존에 정의된 @Results를 재사용해 코드 중복을 피하는 어노테이션으로, 함께 지정된 @Results나 @ConstructorArgs를 덮어씀"},
  {"terms":["@Param","Param"],"group":"11장","desc":"선택적 어노테이션으로, 파라미터에 지정된 이름을 부여해 SQL 내에서 참조할 수 있게 하며 네이밍 컨벤션 차이를 해결함"},
  {"terms":["@SelectProvider","SelectProvider","*Provider"],"group":"11장","desc":"동적 SQL(Dynamic SQL) 생성을 위해 SQL 문자열 생성기 클래스(type)와 메서드(method)를 지정하는 어노테이션"},
];
