// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"3장","title":"3장 Linux 개요 OX 20문제","topic":"Linux 개요","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42ln06n5q7","category":"리눅스 역사","question":"리눅스는 핀란드 헬싱키대학교 학생이었던 리누스 베네딕트 토르발스가 개발하였다.","answer":true,"explanation":"리눅스는 헬싱키대학교 학생이던 리누스 토르발스가 386(486) AT 호환 기종용으로 개발하였다. [p.2]","source":"3장 [p.2]","difficulty":"기초"},
  {"id":"umx42ln07kq5u","category":"리눅스 역사","question":"리눅스의 탄생일은 리눅스 개발 소식을 뉴스 그룹에 포스팅한 1991년 8월 26일이다.","answer":true,"explanation":"리눅스 탄생일은 개발 소식을 comp.os.minix 뉴스 그룹에 포스팅한 1991년 8월 26일이다. [p.2]","source":"3장 [p.2]","difficulty":"기초"},
  {"id":"umx42ln08ay2b","category":"리눅스 특징","question":"리눅스는 NTFS 파일 시스템을 지원하지 않는다.","answer":false,"explanation":"리눅스는 FAT, FAT32, NTFS, ISO9660, HPFS 등 다양한 파일 시스템을 지원한다. [p.5]","source":"3장 [p.5]","difficulty":"표준"},
  {"id":"umx42ln09ky0x","category":"GNU/리눅스","question":"GNU/리눅스는 GNU 프로젝트가 리눅스 커널에 응용 프로그램을 제공하면서 형성되었다.","answer":true,"explanation":"GNU 프로젝트가 문서 편집기, 컴파일러, 웹 서버 등 응용 프로그램을 리눅스 커널에 제공하면서 GNU/리눅스가 형성되었다. [p.3]","source":"3장 [p.3]","difficulty":"기초"},
  {"id":"umx42ln0a3anw","category":"배포판","question":"최초의 리눅스 배포판은 1993년에 출시된 Debian이다.","answer":false,"explanation":"최초의 리눅스 배포판은 1992년 5월 피터 맥도날드가 만든 배포판이며, Debian 계열은 1993년에 시작되었다. [p.4]","source":"3장 [p.4]","difficulty":"표준"},
  {"id":"umx42ln0b5kbl","category":"배포판 계열","question":"페도라 Core는 Debian 계열에서 파생된 배포판이다.","answer":false,"explanation":"페도라 Core(2003)는 RedHat 계열에서 파생되었다. [p.4]","source":"3장 [p.4]","difficulty":"표준"},
  {"id":"umx42ln0cjg88","category":"배포판 계열","question":"CentOS는 RedHat 계열에서 파생된 배포판이다.","answer":true,"explanation":"RedHat 계열(1994)에서 Mandrake, 페도라 Core, CentOS(2003)가 파생되었다. [p.4]","source":"3장 [p.4]","difficulty":"표준"},
  {"id":"umx42ln0djmhe","category":"배포판 계열","question":"Mint는 Slackware 계열의 openSUSE에서 파생된 배포판이다.","answer":false,"explanation":"Mint(2006)는 Debian 계열의 우분투에서 파생되었고, openSUSE는 Slackware 계열의 S.u.S.E → SuSE를 잇는 배포판이다. [p.4]","source":"3장 [p.4]","difficulty":"심화"},
  {"id":"umx42ln0erk9j","category":"리눅스 특징","question":"리눅스는 다중 사용자(Multi-User)와 다중 처리(Multi-Tasking)를 지원한다.","answer":true,"explanation":"리눅스는 완전히 공개된 시스템으로 다중 사용자와 다중 처리를 지원한다. [p.5]","source":"3장 [p.5]","difficulty":"기초"},
  {"id":"umx42ln0fzqu1","category":"리눅스 특징","question":"리눅스는 대부분 C언어로 작성되어 이식성이 뛰어나므로 모든 하드웨어 플랫폼을 지원한다.","answer":false,"explanation":"이식성은 뛰어나지만 모든 플랫폼을 지원하지는 않아 특정 하드웨어 지원 부족이 단점으로 꼽힌다. [p.5~6]","source":"3장 [p.5~6]","difficulty":"심화"},
  {"id":"umx42ln0goog5","category":"리눅스 단점","question":"리눅스는 주요 설정에 명령어나 설정 파일 편집이 필요하여 사용자의 숙련도를 요구한다는 단점이 있다.","answer":true,"explanation":"리눅스의 단점으로 기술 지원 부족, 특정 하드웨어 지원 부족, 사용자 숙련도 요구가 있다. [p.6]","source":"3장 [p.6]","difficulty":"표준"},
  {"id":"umx42ln0hpo7w","category":"리눅스 구조","question":"리눅스 4계층 구조에서 응용 프로그램은 하드웨어 바로 위 계층에 위치한다.","answer":false,"explanation":"리눅스는 안쪽부터 하드웨어 → 커널 → 쉘 → 응용 프로그램 순이며, 하드웨어 바로 위는 커널이다. [p.8]","source":"3장 [p.8]","difficulty":"표준"},
  {"id":"umx42ln0iqt7y","category":"리눅스 특징","question":"리눅스는 기본적으로 6개의 독립적인 가상 콘솔을 제공한다.","answer":true,"explanation":"리눅스는 가상 메모리를 사용하며 기본 6개의 독립적인 가상 콘솔을 제공한다. [p.7]","source":"3장 [p.7]","difficulty":"기초"},
  {"id":"umx42ln0j2crm","category":"커널","question":"프로세스·메모리·파일·장치 관리는 리눅스 커널이 담당한다.","answer":true,"explanation":"커널은 리눅스의 핵심 계층으로 프로세스·메모리·파일·장치 관리와 자원 초기화·제어를 담당한다. [p.8]","source":"3장 [p.8]","difficulty":"기초"},
  {"id":"umx42ln0ksr9u","category":"입출력 변경","question":"`ls > list.txt`는 ls의 출력 결과를 list.txt 파일로 저장한다.","answer":true,"explanation":"`>`는 프로그램 출력 결과를 표준 출력 대신 파일로 저장하는 리디렉션이다. [p.7]","source":"3장 [p.7]","difficulty":"기초"},
  {"id":"umx42ln0lsxmd","category":"입출력 변경","question":"`ls >> file.txt`를 두 번 실행하면 file.txt에는 ls 출력 결과가 한 번만 남는다.","answer":false,"explanation":"`>>`는 기존 파일을 덮어쓰지 않고 파일 끝에 출력 결과를 추가하므로 두 번 실행하면 결과가 두 번 쌓인다. [p.20]","source":"3장 [p.20]","difficulty":"심화"},
  {"id":"umx42ln0mkjj1","category":"입출력 변경","question":"`sort < list.txt`는 sort의 출력 결과를 list.txt 파일에 저장한다.","answer":false,"explanation":"`<`는 파일의 내용을 프로세스의 입력으로 사용하는 리디렉션이므로 list.txt가 sort의 입력이 된다. [p.7]","source":"3장 [p.7]","difficulty":"심화"},
  {"id":"umx42ln0nbxjn","category":"Ubuntu","question":"Ubuntu의 개발을 지휘한 인물은 리누스 토르발스이다.","answer":false,"explanation":"Ubuntu는 영국 캐노니컬사가 지원하며 마크 셔틀워스가 개발을 지휘한다. [p.9]","source":"3장 [p.9]","difficulty":"표준"},
  {"id":"umx42ln0o8c39","category":"Ubuntu 버전","question":"Ubuntu의 코드명은 알파벳 순서의 형용사와 명사 조합으로 부여된다.","answer":true,"explanation":"Ubuntu 코드명은 알파벳 순서의 형용사+명사 조합이다(예: Jammy Jellyfish, Noble Numbat). [p.10]","source":"3장 [p.10]","difficulty":"기초"},
  {"id":"umx42ln0pr2p4","category":"명령 구조","question":"리눅스 명령에서 인자는 명령을 실행할 때 반드시 입력해야 한다.","answer":false,"explanation":"인자는 명령으로 전달되는 값으로, 명령에 따라 생략할 수 있다. [p.16]","source":"3장 [p.16]","difficulty":"표준"},
];
