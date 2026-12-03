// 업로드: 이건보(apsode) · 2026-12-03
const META = {"group":"운영체제","exam":"기말고사","unit":"8장","title":"8장 가상 메모리 계산·응용 모의고사","topic":"가상 메모리","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx768iu9yyml","category":"가상 메모리","question":"물리 메모리가 8GB이고 스왑 영역이 4GB인 시스템에서 시스템이 지원하는 메모리 크기는? (GB 단위 숫자만)","answers":["12","12GB","12 GB"],"displayAnswer":"12","explanation":"시스템 지원 메모리 크기 = 물리 메모리 크기 + 스왑 영역 크기 = 8 + 4 = 12GB이다. [p.8]","difficulty":"표준","source":"8장 [p.8]"},
  {"id":"umx768iuapi0k","category":"작업 집합","question":"페이지 참조열 `2 1 2 5 7 7 1 7 5 1 3 4 4 4 3 4 3 4 4 4`, 작업 집합 윈도우 Δ = 10일 때, 10번째 참조 시점(t0)과 15번째 참조 시점(t1)의 작업 집합에 공통으로 들어 있는 페이지는 몇 개인가? (숫자만)","answers":["3","3개"],"displayAnswer":"3","explanation":"WS(t0) = {2, 1, 5, 7}, WS(t1) = {7, 1, 5, 3, 4}이므로 공통 페이지는 {1, 5, 7}의 3개이다. [p.15]","difficulty":"심화","source":"8장 [p.15]"},
  {"id":"umx768iubeflh","category":"작업 집합","question":"페이지 참조열 `2 1 2 5 7 7 1 7 5 1 3 4 4 4 3 4 3 4 4 4`에서 작업 집합 윈도우를 Δ = 5로 줄이면, 10번째 참조 시점의 작업 집합 원소 개수는? (숫자만)","answers":["3","3개"],"displayAnswer":"3","explanation":"직전 5개 참조 `7 1 7 5 1`의 중복 없는 집합은 {7, 1, 5}로 3개이다. [p.15]","difficulty":"표준","source":"8장 [p.15]"},
  {"id":"umx768iuc782n","category":"페이징 주소 변환","question":"페이지 크기가 10 bytes이고 페이지 테이블에서 페이지 4가 프레임 2에 매핑되어 있다. 가상 주소 47의 물리 주소는? (숫자만)","answers":["27"],"displayAnswer":"27","explanation":"47을 10으로 나눠 <Page #, Offset> = <4, 7>을 얻고, 페이지 4 → 프레임 2이므로 <2, 7> = 2 × 10 + 7 = 27이다. [p.29]","difficulty":"심화","source":"8장 [p.29]"},
  {"id":"umx768iudc1nr","category":"세그멘테이션 주소 변환","question":"세그먼트 테이블에서 Seg 1의 Base Address = 300, Limit = 50일 때, 가상 주소 <1, 42>의 물리 주소는? (숫자만)","answers":["342"],"displayAnswer":"342","explanation":"Offset 42 ≤ Limit 50이므로 범위 안이고, 물리 주소 = 300 + 42 = 342이다. [p.36]","difficulty":"표준","source":"8장 [p.36]"},
  {"id":"umx768iuez0hf","category":"세그멘테이션 주소 변환","question":"세그먼트 테이블에서 Seg 0의 Base Address = 1000, Limit = 30일 때, 가상 주소 <0, 35>에 접근하면 발생하는 것은? (한 단어)","answers":["Trap","트랩","주소 오류","주소오류"],"displayAnswer":"Trap","explanation":"Offset 35가 Limit 30을 초과하므로 Base + Offset으로 계산하지 않고 주소 오류(Trap)가 발생한다. [p.36]","difficulty":"심화","source":"8장 [p.36]"},
];
