// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"9장","title":"9장 모듈 시스템과 JSX 용어 15개","topic":"모듈 시스템과 JSX","uploader":"apsode"};

const TERMS = [
  {"terms":["CommonJS","Common JS"],"group":"9장","desc":"한 파일을 하나의 독립적인 모듈로 보고 require()로 불러오는 모듈 방식"},
  {"terms":["AMD","Asynchronous Module Definition"],"group":"9장","desc":"브라우저 환경에서 비동기적으로 모듈을 불러오는 방식"},
  {"terms":["ES Modules","ESM","ECMAScript Modules","ESModules"],"group":"9장","desc":"JavaScript 표준에 도입되어 export와 import로 모듈을 내보내고 불러오는 방식"},
  {"terms":["Named Export","NamedExport","정해진 이름으로 내보내기"],"group":"9장","desc":"한 파일에서 여러 개를 내보내고 중괄호({}) 안에 정확한 이름으로 불러오는 모듈 내보내기 방식"},
  {"terms":["Default Export","DefaultExport","기본 내보내기","기본내보내기"],"group":"9장","desc":"한 파일에서 단 하나만 내보내고 중괄호({}) 없이 원하는 이름으로 불러오는 모듈 내보내기 방식"},
  {"terms":["Vite","비트"],"group":"9장","desc":"ESBuild와 Rollup 기반의 최신 React 표준 빌드 도구"},
  {"terms":["JSX","JavaScript XML","JavaScriptXML"],"group":"9장","desc":"JavaScript에 XML을 추가해 HTML과 JS를 함께 쓰는 확장 문법(syntactic sugar)"},
  {"terms":["트랜스파일","transpile"],"group":"9장","desc":"브라우저가 이해하지 못하는 JSX를 실행 전에 표준 JavaScript 코드로 변환하는 과정"},
  {"terms":["데이터 바인딩","데이터바인딩"],"group":"9장","desc":"HTML에 JavaScript 표현식(expression)을 끼워 넣는 것"},
  {"terms":["표현식","Expression"],"group":"9장","desc":"그 자체로 하나의 값이 될 수 있는 코드(변수, 연산, 함수 실행문, 삼항 연산 등)"},
  {"terms":["구문","Statement"],"group":"9장","desc":"값을 반환하지 않는 제어문(if, for 등)으로 JSX 내부에서 사용 불가"},
  {"terms":["함수형 컴포넌트","함수형컴포넌트"],"group":"9장","desc":"반드시 return을 통해 JSX를 전달하는 함수 형태의 컴포넌트"},
  {"terms":["Fragment","<Fragment>","<>...</>","<></>"],"group":"9장","desc":"여러 JSX 요소를 하나로 묶되 브라우저 DOM에는 별도 엘리먼트로 추가되지 않는 div 대체재"},
  {"terms":["className"],"group":"9장","desc":"JSX에서 요소에 CSS 클래스를 지정할 때 class 대신 사용하는 속성"},
  {"terms":["단축 평가","단축평가","&&","||"],"group":"9장","desc":"조건이 참일 때만 JSX 요소를 반환하고 거짓이면 false를 반환해 렌더링하지 않는 패턴"},
];
