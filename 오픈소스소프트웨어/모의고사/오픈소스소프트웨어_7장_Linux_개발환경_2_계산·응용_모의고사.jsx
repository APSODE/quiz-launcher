// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"7장","title":"7장 Linux 개발환경 2 계산·응용 모의고사","topic":"Linux 개발환경 2","scopeRev":3,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx7eafjz4wcu","category":"쉘 스크립트 기초","question":"파일 접근 권한을 755로 설정하면 -rwxr-xr-x가 된다.","answer":true,"explanation":"755 권한은 소유자에게 읽기·쓰기·실행, 그룹과 기타 사용자에게 읽기·실행 권한을 부여하는 -rwxr-xr-x에 해당한다. [p.3]","source":"7장 p.3","difficulty":"표준"},
  {"id":"umx7eafk078vn","category":"쉘 스크립트 기초","question":"파일 접근 권한을 711로 설정하면 그룹과 기타 사용자에게 읽기 및 실행 권한이 부여된다.","answer":false,"explanation":"711 권한은 -rwx--x--x로, 그룹과 기타 사용자에게는 실행 권한만 부여된다. [p.3]","source":"7장 p.3","difficulty":"심화"},
];
