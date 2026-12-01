// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"16장","title":"16장 Axios 용어 15개","topic":"Axios","uploader":"apsode"};

const TERMS = [
  {"terms":["Axios","액시오스"],"group":"16장","desc":"클라이언트 코드에서 서버에 HTTP 요청을 할 때 가장 많이 사용하는 라이브러리"},
  {"terms":["axios.create()","axios.create"],"group":"16장","desc":"baseURL, timeout 등 공통 설정을 가진 Axios 인스턴스를 생성하는 메서드"},
  {"terms":["baseURL","base URL"],"group":"16장","desc":"모든 API 요청에 공통으로 적용할 서버 주소 설정"},
  {"terms":["timeout","타임아웃"],"group":"16장","desc":"HTTP 요청의 제한 시간 설정(밀리초 단위, 예: 10000 = 10초)"},
  {"terms":["AbortController","Abort Controller"],"group":"16장","desc":"진행 중인 비동기 작업에 취소 신호를 전달하기 위한 JavaScript 내장 API"},
  {"terms":["controller.signal.aborted","signal.aborted"],"group":"16장","desc":"비동기 작업의 취소 여부를 나타내는 불리언(true/false) 속성"},
  {"terms":["Early Return 패턴","Early Return","EarlyReturn","조기 반환 패턴","조기반환 패턴","조기반환패턴","조기 반환","조기반환"],"group":"16장","desc":"로딩·오류·권한 확인 등 화면 전체를 분기할 때 조건에 맞으면 먼저 함수를 빠져나가는 패턴"},
  {"terms":["submitting state","submitting","submitting 상태","submitting상태"],"group":"16장","desc":"서버에 데이터 변경 요청을 보내는 동안 중복 요청을 방지하고 버튼 상태를 관리하기 위한 상태"},
  {"terms":["메서드 축약 표현","메서드축약표현","Method Shorthand Syntax","Method Shorthand"],"group":"16장","desc":"JavaScript 객체 내부에 함수를 정의할 때 function 키워드나 화살표(=>)를 생략하는 문법"},
  {"terms":["Interceptor","인터셉터"],"group":"16장","desc":"HTTP 요청이 서버로 전송되기 전이나 서버의 응답을 받은 후에 공통 작업을 수행하도록 하는 기능"},
  {"terms":["요청 인터셉터","요청인터셉터","Request Interceptor","RequestInterceptor"],"group":"16장","desc":"HTTP 요청이 서버로 전송되기 전에 실행되어 인증 토큰 추가, 로딩 시작 등 공통 작업을 처리하는 기능"},
  {"terms":["응답 인터셉터","응답인터셉터","Response Interceptor","ResponseInterceptor"],"group":"16장","desc":"서버의 응답을 받은 후 실행되어 응답 데이터 처리, 오류 처리, 로딩 종료 등 공통 작업을 처리하는 기능"},
  {"terms":["useSyncExternalStore"],"group":"16장","desc":"외부 상태의 조회와 구독을 React 컴포넌트에 연결하는 React Hook"},
  {"terms":["구독","Subscription"],"group":"16장","desc":"특정 데이터의 변경을 지속적으로 전달받도록 등록하는 것"},
  {"terms":["WeakSet","Weak Set"],"group":"16장","desc":"객체를 약한 참조로 저장해 다른 곳에서 참조하지 않으면 가비지 컬렉션 대상이 되도록 하는 집합"},
];
