// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"18장","title":"18장 React Query 단답 3문제","topic":"React Query","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8xoqnlhn","category":"useMutation 설정","question":"서버 데이터 생성·수정·삭제 등 변경 작업을 수행하는 비동기 함수를 useMutation에 전달할 때 사용하는 속성 이름은? (영문)","answers":["mutationFn"],"displayAnswer":"mutationFn","hint":"조회의 queryFn에 대응하는, 데이터 변경용 비동기 함수 속성이다.","explanation":"mutationFn은 서버 데이터 변경(생성, 수정, 삭제)을 수행하는 비동기 함수로, onSuccess·onError 콜백과 함께 useMutation에 설정한다. [p.13]","difficulty":"기초","source":"18장 [p.13]"},
  {"id":"umxec8xormfcx","category":"요청 취소","question":"queryFn에서 QueryFunctionContext 객체의 signal을 변수로 꺼낼 때 사용하는 JavaScript 문법은? (한글)","answers":["구조 분해 할당","구조분해할당","구조 분해","구조분해","구조분해 할당","비구조화 할당","비구조화할당","디스트럭처링","destructuring"],"displayAnswer":"구조 분해 할당","hint":"객체의 속성을 같은 이름의 변수로 한 번에 꺼내는 문법이다.","explanation":"queryFn에서 QueryFunctionContext의 signal을 구조 분해 할당으로 추출해 Axios config에 전달한다. [p.11]","difficulty":"기초","source":"18장 [p.11]"},
  {"id":"umxec8xoshdnu","category":"관심사 분리","question":"서버 데이터 조회·생성·수정·삭제 쿼리와 캐시 갱신 로직을 컴포넌트에서 떼어 내 관심사를 분리할 때, 이 로직을 모아 두는 수단은? (영문 또는 한글)","answers":["Custom Hook","CustomHook","커스텀 훅","커스텀훅","커스텀 Hook","커스텀Hook","사용자 정의 훅","사용자정의 훅","사용자 정의훅","사용자정의훅","사용자 정의 Hook"],"displayAnswer":"Custom Hook","hint":"useState·useEffect처럼 이름이 use로 시작하지만 개발자가 정의하는 함수이다.","explanation":"쿼리와 캐시 갱신 로직을 usePosts 같은 Custom Hook으로 분리하면 컴포넌트와 데이터 로직의 관심사를 분리할 수 있다. [p.22~23]","difficulty":"표준","source":"18장 [p.22~23]"},
];
