// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"19장","title":"19장 로그인처리 용어 24개","topic":"로그인처리","scopeRev":2,"uploader":"apsode"};

const TERMS = [
  {"terms":["무상태","Stateless"],"group":"19장_19_일반추가","desc":"클라이언트의 각 요청이 이전 요청과 무관하게 매번 새롭게 처리되는 HTTP 프로토콜의 특성"},
  {"terms":["인증","Authentication"],"group":"19장_19_일반추가","desc":"서비스를 사용하는 사람이 본인이 맞는지 확인하는 과정으로, 로그인은 이 과정의 한 방법"},
  {"terms":["쿠키","Cookie"],"group":"19장_19_일반추가","desc":"웹 서버가 생성해 전송하고 웹 브라우저가 key-value 형태로 보관하며 요청 시 헤더에 자동 첨부하는 데이터"},
  {"terms":["세션","Session"],"group":"19장_19_일반추가","desc":"중요 정보를 서버의 전용 저장소에 저장하고 추정 불가능한 임의의 ID만 쿠키로 주고받아 상태를 유지하는 방식"},
  {"terms":["CORS","Cross-Origin Resource Sharing"],"group":"19장_19_일반추가","desc":"다른 도메인·프로토콜·포트에 있는 리소스를 요청하는 교차 출처 HTTP 요청 방식 및 서버 허용 정책"},
  {"terms":["세션 객체","세션객체","req.session"],"group":"19장_19_일반추가","desc":"서버가 특정 클라이언트의 상태 정보를 유지하기 위해 생성하고 관리하는 객체"},
  {"terms":["기본 관리 데이터","기본관리데이터"],"group":"19장_19_일반추가","desc":"세션 ID 쿠키의 유효기간·보안 정책 등 express-session 미들웨어가 로그인 여부와 무관하게 자동 생성하는 정보"},
  {"terms":["애플리케이션 데이터","애플리케이션데이터"],"group":"19장_19_일반추가","desc":"사용자 인증 정보(userId), 장바구니, 언어 설정 등 서비스 로직을 위해 req.session에 저장하는 정보"},
  {"terms":["name"],"group":"19장_19_일반추가","desc":"세션 ID를 저장하는 쿠키의 이름을 지정하는 express-session 옵션"},
  {"terms":["secret"],"group":"19장_19_일반추가","desc":"세션 ID 쿠키의 서명에 사용하여 쿠키 위변조를 방지하는 express-session의 비밀키 옵션"},
  {"terms":["saveUninitialized"],"group":"19장_19_일반추가","desc":"애플리케이션 데이터가 없는 새 세션을 세션 저장소에 저장하고 쿠키를 발급할지 결정하는 옵션 (권장값 false)"},
  {"terms":["resave"],"group":"19장_19_일반추가","desc":"요청 처리 시 기존 세션 데이터가 변경되지 않았어도 세션 저장소에 다시 저장할지 결정하는 옵션 (권장값 false)"},
  {"terms":["httpOnly"],"group":"19장_19_일반추가","desc":"클라이언트 JavaScript 코드에서 세션 ID 쿠키에 접근하지 못하도록 제한하는 쿠키 옵션"},
  {"terms":["secure"],"group":"19장_19_일반추가","desc":"브라우저가 HTTPS 요청에만 세션 ID 쿠키를 포함해 전송하도록 제한하는 쿠키 옵션"},
  {"terms":["sameSite"],"group":"19장_19_일반추가","desc":"다른 사이트에서 발생시킨 교차 사이트(Cross-site) 요청에 목적지 사이트의 쿠키를 자동 첨부할지 제한하는 옵션"},
  {"terms":["maxAge"],"group":"19장_19_일반추가","desc":"쿠키의 유효시간을 밀리초(ms) 단위로 설정하는 옵션으로, expires보다 우선순위가 높음"},
  {"terms":["expires"],"group":"19장_19_일반추가","desc":"쿠키의 만료 날짜를 GMT 시간으로 설정하는 옵션"},
  {"terms":["path"],"group":"19장_19_일반추가","desc":"브라우저가 쿠키를 포함하여 전송할 URL 경로 범위를 지정하는 쿠키 옵션"},
  {"terms":["req.session.regenerate()","req.session.regenerate","regenerate()","regenerate"],"group":"19장_19_일반추가","desc":"기존 세션 ID와 데이터를 폐기하고 새로운 세션 ID와 세션 객체를 생성하는 메서드"},
  {"terms":["세션 고정 공격","세션고정공격","Session Fixation Attack","Session Fixation"],"group":"19장_19_일반추가","desc":"로그인 전후 동일한 세션 ID가 유지되는 취약점을 악용하는 공격으로, regenerate()로 방지함"},
  {"terms":["영속 쿠키","영속쿠키","Persistent Cookie"],"group":"19장_19_일반추가","desc":"Expires 날짜 또는 Max-Age 기간이 지나면 삭제되는 쿠키"},
  {"terms":["세션 쿠키","세션쿠키","Session Cookie"],"group":"19장_19_일반추가","desc":"만료 날짜를 생략하여 현재 세션이 끝날 때(브라우저 종료 시) 삭제되는 쿠키"},
  {"terms":["옵셔널 체이닝","옵셔널체이닝","Optional Chaining","?."],"group":"19장_19_일반추가","desc":"객체가 null 또는 undefined인지 확인하고 존재할 때만 속성에 안전하게 접근하는 JavaScript 연산자"},
  {"terms":["ProtectedRoute"],"group":"19장_19_일반추가","desc":"로그인 여부에 따라 자식 라우트 페이지의 접근을 제한하고 비로그인 시 로그인 페이지로 리다이렉트하는 컴포넌트"},
];
