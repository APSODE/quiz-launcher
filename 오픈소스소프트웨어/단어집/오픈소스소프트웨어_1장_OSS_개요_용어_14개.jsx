// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"1장","title":"1장 OSS 개요 용어 14개","topic":"OSS 개요","uploader":"apsode"};

const TERMS = [
  {"terms":["오픈 소스 소프트웨어","오픈소스소프트웨어","오픈소스 소프트웨어","OSS","Open Source Software","공개 소프트웨어","공개소프트웨어","공개 SW","공개SW","FS","FOSS"],"group":"1장","desc":"저작권은 존재하되 소스코드를 공개하여 누구나 자유롭게 사용·복제·수정·재배포할 수 있으며 재배포 시 라이선스 준수가 필수인 소프트웨어"},
  {"terms":["GNU","GNU's Not Unix"],"group":"1장","desc":"1983년 리차드 스톨먼 주도로 시작되어 컴파일러·편집기·디버거·빌드 도구 등을 개발·배포하는 자유 소프트웨어 프로젝트"},
  {"terms":["FSF","Free Software Foundation","자유 소프트웨어 재단","자유소프트웨어재단"],"group":"1장","desc":"1984년 설립되어 GNU GPL을 제작한 재단"},
  {"terms":["카피레프트","CopyLeft","Copyleft"],"group":"1장","desc":"1989년 전개된 자유 소프트웨어 운동으로, 저작권을 바탕으로 누구나 자유롭게 활용·재배포하도록 하는 개념"},
  {"terms":["OSI","Open Source Initiative"],"group":"1장","desc":"오픈 소스 소프트웨어의 10가지 조건을 제시하고 약 80여 개의 공개 SW 라이선스를 공식 인증하는 기관"},
  {"terms":["OSS 라이선스","OSS라이선스","오픈 소스 소프트웨어 라이선스","오픈소스소프트웨어 라이선스","공개 SW 라이선스","공개SW 라이선스"],"group":"1장","desc":"개발자와 이용자 간에 공개 소프트웨어의 사용 방법 및 조건의 범위를 명시한 계약"},
  {"terms":["GNU GPL","GPL","General Public License","GNU General Public License"],"group":"1장","desc":"FSF에서 만든 라이선스로, 해당 코드를 일부라도 사용한 프로그램을 외부에 배포할 때 전체 소스코드 공개 의무를 부과하는 라이선스"},
  {"terms":["GNU LGPL","LGPL","Lesser General Public License","GNU Lesser General Public License"],"group":"1장","desc":"GPL보다 완화된 조건으로, 정적·동적 라이브러리로 단순 사용 시 자체 소스코드 비공개가 가능(사용 명시 필수)하나 수정·파생 라이브러리 배포 시 해당 전체 코드를 공개해야 하는 라이선스"},
  {"terms":["MPL","Mozilla Public License"],"group":"1장","desc":"Netscape 웹브라우저 소스코드 공개를 위해 개발된 라이선스로, 원본·수정 파일은 공개하되 새로운 파일의 자체 코드는 공개 의무가 없는 라이선스"},
  {"terms":["BSD License","BSD 라이선스","BSD라이선스","BSD"],"group":"1장","desc":"캘리포니아 대학이 관장하는 라이선스로, 소스코드 공개 의무가 없으며 상용 소프트웨어에서도 무제한 사용 가능한 라이선스"},
  {"terms":["Apache License","Apache 라이선스","아파치 라이선스","아파치라이선스","Apache"],"group":"1장","desc":"해당 재단의 모든 SW에 적용되며 소스코드 공개 의무는 없으나 상표권·특허권 침해 금지 및 수정 배포 시 라이선스·재단 명시가 필요한 라이선스"},
  {"terms":["총소유비용","총 소유 비용","TCO"],"group":"1장","desc":"시스템 도입 후 5년간의 비용으로, 초기도입비용과 4년간 유지보수비용의 합"},
  {"terms":["KLDP","Korean Linux Documentation Project"],"group":"1장","desc":"1996년부터 자원봉사자 주도로 리눅스 및 OSS 문서 한글화를 진행하는 커뮤니티"},
  {"terms":["LTS","Long Term Support"],"group":"1장","desc":"5년간 무료 보안·유지보수 업데이트를 제공하는 Ubuntu 장기 지원 버전(Ubuntu Pro 적용 시 최대 15년 연장)"},
];
