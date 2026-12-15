// 교체 업로드: 이건보(apsode) · 2026-12-14
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"2장","title":"2장 Linux 실습환경 구축 OX 14문제","topic":"Linux 실습환경 구축","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42lkouat99","category":"호스트·게스트","question":"호스트 OS는 VirtualBox가 설치된 컴퓨터에서 사용 중인 운영체제이다.","answer":true,"explanation":"호스트 운영체제(Host OS)는 VirtualBox가 설치된 컴퓨터에서 사용 중인 운영체제다. [p.5]","difficulty":"기초","source":"2장 [p.5]"},
  {"id":"umx42lkov9p67","category":"호스트·게스트","question":"게스트 OS는 VirtualBox가 설치되는 물리 컴퓨터의 운영체제를 가리킨다.","answer":false,"explanation":"이것은 호스트 OS의 정의이며, 게스트 OS는 가상머신 안에서 동작하는 운영체제다. [p.5]","difficulty":"표준","source":"2장 [p.5]"},
  {"id":"umx42lkowcybr","category":"호스트·게스트","question":"Windows 컴퓨터에 VirtualBox를 설치하고 가상머신에서 Ubuntu를 실행하면, 이 Ubuntu는 게스트 OS에 해당한다.","answer":true,"explanation":"가상머신 안에서 동작하는 Ubuntu는 게스트 OS이고, VirtualBox가 설치된 Windows가 호스트 OS다. [p.5]","difficulty":"표준","source":"2장 [p.5]"},
  {"id":"umx42lkoxzmaw","category":"가상머신","question":"가상머신은 VirtualBox가 게스트 OS를 위해 생성한 가상의 컴퓨터이다.","answer":true,"explanation":"가상머신(Virtual Machine)은 VirtualBox가 게스트 운영체제를 위해 만든 가상의 컴퓨터다. [p.5]","difficulty":"기초","source":"2장 [p.5]"},
  {"id":"umx42lkp21zyz","category":"Windows 가상화 기능","question":"Windows 10 Pro 64-bit 환경에서 VirtualBox를 사용하려면 Windows에 내장된 가상머신 기능을 비활성화해야 한다.","answer":true,"explanation":"Windows 10 Pro/Enterprise/Education 64-bit에서는 내장 가상머신 기능을 꺼야 VirtualBox를 쓸 수 있다(활성화가 아님). [p.3]","difficulty":"표준","source":"2장 [p.3]"},
  {"id":"umx42lkp3t2mr","category":"Windows 가상화 기능","question":"VirtualBox 사용을 위해 Windows 내장 가상머신 기능의 설정을 바꿔야 하는 대상 Windows는 게스트 OS에 해당한다.","answer":false,"explanation":"이 설정은 VirtualBox가 설치된 Windows, 즉 호스트 OS에서 하는 것이며 게스트 OS는 가상머신 안의 운영체제다. [p.3] [p.5]","difficulty":"심화","source":"2장 [p.3]"},
  {"id":"umx42lkp4y2m9","category":"CPU 가상화","question":"VM에서 멀티코어 CPU 기능을 쓰기 위한 CPU 가상화 지원은 게스트 OS 안의 설정에서 활성화한다.","answer":false,"explanation":"CPU 가상화 지원(Intel VT-x 또는 AMD-V)은 BIOS에서 활성화(Enable)해야 한다. [p.4]","difficulty":"표준","source":"2장 [p.4]"},
  {"id":"umx42lkp6c5c4","category":"가상 하드 디스크","question":"가상 하드 디스크의 물리적 저장 방식 중 동적할당은 향후 디스크 크기 변동이 가능한 방식이다.","answer":true,"explanation":"동적할당은 향후 디스크 크기 변동이 가능한 방식이다. [p.9]","difficulty":"기초","source":"2장 [p.9]"},
  {"id":"umx42lkp73xew","category":"Ubuntu LTS","question":"Ubuntu LTS 버전의 무료 업데이트는 보안 업데이트만 포함하고 유지보수 업데이트는 포함하지 않는다.","answer":false,"explanation":"LTS는 무료 보안 및 유지보수 업데이트를 함께 제공한다. [p.8]","difficulty":"표준","source":"2장 [p.8]"},
  {"id":"umx42lkp8f68n","category":"공유 폴더","question":"공유 폴더 기능에서 게스트 OS는 네트워크를 통해 호스트 OS가 공유한 폴더에 접근한다.","answer":true,"explanation":"공유 폴더는 호스트 OS에서 공유한 폴더를 게스트 OS에서 네트워크를 통해 접근할 수 있게 하는 기능이다. [p.23]","difficulty":"기초","source":"2장 [p.23]"},
  {"id":"umx42lkp96av1","category":"공유 폴더","question":"공유 폴더는 게스트 OS의 폴더를 호스트 OS에서 접근할 수 있게 하는 기능이다.","answer":false,"explanation":"방향이 반대다. 폴더를 공유하는 쪽은 호스트 OS이고 접근하는 쪽이 게스트 OS다. [p.23]","difficulty":"심화","source":"2장 [p.23]"},
  {"id":"umx42lkpa4681","category":"공유 폴더","question":"공유 폴더 접근을 위해 사용자를 그룹에 추가한 뒤 재부팅해야 하는 쪽은 호스트 OS이다.","answer":false,"explanation":"사용자를 vboxsf 그룹에 추가한 뒤에는 게스트 OS를 재부팅해야 접근할 수 있다. [p.23]","difficulty":"심화","source":"2장 [p.23]"},
  {"id":"umx42lkpba18h","category":"가상 하드 디스크","question":"VDI는 VirtualBox에서 사용하는 가상 하드 디스크 파일 형식이다.","answer":true,"explanation":"VDI(VirtualBox 디스크 이미지)는 VirtualBox에서 사용하는 가상 하드 디스크 파일 형식이다. [p.9]","difficulty":"기초","source":"2장 [p.9]"},
  {"id":"umx42lkpdvihv","category":"호스트·게스트","question":"호스트 OS는 VirtualBox가 만든 가상머신 안에서 동작하는 운영체제이다.","answer":false,"explanation":"가상머신 안에서 동작하는 것은 게스트 OS이고, 호스트 OS는 VirtualBox가 설치된 컴퓨터의 운영체제다. [p.5]","difficulty":"표준","source":"2장 [p.5]"},
];
