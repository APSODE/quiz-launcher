// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"8장","title":"8장 리액트 기초 용어 23개","topic":"리액트 기초","uploader":"apsode"};

const TERMS = [
  {"terms":["SPA","Single Page Application","싱글 페이지 애플리케이션","싱글페이지애플리케이션"],"group":"8장","desc":"하나의 페이지로 구성되어 새 페이지 로딩이나 새로고침 없이 동작하는 웹 애플리케이션"},
  {"terms":["AJAX","Asynchronous JavaScript and XML"],"group":"8장","desc":"서버와 데이터만 교환하여 페이지의 일부만 갱신하는 방식"},
  {"terms":["ReactJS","React","React.js","리액트"],"group":"8장","desc":"페이스북에서 개발한 재사용 가능한 UI 컴포넌트 생성용 사용자 인터페이스 라이브러리"},
  {"terms":["Virtual DOM","VirtualDOM","가상 DOM","가상DOM","가상 돔","가상돔"],"group":"8장","desc":"실제 DOM에 직접 접근하지 않고 이를 추상화해 구성한 자바스크립트 객체"},
  {"terms":["Diffing","디핑"],"group":"8장","desc":"Virtual DOM과 실제 DOM을 비교·순회하며 dirty 체크된 변경 요소를 감지하는 단계"},
  {"terms":["SEO","Search Engine Optimization","검색엔진 최적화","검색엔진최적화"],"group":"8장","desc":"검색엔진이 웹페이지를 발견·크롤링·색인·상위 노출하도록 웹사이트 구조와 콘텐츠를 개선하는 작업"},
  {"terms":["Pre-render","Prerender","프리렌더"],"group":"8장","desc":"빌드 시 특정 페이지를 미리 렌더링해 HTML 파일로 만들어 두어 React 앱의 SEO 문제를 보완하는 방법"},
  {"terms":["Node.js","NodeJS","Node"],"group":"8장","desc":"크롬의 V8 엔진을 분리·보강해 웹 브라우저 외부에서도 JavaScript를 실행하게 하는 런타임"},
  {"terms":["런타임","Runtime"],"group":"8장","desc":"특정 언어로 만든 프로그램을 실행할 수 있는 환경"},
  {"terms":["V8","V8 엔진","V8엔진"],"group":"8장","desc":"크롬의 JavaScript 해석 엔진"},
  {"terms":["Chakra","차크라","Chakra 엔진"],"group":"8장","desc":"인터넷 익스플로러의 JavaScript 해석 엔진"},
  {"terms":["SpiderMonkey","Spider Monkey","스파이더몽키"],"group":"8장","desc":"모질라의 JavaScript 해석 엔진"},
  {"terms":["npm","Node Package Manager"],"group":"8장","desc":"JavaScript용 패키지·모듈 관리 도구이자 생태계"},
  {"terms":["모듈","Module"],"group":"8장","desc":"특정 기능을 수행하는 .js 파일"},
  {"terms":["패키지","Package"],"group":"8장","desc":"모듈의 조합으로 유용한 기능을 제공하며 하나 이상의 모듈을 포함하는 폴더"},
  {"terms":["package.json"],"group":"8장","desc":"모듈 정보와 자주 실행하는 scripts 명령어를 담고 있는 파일"},
  {"terms":["package-lock.json"],"group":"8장","desc":"설치한 패키지와 의존성 트리를 잠가 재설치 시 동일 버전을 보장하는 파일"},
  {"terms":["node_modules"],"group":"8장","desc":"프로젝트에서 개발 라이브러리가 모여 있는 폴더"},
  {"terms":["public"],"group":"8장","desc":"프로젝트에서 이미지나 index.html 등 정적(static) 파일이 위치하는 경로"},
  {"terms":["src"],"group":"8장","desc":"프로젝트에서 실제 소스코드가 위치하는 폴더"},
  {"terms":["컴포넌트","Component"],"group":"8장","desc":"재사용 가능한 UI 묶음"},
  {"terms":["React.StrictMode","StrictMode"],"group":"8장","desc":"권장되지 않는 사항이나 예상치 못한 부작용 등 잠재적 문제를 감지하는 도구"},
  {"terms":["JSX"],"group":"8장","desc":"리액트 컴포넌트가 반환하는 XML 형식의 값"},
];
