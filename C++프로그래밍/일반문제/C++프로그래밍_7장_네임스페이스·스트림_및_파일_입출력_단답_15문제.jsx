// 교체 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"7장","title":"7장 네임스페이스·스트림 및 파일 입출력 단답 4문제","topic":"네임스페이스·스트림 및 파일 입출력","scopeRev":8,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42naa8pnv1","category":"네임스페이스","question":"클래스 정의, 변수·함수 선언 등 이름 정의들의 집합으로 중복 이름 충돌을 처리하는 영역을 무엇이라 하는가?","answers":["네임스페이스","Namespace"],"displayAnswer":"네임스페이스","hint":"ㄴㅇㅅㅍㅇㅅ (영문 N으로 시작)","explanation":"네임스페이스는 이름 정의들을 묶어 중복 이름 충돌을 방지하는 영역이다. [p.3]","source":"7장 네임스페이스 p.3","difficulty":"기초"},
  {"id":"umx42naa96am1","category":"네임스페이스","question":"using NS::name; 형태로 특정 이름 하나만 사용 가능하게 하며 같은 이름의 다른 사용을 막는 구문을 무엇이라 하는가?","answers":["using 선언","using선언","using declaration","Declaration","using 선언문","using선언문","using-declaration","using 선언(declaration)"],"displayAnswer":"using 선언","hint":"네임스페이스 전체를 여는 using 지시자(directive)와 대비되는 개념입니다.","explanation":"using 선언은 지정한 하나의 이름만 사용 가능하게 하며 같은 이름의 다른 사용을 허용하지 않는다. [p.7]","source":"7장 네임스페이스 p.7","difficulty":"표준"},
  {"id":"umx42naac1k22","category":"파일 입출력","question":"키보드·파일·화면 등과 프로그램 사이를 오가는 문자들의 흐름을 무엇이라 하는가?","answers":["스트림","Stream"],"displayAnswer":"스트림","hint":"ㅅㅌㄹ (영문 S로 시작)","explanation":"스트림은 입출력 장치나 파일과 프로그램 사이를 오가는 문자들의 흐름을 뜻한다. [p.3]","source":"7장 스트림 p.3","difficulty":"기초"},
  {"id":"umx42naad0vp6","category":"파일 입출력","question":"ifstream, ofstream, fstream 클래스를 사용하기 위해 포함해야 하는 C++ 표준 헤더 이름은? (꺾쇠 제외)","answers":["fstream","<fstream>"],"displayAnswer":"fstream","hint":"f로 시작하는 영문 소문자 7글자","explanation":"파일 입출력 스트림 클래스들은 모두 <fstream> 헤더에 정의되어 있다. [p.7]","source":"7장 스트림 p.7","difficulty":"기초"},
];
