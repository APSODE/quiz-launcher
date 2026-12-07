// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"7장","title":"7장 Linux 개발환경 2 OX 5문제","topic":"Linux 개발환경 2","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb3ifj9k4a","category":"인터프리터 지정","question":"쉘 스크립트 첫 줄에 `#!/bin/sh`를 쓰면 Bourne shell을 인터프리터로 지정한다.","answer":true,"explanation":"첫 줄 인터프리터 지정에서 `#!/bin/sh`는 Bourne shell, `#!/bin/bash`는 Bash shell을 뜻한다. [p.4]","source":"7장 [p.4]","difficulty":"기초"},
  {"id":"umxdb3ifkjal1","category":"스크립트 기본 구조","question":"쉘 스크립트의 기본 구조에서는 함수 호출이 함수 정의보다 먼저 위치한다.","answer":false,"explanation":"쉘 스크립트의 기본 구조는 인터프리터 정의 → 주석 → 함수 정의 → 명령들 → 흐름제어 → 함수 호출 순으로 구성된다. [p.4]","source":"7장 [p.4]","difficulty":"표준"},
  {"id":"umxdb3iflk5y9","category":"expr vs bc","question":"`expr` 명령은 정수뿐 아니라 실수 연산도 수행할 수 있다.","answer":false,"explanation":"`expr`은 정수 연산 전용이며, 실수 연산이 필요하면 `bc`를 사용한다. [p.8~9]","source":"7장 [p.8]","difficulty":"표준"},
  {"id":"umxdb3ifmpgbo","category":"case vs select","question":"`select` 문은 `case` 문과 마찬가지로 전체 구문을 `esac`로 닫는다.","answer":false,"explanation":"`esac`로 끝나는 것은 `case` 문이고, `select` 문은 `do` ~ `done`으로 문장 블록을 감싼다. [p.15~16]","source":"7장 [p.16]","difficulty":"심화"},
  {"id":"umxdb3ifn9hzr","category":"스크립트 vs 프로그램","question":"쉘 명령을 순차적으로 실행하도록 작성된 배치(batch) 코드를 쉘 프로그램이라고 한다.","answer":false,"explanation":"쉘 명령을 순차 실행하는 배치 코드는 쉘 스크립트이고, 쉘 프로그램은 변수·함수·조건문·반복문으로 흐름 제어 로직을 구현한 코드다. [p.2]","source":"7장 [p.2]","difficulty":"표준"},
];
