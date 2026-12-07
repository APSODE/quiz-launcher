// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"0장","title":"0장 강의개요·참고 자료 OX 12문제","topic":"강의개요·참고 자료","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb46zppsi7","category":"OSD 기준 3","question":"오픈 소스 라이선스는 프로그램 수정은 허용하되, 수정본을 바탕으로 새로운 저작물을 만드는 것은 금지할 수 있다.","answer":false,"explanation":"OSD 기준 3은 수정뿐 아니라 파생 저작물 생성도 허용해야 한다고 요구한다. [OSI 정의 p.1]","source":"0장 [OSI 정의 p.1]","difficulty":"심화"},
  {"id":"umxdb46zq3fp5","category":"분류체계 대분류","question":"공개SW 솔루션/서비스 분류체계는 시스템 SW, 미들웨어, 응용 SW, 기타의 4개 대분류로 구성된다.","answer":true,"explanation":"분류체계의 대분류는 시스템 SW·미들웨어·응용 SW·기타 4개이다. [분류체계 p.1~2]","source":"0장 [분류체계 p.1~2]","difficulty":"기초"},
  {"id":"umxdb46zrfhg2","category":"시스템 SW 중분류","question":"공개SW 분류체계에서 가상화는 미들웨어의 중분류에 속한다.","answer":false,"explanation":"가상화는 운영체제·스토리지 등과 함께 시스템 SW의 중분류이다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"표준"},
  {"id":"umxdb46zsp63d","category":"시스템 SW 중분류","question":"공개SW 분류체계에서 SW 공학 도구는 시스템 SW의 중분류에 속한다.","answer":true,"explanation":"시스템 SW의 중분류는 운영체제, 데이터 관리, 스토리지, 가상화, 보안, 자원관리, SW 공학 도구이다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"기초"},
  {"id":"umxdb46ztinoc","category":"미들웨어 중분류","question":"공개SW 분류체계에서 IoT 플랫폼은 응용 SW의 중분류에 속한다.","answer":false,"explanation":"IoT 플랫폼은 분산시스템 SW·WEB 서버·WAS 등과 함께 미들웨어의 중분류이다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"표준"},
  {"id":"umxdb46zuudch","category":"미들웨어 중분류","question":"공개SW 분류체계에서 CDN은 시스템 SW의 중분류에 속한다.","answer":false,"explanation":"CDN은 클라우드 서비스·UI/UX 프레임워크 등과 함께 미들웨어의 중분류이다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"표준"},
  {"id":"umxdb46zv2nth","category":"응용 SW 중분류","question":"공개SW 분류체계에서 BI/OLAP은 응용 SW의 중분류에 속한다.","answer":true,"explanation":"응용 SW의 중분류에는 영상처리, 자연어처리, 협업관리, BI/OLAP, SCM, ERP, CRM 등이 있다. [분류체계 p.2]","source":"0장 [분류체계 p.2]","difficulty":"기초"},
  {"id":"umxdb46zwr609","category":"시스템 SW vs 미들웨어","question":"공개SW 분류체계에서 미들웨어는 다양한 하드웨어를 운영·관리하고 응용SW 개발 및 실행 환경을 제공하는 인프라 기술로 정의된다.","answer":false,"explanation":"이는 시스템 SW의 정의이며, 미들웨어는 응용 서비스와 운영체제 사이에서 응용 서비스 실행에 필요한 기능을 제공하는 SW 컴포넌트이다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"표준"},
  {"id":"umxdb46zx8tts","category":"WEB 서버 vs WAS","question":"공개SW 분류체계에서 WEB 서버는 애플리케이션을 개발·운용·실행할 수 있는 서버 환경을 제공하는 소프트웨어 프레임워크로 정의된다.","answer":false,"explanation":"이는 WAS의 정의이며, WEB 서버는 클라이언트의 HTTP 요청을 받아 HTML 문서 같은 웹 페이지를 반환하는 프로그램이다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"표준"},
  {"id":"umxdb46zy9ybw","category":"WEB 서버","question":"공개SW 분류체계에서 가상호스팅은 WEB 서버 범주에 포함되는 기능이다.","answer":true,"explanation":"WEB 서버 범주에는 HTTP, 통신기록, 인증, 압축, 가상호스팅, 대용량 파일 지원이 있다. [분류체계 p.1]","source":"0장 [분류체계 p.1]","difficulty":"기초"},
  {"id":"umxdb46zztb3i","category":"ERP vs SCM","question":"공개SW 분류체계에서 SCM은 기업 내 경영활동 프로세스를 통합 관리하는 전사적 자원관리 소프트웨어로 정의된다.","answer":false,"explanation":"이는 ERP의 정의이며, SCM은 부품 제공업자부터 고객까지의 물류 흐름을 가치 사슬 관점에서 파악하고 정보 흐름을 지원하는 시스템이다. [분류체계 p.2]","source":"0장 [분류체계 p.2]","difficulty":"표준"},
  {"id":"umxdb4700lms3","category":"CRM","question":"공개SW 분류체계에서 캠페인 분석은 CRM 범주에 포함된다.","answer":true,"explanation":"CRM 범주에는 고객분석, 캠페인 분석, 고객응대, 고객정보관리가 있다. [분류체계 p.2]","source":"0장 [분류체계 p.2]","difficulty":"기초"},
];
