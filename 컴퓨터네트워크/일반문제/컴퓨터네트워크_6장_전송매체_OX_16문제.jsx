// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"컴퓨터네트워크","exam":"기말고사","unit":"6장","title":"6장 전송매체 OX 16문제","topic":"전송매체","scopeRev":9,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxec6k481xh2","category":"매체","question":"네트워크에서 매체(Medium)는 네트워크 장치들을 서로 연결하기 위해 사용하는 물리적·공간적 통로이다.","answer":true,"explanation":"매체는 네트워크 장치들을 연결하는 물리적·공간적 통로로, 유선 매체와 무선 매체로 나뉜다. [p.4]","difficulty":"기초","source":"6장 [p.4]"},
  {"id":"umxec6k49nqup","category":"유선·무선 매체","question":"빛(레이저광)으로 데이터를 전달하는 광섬유 케이블은 물리적 경로를 따라 신호를 전달하는 유선 매체에 속한다.","answer":true,"explanation":"유선 매체는 물리적 경로(케이블)를 따라 신호를 전달하며 꼬임선·동축 케이블·광섬유 케이블이 그 예이다. [p.4]","difficulty":"기초","source":"6장 [p.4]"},
  {"id":"umxec6k4a7qni","category":"UTP 케이블","question":"UTP 케이블은 기본적으로 한 쌍(1 Pair)만으로 송신과 수신을 모두 수행한다.","answer":false,"explanation":"UTP 케이블은 기본적으로 두 쌍(2 Pair)을 이용해 송신과 수신을 수행한다. [p.7~8]","difficulty":"표준","source":"6장 [p.7~8]"},
  {"id":"umxec6k4btc9d","category":"동축 케이블","question":"동축 케이블은 근거리 통신망(LAN)과 케이블 TV 등에 사용된다.","answer":true,"explanation":"동축 케이블은 장거리·고속 전송이 가능해 LAN, 케이블 TV 등에 사용된다. [p.10]","difficulty":"기초","source":"6장 [p.10]"},
  {"id":"umxec6k4c9bav","category":"광섬유 케이블","question":"광섬유 케이블은 감쇄 현상이 상당히 낮다.","answer":true,"explanation":"광섬유 케이블은 감쇄 현상이 상당히 낮고 외부 전자기장 영향이 없어 오류 발생도 매우 낮다. [p.12]","difficulty":"기초","source":"6장 [p.12]"},
  {"id":"umxec6k4di07l","category":"광섬유 케이블","question":"광섬유 케이블은 가격이 비싸다는 단점이 있다.","answer":true,"explanation":"광섬유 케이블의 단점은 가격이 비싸고 탭(Tap)으로 분기선을 만들기 어렵다는 것이다. [p.12]","difficulty":"기초","source":"6장 [p.12]"},
  {"id":"umxec6k4ed6s6","category":"디지털·아날로그","question":"아날로그 방식은 데이터를 2진수 0·1처럼 서로 다른 불연속적인 값으로 표현한다.","answer":false,"explanation":"불연속적인 값(0·1)으로 표현하는 것은 디지털이고, 아날로그는 소리처럼 연속되는 값으로 표현한다. [p.15]","difficulty":"표준","source":"6장 [p.15]"},
  {"id":"umxec6k4fmhk3","category":"주기·비주기 신호","question":"비주기 신호는 주기 신호가 아닌 모든 신호, 즉 일정한 패턴의 반복이 없는 신호를 말한다.","answer":true,"explanation":"일정한 시간 간격으로 같은 모양이 반복되는 주기 신호가 아닌 모든 신호가 비주기 신호이다. [p.16]","difficulty":"기초","source":"6장 [p.16]"},
  {"id":"umxec6k4gjgqo","category":"주파수와 주기","question":"주기 신호에서 한 주기의 시간(T)이 길수록 주파수는 높다.","answer":false,"explanation":"주파수는 1초 동안 반복되는 횟수로 f = 1/T이므로, 주기가 길수록 주파수는 낮다. [p.17]","difficulty":"표준","source":"6장 [p.17]"},
  {"id":"umxec6k4hudj5","category":"ITU 주파수 분류","question":"ITU 주파수 분류에서 VHF(30 MHz ~ 300 MHz) 대역은 마이크로파 대역에 속한다.","answer":false,"explanation":"ELF부터 VHF까지는 라디오파 대역이고, 마이크로파 대역은 UHF(300 MHz ~ 3 GHz)부터 EHF까지이다. [p.18]","difficulty":"심화","source":"6장 [p.18]"},
  {"id":"umxec6k4i8x4o","category":"저주파수와 고주파수","question":"고주파수는 저주파수보다 에너지가 적다.","answer":false,"explanation":"저주파수는 에너지가 적고, 고주파수는 에너지가 많다. [p.19]","difficulty":"표준","source":"6장 [p.19]"},
  {"id":"umxec6k4j55ke","category":"저주파수와 고주파수","question":"저주파수 신호는 한 방향으로 직진하며 전파된다.","answer":false,"explanation":"저주파수는 모든 방향(전방향)으로 전파되고, 한 방향(직진성)으로 전파되는 것은 고주파수이다. [p.19]","difficulty":"표준","source":"6장 [p.19]"},
  {"id":"umxec6k4k96ee","category":"파장","question":"저주파수 신호는 고주파수 신호보다 파장이 길다.","answer":true,"explanation":"저주파수일수록 파장이 길고, 그래서 회절도 잘 발생한다. [p.23~24]","difficulty":"표준","source":"6장 [p.23~24]"},
  {"id":"umxec6k4lry16","category":"대역폭","question":"대역폭은 주파수 범위(Hz)뿐 아니라 단위 시간당 전송할 수 있는 데이터 전송량(예: 100Mbps)의 의미로도 쓰인다.","answer":true,"explanation":"대역폭은 신호를 전송할 수 있는 주파수 범위 또는 단위 시간당 데이터 전송량(전송 속도)을 뜻한다. [p.25]","difficulty":"표준","source":"6장 [p.25]"},
  {"id":"umxec6k4m1cxs","category":"무선 통신 주파수","question":"가시광선은 실제 무선 통신 주파수로 주로 사용되는 세 대역 중 하나이다.","answer":false,"explanation":"실제 무선 통신에 주로 쓰이는 대역은 라디오파·마이크로파·적외선 세 가지이며, 가시광선은 조명·디스플레이에 쓰인다. [p.26~27]","difficulty":"표준","source":"6장 [p.27]"},
  {"id":"umxec6k4n7a80","category":"라디오파와 마이크로파","question":"마이크로파는 라디오파보다 장거리 통신에 쓰인다.","answer":false,"explanation":"라디오파는 장거리 통신, 마이크로파는 단거리 통신에 쓰인다. [p.26]","difficulty":"표준","source":"6장 [p.26]"},
];
