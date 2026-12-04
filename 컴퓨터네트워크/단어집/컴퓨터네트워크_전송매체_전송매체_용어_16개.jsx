// 업로드: 이건보(apsode) · 2026-12-04
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"전송매체","title":"전송매체 전송매체 용어 16개","topic":"전송매체","scopeRev":7,"uploader":"apsode"};

const TERMS = [
  {"terms":["매체","Medium","medium"],"group":"전송매체","desc":"네트워크 장치들을 서로 연결하기 위해 사용하는 물리적·공간적 통로"},
  {"terms":["유선 매체","유선매체"],"group":"전송매체","desc":"물리적 경로인 케이블을 따라 신호를 전달하는 매체 (예: 꼬임선, 동축 케이블, 광섬유 케이블)"},
  {"terms":["무선 매체","무선매체"],"group":"전송매체","desc":"물리적 경로가 아닌 공간을 매개로 무선 주파수 신호를 전달하는 매체 (예: 라디오파, 마이크로파)"},
  {"terms":["꼬임선","UTP","Unshielded Twisted Pair"],"group":"전송매체","desc":"구리선 두 가닥을 서로 균일하게 꼬아서 다발로 묶고 보호용 피복을 입힌, 차폐가 없는 케이블 (예: CAT6)"},
  {"terms":["동축 케이블","동축케이블","Coaxial Cable","coaxial cable"],"group":"전송매체","desc":"중심축 내부 도체를 절연체로 둘러싸고 원통 그물 형태의 외부 도체와 피복으로 감싼 케이블"},
  {"terms":["광섬유 케이블","광섬유케이블","광섬유"],"group":"전송매체","desc":"밀도와 굴절률이 서로 다른 유리섬유(코어·클래딩)를 통해 레이저광으로 데이터를 송수신하는 케이블"},
  {"terms":["전반사","Total Internal Reflection","total internal reflection"],"group":"전송매체","desc":"광섬유 내부(코어)와 외부(클래딩)의 밀도·굴절률 차이를 이용해 레이저광이 경계면에서 반사되며 진행하는 원리"},
  {"terms":["디지털","Digital","digital"],"group":"전송매체","desc":"데이터를 서로 다른 숫자, 즉 불연속적인 값으로 표현하는 방식 (예: 2진수 0, 1)"},
  {"terms":["아날로그","Analog","analog"],"group":"전송매체","desc":"데이터를 연속되는 값으로 표현하는 방식 (예: 소리)"},
  {"terms":["주기 신호","주기신호","Periodic Signal","periodic signal"],"group":"전송매체","desc":"일정한 시간 간격(T)마다 신호의 모양이 동일하게 반복되는 신호 (s(t) = s(t + T))"},
  {"terms":["비주기 신호","비주기신호","Aperiodic Signal","aperiodic signal"],"group":"전송매체","desc":"일정한 패턴의 반복이 없는, 일정 간격으로 같은 모양을 되풀이하는 신호가 아닌 모든 신호"},
  {"terms":["주파수","Frequency","frequency"],"group":"전송매체","desc":"같은 모양의 신호(전파, 음파)가 1초 동안에 반복되는 횟수 (단위: 헤르츠, Hz, f = 1/T)"},
  {"terms":["감쇄","Attenuation","attenuation"],"group":"전송매체","desc":"거리에 따라 신호 세기가 약해지는 현상"},
  {"terms":["회절","Diffraction","diffraction"],"group":"전송매체","desc":"파동이 진행 중 장애물을 만나면 돌아서 나가거나 작은 구멍을 통과할 때 넓게 퍼지는 현상"},
  {"terms":["파장","Wavelength","wavelength"],"group":"전송매체","desc":"파동이 전파될 때 반복되는 모양의 첫 부분부터 끝 부분까지의 길이 (일정하게 반복되는 신호에서는 한 주기의 길이)"},
  {"terms":["대역폭","Bandwidth","bandwidth"],"group":"전송매체","desc":"신호를 전송할 수 있는 주파수 범위(Hz) 또는 단위 시간당 전송할 수 있는 데이터 전송량(전송 속도, 예: 100Mbps)"},
];
