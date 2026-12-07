// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"11장","title":"11장 MyBatis OX 9문제","topic":"MyBatis","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4tkp71eh","category":"MyBatis 개요","question":"MyBatis는 XML 기술자뿐 아니라 어노테이션을 사용해서도 Java 객체와 SQL 문을 결합할 수 있다.","answer":true,"explanation":"MyBatis는 XML 기술자(descriptor)나 어노테이션을 사용해 Java 객체와 저장 프로시저 또는 SQL 문을 결합하는 영속성 프레임워크다. [p.3~4]","difficulty":"기초","source":"11장 [p.3~4]"},
  {"id":"umxdb4tkqg8xe","category":"SqlSession","question":"MyBatis에서 commit과 rollback 같은 세션 관리를 담당하는 객체는 SqlSessionFactory이다.","answer":false,"explanation":"세션 관리(commit·rollback)는 SqlSession이 담당하고, SqlSessionFactory는 SqlSession 인스턴스를 제공하는 팩토리 객체다. [p.12]","difficulty":"표준","source":"11장 [p.12]"},
  {"id":"umxdb4tkr49x1","category":"설정 파일","question":"mybatis-config.xml의 <typeAliases>는 매핑된 SQL 문이 있는 매퍼 XML 파일의 경로를 MyBatis에 알리는 요소이다.","answer":false,"explanation":"매퍼 XML 경로를 알리는 요소는 <mappers>이고, <typeAliases>는 전체 패키지 경로가 포함된 클래스명 대신 쓸 짧은 별칭을 지정한다. [p.13~14]","difficulty":"표준","source":"11장 [p.13~14]"},
  {"id":"umxdb4tksvuz7","category":"select 속성","question":"MyBatis <select> 요소의 fetchSize 속성은 초 단위의 응답 대기 시간을 지정한다.","answer":false,"explanation":"fetchSize는 쿼리 실행당 가져올 행의 수이고, 초 단위 응답 대기 시간은 timeout 속성이 지정한다. [p.15]","difficulty":"표준","source":"11장 [p.15]"},
  {"id":"umxdb4tktgdm5","category":"resultMap","question":"resultMap은 <id>, <result> 요소를 사용해 결과 컬럼과 객체 프로퍼티 간의 매핑을 명시적으로 정의한다.","answer":true,"explanation":"resultType이 지정 타입으로 자동 매핑하는 것과 달리, resultMap은 <id>·<result>로 컬럼-프로퍼티 매핑을 명시적으로 정의한다. [p.16]","difficulty":"기초","source":"11장 [p.16]"},
  {"id":"umxdb4tkukpsf","category":"XML 매퍼 사용","question":"XML 매퍼로 데이터를 삽입할 때 session.insert()의 첫 번째 인자로 \"네임스페이스.구문ID\" 형식의 문자열을 넘긴다.","answer":true,"explanation":"XML 매퍼 삽입은 session.insert(\"네임스페이스.구문ID\", 파라미터) 형태로 호출한다. [p.18]","difficulty":"기초","source":"11장 [p.18]"},
  {"id":"umxdb4tkv52k7","category":"커밋·롤백","question":"SqlSession에서 delete를 호출한 뒤 인자 없이 rollback()을 호출하면 롤백이 실행된다.","answer":true,"explanation":"기본 rollback()은 세션에서 변경이 감지될 때만 실행되는데, delete 호출로 세션이 변경된 것으로 표시되므로 롤백이 실행된다. [p.22]","difficulty":"심화","source":"11장 [p.22]"},
  {"id":"umxdb4tkw397y","category":"결과 매핑 어노테이션","question":"MyBatis 어노테이션 매퍼에서 @Results 목록을 구성하는 하위 어노테이션은 @Arg이다.","answer":false,"explanation":"@Results는 @Result 목록으로 구성되는 Setter 기반 매핑이고, @Arg는 생성자 기반 매핑인 @ConstructorArgs의 하위 어노테이션이다. [p.26]","difficulty":"표준","source":"11장 [p.26]"},
  {"id":"umxdb4tkx5a30","category":"@Param","question":"@Param은 매퍼 메서드의 파라미터마다 반드시 지정해야 하는 필수 어노테이션이다.","answer":false,"explanation":"@Param은 파라미터에 이름을 부여해 SQL에서 참조하게 하는 선택적 어노테이션이다. [p.28]","difficulty":"심화","source":"11장 [p.28]"},
];
