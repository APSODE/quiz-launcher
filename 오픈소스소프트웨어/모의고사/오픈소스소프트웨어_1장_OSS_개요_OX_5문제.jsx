// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"1장","title":"1장 OSS 개요 OX 5문제","topic":"OSS 개요","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb4bmdr7t1","category":"OSI 조건 적용","question":"어떤 라이선스가 '이 SW와 함께 배포되는 다른 SW도 모두 오픈 소스여야 한다'는 조항을 둔다면, OSI가 제시한 OSS 조건 중 '다른 SW 제한 금지'에 어긋난다.","answer":true,"explanation":"OSI의 10가지 조건에는 다른 SW 제한 금지가 있어, 함께 배포되는 다른 SW에 조건을 거는 조항은 이 조건에 어긋난다. [p.4~5]","source":"1장 [p.4~5]","difficulty":"표준"},
  {"id":"umxdb4bmeuumz","category":"OSI 조건 적용","question":"어떤 라이선스가 '특정 국가의 기관은 이 SW를 사용할 수 없다'는 조항을 두더라도 OSI가 제시한 OSS 조건에는 어긋나지 않는다.","answer":false,"explanation":"OSI의 10가지 조건에는 개인·집단 차별 금지가 있어 특정 집단의 사용을 막는 조항은 OSS 조건에 어긋난다. [p.4~5]","source":"1장 [p.4~5]","difficulty":"표준"},
  {"id":"umxdb4bmfycyj","category":"OSI 조건 적용","question":"어떤 라이선스가 'A사 제품의 일부로 배포될 때에만 이 SW를 사용·재배포할 수 있다'는 조항을 둔다면, OSI가 제시한 OSS 조건 중 '특정 제품 한정 금지'에 어긋난다.","answer":true,"explanation":"OSI의 10가지 조건에는 특정 제품 한정 금지가 있어, 권리를 특정 제품에 묶는 조항은 이 조건에 어긋난다. [p.4~5]","source":"1장 [p.4~5]","difficulty":"표준"},
  {"id":"umxdb4bmgyclq","category":"라이선스 조합","question":"자체 개발 코드에 BSD 라이선스 코드를 포함하고 LGPL 라이브러리를 수정 없이 동적 라이브러리로 사용한 프로그램을 외부에 판매할 때는 자체 개발 소스코드를 공개해야 한다.","answer":false,"explanation":"BSD는 소스코드 공개 의무가 없고, LGPL 라이브러리를 단순 사용하면 사용 사실만 명시하고 자체 소스코드는 공개하지 않아도 된다. [p.8] [p.10]","source":"1장 [p.8]","difficulty":"심화"},
  {"id":"umxdb4bmhx3hx","category":"라이선스 조합","question":"자체 개발 코드에 Apache 라이선스 코드와 GPL 코드를 일부씩 섞은 프로그램을 외부에 무료로 배포할 때는 프로그램 전체 소스코드를 공개해야 한다.","answer":true,"explanation":"Apache 코드는 공개 의무가 없지만, GPL 코드를 일부라도 사용한 프로그램은 유료·무료와 무관하게 외부 배포 시 전체 소스코드를 공개해야 한다. [p.7] [p.11]","source":"1장 [p.7]","difficulty":"표준"},
];
