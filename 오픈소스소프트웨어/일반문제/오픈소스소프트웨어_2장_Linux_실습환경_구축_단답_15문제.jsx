// 교체 업로드: 이건보(apsode) · 2026-12-14
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"2장","title":"2장 Linux 실습환경 구축 단답 8문제","topic":"Linux 실습환경 구축","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42llgm6y88","category":"가상화 용어","question":"VirtualBox가 설치되는 물리적인 하드웨어를 무엇이라 하는가?","answers":["호스트 컴퓨터","호스트컴퓨터","Host Computer","HostComputer"],"displayAnswer":"호스트 컴퓨터","explanation":"VirtualBox가 설치되는 물리적 하드웨어를 호스트 컴퓨터(Host Computer)라 한다. [p.5]","difficulty":"기초","source":"2장 [p.5]"},
  {"id":"umx42llgngf41","category":"Windows 가상화 기능","question":"MS-Windows에 내장된 가상머신 기능의 이름은?","answers":["Hyper-V","HyperV","Hyper V","하이퍼V","하이퍼-V"],"displayAnswer":"Hyper-V","explanation":"Hyper-V는 MS-Windows에 내장된 가상머신 기능이다. [p.3]","difficulty":"기초","source":"2장 [p.3]"},
  {"id":"umx42llgopr55","category":"가상 하드 디스크","question":"VirtualBox가 가상 하드 디스크로 사용하는 파일 형식은? (영문 약어)","answers":["VDI"],"displayAnswer":"VDI","explanation":"VDI(VirtualBox 디스크 이미지)는 VirtualBox에서 사용하는 가상 하드 디스크 파일 형식이다. [p.9]","difficulty":"기초","source":"2장 [p.9]"},
  {"id":"umx42llgua5t3","category":"공유 폴더","question":"공유 폴더 접근 권한을 얻기 위해 게스트 OS에서 `sudo ____ <사용자이름> <그룹이름>` 형식으로 사용자를 그룹에 추가한다. 빈칸에 들어갈 명령은?","answers":["adduser"],"displayAnswer":"adduser","explanation":"`sudo adduser <사용자이름> vboxsf` 명령으로 사용자를 vboxsf 그룹에 추가한다. [p.23]","difficulty":"표준","source":"2장 [p.23]"},
  {"id":"umx42llgvx5wc","category":"CPU 가상화","question":"VM의 멀티코어 CPU 기능을 위해 켜야 하는 CPU 가상화 지원 기술 중 Intel CPU에 해당하는 것의 이름은?","answers":["VT-x","Intel VT-x","VTx","VT x","Intel VTx"],"displayAnswer":"VT-x","explanation":"Intel CPU의 BIOS 가상화 기술은 Intel VT-x, AMD CPU는 AMD-V다. [p.4]","difficulty":"표준","source":"2장 [p.4]"},
  {"id":"umx42llgw1syb","category":"CPU 가상화","question":"VM의 멀티코어 CPU 기능을 위해 켜야 하는 CPU 가상화 지원 기술 중 AMD CPU에 해당하는 것의 이름은?","answers":["AMD-V","AMDV","AMD V"],"displayAnswer":"AMD-V","explanation":"AMD CPU의 BIOS 가상화 기술은 AMD-V이며, Intel CPU는 VT-x를 쓴다. [p.4]","difficulty":"표준","source":"2장 [p.4]"},
  {"id":"umx42llgyj25s","category":"VM 저장 위치","question":"가상 머신 기본 폴더를 두지 않는 것이 바람직한 드라이브는 어떤 드라이브인가?","answers":["시스템 드라이브","시스템드라이브","시스템"],"displayAnswer":"시스템 드라이브","explanation":"가상 머신 기본 폴더는 시스템 드라이브에 두지 않는 것이 바람직하다. [p.7]","difficulty":"기초","source":"2장 [p.7]"},
  {"id":"umx42llh0coqu","category":"가상 하드 디스크","question":"나중에 디스크 크기를 바꿀 일보다 실행 속도가 중요할 때 고르는 가상 하드 디스크의 물리적 저장 방식은?","answers":["고정크기","고정 크기","고정 크기 할당","Fixed size","Fixed"],"displayAnswer":"고정크기","explanation":"물리적 저장 방식 중 고정크기는 속도 우선, 동적할당은 향후 크기 변동이 가능한 방식이다. [p.9]","difficulty":"표준","source":"2장 [p.9]"},
];
