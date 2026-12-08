// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"16장","title":"16장 Axios OX 6문제","topic":"Axios","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8rii9ijf","category":"submitting state","question":"서버에 데이터 변경 요청을 보내는 동안 submitting 상태로 저장 버튼 상태를 관리하면 같은 변경 요청이 중복으로 전송되는 것을 막을 수 있다.","answer":true,"explanation":"submitting state는 변경 요청을 보내는 동안 중복 요청을 방지하고 버튼 상태를 관리하기 위한 상태이다 [p.17]","difficulty":"기초","source":"16장 [p.17]"},
  {"id":"umxec8rijpnt4","category":"apiClient와 인터셉터","question":"axios.create()로 만든 공통 클라이언트(apiClient)에 요청 인터셉터를 등록하면, 이 클라이언트로 보내는 요청마다 서버로 전송되기 전에 인증 토큰 추가 같은 공통 작업이 수행된다.","answer":true,"explanation":"요청 인터셉터는 HTTP 요청이 서버로 전송되기 전에 실행되어 인증 토큰 추가 등 공통 작업을 처리한다 [p.20~21]","difficulty":"표준","source":"16장 [p.20~21]"},
  {"id":"umxec8rikrhyn","category":"API별 권장 응답","question":"GET /posts/:id 요청의 권장 응답은 상태코드 200과 전체 게시글 목록이다.","answer":false,"explanation":"GET /posts/:id의 권장 응답은 200과 단일 객체이며, 200과 목록은 GET /posts의 권장 응답이다 [p.8]","difficulty":"기초","source":"16장 [p.8]"},
  {"id":"umxec8rilvce3","category":"데이터 일관성","question":"서버에 수정 요청을 보낸 뒤에는 서버의 응답보다 클라이언트가 보낸 값을 기준으로 상태를 갱신하는 것이 데이터 일관성 유지에 권장된다.","answer":false,"explanation":"데이터 일관성을 위해 서버의 응답을 기준으로 상태를 갱신하고, 다른 데이터에 영향을 주는 변경이면 관련 데이터를 재조회한다 [p.8]","difficulty":"표준","source":"16장 [p.8]"},
  {"id":"umxec8rimxeuv","category":"POST 응답 활용","question":"POST /posts 요청이 성공했을 때 클라이언트는 서버가 응답으로 보낸 생성 객체를 이용해 화면의 목록 상태를 갱신할 수 있다.","answer":true,"explanation":"POST /posts의 권장 응답은 201과 생성 객체이며, POST도 방금 생성한 데이터를 응답으로 받을 수 있어 이를 기준으로 상태를 갱신할 수 있다 [p.6, p.8]","difficulty":"표준","source":"16장 [p.6, p.8]"},
  {"id":"umxec8rin2hkn","category":"공통 HTTP 클라이언트","question":"컴포넌트마다 서버 주소와 HTTP 요청 코드를 직접 작성하면 컴포넌트와 특정 서버 통신 기능 사이의 결합이 약해진다.","answer":false,"explanation":"컴포넌트가 서버 통신 기능과 강하게 결합되므로, 공통 HTTP 클라이언트(apiClient)로 baseURL 중복을 줄이고 결합을 풀어 관심사를 분리한다 [p.10]","difficulty":"표준","source":"16장 [p.10]"},
];
