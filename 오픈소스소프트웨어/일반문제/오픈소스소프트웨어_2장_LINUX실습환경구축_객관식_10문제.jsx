// 교체 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"2장","title":"2장 LINUX실습환경구축 객관식 3문제","topic":"VirtualBox · Ubuntu 설치","scopeRev":4,"uploader":"ronaldo"};

const QUESTIONS = [
  {"id":"umwut50i73aja","category":"가상화 용어","question":"Windows가 설치된 노트북에 VirtualBox를 설치하고, VirtualBox로 만든 가상의 컴퓨터에 Ubuntu 26.04를 설치했다. 대상과 VirtualBox 용어의 연결로 옳지 않은 것은?","choices":["노트북 본체 – 호스트 컴퓨터","노트북에서 사용 중인 Windows – 호스트 운영체제","Ubuntu 26.04 – 호스트 운영체제","VirtualBox가 Ubuntu를 위해 만든 가상의 컴퓨터 – 가상머신"],"answer":2,"explanation":"가상머신 안에서 동작하는 Ubuntu는 게스트 운영체제이고, 호스트 운영체제는 VirtualBox가 설치된 컴퓨터에서 사용 중인 운영체제(Windows)이다. [p.5]","source":"2장 p.5","difficulty":"표준"},
  {"id":"umwut50ict4ng","category":"디스크 저장 방식","question":"가상 머신 디스크 저장 방식 중 '속도 우선'에 해당하는 방식은?","choices":["동적할당","분할 저장","고정크기","압축 저장"],"answer":2,"explanation":"고정크기는 속도 우선 저장 방식이고, 동적할당은 향후 디스크 크기 변동이 가능한 방식이다. [p.9]","source":"2장 p.9","difficulty":"표준"},
  {"id":"umwut50if6ztv","category":"기본 머신 폴더","question":"기본 머신 폴더를 둘 위치로 안내 취지에 가장 맞는 것은?","choices":["시스템 드라이브에 있는 HDD","시스템 드라이브가 아닌 SSD","시스템 드라이브에 있는 SSD","시스템 드라이브가 아닌 HDD"],"answer":1,"explanation":"기본 머신 폴더는 시스템 드라이브에 두지 않는 것이 바람직하고, HDD보다 SSD에 저장해야 더 빠르게 동작한다. [p.7]","source":"2장 p.7","difficulty":"표준"},
];
