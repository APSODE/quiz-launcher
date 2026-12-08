// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"18장","title":"18장 React Query OX 8문제","topic":"React Query","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8w56wdzu","category":"서버 상태","question":"서버 상태(Server State)는 클라이언트가 직접 소유·관리하는 데이터를 말한다.","answer":false,"explanation":"서버 상태는 클라이언트가 직접 소유·관리하는 데이터가 아니라 서버가 원본을 관리하는 데이터이다. [p.2]","difficulty":"기초","source":"18장 [p.2]"},
  {"id":"umxec8w57z37x","category":"개요","question":"TanStack Query는 기존 React Query의 명칭이 변경·확장된 라이브러리이다.","answer":true,"explanation":"기존 React Query가 TanStack Query로 명칭이 변경·확장되었다. [p.2]","difficulty":"기초","source":"18장 [p.2]"},
  {"id":"umxec8w58ewis","category":"QueryClient","question":"QueryClient는 여러 컴포넌트가 동일한 서버 데이터를 공유할 수 있도록 지원한다.","answer":true,"explanation":"QueryClient는 공통 설정 관리, 캐시 조회·수정·삭제·무효화와 함께 컴포넌트 간 동일 서버 데이터 공유를 지원한다. [p.4]","difficulty":"기초","source":"18장 [p.4]"},
  {"id":"umxec8w59t29v","category":"useQueryClient","question":"useQueryClient는 서버 데이터를 조회하고 isPending·isFetching 같은 요청 상태를 반환하는 Hook이다.","answer":false,"explanation":"조회와 요청 상태 관리는 useQuery의 역할이고, useQueryClient는 QueryClient에 접근해 캐시를 직접 조회·수정·무효화·삭제하는 Hook이다. [p.3, p.12]","difficulty":"표준","source":"18장 [p.3, p.12]"},
  {"id":"umxec8w5awtbs","category":"staleTime","question":"useQuery의 staleTime 옵션 값은 밀리초(ms) 단위로 지정한다.","answer":true,"explanation":"staleTime은 데이터를 신선한(fresh) 상태로 간주하는 시간으로, 밀리초(ms) 단위이다. [p.4, p.7]","difficulty":"기초","source":"18장 [p.4, p.7]"},
  {"id":"umxec8w5bfn7v","category":"요청 상태","question":"useQuery에서 재조회에 성공한 상태에서는 isPending과 isFetching이 모두 false이다.","answer":true,"explanation":"최초 조회 성공과 재조회 성공 상태 모두 isPending과 isFetching이 false이다(재조회 진행 중에만 isFetching이 true). [p.10]","difficulty":"심화","source":"18장 [p.10]"},
  {"id":"umxec8w5c1q0o","category":"요청 상태","question":"useQuery의 isFetching은 아직 성공적으로 조회한 데이터가 없는 상태를 나타낸다.","answer":false,"explanation":"아직 성공적으로 조회한 데이터가 없는 상태는 isPending이고, isFetching은 현재 서버에 데이터를 요청하고 있는 상태이다. [p.7, p.10]","difficulty":"표준","source":"18장 [p.7, p.10]"},
  {"id":"umxec8w5d7iso","category":"전역 로딩","question":"useIsMutating은 전역 조회(Query) 요청 상태를 자동 구독하는 Hook이다.","answer":false,"explanation":"전역 조회 요청 상태는 useIsFetching이 구독하고, useIsMutating은 전역 변경(Mutation) 요청 상태를 구독한다. [p.20~21]","difficulty":"표준","source":"18장 [p.20~21]"},
];
