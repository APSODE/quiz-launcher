// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"18장","title":"18장 React Query 객관식 3문제","topic":"React Query","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8wwyn1ie","category":"QueryClient","question":"다음 중 QueryClient가 지원하는 기능이 아닌 것은?","choices":["데이터 조회·변경 요청의 공통 설정 관리","캐시 데이터 무효화","캐시 데이터 삭제","서버와의 HTTP 통신 수행"],"answer":3,"hint":"HTTP 통신을 맡는 라이브러리와 서버 데이터를 관리하는 라이브러리의 역할 분담을 떠올린다.","explanation":"QueryClient는 공통 설정 관리와 캐시 조회·수정·삭제·무효화를 지원하며, HTTP 통신은 Axios가 담당한다. [p.2, p.4]","difficulty":"표준","source":"18장 [p.2, p.4]"},
  {"id":"umxec8wwzri8p","category":"Axios 인터셉터","question":"TanStack Query를 사용할 때 Axios 인터셉터를 계속 사용하는 경우로 알맞은 것은?","choices":["전역 로딩 상태(globalLoading) 제어","인증/인가나 로깅 같은 추가 기능","캐시 데이터 무효화","요청 취소용 signal 생성"],"answer":1,"hint":"TanStack Query가 대신 맡게 된 일과 그렇지 않은 일을 구분한다.","explanation":"TanStack Query를 쓰면 인터셉터로 globalLoading을 제어할 필요가 없고, 인증/인가나 로깅 등 추가 기능이 필요할 때만 인터셉터를 사용한다. [p.17]","difficulty":"심화","source":"18장 [p.17]"},
  {"id":"umxec8wx0yawa","category":"useMutation 반환값","question":"다음 중 useMutation이 제공하는 상태·함수가 아닌 것은?","choices":["refetch","isIdle","reset","isPending"],"answer":0,"hint":"조회 Hook에만 있는 수동 재조회 기능을 찾는다.","explanation":"refetch는 useQuery가 반환하는 수동 재조회 함수이고, isIdle·reset()·isPending은 useMutation의 상태·함수이다. [p.7, p.14]","difficulty":"표준","source":"18장 [p.7, p.14]"},
];
