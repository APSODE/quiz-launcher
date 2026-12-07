// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"1장","title":"1장 OSS 개요 OX 16문제","topic":"OSS 개요","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4a2ta5gi","category":"OSS 정의","question":"FOSS는 오픈 소스 소프트웨어(OSS)와 동일한 개념을 가리킨다.","answer":true,"explanation":"OSS는 공개 소프트웨어(FS), FOSS와 동일한 개념이다. [p.3]","difficulty":"기초","source":"1장 [p.3]"},
  {"id":"umxdb4a2uwq52","category":"OSS 정의","question":"OSS는 소스코드가 공개되지만 소스코드 수정은 저작권자만 할 수 있다.","answer":false,"explanation":"OSS는 소스코드를 공개해 누구나 자유롭게 사용·복제·수정·재배포할 수 있는 소프트웨어이다(재배포 시 라이선스 준수). [p.3]","difficulty":"표준","source":"1장 [p.3]"},
  {"id":"umxdb4a2v6lpd","category":"OSI 10가지 조건","question":"OSI가 제시한 OSS의 10가지 조건에는 파생 저작물에 관한 조건이 포함된다.","answer":true,"explanation":"OSI의 10가지 조건 중 세 번째가 파생 저작물이다. [p.4~5]","difficulty":"기초","source":"1장 [p.4~5]"},
  {"id":"umxdb4a2wjg2s","category":"OSI 10가지 조건","question":"OSI가 제시한 OSS의 10가지 조건에는 자유로운 재배포가 포함된다.","answer":true,"explanation":"OSI의 10가지 조건 중 첫 번째가 자유로운 재배포이다. [p.4~5]","difficulty":"기초","source":"1장 [p.4~5]"},
  {"id":"umxdb4a2x7d5h","category":"OSI 10가지 조건","question":"OSI가 제시한 OSS 조건에 따르면, OSS 라이선스는 특정 개인이나 집단의 사용을 차별할 수 있다.","answer":false,"explanation":"OSI의 10가지 조건에는 개인·집단 차별 금지가 포함되어 있어 특정 개인이나 집단을 차별할 수 없다. [p.4~5]","difficulty":"표준","source":"1장 [p.4~5]"},
  {"id":"umxdb4a2y24gb","category":"5대 라이선스 공통점","question":"GPL·LGPL·MPL·BSD·Apache 5대 라이선스는 모두 배포를 허용한다.","answer":true,"explanation":"5대 라이선스는 모두 무료 이용, 배포 허용, 소스코드 취득, 소스코드 수정이 가능하다. [p.6]","difficulty":"기초","source":"1장 [p.6]"},
  {"id":"umxdb4a2zmf30","category":"5대 라이선스 공통점","question":"BSD 라이선스는 소스코드 공개 의무가 없으므로 이용자가 소스코드를 수정하는 것도 허용하지 않는다.","answer":false,"explanation":"공개 의무가 없다는 것과 수정 허용은 별개로, BSD를 포함한 5대 라이선스는 모두 소스코드 수정이 가능하다. [p.6] [p.10]","difficulty":"심화","source":"1장 [p.6]"},
  {"id":"umxdb4a30wia6","category":"GPL","question":"GPL 코드를 일부 사용한 프로그램을 외부에 배포할 때는 GPL 코드가 들어간 부분의 소스코드만 공개하면 된다.","answer":false,"explanation":"GPL 코드를 일부라도 사용한 프로그램을 외부에 배포하면 전체 소스코드를 공개해야 한다. [p.7]","difficulty":"표준","source":"1장 [p.7]"},
  {"id":"umxdb4a31rw51","category":"LGPL","question":"LGPL은 GPL보다 소스코드 공개 조건이 더 엄격한 라이선스이다.","answer":false,"explanation":"LGPL은 GPL보다 완화된 조건으로, 라이브러리로 단순 사용하면 자체 소스코드를 공개하지 않아도 된다. [p.8]","difficulty":"표준","source":"1장 [p.8]"},
  {"id":"umxdb4a32rshd","category":"MPL","question":"MPL 원본 파일을 수정해 배포할 경우 그 수정한 파일의 소스코드는 공개해야 한다.","answer":true,"explanation":"MPL은 파일 단위로 공개 의무를 적용해 MPL 원본·수정 파일은 공개해야 한다. [p.9]","difficulty":"표준","source":"1장 [p.9]"},
  {"id":"umxdb4a33fcsg","category":"MPL","question":"MPL에서 자체 개발 코드 파일에 MPL 코드를 일부 삽입했다면, 그 파일은 새로운 파일로 보아 소스코드 공개 의무가 없다.","answer":false,"explanation":"MPL 코드가 일부라도 들어간 파일은 공개 대상이며, 공개 의무가 없는 것은 MPL 코드가 없는 새로운 파일의 자체 코드뿐이다. [p.9]","difficulty":"심화","source":"1장 [p.9]"},
  {"id":"umxdb4a34c98c","category":"BSD","question":"BSD 라이선스는 Apache Software Foundation이 관장하는 라이선스이다.","answer":false,"explanation":"BSD 라이선스는 캘리포니아 대학이 관장한다. [p.10]","difficulty":"표준","source":"1장 [p.10]"},
  {"id":"umxdb4a35cvbu","category":"Apache","question":"Apache 라이선스는 Apache Software Foundation의 모든 SW에 적용된다.","answer":true,"explanation":"Apache License는 Apache Software Foundation의 모든 SW에 적용되는 라이선스이다. [p.11]","difficulty":"기초","source":"1장 [p.11]"},
  {"id":"umxdb4a36ur2n","category":"지적재산권","question":"순서도 작성 단계의 알고리즘은 특허출원을 하지 않아도 특허권으로 보호받는다.","answer":false,"explanation":"알고리즘은 특허출원을 해야 특허권으로 보호받을 수 있다. [p.12]","difficulty":"심화","source":"1장 [p.12]"},
  {"id":"umxdb4a3764mi","category":"GNU","question":"GNU 프로젝트는 컴파일러·편집기·디버거 같은 SW 개발 도구를 개발·배포했다.","answer":true,"explanation":"GNU는 컴파일러·편집기·디버거·빌드 도구 등을 개발·배포한 자유 소프트웨어 프로젝트이다. [p.2]","difficulty":"기초","source":"1장 [p.2]"},
  {"id":"umxdb4a38k3uw","category":"카피레프트","question":"카피레프트(CopyLeft)는 저작권을 포기하는 것을 바탕으로 자유로운 활용·재배포를 보장하는 개념이다.","answer":false,"explanation":"카피레프트는 저작권을 포기하는 것이 아니라 저작권을 바탕으로 누구나 자유롭게 활용·재배포하도록 하는 개념이다. [p.2]","difficulty":"표준","source":"1장 [p.2]"},
];
