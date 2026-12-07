// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"11장","title":"11장 MyBatis 단답 3문제","topic":"MyBatis","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4uchj423","category":"커밋·롤백","question":"SqlSession의 commit 메서드를 MyBatis 내부 변경 추적 여부와 관계없이 강제로 실행하려면 인자로 넘기는 값은? (영문 소문자)","answers":["true","force=true"],"displayAnswer":"true","hint":"인자 없는 commit()은 세션에서 변경이 감지될 때만 실행된다는 점과 대비해 보자.","explanation":"commit(true)는 변경 추적 여부와 관계없이 강제로 커밋을 실행한다(force=true). [p.22]","difficulty":"표준","source":"11장 [p.22]"},
  {"id":"umxdb4ucitdzu","category":"커밋 전파","question":"MyBatis 커밋 전파 순서 \"SqlSession.commit() → ( ).commit() → JDBC Connection.commit() → DB commit\"에서 괄호에 들어갈 MyBatis 객체 이름은? (영문명)","answers":["Transaction","MyBatis Transaction","MyBatisTransaction"],"displayAnswer":"Transaction","hint":"SqlSession은 JDBC 연결을 직접 다루지 않고, 그 사이에 있는 MyBatis 내부 객체에 커밋 호출을 넘긴다는 전파 구조를 떠올려 보자.","explanation":"커밋은 SqlSession.commit() → MyBatis Transaction.commit() → JDBC Connection.commit() → DB commit 순서로 전파된다. [p.22]","difficulty":"표준","source":"11장 [p.22]"},
  {"id":"umxdb4ucj4bsk","category":"@SelectKey","question":"@SelectKey에서 조회한 새 값을 저장할 파라미터 객체 프로퍼티의 Java 타입을 지정하는 속성명은? (영문명)","answers":["resultType","result type"],"displayAnswer":"resultType","hint":"<select> 구문에서 쿼리 결과를 지정한 Java 객체 타입으로 자동 매핑할 때 쓰는 속성과 이름이 같다.","explanation":"@SelectKey의 주요 속성은 statement, keyProperty, resultType(해당 프로퍼티의 Java 타입), before이다. [p.27]","difficulty":"표준","source":"11장 [p.27]"},
];
