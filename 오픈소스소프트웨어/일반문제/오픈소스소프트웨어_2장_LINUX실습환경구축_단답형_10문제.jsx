// 교체 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"2장","title":"2장 LINUX실습환경구축 단답형 3문제","topic":"VirtualBox · Ubuntu 설치","scopeRev":4,"uploader":"ronaldo"};

const QUESTIONS = [
  {"id":"umwut519z887m","category":"사전 설정","question":"VirtualBox 사용 전 'Windows 기능 켜기/끄기'에서 체크 해제해야 하는, MS-Windows에 내장된 가상머신 기능의 이름은?","answers":["Hyper-V","HyperV","Hyper V","하이퍼-V","하이퍼V"],"displayAnswer":"Hyper-V","explanation":"Hyper-V는 MS-Windows에 내장된 가상머신 기능으로, 체크 해제 후 [확인]을 클릭한다(Win10 Pro/Enterprise/Education 64bit only). [p.3]","source":"2장 p.3","difficulty":"기초"},
  {"id":"umwut51a085n9","category":"BIOS 설정","question":"VM에서 멀티코어 CPU 기능을 쓰기 위해 BIOS에서 활성화하는 가상화 지원 기능 중 Intel CPU에 해당하는 것은? (영문)","answers":["VTx","VT-x","VT x","Intel VTx","Intel VT-x"],"displayAnswer":"VTx","explanation":"BIOS에서 가상화 지원(Intel VTx 또는 AMD-V)을 활성화해야 한다. [p.4]","source":"2장 p.4","difficulty":"기초"},
  {"id":"umwut51a25x9b","category":"가상 머신 생성","question":"가상 머신 생성 시 하드 디스크의 파일 종류로 선택하도록 안내된 형식은? (영문 약어)","answers":["VDI","VirtualBox 디스크 이미지","VirtualBox Disk Image"],"displayAnswer":"VDI","explanation":"파일 종류는 VDI(VirtualBox 디스크 이미지)로 선택한다. [p.9]","source":"2장 p.9","difficulty":"기초"},
];
