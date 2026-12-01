// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"1장","title":"1장 OSS 개요 OX 20문제","topic":"OSS 개요","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42nggg0g78","category":"OSS 정의","question":"오픈 소스 소프트웨어(OSS)는 저작권이 존재하지 않는 소프트웨어이다.","answer":false,"explanation":"OSS는 저작권이 존재하되 저작권자가 소스코드를 공개하고 라이선스 준수를 조건으로 자유로운 활용을 허용하는 소프트웨어이다. [p.3]","difficulty":"표준","source":"1장 [p.3]"},
  {"id":"umx42ngghtm3c","category":"OSS 정의","question":"OSS를 재배포할 때는 저작권자가 정한 라이선스 규정을 준수해야 한다.","answer":true,"explanation":"OSS는 저작권이 존재하므로 재배포 시 저작권자가 정한 라이선스 규정을 지켜야 한다. [p.3]","difficulty":"기초","source":"1장 [p.3]"},
  {"id":"umx42nggiqh3y","category":"LGPL","question":"LGPL 코드를 라이브러리로 단순 사용한 프로그램은 LGPL 코드를 사용했다는 사실을 명시하지 않아도 된다.","answer":false,"explanation":"단순 라이브러리 사용 시 자체 소스코드는 공개하지 않아도 되지만 LGPL 코드 사용 사실은 명시해야 한다. [p.8]","difficulty":"표준","source":"1장 [p.8]"},
  {"id":"umx42nggjj43j","category":"OSS 핵심 가치","question":"OSS의 핵심 가치에는 재사용이 포함된다.","answer":true,"explanation":"OSS의 핵심 가치는 개방, 공유, 참여, 진화, 재사용이다. [p.3]","difficulty":"기초","source":"1장 [p.3]"},
  {"id":"umx42nggkr7ff","category":"공개·비공개 SW","question":"Freeware는 무료로 사용할 수 있으므로 공개 SW(OSS)에 해당한다.","answer":false,"explanation":"Freeware는 Shareware, ADware, 상용 SW와 함께 비공개 SW에 해당하며, 공개 SW는 Open Source Software이다. [p.3]","difficulty":"표준","source":"1장 [p.3]"},
  {"id":"umx42nggltid9","category":"OSS 라이선스","question":"OSS 라이선스 규정을 위반하면 라이선스 위반에 따른 법적 책임을 져야 한다.","answer":true,"explanation":"OSS 라이선스 규정을 위반할 경우 법적 책임을 져야 한다. [p.6]","difficulty":"기초","source":"1장 [p.6]"},
  {"id":"umx42nggmltm8","category":"OSS 등장 배경","question":"OSS는 소프트웨어가 하드웨어와 분리·상품화되면서 소스코드를 영업비밀로 비공개화한 데 대한 반작용으로 등장했다.","answer":true,"explanation":"1980년대까지 하드웨어에 부수적이던 SW가 상품화되며 소스코드가 비공개화되자 그 반작용으로 OSS가 등장했다. [p.2]","difficulty":"기초","source":"1장 [p.2]"},
  {"id":"umx42nggnsey5","category":"자유 SW 역사","question":"GNU 프로젝트는 리누스 토르발스의 주도로 시작되었다.","answer":false,"explanation":"GNU 프로젝트는 1983년 리차드 스톨먼 주도로 시작되었고, 리누스 토르발스는 1994년 Linux Kernel 1.0을 출시했다. [p.2]","difficulty":"표준","source":"1장 [p.2]"},
  {"id":"umx42nggo2ulf","category":"자유 SW 역사","question":"FSF는 GNU 프로젝트가 시작되기 전에 먼저 설립되었다.","answer":false,"explanation":"GNU 프로젝트가 1983년에 시작되었고 FSF는 그다음 해인 1984년에 설립되었다. [p.2]","difficulty":"표준","source":"1장 [p.2]"},
  {"id":"umx42nggp1106","category":"OSS 조건","question":"OSS의 10가지 조건에는 특정 분야 사용 차별 금지가 포함된다.","answer":true,"explanation":"10가지 조건에는 개인·집단 차별 금지와 함께 특정 분야 사용 차별 금지가 들어 있다. [p.4~5]","difficulty":"기초","source":"1장 [p.4~5]"},
  {"id":"umx42nggqh7qk","category":"OSS 조건","question":"OSS의 10가지 조건에는 라이선스를 특정 제품에만 한정해 적용할 수 있다는 내용이 포함된다.","answer":false,"explanation":"10가지 조건에는 오히려 '특정 제품 한정 금지'가 포함되어 있다. [p.4~5]","difficulty":"표준","source":"1장 [p.4~5]"},
  {"id":"umx42nggrrqo4","category":"자유 SW 역사","question":"GNU 프로젝트는 Linux Kernel 1.0 출시보다 먼저 시작되었다.","answer":true,"explanation":"GNU 프로젝트는 1983년에 시작되었고 Linux Kernel 1.0은 1994년에 출시되었다. [p.2]","difficulty":"표준","source":"1장 [p.2]"},
  {"id":"umx42nggsoww5","category":"Apache","question":"Apache 라이선스는 수정한 소스코드를 배포할 때 소스코드를 공개해야 한다.","answer":false,"explanation":"Apache 라이선스는 소스코드 공개 의무가 없으며, 수정 배포 시 라이선스 정보와 아파치 재단 제작 사실을 밝히면 된다. [p.11]","difficulty":"표준","source":"1장 [p.11]"},
  {"id":"umx42nggtlt81","category":"GPL","question":"GPL 코드를 사용한 프로그램을 기관 내부에서만 사용하더라도 전체 소스코드를 공개해야 한다.","answer":false,"explanation":"개인·기관·단체 내부에서만 사용할 때는 공개 의무가 없고, 외부에 공표(배포)할 때 공개해야 한다. [p.7]","difficulty":"표준","source":"1장 [p.7]"},
  {"id":"umx42nggurnpf","category":"GPL","question":"GPL 코드를 일부 사용한 프로그램이라도 무료로 외부에 배포한다면 소스코드 공개 의무가 없다.","answer":false,"explanation":"GPL 코드를 일부라도 사용한 프로그램은 유료·무료와 무관하게 외부에 배포하면 전체 소스코드를 공개해야 한다. [p.7]","difficulty":"심화","source":"1장 [p.7]"},
  {"id":"umx42nggvvkpd","category":"LGPL","question":"LGPL 코드를 정적 라이브러리로 단순 사용하면 동적 라이브러리로 사용할 때와 달리 자체 소스코드를 공개해야 한다.","answer":false,"explanation":"LGPL 코드는 정적이든 동적이든 라이브러리로 단순 사용하면 자체 소스코드를 공개하지 않아도 된다(사용 사실은 명시). [p.8]","difficulty":"심화","source":"1장 [p.8]"},
  {"id":"umx42nggwc8i0","category":"LGPL","question":"LGPL 코드를 수정해 파생 라이브러리를 개발·배포할 경우 해당 전체 코드를 공개해야 한다.","answer":true,"explanation":"단순 사용과 달리 LGPL 코드를 수정하거나 파생 라이브러리를 배포하면 해당 전체 코드를 공개해야 한다. [p.8]","difficulty":"표준","source":"1장 [p.8]"},
  {"id":"umx42nggxyuoc","category":"BSD","question":"BSD 라이선스의 소프트웨어는 상용 소프트웨어에서도 무제한 사용할 수 있다.","answer":true,"explanation":"BSD 라이선스는 소스코드 공개 의무가 없고 상용 소프트웨어에서도 무제한 사용 가능하다. [p.10]","difficulty":"기초","source":"1장 [p.10]"},
  {"id":"umx42nggydqjj","category":"TCO","question":"5년간 총소유비용(TCO)은 초기도입비용과 5년간 유지보수비용의 합이다.","answer":false,"explanation":"5년간 TCO는 초기도입비용과 4년간 유지보수비용의 합이다. [p.13]","difficulty":"표준","source":"1장 [p.13]"},
  {"id":"umx42nggzg4al","category":"OSS 조건","question":"OSS의 10가지 조건에는 원작자 소스코드의 무결성이 포함된다.","answer":true,"explanation":"OSS 10가지 조건 중 네 번째가 원작자 소스코드의 무결성이다. [p.4~5]","difficulty":"기초","source":"1장 [p.4~5]"},
];
