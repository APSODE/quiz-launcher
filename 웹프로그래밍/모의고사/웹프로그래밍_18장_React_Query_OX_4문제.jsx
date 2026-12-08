// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"18장","title":"18장 React Query OX 4문제","topic":"React Query","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec8ygi5hhe","category":"staleTime·gcTime","question":"useQuery에서 staleTime이 지나 오래된(stale) 상태가 된 캐시 데이터는 그 즉시 메모리에서 삭제된다.","answer":false,"explanation":"staleTime은 데이터를 신선한(fresh) 상태로 간주하는 시간일 뿐이고, 사용되지 않는 캐시를 메모리에 유지하는 시간은 gcTime이 정한다. [p.4, p.7]","source":"18장 [p.4, p.7]","difficulty":"표준"},
  {"id":"umxec8ygjvlat","category":"refetchOnWindowFocus","question":"refetchOnWindowFocus가 켜져 있으면 staleTime이 아직 지나지 않은 신선한(fresh) 데이터도 브라우저 화면에 다시 포커스가 올 때 자동으로 재조회된다.","answer":false,"explanation":"refetchOnWindowFocus는 화면에 다시 포커스가 왔을 때 오래된 데이터를 자동 재조회할지 정하는 설정이며, staleTime 안의 데이터는 신선한 상태로 간주된다. [p.4]","source":"18장 [p.4]","difficulty":"심화"},
  {"id":"umxec8ygkrmja","category":"조건부 조회","question":"다음처럼 작성한 단건 조회는 id가 null이면 실행되지 않는다. `useQuery({ queryKey: [\"posts\", id], queryFn: fetchPost, enabled: id != null })`","answer":true,"explanation":"enabled 옵션에 id != null을 주면 id가 있을 때만 단건 조회가 실행되므로, id가 null이면 조건이 거짓이 되어 조회하지 않는다. [p.22]","source":"18장 [p.22]","difficulty":"표준"},
  {"id":"umxec8ygl65ec","category":"Axios와 queryFn","question":"TanStack Query로 게시글 목록을 조회할 때도 서버로 보내는 실제 HTTP 요청은 queryFn 안에서 Axios로 보낸다.","answer":true,"explanation":"Axios가 HTTP 통신을 담당하고 TanStack Query는 그 결과인 서버 데이터와 요청 상태를 관리하며, queryFn이 실제 서버 데이터를 조회하는 함수이다. [p.2, p.7]","source":"18장 [p.2, p.7]","difficulty":"기초"},
];
