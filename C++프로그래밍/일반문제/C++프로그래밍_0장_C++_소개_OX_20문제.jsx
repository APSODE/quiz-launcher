// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"0장","title":"0장 C++ 소개 OX 20문제","topic":"C++ 소개","scopeRev":1,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42ob2uss12","category":"목적 파일","question":"컴파일로 생성된 목적 파일은 단독으로 바로 실행할 수 있다.","answer":false,"explanation":"목적 파일은 바로 실행할 수 없고 링킹을 거쳐 실행 파일로 만들어야 실행된다. [p.16]","difficulty":"표준","source":"0장 [p.16]"},
  {"id":"umx42ob2v3qk0","category":"실행 파일","question":"링킹으로 생성된 실행 파일은 독립적으로 바로 실행할 수 있다.","answer":true,"explanation":"실행 파일(.exe)은 독립적으로 바로 실행 가능하다. [p.17]","difficulty":"기초","source":"0장 [p.17]"},
  {"id":"umx42ob2wwm23","category":"C 호환성","question":"C++이 전역 변수와 전역 함수를 허용하는 것은 객체 지향 개념 도입으로 얻은 장점이다.","answer":false,"explanation":"전역 변수·전역 함수 허용은 C 언어와의 호환성 때문이며, 객체 지향 원칙을 무너뜨리고 부작용을 낳을 수 있는 단점(아킬레스건)이다. [p.12]","difficulty":"심화","source":"0장 [p.12]"},
  {"id":"umx42ob2xld2a","category":"표준 라이브러리","question":"`<new>` 헤더 파일은 C++ STL 라이브러리에 포함된다.","answer":false,"explanation":"`<new>`는 C++ 표준 라이브러리에 속하지만 STL에는 포함되지 않는 기타 기능을 구현한다. [p.18]","difficulty":"심화","source":"0장 [p.18]"},
  {"id":"umx42ob2ywt9d","category":"패러다임","question":"C++은 객체 지향형 패러다임만 지원한다.","answer":false,"explanation":"C++은 C에서 발전해 절차형 패러다임에 기초하며, 클래스와 객체로 객체 지향형 패러다임도 활용할 수 있다. [p.12]","difficulty":"표준","source":"0장 [p.12]"},
  {"id":"umx42ob2za9en","category":"표준 C++","question":"Visual C++ 고유의 비표준 구문으로 작성한 프로그램은 Borland C++ 컴파일러에서도 그대로 컴파일된다.","answer":false,"explanation":"비표준 구문을 쓴 프로그램은 특정 컴파일러에서만 컴파일되어 호환성이 결여된다. [p.4]","difficulty":"심화","source":"0장 [p.4]"},
  {"id":"umx42ob3056tq","category":"플랫폼","question":"C/C++ 프로그램은 각 OS(플랫폼)에 맞게 직접 컴파일되어 실행된다.","answer":true,"explanation":"자바와 달리 C/C++은 각 플랫폼에 맞게 직접 컴파일되어 실행된다. [p.2]","difficulty":"기초","source":"0장 [p.2]"},
  {"id":"umx42ob31jkkx","category":"설계 목적","question":"실행 시간 효율성 저하 최소화는 C++의 설계 목적 중 하나이다.","answer":true,"explanation":"C++의 4대 설계 목적에는 실행 시간 효율성 저하 최소화가 포함된다. [p.5]","difficulty":"기초","source":"0장 [p.5]"},
  {"id":"umx42ob325bnf","category":"디버거","question":"디버거는 컴파일러 제작사에서 함께 공급한다.","answer":true,"explanation":"디버깅을 도와주는 디버거는 컴파일러 제작사에서 함께 공급한다. [p.17]","difficulty":"기초","source":"0장 [p.17]"},
  {"id":"umx42ob33z9vf","category":"인라인 함수","question":"인라인 함수는 작은 크기의 멤버 함수가 잦게 호출되어 발생하는 실행 시간 저하를 해소하기 위해 도입되었다.","answer":true,"explanation":"인라인 함수는 작은 멤버 함수의 잦은 호출로 인한 실행 시간 저하를 해소하려고 도입된 기능이다. [p.5]","difficulty":"기초","source":"0장 [p.5]"},
  {"id":"umx42ob34a1cm","category":"표준 라이브러리","question":"`iomanip` 헤더는 C++ STL 라이브러리에 속한다.","answer":false,"explanation":"`iomanip`은 콘솔 및 파일 입출력을 지원하는 C++ 입출력 라이브러리 그룹에 속한다. [p.18]","difficulty":"표준","source":"0장 [p.18]"},
  {"id":"umx42ob35rj6e","category":"표준 라이브러리","question":"`deque` 헤더는 C++ STL 라이브러리에 속한다.","answer":true,"explanation":"STL 라이브러리는 `algorithm`, `vector`, `list`, `deque`, `stack` 등을 포함한다. [p.18]","difficulty":"표준","source":"0장 [p.18]"},
  {"id":"umx42ob36xq9t","category":"표준 라이브러리","question":"`cstring` 헤더와 `string` 헤더는 C++ 표준 라이브러리의 같은 그룹에 속한다.","answer":false,"explanation":"`cstring`은 기존 C 표준 라이브러리를 수용한 그룹(c로 시작하는 헤더)이고, `string`은 STL 라이브러리에 속한다. [p.18]","difficulty":"심화","source":"0장 [p.18]"},
  {"id":"umx42ob370y29","category":"개발 과정","question":"C++ 프로그램 개발 과정에서 링킹은 컴파일보다 먼저 수행된다.","answer":false,"explanation":"개발 과정은 편집 → 컴파일 → 링킹 → 실행 → 디버깅 순이다. [p.13]","difficulty":"표준","source":"0장 [p.13]"},
  {"id":"umx42ob389odd","category":"패러다임","question":"절차형 패러다임에서는 프로그램 실행에 따라 상태가 변한다.","answer":true,"explanation":"절차형(명령형) 패러다임은 명령어의 순차적 집합으로 구성되며 실행에 따라 상태가 변한다. [p.8]","difficulty":"기초","source":"0장 [p.8]"},
  {"id":"umx42ob39u7s2","category":"패러다임","question":"Pascal은 절차형 패러다임의 대표 언어이다.","answer":true,"explanation":"절차형 패러다임의 대표 언어는 FORTRAN, Pascal, C, BASIC이다. [p.8~10]","difficulty":"기초","source":"0장 [p.8~10]"},
  {"id":"umx42ob3aujeu","category":"패러다임","question":"Python은 함수형 패러다임의 대표 언어이다.","answer":false,"explanation":"Python은 C++, Java와 함께 객체 지향형 패러다임의 대표 언어로 분류된다. [p.8~10]","difficulty":"표준","source":"0장 [p.8~10]"},
  {"id":"umx42ob3bvc6x","category":"링킹","question":"목적 파일에서 사용하는 `cout` 객체와 `<<` 연산자 함수는 링킹 단계에서 연결된다.","answer":true,"explanation":"링킹을 통해 표준 라이브러리의 객체(`cout`)와 연산자 함수(`<<`) 등이 연결되어야 실행 파일이 된다. [p.16]","difficulty":"심화","source":"0장 [p.16]"},
  {"id":"umx42ob3csiwz","category":"C++ 표준","question":"C++의 최초 표준 문서는 ISO/IEC 14882이다.","answer":true,"explanation":"C++ 최초 표준은 1998년 ANSI에서 ISO/IEC 14882 문서로 설정되었다. [p.3~4]","difficulty":"기초","source":"0장 [p.3~4]"},
  {"id":"umx42ob3d403w","category":"객체 지향","question":"객체 지향형 패러다임은 데이터와 그 데이터에 적용할 수 있는 작업을 하나의 객체로 묶는다.","answer":true,"explanation":"객체 지향형 패러다임은 데이터와 그에 적용할 수 있는 모든 작업(프로시저)을 하나의 객체로 묶어 상호 작용으로 구현한다. [p.7, p.9]","difficulty":"기초","source":"0장 [p.7, p.9]"},
];
