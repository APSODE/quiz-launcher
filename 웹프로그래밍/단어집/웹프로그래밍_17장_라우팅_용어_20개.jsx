// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"17장","title":"17장 라우팅 용어 20개","topic":"라우팅","uploader":"apsode"};

const TERMS = [
  {"terms":["레이아웃 컴포넌트","레이아웃컴포넌트","Layout 컴포넌트","Layout","레이아웃"],"group":"17장","desc":"Header·Footer 등 여러 페이지에서 공통으로 사용하는 UI를 분리해 재사용하는 컴포넌트"},
  {"terms":["children"],"group":"17장","desc":"부모 컴포넌트가 전달한 JSX를 레이아웃 내 특정 위치에 출력하는 방식"},
  {"terms":["Outlet"],"group":"17장","desc":"React Router가 부모 라우트에 매칭된 자식 라우트 컴포넌트를 렌더링할 위치를 지정하는 컴포넌트"},
  {"terms":["라우팅","Routing"],"group":"17장","desc":"사용자가 요청한 URL에 따라 알맞은 페이지를 보여주는 기능"},
  {"terms":["React Router","ReactRouter","리액트 라우터","리액트라우터"],"group":"17장","desc":"React 애플리케이션에서 URL에 따라 컴포넌트를 전환하는 라우팅 라이브러리"},
  {"terms":["react-router"],"group":"17장","desc":"라우팅 핵심 기능과 브라우저 관련 API(BrowserRouter, HashRouter, Routes, Route, Link 등)를 제공하는 중심 패키지"},
  {"terms":["react-router-dom"],"group":"17장","desc":"과거 웹 애플리케이션용 패키지로 v7에서 호환성 유지 후 v8에서 제거됨"},
  {"terms":["<main>","main","main 태그","main태그"],"group":"17장","desc":"HTML5 시맨틱(Semantic) 태그로 문서의 핵심 콘텐츠 영역을 의미"},
  {"terms":["BrowserRouter"],"group":"17장","desc":"라우팅 기능을 사용하는 컴포넌트의 최상위에서 감싸는 컴포넌트"},
  {"terms":["Routes"],"group":"17장","desc":"여러 Route 중 현재 URL에 일치하는 라우팅 경로를 선택하는 컴포넌트"},
  {"terms":["Route"],"group":"17장","desc":"특정 URL 경로(path)와 표시할 컴포넌트(element)를 연결하는 컴포넌트"},
  {"terms":["중첩 Route","중첩Route","중첩 라우트","중첩라우트"],"group":"17장","desc":"부모 Route에 공통 Layout을 지정하고 자식 Route에 개별 페이지를 지정하는 구조"},
  {"terms":["Navigate"],"group":"17장","desc":"화면을 표시하는 대신 다른 URL로 자동 이동(리다이렉트)시키는 컴포넌트"},
  {"terms":["replace"],"group":"17장","desc":"브라우저 방문 기록(History)에 새 항목을 추가하지 않고 현재 항목을 교체하는 옵션·속성"},
  {"terms":["와일드카드","wildcard"],"group":"17장","desc":"다른 경로에 일치하지 않는 URL을 처리할 때 사용하는 경로 패턴"},
  {"terms":["Link"],"group":"17장","desc":"HTML <a> 태그와 유사하나 내부 라우팅 시 페이지 전체를 새로고침하지 않고 이동하는 컴포넌트"},
  {"terms":["useParams"],"group":"17장","desc":"현재 URL의 동적 경로 파라미터(:id 등)를 객체로 추출하는 Hook"},
  {"terms":["useNavigate"],"group":"17장","desc":"버튼 클릭·로그인 성공·저장 완료 등 프로그램 실행 결과나 조건에 따라 페이지를 이동시키는 Hook"},
  {"terms":["useLocation"],"group":"17장","desc":"현재 페이지의 URL(location.pathname)이나 이전 페이지에서 전달한 데이터를 확인하는 Hook"},
  {"terms":["useSearchParams"],"group":"17장","desc":"검색어·정렬 방식·페이지 번호 등 쿼리 스트링을 URL에 저장하고 관리하는 Hook"},
];
