// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"10장","title":"10장 트랜잭션 관리와 DB 설계 기초 OX 10문제","topic":"트랜잭션 관리와 DB 설계 기초","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4qhlyn9e","category":"트랜잭션 처리 방식","question":"여러 DAO 작업을 묶을 필요가 없는 단순 CRUD 작업은 JDBC의 기본 자동 커밋으로 처리된다.","answer":true,"explanation":"단순 CRUD는 DAO가 DataSource에서 Connection을 직접 얻어 처리하며, 트랜잭션은 기본 자동 커밋으로 제어된다. [p.2, p.5]","source":"10장 [p.5]","difficulty":"표준"},
  {"id":"umxdb4qhmon96","category":"인조키","question":"인조키(Surrogate Key)는 회원 이메일처럼 비즈니스적 의미를 가진 속성 값으로 만든 기본 키이다.","answer":false,"explanation":"인조키는 비즈니스 속성이 아니라 1부터 자동으로 증가하는 숫자(AUTO_INCREMENT, 시퀀스)로 생성하는 기본 키다. [p.16]","source":"10장 [p.16]","difficulty":"표준"},
  {"id":"umxdb4qhn2txf","category":"식별·비식별 관계","question":"비식별 관계에서 부모 테이블로부터 받은 키는 자식 테이블 기본 키(PK)의 일부로 사용된다.","answer":false,"explanation":"비식별 관계에서는 부모의 기본 키를 외래 키로 두되 일반 속성으로 취급하며, 자신의 PK로 쓰는 것은 식별 관계다. [p.17]","source":"10장 [p.17]","difficulty":"심화"},
  {"id":"umxdb4qhorpvs","category":"명시적 트랜잭션 제어","question":"JDBC에서 setAutoCommit(false)로 자동 커밋을 끈 상태에서는 commit()을 호출해야 변경 사항이 DB에 반영된다.","answer":true,"explanation":"자동 커밋을 끄면 SQL이 즉시 커밋되지 않으므로 작업 완료 시 conn.commit()을 호출해 반영한다. [p.2]","source":"10장 [p.2]","difficulty":"기초"},
  {"id":"umxdb4qhpetdf","category":"일대일 관계","question":"일대일(1:1) 관계에서 주 테이블은 두 테이블 중 저장된 레코드 수가 더 많은 테이블을 뜻한다.","answer":false,"explanation":"주 테이블은 레코드 수가 아니라 비즈니스 로직상 상대적으로 더 많이 조회되는 테이블이다. [p.20]","source":"10장 [p.20]","difficulty":"심화"},
  {"id":"umxdb4qhqkhoz","category":"서비스 계층 트랜잭션","question":"여러 DAO 작업을 하나의 트랜잭션으로 묶을 때, 자동 커밋을 끄는 setAutoCommit(false) 호출은 각 DAO 메소드 안에서 수행한다.","answer":false,"explanation":"여러 DAO 작업을 묶을 때는 Service에서 setAutoCommit(false)를 호출하고 commit/rollback도 Service에서 수행한다. [p.5, p.10]","source":"10장 [p.5, p.10]","difficulty":"표준"},
  {"id":"umxdb4qhr2fy7","category":"관계 결정","question":"팀과 선수 테이블의 관계 유형은 선수가 하나의 팀에만 소속될 수 있는지 여부에 따라 달라진다.","answer":true,"explanation":"한 팀에만 소속되면 일대다(1:N), 여러 팀에 소속될 수 있으면 다대다(N:M)로 중간 테이블을 둔다. [p.21]","source":"10장 [p.21]","difficulty":"표준"},
  {"id":"umxdb4qhsr7v7","category":"다대다 관계","question":"상품과 주문처럼 다대다(N:M) 관계인 두 테이블은 한쪽 테이블에 외래 키 하나를 두는 것만으로 관계를 표현한다.","answer":false,"explanation":"다대다 관계는 한쪽 외래 키만으로 표현하지 않고 중간 테이블을 생성해 표현한다. [p.18~19]","source":"10장 [p.18~19]","difficulty":"표준"},
  {"id":"umxdb4qhtejg8","category":"파일 저장","question":"파일을 DB 테이블에 직접 저장하는 방식에서는 파일을 이진 데이터로 테이블 컬럼에 담는다.","answer":true,"explanation":"DB에 직접 저장할 때는 MySQL BLOB(LONGBLOB) 컬럼에 파일의 이진 데이터를 저장한다. [p.25, p.26]","source":"10장 [p.26]","difficulty":"기초"},
  {"id":"umxdb4qhukicx","category":"파일 저장","question":"서버에 파일을 저장하는 실무적 방식에서는 DB 테이블에 파일의 이진 데이터도 함께 저장한다.","answer":false,"explanation":"실무적 접근 방식은 파일을 서버에 저장하고 DB에는 경로 문자열만 기록한다. [p.25]","source":"10장 [p.25]","difficulty":"표준"},
];
