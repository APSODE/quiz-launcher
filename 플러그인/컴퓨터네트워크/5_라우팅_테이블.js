// 5_라우팅_테이블.js — quiz_launcher 플러그인: 라우팅 테이블 · 라우팅 프로토콜 연습 (추가5 · 추가6)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 만든다(기출 6회분은 그림 · 숫자를 그대로 넣음). 최상위 이름은 모두 rt / RT 접두어, CSS rt-, 저장소 rtOpt.
//
// 근거 쪽 (추가5 = 라우팅 프로토콜 기본 개념, 추가6 = 동적 라우팅 프로토콜, 추가3 = IP 주소)
//   표 칸 Network · Mask · Cost · Next Hop(직접 연결 C) · Interface [추가5 p.6, 추가6 p.12 · 21]
//   인터페이스 이름 = 9시부터 시계 방향 a, b, c [추가6 p.20 · 55]
//   RIP 홉 수(직결 0, 16 = 무한대) [추가6 p.9], 갱신 알고리즘 [p.14 · 15], 강의 예제 [p.16], n차 교환 [p.17~19], RIPv1 Classful · 마스크 안 보냄 [p.23]
//   클래스 범위 · 클래스 기본 마스크 [추가3 p.15 · 29]
//   OSPF 비용 10^8/bps, 소수 버림, 1 미만 1 [추가6 p.49 = 추가5 p.37], 경로 비용 합 [p.50], OSPF 표 예(직결 = 그 링크 비용) [p.55~56], Dijkstra [p.28~48]
//   BGP NEXT-HOP: eBGP 에서 바뀜 · iBGP 에서 유지 · IGP 와 결합 [p.79~82], p.83 문제(RIP + BGP), 출구 고르기 LOCAL_PREF → AS-PATH → NEXT-HOP [p.85],
//     LOCAL_PREF 큰 값 · 기본 100 · AS 안에서만 전파 [p.87], AS-PATH 짧은 것 [p.90], NEXT-HOP 비용 작은 것 [p.91], RIPv2 + OSPF + BGP 예제 [p.93~96]
//   디폴트 경로 · 없으면 폐기 [추가5 p.8 · 12]
// 넣지 않은 것: OX · 빈칸 · 용어 문항(사용자 확정), ip route 명령 · 스텁(범위 rev 13 제외어), 관리 거리 숫자 외우기.
// 슬라이드 근거 없는 것(설정으로만): AS 밖 네트워크의 Cost(p.83 · 96 표가 비어 있음 → 기본 채점 안 함), 최장 프리픽스 일치(보충).
// 기출 정답: upload/컴퓨터네트워크/기출분석_기말/정답_대조표.md 의 '확정' 칸만 채점, '미확정' 칸은 채점 안 함(같은 표를 check/rt-check.js 가 대조).

// ════════════════════════════════════════════════════════
//  주소 (0 ~ 2^32-1 정수)
// ════════════════════════════════════════════════════════
function rtIp(a, b, c, d) { return ((a * 256 + b) * 256 + c) * 256 + d; }
function rtMask(n) { return n <= 0 ? 0 : (0xFFFFFFFF << (32 - n)) >>> 0; }
function rtNet(ip, n) { return (ip & rtMask(n)) >>> 0; }
function rtStr(x) { return [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.'); }
function rtCidr(ip, n) { return rtStr(ip) + '/' + n; }
function rtIn(ip, net, n) { return rtNet(ip, n) === net; }
function rtParseIp(s) {
  const m = String(s == null ? '' : s).replace(/\s+/g, '').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some(v => v > 255)) return null;
  return rtIp(o[0], o[1], o[2], o[3]);
}
function rtParseCidr(s) {
  const m = String(s == null ? '' : s).replace(/\s+/g, '').match(/^([\d.]+)(?:\/(\d{1,2}))?$/);
  if (!m) return null;
  const ip = rtParseIp(m[1]);
  return ip == null ? null : { ip, n: m[2] == null ? null : +m[2] };
}
function rtMaskPrefix(m) {
  const inv = (~m) >>> 0;
  if (((inv + 1) & inv) !== 0) return null;
  return 32 - Math.round(Math.log2(inv + 1));
}
// "255.255.255.0" · "/24" · "24" → prefix (실패 = null)
function rtParseMask(s) {
  const t = String(s == null ? '' : s).replace(/\s+/g, '');
  const m = t.match(/^\/?(\d{1,2})$/);
  if (m) return +m[1] <= 32 ? +m[1] : null;
  const ip = rtParseIp(t);
  return ip == null ? null : rtMaskPrefix(ip);
}
function rtParseNum(s) { const t = String(s == null ? '' : s).replace(/[\s,]/g, ''); return /^\d+$/.test(t) ? Number(t) : null; }
// 직접 연결 표기: C · - · 직접 · 직접 연결 · connected
function rtIsC(s) { return /^(c|-|직접(연결)?|connected|directly ?connected|\(직접연결\))$/i.test(String(s == null ? '' : s).replace(/\s+/g, '')); }
function rtIsNone(s) { return /^(-|x|없음|none|∞)$/i.test(String(s == null ? '' : s).trim()); }
function rtParseR(s) { const m = String(s == null ? '' : s).trim().match(/^r?\s*(\d+)$/i); return m ? +m[1] - 1 : null; }
function rtSame(a, b) { return String(a == null ? '' : a).trim().toLowerCase() === String(b).toLowerCase(); }
function rtPick(a) { return a[prRand(0, a.length - 1)]; }
function rtShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = prRand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function rtLv() { return RT ? RT.opt.lv : 'easy'; }
// 클래스 기본 마스크 [추가3 p.15 · 29]: A 0~127 → /8, B 128~191 → /16, C 192~223 → /24
function rtClassN(ip) { const a = ip >>> 24; return a < 128 ? 8 : a < 192 ? 16 : a < 224 ? 24 : null; }
function rtClassName(ip) { const a = ip >>> 24; return a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : 'D'; }

// ════════════════════════════════════════════════════════
//  OSPF 링크 비용 [추가6 p.49]
// ════════════════════════════════════════════════════════
const RT_BW_NAME = { 1e10: '10Gbps', 1e9: 'Gigabit Ethernet', 1e8: 'Fast Ethernet', 5e7: '50Mbps', 2e7: '20Mbps', 1e7: '10Mbps', 44736000: 'T3', 2048000: 'E1', 1544000: 'T1' };
const RT_BW_DESC = { 1e10: '', 1e9: '1Gbps', 1e8: '100Mbps', 1e7: 'Ethernet', 44736000: '44.736Mbps', 2048000: '2.048Mbps', 1544000: '1.544Mbps' };
function rtBwNm(bps) { return RT_BW_NAME[bps] || (bps % 1e6 === 0 ? bps / 1e6 + 'Mbps' : bps / 1000 + 'Kbps'); }
function rtBw(bps) { return { nm: rtBwNm(bps), bps, d: RT_BW_DESC[bps] || '' }; }
// 쉬움 · 보통에도 20Mbps(=5) · 50Mbps(=2) 를 넣는다 (2025 학생 오답: 20Mbps 를 2 로 계산)
const RT_BW_BASE = [1e8, 1e7, 2e7, 5e7, 2048000, 1544000, 128000, 64000, 56000];
const RT_BW_MID = [1e9, 1e10, 44736000, 512000, 256000];
function rtBwList() {
  const lv = rtLv(), L = RT_BW_BASE.slice();
  if (lv !== 'easy') L.push(...RT_BW_MID);
  if (lv === 'hard') L.push(rtPick([384, 768, 1024, 192]) * 1000, rtPick([3, 6, 8, 25, 40, 45]) * 1e6);
  return L.map(rtBw);
}
// 고를 때 20 · 50Mbps 가 자주 나오게 (30%)
function rtPickBw(L) { return Math.random() < 0.3 ? rtBw(rtPick([2e7, 5e7])) : rtPick(L || rtBwList()); }
function rtBwName(b) { return b.d ? `${b.nm} (${b.d})` : b.nm; }
function rtCost(bps) { return Math.max(1, Math.floor(1e8 / bps)); }
function rtCostWhy(b) {
  const raw = 1e8 / b.bps, c = rtCost(b.bps);
  const r = Number.isInteger(raw) ? String(raw) : raw.toFixed(raw < 1 ? 3 : 2).replace(/0+$/, '');
  return `${escHtml(rtBwName(b))}: 10<sup>8</sup> / ${b.bps.toLocaleString()} = ${r}${raw < 1 ? ' → 1 미만이므로 <b>1</b>' : Number.isInteger(raw) ? ` → <b>${c}</b>` : ` → 소수점 버림 <b>${c}</b>`}`;
}

// ════════════════════════════════════════════════════════
//  다른 AS 포함 라우팅 표 — 그림 데이터(틀)
//   노드 [이름, 'r' | 'pc', x, y, AS 번호], 링크 [끝 A, 끝 B, 'net/n', A 의 넷째 자리, B 의 넷째 자리, { via: [[x, y]], ls: 글자 쪽 }]
//   groups: 케이블 조건(위에서부터 먼저 맞는 것), 문제 글에 그대로 나온다
// ════════════════════════════════════════════════════════
const rtIsPcL = (A, B) => A.kind === 'pc' || B.kind === 'pc';
const rtRid = A => +String(A.id).replace(/\D/g, '');
const rtInR = (A, B, set) => A.kind === 'r' && B.kind === 'r' && set.includes(rtRid(A)) && set.includes(rtRid(B));
const rtTouch = (A, B, set) => (A.kind === 'r' && set.includes(rtRid(A))) || (B.kind === 'r' && set.includes(rtRid(B)));
const rtPair = (A, B, p, q) => A.kind === 'r' && B.kind === 'r' && ((rtRid(A) === p && rtRid(B) === q) || (rtRid(A) === q && rtRid(B) === p));
const RT_PC_G = { label: '라우터와 PC 케이블', test: rtIsPcL, bw: 1e8, fixed: true };

// 추가6 p.95 그림(AS 100 RIPv2 · AS 200 OSPF) — 위·아래 2단 균형 배치 (모든 라우터의 9시 시계방향 인터페이스 a·b·c 동일 유지)
function rtP95Nodes(y2) {
  return [['R1', 'r', 0.4, 0, 0], ['R2', 'r', 1.85, 0, 0], ['R3', 'r', 3.3, 0, 0], ['PC1', 'pc', 0.4, 0.85, 0], ['PC2', 'pc', 1.85, 0.85, 0], ['R4', 'r', 1.45, 1.35, 0], ['PC3', 'pc', 0.9, 2.08, 0], ['PC4', 'pc', 2.0, 2.08, 0],
    ['R5', 'r', 0.4, y2, 1], ['R6', 'r', 1.85, y2, 1], ['R7', 'r', 3.3, y2, 1], ['PC5', 'pc', 1.85, y2 + 0.85, 1], ['PC6', 'pc', 3.3, y2 + 0.85, 1], ['R8', 'r', 2.25, y2 + 1.35, 1], ['PC7', 'pc', 1.7, y2 + 2.08, 1], ['PC8', 'pc', 2.8, y2 + 2.08, 1]];
}
function rtP95Links() {
  // 위쪽 AS 100: PC 는 Router 1 · 2 아래, 아래쪽 AS 200: PC 는 Router 6 · 7 아래 (p.95 · 2018 그림)
  return [['R1', 'R2', '210.92.10.0/27', 1, 2], ['R2', 'R3', '210.92.10.32/27', 33, 34], ['R1', 'PC1', '210.92.10.64/27', 65, 66], ['R2', 'PC2', '210.92.10.96/27', 97, 98],
    ['R1', 'R4', '210.92.10.128/27', 129, 130], ['R3', 'R4', '210.92.10.160/27', 161, 162], ['R4', 'PC3', '210.92.10.192/27', 193, 194], ['R4', 'PC4', '210.92.10.224/27', 225, 226],
    ['R5', 'R6', '202.31.20.0/27', 1, 2], ['R6', 'R7', '202.31.20.32/27', 33, 34], ['R6', 'PC5', '202.31.20.64/27', 65, 66], ['R7', 'PC6', '202.31.20.96/27', 97, 98],
    ['R5', 'R8', '202.31.20.128/27', 129, 130], ['R7', 'R8', '202.31.20.160/27', 161, 162], ['R8', 'PC7', '202.31.20.192/27', 193, 194], ['R8', 'PC8', '202.31.20.224/27', 225, 226]];
}
// 2020 · 2021 · 2024 그림 (위 AS 1: PC1 – R1 / 아래 AS 2: R2 – R3 – R4, R2 왼쪽 진입으로 인터페이스 a·b·c 유지)
function rtY20Nodes() { return [['PC1', 'pc', 0.45, 0, 0], ['R1', 'r', 1.85, 0, 0], ['R2', 'r', 0.45, 1.45, 1], ['R3', 'r', 1.85, 1.45, 1], ['R4', 'r', 3.25, 1.45, 1], ['PC2', 'pc', 2.4, 2.2, 1]]; }
function rtY20Links() {
  return [['PC1', 'R1', '210.92.10.32/27', 33, 34], ['R1', 'R2', '10.10.10.0/24', 1, 2, { via: [[1.85, 0.72], [0, 0.72], [0, 1.45]] }], ['R2', 'R3', '202.31.20.0/27', 1, 2], ['R3', 'R4', '202.31.20.32/27', 33, 34],
    ['R3', 'PC2', '202.31.20.64/27', 65, 66, { via: [[2.4, 1.45]] }], ['R2', 'R4', '202.31.20.160/27', 162, 161, { via: [[0.45, 2.75], [3.25, 2.75]] }]];
}
const RT_AS_TPL = {
  p83: {
    stage: 1, title: '추가6 p.83 — RIP + BGP 한 줄', src: '추가6 p.83 (p.79~82 NEXT-HOP)',
    nodes: [['PC', 'pc', 1.45, 0, 0], ['R1', 'r', 0, 0, 0], ['R2', 'r', 0, 1.45, 1], ['R3', 'r', 1.45, 1.45, 1], ['R4', 'r', 2.9, 1.45, 1]],
    ases: [{ name: 'AS 100', proto: 'static', tag: '' }, { name: 'AS 200', proto: 'rip', tag: 'RIP' }],
    links: [['PC', 'R1', '200.1.10.0/24', 1, 2], ['R1', 'R2', '10.10.10.0/24', 1, 2], ['R2', 'R3', '202.31.10.0/24', 1, 2], ['R3', 'R4', '202.31.20.0/24', 1, 2]],
    groups: [], target: 'R4', bgpCost: null, cols: ['net', 'mask', 'cost', 'nh', 'if'], ebgp: ['R1', 'R2'],
    ask: 'Router4 의 최종 라우팅 테이블(RIP 로 배운 줄 + BGP 로 배운 줄)을 채우시오. 인터페이스: 왼쪽은 a, 오른쪽은 b.',
  },
  p95: {
    stage: 2, title: '추가6 p.93~96 — RIPv2 + OSPF + BGP', src: '추가6 p.93~96',
    nodes: rtP95Nodes(3.15),
    ases: [{ name: 'AS 100', proto: 'rip', tag: 'RIPv2' }, { name: 'AS 200', proto: 'ospf', tag: 'OSPF' }],
    links: rtP95Links().concat([['R3', 'R5', '10.10.10.0/24', 1, 2, { via: [[3.85, 0], [3.85, 2.58], [0, 2.58], [0, 3.15]] }]]),
    groups: [RT_PC_G, { label: '라우터와 라우터 케이블', test: () => true, bw: 1544000 }],
    target: 'R7', targets: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'], bgpCost: null, cols: ['net', 'mask', 'cost', 'nh', 'if'],
    ask: '{T} 의 라우팅 테이블(AS 안 프로토콜 + BGP)을 구성하시오.',
  },
  y2018: {
    stage: 3, year: 2018, title: '2018 기말 4번 (20점)', src: '2018-4 · 정답_대조표 2018-4',
    nodes: rtP95Nodes(3.15).concat([['R9', 'r', 4.65, 1.55, 2], ['PC9', 'pc', 4.65, 2.45, 2]]),
    ases: [{ name: 'AS 100', proto: 'rip', tag: 'RIPv2' }, { name: 'AS 200', proto: 'ospf', tag: 'OSPF' }, { name: 'AS 300', proto: 'static', tag: 'Static' }],
    links: rtP95Links().concat([
      ['R3', 'R5', '10.10.10.0/24', 1, 2, { via: [[3.75, 0], [3.75, 2.58], [0, 2.58], [0, 3.15]] }],
      ['R3', 'R9', '10.10.20.0/24', 1, 2, { via: [[4.65, 0]] }],
      ['R5', 'R9', '10.10.30.0/24', 1, 2, { via: [[0.4, 2.75], [4.05, 2.75], [4.05, 1.55]] }],
      ['R9', 'PC9', '200.50.30.0/24', 1, 2],
    ]),
    groups: [RT_PC_G, { label: 'Router 4, 8, 9 와 연결된 케이블', test: (A, B) => rtTouch(A, B, [4, 8, 9]), bw: 2e7 }, { label: 'Router 1, 2, 3, 5, 6, 7 상호 간에 연결된 케이블', test: () => true, bw: 1e7 }],
    target: 'R7', targets: ['R5', 'R6', 'R7', 'R8', 'R1', 'R2', 'R4'], bgpCost: 10, supernet: true, cols: ['net', 'mask', 'cost', 'nh'], lpAll: 100,
    ask: '아래 조건을 참고하여 그림의 네트워크에 대해 {T} 의 라우팅 테이블을 구성하시오. 수퍼넷팅이 가능하면 수행하여 작성.',
  },
  y2019: {
    stage: 3, year: 2019, title: '2019 기말 5번 (20점)', src: '2019-5 · 정답_대조표 2019-5',
    nodes: [['PC1', 'pc', 0, 0, 0], ['R1', 'r', 1.35, 0, 0], ['R2', 'r', 0.95, 0.9, 0], ['R3', 'r', 0.95, 1.85, 2], ['PC2', 'pc', 0.95, 2.75, 2],
      ['R4', 'r', 2.7, 0, 1], ['R5', 'r', 4.65, 0, 1], ['R6', 'r', 3.65, 1.55, 1], ['PC3', 'pc', 3.65, 2.45, 1], ['PC4', 'pc', 4.65, 1.35, 1]],
    ases: [{ name: 'AS 100', proto: 'rip', tag: 'RIPv2' }, { name: 'AS 200', proto: 'ospf', tag: 'OSPF' }, { name: 'AS 300', proto: 'static', tag: 'Static' }],
    links: [['PC1', 'R1', '210.92.10.32/27', 33, 34], ['R1', 'R2', '210.92.10.160/27', 161, 162], ['R1', 'R4', '10.10.10.0/24', 1, 2], ['R2', 'R3', '150.10.10.0/24', 1, 2], ['R3', 'PC2', '200.50.30.0/24', 1, 2],
      ['R4', 'R5', '202.31.20.0/27', 1, 2], ['R4', 'R6', '202.31.20.128/27', 129, 130], ['R6', 'R5', '202.31.20.160/27', 162, 161], ['R5', 'PC4', '202.31.20.96/27', 97, 98], ['R6', 'PC3', '202.31.20.192/27', 193, 194]],
    groups: [RT_PC_G, { label: 'Router 2, 3, 6 과 연결된 케이블', test: (A, B) => rtTouch(A, B, [2, 3, 6]), bw: 5e7 }, { label: 'Router 1, 4, 5 상호 간에 연결된 케이블', test: () => true, bw: 1e7 }],
    target: 'R5', targets: ['R4', 'R5', 'R6', 'R1', 'R2'], bgpCost: 10, cols: ['net', 'mask', 'cost', 'nh', 'if'],
    // 정답_대조표: Router 5 의 .97 · .161 쪽 인터페이스 글자(b · c 순서)는 미확정 → 기출 그대로에서는 채점 안 함
    ifOpen: ['202.31.20.96/27', '202.31.20.160/27', '202.31.20.128/27', '202.31.20.192/27', '10.10.10.0/24', '210.92.10.32/27', '210.92.10.160/27', '150.10.10.0/24', '200.50.30.0/24'],
    ask: '3개의 AS 로 구성된 네트워크. Intra-AS 는 그림, Inter-AS 는 BGP. 인터페이스는 9시부터 시계 방향 a, b, c. {T} 의 라우팅 테이블을 구성하시오. 수퍼넷팅(경로 요약)은 수행하지 않음.',
  },
  y2020: {
    stage: 3, year: 2020, title: '2020 기말 4번 (25점)', src: '2020-4 · 정답_대조표 2020-4',
    nodes: rtY20Nodes(), ases: [{ name: 'AS 1', proto: 'static', tag: '' }, { name: 'AS 2', proto: 'ospf', tag: 'OSPF' }], links: rtY20Links(),
    groups: [{ label: 'Router2 와 Router4 연결 케이블', test: (A, B) => rtPair(A, B, 2, 4), bw: 5e7 }, { label: 'Router2 와 Router3 연결 케이블', test: (A, B) => rtPair(A, B, 2, 3), bw: 1e8 }, { label: '다른 모든 케이블', test: () => true, bw: 1e7 }],
    target: 'R4', targets: ['R2', 'R3', 'R4'], bgpCost: 100, cols: ['net', 'mask', 'cost', 'nh', 'if'],
    ask: '2개의 AS. Intra-AS 는 OSPF, Inter-AS 는 BGP. 인터페이스는 9시부터 시계 방향 a, b, c. {T} 의 라우팅 테이블을 구성하시오.',
  },
  y2021: {
    stage: 3, year: 2021, title: '2021 기말 4번 (25점)', src: '2021-4 · 정답_대조표 2021-4',
    nodes: rtY20Nodes(), ases: [{ name: 'AS 1', proto: 'static', tag: '' }, { name: 'AS 2', proto: 'rip', tag: 'RIPv2' }], links: rtY20Links(),
    groups: [], target: 'R4', targets: ['R2', 'R3', 'R4'], bgpCost: null, cols: ['net', 'mask', 'cost', 'nh', 'if'],
    ask: '2개의 AS. Intra-AS 는 RIPv2, Inter-AS 는 BGP. 인터페이스는 9시부터 시계 방향 a, b, c. {T} 의 라우팅 테이블을 구성하시오. (홉 수가 같은 길이 있음)',
  },
  y2024: {
    stage: 3, year: 2024, title: '2024 기말 5번 (10점)', src: '2024-5 · 정답_대조표 2024-5',
    nodes: rtY20Nodes(), ases: [{ name: 'AS 1', proto: 'static', tag: '' }, { name: 'AS 2', proto: 'ospf', tag: 'OSPF' }], links: rtY20Links(),
    groups: [RT_PC_G, { label: 'Router (3, 4), (2, 4) 케이블', test: (A, B) => rtPair(A, B, 3, 4) || rtPair(A, B, 2, 4), bw: 5e7 }, { label: 'Router (1, 2), (2, 3) 케이블', test: () => true, bw: 1e7 }],
    target: 'R3', targets: ['R2', 'R3', 'R4'], bgpCost: null, cols: ['cost', 'nh'], rows: ['202.31.20.64/27', '210.92.10.32/27', '10.10.10.0/24'],
    ask: '{T} 의 라우팅 테이블 중 아래 3개 네트워크의 Cost 와 Next Hop 을 쓰시오. Intra-AS 라우팅 프로토콜은 OSPF.',
  },
  y2025: {
    stage: 3, year: 2025, title: '2025 기말 6번 (20점)', src: '2025-6 · 정답_대조표 2025-6',
    nodes: [['PCa', 'pc', 0, 0, 0], ['R1', 'r', 0, 1.0, 0], ['PCb', 'pc', 0, 3.45, 1], ['R2', 'r', 0, 2.45, 1],
      ['R3', 'r', 1.6, 1.0, 2], ['R4', 'r', 3.0, 1.0, 2], ['R5', 'r', 4.4, 1.0, 2], ['R6', 'r', 1.6, 2.45, 2], ['PCc', 'pc', 3.75, 1.75, 2]],
    ases: [{ name: 'AS (왼쪽 위)', proto: 'static', tag: '' }, { name: 'AS (왼쪽 아래)', proto: 'static', tag: '' }, { name: 'AS (오른쪽)', proto: 'ospf', tag: 'OSPF' }],
    links: [['PCa', 'R1', '210.92.10.32/27', 33, 34], ['PCb', 'R2', '200.10.10.0/24', 11, 12], ['R1', 'R3', '10.10.10.0/24', 21, 22], ['R1', 'R2', '10.10.20.0/24', 41, 42], ['R2', 'R6', '10.10.30.0/24', 31, 32],
      ['R3', 'R6', '10.10.40.0/24', 51, 52], ['R3', 'R4', '202.31.20.0/27', 1, 2], ['R4', 'R5', '202.31.20.32/27', 33, 34], ['R4', 'PCc', '202.31.20.64/27', 65, 66, { via: [[3.0, 1.75]] }], ['R5', 'R6', '202.31.20.160/27', 161, 162, { via: [[4.4, 2.45]] }]],
    groups: [RT_PC_G, { label: 'Router (3, 4) 케이블', test: (A, B) => rtPair(A, B, 3, 4), bw: 1e7 }, { label: '다른 Router 간 케이블', test: () => true, bw: 2e7 }],
    lp: [['R1', 'R2', 200], ['R1', 'R3', 100], ['R2', 'R6', 150]],
    target: 'R4', targets: ['R4', 'R5', 'R3', 'R6'], bgpCost: null, cols: ['cost', 'nh'],
    rows: ['202.31.20.64/27', '202.31.20.160/27', '10.10.10.0/24', '10.10.30.0/24', '210.92.10.32/27', '200.10.10.0/24'],
    header: ['PCc', 'PCa'],
    ask: '각 AS 내의 라우팅 프로토콜은 OSPF. ① {T} 의 라우팅 테이블 중 아래 네트워크의 Cost 와 Next Hop 을 쓰시오.',
  },
};
const RT_YEARS = ['y2018', 'y2019', 'y2020', 'y2021', 'y2024', 'y2025'];

// 틀 → 문제(sc). 숫자는 모두 정수 IP, 노드 · 링크는 번호로
function rtAsBuild(def) {
  const nodes = def.nodes.map(([id, kind, x, y, as]) => ({ id, kind, x, y, as, name: kind === 'r' ? 'Router ' + id.slice(1) : 'PC' + id.slice(2) }));
  const ix = id => nodes.findIndex(n => n.id === id);
  const links = def.links.map(([a, b, cidr, ha, hb, o]) => {
    const [base, n] = cidr.split('/'), ip = rtParseIp(base);
    return { a: ix(a), b: ix(b), ip, n: +n, ha: (ip & 0xFFFFFF00) + ha, hb: (ip & 0xFFFFFF00) + hb, via: (o && o.via) || null, ls: (o && o.ls) || 0, bw: null };
  });
  const sc = { key: def.key, def, title: def.title, src: def.src, year: def.year || null, stage: def.stage, nodes, links, ases: def.ases.map(a => ({ ...a })),
    target: ix(def.target), bgpCost: def.bgpCost == null ? null : def.bgpCost, supernet: !!def.supernet, cols: def.cols.slice(), rows: def.rows ? def.rows.slice() : null,
    groups: def.groups.map(g => ({ ...g })), lp: (def.lp || []).map(([p, q, v]) => ({ link: links.findIndex(l => (l.a === ix(p) && l.b === ix(q)) || (l.a === ix(q) && l.b === ix(p))), v })),
    lpAll: def.lpAll || null, header: def.header ? def.header.map(ix) : null, ebgp: def.ebgp ? def.ebgp.map(ix) : null, ifOpen: def.ifOpen ? def.ifOpen.slice() : [], ask: def.ask, variant: false };
  rtAsApplyGroups(sc);
  sc.ifl = rtIfLetters(sc);
  return sc;
}
function rtAsApplyGroups(sc) {
  sc.links.forEach(l => {
    const A = sc.nodes[l.a], B = sc.nodes[l.b], g = sc.groups.find(gr => gr.test(A, B));
    l.bw = g ? g.bw : null;
  });
}
// 인터페이스 글자: 라우터마다 링크가 나가는 방향을 9시부터 시계 방향으로 a, b, c … [추가6 p.20 · 55]
function rtLinkDir(sc, l, i) {
  const me = sc.nodes[i], o = l.a === i ? sc.nodes[l.b] : sc.nodes[l.a];
  const p = l.via && l.via.length ? (l.a === i ? l.via[0] : l.via[l.via.length - 1]) : [o.x, o.y];
  return [p[0] - me.x, p[1] - me.y];
}
function rtIfLetters(sc) {
  return sc.nodes.map((nd, i) => {
    if (nd.kind !== 'r') return {};
    const L = sc.links.map((l, k) => [l, k]).filter(([l]) => l.a === i || l.b === i);
    const ang = ([l]) => { const [dx, dy] = rtLinkDir(sc, l, i); let a = Math.atan2(dy, dx); if (a > Math.PI - 1e-9) a = -Math.PI; return a; };
    const out = {};
    L.sort((p, q) => ang(p) - ang(q)).forEach(([, k], j) => { out[k] = 'abcdefgh'[j]; });
    return out;
  });
}
function rtHostIp(sc, li, i) { const l = sc.links[li]; return l.a === i ? l.ha : l.hb; }
function rtLinkCidr(l) { return rtCidr(l.ip, l.n); }
function rtAsNum(as) { const m = String(as.name).match(/\d+/); return m ? m[0] : as.name; }

// ════════════════════════════════════════════════════════
//  풀이 엔진 — 표의 줄마다 Cost · Next Hop · Interface (같은 비용 길은 모두)
// ════════════════════════════════════════════════════════
function rtAsSolve(sc) {
  const N = sc.nodes, L = sc.links, t = sc.target, my = N[t].as, proto = sc.ases[my].proto;
  const isR = i => N[i].kind === 'r', ours = i => isR(i) && N[i].as === my;
  const w = l => (proto === 'rip' ? 1 : rtCost(l.bw)), lc = l => (proto === 'rip' ? 0 : rtCost(l.bw));
  // 우리 AS 라우터끼리 최단 거리 (Floyd — 그림이 작다)
  const R = N.map((n, i) => i).filter(ours), D = {}, INF = 1e15;
  R.forEach(i => { D[i] = {}; R.forEach(j => { D[i][j] = i === j ? 0 : INF; }); });
  const inner = L.map((l, k) => k).filter(k => ours(L[k].a) && ours(L[k].b));
  inner.forEach(k => { const l = L[k]; D[l.a][l.b] = Math.min(D[l.a][l.b], w(l)); D[l.b][l.a] = Math.min(D[l.b][l.a], w(l)); });
  R.forEach(k => R.forEach(i => R.forEach(j => { if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j]; })));
  const linkOf = (p, q) => inner.find(k => (L[k].a === p && L[k].b === q) || (L[k].a === q && L[k].b === p));
  // t 에서 X 로 가는 최단 길의 첫 이웃들
  const fh = X => inner.filter(k => L[k].a === t || L[k].b === t).map(k => [k, L[k].a === t ? L[k].b : L[k].a])
    .filter(([k, f]) => w(L[k]) + D[f][X] === D[t][X]).map(([k, f]) => ({ nh: rtStr(rtHostIp(sc, k, f)), ifc: sc.ifl[t][k], via: f, link: k }));
  const pathTo = (via, X) => { const p = [t]; let c = via; p.push(c); while (c !== X) { const nx = inner.map(k => [k, L[k].a === c ? L[k].b : L[k].b === c ? L[k].a : -1]).find(([k, n]) => n >= 0 && w(L[k]) + D[n][X] === D[c][X]); c = nx[1]; p.push(c); } return p; };
  // AS 연결(경계 링크) · BGP 출구
  const asAdj = sc.ases.map(() => new Set()), borders = [];
  L.forEach((l, k) => { if (isR(l.a) && isR(l.b) && N[l.a].as !== N[l.b].as) { asAdj[N[l.a].as].add(N[l.b].as); asAdj[N[l.b].as].add(N[l.a].as); borders.push(k); } });
  const asDist = (from, to) => {   // 우리 AS 를 거치지 않는 AS 거리
    if (from === to) return 0;
    const seen = new Set([from, my]), q = [[from, 0]];
    while (q.length) { const [a, d] = q.shift(); for (const b of asAdj[a]) { if (b === to) return d + 1; if (!seen.has(b)) { seen.add(b); q.push([b, d + 1]); } } }
    return Infinity;
  };
  const lpOf = k => { const e = sc.lp.find(x => x.link === k); return e ? e.v : (sc.lpAll || 100); };
  const exits = borders.filter(k => ours(L[k].a) || ours(L[k].b)).map(k => { const E = ours(L[k].a) ? L[k].a : L[k].b, Nb = E === L[k].a ? L[k].b : L[k].a; return { link: k, E, Nb, nAs: N[Nb].as, lp: lpOf(k), igp: D[t][E] }; });
  const bgpFor = destAs => {
    const c = exits.map(e => ({ ...e, path: 1 + asDist(e.nAs, destAs) })).filter(e => e.path < Infinity);
    if (!c.length) return null;
    const cmp = (p, q) => q.lp - p.lp || p.path - q.path || p.igp - q.igp;
    c.sort(cmp);
    const win = c[0], rest = c.slice(1);
    let stage = 'only';
    if (rest.length) {
      if (rest.every(e => e.lp < win.lp)) stage = 'lp';
      else if (rest.filter(e => e.lp === win.lp).every(e => e.path > win.path)) stage = 'path';
      else if (rest.filter(e => e.lp === win.lp && e.path === win.path).every(e => e.igp > win.igp)) stage = 'nh';
      else stage = 'tie';
    }
    const tie = stage === 'tie' && rest.some(e => cmp(e, win) === 0 && (e.E !== win.E || e.E === t));
    return { destAs, cands: c, win, stage: tie ? 'tie' : stage === 'tie' ? 'same' : stage };
  };
  const rows = [], bgp = {};
  const bgpMemo = a => (a in bgp ? bgp[a] : (bgp[a] = bgpFor(a)));
  L.forEach((l, k) => {
    const ends = [l.a, l.b], rr = ends.filter(isR), ourR = rr.filter(ours), other = rr.filter(i => !ours(i));
    const row = { k, ip: l.ip, n: l.n, cidr: rtLinkCidr(l), cat: '', req: true, cost: null, costOpen: false, cand: null, alts: [], nhOpen: false, ifOpen: false, path: [], note: '' };
    if (ourR.length) {
      row.cat = other.length ? 'border' : 'in';
      const c = ourR.map(X => ({ X, c: D[t][X] + lc(l) })), mn = Math.min(...c.map(x => x.c)), Xs = c.filter(x => x.c === mn).map(x => x.X);
      row.cost = mn; row.Xs = Xs;
      if (Xs.includes(t)) { row.alts = [{ nh: 'C', ifc: sc.ifl[t][k], via: null, link: k }]; row.path = [t]; }
      else {
        const seen = new Set();
        Xs.forEach(X => fh(X).forEach(a => { if (!seen.has(a.via)) { seen.add(a.via); row.alts.push({ ...a, X }); } }));
        row.path = pathTo(row.alts[0].via, row.alts[0].X);
      }
      if (row.cat === 'border') {
        row.req = false;
        const nAs = N[other[0]].as, b = bgpMemo(nAs);
        row.nAs = nAs;
        if (b && b.win.link !== k) { row.costOpen = row.nhOpen = row.ifOpen = true; row.split = b; }
      }
    } else {
      row.cat = 'ext';
      const dests = [...new Set(rr.map(i => N[i].as))];
      row.req = dests.length === 1;
      const bs = dests.map(bgpMemo).filter(Boolean);
      if (!bs.length) { row.cat = 'none'; rows.push(row); return; }
      const b = bs.sort((p, q) => q.win.lp - p.win.lp || p.win.path - q.win.path || p.win.igp - q.win.igp)[0];
      row.bgp = b; row.destAs = b.destAs;
      // 다른 두 AS 사이 링크: 두 AS 쪽 출구가 서로 다른 Next Hop 을 주면 답이 갈림 → 채점 안 함 (무작위 생성에선 버림)
      if (bs.length > 1) {
        const nhOf = bb => (bb.win.E === t ? 'e' + bb.win.link : fh(bb.win.E).map(a => a.nh).sort().join());
        if (new Set(bs.map(nhOf)).size > 1) { row.amb = true; row.nhOpen = row.ifOpen = true; }
      }
      const E = b.win.E;
      if (E === t) { row.alts = [{ nh: rtStr(rtHostIp(sc, b.win.link, b.win.Nb)), ifc: sc.ifl[t][b.win.link], via: b.win.Nb, link: b.win.link, ebgp: true }]; row.path = [t]; }
      else { row.alts = fh(E).map(a => ({ ...a, X: E })); row.path = pathTo(row.alts[0].via, E); }
      row.costOpen = true;
      row.cand = { igp: D[t][E], bgp: sc.bgpCost, v: sc.bgpCost == null ? null : D[t][E] + sc.bgpCost, E };
    }
    rows.push(row);
  });
  // 수퍼넷팅(2018): AS 밖 줄은 형제 블록을 묶은 줄이 정답, AS 안은 묶어도 · 안 묶어도 정답
  const sig = r => r.alts.map(a => a.nh).sort().join(',') + '|' + (r.cat === 'ext' ? 'x' + r.destAs : 'i' + r.cost);
  const merge = (list, mk) => {
    let cur = list.slice(), changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < cur.length && !changed; i++) for (let j = i + 1; j < cur.length && !changed; j++) {
        const p = cur[i], q = cur[j];
        if (p.n === q.n && p.n > 8 && sig(p) === sig(q) && rtNet(p.ip, p.n - 1) === rtNet(q.ip, q.n - 1)) {
          const m = mk(p, q); cur = cur.filter(x => x !== p && x !== q).concat([m]); changed = true;
        }
      }
    }
    return cur;
  };
  const mk = (p, q) => ({ ...p, ip: rtNet(p.ip, p.n - 1), n: p.n - 1, cidr: rtCidr(rtNet(p.ip, p.n - 1), p.n - 1), members: (p.members || [p]).concat(q.members || [q]), k: -1 });
  let altRows = [];
  if (sc.supernet) {
    const ext = rows.filter(r => r.cat === 'ext' && r.req), keep = rows.filter(r => !(r.cat === 'ext' && r.req));
    const merged = merge(ext, mk);
    rows.length = 0; rows.push(...keep, ...merged);
    altRows = merge(rows.filter(r => r.cat === 'in'), mk).filter(r => r.members);
  }
  rows.forEach(r => {
    if (sc.ifOpen.includes(r.cidr) && !sc.variant) r.ifOpen = true;
    if (r.alts.length > 1) r.tie = true;
  });
  // 고정 줄(2024 · 2025): 문제에 나온 줄만, 모두 필수
  let ask = rows.filter(r => r.cat !== 'none');
  if (sc.rows) ask = sc.rows.map(c => { const r = rows.find(x => x.cidr === c); return r ? { ...r, req: true } : null; }).filter(Boolean);
  ask.sort((p, q) => (p.ip - q.ip) || (p.n - q.n));
  // 2025 ②: 마지막 홉 헤더 (MAC = IP 넷째 자리)
  let header = null;
  if (sc.header) {
    const [s, d] = sc.header, ls = L.findIndex(l => l.a === s || l.b === s), ld = L.findIndex(l => l.a === d || l.b === d);
    const rD = L[ld].a === d ? L[ld].b : L[ld].a, sIp = rtHostIp(sc, ls, s), dIp = rtHostIp(sc, ld, d), rIp = rtHostIp(sc, ld, rD);
    header = { link: ld, router: rD, sIp: rtStr(sIp), dIp: rtStr(dIp), sMac: String(rIp & 255), dMac: String(dIp & 255), firstMac: String(rtHostIp(sc, ls, s) & 255) };
  }
  // p.83: eBGP 메시지 (보내는 AS 안 네트워크, NEXT-HOP = 보내는 라우터의 경계 IP, AS-PATH = 보내는 AS 번호)
  let ebgp = null;
  if (sc.ebgp) {
    const [fr, to] = sc.ebgp, k = L.findIndex(l => (l.a === fr && l.b === to) || (l.a === to && l.b === fr)), fAs = N[fr].as;
    const nets = L.filter(l => [l.a, l.b].filter(isR).every(i => N[i].as === fAs) && [l.a, l.b].some(isR)).map(rtLinkCidr);
    ebgp = { link: k, from: fr, to, nets, nh: rtStr(rtHostIp(sc, k, fr)), path: rtAsNum(sc.ases[fAs]) };
  }
  return { proto, my, D, R, inner, rows, ask, altRows, exits, bgp, header, ebgp, w, lc, lpOf };
}

// ════════════════════════════════════════════════════════
//  변형(같은 틀 무작위): /27 자리 섞기 · 케이블 속도 · BGP 비용 · LOCAL_PREF · 묻는 라우터
// ════════════════════════════════════════════════════════
const RT_BW_POOL = [1e7, 2e7, 5e7, 1e8, 1544000, 2048000];
function rtAsVariant(key) {
  const def = RT_AS_TPL[key];
  for (let tries = 0; tries < 300; tries++) {
    const d = { ...def, key, nodes: def.nodes.map(n => n.slice()), links: def.links.map(l => l.slice()), groups: def.groups.map(g => ({ ...g })) };
    // /27 자리 섞기 (202.31.20.0/24 · 210.92.10.0/24 를 /27 로 나눈 8칸 중 아무 칸)
    ['202.31.20', '210.92.10'].forEach(b => {
      const L = d.links.filter(l => l[2].startsWith(b + '.') && l[2].endsWith('/27'));
      const slots = rtShuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, L.length);
      L.forEach((l, i) => {
        const s = slots[i] * 32, pcA = /^PC/.test(l[0]), pcB = /^PC/.test(l[1]);
        const sw = pcA ? true : pcB ? false : Math.random() < 0.5;
        l[2] = `${b}.${s}/27`; l[3] = s + (sw ? 2 : 1); l[4] = s + (sw ? 1 : 2);
      });
    });
    // 케이블 속도 (PC 케이블은 그대로 Fast Ethernet)
    const pool = rtShuffle(RT_BW_POOL);
    d.groups.forEach((g, i) => { if (!g.fixed) g.bw = pool[i % pool.length]; });
    if (def.bgpCost != null) d.bgpCost = rtPick([10, 20, 50, 100]);
    if (def.targets) d.target = rtPick(def.targets);
    if (key === 'y2025') {
      // 1/3 은 왼쪽 두 AS 를 하나로 합친 변형(출구 둘이 같은 AS 로 → LOCAL_PREF 같으면 NEXT-HOP 이 결정)
      const mergeLeft = Math.random() < 0.35;
      if (mergeLeft) { d.nodes.forEach(n => { if (n[4] === 1) n[4] = 0; }); d.ases = [{ name: 'AS (왼쪽)', proto: 'static', tag: '' }, { name: 'AS (빈 자리)', proto: 'static', tag: '' }, def.ases[2]]; }
      const v = rtPick([[100, 150], [150, 100], [200, 100], [100, 100], [150, 150], [100, 200]]);
      d.lp = (mergeLeft ? [] : [['R1', 'R2', rtPick([100, 200, 300])]]).concat([['R1', 'R3', v[0]], ['R2', 'R6', v[1]]]);
      d.mergeLeft = mergeLeft;
    }
    const sc = rtAsBuild(d);
    sc.variant = true; sc.key = key; sc.mergeLeft = !!d.mergeLeft;
    if (d.mergeLeft) sc.ases[1].hidden = true;
    sc.title = def.title.replace(/ \(\d+점\)/, '') + ' · 같은 틀 무작위';
    let sol;
    try { sol = rtAsSolve(sc); } catch (e) { continue; }
    if (Object.values(sol.bgp).some(b => b && b.stage === 'tie')) continue;
    if (sol.rows.some(r => r.alts.length > 2)) continue;
    // 고정 줄 문제: 줄 고르기 (AS 안 · 경계 · AS 밖 섞기)
    if (def.rows) {
      const pool2 = sol.rows.filter(r => r.cat !== 'none' && !r.members);
      const pick = (cat, k) => rtShuffle(pool2.filter(r => r.cat === cat && !r.costOpen)).slice(0, k);
      const pickX = k => rtShuffle(pool2.filter(r => r.cat === 'ext' && r.req)).slice(0, k);
      const want = def.rows.length === 3 ? pick('in', 1).concat(pick('border', 1), pickX(1)) : pick('in', 2).concat(pick('border', 1), pool2.filter(r => r.cat === 'border' && r.costOpen).slice(0, 1), pickX(2));
      while (want.length < def.rows.length) { const r = rtPick(pool2.filter(x => !want.includes(x) && x.cat === 'in')); if (!r) break; want.push(r); }
      sc.rows = want.map(r => r.cidr);
      sol = rtAsSolve(sc);
    }
    sc.sol = sol;
    return sc;
  }
  throw new Error('변형 생성 실패');
}
// ① 단계 무작위: AS 100 (PC + 라우터 1~2) — BGP — AS 200 (라우터 2~4, RIP 또는 OSPF)
function rtP83Random() {
  const k1 = prRand(1, 2), k2 = prRand(2, 4), ospf = Math.random() < 0.4;
  const nodes = [['PC', 'pc', 0, 0, 0]], links = [];
  let x = 1.25, prev = 'PC';
  for (let i = 1; i <= k1; i++) { nodes.push(['R' + i, 'r', x, 0, 0]); links.push([prev, 'R' + i, `200.1.${i * 10}.0/24`, 1, 2]); prev = 'R' + i; x += 1.35; }
  nodes.push(['R' + (k1 + 1), 'r', x, 0, 1]); links.push([prev, 'R' + (k1 + 1), '10.10.10.0/24', 1, 2]); prev = 'R' + (k1 + 1); x += 1.35;
  for (let i = k1 + 2; i <= k1 + k2; i++) { nodes.push(['R' + i, 'r', x, 0, 1]); links.push([prev, 'R' + i, `202.31.${(i - k1 - 1) * 10}.0/24`, 1, 2]); prev = 'R' + i; x += 1.35; }
  const lanOn = Math.random() < 0.5;
  if (lanOn) { const r = 'R' + (k1 + k2); nodes.push(['PC2', 'pc', x - 1.35, 0.95, 1]); links.push([r, 'PC2', `202.31.${k2 * 10}.0/24`, 1, 2]); }
  const def = { ...RT_AS_TPL.p83, key: 'p83', nodes, links, ases: [{ name: 'AS 100', proto: 'static', tag: '' }, { name: 'AS 200', proto: ospf ? 'ospf' : 'rip', tag: ospf ? 'OSPF' : 'RIP' }],
    target: 'R' + prRand(k1 + 1, k1 + k2), ebgp: ['R' + k1, 'R' + (k1 + 1)],
    groups: ospf ? [RT_PC_G, { label: 'AS 200 라우터 사이 케이블', test: () => true, bw: rtPick([1e7, 2e7, 5e7, 1544000]) }] : [],
    ask: '{T} 의 최종 라우팅 테이블(AS 안 프로토콜로 배운 줄 + BGP 로 배운 줄)을 채우시오. 인터페이스는 9시부터 시계 방향(왼쪽 a, 오른쪽 b, 아래 c).' };
  const sc = rtAsBuild(def);
  sc.variant = true; sc.key = 'p83'; sc.title = '추가6 p.83 꼴 · 무작위';
  sc.sol = rtAsSolve(sc);
  return sc;
}
function rtP95Variant(target, speeds) {
  const def = { ...RT_AS_TPL.p95, key: 'p95', target, groups: RT_AS_TPL.p95.groups.map(g => ({ ...g })) };
  if (speeds) {
    const [a, b, c] = rtShuffle(RT_BW_POOL);
    def.groups = [RT_PC_G, { label: 'Router 4, 8 과 연결된 케이블', test: (A, B) => rtTouch(A, B, [4, 8]), bw: a }, { label: 'Router 3 – Router 5 (BGP) 케이블', test: (A, B) => rtPair(A, B, 3, 5), bw: c }, { label: '다른 라우터 사이 케이블', test: () => true, bw: b }];
  }
  const sc = rtAsBuild(def);
  sc.key = 'p95'; sc.variant = !!speeds;
  if (speeds) sc.title = '추가6 p.95 그림 · 케이블 속도 바꿈';
  sc.sol = rtAsSolve(sc);
  return sc;
}
function rtAsMake(key, rand, target) {
  if (key === 'p83') return rand ? rtP83Random() : (() => { const s = rtAsBuild({ ...RT_AS_TPL.p83, key }); s.key = key; s.sol = rtAsSolve(s); return s; })();
  if (key === 'p95') return rtP95Variant(target || rtPick(RT_AS_TPL.p95.targets), rand);
  if (rand) return rtAsVariant(key);
  const sc = rtAsBuild({ ...RT_AS_TPL[key], key });
  sc.key = key; sc.sol = rtAsSolve(sc);
  return sc;
}
function rtAsTName(sc) { return sc.nodes[sc.target].name; }
function rtAsConds(sc) {
  const out = [];
  const used = new Set(sc.links.map(l => l.bw));
  sc.groups.forEach(g => { if (sc.links.some(l => sc.groups.find(x => x.test(sc.nodes[l.a], sc.nodes[l.b])) === g)) out.push(`${g.label}: <b>${escHtml(rtBwNm(g.bw))}</b>`); });
  if (!sc.groups.length && sc.ases[sc.nodes[sc.target].as].proto === 'rip') out.push('케이블 속도 조건 없음 (RIP = 홉 수)');
  if (sc.lpAll) out.push(`LOCAL_PREF 값은 모두 <b>${sc.lpAll}</b>`);
  sc.lp.forEach(e => { const l = sc.links[e.link]; out.push(`${sc.nodes[l.a].name} 과 ${sc.nodes[l.b].name} 를 연결하는 인터페이스의 LOCAL_PREF 값: <b>${e.v}</b>`); });
  if (sc.bgpCost != null) out.push(`BGP 에 대한 비용(Cost) 값: <b>${sc.bgpCost}</b>`);
  if (sc.supernet) out.push('수퍼넷팅이 가능하면 수행하여 테이블 작성');
  void used;
  return out;
}

// ════════════════════════════════════════════════════════
//  그림 (SVG) — 문제와 같은 데이터에서 그린다
//   hl = { links: { 링크 번호: 'path' | 'dest' | 'exit' | 'last' | 'sub' }, nodes: Set, ifs: [[라우터, 링크]], done: Set, cur, dist: { 라우터: 값 } }
//   aid = { addr, ifc, cost }
// ════════════════════════════════════════════════════════
const RT_SX = 112, RT_SY = 100;
function rtPx(sc, p) { return [64 + p[0] * RT_SX, 74 + p[1] * RT_SY]; }
function rtLinkPts(sc, l) { const A = sc.nodes[l.a], B = sc.nodes[l.b]; return [[A.x, A.y]].concat(l.via || [], [[B.x, B.y]]).map(p => rtPx(sc, p)); }
function rtAsBoxes(sc) {
  return sc.ases.map((as, k) => {
    if (as.hidden) return null;
    const pts = [], topHasPc = [];
    sc.nodes.forEach(n => { if (n.as === k) { const p = rtPx(sc, [n.x, n.y]); pts.push(p); topHasPc.push([p[1], n.kind === 'pc']); } });
    sc.links.forEach(l => { if (sc.nodes[l.a].as === k && sc.nodes[l.b].as === k && l.via) l.via.forEach(p => pts.push(rtPx(sc, p))); });
    if (!pts.length) return null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), minY = Math.min(...ys);
    const padT = topHasPc.some(([y, pc]) => pc && y <= minY + 1) ? 58 : 50;
    return { k, x: Math.min(...xs) - 40, y: minY - padT, w: Math.max(...xs) - Math.min(...xs) + 80, h: Math.max(...ys) - minY + padT + 38 };
  });
}
function rtAsSvg(sc, hl, aid, zoom) {
  hl = hl || {}; aid = aid || {};
  const N = sc.nodes, my = N[sc.target].as, boxes = rtAsBoxes(sc);
  let s = '';
  boxes.forEach(b => {
    if (!b) return;
    const as = sc.ases[b.k];
    s += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="14" class="rt-asbox${b.k === my ? ' me' : ''}"/>`;
    s += `<text x="${b.x + 10}" y="${b.y + 17}" class="rt-asname">${escHtml(as.name)}${as.tag ? ' · ' + escHtml(as.tag) : ''}</text>`;
  });
  const labs = [], bb = boxes.filter(Boolean);
  const maxBoxX = bb.length ? Math.max(...bb.map(b => b.x + b.w)) : 400;
  let maxLabX = maxBoxX;
  sc.links.forEach((l, k) => {
    const P = rtLinkPts(sc, l), bgp = N[l.a].kind === 'r' && N[l.b].kind === 'r' && N[l.a].as !== N[l.b].as;
    const cls = (hl.links && hl.links[k]) || '';
    s += `<polyline points="${P.map(p => p.join(',')).join(' ')}" class="rt-lk${bgp ? ' bgp' : ''}${cls ? ' ' + cls : ''}${hl.links && !cls && hl.dim ? ' dim' : ''}"/>`;
    // 가장 긴 선분 가운데에 네트워크 주소
    let bi = 0, bl = -1;
    for (let i = 0; i + 1 < P.length; i++) { const d = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d > bl) { bl = d; bi = i; } }
    const [p, q] = [P[bi], P[bi + 1]], mx = (p[0] + q[0]) / 2, my2 = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if (ny > 0 || (Math.abs(ny) < 1e-6 && nx < 0)) { nx = -nx; ny = -ny; }
    if (l.ls) { nx *= l.ls; ny *= l.ls; }
    const vert = Math.abs(dx) < 1e-6, horiz = Math.abs(dy) < 1e-6;
    const cidr = rtLinkCidr(l), estW = cidr.length * 6.6;
    const tx = vert ? mx + (aid.cost && l.bw ? 18 : 7) : mx + nx * 10, ty = vert ? my2 + 4 : my2 + ny * 10 + (horiz ? -1 : 4);
    const anc = vert ? 'start' : 'middle';
    if (anc === 'start') maxLabX = Math.max(maxLabX, tx + estW);
    else if (anc === 'middle') maxLabX = Math.max(maxLabX, tx + estW / 2);
    labs.push(`<text x="${tx}" y="${ty}" text-anchor="${anc}" class="rt-nt${cls ? ' on' : ''}">${cidr}</text>`);
    if (aid.cost && l.bw) labs.push(`<rect x="${mx - 14}" y="${my2 - 9}" width="28" height="18" rx="9" class="rt-cchip"/><text x="${mx}" y="${my2 + 4}" text-anchor="middle" class="rt-cnum">${rtCost(l.bw)}</text>`);
    const lp = sc.lp.find(e => e.link === k);
    if (lp && aid.cost) labs.push(`<text x="${vert ? mx - 7 : mx - nx * 12}" y="${vert ? my2 + 18 : my2 - ny * 12 + 4}" text-anchor="${vert ? 'end' : 'middle'}" class="rt-lp">LP ${lp.v}</text>`);
    // 끝마다 넷째 자리 · 인터페이스 글자
    [[l.a, P[0], P[1], l.ha], [l.b, P[P.length - 1], P[P.length - 2], l.hb]].forEach(([i, e, f, ip]) => {
      const ux = (f[0] - e[0]) / (Math.hypot(f[0] - e[0], f[1] - e[1]) || 1), uy = (f[1] - e[1]) / (Math.hypot(f[0] - e[0], f[1] - e[1]) || 1);
      const r = N[i].kind === 'r' ? 19 : 14;
      if (aid.addr) {
        const dist = vert ? (r + 10) : (r + 15);
        const hx = vert ? e[0] + 10 : e[0] + ux * dist - nx * 11;
        const hy = e[1] + uy * dist - (vert ? 0 : ny * 11) + 4;
        labs.push(`<text x="${hx}" y="${hy}" text-anchor="${vert ? 'start' : 'middle'}" class="rt-host">.${ip & 255}</text>`);
      }
      if (N[i].kind === 'r') {
        const forced = (hl.ifs || []).some(([a, b]) => a === i && b === k);
        if (aid.ifc || forced) {
          const L = sc.ifl[i][k], bx = e[0] + ux * 30, by = e[1] + uy * 30;
          labs.push(`<circle cx="${bx}" cy="${by}" r="8.5" class="rt-ifb${forced ? ' on' : ''}"/><text x="${bx}" y="${by + 3.8}" text-anchor="middle" class="rt-ift${forced ? ' on' : ''}">${L}</text>`);
        }
      }
    });
  });
  N.forEach((n, i) => {
    const [x, y] = rtPx(sc, [n.x, n.y]), me = i === sc.target, on = hl.nodes && hl.nodes.has(i);
    if (n.kind === 'r') {
      const st = hl.done && hl.done.has(i) ? ' done' : '', cur = hl.cur === i ? ' cur' : '';
      s += `<circle cx="${x}" cy="${y}" r="18" class="rt-rt${me ? ' me' : ''}${on ? ' on' : ''}${st}${cur}"/>`;
      s += `<text x="${x}" y="${y + 4.5}" text-anchor="middle" class="rt-rn${me ? ' me' : ''}">${escHtml(n.id)}</text>`;
      if (hl.dist && i in hl.dist) s += `<rect x="${x - 17}" y="${y - 39}" width="34" height="17" rx="8.5" class="rt-dchip${hl.done && hl.done.has(i) ? ' fix' : ''}"/><text x="${x}" y="${y - 26.5}" text-anchor="middle" class="rt-dnum">${hl.dist[i] >= 1e14 ? '∞' : hl.dist[i]}</text>`;
    } else {
      const pcLink = sc.links.find(l => l.a === i || l.b === i);
      const nb = pcLink ? N[pcLink.a === i ? pcLink.b : pcLink.a] : null;
      const lblAbove = nb && nb.y > n.y + 0.05 && Math.abs(nb.x - n.x) < 0.05;
      s += `<g class="rt-pc${on ? ' on' : ''}"><rect x="${x - 12}" y="${y - 10}" width="24" height="16" rx="3"/><line x1="${x}" y1="${y + 6}" x2="${x}" y2="${y + 11}"/><line x1="${x - 7}" y1="${y + 11}" x2="${x + 7}" y2="${y + 11}"/></g>`;
      s += `<text x="${x}" y="${lblAbove ? y - 15 : y + 25}" text-anchor="middle" class="rt-pcn">${/\d/.test(n.id) ? escHtml(n.name) : 'PC'}</text>`;
    }
  });
  s += labs.join('');
  const W = Math.max(maxBoxX + 16, Math.ceil(maxLabX) + 12), H = Math.max(...bb.map(b => b.y + b.h)) + 12;
  const z = zoom === 'fit' || zoom == null ? null : +zoom;
  const cls = z ? 'rt-svg' : 'rt-svg rt-svg-fit';
  return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" ${z ? `width="${Math.round(W * z)}" height="${Math.round(H * z)}"` : `width="${Math.round(W)}" height="${Math.round(H)}"`} role="img" aria-label="네트워크 그림">${s}</svg>`;
}

// ════════════════════════════════════════════════════════
//  풀이 단계 (단계 넘기기) — 그림 강조와 설명을 같은 데이터에서
// ════════════════════════════════════════════════════════
function rtSpfTrace(sc, sol) {
  const t = sc.target, R = sol.R, L = sc.links, dist = {}, prev = {}, done = [], steps = [];
  R.forEach(i => { dist[i] = 1e15; prev[i] = -1; });
  dist[t] = 0;
  while (done.length < R.length) {
    let u = -1;
    R.forEach(i => { if (!done.includes(i) && (u < 0 || dist[i] < dist[u] || (dist[i] === dist[u] && i < u))) u = i; });
    if (u < 0 || dist[u] >= 1e15) break;
    done.push(u);
    const upd = [];
    sol.inner.forEach(k => {
      const l = L[k], v = l.a === u ? l.b : l.b === u ? l.a : -1;
      if (v < 0 || done.includes(v)) return;
      const nd = dist[u] + sol.w(l);
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; upd.push(v); }
    });
    steps.push({ u, dist: { ...dist }, prev: { ...prev }, done: done.slice(), upd });
  }
  return steps;
}
function rtNodeNm(sc, i) { return sc.nodes[i].id; }
function rtPathLinks(sc, sol, path) { const o = {}; for (let i = 0; i + 1 < path.length; i++) { const k = sol.inner.find(q => { const l = sc.links[q]; return (l.a === path[i] && l.b === path[i + 1]) || (l.b === path[i] && l.a === path[i + 1]); }); if (k != null) o[k] = 'path'; } return o; }
function rtCostSum(sc, sol, row) {
  // 경로 비용 식: 지나는 링크(라우터가 내보내는 쪽) + 목적지 링크
  if (sol.proto === 'rip') return `${row.path.length - 1}`;
  const parts = [];
  for (let i = 0; i + 1 < row.path.length; i++) { const k = Object.keys(rtPathLinks(sc, sol, [row.path[i], row.path[i + 1]]))[0]; parts.push(rtCost(sc.links[k].bw)); }
  if (row.cat !== 'ext' && row.k >= 0) parts.push(rtCost(sc.links[row.k].bw));
  return parts.join(' + ');
}
function rtRowWhere(sc, row) {
  if (row.k < 0) return `${row.members.length}개 묶음`;
  const l = sc.links[row.k];
  return `${sc.nodes[l.a].id} – ${sc.nodes[l.b].id}`;
}
function rtBgpFlow(sc, sol, b) {
  if (!b) return '';
  const st = { only: 0, lp: 1, path: 2, nh: 3, same: 3, tie: 4 }[b.stage];
  const box = (n, h, s) => `<div class="rt-fl${st === n ? ' on' : st > n && st !== 0 ? ' pass' : ''}"><b>${n}</b> ${h}<small>${s}</small></div>`;
  const dest = sc.ases[b.destAs];
  const rows = b.cands.map(e => {
    const l = sc.links[e.link], win = e === b.win;
    return `<tr class="${win ? 'win' : ''}"><td>${sc.nodes[e.E].id} → ${sc.nodes[e.Nb].id} <small>(${rtLinkCidr(l)})</small></td><td class="${st === 1 ? 'k' : ''}">${e.lp}</td><td class="${st === 2 ? 'k' : ''}">${e.path} <small>AS</small></td><td class="${st === 3 ? 'k' : ''}">${e.igp}</td><td>${win ? '✔ 선택' : ''}</td></tr>`;
  }).join('');
  const why = { 0: '출구가 하나뿐 → 그 출구', 1: 'LOCAL_PREF 가 가장 큰 출구가 하나 → 여기서 결정 [p.87]', 2: 'LOCAL_PREF 가 같아 AS-PATH(거치는 AS 수)가 짧은 쪽 [p.90]', 3: 'LOCAL_PREF · AS-PATH 가 같아 NEXT-HOP(출구 라우터)까지 AS 안 비용이 작은 쪽 [p.91]', 4: '세 기준이 모두 같음 — 강의 범위 밖(기타 기준)' }[st];
  return `<div class="rt-bgp"><div class="rt-bgph">목적지 <b>${escHtml(dest.name)}</b> 쪽 네트워크 — 출구 고르기 [추가6 p.85]</div>
    <div class="rt-flow">${box(1, 'LOCAL_PREF', '큰 값')}<span class="rt-arr">→</span>${box(2, 'AS-PATH', '짧은 것')}<span class="rt-arr">→</span>${box(3, 'NEXT-HOP', '가까운 것')}</div>
    <div class="pr-tablewrap"><table class="pr-table rt-t rt-bt"><tr><th>출구(경계 링크)</th><th>LOCAL_PREF</th><th>AS-PATH 길이</th><th>출구까지 AS 안 비용</th><th></th></tr>${rows}</table></div>
    <div class="rt-note">${why}</div></div>`;
}
function rtLpNote(sc, sol) {
  const my = sc.nodes[sc.target].as, out = [];
  sc.lp.forEach(e => {
    const l = sc.links[e.link];
    if (sc.nodes[l.a].as !== my && sc.nodes[l.b].as !== my) out.push(`${sc.nodes[l.a].id} – ${sc.nodes[l.b].id} 의 LOCAL_PREF ${e.v} 는 다른 AS 안에서 쓰는 값 — LOCAL_PREF 는 iBGP 로 <b>자기 AS 안에서만</b> 전파되고 eBGP 로는 안 넘어오므로 ${sc.nodes[sc.target].id} 의 표에는 영향 없음 [p.87] (방해 조건)`);
  });
  return out.map(x => `<div class="rt-warn">⚠ ${x}</div>`).join('');
}
// /24 를 /n(25~30)으로 나눈 칸 막대 — 그림의 링크가 어느 칸인지
function rtSubSplit(l) { return l.n > 24 && l.n < 31; }
function rtSub27Html(sc) {
  const bases = {};
  sc.links.forEach(l => { if (rtSubSplit(l)) { const b = ((l.ip & 0xFFFFFF00) >>> 0) + '/' + l.n; (bases[b] = bases[b] || []).push(l); } });
  return Object.keys(bases).map(key => {
    const [b0, n0] = key.split('/'), b = +b0, n = +n0, size = 2 ** (32 - n), S = 256 / size;
    const bar = [...Array(S).keys()].map(i => {
      const l = bases[key].find(x => (x.ip & 255) === i * size);
      return `<div class="rt-sbk${l ? ' used' : ''}"><b>.${i * size}</b><small>${l ? `${sc.nodes[l.a].id}–${sc.nodes[l.b].id}` : '안 씀'}</small></div>`;
    }).join('');
    return `<div class="rt-sub"><div class="rt-subh"><span class="rt-mono">${rtStr(b)}/24</span> 를 /${n} 로 → ${S}칸, 칸마다 ${size}개 (마스크 <span class="rt-mono">${rtStr(rtMask(n))}</span>)</div><div class="rt-sbar" style="grid-template-columns:repeat(${Math.min(S, 8)}, minmax(0, 1fr))">${bar}</div>
      <div class="rt-note">칸 하나 = 네트워크 주소 .k · 쓸 수 있는 주소 .k+1 ~ .k+${size - 2} · 브로드캐스트 .k+${size - 1} (예: .${size * 2} 칸 → .${size * 2 + 1} ~ .${size * 3 - 2}, .${size * 3 - 1}) [추가3 서브넷팅]</div></div>`;
  }).join('');
}
function rtAsSteps(sc, sol) {
  const steps = [], all = {}, my = sc.nodes[sc.target].as, T = sc.nodes[sc.target].id;
  const asTag = sc.ases[my].tag || sc.ases[my].proto.toUpperCase();
  // 1. 조건 → 링크 비용
  if (sol.proto === 'ospf') {
    const bws = [...new Set(sc.links.filter(l => l.bw).map(l => l.bw))];
    steps.push({ t: '① 케이블 → 링크 비용', h: `<div class="rt-note">OSPF 비용 = 10<sup>8</sup> / 대역폭(bps), 소수점 버림, 1 미만이면 1 [p.49]. 그림의 동그라미 숫자가 링크 비용입니다.</div>${bws.map(b => `<div class="rt-cl">${rtCostWhy(rtBw(b))}</div>`).join('')}`, hl: { links: {} }, aid: { cost: 1, addr: 1 } });
  } else steps.push({ t: '① RIP 은 홉 수', h: `<div class="rt-note">RIP 메트릭 = 목적지까지 거치는 라우터 수. 직접 연결 0, 이웃 하나 건널 때마다 +1 (케이블 속도는 안 봄) [p.9 · 10].</div>${sc.groups.length ? '<div class="rt-warn">⚠ 케이블 속도 조건은 OSPF 에서만 쓰는 값 — RIP 인 이 AS 의 표에는 영향 없음 (방해 조건)</div>' : ''}`, hl: {}, aid: { addr: 1 } });
  // 2. /27 나누기
  if (sc.links.some(rtSubSplit)) {
    const hl = { links: {} }, ns = [...new Set(sc.links.filter(rtSubSplit).map(l => '/' + l.n))].join(' · ');
    sc.links.forEach((l, k) => { if (rtSubSplit(l)) hl.links[k] = 'sub'; });
    steps.push({ t: `② ${ns} 칸 찾기`, h: rtSub27Html(sc), hl, aid: { addr: 1 } });
  }
  // 3. 최단 경로 (Dijkstra 단계마다 / RIP 은 홉 수)
  const tr = rtSpfTrace(sc, sol);
  tr.forEach((st, j) => {
    const tree = {};
    st.done.forEach(i => { if (st.prev[i] >= 0) Object.assign(tree, rtPathLinks(sc, sol, [st.prev[i], i])); });
    const cand = sol.R.filter(i => !st.done.includes(i) && st.dist[i] < 1e15);
    const tbl = `<div class="pr-tablewrap"><table class="pr-table rt-t rt-step"><tr><th></th>${sol.R.map(i => `<th>${rtNodeNm(sc, i)}</th>`).join('')}</tr>
      <tr><td>${sol.proto === 'rip' ? '홉 수' : '거리'}</td>${sol.R.map(i => `<td class="${i === st.u ? 'sel' : st.done.includes(i) ? 'dn' : st.upd.includes(i) ? 'up' : ''}">${st.dist[i] >= 1e15 ? '∞' : st.dist[i]}</td>`).join('')}</tr>
      <tr><td>이전</td>${sol.R.map(i => `<td>${st.prev[i] >= 0 ? rtNodeNm(sc, st.prev[i]) : i === sc.target ? '출발' : '-'}</td>`).join('')}</tr></table></div>`;
    steps.push({ t: `③ ${sol.proto === 'rip' ? '홉 수 세기' : '최단 경로(Dijkstra)'} ${j + 1}/${tr.length} — ${rtNodeNm(sc, st.u)} 확정`,
      h: `<div class="rt-note">${j === 0 ? `출발 ${T} 거리 0. ` : ''}확정 안 된 라우터 중 거리가 가장 작은 <b>${rtNodeNm(sc, st.u)}</b>(${st.dist[st.u]}) 를 확정 → 이웃 거리 갱신${st.upd.length ? ': ' + st.upd.map(i => `${rtNodeNm(sc, i)} ${st.dist[i]}`).join(', ') : ' (바뀐 것 없음)'} [p.28~31]. 진한 칸 = 확정, 초록 = 이번에 줄어든 값.</div>${tbl}${cand.length ? '' : ''}`,
      hl: { links: tree, done: new Set(st.done), cur: st.u, dist: Object.fromEntries(sol.R.map(i => [i, st.dist[i]])) }, aid: { cost: sol.proto === 'ospf' ? 1 : 0 } });
  });
  // 4. AS 안 줄
  const inRows = sol.ask.filter(r => r.cat !== 'ext');
  if (inRows.length) {
    const hl = { links: {} };
    inRows.forEach(r => { if (r.k >= 0) hl.links[r.k] = 'dest'; Object.assign(hl.links, rtPathLinks(sc, sol, r.path)); });
    steps.push({ t: `④ AS 안 네트워크 (${asTag})`, h: `<div class="rt-note">${sol.proto === 'ospf' ? 'Cost = 지나는 링크 비용 + 목적지 네트워크 링크 비용. 직접 연결은 그 링크 비용, Next Hop C [p.55~56 예: 200.1.20.0 → 1562, C]' : 'Cost = 거치는 라우터 수, 직접 연결 0 · C [p.21]'}. Next Hop = 첫 이웃 라우터의 <b>마주 보는</b> 인터페이스 IP (내 인터페이스 IP 아님).</div>
      ${rtTableHtml(['Network', 'Cost', '길', 'Next Hop', 'If'], inRows.map(r => [`<span class="rt-mono">${r.cidr}</span>${r.cat === 'border' ? ' <span class="rt-chip">경계</span>' : ''}`, `${r.costOpen ? '?' : r.cost}${sol.proto === 'ospf' && !r.costOpen ? ` <small>(${rtCostSum(sc, sol, r)})</small>` : ''}`, r.path.map(i => rtNodeNm(sc, i)).join('→') + (r.k >= 0 ? ` ⇢ ${rtRowWhere(sc, r)}` : ''), r.alts.map(a => `<span class="rt-mono">${a.nh}</span>`).join(' 또는 '), r.alts.map(a => a.ifc).join('/')]))}
      ${inRows.some(r => r.tie) ? '<div class="rt-note">"또는" = 비용이 같은 길이 둘 — 어느 쪽을 써도 정답 (Interface 는 고른 Next Hop 쪽).</div>' : ''}
      ${inRows.some(r => r.cat === 'border') ? '<div class="rt-note"><span class="rt-chip">경계</span> = AS 사이 링크(10.10.x.0). 경계 라우터가 AS 안 프로토콜로 알린다는 <b>전제</b>로 계산(기출 2024 · 2025 표에 나옴) — 전체 표 문제에선 안 써도 감점 없음.</div>' : ''}`, hl, aid: { cost: sol.proto === 'ospf' ? 1 : 0 } });
  }
  // 5. BGP 출구
  const ext = sol.ask.filter(r => r.cat === 'ext' || r.split);
  const dests = [...new Set(ext.map(r => (r.bgp || r.split).destAs))];
  if (dests.length) {
    const hl = { links: {} };
    dests.forEach(d => { const b = sol.bgp[d]; if (b) { b.cands.forEach(e => { hl.links[e.link] = 'cand'; }); hl.links[b.win.link] = 'exit'; } });
    steps.push({ t: '⑤ BGP 출구 고르기', h: dests.map(d => rtBgpFlow(sc, sol, sol.bgp[d])).join('') + rtLpNote(sc, sol), hl, aid: { cost: 1 } });
    // 6. AS 밖 줄
    const exRows = ext.filter(r => r.cat === 'ext');
    const hl2 = { links: {} };
    exRows.forEach(r => { Object.assign(hl2.links, rtPathLinks(sc, sol, r.path)); hl2.links[r.bgp.win.link] = 'exit'; (r.members || [r]).forEach(m => { if (m.k >= 0) hl2.links[m.k] = 'dest'; }); });
    steps.push({ t: '⑥ AS 밖 네트워크', h: `<div class="rt-note">Next Hop = 고른 출구 라우터로 가는 <b>첫 이웃</b>의 IP — BGP 가 알려 준 NEXT-HOP(경계 IP)을 AS 안 경로와 결합 [p.82]. 내가 출구 라우터면 eBGP 상대의 IP [p.79~80].</div>
      ${rtTableHtml(['Network', 'Mask', '출구', 'Next Hop', 'If', 'Cost'], exRows.map(r => [`<span class="rt-mono">${r.cidr}</span>${r.members ? ` <span class="rt-chip">수퍼넷 ${r.members.length}개</span>` : ''}${r.req ? '' : ' <span class="rt-chip">선택</span>'}`, `<span class="rt-mono">/${r.n}</span>`, rtNodeNm(sc, r.bgp.win.E), r.alts.map(a => `<span class="rt-mono">${a.nh}</span>`).join(' 또는 '), r.alts.map(a => a.ifc).join('/'), rtCandHtml(r)]))}
      <div class="rt-warn">AS 밖 Cost 를 어떻게 더하는지는 강의 예제에 없습니다(p.83 · 96 표가 비어 있음). 그래서 기본은 채점하지 않고, 후보식(출구 라우터까지 AS 안 비용 + BGP 비용)을 참고로 보여 줍니다.</div>`, hl: hl2, aid: { cost: sol.proto === 'ospf' ? 1 : 0 } });
  }
  if (sol.header) {
    const H = sol.header, hl = { links: { [H.link]: 'last' }, nodes: new Set([H.router]) };
    steps.push({ t: '⑦ 마지막 홉 헤더 (②)', h: `<div class="rt-note">IP 주소는 처음 보낸 PC → 마지막 받는 PC 그대로, MAC 은 <b>마지막 구간</b>(${sc.nodes[H.router].id} → 받는 PC)의 보낸 쪽 · 받는 쪽 [데이터 흐름 s.14~16 · 8_ARP 구간별 헤더와 같은 표기]. MAC = IP 넷째 자리.</div>
      ${rtTableHtml(['', 'IP', 'MAC'], [['송신자', H.sIp, `${H.sMac} <small>(${sc.nodes[H.router].id} 의 .${H.sMac})</small>`], ['수신자', H.dIp, H.dMac]])}
      <div class="rt-warn">2025 시험지 학생 오답: 송신자 MAC 에 처음 PC 의 MAC(${H.firstMac})을 씀 → 마지막 구간에서는 라우터가 보낸 프레임입니다.</div>`, hl, aid: { addr: 1 } });
  }
  if (sol.ebgp) {
    const E = sol.ebgp;
    steps.push({ t: '⑦ eBGP 메시지', h: `<div class="rt-note">${sc.nodes[E.from].id} 가 ${sc.nodes[E.to].id} 에게 eBGP 로 자기 AS 안 네트워크를 알림. NEXT-HOP = 보내는 라우터의 경계 인터페이스 IP, AS-PATH = 지나온 AS 번호 [p.79~80].</div>
      ${rtTableHtml(['Network', 'NEXT-HOP', 'AS-PATH'], E.nets.map(n => [`<span class="rt-mono">${n}</span>`, `<span class="rt-mono">${E.nh}</span>`, E.path]))}`, hl: { links: { [E.link]: 'exit' } }, aid: { addr: 1 } });
  }
  void all;
  return steps;
}
function rtCandHtml(r) {
  if (!r.cand) return '?';
  return r.cand.v == null ? `<small>채점 안 함 (BGP 비용 조건 없음, 출구까지 ${r.cand.igp})</small>` : `<small>채점 안 함 · 후보 ${r.cand.igp} + ${r.cand.bgp} = <b>${r.cand.v}</b></small>`;
}
function rtTableHtml(head, rows) {
  return `<div class="pr-tablewrap"><table class="pr-table rt-t"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
// 칸 하나를 눌렀을 때: 왜 그 값인지 + 그림 강조
function rtAsWhy(sc, sol, r, col) {
  const T = sc.nodes[sc.target].id, hl = { links: {}, nodes: new Set(), ifs: [] }, out = [];
  if (!r) return { h: '', hl };
  (r.members || [r]).forEach(m => { if (m.k >= 0) hl.links[m.k] = 'dest'; });
  Object.assign(hl.links, rtPathLinks(sc, sol, r.path));
  const a0 = r.alts[0];
  if (a0 && a0.link != null) hl.ifs.push([sc.target, a0.link]);
  if (a0 && a0.via != null) hl.nodes.add(a0.via);
  const where = r.k >= 0 ? `${rtRowWhere(sc, r)} 링크` : `${r.members.length}개를 묶은 블록`;
  if (col === 'net' || col === 'mask') {
    out.push(`<b>${r.cidr}</b> = ${where}. 마스크 /${r.n} = <span class="rt-mono">${rtStr(rtMask(r.n))}</span>.`);
    if (r.members) out.push(`수퍼넷팅 조건: ${r.members.map(m => m.cidr).join(', ')} 은 같은 출구로 나가고 형제 블록이라 한 줄로 묶음 [추가3 수퍼넷팅].`);
    else if (rtSubSplit(r)) { const sz = 2 ** (32 - r.n); out.push(`/24 를 /${r.n} 로 나눈 ${256 / sz}칸 중 .${r.ip & 255} 칸 (쓸 수 있는 주소 .${(r.ip & 255) + 1} ~ .${(r.ip & 255) + sz - 2}).`); }
  }
  if (col === 'cost') {
    if (r.cat === 'ext') out.push(`AS 밖 네트워크의 Cost 는 강의 근거가 없어 채점하지 않습니다. ${rtCandHtml(r)}`);
    else if (r.costOpen) out.push('이 줄은 해석이 갈려(AS 안 경로 vs BGP 출구) 채점하지 않습니다.');
    else if (sol.proto === 'rip') out.push(`${T} → ${r.path.map(i => sc.nodes[i].id).join(' → ')} : 거치는 라우터 ${r.cost}개 → <b>${r.cost}</b> (직접 연결 0) [p.9].`);
    else out.push(`${r.path.map(i => sc.nodes[i].id).join(' → ')} 에서 목적지 링크까지: ${rtCostSum(sc, sol, r)} = <b>${r.cost}</b>. 나가는 링크마다 10<sup>8</sup>/bps 를 더하고 목적지 네트워크 링크 비용도 더합니다 [p.55~56].`);
    if (r.tie) out.push('같은 비용 길이 둘 있습니다(어느 쪽이든 정답).');
  }
  if (col === 'nh' || col === 'if') {
    if (a0.nh === 'C') out.push(`${T} 에 직접 붙은 네트워크 → Next Hop <b>C</b>, Interface = 그 링크 쪽 <b>${a0.ifc}</b>.`);
    else if (a0.ebgp) out.push(`${T} 가 바로 출구 라우터 → Next Hop = eBGP 상대(${sc.nodes[a0.via].id})의 경계 IP <b>${a0.nh}</b> [p.79~82].`);
    else out.push(`첫 이웃은 <b>${sc.nodes[a0.via].id}</b> → Next Hop = ${sc.nodes[a0.via].id} 가 ${T} 와 마주 보는 인터페이스 <b>${a0.nh}</b> (자기 인터페이스 주소를 쓰면 틀림).${r.tie ? ` 또는 ${r.alts.slice(1).map(a => `${sc.nodes[a.via].id} 의 ${a.nh}`).join(', ')}.` : ''}`);
    if (r.cat === 'ext') out.push(`AS 밖 → 출구 ${sc.nodes[r.bgp.win.E].id} (${{ only: '출구 하나', lp: 'LOCAL_PREF 로 결정', path: 'AS-PATH 로 결정', nh: 'NEXT-HOP 비용으로 결정', same: '같은 출구 라우터' }[r.bgp.stage]}).`);
    if (col === 'if') {
      const lst = Object.entries(sc.ifl[sc.target]).sort((p, q) => p[1] < q[1] ? -1 : 1).map(([k, L]) => `${L} = ${rtRowWhere(sc, { k: +k })}`).join(', ');
      out.push(`${T} 의 인터페이스(9시부터 시계 방향): ${lst} [p.20 · 55].${r.ifOpen ? ' — 이 문제는 그림 각도가 애매해 Interface 를 채점하지 않습니다(정답_대조표 미확정).' : ''}`);
      Object.keys(sc.ifl[sc.target]).forEach(k => hl.ifs.push([sc.target, +k]));
    }
  }
  if (r.cat === 'ext' && r.bgp) hl.links[r.bgp.win.link] = 'exit';
  if (r.cat === 'border' && !r.costOpen) out.push('경계 링크는 경계 라우터가 AS 안 프로토콜로 알린다는 전제로 계산합니다.');
  if (r.split) out.push(`AS 안 경로로 보면 ${r.cost} · ${a0.nh}, BGP 출구(${sc.nodes[r.split.win.E].id})로 보면 다른 답 — 정답_대조표 미확정이라 채점하지 않습니다.`);
  return { h: out.join(' '), hl };
}

// ════════════════════════════════════════════════════════
//  무작위 생성기 (기본) — AS 수 · 프로토콜 · 라우터 수 · 연결 모양 · 케이블 속도 · BGP 비용 · 수퍼넷팅 ·
//  동점 · LOCAL_PREF · 묻는 라우터 · 기준 주소 · 나누는 길이 · 마지막 구간 헤더를 매번 새로 정한다.
//  그림 배치: AS 마다 격자(가로 1.6 · 세로 1.45 칸)에 라우터를 놓고 이웃 칸끼리만 잇는다 → 선이 겹치거나 엇갈리지 않음.
//  PC 는 아래 줄 라우터 밑(또는 오른쪽 AS 바깥쪽)에만 → 글자와 겹치지 않음.
//  만든 문제는 rtGenOk 로 "정답이 하나로 정해지는지" 검사하고, 애매하면 버리고 다시 만든다(횟수는 RT_GEN_STAT).
// ════════════════════════════════════════════════════════
const RT_BASES = ['202.31.20', '210.92.10', '200.50.30', '203.250.40', '211.45.60', '192.168.70', '199.8.10', '201.77.30', '220.68.90', '195.12.50'];
const RT_PRESETS = [['free', '자유 — 전부 무작위'], ['p83', 'p.83 꼴 — RIP+BGP · eBGP 메시지'], ['p95', 'p.93~96 꼴 — 두 AS 큰 그림'], ['y2018', '2018 꼴 — 수퍼넷팅 · LP 모두 100'],
  ['y2019', '2019 꼴 — AS 3개 · Interface'], ['y2020', '2020 꼴 — 케이블 쌍 조건'], ['y2021', '2021 꼴 — RIP 홉 수 동점'], ['y2024', '2024 꼴 — 3줄만 묻기'], ['y2025', '2025 꼴 — LOCAL_PREF · 마지막 구간 헤더']];
// 꼴마다 고정되는 조건 (나머지는 난이도 · 세부 설정대로 무작위)
const RT_PRESET_FIX = {
  free: {},
  p95: { nAs: 2, otherBig: true, groups: 'touch', pcGroup: true, lp: 'none', sup: 'off', hdr: 'off', bgpCost: false, fixedRows: 0, full: 1 },
  y2018: { nAs: 3, layout: 'line', sup: 'on', lp: 'all', bgpCost: true, cols: ['net', 'mask', 'cost', 'nh'], groups: 'touch', pcGroup: true, hdr: 'off', fixedRows: 0, full: 1 },
  y2019: { nAs: 3, sup: 'off', lp: 'none', bgpCost: true, groups: 'touch', pcGroup: true, hdr: 'off', fixedRows: 0, full: 1, ifc: true },
  y2020: { nAs: 2, proto: 'ospf', groups: 'pair2', pcGroup: false, bgpCost: true, sup: 'off', lp: 'none', hdr: 'off', fixedRows: 0, full: 1, ifc: true },
  y2021: { nAs: 2, proto: 'rip', tie: 'yes', groups: 'none', bgpCost: false, sup: 'off', lp: 'none', hdr: 'off', fixedRows: 0, full: 1, ifc: true },
  y2024: { nAs: 2, proto: 'ospf', groups: 'pair', pcGroup: true, fixedRows: 3, cols: ['cost', 'nh'], sup: 'off', lp: 'none', hdr: 'off', bgpCost: false },
  y2025: { nAs: 3, layout: 'tri', proto: 'ospf', lp: 'multi', lpDistract: true, fixedRows: 6, cols: ['cost', 'nh'], hdr: 'on', groups: 'pair', pcGroup: true, sup: 'off', bgpCost: false },
};
// 세부 설정 이름 (꼴이 고정한 것은 화면에서 잠금)
const RT_G_KEYS = [['nAs', 'AS 수', [['auto', '자동'], [2, '2개'], [3, '3개']]], ['proto', 'AS 안 프로토콜', [['auto', '자동'], ['ospf', 'OSPF'], ['rip', 'RIPv2']]],
  ['n', '나누는 길이', [[27, '/27'], [26, '/26'], [28, '/28']]], ['sup', '수퍼넷팅', [['auto', '자동'], ['on', '함'], ['off', '안 함']]],
  ['lp', 'LOCAL_PREF', [['auto', '자동'], ['none', '없음'], ['all', '모두 100'], ['multi', '여러 값 · 방해']]], ['tie', '비용 동점', [['auto', '자동'], ['yes', '있게'], ['no', '없게']]],
  ['hdr', '마지막 구간 헤더', [['auto', '자동'], ['on', '넣기'], ['off', '빼기']]]];
const RT_G_FIXKEY = { nAs: 'nAs', proto: 'proto', sup: 'sup', lp: 'lp', tie: 'tie', hdr: 'hdr' };
function rtGDef() { return { nAs: 'auto', proto: 'auto', n: 27, sup: 'auto', lp: 'auto', tie: 'auto', hdr: 'auto' }; }
const RT_GEN_STAT = { made: 0, tries: 0, fail: 0 };

// 난이도 · 꼴 · 세부 설정 → 이번 문제 조건
function rtGenCfg(preset, lv, g) {
  g = { ...rtGDef(), ...(g || {}) };
  const F = RT_PRESET_FIX[preset] || {}, pick = (k, auto) => (F[k] != null ? F[k] : g[k] === 'auto' || g[k] == null ? auto() : g[k]);
  const c = { preset, lv };
  c.nAs = +pick('nAs', () => (lv === 'easy' ? 2 : lv === 'mid' ? rtPick([2, 3]) : 3));
  c.layout = F.layout || (c.nAs === 3 ? rtPick(['line', 'line', 'tri']) : 'line');
  c.proto = pick('proto', () => rtPick(['ospf', 'ospf', 'rip']));
  c.n = +g.n || 27;
  c.sup = pick('sup', () => (lv !== 'easy' && Math.random() < 0.3 ? 'on' : 'off')) === 'on';
  c.lp = pick('lp', () => (lv === 'easy' ? rtPick(['none', 'all']) : lv === 'mid' ? rtPick(['none', 'all', 'multi']) : rtPick(['all', 'multi', 'multi'])));
  c.tie = pick('tie', () => 'any');
  c.hdr = pick('hdr', () => (lv === 'hard' && Math.random() < 0.35 ? 'on' : 'off')) === 'on';
  c.groups = F.groups || (c.proto === 'rip' && Math.random() < 0.5 ? 'none' : rtPick(['touch', 'pair', 'pair2']));
  c.pcGroup = F.pcGroup != null ? F.pcGroup : Math.random() < 0.6;
  c.bgpCost = F.bgpCost != null ? F.bgpCost : Math.random() < 0.5;
  c.fixedRows = F.fixedRows != null ? F.fixedRows : 0;
  c.ifc = F.ifc != null ? F.ifc : F.cols ? F.cols.includes('if') : Math.random() < 0.75;
  c.cols = F.cols ? F.cols.slice() : c.ifc ? ['net', 'mask', 'cost', 'nh', 'if'] : ['net', 'mask', 'cost', 'nh'];
  c.otherBig = !!F.otherBig;
  c.lpDistract = F.lpDistract != null ? F.lpDistract : Math.random() < 0.6;
  c.extra = { easy: 0.15, mid: 0.4, hard: 0.6 }[lv];
  c.maxRows = { easy: 9, mid: 12, hard: 16 }[lv];
  if (c.lp === 'multi' && c.nAs === 2) c.twoExits = true;
  return c;
}
function rtGenBwPool(lv) {
  const P = [1e7, 2e7, 5e7, 1e8];
  if (lv !== 'easy') P.push(1544000, 2048000);
  if (lv === 'hard') P.push(1e9, 128000, 64000, 44736000);
  return P;
}
// 격자 칸 고르기: [가로, 세로, 위 가운데 빼기]
function rtGenShape(cfg, ours) {
  if (ours) {
    if (cfg.layout === 'tri' || cfg.twoExits || cfg.tie === 'yes') return rtPick(cfg.lv === 'hard' ? [[2, 2], [3, 2, 1]] : [[2, 2]]);
    return rtPick({ easy: [[2, 1], [3, 1]], mid: [[3, 1], [2, 2]], hard: [[2, 2], [3, 2, 1]] }[cfg.lv]);
  }
  if (cfg.otherBig) return rtPick([[2, 2], [3, 1]]);
  if (cfg.layout === 'tri') return rtPick([[1, 1], [2, 1]]);
  return rtPick(cfg.lv === 'easy' ? [[1, 1], [2, 1]] : [[1, 1], [2, 1], [1, 2]]);
}
function rtGenDef(cfg) {
  const nodes = [], links = [], blocks = [];
  let rid = 0, pid = 0;
  const nA = cfg.nAs, DX = 1.55, DY = 1.28, GAP_X = 1.75, GAP_Y = 1.5, PC_D = 0.85;
  const me = cfg.layout === 'tri' ? 0 : prRand(0, nA - 1);
  const shapes = [...Array(nA).keys()].map(k => rtGenShape(cfg, k === me));
  // 균형 2D 배치: 한 줄짜리 2-AS 는 위/아래, 이미 2줄 이상인 2-AS 는 좌/우, 3-AS 는 위 1개 + 아래 2개
  const side2 = nA === 2 && (shapes[0][1] + shapes[1][1] >= 3);
  if (nA === 2) {
    if (cfg.twoExits) {
      const nb = me === 0 ? 1 : 0;
      if (side2) shapes[nb] = [Math.min(2, shapes[nb][0]), 2];
      else if (shapes[nb][0] < 2) shapes[nb] = [2, 1];
    }
  } else {
    const topIdx = cfg.layout === 'tri' ? 0 : me;
    const bots = [0, 1, 2].filter(k => k !== topIdx);
    if (shapes[topIdx][0] < 2) shapes[topIdx] = [2, 1];
    if (shapes[bots[0]][0] > 2) shapes[bots[0]] = [2, 1];
    if (shapes[bots[1]][0] > 2) shapes[bots[1]] = [2, 1];
    if (shapes[bots[0]][0] + shapes[bots[1]][0] > 3) shapes[bots[1]] = [1, 1];
    // 위쪽 AS 가 2줄이면 아래쪽 AS 는 1줄로 맞춰 세로로 너무 길어지지 않게
    if (shapes[topIdx][1] >= 2) { shapes[bots[0]] = [shapes[bots[0]][0], 1]; shapes[bots[1]] = [shapes[bots[1]][0], 1]; }
  }
  const byK = {};
  const addBlock = (k, cols, rows, drop, xs, y0, tier) => {
    const b = { k, cols, rows, tier, slots: [] };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (drop && r === 0 && c === 1) continue;
      rid++;
      const id = 'R' + rid;
      nodes.push([id, 'r', xs[c], y0 + r * DY, k]);
      b.slots.push({ c, r, id, x: xs[c], y: y0 + r * DY });
    }
    blocks.push(b); byK[k] = b;
  };
  const at = (b, c, r) => (b.slots.find(s => s.c === c && s.r === r) || {}).id;
  const border = [];

  if (nA === 2 && side2) {
    const [c0, r0, d0] = shapes[0], [c1, r1, d1] = shapes[1];
    const xs0 = [...Array(c0).keys()].map(c => c * DX);
    const x1 = (c0 - 1) * DX + GAP_X;
    const xs1 = [...Array(c1).keys()].map(c => x1 + c * DX);
    addBlock(0, c0, r0, d0, xs0, 0, 'bot');
    addBlock(1, c1, r1, d1, xs1, 0, 'bot');
    const B0 = byK[0], B1 = byK[1];
    const rows = [0, 1].filter(r => at(B0, c0 - 1, r) && at(B1, 0, r));
    border.push([at(B0, c0 - 1, rows[0]), at(B1, 0, rows[0])]);
    const want2 = rows.length > 1 && (cfg.twoExits ? true : Math.random() < { easy: 0, mid: 0.3, hard: 0.5 }[cfg.lv]);
    if (want2) border.push([at(B0, c0 - 1, rows[1]), at(B1, 0, rows[1])]);
  } else if (nA === 2) {
    const [c0, r0, d0] = shapes[0], [c1, r1, d1] = shapes[1];
    const xs0 = [...Array(c0).keys()].map(c => c * DX);
    const xs1 = [...Array(c1).keys()].map(c => c * DX);
    addBlock(0, c0, r0, d0, xs0, 0, 'top');
    addBlock(1, c1, r1, d1, xs1, (r0 - 1) * DY + GAP_Y, 'bot');
    const B0 = byK[0], B1 = byK[1];
    const shared = [...Array(Math.min(c0, c1)).keys()].filter(c => at(B0, c, r0 - 1) && at(B1, c, 0));
    const want2 = shared.length > 1 && (cfg.twoExits ? true : Math.random() < { easy: 0, mid: 0.3, hard: 0.5 }[cfg.lv]);
    const pickCols = want2 ? shared.slice(0, 2) : [rtPick(shared)];
    pickCols.forEach(c => border.push([at(B0, c, r0 - 1), at(B1, c, 0)]));
  } else {
    // 3-AS: topIdx 를 위에, blIdx · brIdx 를 아래 좌·우에 배치
    const topIdx = cfg.layout === 'tri' ? 0 : me;
    let blIdx, brIdx;
    if (cfg.layout === 'tri') { blIdx = 1; brIdx = 2; }
    else if (me === 1) { blIdx = 0; brIdx = 2; }
    else { blIdx = 1; brIdx = me === 0 ? 2 : 0; }
    const [ct, rt, dt] = shapes[topIdx], [cl, rl, dl] = shapes[blIdx], [cr, rr, dr] = shapes[brIdx];
    const twoSides = cfg.layout === 'tri' || me === 1;
    const xBLRight = (cl - 1) * DX;
    const xBR = twoSides && ct === 3 && cl === 1 ? 2 * DX : xBLRight + GAP_X;
    let xsTop;
    if (twoSides) {
      xsTop = ct === 2 ? [xBLRight, xBR] : [0, xBR / 2, xBR];
    } else {
      xsTop = [...Array(ct).keys()].map(c => c * DX);
    }
    const xsBL = [...Array(cl).keys()].map(c => c * DX);
    const xsBR = [...Array(cr).keys()].map(c => xBR + c * DX);
    const yBot = (rt - 1) * DY + GAP_Y;
    addBlock(topIdx, ct, rt, dt, xsTop, 0, 'top');
    addBlock(blIdx, cl, rl, dl, xsBL, yBot, 'bot');
    addBlock(brIdx, cr, rr, dr, xsBR, yBot, 'bot');
    blocks.sort((a, b) => a.k - b.k);
    const Bt = byK[topIdx], Bl = byK[blIdx], Br = byK[brIdx];
    const findAtX = (b, r, tx) => (b.slots.find(s => s.r === r && Math.abs(s.x - tx) < 0.05) || {}).id;
    if (twoSides) {
      const tL = at(Bt, 0, rt - 1), tR = at(Bt, ct - 1, rt - 1);
      const bL = findAtX(Bl, 0, xsTop[0]) || at(Bl, cl - 1, 0);
      const bR = findAtX(Br, 0, xsTop[ct - 1]) || at(Br, 0, 0);
      border.push([tL, bL], [tR, bR]);
      if (cfg.layout === 'tri') border.push([at(Bl, cl - 1, 0), at(Br, 0, 0)]);
    } else {
      const shared = [...Array(Math.min(ct, cl)).keys()].filter(c => at(Bt, c, rt - 1) && at(Bl, c, 0));
      const want2 = shared.length > 1 && Math.random() < { easy: 0, mid: 0.25, hard: 0.45 }[cfg.lv];
      (want2 ? shared.slice(0, 2) : [shared[0]]).forEach(c => border.push([at(Bt, c, rt - 1), at(Bl, c, 0)]));
      border.push([at(Bl, cl - 1, 0), at(Br, 0, 0)]);
    }
  }
  if (border.some(p => !p[0] || !p[1])) return null;
  // AS 안 링크: 이웃 칸끼리, 펼친 나무 + 덤 링크
  blocks.forEach(b => {
    const cand = [];
    b.slots.forEach(s => { const R = at(b, s.c + 1, s.r), D = at(b, s.c, s.r + 1); if (R) cand.push([s.id, R]); if (D) cand.push([s.id, D]); });
    const par = {}, find = v => (par[v] == null || par[v] === v ? (par[v] = v) : (par[v] = find(par[v])));
    const sh = rtShuffle(cand), rest = [];
    sh.forEach(([p, q]) => { if (find(p) !== find(q)) { par[find(p)] = find(q); links.push([p, q, null, 'in', b.k]); } else rest.push([p, q]); });
    rest.forEach(([p, q], j) => { if ((b.k === me && cfg.tie === 'yes' && j === 0) || Math.random() < (b.k === me ? cfg.extra : 0.3)) links.push([p, q, null, 'in', b.k]); });
  });
  // PC: 위쪽 AS 는 위 줄 위로, 아래쪽 AS 는 아래 줄 밑으로 (경계선과 절대 겹치지 않음)
  blocks.forEach(b => {
    const up = b.tier === 'top';
    const cands = b.slots.filter(s => s.r === (up ? 0 : b.rows - 1));
    const want = b.k === me ? { easy: prRand(1, 2), mid: prRand(1, 2), hard: prRand(2, 3) }[cfg.lv] : prRand(1, Math.min(2, cands.length));
    rtShuffle(cands).slice(0, Math.max(1, Math.min(want, cands.length))).forEach(s => {
      pid++;
      const n = nodes.find(v => v[0] === s.id), id = 'PC' + pid;
      nodes.push([id, 'pc', n[2], n[3] + (up ? -PC_D : PC_D), b.k]);
      links.push([s.id, id, null, 'pc', b.k]);
    });
  });
  // 좌표를 (0, 0) 기준으로 맞추고, 절반은 좌우를 뒤집어 인터페이스 글자 다양화
  if (Math.random() < 0.5) { const mx = Math.max(...nodes.map(n => n[2])); nodes.forEach(n => { n[2] = mx - n[2]; }); }
  const minX = Math.min(...nodes.map(n => n[2])), minY = Math.min(...nodes.map(n => n[3]));
  nodes.forEach(n => { n[2] -= minX; n[3] -= minY; });
  // 주소: AS 마다 기준 /24 를 /n 으로 나눠 칸에 하나씩 (모자라면 다음 /24), 다른 AS 는 /24 통째로 쓰기도
  const bases = rtShuffle(RT_BASES);
  let bi = 0;
  const nextBase = () => bases[bi++ % bases.length];
  blocks.forEach(b => {
    const L = links.filter(l => l[4] === b.k);
    const whole = b.k !== me && !cfg.sup && Math.random() < 0.3;
    if (whole) { L.forEach(l => { const bs = nextBase(); l[2] = `${bs}.0/24`; rtGenHosts(l, 0, 256); }); return; }
    const n = cfg.n, size = 2 ** (32 - n), S = 256 / size;
    let i = 0;
    while (i < L.length) {
      const chunk = L.slice(i, i + S), bs = nextBase();
      let slots;
      if (cfg.sup && b.k !== me) {
        // 수퍼넷팅이 생기게: 정렬된 연속 칸에 몰아 넣기
        let B = 1; while (B < chunk.length) B *= 2;
        const st = prRand(0, S / B - 1) * B;
        slots = rtShuffle([...Array(chunk.length).keys()].map(j => st + j));
      } else slots = rtShuffle([...Array(S).keys()]).slice(0, chunk.length);
      chunk.forEach((l, j) => { l[2] = `${bs}.${slots[j] * size}/${n}`; rtGenHosts(l, slots[j] * size, size); });
      i += S;
    }
  });
  const thirds = rtShuffle([10, 20, 30, 40, 50, 60]);
  border.forEach(([p, q], j) => { const sw = Math.random() < 0.5; links.push([p, q, `10.10.${thirds[j]}.0/24`, sw ? 2 : 1, sw ? 1 : 2, 'bd']); });
  const L2 = links.map(l => [l[0], l[1], l[2], l[3] === 'in' || l[3] === 'pc' ? l.h[0] : l[3], l[3] === 'in' || l[3] === 'pc' ? l.h[1] : l[4]]);
  // AS 이름
  const nums = rtPick([[100, 200, 300], [1, 2, 3], [10, 20, 30], [65001, 65002, 65003]]);
  const ases = blocks.map(b => b.k === me ? { name: 'AS ' + nums[b.k], proto: cfg.proto, tag: cfg.proto === 'rip' ? 'RIPv2' : 'OSPF' }
    : { name: 'AS ' + nums[b.k], proto: 'static', tag: rtPick(['', 'RIPv2', 'OSPF', 'Static']) });
  const ourR = nodes.filter(n => n[1] === 'r' && n[4] === me).map(n => n[0]);
  const def = { key: 'gen', stage: 4, title: '', src: '', nodes, links: L2, ases, groups: [], lp: [], lpAll: null, bgpCost: null, supernet: cfg.sup, cols: cfg.cols.slice(),
    target: rtPick(ourR), me, ask: '' };
  def.groups = rtGenGroups(cfg, def, me);
  if (cfg.bgpCost) def.bgpCost = rtPick([10, 20, 50, 100]);
  if (cfg.lp === 'all') def.lpAll = 100;
  if (cfg.lp === 'multi') {
    const isOurs = id => ourR.includes(id);
    const ex = L2.filter(l => /^10\.10\./.test(l[2]) && (isOurs(l[0]) || isOurs(l[1])));
    const vals = [100, 150, 200, 300];
    let lv = ex.map(() => rtPick(vals));
    if (new Set(lv).size === 1 && ex.length > 1 && Math.random() < 0.6) lv[0] = rtPick(vals.filter(v => v !== lv[1]));
    ex.forEach((l, j) => { if (!(lv[j] === 100 && Math.random() < 0.4)) def.lp.push([l[0], l[1], lv[j]]); });
    if (cfg.lpDistract) L2.filter(l => /^10\.10\./.test(l[2]) && !isOurs(l[0]) && !isOurs(l[1])).forEach(l => def.lp.push([l[0], l[1], rtPick([150, 200, 300])]));
  }
  if (cfg.hdr) {
    const pcs = id => nodes.filter(n => n[1] === 'pc' && (id === me ? n[4] === me : n[4] !== me)).map(n => n[0]);
    def.header = [rtPick(pcs(me)), rtPick(pcs(-1))];
  }
  return def;
}
function rtGenHosts(l, s, size) {
  // 라우터 – 라우터: 두 끝 .s+1 · .s+2 (순서 무작위), 라우터 – PC: 라우터가 .s+1
  const sw = l[3] === 'in' && Math.random() < 0.5;
  void size;
  l.h = sw ? [s + 2, s + 1] : [s + 1, s + 2];
}
function rtGenGroups(cfg, def, me) {
  if (cfg.groups === 'none') return [];
  const pool = rtShuffle(rtGenBwPool(cfg.lv)), G = [];
  let pi = 0;
  const bw = () => pool[pi++ % pool.length];
  const R = def.nodes.filter(n => n[1] === 'r'), rn = id => +id.slice(1);
  const ourIn = def.links.filter(l => l[0][0] === 'R' && l[1][0] === 'R' && R.find(n => n[0] === l[0])[4] === me && R.find(n => n[0] === l[1])[4] === me);
  if (cfg.pcGroup) G.push({ label: '라우터와 PC 를 잇는 케이블', test: rtIsPcL, bw: bw() });
  const rr = (A, B) => A.kind === 'r' && B.kind === 'r';
  if (cfg.groups === 'touch') {
    const ours = R.filter(n => n[4] === me).map(n => rn(n[0])), set = rtShuffle(ours).slice(0, Math.min(ours.length - 1 || 1, prRand(1, 2))).sort((p, q) => p - q);
    G.push({ label: `Router ${set.join(', ')} 와 다른 라우터를 잇는 케이블`, test: (A, B) => rr(A, B) && rtTouch(A, B, set), bw: bw() });
  } else if (cfg.groups === 'pair' || cfg.groups === 'pair2') {
    const ps = rtShuffle(ourIn).slice(0, cfg.groups === 'pair2' ? 2 : prRand(1, 2)).map(l => [rn(l[0]), rn(l[1])].sort((p, q) => p - q));
    if (cfg.groups === 'pair2') ps.forEach(p => G.push({ label: `Router ${p[0]} 과 Router ${p[1]} 를 잇는 케이블`, test: (A, B) => rtPair(A, B, p[0], p[1]), bw: bw() }));
    else if (ps.length) G.push({ label: `Router ${ps.map(p => `(${p[0]}, ${p[1]})`).join(', ')} 케이블`, test: (A, B) => ps.some(p => rtPair(A, B, p[0], p[1])), bw: bw() });
  }
  G.push({ label: G.length ? (cfg.pcGroup ? '그 밖의 라우터 사이 케이블' : '그 밖의 모든 케이블') : '모든 케이블', test: () => true, bw: bw() });
  return G;
}
// 정답이 하나로 정해지는가 (동점 처리는 슬라이드 근거 있는 것만: AS 안 같은 비용 두 길 = 둘 다 정답 · BGP 는 세 기준에서 갈려야 함)
function rtGenOk(sc, sol, cfg) {
  const why = [];
  if (Object.values(sol.bgp).some(b => b && b.stage === 'tie')) why.push('BGP 세 기준 모두 같음');
  if (sol.rows.some(r => r.cat === 'none')) why.push('닿지 않는 네트워크');
  if (sol.rows.some(r => r.alts.length > 2)) why.push('같은 비용 길 3개 이상');
  if (sol.rows.some(r => r.amb)) why.push('두 AS 사이 링크의 출구가 갈림');
  const req = sol.ask.filter(r => r.req);
  if (req.some(r => r.nhOpen || r.ifOpen)) why.push('필수 줄에 채점 못 하는 칸');
  const tieRows = req.filter(r => r.alts.length > 1);
  if (cfg.tie === 'yes' && !tieRows.length) why.push('동점 없음');
  if (cfg.tie === 'no' && sol.rows.some(r => r.alts.length > 1)) why.push('동점 있음');
  if (req.length > cfg.maxRows) why.push('표가 너무 큼');
  if (cfg.sup && !sol.ask.some(r => r.members)) why.push('수퍼넷팅 할 곳 없음');
  if (cfg.lp === 'multi') {
    const ds = Object.values(sol.bgp).filter(Boolean);
    if (!ds.some(b => b.cands.length > 1)) why.push('출구가 하나뿐');
    if (sc.lp.length < 2) why.push('LOCAL_PREF 조건 부족');
  }
  if (sc.header && !sol.header) why.push('헤더 불가');
  return why;
}
// 고정 줄(2024 · 2025 꼴): AS 안 · 경계 · AS 밖을 섞어 고른다 (출구가 갈리는 경계 줄은 빼기)
function rtGenPickRows(sol, k) {
  const pool = sol.rows.filter(r => r.cat !== 'none' && !r.members && !r.amb);
  const P = (cat, n, f) => rtShuffle(pool.filter(r => r.cat === cat && (!f || f(r)))).slice(0, n);
  const want = k === 3 ? P('in', 1).concat(P('border', 1, r => !r.costOpen), P('ext', 1, r => r.req)) : P('in', 2).concat(P('border', 2, r => !r.costOpen && !r.nhOpen), P('ext', 2, r => r.req));
  while (want.length < k) { const r = rtPick(pool.filter(x => !want.includes(x) && (x.cat === 'in' || (x.cat === 'ext' && x.req)))); if (!r) break; want.push(r); }
  return want.length === k ? want.map(r => r.cidr) : null;
}
function rtGenAsk(sc, cfg) {
  const my = sc.ases[sc.nodes[sc.target].as], P = my.proto === 'rip' ? 'RIPv2' : 'OSPF';
  const head = `${sc.ases.length}개의 AS. ${escHtml(my.name)} 안 라우팅 프로토콜은 ${P}, AS 사이는 BGP.`;
  const ifc = sc.cols.includes('if') ? ' 인터페이스는 9시 방향부터 시계 방향으로 a, b, c.' : '';
  if (cfg.fixedRows) return `${head}${ifc} {T} 의 라우팅 테이블 중 아래 ${cfg.fixedRows}개 네트워크의 Cost 와 Next Hop 을 쓰시오.`;
  return `${head}${ifc} {T} 의 라우팅 테이블을 구성하시오.${sc.supernet ? '' : ' 수퍼넷팅(경로 요약)은 하지 않음.'}`;
}
function rtAsGen(preset, lv, g) {
  if (preset === 'p83') { RT_GEN_STAT.made++; RT_GEN_STAT.tries++; return rtP83Random(); }
  let last = [];
  for (let t = 0; t < 400; t++) {
    RT_GEN_STAT.tries++;
    const cfg = rtGenCfg(preset, lv, g), def = rtGenDef(cfg);
    if (!def) { last = ['배치 실패']; continue; }
    let sc, sol;
    try { sc = rtAsBuild(def); sc.key = 'gen'; sc.variant = true; sc.cfg = cfg; sol = rtAsSolve(sc); } catch (e) { last = ['풀이 오류 ' + e.message]; continue; }
    if (cfg.fixedRows) {
      const rows = rtGenPickRows(sol, cfg.fixedRows);
      if (!rows) { last = ['고를 줄 부족']; continue; }
      sc.rows = rows; sol = rtAsSolve(sc);
    }
    last = rtGenOk(sc, sol, cfg);
    if (last.length) continue;
    sc.ask = rtGenAsk(sc, cfg);
    const pn = (RT_PRESETS.find(p => p[0] === preset) || [, ''])[1].split(' — ')[0];
    sc.title = preset === 'free' ? `무작위 문제 · ${RT_LV_NAME[lv]}` : `${pn} · 무작위`;
    sc.src = preset === 'free' ? '추가6 p.49 · 55~56 · 79~91' : RT_AS_TPL[preset] ? RT_AS_TPL[preset].src.split(' · ')[0] + ' 의 조건 꼴' : '';
    sc.sol = sol;
    RT_GEN_STAT.made++;
    return sc;
  }
  RT_GEN_STAT.fail++;
  throw new Error('무작위 문제 생성 실패: ' + last.join(', '));
}

// ════════════════════════════════════════════════════════
//  RIP 갱신 [추가6 p.14 · 15 · 16]
// ════════════════════════════════════════════════════════
// 받은 홉 수 +1 → 새 주소 추가 · 같은 Next Hop 이면 교체(커져도) · 다른 Next Hop 이면 작을 때만 교체. 16 = 무한대 [p.9]
//  table / msg: { net: { cost, nh } } (msg 의 cost 는 받은 그대로) → { out, why: { net: 'keep'|'new'|'same'|'big'|'small' } }
function rtRipApply(table, msg, from) {
  const out = {}, why = {};
  Object.keys(table).forEach(k => { out[k] = { ...table[k] }; why[k] = 'keep'; });
  Object.keys(msg).forEach(k => {
    const c = Math.min(16, msg[k].cost + 1), cur = out[k];
    if (!cur) { out[k] = { cost: c, nh: from }; why[k] = 'new'; }
    else if (cur.nh === from) { out[k] = { ...cur, cost: c, nh: from }; why[k] = 'same'; }
    else if (c < cur.cost) { out[k] = { ...cur, cost: c, nh: from }; why[k] = 'small'; }
    else why[k] = 'big';
  });
  return { out, why };
}
// 모든 라우터가 동시에 k번 교환한 뒤의 표 [p.17~19]: T[r] = Map(net → { cost, nh: 라우터 번호 | -1 = 직접 연결 })
function rtRipRun(topo, k) {
  let T = topo.R.map(r => new Map(r.ifs.map(f => [f.net, { cost: 0, nh: -1 }])));
  for (let round = 0; round < k; round++) {
    const old = T;
    T = old.map((m, i) => {
      const nm = new Map(m);
      rtAdj(topo, i).forEach(u => old[u].forEach((e, net) => {
        const c = Math.min(16, e.cost + 1), cur = nm.get(net);
        if (!cur || (cur.nh === u && cur.nh !== -1) || (cur.nh !== u && c < cur.cost)) nm.set(net, { cost: c, nh: u });
      }));
      return nm;
    });
  }
  return T;
}
const RT_WHY_NM = { keep: '받은 정보 없음 → 유지', new: '새 주소 → 추가', same: '같은 Next Hop → 교체', big: '다른 Next Hop · 크거나 같음 → 유지', small: '다른 Next Hop · 작음 → 교체' };
const RT_WHY_CLS = { keep: 'kp', new: 'ad', same: 'rp', big: 'ig', small: 'rp' };
// 강의 예제 p.16 (= 2024 기말 3번, 숫자까지 같음)
const RT_RIP_LEC = { table: [['Net1', 2, 'A'], ['Net3', 4, 'B'], ['Net4', 6, 'C'], ['Net5', 8, 'C']], msg: [['Net2', 2], ['Net3', 4], ['Net4', 6], ['Net5', 5]], from: 'B' };
// 2019 기말 3번 (RIPv1 — 받은 메시지에 마스크 없음 → 클래스 기본 마스크 [p.23, 추가3 p.15 · 29])
const RT_RIP_2019 = { table: [['192.168.1.0', 2, '160.1.1.1', 'S0'], ['10.0.0.0', 4, '160.2.2.2', 'S1'], ['200.10.10.0', 6, '160.3.3.3', 'S2'], ['202.31.20.0', 8, '160.3.3.3', 'S2']],
  msg: [['150.10.0.0', 3], ['10.0.0.0', 5], ['200.10.10.0', 7], ['202.31.20.0', 6]], from: '160.2.2.2', fromNm: '라우터B 의 인터페이스 E0' };
function rtRipBuild(kind, raw) {
  const v1 = kind === 'v1', table = {}, msg = {}, order = [];
  raw.table.forEach(([net, cost, nh, ifc]) => { table[net] = { cost, nh, ifc }; order.push(net); });
  raw.msg.forEach(([net, cost]) => { msg[net] = { cost }; if (!order.includes(net)) order.push(net); });
  const res = rtRipApply(table, msg, raw.from);
  if (v1) {
    const fIf = raw.table.find(r => r[2] === raw.from)[3];
    order.forEach(n => { const o = res.out[n]; if (res.why[n] !== 'keep' && res.why[n] !== 'big') o.ifc = fIf; o.mask = rtClassN(rtParseIp(n)); });
  }
  const nets = v1 ? order : order.slice().sort((p, q) => p.localeCompare(q, 'en', { numeric: true }));
  return { kind, v1, from: raw.from, fromNm: raw.fromNm || '', table, msg, nets, res, tOrder: raw.table.map(r => r[0]), mOrder: raw.msg.map(r => r[0]), title: raw.title || '' };
}
function rtRipRandNet() {
  const lv = rtLv(), cnt = { easy: 4, mid: 5, hard: 6 }[lv], X = rtPick(['B', 'D']), others = ['A', 'B', 'C', 'D', 'E'].filter(x => x !== X);
  const cases = rtShuffle(['keep', 'new', 'same', 'big', 'small'].concat(lv === 'hard' ? ['inf'] : []));
  while (cases.length < cnt) cases.push(rtPick(['same', 'big', 'small', 'new']));
  const t = [], m = [];
  cases.slice(0, Math.max(cnt, cases.length)).forEach((kind, i) => {
    const net = 'Net' + (i + 1), Y = rtPick(others);
    if (kind === 'keep') t.push([net, prRand(1, 9), rtPick(others.concat([X]))]);
    else if (kind === 'new') m.push([net, prRand(1, 9)]);
    else if (kind === 'same') { const c = prRand(2, 9); let v; do { v = prRand(1, 11); } while (v + 1 === c); t.push([net, c, X]); m.push([net, v]); }
    else if (kind === 'big') { const c = prRand(1, 8); t.push([net, c, Y]); m.push([net, prRand(c - 1, c + 5)]); }
    else if (kind === 'small') { const c = prRand(4, 12); t.push([net, c, Y]); m.push([net, prRand(1, c - 2)]); }
    else { t.push([net, prRand(2, 8), X]); m.push([net, 15 + prRand(0, 1)]); }
  });
  return rtRipBuild('net', { table: t, msg: rtShuffle(m), from: X });
}
function rtRipRandV1() {
  const nb = rtShuffle([[160, 1, 1, 1], [160, 2, 2, 2], [160, 3, 3, 3]].map(a => rtStr(rtIp(...a))));
  const ifs = ['S0', 'S1', 'S2'], from = nb[prRand(0, 2)], fromIf = ifs[nb.indexOf(from)];
  const used = new Set(), net = () => { for (;;) { const c = rtPick(['A', 'B', 'C']); const ip = c === 'A' ? rtIp(prRand(1, 126), 0, 0, 0) : c === 'B' ? rtIp(prRand(128, 191), prRand(0, 255), 0, 0) : rtIp(prRand(192, 223), prRand(0, 255), prRand(0, 255), 0); const s = rtStr(ip); if (!used.has(s) && (ip >>> 24) !== 160) { used.add(s); return s; } } };
  const t = [], m = [];
  // 받는 이웃으로 가는 줄 하나는 반드시(새 줄의 Interface 를 표에서 찾게)
  t.push([net(), prRand(2, 6), from, fromIf]);
  const kinds = rtShuffle(['same', 'big', 'small', 'keep', 'new']);
  kinds.forEach(k => {
    const other = nb.filter(x => x !== from), oi = prRand(0, 1), o = other[oi], oIf = ifs[nb.indexOf(o)];
    if (k === 'keep') t.push([net(), prRand(1, 9), o, oIf]);
    else if (k === 'new') m.push([net(), prRand(1, 8)]);
    else if (k === 'same') { const n = t[0][0]; m.push([n, prRand(1, 9)]); if (m[m.length - 1][1] + 1 === t[0][1]) m[m.length - 1][1]++; }
    else if (k === 'big') { const c = prRand(2, 7), n = net(); t.push([n, c, o, oIf]); m.push([n, prRand(c, c + 4)]); }
    else { const c = prRand(5, 11), n = net(); t.push([n, c, o, oIf]); m.push([n, prRand(1, c - 2)]); }
  });
  if (Math.random() < 0.5) m.push([net(), prRand(1, 8)]);
  return rtRipBuild('v1', { table: t, msg: rtShuffle(m), from, fromNm: '이웃 라우터의 인터페이스' });
}
// 갱신 그림: 갱신 전 | 받은 메시지(+1) | 갱신 후 — 화살표 색 = 추가(초록) · 교체(갈색) · 유지(회색)
// vis(i) = 갱신 후 칸을 보여 줄지 (채점 전에는 '?' 로 가림)
function rtRipLaneSvg(S, cur, vis) {
  vis = vis || (() => true);
  const v1 = S.v1, n = S.nets.length, rh = 34, top = 30, cw = v1 ? 200 : 128, gx = v1 ? 70 : 56;
  const X0 = 6, X1 = X0 + cw + gx, X2 = X1 + cw + gx, W = X2 + cw + 6, H = top + n * rh + 8;
  let s = `<defs><marker id="rt-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="rt-ahp"/></marker></defs>`;
  [['갱신 전', X0], [`받은 메시지 (${escHtml(S.from)}) +1`, X1], ['갱신 후', X2]].forEach(([h, x]) => { s += `<text x="${x + cw / 2}" y="18" text-anchor="middle" class="rt-lh">${h}</text>`; });
  const cell = (x, y, txt, cls) => `<rect x="${x}" y="${y}" width="${cw}" height="${rh - 8}" rx="7" class="rt-lc ${cls || ''}"/><text x="${x + 8}" y="${y + 17}" class="rt-lt">${txt}</text>`;
  S.nets.forEach((net, i) => {
    const y = top + i * rh, t = S.table[net], m = S.msg[net], o = S.res.out[net], w = S.res.why[net], on = cur === i, dim = cur != null && !on;
    const nm = v1 ? net : net;
    const g = `<g class="${dim ? 'rt-dim' : ''}${on ? ' rt-on' : ''}">`;
    let row = g;
    row += t ? cell(X0, y, `${nm}  ${t.cost}  ${escHtml(t.nh)}`, '') : `<text x="${X0 + 8}" y="${y + 17}" class="rt-lt none">(없음)</text>`;
    if (m) row += cell(X1, y, `${nm}  ${m.cost} → <tspan class="rt-plus">${Math.min(16, m.cost + 1)}</tspan>`, 'msg');
    if (!vis(i)) { row += cell(X2, y, `${nm}  ?  ?`, '') + (m ? `<line x1="${X1 + cw + 2}" y1="${y + 13}" x2="${X2 - 3}" y2="${y + 13}" class="rt-la kp" marker-end="url(#rt-ah)"/>` : ''); s += row + '</g>'; return; }
    row += cell(X2, y, `${nm}  ${o.cost}  ${escHtml(o.nh)}`, RT_WHY_CLS[w]);
    const cls = RT_WHY_CLS[w];
    if (m) row += `<line x1="${X1 + cw + 2}" y1="${y + 13}" x2="${X2 - 3}" y2="${y + 13}" class="rt-la ${cls}" marker-end="url(#rt-ah)"/>`;
    if (t && (w === 'keep' || w === 'big')) row += `<path d="M${X0 + cw + 2},${y + 13} C${X1 - 10},${y - 6} ${X1 + cw + 10},${y - 6} ${X2 - 3},${y + 13}" class="rt-la kp" marker-end="url(#rt-ah)"/>`;
    row += `<text x="${(X1 + cw + X2) / 2}" y="${y + 8}" text-anchor="middle" class="rt-lw ${cls}">${{ keep: '', new: '추가', same: '교체', big: '무시', small: '교체' }[w]}</text>`;
    s += row + '</g>';
  });
  return `<svg class="rt-svg rt-lanesvg${v1 ? ' v1' : ''}" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="RIP 갱신 그림">${s}</svg>`;
}
// 갱신 알고리즘 흐름도 [p.14] — kind 에 따라 지나는 길을 칠함
function rtRipFlowSvg(kind) {
  const on = (k) => ({ q1: ['new', 'same', 'big', 'small'], add: ['new'], q2: ['same', 'big', 'small'], rp1: ['same'], q3: ['big', 'small'], rp2: ['small'], keep: ['big'], none: ['keep'] }[k] || []).includes(kind) ? ' on' : '';
  const box = (x, y, w, t, k, d) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="${d ? 15 : 7}" class="rt-fb${d ? ' q' : ''}${on(k)}"/><text x="${x + w / 2}" y="${y + 19.5}" text-anchor="middle" class="rt-ft">${t}</text>`;
  const ln = (x1, y1, x2, y2, k, t, tx, ty) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="rt-fa${on(k)}" marker-end="url(#rt-ah2)"/>${t ? `<text x="${tx}" y="${ty}" class="rt-fat">${t}</text>` : ''}`;
  const s = `<defs><marker id="rt-ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="rt-ahp"/></marker></defs>
    ${box(10, 8, 150, '받은 홉 수 + 1', 'q1')}${ln(160, 23, 196, 23, 'q1')}
    ${box(198, 8, 140, '표에 있는 주소?', 'q1', 1)}${ln(268, 38, 268, 62, 'q2', '예', 274, 54)}${ln(338, 23, 380, 23, 'add', '아니오', 342, 16)}${box(382, 8, 90, '추가', 'add')}
    ${box(198, 64, 140, 'Next Hop 같음?', 'q2', 1)}${ln(338, 79, 380, 79, 'rp1', '예', 352, 72)}${box(382, 64, 90, '교체', 'rp1')}${ln(268, 94, 268, 118, 'q3', '아니오', 274, 110)}
    ${box(198, 120, 140, '홉 수가 더 작음?', 'q3', 1)}${ln(338, 135, 380, 135, 'rp2', '예', 352, 128)}${box(382, 120, 90, '교체', 'rp2')}${ln(268, 150, 268, 170, 'keep', '아니오', 274, 164)}${box(208, 172, 120, '기존 유지', 'keep')}
    ${box(10, 120, 150, kind === 'keep' ? '받은 정보 없음 → 유지' : '(메시지에 없으면 유지)', 'none')}`;
  return `<svg class="rt-svg rt-flowsvg" viewBox="0 0 480 210" width="100%" style="max-width:480px" role="img" aria-label="RIP 갱신 흐름도">${s}</svg>`;
}

// ════════════════════════════════════════════════════════
//  RIP n차 교환용 단일 AS 토폴로지 (라우터 사슬 · 가지) [p.17~19]
// ════════════════════════════════════════════════════════
const RT_SHAPES = {
  c3: { pos: [[0, 0], [1, 0], [2, 0]], edges: [[0, 1], [1, 2]] },
  c4: { pos: [[0, 0], [1, 0], [2, 0], [3, 0]], edges: [[0, 1], [1, 2], [2, 3]] },
  t4: { pos: [[0, 0], [1, 0], [2, 0], [1, 1]], edges: [[0, 1], [1, 2], [1, 3]] },
  c5: { pos: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  y5: { pos: [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1]], edges: [[0, 1], [1, 2], [2, 3], [1, 4]] },
};
function rtTopo(key) {
  const sh = RT_SHAPES[key], used = new Set();
  const uniq = (ns, f) => { for (;;) { const v = f(); if (!used.has(ns + v)) { used.add(ns + v); return v; } } };
  const R = sh.pos.map((p, i) => ({ name: 'R' + (i + 1), x: p[0], y: p[1], ifs: [] }));
  const nets = [], link = R.map(() => []), edges = [];
  R.forEach((r, i) => {
    const ip = rtIp(200, 1, uniq('c', () => prRand(1, 9) * 10), 0);
    nets.push({ ip, n: 24, kind: 'lan', routers: [i] });
    r.ifs.push({ name: 'E0', net: nets.length - 1, ip: ip + 1 });
  });
  sh.edges.forEach(([a, b]) => {
    const ip = rtIp(200, 2, uniq('l', () => prRand(1, 9) * 10), 0);
    nets.push({ ip, n: 24, kind: 'link', routers: [a, b] });
    const k = nets.length - 1;
    R[a].ifs.push({ name: 'S' + (R[a].ifs.length - 1), net: k, ip: ip + 1 });
    R[b].ifs.push({ name: 'S' + (R[b].ifs.length - 1), net: k, ip: ip + 2 });
    link[a][b] = link[b][a] = k;
    edges.push([a, b, k]);
  });
  return { key, R, nets, link, edges };
}
function rtIf(topo, r, k) { return topo.R[r].ifs.find(f => f.net === k); }
function rtAdj(topo, r) { return topo.edges.filter(e => e[0] === r || e[1] === r).map(e => (e[0] === r ? e[1] : e[0])); }
function rtBfs(topo, s) {
  const n = topo.R.length, dist = Array(n).fill(Infinity), par = Array(n).fill(-1), q = [s];
  dist[s] = 0;
  while (q.length) { const u = q.shift(); rtAdj(topo, u).forEach(v => { if (dist[v] === Infinity) { dist[v] = dist[u] + 1; par[v] = u; q.push(v); } }); }
  return { dist, par };
}
function rtRoute(topo, t, k) {
  const net = topo.nets[k];
  if (net.routers.includes(t)) return { c: true, ifc: rtIf(topo, t, k).name, cost: 0, path: [t] };
  const B = rtBfs(topo, t), o = net.routers.reduce((a, b) => (B.dist[b] < B.dist[a] ? b : a));
  const path = [o];
  while (path[0] !== t) path.unshift(B.par[path[0]]);
  const f = path[1], lk = topo.link[t][f];
  return { c: false, nh: rtIf(topo, f, lk).ip, nhR: f, ifc: rtIf(topo, t, lk).name, cost: B.dist[o], path };
}
function rtNetName(topo, k) {
  const N = topo.nets[k];
  return N.kind === 'lan' ? `${topo.R[N.routers[0]].name} LAN` : `${topo.R[N.routers[0]].name}–${topo.R[N.routers[1]].name}`;
}
// n차 교환 그림: known = 라우터 t 가 아는 네트워크 집합 → 칠함
function rtTopoSvg(topo, hi, known, round) {
  const X = x => 80 + x * 190, Y = y => 96 + y * 150;
  const mx = Math.max(...topo.R.map(r => r.x)), my = Math.max(...topo.R.map(r => r.y));
  const W = X(mx) + 90, H = my ? Y(1) + 80 : 150;
  const kn = k => known && known.has(k) ? ' known' : '';
  let s = '';
  topo.edges.forEach(([a, b, k]) => {
    const A = topo.R[a], B = topo.R[b], N = topo.nets[k], ax = X(A.x), ay = Y(A.y), bx = X(B.x), by = Y(B.y);
    s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" class="rt-lk${kn(k) ? ' path' : ''}"/>`;
    if (ay === by) s += `<text x="${(ax + bx) / 2}" y="${ay - 9}" text-anchor="middle" class="rt-nt${kn(k) ? ' on' : ''}">${rtCidr(N.ip, N.n)}</text>`;
    else s += `<text x="${ax + 8}" y="${(ay + by) / 2 + 4}" class="rt-nt${kn(k) ? ' on' : ''}">${rtCidr(N.ip, N.n)}</text>`;
  });
  topo.R.forEach((r, i) => {
    const cx = X(r.x), cy = Y(r.y), k = r.ifs[0].net, N = topo.nets[k], up = r.y === 0, ly = up ? cy - 64 : cy + 40;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${up ? ly + 22 : ly}" class="rt-lk${kn(k) ? ' path' : ''}"/>`;
    s += `<rect x="${cx - 62}" y="${ly}" width="124" height="22" rx="7" class="rt-lan${kn(k)}"/><text x="${cx}" y="${ly + 15}" text-anchor="middle" class="rt-nt">${rtCidr(N.ip, N.n)}</text>`;
    s += `<circle cx="${cx}" cy="${cy}" r="18" class="rt-rt${i === hi ? ' me' : ''}"/><text x="${cx}" y="${cy + 4.5}" text-anchor="middle" class="rt-rn${i === hi ? ' me' : ''}">${r.name}</text>`;
  });
  if (round != null) s += `<text x="10" y="18" class="rt-asname">${round}차 교환 후 ${topo.R[hi].name} 가 아는 네트워크 = 초록</text>`;
  return `<svg class="rt-svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="네트워크 그림">${s}</svg>`;
}

// ════════════════════════════════════════════════════════
//  Dijkstra (OSPF SPF) [추가6 p.28~48]
// ════════════════════════════════════════════════════════
function rtDijk(n, E, s) {
  const dist = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = [], steps = [];
  let tie = false;
  dist[s] = 0;
  steps.push({ u: null, dist: dist.slice(), prev: prev.slice(), done: [] });
  while (done.length < n) {
    let u = -1;
    for (let v = 0; v < n; v++) if (!done.includes(v) && (u < 0 || dist[v] < dist[u])) u = v;
    if (dist[u] === Infinity) break;
    for (let v = 0; v < n; v++) if (v !== u && !done.includes(v) && dist[v] === dist[u]) tie = true;
    done.push(u);
    E.forEach(e => {
      const v = e.a === u ? e.b : e.b === u ? e.a : -1;
      if (v < 0 || done.includes(v)) return;
      const t = dist[u] + e.w;
      if (t < dist[v]) { dist[v] = t; prev[v] = u; } else if (t === dist[v]) tie = true;
    });
    steps.push({ u, dist: dist.slice(), prev: prev.slice(), done: done.slice() });
  }
  return { dist, prev, order: done, steps, tie };
}
function rtFirstHop(prev, s, v) { let x = v; while (prev[x] !== s && prev[x] >= 0) x = prev[x]; return x; }
const RT_GLAYOUT = {
  4: { pos: [[0, 1], [1, 0], [1, 2], [2, 1]], cand: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3]], m: [4, 5] },
  5: { pos: [[0, 1], [1, 0], [1, 2], [2, 0], [2, 2]], cand: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4]], m: [6, 7] },
  6: { pos: [[0, 1], [1, 0], [1, 2], [2, 0], [2, 2], [3, 1]], cand: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5], [1, 4]], m: [7, 9] },
};
function rtNewGraph() {
  const lv = rtLv(), n = { easy: 4, mid: 5, hard: 6 }[lv], L = RT_GLAYOUT[n], wmax = { easy: 9, mid: 12, hard: 20 }[lv];
  for (let t = 0; t < 2000; t++) {
    const m = prRand(L.m[0], L.m[1]), cand = rtShuffle(L.cand), par = [...Array(n).keys()];
    const find = x => (par[x] === x ? x : (par[x] = find(par[x])));
    const pickE = [], rest = [];
    cand.forEach(([a, b]) => { if (find(a) !== find(b)) { par[find(a)] = find(b); pickE.push([a, b]); } else rest.push([a, b]); });
    if (pickE.length !== n - 1) continue;
    const E = pickE.concat(rest.slice(0, Math.max(0, m - pickE.length))).map(([a, b]) => ({ a, b, w: prRand(1, wmax) }));
    const res = rtDijk(n, E, 0);
    if (res.tie || res.order.length !== n) continue;
    if (!E.some(e => e.a === 0 && res.prev[e.b] !== 0) && Math.random() < 0.8) continue;
    return { n, pos: L.pos, E, res };
  }
  throw new Error('그래프 생성 실패');
}
// st = Dijkstra 단계(없으면 그냥 그림): 확정 노드 · 이번에 고른 노드 · 거리 · 트리 간선을 칠함
function rtGraphSvg(g, st, final) {
  const X = x => 56 + x * 175, Y = y => 48 + y * 92;
  const W = X(Math.max(...g.pos.map(p => p[0]))) + 56, H = Y(2) + 46;
  const tree = new Set();
  if (st) st.done.forEach(v => { if (st.prev[v] >= 0) tree.add(Math.min(v, st.prev[v]) + '-' + Math.max(v, st.prev[v])); });
  if (final) for (let v = 1; v < g.n; v++) if (g.res.prev[v] >= 0) tree.add(Math.min(v, g.res.prev[v]) + '-' + Math.max(v, g.res.prev[v]));
  let s = '';
  g.E.forEach(e => {
    const [ax, ay] = g.pos[e.a], [bx, by] = g.pos[e.b], x1 = X(ax), y1 = Y(ay), x2 = X(bx), y2 = Y(by), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const on = tree.has(Math.min(e.a, e.b) + '-' + Math.max(e.a, e.b));
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="rt-lk${on ? ' path' : ''}"/>`;
    s += `<rect x="${mx - 14}" y="${my - 10}" width="28" height="20" rx="10" class="rt-cchip"/><text x="${mx}" y="${my + 4.5}" text-anchor="middle" class="rt-cnum">${e.w}</text>`;
  });
  g.pos.forEach(([x, y], i) => {
    const done = st && st.done.includes(i), cur = st && st.u === i;
    s += `<circle cx="${X(x)}" cy="${Y(y)}" r="19" class="rt-rt${i === 0 ? ' me' : ''}${done ? ' done' : ''}${cur ? ' cur' : ''}"/><text x="${X(x)}" y="${Y(y) + 4.5}" text-anchor="middle" class="rt-rn${i === 0 ? ' me' : ''}">R${i + 1}</text>`;
    if (st) { const d = st.dist[i]; s += `<rect x="${X(x) - 17}" y="${Y(y) - 41}" width="34" height="17" rx="8.5" class="rt-dchip${done ? ' fix' : ''}"/><text x="${X(x)}" y="${Y(y) - 28.5}" text-anchor="middle" class="rt-dnum">${d === Infinity ? '∞' : d}</text>`; }
  });
  return `<svg class="rt-svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="링크 비용 그래프">${s}</svg>`;
}

// ════════════════════════════════════════════════════════
//  한 문항씩 (OSPF 링크 비용 · 경로 비용 · RIP 홉 · RIP 한 줄 · 포워딩) — OX · 용어 없음
//   문항 = { cat, kind: 'text' | 'choice', q, ans, check(v) | opts + ansIdx, exp }
// ════════════════════════════════════════════════════════
function rtTI(cat, q, ans, check, exp, data) { return { cat, kind: 'text', q, ans, check, exp, data: data || {} }; }
function rtCI(cat, q, opts, ansIdx, exp, data) { return { cat, kind: 'choice', q, opts, ansIdx, ans: opts[ansIdx], exp, data: data || {} }; }
function rtEnt(net, c, nh) { return `(${net}, ${c}, ${nh})`; }
function rtPathHtml(p) {
  return `<span class="rt-path"><span class="pr-chip">출발</span>${p.map(b => ` ─ <b>${escHtml(rtBwName(b))}</b> ─ <span class="rt-dot">●</span>`).join('').replace(/<span class="rt-dot">●<\/span>$/, '<span class="pr-chip">목적지</span>')}</span>`;
}
function rtRipWhy(w, m, X, cur, res) {
  const plus = `받은 홉 수 ${m} + 1 = ${Math.min(16, m + 1)}${m + 1 >= 16 ? ' (16 = 무한대, 도달 불가)' : ''}`;
  const t = {
    keep: () => '받은 정보가 없어 그대로 둡니다.',
    new: () => `${plus}. 표에 없는 새 주소 → <b>추가</b>.`,
    same: () => `${plus}. Next Hop 이 기존과 같은 ${escHtml(X)} → 홉 수가 ${res.cost > cur.cost ? '커졌어도' : res.cost < cur.cost ? '작아졌으므로' : '같아도'} <b>교체</b> (같은 이웃의 최신 정보를 따름).`,
    big: () => `${plus}. Next Hop 이 다르고(${escHtml(cur.nh)} ≠ ${escHtml(X)}) 기존 ${cur.cost} 보다 작지 않음 → 기존 <b>유지</b>.`,
    small: () => `${plus}. Next Hop 이 다르지만(${escHtml(cur.nh)} ≠ ${escHtml(X)}) 기존 ${cur.cost} 보다 작음 → <b>교체</b>.`,
  };
  return t[w]() + ' [추가6 p.14~16]';
}
const RT_GEN = {
  // 포워딩: 목적지와 같은 네트워크 줄 → 없으면 디폴트 → 그것도 없으면 폐기 [추가5 p.8 · 12]. 겹치는 줄(최장 일치)은 보충 설정에서만
  lpmPick() {
    const lv = rtLv(), lpm = RT && RT.opt.lpm, a = prRand(1, 250);
    const ents = [];
    const used = new Set();
    const nn = lv === 'easy' ? 3 : 4;
    while (ents.length < nn) { const b = prRand(0, 255); if (used.has(b)) continue; used.add(b); ents.push({ ip: rtIp(10, a, b, 0), n: 24 }); }
    if (lpm) { const e0 = ents[0]; ents.push({ ip: rtIp(10, a, 0, 0), n: 16 }); if (lv !== 'easy') ents.push({ ip: e0.ip + prRand(0, 1) * 128, n: 25 }); }
    ents.forEach(e => { e.nh = rtStr(rtIp(10, 9, prRand(1, 99), prRand(1, 2))); });
    if (Math.random() < 0.6) ents.push({ ip: 0, n: 0, nh: rtStr(rtIp(10, 9, prRand(1, 99), 1)), def: true });
    const tbl = rtShuffle(ents);
    tbl.forEach((e, i) => { e.ifc = 'm' + i; });
    const real = tbl.filter(e => !e.def), want = rtPick(real.concat([null]));
    let dst = null;
    for (let t = 0; t < 400 && dst == null; t++) {
      const ip = want ? want.ip + prRand(1, 2 ** (32 - want.n) - 2) : rtIp(rtPick([172, 192, 203, 10]), prRand(0, 255), prRand(0, 255), prRand(1, 254));
      const m = real.filter(e => rtIn(ip, e.ip, e.n)), best = m.reduce((x, e) => (!x || e.n > x.n ? e : x), null);
      if ((want && best === want) || (!want && !best)) dst = ip;
    }
    const m = real.filter(e => rtIn(dst, e.ip, e.n)), best = m.reduce((x, e) => (!x || e.n > x.n ? e : x), null), def = tbl.find(e => e.def);
    const hit = best || def || null, opts = tbl.map(e => e.ifc).concat(['폐기 (drop)']);
    return rtCI('포워딩', `라우터의 라우팅 테이블이 다음과 같다. 목적지 <b class="rt-mono">${rtStr(dst)}</b> 인 패킷은 어디로 나가는가?
      ${rtTableHtml(['Network / Mask', 'Next Hop', 'Interface'], tbl.map(e => [`<span class="rt-mono">${e.def ? '0.0.0.0 / 0.0.0.0 (디폴트)' : `${rtStr(e.ip)} / ${rtStr(rtMask(e.n))}`}</span>`, `<span class="rt-mono">${e.nh}</span>`, `<b>${e.ifc}</b>`]))}`,
    opts, hit ? tbl.indexOf(hit) : opts.length - 1,
    (m.length > 1 ? `일치하는 줄: ${m.map(e => `<span class="pr-chip rt-mono">${rtCidr(e.ip, e.n)}</span>`).join('')} — 겹치면 prefix 가 가장 긴 <b>/${best.n}</b> → <b>${best.ifc}</b> <span class="rt-chip">보충 · 슬라이드 밖</span>`
      : m.length ? `목적지를 마스크와 AND → <span class="rt-mono">${rtCidr(best.ip, best.n)}</span> 와 같음 → <b>${best.ifc}</b>.`
        : def ? `같은 네트워크 줄이 없어 디폴트 경로(0.0.0.0 / 0.0.0.0) → <b>${def.ifc}</b>. 디폴트 경로 = 표에 목적지 경로가 없을 때 쓰는 경로 [추가5 p.8 · 12].`
          : `같은 네트워크 줄도 디폴트 경로도 없음 → <b>폐기</b>. 라우터는 표에 목적지 네트워크가 없으면 패킷을 폐기 [추가5 p.12].`),
    { fwd: m.length ? 'match' : def ? 'def' : 'drop', dst, rows: tbl.filter(e => !e.def).map(e => ({ ip: e.ip, n: e.n, ifc: e.ifc, hit: m.includes(e) })) });
  },
  ospfCost() {
    const b = rtPickBw(), c = rtCost(b.bps);
    return rtTI('OSPF 비용', `참고 대역폭 100Mbps 기준, <b>${escHtml(rtBwName(b))}</b> 인터페이스의 OSPF 링크 비용은? (숫자만)`, String(c), v => rtParseNum(v) === c,
      `비용 = 10<sup>8</sup> / 인터페이스 대역폭(bps), 소수점은 버리고 1 미만이면 1 [추가6 p.49].<br>${rtCostWhy(b)}${b.bps === 2e7 ? '<br>주의: 20Mbps 를 2 로 쓰면 틀림(10<sup>8</sup>/2×10<sup>7</sup> = 5) — 2025 시험지 학생 오답.' : ''}`, { path: [b] });
  },
  pathCost() {
    const L = rtBwList(), p = Array.from({ length: prRand(2, rtLv() === 'easy' ? 3 : 4) }, () => rtPickBw(L)), sum = p.reduce((s, b) => s + rtCost(b.bps), 0);
    return rtTI('경로 비용', `다음 링크를 차례로 지나는 경로의 OSPF 총 비용은? (참고 대역폭 100Mbps, 숫자만)<br>${rtPathHtml(p)}`, String(sum), v => rtParseNum(v) === sum,
      p.map(rtCostWhy).join('<br>') + `<br>합 = ${p.map(b => rtCost(b.bps)).join(' + ')} = <b>${sum}</b> [p.50]`, { path: p });
  },
  ripHop() {
    const n = prRand(3, rtLv() === 'easy' ? 3 : 5), oc = prRand(1, 9);
    const nets = [rtIp(oc, oc, oc, 0)];
    for (let i = 1; i < n; i++) nets.push(rtIp(192, 168, i * 10 + i + 1, 0));
    nets.push(rtIp(oc + 1, oc + 1, oc + 1, 0));
    const at = j => [j - 1, j].filter(r => r >= 0 && r < n);
    let r, j, hop;
    do { r = prRand(0, n - 1); j = prRand(0, n); hop = Math.min(...at(j).map(x => Math.abs(x - r))); } while (hop === 0 && Math.random() < 0.85);
    const chain = nets.map((x, i) => `<span class="rt-mono">${rtCidr(x, 24)}</span>${i < n ? ` — <b>R${i + 1}</b> — ` : ''}`).join('');
    return rtTI('RIP 홉 수', `${chain}<br>순으로 연결된 망에서 RIP 를 쓸 때, <b>R${r + 1}</b> 이 <b class="rt-mono">${rtCidr(nets[j], 24)}</b> 까지 계산하는 홉 수는? (숫자만)`, String(hop), v => rtParseNum(v) === hop,
      `RIP 메트릭 = 목적지 네트워크까지 거치는 라우터 수. 직접 연결은 0 [추가6 p.9]. ${rtCidr(nets[j], 24)} 는 ${at(j).map(x => 'R' + (x + 1)).join(' · ')} 에 직접 연결 → R${r + 1} 까지 <b>${hop}</b>.`, { chain: { nets, n, r, j, hop } });
  },
  ripRule() {
    const kind = rtPick(['new', 'same', 'same', 'big', 'small']), net = 'Net' + prRand(1, 6), X = rtPick(['A', 'B', 'D']), Y = rtPick(['A', 'B', 'D', 'E'].filter(x => x !== X));
    let c, m;
    if (kind === 'same') { c = prRand(2, 9); do { m = prRand(1, 12); } while (m + 1 === c); }
    else if (kind === 'big') { c = prRand(2, 8); m = prRand(c, c + 5); }
    else if (kind === 'small') { c = prRand(4, 12); m = prRand(1, c - 2); }
    else { c = null; m = prRand(1, 10); }
    const cur = c == null ? null : { cost: c, nh: kind === 'same' ? X : Y };
    const r = rtRipApply(cur ? { [net]: cur } : {}, { [net]: { cost: m } }, X), res = r.out[net];
    const show = e => rtEnt(net, e.cost, e.nh);
    const opts = [...new Set([show(res), cur ? show(cur) : '표에 추가하지 않는다', show({ cost: m, nh: X }), cur ? show({ cost: cur.cost + 1, nh: cur.nh }) : show({ cost: m + 2, nh: X })])].slice(0, 4);
    const sh = rtShuffle(opts);
    return rtCI('RIP 갱신', `라우터의 표에 ${cur ? `<b class="rt-mono">${show(cur)}</b>` : `<b>${net}</b> 줄이 없다`}. 이웃 <b>${X}</b> 로부터 RIP 메시지 <b class="rt-mono">(${net}, ${m})</b> 를 받았다. 갱신 후 ${net} 줄은? (Network, Cost, Next Hop)`,
      sh, sh.indexOf(show(res)), rtRipWhy(r.why[net], m, X, cur, res), { rip: r.why[net] });
  },
};
const RT_COST_KINDS = ['ospfCost', 'ospfCost', 'pathCost'];
const RT_EXAM_KINDS = ['ospfCost', 'pathCost', 'ripHop', 'ripRule', 'lpmPick', 'ospfCost', 'pathCost', 'ripRule', 'lpmPick', 'ripHop'];

// ════════════════════════════════════════════════════════
//  개념 한 장 (접히는 그림 설명 — 문항 아님)
// ════════════════════════════════════════════════════════
function rtCard(h, body, src) { return `<div class="rt-card"><h5>${h}</h5>${body}${src ? `<div class="rt-src">${src}</div>` : ''}</div>`; }
const RT_CARDS = {
  sub27: () => rtCard('/27 칸 나누기', `<div class="rt-sbar mini">${[...Array(8).keys()].map(i => `<div class="rt-sbk"><b>.${i * 32}</b><small>~.${i * 32 + 31}</small></div>`).join('')}</div>
    <div class="rt-note">/24 를 /27 로 → 2<sup>3</sup> = 8칸, 칸마다 32개. 마스크 255.255.255.<b>224</b>. 칸의 첫 주소 = 네트워크, 끝 = 브로드캐스트, 사이 30개 = 장비.</div>
    ${rtTableHtml(['길이', '칸 수', '칸 크기', '마스크 끝'], [['/26', '4', '64', '.192'], ['/27', '8', '32', '.224'], ['/28', '16', '16', '.240']])}`, '추가3 서브넷팅'),
  cost: () => rtCard('OSPF 링크 비용 = 10<sup>8</sup> / bps', rtTableHtml(['케이블', '비용'], [[`Fast Ethernet 이상`, '1'], ['50Mbps', '<b>2</b>'], ['20Mbps', '<b>5</b>'], ['10Mbps (Ethernet)', '10'], ['E1 2.048M', '48'], ['T1 1.544M', '64'], ['64Kbps', '1562']]) +
    `<div class="rt-note">소수점 버림, 1 미만은 1. 표의 Cost = 지나는 링크 + <b>목적지 링크</b>, 직결 = 그 링크 비용 · C (예: 64Kbps 직결 → 1562, C).</div>`, '추가6 p.49 · 55~56'),
  ifc: () => rtCard('인터페이스 a, b, c', `<svg class="rt-svg" viewBox="0 0 200 130" width="200"><circle cx="100" cy="65" r="18" class="rt-rt me"/><text x="100" y="69.5" text-anchor="middle" class="rt-rn me">R</text>
    <path d="M40,65 A60,60 0 1,1 100,125" class="rt-clock" marker-end="url(#rt-ah3)"/><defs><marker id="rt-ah3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="rt-ahp"/></marker></defs>
    <text x="22" y="69" class="rt-ift on">a</text><text x="96" y="12" class="rt-ift on">b</text><text x="170" y="69" class="rt-ift on">c</text><text x="40" y="22" class="rt-fat">9시부터</text></svg>
    <div class="rt-note">라우터에서 나가는 선을 <b>9시 방향부터 시계 방향</b>으로 a, b, c … (왼쪽 → 위 → 오른쪽 → 아래). 아래-왼쪽 선은 마지막.</div>`, '추가6 p.20 · 55'),
  nh: () => rtCard('Next Hop = 이웃의 마주 보는 IP', `<svg class="rt-svg" viewBox="0 0 260 70" width="260"><line x1="40" y1="35" x2="220" y2="35" class="rt-lk"/><circle cx="40" cy="35" r="17" class="rt-rt me"/><text x="40" y="39.5" text-anchor="middle" class="rt-rn me">나</text>
    <circle cx="220" cy="35" r="17" class="rt-rt"/><text x="220" y="39.5" text-anchor="middle" class="rt-rn">이웃</text><text x="74" y="58" class="rt-host">.33 (내 것 ✗)</text><text x="150" y="58" class="rt-host on">.34 ✔</text></svg>
    <div class="rt-note">직접 붙은 네트워크는 C. 멀리 있는 네트워크는 <b>첫 이웃</b>이 나와 마주 보는 인터페이스 주소 (2024 선배 오답: 자기 주소 .33).</div>`, '추가6 p.21 · 56'),
  bgp: () => rtCard('BGP 출구 고르기', `<div class="rt-flow"><div class="rt-fl on"><b>1</b> LOCAL_PREF<small>큰 값</small></div><span class="rt-arr">→</span><div class="rt-fl on"><b>2</b> AS-PATH<small>짧은 것</small></div><span class="rt-arr">→</span><div class="rt-fl on"><b>3</b> NEXT-HOP<small>가까운 것</small></div></div>
    <div class="rt-note">LOCAL_PREF 기본 100, iBGP 로 <b>자기 AS 안에서만</b> 전파(eBGP 로 안 넘어감 → 다른 AS 의 값은 방해 조건). NEXT-HOP: eBGP 로 넘어올 때 보낸 라우터의 경계 IP 로 바뀌고, AS 안에서는 유지 → 라우터는 AS 안 경로와 합쳐 표를 만든다.</div>`, '추가6 p.79~91'),
  rip: () => rtCard('RIP 갱신 규칙', rtRipFlowSvg('') + '<div class="rt-note">16 = 무한대(도달 불가). 같은 이웃이 알려 준 값은 커져도 교체 — 2024 선배 오답(Net3 을 4 로 둠).</div>', '추가6 p.9 · 14~16'),
  cls: () => rtCard('RIPv1 = 클래스 기본 마스크', rtTableHtml(['첫 바이트', '클래스', '마스크'], [['0 ~ 127', 'A', '255.0.0.0'], ['128 ~ 191', 'B', '255.255.0.0'], ['192 ~ 223', 'C', '255.255.255.0']]) + '<div class="rt-note">RIPv1 은 Classful · 메시지에 마스크가 없음 → 새 줄의 마스크는 클래스로 정함 (150.10.0.0 → B → 255.255.0.0). Interface = 그 이웃(Next Hop)으로 가는 기존 줄의 인터페이스.</div>', '추가6 p.23 · 추가3 p.15 · 29'),
  dijk: () => rtCard('Dijkstra 한 줄씩', '<div class="rt-note">① 출발 0, 나머지 ∞ ② 확정 안 된 노드 중 거리 최소를 확정 ③ 그 노드를 거치는 길이 더 짧으면 이웃 거리 · 이전 노드 고침 ④ 모두 확정될 때까지. Next Hop = 출발에서 처음 거치는 노드.</div>', '추가6 p.28~48'),
  fwd: () => rtCard('포워딩', '<div class="rt-note">목적지 IP 를 줄마다 마스크와 AND → 그 줄 네트워크와 같으면 그 인터페이스. 없으면 디폴트 경로(0.0.0.0/0), 그것도 없으면 폐기.</div>', '추가5 p.8 · 12'),
};
// 떠 있는 "개념 카드" 창에 넘기는 목록 (문항 아님). 탭마다 먼저 보일 카드 순서
const RT_CARD_TITLE = { sub27: '/27 칸 나누기', cost: 'OSPF 링크 비용', ifc: '인터페이스 a, b, c', nh: 'Next Hop', bgp: 'BGP 출구 고르기', rip: 'RIP 갱신 규칙', cls: 'RIPv1 클래스 마스크', dijk: 'Dijkstra', fwd: '포워딩' };
const RT_CARD_VIEW = { as: ['sub27', 'cost', 'ifc', 'nh', 'bgp'], 'rip:net': ['rip'], 'rip:v1': ['rip', 'cls'], 'rip:ex': ['rip'], 'ospf:cost': ['cost'], 'ospf:path': ['cost'], 'ospf:dijk': ['dijk', 'cost'], fwd: ['fwd'], exam: ['cost', 'rip', 'fwd'] };
function rtConceptList() { return Object.keys(RT_CARDS).map(id => ({ id, title: RT_CARD_TITLE[id], html: RT_CARDS[id]() })); }
function rtConceptNow() { return (typeof RT !== 'undefined' && RT && RT_CARD_VIEW[rtModeKey()]) || RT_CARD_VIEW.as; }

// ════════════════════════════════════════════════════════
//  화면 (2차 개편: 무작위 기본 · 데스크탑 2열 무스크롤 · 떠 있는 개념 한 장)
// ════════════════════════════════════════════════════════
let RT = null;
const RT_VIEWS = [['as', '🌐 다른 AS 포함 표'], ['rip', '🔁 RIP 갱신'], ['ospf', '🧮 OSPF'], ['fwd', '⚖️ 포워딩 판정'], ['exam', '📝 실전 세트']];
const RT_SUBS = { rip: [['net', '일반 RIP'], ['v1', 'RIPv1 실주소'], ['ex', 'n차 교환']], ospf: [['cost', '링크 비용'], ['path', '경로 비교'], ['dijk', 'Dijkstra']] };
const RT_LV_NAME = { easy: '쉬움', mid: '보통', hard: '어려움' };
const RT_STAGES = [['s1', '① p.83'], ['s2', '② p.93~96'], ['s3', '③ 기출 6종']];
const RT_COLS = { net: 'Network', mask: 'Mask', cost: 'Cost', nh: 'Next Hop', if: 'Interface' };
const RT_CONCEPT_TABS = [['now', '지금 탭'], ['as', '다른 AS 표'], ['rip', 'RIP'], ['ospf', 'OSPF'], ['fwd', '포워딩'], ['all', '전체']];
const RT_CONCEPT_BY_TAB = { as: ['sub27', 'cost', 'ifc', 'nh', 'bgp'], rip: ['rip', 'cls'], ospf: ['cost', 'dijk'], fwd: ['fwd'] };

const RT_CSS = `
  /* 데스크탑: 1366x768 한 화면(페이지 세로 스크롤 0)에 2열 고정 */
  @media (min-width: 961px) {
    .legacy-practice.has-ask:has(#rt-shell) { padding-bottom: 0; }
    .legacy-practice:has(#rt-shell) > .pr-body { padding: 10px 18px 12px; }
  }
  #rt-shell { position: relative; }

  /* ── 상단 컴팩트 바 (1~2줄) ── */
  .rt-top { background: var(--card); border-radius: 16px; padding: 8px 12px 9px; margin-bottom: 10px; box-shadow: var(--shadow); position: relative; }
  .rt-bar1 { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--line); }
  .rt-bar1 .pr-seg { border-bottom: 0; gap: 0 16px; flex: 1; min-width: 0; }
  .rt-bar1 .pr-seg button { min-height: 36px; font-size: 13.5px; white-space: nowrap; }
  .rt-cbtn { flex: none; display: inline-flex; align-items: center; gap: 5px; min-height: 32px; padding: 0 11px; border: 1px solid var(--off-line); border-radius: 999px; background: var(--card); color: var(--ink); font: 700 12.5px var(--sans); cursor: pointer; white-space: nowrap; margin-bottom: 4px; }
  .rt-cbtn:hover { background: var(--bg); }
  .rt-cbtn.on { background: var(--hl); border-color: var(--ok); color: var(--ink); }
  .rt-cbtn:focus-visible { outline: 2px solid var(--ok); outline-offset: 2px; }

  .rt-bar2 { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding-top: 7px; font-size: 12.5px; }
  .rt-grp { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .rt-k { font-size: 11.5px; font-weight: 700; color: var(--sub); white-space: nowrap; }
  .rt-pseg { display: inline-flex; background: var(--wait-bg); border-radius: 999px; padding: 2px; gap: 2px; }
  .rt-pseg button { border: 0; background: transparent; border-radius: 999px; padding: 3px 9px; min-height: 26px; font: 700 12px var(--sans); color: var(--sub); cursor: pointer; white-space: nowrap; }
  .rt-pseg button:hover { color: var(--ink); }
  .rt-pseg button.on { background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.08); }
  .rt-pseg button:disabled { opacity: .45; cursor: not-allowed; }
  .rt-sel { height: 28px; max-width: 245px; padding: 0 8px; border: 1px solid var(--off-line); border-radius: 9px; background: var(--card); color: var(--ink); font: 600 12px var(--sans); cursor: pointer; }
  .rt-sel:focus { outline: 2px solid var(--ok); outline-offset: 1px; }
  .rt-sep { width: 1px; height: 18px; background: var(--line); }

  /* 세부 조건 팝오버(페이지 높이 변화 없음) */
  .rt-cfgbox { position: absolute; left: 0; right: 0; top: calc(100% + 6px); z-index: 35; background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 12px 14px; box-shadow: 0 10px 30px rgba(0,0,0,.18); }
  .rt-cfggrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px 14px; }
  .rt-cfgrow { display: flex; flex-direction: column; gap: 4px; }
  .rt-cfgrow .k { font-size: 11.5px; font-weight: 700; color: var(--sub); display: flex; align-items: center; gap: 6px; }
  .rt-cfgrow .fix { font-size: 10.5px; font-weight: 600; color: var(--faint); background: var(--bg); padding: 1px 6px; border-radius: 6px; }
  .rt-cfgfoot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line); }
  .rt-cfgfoot .sp { flex: 1; }
  .rt-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px; background: var(--band); color: var(--band-ink); font: 700 10px var(--mono); margin-left: 3px; }

  /* ── 데스크탑 2열 · 모바일 1열 ── */
  .rt-split { display: grid; grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr); gap: 12px; align-items: stretch; height: var(--rt-h, calc(100vh - 210px)); }
  .rt-single { background: var(--card); border-radius: 18px; box-shadow: var(--shadow); padding: 14px 16px; display: flex; flex-direction: column; max-height: var(--rt-h, calc(100vh - 210px)); min-height: 0; }
  .rt-single.rt-exam { height: var(--rt-h, calc(100vh - 210px)); }
  .rt-pane { background: var(--card); border-radius: 18px; box-shadow: var(--shadow); padding: 12px 14px; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
  .rt-left-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }
  .rt-left-foot { flex: none; border-top: 1px solid var(--line); padding-top: 8px; margin-top: 8px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .rt-left-foot .pr-actions { margin: 0; display: flex; flex-wrap: wrap; gap: 6px; width: 100%; }
  .rt-left-foot .pr-btn { min-height: 36px; padding: 0 12px; font-size: 13px; border-radius: 11px; }
  .rt-left-foot .rt-nextbtn { margin-left: auto; }
  .rt-right { overflow-y: auto; overscroll-behavior: contain; padding-bottom: 64px; }
  .rt-figfold { display: none; }

  /* ── 입력 · 텍스트 · 표 (컴팩트) ── */
  .rt-head { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; margin: 0 0 6px; }
  .rt-head h3 { font-size: 15px; font-weight: 700; color: var(--ink); margin: 0; }
  .rt-head small { font-size: 12px; font-weight: 500; color: var(--sub); }
  .rt-given { font-size: 13.5px; line-height: 1.6; margin: 0 0 6px; color: var(--ink); }
  .rt-conds { margin: 2px 0 8px; padding-left: 17px; font-size: 12.5px; line-height: 1.55; color: var(--ink); }
  .rt-conds li { margin: 1px 0; }
  .rt-mono { font-family: var(--mono); }
  .rt-hint { font-size: 11.5px; color: var(--sub); margin: 2px 0 6px; }
  .rt-lbl { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; font-weight: 700; color: var(--sub); margin: 8px 0 4px; }
  .rt-lbl small { font-weight: 500; color: var(--faint); font-size: 11px; }

  .pr-body .rt-at th, .pr-body .rt-at td { padding: 4px 5px; font-size: 12.5px; }
  .pr-body input.pr-num.rt-in { width: 112px; height: 32px; font-size: 13.5px; font-family: var(--mono); padding: 0 3px; }
  .pr-body input.pr-num.rt-in.sm { width: 46px; text-align: center; }
  .pr-body input.pr-num.rt-in.md { width: 84px; }
  .rt-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .rt-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); cursor: help; }
  .rt-in.open { border-bottom-style: dashed; background: var(--wait-bg); }

  /* ── 그림 도구 · SVG ── */
  .rt-figbar { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin: 0 0 6px; font-size: 11.5px; color: var(--sub); }
  .rt-tg { border: 1px solid var(--off-line); background: var(--card); border-radius: 999px; padding: 3px 9px; font: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer; color: var(--sub); min-height: 27px; display: inline-flex; align-items: center; gap: 3px; }
  .rt-tg:hover { color: var(--ink); border-color: var(--sub); }
  .rt-tg.on { background: var(--hl); border-color: var(--hl); color: var(--ink); font-weight: 700; }
  .rt-tg:disabled { opacity: .4; cursor: default; }
  .rt-figbar .sp { flex: 1; }
  .rt-fig { overflow: auto; -webkit-overflow-scrolling: touch; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); padding: 4px; }
  .rt-fig .rt-svg { display: block; margin: 0 auto; max-width: none; }
  @media (min-width: 961px) {
    .rt-fig .rt-svg.rt-svg-fit { width: auto; height: auto; max-width: 100%; max-height: calc(var(--rt-h, 520px) - 70px); }
  }
  @media (max-width: 960.98px) {
    .rt-fig .rt-svg.rt-svg-fit { width: 100%; height: auto; }
  }
  .rt-svg text { paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }
  .rt-asbox { fill: var(--card); stroke: var(--off-line); stroke-width: 1.4; stroke-dasharray: 5 4; }
  .rt-asbox.me { fill: var(--sage-bg); stroke: var(--sage); }
  .rt-asname { font: 700 12px var(--sans); fill: var(--sub); }
  .rt-lk { fill: none; stroke: var(--faint); stroke-width: 2.2; stroke-linejoin: round; }
  .rt-lk.bgp { stroke: var(--bad); stroke-dasharray: 7 4; opacity: .75; }
  .rt-lk.path { stroke: var(--ok); stroke-width: 4.5; stroke-dasharray: none; opacity: 1; }
  .rt-lk.dest { stroke: var(--bad); stroke-width: 5; stroke-dasharray: none; opacity: 1; }
  .rt-lk.exit { stroke: var(--bad-tag); stroke-width: 5; stroke-dasharray: 9 4; opacity: 1; }
  .rt-lk.cand { stroke: var(--off-line); stroke-width: 3.5; }
  .rt-lk.last { stroke: var(--bad); stroke-width: 5; opacity: 1; }
  .rt-lk.sub { stroke: var(--ok); stroke-width: 4; opacity: .85; }
  .rt-lk.dim { opacity: .3; }
  .rt-nt { font: 600 11.5px var(--mono); fill: var(--sub); }
  .rt-nt.on { fill: var(--ink); font-weight: 700; }
  .rt-host { font: 500 10.5px var(--mono); fill: var(--faint); }
  .rt-host.on { fill: var(--ok); font-weight: 700; }
  .rt-ifb { fill: var(--card); stroke: var(--sub); stroke-width: 1.2; }
  .rt-ifb.on { fill: var(--ink); stroke: var(--ink); }
  .rt-ift { font: 700 10.5px var(--mono); fill: var(--sub); }
  .rt-ift.on { fill: var(--card); }
  .rt-cchip { fill: var(--bad-bg); stroke: var(--bad-band); }
  .rt-cnum { font: 700 11px var(--sans); fill: var(--bad-tag); }
  .rt-lp { font: 700 10.5px var(--sans); fill: var(--bad-tag); }
  .rt-rt { fill: var(--card); stroke: var(--ink); stroke-width: 1.6; }
  .rt-rt.me { fill: var(--band); }
  .rt-rt.on { stroke: var(--ok); stroke-width: 3.5; }
  .rt-rt.done { fill: var(--hl); }
  .rt-rt.me.done { fill: var(--band); }
  .rt-rt.cur { stroke: var(--bad); stroke-width: 4; }
  .rt-rn { font: 800 11.5px var(--sans); fill: var(--ink); }
  .rt-rn.me { fill: var(--band-ink); stroke: none; }
  .rt-pc rect { fill: var(--card); stroke: var(--sub); stroke-width: 1.3; } .rt-pc line { stroke: var(--sub); stroke-width: 1.3; }
  .rt-pc.on rect { stroke: var(--ok); stroke-width: 2.5; }
  .rt-pcn { font: 500 10.5px var(--sans); fill: var(--sub); }
  .rt-dchip { fill: var(--bad-bg); stroke: var(--bad-band); } .rt-dchip.fix { fill: var(--hl); stroke: var(--ok); }
  .rt-dnum { font: 800 11px var(--sans); fill: var(--ink); }
  .rt-lan { fill: var(--sage-bg); stroke: var(--sage); } .rt-lan.known { fill: var(--hl); stroke: var(--ok); }

  /* 칸 설명 · 단계 풀이 */
  .rt-why { display: none; margin: 8px 0 0; padding: 9px 12px; border-radius: 12px; background: var(--bad-bg); font-size: 13px; line-height: 1.6; color: var(--ink); }
  .rt-why.on { display: block; }
  .rt-why b { font-family: var(--mono); }
  .rt-t td, .rt-t th { text-align: left; }
  .rt-t td.c { text-align: center; }
  .rt-t tr.opt td:first-child::after { content: ' 선택'; font: 600 10px var(--sans); color: var(--sub); }
  .rt-t td.why { font-size: 11.5px; line-height: 1.5; max-width: 260px; color: var(--sub); }
  .rt-chip { display: inline-block; font: 700 10.5px var(--sans); padding: 0 6px; border-radius: 999px; background: var(--wait-bg); color: var(--wait-ink); }
  .rt-note { font-size: 12.5px; color: var(--sub); line-height: 1.6; margin: 5px 0; }
  .rt-warn { font-size: 12.5px; line-height: 1.6; margin: 5px 0; padding: 6px 10px; border-radius: 10px; background: var(--bad-bg); color: var(--bad-tag); }
  .rt-cl { font-size: 12.5px; line-height: 1.6; }
  .rt-steps { margin-top: 8px; border-top: 1px solid var(--line); padding-top: 8px; }
  .rt-steps:empty { display: none; margin: 0; border: 0; padding: 0; }
  .rt-stepbar { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin-bottom: 5px; }
  .rt-stepbar .t { font-weight: 800; font-size: 13px; margin-right: 4px; }
  .rt-stepbar .sp { flex: 1; }
  .rt-dots { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 4px; }
  .rt-dots button { width: 10px; height: 10px; border-radius: 50%; border: 0; background: var(--off-line); padding: 0; cursor: pointer; }
  .rt-dots button.on { background: var(--ink); }
  .rt-stepbody { min-height: 40px; }
  .rt-step td.sel { background: var(--bad-bg); font-weight: 800; } .rt-step td.dn { background: var(--hl); } .rt-step td.up { color: var(--ok); font-weight: 800; }
  .rt-sbar { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 3px; margin: 5px 0; }
  .rt-sbk { border: 1px solid var(--off-line); border-radius: 7px; padding: 3px 2px; text-align: center; background: var(--card); font-family: var(--mono); font-size: 11.5px; line-height: 1.3; }
  .rt-sbk small { display: block; font-size: 9.5px; color: var(--sub); font-family: var(--sans); }
  .rt-sbk.used { background: var(--sage-bg); border-color: var(--sage); }
  .rt-subh { font-size: 12.5px; font-weight: 700; }
  .rt-flow { display: flex; align-items: stretch; gap: 4px; flex-wrap: wrap; margin: 5px 0; }
  .rt-fl { border: 1.5px solid var(--off-line); border-radius: 9px; padding: 4px 8px; font-size: 12px; background: var(--card); color: var(--sub); }
  .rt-fl b { display: inline-block; width: 16px; height: 16px; line-height: 16px; text-align: center; border-radius: 50%; background: var(--wait-bg); font-size: 10.5px; margin-right: 2px; }
  .rt-fl small { display: block; font-size: 10.5px; }
  .rt-fl.pass { color: var(--ink); }
  .rt-fl.on { border-color: var(--bad-tag); background: var(--bad-bg); color: var(--ink); font-weight: 700; }
  .rt-fl.on b { background: var(--bad-tag); color: var(--card); }
  .rt-arr { align-self: center; color: var(--sub); }
  .rt-bgp { margin: 6px 0 10px; } .rt-bgph { font-size: 13px; }
  .rt-bt tr.win td { background: var(--bad-bg); font-weight: 700; } .rt-bt td.k { outline: 2px solid var(--bad); outline-offset: -2px; }

  /* RIP · OSPF 그림/표 */
  .rt-clock { fill: none; stroke: var(--bad-tag); stroke-width: 2; }
  .rt-ahp { fill: var(--sub); }
  .rt-lh { font: 700 12px var(--sans); fill: var(--sub); }
  .rt-lc { fill: var(--card); stroke: var(--off-line); } .rt-lc.msg { fill: var(--wait-bg); }
  .rt-lc.ad { fill: var(--sage-bg); stroke: var(--ok); } .rt-lc.rp { fill: var(--bad-bg); stroke: var(--bad); } .rt-lc.ig, .rt-lc.kp { fill: var(--card); stroke: var(--off-line); }
  .rt-lt { font: 600 12px var(--mono); fill: var(--ink); } .rt-lt.none { fill: var(--faint); font-weight: 500; }
  .rt-plus { fill: var(--ok); font-weight: 800; }
  .rt-la { fill: none; stroke-width: 2.2; } .rt-la.ad { stroke: var(--ok); } .rt-la.rp { stroke: var(--bad); } .rt-la.ig { stroke: var(--faint); stroke-dasharray: 4 3; } .rt-la.kp { stroke: var(--off-line); stroke-dasharray: 3 3; }
  .rt-lw { font: 700 11px var(--sans); } .rt-lw.ad { fill: var(--ok); } .rt-lw.rp { fill: var(--bad-tag); } .rt-lw.ig { fill: var(--sub); }
  .rt-dim { opacity: .3; } .rt-on .rt-lc { stroke-width: 2.4; }
  .rt-fb { fill: var(--card); stroke: var(--off-line); stroke-width: 1.3; } .rt-fb.q { fill: var(--wait-bg); } .rt-fb.on { stroke: var(--bad-tag); stroke-width: 2.6; fill: var(--bad-bg); }
  .rt-ft { font: 600 12px var(--sans); fill: var(--ink); }
  .rt-fa { stroke: var(--off-line); stroke-width: 1.6; } .rt-fa.on { stroke: var(--bad-tag); stroke-width: 2.6; }
  .rt-fat { font: 600 10.5px var(--sans); fill: var(--sub); }
  .rt-lane { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .rt-lane .rt-lanesvg:not(.v1) { width: 100%; max-width: 508px; height: auto; }
  .rt-lane .rt-lanesvg.v1 { width: 100%; min-width: 520px; max-width: 752px; height: auto; }
  .rt-rip-src { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.85fr); gap: 8px; margin-bottom: 8px; }
  .rt-rip-src table { font-size: 12px; }
  .rt-rip-src th, .rt-rip-src td { padding: 4px 6px; }
  .rt-two { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-start; }
  .rt-path { line-height: 1.9; font-size: 13px; }
  .rt-dot { color: var(--sub); }
  .rt-bars { margin: 5px 0; }
  .rt-bar { display: flex; align-items: center; gap: 6px; margin: 4px 0; font-size: 12px; }
  .rt-bar .seg { height: 18px; border-radius: 4px; background: var(--bad-bg); border: 1px solid var(--card); display: flex; align-items: center; justify-content: center; font: 700 10.5px var(--sans); color: var(--bad-tag); min-width: 18px; }
  .rt-bar.best .seg { background: var(--hl); color: var(--ok-ink); }
  .rt-q { border-top: 1px solid var(--line); padding: 10px 0 6px; font-size: 13.5px; line-height: 1.65; }
  .rt-q:first-of-type { border-top: none; padding-top: 0; }
  .rt-qn { font-weight: 800; margin-right: 6px; }
  .rt-mark { font-weight: 800; margin-left: 6px; }
  .rt-exp { background: var(--bg); border-radius: 10px; padding: 7px 10px; margin-top: 6px; font-size: 12.5px; line-height: 1.6; }

  /* ── 떠 있는 개념 한 장 창 (.cnt-win 통일 규격) ── */
  .rt-cback[hidden], .rt-cwin[hidden] { display: none; }
  .rt-cback { display: none; }
  .rt-cwin { position: fixed; z-index: 68; width: 440px; height: 500px; min-width: 300px; min-height: 260px; max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); display: flex; flex-direction: column; background: var(--card); color: var(--ink); border-radius: 18px; box-shadow: 0 12px 40px rgba(0,0,0,.25); padding: 10px 14px 14px; }
  .rt-cgrab { display: none; }
  .rt-chd { flex: none; display: flex; align-items: center; gap: 6px; min-height: 34px; cursor: grab; touch-action: none; user-select: none; }
  .rt-cwin.dragging .rt-chd { cursor: grabbing; }
  .rt-chd b { font-size: 15px; }
  .rt-chd .m { font-size: 12px; color: var(--sub); font-family: var(--sans); }
  .rt-chd .rt-cx { margin-left: auto; }
  .rt-cico { display: inline-flex; font-size: 15px; }
  .rt-cchips { flex: none; display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 0 8px; border-bottom: 1px solid var(--line); }
  .rt-cchips button { border: 1px solid var(--off-line); background: var(--card); color: var(--sub); border-radius: 999px; padding: 3px 9px; font: 700 11.5px var(--sans); cursor: pointer; min-height: 26px; }
  .rt-cchips button:hover { color: var(--ink); }
  .rt-cchips button.on { background: var(--hl); border-color: var(--ok); color: var(--ink); }
  .rt-cbody { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 8px 2px 4px 0; display: flex; flex-direction: column; gap: 8px; }
  .rt-card { border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; background: var(--card); overflow-x: auto; flex: none; }
  .rt-card.now { border-color: var(--sage); }
  .rt-card h5 { margin: 0 0 6px; font-size: 13.5px; color: var(--ink); }
  .rt-card .rt-svg { max-width: 100%; height: auto; }
  .rt-sbar.mini .rt-sbk { font-size: 10px; padding: 2px 1px; }
  .rt-src { font-size: 11px; color: var(--faint); margin-top: 4px; }
  .rt-cdiv { font-size: 11px; font-weight: 700; color: var(--faint); padding: 4px 2px 0; border-top: 1px dashed var(--line); }
  .rt-cresize { position: absolute; right: 4px; bottom: 4px; width: 18px; height: 18px; cursor: nwse-resize; touch-action: none; border-radius: 0 0 12px 0;
    background: linear-gradient(135deg, transparent 48%, var(--off-line) 48%, var(--off-line) 58%, transparent 58%, transparent 72%, var(--off-line) 72%, var(--off-line) 82%, transparent 82%); }

  /* ── 그림 크게 보기 모달 ── */
  .rt-fback[hidden], .rt-fmod[hidden] { display: none; }
  .rt-fback { position: fixed; inset: 0; z-index: 71; background: rgba(0,0,0,.44); }
  .rt-fmod { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 72; width: min(95vw, 1520px); max-height: 92vh; display: flex; flex-direction: column; gap: 8px; background: var(--card); color: var(--ink); border-radius: 18px; box-shadow: 0 18px 50px rgba(0,0,0,.32); padding: 12px 16px 14px; }
  .rt-fmod-hd { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .rt-fmod-hd b { font-size: 15px; }
  .rt-fmod-hd .sp { flex: 1; }
  .rt-fmod-body { flex: 1 1 auto; min-height: 0; overflow: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); padding: 10px; display: flex; align-items: center; justify-content: center; }
  .rt-fmod-body .rt-svg { display: block; margin: 0 auto; max-width: none; }
  .rt-fmod-body .rt-svg.rt-svg-fit { width: 100%; height: 74vh; max-width: 100%; max-height: 74vh; }

  /* ── 휴대폰 · 좁은 화면 (<= 960.98px) ── */
  @media (max-width: 960.98px) {
    .rt-top { padding: 8px 10px; }
    .rt-bar1 { flex-wrap: wrap; gap: 4px 8px; }
    .rt-bar1 .pr-seg { gap: 0 12px; }
    .rt-bar1 .pr-seg button { min-height: 36px; font-size: 13px; }
    .rt-sel { max-width: 100%; }
    .rt-cfgbox { position: static; margin-top: 8px; box-shadow: none; }
    .rt-split { display: flex; flex-direction: column; height: auto; gap: 10px; }
    .rt-single, .rt-single.rt-exam { height: auto; max-height: none; }
    .rt-pane { height: auto; max-height: none; overflow: visible; padding: 11px 12px; }
    .rt-right { order: -1; }
    .rt-left-body { overflow: visible; padding-right: 0; }
    .rt-figfold { display: flex; align-items: center; justify-content: space-between; width: 100%; border: 1px solid var(--off-line); background: var(--bg); color: var(--ink); border-radius: 10px; padding: 6px 10px; font: 700 12.5px var(--sans); cursor: pointer; margin-bottom: 6px; min-height: 34px; }
    .rt-figwrap.folded { display: none; }
    .rt-rip-src { grid-template-columns: 1fr; }
    .pr-tablewrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .pr-body .rt-at th, .pr-body .rt-at td { padding: 4px 3px; font-size: 11px; }
    .pr-body .rt-at input.pr-num.rt-in { width: 106px; font-size: 13px; }
    .pr-body .rt-at input.pr-num.rt-in.md { width: 76px; }
    .pr-body .rt-at input.pr-num.rt-in.sm { width: 40px; }
    .rt-at td.netg { font-size: 11px; white-space: nowrap; }
    .rt-fig { max-height: 55vh; }
    /* 떠 있는 창 → 아래 시트 */
    .rt-cback { display: block; position: fixed; inset: 0; z-index: 67; background: rgba(0,0,0,.38); }
    .rt-cwin { left: 0 !important; right: 0 !important; top: auto !important; bottom: 0 !important; width: 100% !important; height: auto !important; min-width: 0; min-height: 0; max-width: 100vw !important; max-height: 82vh; max-height: 82dvh; border-radius: 22px 22px 0 0; padding: 8px 16px calc(16px + env(safe-area-inset-bottom)); z-index: 68 !important; }
    .rt-cgrab { display: block; flex: none; width: 40px; height: 4px; border-radius: 2px; background: var(--line); margin: 2px auto 6px; }
    .rt-chd { cursor: default; }
    .rt-chd .m, .rt-cresize { display: none; }
  }
`;

function rtDefOpt() {
  return {
    src: 'gen', preset: 'free', g: rtGDef(), lv: 'easy',
    stage: 's3', year: 'y2025', s2t: 'R7',
    net: 'type', ext: 'skip', ripSrc: 'gen', lpm: false,
    zoom: 'auto', aid: { addr: 1, ifc: 0, cost: 0 }, cwin: null,
  };
}
function rtLoadOpt() {
  const def = rtDefOpt();
  let opt = def;
  try {
    const o = JSON.parse(localStorage.getItem('rtOpt') || 'null');
    if (o && typeof o === 'object') opt = { ...def, ...o, g: { ...rtGDef(), ...(o.g || {}) }, aid: { ...def.aid, ...(o.aid || {}) } };
  } catch (e) { /* 저장소 없음 */ }
  if (opt.src !== 'gen' && opt.src !== 'orig') opt.src = 'gen';
  if (!RT_PRESETS.some(p => p[0] === opt.preset)) opt.preset = 'free';
  if (!RT_LV_NAME[opt.lv]) opt.lv = 'easy';
  if (opt.ripSrc !== 'gen' && opt.ripSrc !== 'orig') opt.ripSrc = 'gen';
  return opt;
}
function rtMount(root) {
  const opt = rtLoadOpt();
  RT = { view: 'as', sub: { rip: 'net', ospf: 'cost' }, opt, st: null, cfgOpen: false, figFold: false, cOpen: false, cFilter: 'now', fOpen: false };
  root.innerHTML = `<style>${RT_CSS}</style>
    <div id="rt-shell">
      <div class="rt-top" id="rt-top">
        <div class="rt-bar1">
          <div class="pr-seg" id="rt-views"></div>
          <button type="button" class="rt-cbtn" id="rt-cbtn" aria-expanded="false" onclick="rtConceptToggle()">📘 개념 한 장</button>
        </div>
        <div class="rt-bar2" id="rt-opts"></div>
        <div class="rt-cfgbox" id="rt-cfgbox" hidden></div>
      </div>
      <div id="rt-main"></div>
      <div class="rt-cback" id="rt-cback" hidden onclick="rtConceptClose()"></div>
      <section class="rt-cwin" id="rt-cwin" role="dialog" aria-label="개념 한 장" hidden>
        <div class="rt-cgrab" aria-hidden="true"></div>
        <div class="rt-chd" id="rt-chd">
          <span class="rt-cico" aria-hidden="true">📘</span>
          <b>개념 한 장</b>
          <span class="m">끌어서 옮기기</span>
          <button type="button" class="linkbtn rt-cx" onclick="rtConceptClose()">닫기</button>
        </div>
        <div class="rt-cchips" id="rt-cchips" role="tablist" aria-label="개념 분류"></div>
        <div class="rt-cbody" id="rt-cbody"></div>
        <div class="rt-cresize" id="rt-cresize" title="크기 조절" aria-hidden="true"></div>
      </section>
      <div class="rt-fback" id="rt-fback" hidden onclick="rtFigModalClose()"></div>
      <section class="rt-fmod" id="rt-fmod" role="dialog" aria-label="그림 크게 보기" hidden>
        <div class="rt-fmod-hd">
          <b>🖼️ 그림 크게 보기</b>
          <div class="rt-figbar" id="rt-fmod-bar" style="margin:0;flex:1"></div>
          <button type="button" class="linkbtn" onclick="rtFigModalClose()">닫기</button>
        </div>
        <div class="rt-fmod-body" id="rt-fmod-body"></div>
      </section>
    </div>`;
  rtInitConceptWin();
  if (!window.__rtResizeBound) {
    window.__rtResizeBound = true;
    window.addEventListener('resize', () => { if (!RT) return; rtFitHeight(); if (RT.cOpen) rtConceptPlace(); });
    document.addEventListener('keydown', e => {
      if (!RT) return;
      if (e.key === 'Escape') {
        if (RT.fOpen) { e.preventDefault(); rtFigModalClose(); return; }
        if (RT.cfgOpen) { RT.cfgOpen = false; rtRenderCfg(); return; }
        if (RT.cOpen && !e.defaultPrevented && !(e.target && e.target.closest && e.target.closest('.cnt-win'))) { e.preventDefault(); rtConceptClose(); }
      }
    });
  }
  rtSetView('as');
}
function rtSave() { try { localStorage.setItem('rtOpt', JSON.stringify(RT.opt)); } catch (e) { /* 무시 */ } }
function rtSetOpt(k, v) { RT.opt[k] = v; rtSave(); rtRenderOpts(); rtRenderCfg(); rtNext(); }
function rtSetG(k, v) { RT.opt.g[k] = v; rtSave(); rtRenderOpts(); rtRenderCfg(); }
function rtResetG() { RT.opt.g = rtGDef(); RT.opt.ext = 'skip'; rtSave(); rtRenderOpts(); rtRenderCfg(); rtNext(); }
function rtToggleCfg() { RT.cfgOpen = !RT.cfgOpen; rtRenderOpts(); rtRenderCfg(); }
function rtPseg(pairs, cur, fnExpr) {
  return `<div class="rt-pseg">${pairs.map(([v, nm]) => `<button type="button" class="${cur === v ? 'on' : ''}" onclick="${fnExpr(v)}">${nm}</button>`).join('')}</div>`;
}
function rtCustomCount() {
  const o = RT.opt, F = RT_PRESET_FIX[o.preset] || {}, def = rtGDef();
  let n = 0;
  RT_G_KEYS.forEach(([k]) => { if (F[RT_G_FIXKEY[k]] == null && o.g[k] !== def[k]) n++; });
  if (o.ext !== 'skip') n++;
  return n;
}
function rtRenderOpts() {
  const v = RT.view, o = RT.opt;
  let h = '';
  if (v === 'as') {
    h += `<div class="rt-grp">${rtPseg([['gen', '무작위 연습'], ['orig', '기출·예제 그대로']], o.src, x => `rtSetOpt('src','${x}')`)}</div>`;
    if (o.src === 'gen') {
      h += `<div class="rt-grp"><span class="rt-k">꼴</span><select class="rt-sel" aria-label="문제 꼴" onchange="rtSetOpt('preset', this.value)">${RT_PRESETS.map(([id, nm]) => `<option value="${id}"${o.preset === id ? ' selected' : ''}>${escHtml(nm)}</option>`).join('')}</select></div>`;
      h += `<div class="rt-grp">${rtPseg(Object.entries(RT_LV_NAME), o.lv, x => `rtSetOpt('lv','${x}')`)}</div>`;
      h += `<div class="rt-grp"><span class="rt-k">Network</span>${rtPseg([['type', '직접 쓰기'], ['given', '미리 채움']], o.net, x => `rtSetOpt('net','${x}')`)}</div>`;
      const cnt = rtCustomCount();
      h += `<button type="button" class="rt-tg${RT.cfgOpen ? ' on' : ''}" aria-expanded="${RT.cfgOpen}" onclick="rtToggleCfg()">⚙ 세부 조건${cnt ? `<span class="rt-badge">${cnt}</span>` : ''}</button>`;
    } else {
      h += `<div class="rt-grp">${rtPseg(RT_STAGES, o.stage, x => `rtSetOpt('stage','${x}')`)}</div>`;
      if (o.stage === 's3') h += `<div class="rt-grp">${rtPseg(RT_YEARS.map(y => [y, y.slice(1)]), o.year, x => `rtSetOpt('year','${x}')`)}</div>`;
      if (o.stage === 's2') h += `<div class="rt-grp"><span class="rt-k">라우터</span><select class="rt-sel" aria-label="묻는 라우터" onchange="rtSetOpt('s2t', this.value)">${RT_AS_TPL.p95.targets.map(t => `<option value="${t}"${o.s2t === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
      h += `<div class="rt-grp"><span class="rt-k">Network</span>${rtPseg([['type', '직접 쓰기'], ['given', '미리 채움']], o.net, x => `rtSetOpt('net','${x}')`)}</div>`;
      h += `<button type="button" class="rt-tg${RT.cfgOpen ? ' on' : ''}" aria-expanded="${RT.cfgOpen}" onclick="rtToggleCfg()">⚙ 채점 설정${o.ext !== 'skip' ? '<span class="rt-badge">1</span>' : ''}</button>`;
    }
  } else if (v === 'rip') {
    h += `<div class="rt-grp">${rtPseg(RT_SUBS.rip, RT.sub.rip, x => `rtSetSub('${x}')`)}</div>`;
    if (RT.sub.rip !== 'ex') {
      const origLbl = RT.sub.rip === 'v1' ? '2019-3 그대로' : 'p.16(2024-3) 그대로';
      h += `<div class="rt-grp">${rtPseg([['gen', '무작위 연습'], ['orig', origLbl]], o.ripSrc, x => `rtSetOpt('ripSrc','${x}')`)}</div>`;
    }
    if (RT.sub.rip === 'ex' || (RT.sub.rip === 'net' && o.ripSrc === 'gen')) {
      h += `<div class="rt-grp"><span class="rt-k">난이도</span>${rtPseg(Object.entries(RT_LV_NAME), o.lv, x => `rtSetOpt('lv','${x}')`)}</div>`;
    }
  } else if (v === 'ospf') {
    h += `<div class="rt-grp">${rtPseg(RT_SUBS.ospf, RT.sub.ospf, x => `rtSetSub('${x}')`)}</div>`;
    h += `<div class="rt-grp"><span class="rt-k">난이도</span>${rtPseg(Object.entries(RT_LV_NAME), o.lv, x => `rtSetOpt('lv','${x}')`)}</div>`;
  } else if (v === 'fwd') {
    h += `<div class="rt-grp"><span class="rt-k">난이도</span>${rtPseg(Object.entries(RT_LV_NAME), o.lv, x => `rtSetOpt('lv','${x}')`)}</div>`;
    h += `<div class="rt-grp"><span class="rt-k">겹치는 줄</span>${rtPseg([[false, '없음 (슬라이드 범위)'], [true, '최장 일치 포함 (보충)']], o.lpm, x => `rtSetOpt('lpm',${x})`)}</div>`;
  } else if (v === 'exam') {
    h += `<div class="rt-grp"><span class="rt-k">난이도</span>${rtPseg(Object.entries(RT_LV_NAME), o.lv, x => `rtSetOpt('lv','${x}')`)}</div>`;
    const cnt = (RT.st && RT.st.cnt) || 10;
    h += `<div class="rt-grp"><span class="rt-k">문제 수</span>${rtPseg([[10, '10문제'], [15, '15문제'], [20, '20문제']], cnt, x => `rtNewExam(${x}); rtRenderOpts(); rtRender()`)}</div>`;
  }
  document.getElementById('rt-opts').innerHTML = h;
}
function rtRenderCfg() {
  const el = document.getElementById('rt-cfgbox');
  if (!el) return;
  if (!RT.cfgOpen || RT.view !== 'as') { el.hidden = true; el.innerHTML = ''; return; }
  const o = RT.opt, F = RT_PRESET_FIX[o.preset] || {}, p83 = o.src === 'gen' && o.preset === 'p83';
  let rows = '';
  if (o.src === 'gen' && !p83) {
    rows += RT_G_KEYS.map(([k, lbl, vals]) => {
      const fk = RT_G_FIXKEY[k], locked = fk && F[fk] != null;
      const cur = locked ? F[fk] : o.g[k];
      return `<div class="rt-cfgrow"><span class="k">${lbl}${locked ? ' <span class="fix">꼴 고정</span>' : ''}</span>
        <div class="rt-pseg">${vals.map(([v, nm]) => `<button type="button" class="${cur === v ? 'on' : ''}" ${locked ? 'disabled' : ''} onclick="rtSetG('${k}', ${typeof v === 'string' ? `'${v}'` : v})">${nm}</button>`).join('')}</div></div>`;
    }).join('');
  }
  rows += `<div class="rt-cfgrow"><span class="k">AS 밖 Cost</span>
    <div class="rt-pseg">${[['skip', '채점 안 함 (강의 근거 없음)'], ['cand', '후보식으로 채점']].map(([v, nm]) => `<button type="button" class="${o.ext === v ? 'on' : ''}" onclick="RT.opt.ext='${v}'; rtSave(); rtRenderCfg(); rtRender()">${nm}</button>`).join('')}</div></div>`;
  el.hidden = false;
  el.innerHTML = `<div class="rt-cfggrid">${rows}</div>
    <div class="rt-cfgfoot">
      <span class="rt-note" style="margin:0">마스크는 255.255.255.0 · /24 · 24 모두 인정, 직결 Next Hop = <b>C</b></span>
      <span class="sp"></span>
      ${o.src === 'gen' ? '<button type="button" class="rt-tg" onclick="rtResetG()">초기화</button><button type="button" class="pr-btn indigo" style="min-height:32px;padding:0 12px;font-size:12.5px;border-radius:10px" onclick="RT.cfgOpen=false; rtRenderOpts(); rtRenderCfg(); rtNext()">적용 · 새 문제</button>' : ''}
      <button type="button" class="rt-tg" onclick="RT.cfgOpen=false; rtRenderOpts(); rtRenderCfg()">닫기</button>
    </div>`;
}

function rtSetSub(v) { RT.sub[RT.view] = v; RT.cfgOpen = false; rtRenderOpts(); rtRenderCfg(); rtConceptRender(); RT.st = null; rtNext(); }
function rtSetView(v) {
  RT.view = v; RT.cfgOpen = false;
  document.getElementById('rt-views').innerHTML = RT_VIEWS.map(([id, nm]) => `<button type="button" class="${v === id ? 'active' : ''}" onclick="rtSetView('${id}')">${nm}</button>`).join('');
  rtRenderOpts(); rtRenderCfg(); rtConceptRender();
  RT.st = null;
  rtNext();
}
function rtMain() { return document.getElementById('rt-main'); }
function rtModeKey() { return RT_SUBS[RT.view] ? RT.view + ':' + RT.sub[RT.view] : RT.view; }
function rtMode() { return RT_MODES[rtModeKey()]; }
function rtNext() {
  if (RT.timer) { clearInterval(RT.timer); RT.timer = null; }
  rtMode().make(); rtRender();
}
// Enter 로 넘어갈 때도 단추와 같은 동작 (기출·예제 모드 유지)
function rtGoNext() {
  if (RT.view === 'as' && RT.opt.src === 'orig') rtAsNextOrig();
  else if (RT.view === 'rip') rtRipNext();
  else rtNext();
}
function rtRender() { rtMode().render(); rtFitHeight(); }
function rtFitHeight() {
  const el = rtMain() && (rtMain().querySelector('.rt-split') || rtMain().querySelector('.rt-single'));
  if (!el) return;
  if (typeof window === 'undefined' || window.innerWidth <= 960.98) { el.style.removeProperty('--rt-h'); return; }
  const top = el.getBoundingClientRect().top;
  const h = Math.max(360, Math.floor(window.innerHeight - top - 14));
  el.style.setProperty('--rt-h', h + 'px');
}
function rtToggleFigFold() {
  RT.figFold = !RT.figFold;
  const w = rtMain().querySelector('.rt-figwrap'), b = rtMain().querySelector('.rt-figfold');
  if (w) w.classList.toggle('folded', RT.figFold);
  if (b) { b.setAttribute('aria-expanded', String(!RT.figFold)); b.innerHTML = RT.figFold ? '<span>🖼️ 그림 보기</span><span>▼</span>' : '<span>🖼️ 그림 접기</span><span>▲</span>'; }
}
function rtCheck() {
  rtMode().check(); rtRender();
  const bad = rtMain().querySelector('input.rt-in.ng'), res = rtMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function rtReveal() { rtMode().reveal(); rtRender(); }
function rtKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  if (RT.view === 'exam' && !e.ctrlKey) { const ins = [...rtMain().querySelectorAll('input.rt-in')], k = ins.indexOf(e.target); if (k >= 0 && k + 1 < ins.length) ins[k + 1].focus(); return; }
  if (RT.st && RT.st.stream) { rtStreamCheck(); rtRender(); return; }
  const ins = [...rtMain().querySelectorAll('input.rt-in:not([readonly])')], k = ins.indexOf(e.target);
  if (e.ctrlKey || k < 0 || k + 1 >= ins.length) { rtCheck(); return; }
  ins[k + 1].focus();
}
function rtInput(key, cls, ph, extra) {
  const S = RT.st, m = S.marks && key in S.marks ? S.marks[key] : undefined;
  const mk = m === true ? ' ok' : m === false ? ' ng' : m === 'open' ? ' open' : '';
  return `<input class="pr-num rt-in${cls ? ' ' + cls : ''}${mk}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" autocapitalize="off"
    oninput="RT.st.vals['${key}'] = this.value" onkeydown="rtKey(event)"${extra || ''}${m === 'open' ? ' title="채점 안 함 — 강의 근거 미확정"' : ''}>`;
}
function rtActions(nextLabel, more, nextFn) {
  return `<div class="pr-actions">
    <button type="button" class="pr-btn indigo" onclick="rtCheck()">✅ 채점</button>
    <button type="button" class="pr-btn ghost" onclick="rtReveal()">👀 정답 보기</button>${more || ''}
    <button type="button" class="pr-btn rt-nextbtn" onclick="${nextFn || 'rtNext()'}">${nextLabel || '다음 문제'} →</button></div>`;
}
function rtSummary(ok, all, extra) {
  return `<div class="pr-result ${ok === all ? 'good' : 'bad'}"><b>${ok === all ? '🎉 모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${all} 정답${ok === all ? '' : ' · 빨간 칸을 누르면 오른쪽 그림에서 짚어 줍니다.'}${extra || ''}</div>`;
}
function rtFormCheck(F) { const S = RT.st; S.marks = {}; F.forEach(([k, , c]) => { S.marks[k] = c ? !!c(S.vals[k]) : 'open'; }); }
function rtFormReveal(F) { const S = RT.st; S.revealed = true; S.marks = null; F.forEach(([k, a]) => { S.vals[k] = a; }); }
function rtFormSummary(F) { const S = RT.st; if (!S.marks) return ''; const G = F.filter(f => f[2]); return rtSummary(G.filter(f => S.marks[f[0]] === true).length, G.length); }
function rtShown() { return !!(RT.st && (RT.st.marks || RT.st.revealed)); }
function rtAllOk() { const S = RT.st; if (!S || !S.marks) return false; const v = Object.values(S.marks); return v.length > 0 && !v.includes(false) && (S.missing == null || S.missing.length === 0); }
function rtFigFoldBtn() {
  return `<button type="button" class="rt-figfold" aria-expanded="${!RT.figFold}" onclick="rtToggleFigFold()">${RT.figFold ? '<span>🖼️ 그림 보기</span><span>▼</span>' : '<span>🖼️ 그림 접기</span><span>▲</span>'}</button>`;
}

// ════════════════════════════════════════════════════════
//  떠 있는 "개념 한 장" 창 (.cnt-win 규격)
// ════════════════════════════════════════════════════════
function rtInitConceptWin() {
  const win = document.getElementById('rt-cwin'), hd = document.getElementById('rt-chd'), rz = document.getElementById('rt-cresize');
  if (!win || !hd || !rz) return;
  // 키 격리: 도구 상자 단축키(` · Alt+1~6)는 통과, Esc 는 닫기, 나머지는 문제 화면으로 새지 않게
  ['keydown', 'keyup', 'keypress'].forEach(ev => {
    win.addEventListener(ev, e => {
      if (e.code === 'Backquote' || (e.altKey && /^Digit[1-6]$/.test(e.code))) return;
      if (ev === 'keydown' && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); rtConceptClose(); return; }
      e.stopPropagation();
    });
  });
  // 헤더 끌기 (데스크탑)
  let drag = null;
  hd.addEventListener('pointerdown', e => {
    if (window.innerWidth <= 960.98 || e.button !== 0 || e.target.closest('button')) return;
    const r = win.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bx: r.left, by: r.top, w: r.width, h: r.height };
    hd.setPointerCapture(e.pointerId);
    win.classList.add('dragging');
  });
  hd.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const nx = Math.max(8, Math.min(window.innerWidth - drag.w - 8, drag.bx + e.clientX - drag.sx));
    const ny = Math.max(8, Math.min(window.innerHeight - drag.h - 8, drag.by + e.clientY - drag.sy));
    win.style.left = Math.round(nx) + 'px'; win.style.top = Math.round(ny) + 'px';
    win.style.right = 'auto'; win.style.bottom = 'auto';
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null; win.classList.remove('dragging');
    rtConceptSaveBox();
  };
  hd.addEventListener('pointerup', endDrag); hd.addEventListener('pointercancel', endDrag);
  // 우측 하단 크기 조절 (데스크탑)
  let resz = null;
  rz.addEventListener('pointerdown', e => {
    if (window.innerWidth <= 960.98 || e.button !== 0) return;
    e.stopPropagation();
    const r = win.getBoundingClientRect();
    resz = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bw: r.width, bh: r.height, left: r.left, top: r.top };
    rz.setPointerCapture(e.pointerId);
  });
  rz.addEventListener('pointermove', e => {
    if (!resz || e.pointerId !== resz.id) return;
    const nw = Math.max(300, Math.min(window.innerWidth - resz.left - 12, resz.bw + e.clientX - resz.sx));
    const nh = Math.max(260, Math.min(window.innerHeight - resz.top - 12, resz.bh + e.clientY - resz.sy));
    win.style.width = Math.round(nw) + 'px'; win.style.height = Math.round(nh) + 'px';
  });
  const endResz = e => {
    if (!resz || e.pointerId !== resz.id) return;
    resz = null;
    rtConceptSaveBox();
  };
  rz.addEventListener('pointerup', endResz); rz.addEventListener('pointercancel', endResz);
}
function rtConceptSaveBox() {
  const win = document.getElementById('rt-cwin');
  if (!win || window.innerWidth <= 960.98) return;
  const r = win.getBoundingClientRect();
  RT.opt.cwin = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  rtSave();
}
function rtConceptPlace() {
  const win = document.getElementById('rt-cwin');
  if (!win) return;
  if (window.innerWidth <= 960.98) {
    win.style.left = ''; win.style.top = ''; win.style.width = ''; win.style.height = '';
    return;
  }
  const s = RT.opt.cwin || {};
  const maxW = Math.max(300, window.innerWidth - 24), maxH = Math.max(260, window.innerHeight - 24);
  const w = Math.max(300, Math.min(maxW, s.w || 440));
  const h = Math.max(260, Math.min(maxH, s.h || 500));
  const x = Math.max(12, Math.min(window.innerWidth - w - 12, s.x != null ? s.x : window.innerWidth - w - 24));
  const y = Math.max(12, Math.min(window.innerHeight - h - 12, s.y != null ? s.y : Math.min(88, window.innerHeight - h - 24)));
  win.style.width = Math.round(w) + 'px'; win.style.height = Math.round(h) + 'px';
  win.style.left = Math.round(x) + 'px'; win.style.top = Math.round(y) + 'px';
  win.style.right = 'auto'; win.style.bottom = 'auto';
}
function rtConceptSetFilter(f) { RT.cFilter = f; rtConceptRender(); }
function rtConceptRender() {
  const chips = document.getElementById('rt-cchips'), body = document.getElementById('rt-cbody');
  if (!chips || !body) return;
  const curIds = rtConceptNow(), all = rtConceptList(), byId = Object.fromEntries(all.map(c => [c.id, c]));
  chips.innerHTML = RT_CONCEPT_TABS.map(([id, nm]) => `<button type="button" role="tab" aria-selected="${RT.cFilter === id}" class="${RT.cFilter === id ? 'on' : ''}" onclick="rtConceptSetFilter('${id}')">${nm}</button>`).join('');
  let html = '';
  const renderOne = (id, now) => { const c = byId[id]; return c ? (now ? c.html.replace('class="rt-card"', 'class="rt-card now"') : c.html) : ''; };
  if (RT.cFilter === 'now') {
    html = curIds.map(id => renderOne(id, true)).join('');
  } else if (RT.cFilter === 'all') {
    const rest = all.map(c => c.id).filter(id => !curIds.includes(id));
    html = curIds.map(id => renderOne(id, true)).join('') + (rest.length ? `<div class="rt-cdiv">다른 탭 개념</div>` + rest.map(id => renderOne(id, false)).join('') : '');
  } else {
    html = (RT_CONCEPT_BY_TAB[RT.cFilter] || curIds).map(id => renderOne(id, curIds.includes(id))).join('');
  }
  body.innerHTML = html;
}
function rtConceptOpen() {
  RT.cOpen = true;
  const win = document.getElementById('rt-cwin'), back = document.getElementById('rt-cback'), btn = document.getElementById('rt-cbtn');
  if (!win) return;
  rtConceptRender();
  win.hidden = false;
  if (back) back.hidden = false;
  if (btn) { btn.classList.add('on'); btn.setAttribute('aria-expanded', 'true'); }
  rtConceptPlace();
}
function rtConceptClose() {
  RT.cOpen = false;
  const win = document.getElementById('rt-cwin'), back = document.getElementById('rt-cback'), btn = document.getElementById('rt-cbtn');
  if (win) win.hidden = true;
  if (back) back.hidden = true;
  if (btn) { btn.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); }
}
function rtConceptToggle() { if (RT.cOpen) rtConceptClose(); else rtConceptOpen(); }

// ── 그림 도구 (주소 · 인터페이스 · 비용 표시, 확대) ──
function rtZoom() { const z = RT.opt.zoom; return z === 'auto' ? (typeof innerWidth !== 'undefined' && innerWidth < 700 ? 0.8 : 'fit') : z; }
function rtSetZoom(d) {
  const L = ['fit', 0.6, 0.8, 1, 1.3, 1.7], z = rtZoom(), i = L.indexOf(z);
  RT.opt.zoom = d === 0 ? 'fit' : L[Math.max(1, Math.min(L.length - 1, (i < 0 ? 2 : i === 0 ? 3 : i) + d))];
  rtSave(); rtDrawFig(); rtFigBar();
}
function rtToggleAid(k) { RT.opt.aid[k] = RT.opt.aid[k] ? 0 : 1; rtSave(); rtDrawFig(); rtFigBar(); }
function rtFigBarHtml() {
  const a = RT.opt.aid, z = rtZoom();
  return `<span>보조</span>${[['addr', '주소 끝'], ['ifc', '인터페이스'], ['cost', '비용·LP']].map(([k, nm]) => `<button type="button" class="rt-tg${a[k] ? ' on' : ''}" onclick="rtToggleAid('${k}')">${nm}</button>`).join('')}
    <span class="sp"></span><button type="button" class="rt-tg" onclick="rtSetZoom(-1)" aria-label="작게">－</button><button type="button" class="rt-tg${z === 'fit' ? ' on' : ''}" onclick="rtSetZoom(0)">맞춤</button><button type="button" class="rt-tg" onclick="rtSetZoom(1)" aria-label="크게">＋</button>${RT.fOpen ? '' : '<button type="button" class="rt-tg" onclick="rtFigModalOpen()" title="그림을 화면 가득 크게 보기">⛶ 크게</button>'}`;
}
function rtFigBar() {
  const el = document.getElementById('rt-figbar');
  if (el) el.innerHTML = rtFigBarHtml();
  if (RT && RT.fOpen) { const mb = document.getElementById('rt-fmod-bar'); if (mb) mb.innerHTML = rtFigBarHtml(); }
}
function rtDrawFig() {
  const S = RT.st, el = document.getElementById('rt-fig');
  if (!el || !S || !S.sc) return;
  const aid = { ...RT.opt.aid, ...(S.figAid || {}) };
  el.innerHTML = rtAsSvg(S.sc, S.figHl || null, aid, rtZoom());
  if (RT.fOpen) {
    const mb = document.getElementById('rt-fmod-body');
    if (mb) mb.innerHTML = rtAsSvg(S.sc, S.figHl || null, aid, rtZoom());
  }
}
function rtFigModalOpen() {
  if (!RT || !RT.st || !RT.st.sc) return;
  RT.fOpen = true;
  const back = document.getElementById('rt-fback'), mod = document.getElementById('rt-fmod');
  if (back) back.hidden = false;
  if (mod) mod.hidden = false;
  rtFigBar(); rtDrawFig();
}
function rtFigModalClose() {
  if (!RT) return;
  RT.fOpen = false;
  const back = document.getElementById('rt-fback'), mod = document.getElementById('rt-fmod');
  if (back) back.hidden = true;
  if (mod) mod.hidden = true;
  rtFigBar();
}

// ── 1. 다른 AS 포함 라우팅 표 ──
function rtNewAs() {
  const o = RT.opt;
  let sc;
  if (o.src === 'gen') sc = rtAsGen(o.preset, o.lv, o.g);
  else {
    const key = o.stage === 's1' ? 'p83' : o.stage === 's2' ? 'p95' : o.year;
    sc = rtAsMake(key, false, o.stage === 's2' ? o.s2t : null);
  }
  const sol = sc.sol, typed = o.net === 'type' && !sc.rows;
  const nRows = typed ? sol.ask.filter(r => r.req).length + 1 : sol.ask.length;
  RT.st = { sc, sol, typed, nRows, vals: {}, marks: null, revealed: false, match: null, missing: null, step: null, steps: null, figHl: null, figAid: null };
}
function rtAsNextOrig() {
  const o = RT.opt;
  if (o.src === 'orig' && o.stage === 's3') {
    o.year = RT_YEARS[(RT_YEARS.indexOf(o.year) + 1) % RT_YEARS.length];
    rtSave(); rtRenderOpts();
  } else if (o.src === 'orig' && o.stage === 's2') {
    const ts = RT_AS_TPL.p95.targets;
    o.s2t = ts[(ts.indexOf(o.s2t) + 1) % ts.length];
    rtSave(); rtRenderOpts();
  }
  rtNext();
}
function rtAsCols(S) { return S.typed ? S.sc.cols : S.sc.cols.filter(c => c !== 'net'); }
function rtAsGraded(S, r, c) {
  if (c === 'net') return S.typed;
  if (c === 'cost') return !(r.costOpen && !(r.cat === 'ext' && RT.opt.ext === 'cand' && r.cand && r.cand.v != null));
  if (c === 'nh') return !r.nhOpen;
  if (c === 'if') return !r.ifOpen;
  return true;
}
function rtAsCellOk(S, r, c, v, alt) {
  if (c === 'net') { const p = rtParseCidr(v); return !!p && p.ip === r.ip && (p.n == null || p.n === r.n); }
  if (c === 'mask') return rtParseMask(v) === r.n;
  if (c === 'cost') return rtParseNum(v) === (r.costOpen ? r.cand.v : r.cost);
  if (c === 'nh') return r.alts.some(a => (a.nh === 'C' ? rtIsC(v) : rtParseIp(v) === rtParseIp(a.nh)));
  if (c === 'if') return (alt ? [alt] : r.alts).some(a => rtSame(v, a.ifc));
  return false;
}
function rtAsCheck() {
  const S = RT.st, sol = S.sol, cols = rtAsCols(S);
  S.marks = {}; S.match = []; S.missing = []; S.extraNote = [];
  let ok = 0, all = 0;
  const used = new Set();
  const gradeRow = (i, r) => {
    const nhv = S.vals[`r${i}_nh`], alt = r.alts.find(a => (a.nh === 'C' ? rtIsC(nhv) : rtParseIp(nhv) === rtParseIp(a.nh)));
    cols.forEach(c => {
      const key = `r${i}_${c}`;
      if (!rtAsGraded(S, r, c)) { S.marks[key] = 'open'; return; }
      const good = rtAsCellOk(S, r, c, S.vals[key], c === 'if' ? alt : null);
      S.marks[key] = good; all++; if (good) ok++;
    });
  };
  if (!S.typed) {
    sol.ask.forEach((r, i) => {
      const filled = cols.some(c => (S.vals[`r${i}_${c}`] || '').trim());
      S.match[i] = r;
      if (!r.req && !filled) { cols.forEach(c => { S.marks[`r${i}_${c}`] = 'open'; }); return; }
      gradeRow(i, r);
    });
  } else {
    for (let i = 0; i < S.nRows; i++) {
      const vals = cols.map(c => (S.vals[`r${i}_${c}`] || '').trim());
      if (!vals.some(Boolean)) continue;
      const p = rtParseCidr(S.vals[`r${i}_net`]), mk = rtParseMask(S.vals[`r${i}_mask`]);
      let r = null;
      if (p) {
        const cand = sol.ask.concat(sol.altRows).filter(x => x.ip === p.ip && !used.has(x));
        r = cand.find(x => x.n === (p.n || mk)) || cand.find(x => !sol.altRows.includes(x)) || cand[0] || null;
      }
      if (r && sol.altRows.includes(r)) r.members.forEach(m => used.add(sol.ask.find(x => x.cidr === m.cidr)));
      if (r) { used.add(r); S.match[i] = r; gradeRow(i, r); continue; }
      cols.forEach(c => { S.marks[`r${i}_${c}`] = false; all++; });
      const memberOf = p && sol.ask.find(x => x.members && x.members.some(m => m.ip === p.ip));
      S.extraNote.push(memberOf ? `${rtStr(p.ip)} 는 수퍼넷팅 조건 때문에 <b>${memberOf.cidr}</b> 한 줄로 묶어야 합니다.` : p ? `${rtStr(p.ip)} 는 이 그림의 네트워크 주소가 아닙니다(링크의 네트워크 주소 = 칸의 첫 주소).` : `${i + 1}번째 줄 Network 칸을 주소로 읽을 수 없습니다.`);
    }
    sol.ask.forEach(r => {
      if (!r.req || used.has(r)) return;
      S.missing.push(r);
      all += cols.filter(c => rtAsGraded(S, r, c)).length;
    });
  }
  const H = sol.header;
  if (H) [['h_sip', H.sIp, 'ip'], ['h_smac', H.sMac], ['h_dip', H.dIp, 'ip'], ['h_dmac', H.dMac]].forEach(([k, a, t]) => { const g = t === 'ip' ? rtParseIp(S.vals[k]) === rtParseIp(a) : String(S.vals[k] || '').trim() === a; S.marks[k] = g; all++; if (g) ok++; });
  const E = sol.ebgp;
  if (E) {
    const seen = new Set();
    E.nets.forEach((n, i) => {
      const p = rtParseCidr(S.vals[`e${i}_net`]), want = E.nets.find(x => p && x.split('/')[0] === rtStr(p.ip) && !seen.has(x));
      const g1 = !!want; if (want) seen.add(want);
      const g2 = rtParseIp(S.vals[`e${i}_nh`]) === rtParseIp(E.nh), g3 = String(S.vals[`e${i}_path`] || '').replace(/[^\d]/g, '') === E.path;
      S.marks[`e${i}_net`] = g1; S.marks[`e${i}_nh`] = g2; S.marks[`e${i}_path`] = g3; all += 3; ok += g1 + g2 + g3;
    });
  }
  S.score = [ok, all];
}
function rtAsRevealDo() {
  const S = RT.st, sol = S.sol, cols = rtAsCols(S);
  S.revealed = true; S.marks = null; S.missing = null;
  const rows = S.typed ? sol.ask.filter(r => r.req).concat(sol.ask.filter(r => !r.req)) : sol.ask;
  if (S.typed) S.nRows = Math.max(S.nRows, rows.length);
  S.match = [];
  rows.forEach((r, i) => {
    S.match[i] = r;
    cols.forEach(c => {
      S.vals[`r${i}_${c}`] = c === 'net' ? r.cidr.split('/')[0] : c === 'mask' ? '/' + r.n : c === 'cost' ? (r.costOpen ? (r.cand && r.cand.v != null ? '(' + r.cand.v + ')' : '?') : String(r.cost))
        : c === 'nh' ? r.alts.map(a => a.nh).join(' / ') : r.alts.map(a => a.ifc).join(' / ');
    });
  });
  if (sol.header) Object.assign(S.vals, { h_sip: sol.header.sIp, h_smac: sol.header.sMac, h_dip: sol.header.dIp, h_dmac: sol.header.dMac });
  if (sol.ebgp) sol.ebgp.nets.forEach((n, i) => Object.assign(S.vals, { [`e${i}_net`]: n, [`e${i}_nh`]: sol.ebgp.nh, [`e${i}_path`]: sol.ebgp.path }));
  S.step = 0;
}
function rtAsFocus(i, c) {
  const S = RT.st;
  if (!S.marks && !S.revealed) return;
  const why = document.getElementById('rt-why');
  if (!why) return;
  if (i === 'hdr' && S.sol.header) {
    const H = S.sol.header;
    S.figHl = { links: { [H.link]: 'last' }, nodes: new Set([H.router]) }; S.figAid = { addr: 1 }; rtDrawFig();
    why.className = 'rt-why pr-answer on';
    why.innerHTML = `<b>마지막 구간 헤더</b> — IP 는 처음 보낸 PC(<b>${H.sIp}</b>) → 마지막 받는 PC(<b>${H.dIp}</b>) 그대로, MAC 은 마지막 구간(${escHtml(S.sc.nodes[H.router].id)} → 받는 PC)의 송신자 <b>${H.sMac}</b> · 수신자 <b>${H.dMac}</b>.`;
    return;
  }
  if (i === 'ebgp' && S.sol.ebgp) {
    const E = S.sol.ebgp;
    S.figHl = { links: { [E.link]: 'exit' } }; S.figAid = { addr: 1 }; rtDrawFig();
    why.className = 'rt-why pr-answer on';
    why.innerHTML = `<b>eBGP 메시지</b> — ${escHtml(S.sc.nodes[E.from].id)} → ${escHtml(S.sc.nodes[E.to].id)}: NEXT-HOP = 보내는 경계 IP <b>${E.nh}</b>, AS-PATH = <b>${E.path}</b>.`;
    return;
  }
  const r = S.match && S.match[i];
  if (!r) { why.className = 'rt-why pr-answer on'; why.innerHTML = (S.extraNote || []).join('<br>') || '이 줄은 표에 없는 네트워크입니다.'; return; }
  const W = rtAsWhy(S.sc, S.sol, r, c);
  S.figHl = W.hl; S.figAid = { addr: 1 }; rtDrawFig();
  why.className = 'rt-why pr-answer on';
  why.innerHTML = `<b>${r.cidr}</b> · ${RT_COLS[c]} — ${W.h}`;
}
function rtAsStep(d) {
  const S = RT.st;
  if (!S.steps) S.steps = rtAsSteps(S.sc, S.sol);
  S.step = d === 'open' ? 0 : Math.max(0, Math.min(S.steps.length - 1, (S.step || 0) + d));
  rtAsDrawStep();
}
function rtAsGo(i) { RT.st.step = i; rtAsDrawStep(); }
function rtAsPlay() {
  const S = RT.st;
  if (RT.timer) { clearInterval(RT.timer); RT.timer = null; rtAsDrawStep(); return; }
  if (!S.steps) S.steps = rtAsSteps(S.sc, S.sol);
  if (S.step == null || S.step >= S.steps.length - 1) S.step = -1;
  RT.timer = setInterval(() => { if (!RT.st || RT.st !== S || S.step >= S.steps.length - 1) { clearInterval(RT.timer); RT.timer = null; if (RT.st === S) rtAsDrawStep(); return; } S.step++; rtAsDrawStep(); }, 1700);
  S.step++; rtAsDrawStep();
}
function rtAsDrawStep() {
  const S = RT.st, el = document.getElementById('rt-steps');
  if (!el) return;
  if (S.step == null) { el.innerHTML = ''; return; }
  if (!S.steps) S.steps = rtAsSteps(S.sc, S.sol);
  const st = S.steps[S.step];
  S.figHl = st.hl; S.figAid = st.aid || null; rtDrawFig();
  const why = document.getElementById('rt-why'); if (why) why.className = 'rt-why';
  el.innerHTML = `<div class="rt-stepbar"><span class="t">${st.t}</span><span class="sp"></span>
      <button type="button" class="rt-tg" onclick="rtAsStep(-1)" ${S.step === 0 ? 'disabled' : ''}>◀ 이전</button><button type="button" class="rt-tg" onclick="rtAsStep(1)" ${S.step === S.steps.length - 1 ? 'disabled' : ''}>다음 ▶</button>
      <button type="button" class="rt-tg${RT.timer ? ' on' : ''}" onclick="rtAsPlay()">${RT.timer ? '⏸ 멈춤' : '⏵ 자동'}</button><span class="pr-sub">${S.step + 1} / ${S.steps.length}</span></div>
    <div class="rt-dots">${S.steps.map((x, i) => `<button type="button" class="${i === S.step ? 'on' : ''}" title="${escHtml(x.t)}" onclick="rtAsGo(${i})"></button>`).join('')}</div>
    <div class="rt-stepbody pr-answer" style="margin-top:4px;padding:8px 10px">${st.h}</div>`;
}
function rtRenderAs() {
  const S = RT.st, sc = S.sc, sol = S.sol, cols = rtAsCols(S), T = rtAsTName(sc), shown = rtShown();
  const ask = escHtml(sc.ask).replace('{T}', `<b>${escHtml(T)}</b>`);
  const conds = rtAsConds(sc);
  const ph = { net: '예: 202.31.20.0', mask: '/27', cost: '', nh: 'IP · C', if: 'a' };
  const cls = { net: '', mask: 'md', cost: 'sm', nh: '', if: 'sm' };
  const n = S.typed ? S.nRows : sol.ask.length;
  let rows = '';
  for (let i = 0; i < n; i++) {
    const r = S.typed ? (S.revealed ? S.match[i] : null) : sol.ask[i];
    const head = S.typed ? '' : `<td class="netg rt-mono">${r.cidr}${r.req ? '' : ' <span class="rt-chip">선택</span>'}</td>`;
    rows += `<tr class="${!S.typed && !r.req ? 'opt' : ''}">${head}${cols.map(c => `<td>${rtInput(`r${i}_${c}`, cls[c], i === 0 ? ph[c] : '', ` onfocus="rtAsFocus(${i}, '${c}')"`)}</td>`).join('')}</tr>`;
  }
  const missing = S.missing && S.missing.length ? (() => {
    const cnt = {}; S.missing.forEach(r => { const k = r.cat === 'ext' ? '다른 AS 네트워크' : r.k >= 0 && (sc.nodes[sc.links[r.k].a].kind === 'pc' || sc.nodes[sc.links[r.k].b].kind === 'pc') ? 'PC 네트워크' : 'AS 안 라우터 사이 링크'; cnt[k] = (cnt[k] || 0) + 1; });
    return `<div class="rt-warn">빠진 네트워크 ${S.missing.length}개 — ${Object.entries(cnt).map(([k, v]) => `${k} ${v}개`).join(', ')}</div>`;
  })() : '';
  const extra = S.extraNote && S.extraNote.length ? `<div class="rt-warn">${S.extraNote.join('<br>')}</div>` : '';
  const H = sol.header, E = sol.ebgp;
  let hdr = '';
  if (H) {
    const sNode = sc.nodes[sc.header[0]], dNode = sc.nodes[sc.header[1]];
    const sNm = /\d/.test(sNode.id) ? `<b>${escHtml(sNode.name)}</b>` : '오른쪽 PC';
    const dNm = /\d/.test(dNode.id) ? `<b>${escHtml(dNode.name)}</b>` : '왼쪽 위 PC';
    hdr = `<span class="rt-lbl">② 송신자 ${sNm} → 수신자 ${dNm} (MAC = IP 넷째 자리, 수신자가 받은 헤더)</span>
      <div class="pr-tablewrap"><table class="pr-table rt-t rt-at"><tr><th></th><th>IP</th><th>MAC</th></tr>
      <tr><td>송신자</td><td>${rtInput('h_sip', '', '', ` onfocus="rtAsFocus('hdr','sip')"`)}</td><td>${rtInput('h_smac', 'sm', '', ` onfocus="rtAsFocus('hdr','smac')"`)}</td></tr>
      <tr><td>수신자</td><td>${rtInput('h_dip', '', '', ` onfocus="rtAsFocus('hdr','dip')"`)}</td><td>${rtInput('h_dmac', 'sm', '', ` onfocus="rtAsFocus('hdr','dmac')"`)}</td></tr></table></div>`;
  }
  const eb = E ? `<span class="rt-lbl">${sc.nodes[E.from].name} → ${sc.nodes[E.to].name} eBGP 메시지 (${escHtml(sc.ases[sc.nodes[E.from].as].name)} 안 ${E.nets.length}개)</span>
    <div class="pr-tablewrap"><table class="pr-table rt-t rt-at"><tr><th>Network</th><th>NEXT-HOP</th><th>AS-PATH</th></tr>${E.nets.map((x, i) => `<tr><td>${rtInput(`e${i}_net`, '', i ? '' : '예: 200.1.10.0/24', ` onfocus="rtAsFocus('ebgp','net')"`)}</td><td>${rtInput(`e${i}_nh`, '', '', ` onfocus="rtAsFocus('ebgp','nh')"`)}</td><td>${rtInput(`e${i}_path`, 'sm', '', ` onfocus="rtAsFocus('ebgp','path')"`)}</td></tr>`).join('')}</table></div>` : '';
  const nextLbl = RT.opt.src === 'orig' ? (RT.opt.stage === 's3' ? '다음 기출' : RT.opt.stage === 's2' ? '다음 라우터' : '다시 풀기') : '다음 문제';
  rtMain().innerHTML = `<div class="rt-split">
    <div class="rt-pane rt-left">
      <div class="rt-left-body">
        <div class="rt-head"><h3>🌐 ${escHtml(sc.title)}</h3><small>${sc.src ? '· ' + escHtml(sc.src) : ''}</small></div>
        <div class="rt-given">${ask}</div>
        ${conds.length ? `<ul class="rt-conds">${conds.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
        <div class="rt-lbl"><span>${escHtml(T)} 의 라우팅 테이블${S.typed && sol.ask.some(r => !r.req) ? ' · 경계(10.10.x.0) 선택' : ''}</span><small>Enter 다음 칸 · Ctrl+Enter 채점 · 직결 C</small></div>
        <div class="pr-tablewrap"><table class="pr-table rt-t rt-at"><tr>${S.typed ? '' : '<th>Network</th>'}${cols.map(c => `<th>${RT_COLS[c]}</th>`).join('')}</tr>${rows}</table></div>
        ${S.typed ? `<button type="button" class="rt-tg" style="margin-top:5px" onclick="RT.st.nRows++; rtRender()">＋ 줄 추가</button>` : ''}
        ${eb}${hdr}
        ${S.marks ? rtSummary(S.score[0], S.score[1], missing + extra) : ''}
        ${shown && sol.ask.some(r => r.costOpen) && RT.opt.ext === 'skip' ? '<div class="rt-note">점선 칸 = 채점 안 함(AS 밖 Cost 는 강의 근거 미확정 · 세부 조건에서 후보식 채점 가능).</div>' : ''}
      </div>
      <div class="rt-left-foot">${rtActions(nextLbl, `<button type="button" class="pr-btn ghost" onclick="rtAsStep('open')">🪜 풀이 단계</button>`, RT.opt.src === 'orig' ? 'rtAsNextOrig()' : 'rtNext()')}</div>
    </div>
    <div class="rt-pane rt-right">
      ${rtFigFoldBtn()}
      <div class="rt-figwrap${RT.figFold ? ' folded' : ''}">
        <div class="rt-figbar" id="rt-figbar"></div>
        <div class="rt-fig" id="rt-fig"></div>
      </div>
      <div class="rt-why" id="rt-why"></div>
      <div class="rt-steps" id="rt-steps"></div>
    </div>
  </div>`;
  rtFigBar(); rtDrawFig(); rtAsDrawStep();
}

// ── 2. RIP 갱신 (기본 무작위, 기출·예제 그대로는 보조 토글) ──
function rtNewRip() {
  const k = RT.sub.rip, orig = RT.opt.ripSrc === 'orig';
  let S, tag = '';
  if (k === 'v1') {
    S = orig ? rtRipBuild('v1', RT_RIP_2019) : rtRipRandV1();
    tag = orig ? '2019 기말 3번 그대로' : 'RIPv1 무작위';
  } else {
    S = orig ? rtRipBuild('net', RT_RIP_LEC) : rtRipRandNet();
    tag = orig ? '2024 기말 3번 = 강의 p.16 그대로' : `무작위 · ${RT_LV_NAME[RT.opt.lv]}`;
  }
  RT.st = { rip: S, vals: {}, marks: null, revealed: false, step: null, tag };
}
// 기출 그대로 모드는 그대로 유지 (기출이 한 문제뿐이라 같은 문제를 다시 풂)
function rtRipNext() { rtNext(); }
function rtRipFields(S) {
  const R = S.rip, F = [];
  R.nets.forEach((net, i) => {
    const o = R.res.out[net];
    if (R.v1) F.push([`m${i}`, rtStr(rtMask(o.mask)), v => rtParseMask(v) === o.mask]);
    F.push([`c${i}`, String(o.cost), v => rtParseNum(v) === o.cost]);
    F.push([`h${i}`, o.nh, v => (R.v1 ? rtParseIp(v) === rtParseIp(o.nh) : rtSame(v, o.nh))]);
    if (R.v1) F.push([`f${i}`, o.ifc, v => rtSame(v, o.ifc)]);
  });
  return F;
}
function rtRipStep(d) { const S = RT.st, n = S.rip.nets.length; S.step = d === 'open' ? 0 : Math.max(0, Math.min(n - 1, (S.step || 0) + d)); rtRipDrawRight(); }
function rtRipDrawRight() {
  const S = RT.st, R = S.rip, lane = document.getElementById('rt-riplane'), stEl = document.getElementById('rt-rsteps');
  if (!lane || !stEl) return;
  const shown = rtShown(), i = S.step;
  lane.innerHTML = rtRipLaneSvg(R, i, idx => shown || (i != null && idx <= i));
  if (i == null && !shown) { stEl.innerHTML = ''; return; }
  const net = i == null ? null : R.nets[i], w = net ? R.res.why[net] : null;
  const m = net && R.msg[net], cur = net && R.table[net], o = net && R.res.out[net];
  stEl.innerHTML = i != null
    ? `<div class="rt-stepbar"><span class="t">${i + 1}/${R.nets.length} · ${escHtml(net)} — ${RT_WHY_NM[w]}</span><span class="sp"></span>
        <button type="button" class="rt-tg" onclick="rtRipStep(-1)" ${i === 0 ? 'disabled' : ''}>◀ 이전</button><button type="button" class="rt-tg" onclick="rtRipStep(1)" ${i === R.nets.length - 1 ? 'disabled' : ''}>다음 ▶</button>
        <button type="button" class="rt-tg" onclick="RT.st.step = null; rtRipDrawRight()">전체 보기</button></div>
      <div class="pr-answer" style="margin-top:4px;padding:8px 10px">${w === 'keep' ? '받은 메시지에 이 주소가 없음 → 그대로 유지.' : rtRipWhy(w, m.cost, R.from, cur, o)}${R.v1 && w === 'new' ? ` 마스크: ${escHtml(net)} → 클래스 ${rtClassName(rtParseIp(net))} → <b>${rtStr(rtMask(o.mask))}</b> [p.23]. Interface: ${escHtml(R.from)} 와 같은 <b>${o.ifc}</b>.` : ''}</div>
      <div class="rt-lane" style="margin-top:6px">${rtRipFlowSvg(w)}</div>`
    : `<div class="rt-stepbar"><span class="t">초록 = 추가 · 주황 = 교체 · 회색 = 무시 · 유지</span><span class="sp"></span><button type="button" class="rt-tg" onclick="rtRipStep('open')">한 줄씩 ▶</button></div>`;
}
function rtRenderRip() {
  const S = RT.st, R = S.rip, F = rtRipFields(S);
  const head = R.v1 ? ['Network', 'Mask', 'Cost', 'Next Hop', 'Interface'] : ['Network', 'Cost', 'Next Hop'];
  const cur = rtTableHtml(R.v1 ? ['네트워크', '마스크', '비용', '다음 홉', 'If'] : ['Network', 'Cost', 'Next Hop'],
    R.tOrder.map(n => { const t = R.table[n]; return R.v1 ? [`<span class="rt-mono">${n}</span>`, `<span class="rt-mono">${rtStr(rtMask(rtClassN(rtParseIp(n))))}</span>`, `<b>${t.cost}</b>`, `<span class="rt-mono">${t.nh}</span>`, t.ifc] : [n, `<b>${t.cost}</b>`, t.nh]; }));
  const msg = rtTableHtml(R.v1 ? ['네트워크', '비용'] : ['Network', 'Cost'], R.mOrder.map(n => [R.v1 ? `<span class="rt-mono">${n}</span>` : n, `<b>${R.msg[n].cost}</b>`]));
  const rows = R.nets.map((net, i) => `<tr><td class="${R.v1 ? 'rt-mono' : ''}">${escHtml(net)}</td>${R.v1 ? `<td>${rtInput(`m${i}`, 'md', i ? '' : '/24')}</td>` : ''}<td>${rtInput(`c${i}`, 'sm')}</td><td>${rtInput(`h${i}`, R.v1 ? '' : 'sm')}</td>${R.v1 ? `<td>${rtInput(`f${i}`, 'sm', i ? '' : 'S?')}</td>` : ''}</tr>`).join('');
  rtMain().innerHTML = `<div class="rt-split">
    <div class="rt-pane rt-left">
      <div class="rt-left-body">
        <div class="rt-head"><h3>🔁 RIP${R.v1 ? 'v1' : ''} 라우팅 테이블 갱신</h3><small>· ${escHtml(S.tag)}</small></div>
        <div class="rt-given">${R.v1 ? `라우터A 가 ${escHtml(R.fromNm)}(<b class="rt-mono">${R.from}</b>)로부터 오른쪽 RIPv1 메시지를 받았다. 갱신된 라우팅 테이블을 쓰시오.`
          : `이웃 라우터 <b>${R.from}</b> 로부터 오른쪽 RIP 메시지를 받은 뒤 갱신된 라우팅 테이블을 쓰시오.`}</div>
        <div class="rt-lbl"><span>갱신 후 라우팅 테이블</span><small>Enter 다음 칸 · Ctrl+Enter 채점</small></div>
        <div class="pr-tablewrap"><table class="pr-table rt-t rt-at"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows}</table></div>
        ${rtFormSummary(F)}
      </div>
      <div class="rt-left-foot">${rtActions(RT.sub.rip !== 'ex' && RT.opt.ripSrc === 'orig' ? '다시 풀기' : '다음 문제', `<button type="button" class="pr-btn ghost" onclick="rtRipStep('open')">🪜 한 줄씩</button>`, 'rtRipNext()')}</div>
    </div>
    <div class="rt-pane rt-right">
      ${rtFigFoldBtn()}
      <div class="rt-figwrap${RT.figFold ? ' folded' : ''}">
        <div class="rt-rip-src">
          <div><div class="rt-lbl" style="margin-top:0">갱신 전 테이블</div>${cur}</div>
          <div><div class="rt-lbl" style="margin-top:0">${escHtml(R.from)} 메시지</div>${msg}</div>
        </div>
        <div class="rt-fig"><div class="rt-lane" id="rt-riplane"></div></div>
      </div>
      <div class="rt-steps" id="rt-rsteps"></div>
    </div>
  </div>`;
  rtRipDrawRight();
}

// ── 2b. RIP n차 교환 [p.17~19] ──
function rtNewRipEx() {
  const lv = rtLv(), topo = rtTopo(rtPick({ easy: ['c3'], mid: ['c4', 't4'], hard: ['c5', 'y5'] }[lv])), t = prRand(0, topo.R.length - 1), B = rtBfs(topo, t);
  const far = Math.max(...B.dist), k = prRand(1, Math.max(1, far));
  RT.st = { topo, t, k, T: rtRipRun(topo, k)[t], vals: {}, marks: null, revealed: false, step: null };
}
function rtRipExFields(S) {
  const T = S.topo;
  return T.nets.flatMap((N, k) => {
    const e = S.T.get(k);
    if (!e) return [[`n${k}_c`, '-', v => rtIsNone(v)], [`n${k}_h`, '-', v => !String(v || '').trim() || rtIsNone(v)]];
    if (e.nh === -1) return [[`n${k}_c`, '0', v => rtParseNum(v) === 0], [`n${k}_h`, 'C', v => rtIsC(v)]];
    const nip = rtIf(T, e.nh, T.link[S.t][e.nh]).ip;
    return [[`n${k}_c`, String(e.cost), v => rtParseNum(v) === e.cost], [`n${k}_h`, rtStr(nip), v => rtParseIp(v) === nip || rtParseR(v) === e.nh]];
  });
}
function rtRenderRipEx() {
  const S = RT.st, T = S.topo, me = T.R[S.t].name, F = rtRipExFields(S), shown = rtShown();
  const rnd = S.step == null ? (shown ? S.k : 0) : S.step;
  const known = new Set([...rtRipRun(T, rnd)[S.t].keys()]);
  const rows = T.nets.map((N, k) => {
    const e = S.T.get(k), r = rtRoute(T, S.t, k);
    const why = !e ? `${r.cost}홉 → ${r.cost}차부터` : e.nh === -1 ? '직결 0' : `${r.path.map(i => T.R[i].name).join('→')}(${e.cost}차)`;
    return `<tr><td class="rt-mono">${rtCidr(N.ip, N.n)} <small style="color:var(--sub)">${rtNetName(T, k)}</small></td><td>${rtInput(`n${k}_c`, 'sm')}</td><td>${rtInput(`n${k}_h`, 'md', 'IP · C · -')}</td>${shown ? `<td class="why">${why}</td>` : ''}</tr>`;
  }).join('');
  rtMain().innerHTML = `<div class="rt-split">
    <div class="rt-pane rt-left">
      <div class="rt-left-body">
        <div class="rt-head"><h3>🔁 RIP — ${S.k}차 교환 후 ${me} 의 테이블</h3><small>· 추가6 p.17~19 꼴</small></div>
        <div class="rt-given">처음엔 직접 연결만 안다. 이웃끼리 동시에 <b>${S.k}번</b> 교환한 뒤 <b>${me}</b> 의 테이블을 채우세요. 아직 모르면 <b>-</b>, 직결 Next Hop 은 <b>C</b> (이웃 IP 또는 R2 이름 모두 인정).</div>
        <div class="pr-tablewrap"><table class="pr-table rt-t rt-at"><tr><th>Network</th><th>Cost</th><th>Next Hop</th>${shown ? '<th>풀이</th>' : ''}</tr>${rows}</table></div>
        ${rtFormSummary(F)}
      </div>
      <div class="rt-left-foot">${rtActions()}</div>
    </div>
    <div class="rt-pane rt-right">
      ${rtFigFoldBtn()}
      <div class="rt-figwrap${RT.figFold ? ' folded' : ''}">
        <div class="rt-figbar"><span>교환 횟수 그림</span>${[...Array(S.k + 1).keys()].map(j => `<button type="button" class="rt-tg${rnd === j ? ' on' : ''}" onclick="RT.st.step = ${j}; rtRender()">${j === 0 ? '처음' : j + '차'}</button>`).join('')}</div>
        <div class="rt-fig">${rtTopoSvg(T, S.t, known, rnd)}</div>
      </div>
    </div>
  </div>`;
}

// ── 3. OSPF (링크 비용 · 경로 비교 · Dijkstra 모두 2열 그림) ──
function rtCostSvg(path, showCost) {
  const n = path.length, dx = 132, W = Math.max(280, 76 + n * dx + 44), H = 96, y = 52;
  let s = '';
  for (let i = 0; i < n; i++) {
    const x1 = 48 + i * dx, x2 = x1 + dx, mx = (x1 + x2) / 2, b = path[i];
    s += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="rt-lk${showCost ? ' path' : ''}"/>`;
    s += `<text x="${mx}" y="${y - 14}" text-anchor="middle" class="rt-nt on">${escHtml(rtBwName(b))}</text>`;
    if (showCost) s += `<rect x="${mx - 20}" y="${y + 8}" width="40" height="19" rx="9.5" class="rt-cchip"/><text x="${mx}" y="${y + 21.5}" text-anchor="middle" class="rt-cnum">${rtCost(b.bps)}</text>`;
  }
  for (let i = 0; i <= n; i++) {
    const x = 48 + i * dx, lbl = i === 0 ? '출발' : i === n ? '목적지' : 'R' + i;
    s += `<circle cx="${x}" cy="${y}" r="18" class="rt-rt${i === 0 ? ' me' : ''}"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="rt-rn${i === 0 ? ' me' : ''}">${lbl}</text>`;
  }
  return `<svg class="rt-svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="OSPF 링크 그림">${s}</svg>`;
}
function rtPathsSvg(S, shown) {
  const maxL = Math.max(...S.paths.map(p => p.length)), dx = 112, W = Math.max(360, 88 + maxL * dx + 60), rh = 72, H = 20 + S.paths.length * rh;
  let s = '';
  S.paths.forEach((p, idx) => {
    const y = 44 + idx * rh, best = shown && idx === S.best, dim = shown && idx !== S.best;
    s += `<g class="${dim ? 'rt-dim' : ''}"><text x="12" y="${y + 4}" class="rt-asname">경로 ${'ABC'[idx]}</text>`;
    const x0 = 76;
    p.forEach((b, j) => {
      const x1 = x0 + j * dx, x2 = x1 + dx, mx = (x1 + x2) / 2;
      s += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="rt-lk${best ? ' path' : ''}"/>`;
      s += `<text x="${mx}" y="${y - 10}" text-anchor="middle" class="rt-nt${best ? ' on' : ''}">${escHtml(rtBwName(b))}</text>`;
      if (shown) s += `<rect x="${mx - 16}" y="${y + 6}" width="32" height="17" rx="8.5" class="rt-cchip"/><text x="${mx}" y="${y + 18.5}" text-anchor="middle" class="rt-cnum">${rtCost(b.bps)}</text>`;
    });
    for (let j = 0; j <= p.length; j++) {
      const x = x0 + j * dx;
      s += `<circle cx="${x}" cy="${y}" r="${j === 0 || j === p.length ? 11 : 7}" class="rt-rt${j === 0 ? ' me' : ''}${best && j === p.length ? ' done' : ''}"/>`;
    }
    if (shown) s += `<text x="${x0 + p.length * dx + 18}" y="${y + 4}" class="rt-nt on">= ${S.sums[idx]}</text>`;
    s += '</g>';
  });
  return `<svg class="rt-svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="OSPF 경로 비교 그림">${s}</svg>`;
}
function rtStreamMake(kinds) {
  const S = RT.st && RT.st.stream ? RT.st : { stream: true, score: 0, total: 0 };
  Object.assign(S, { item: RT_GEN[rtPick(kinds)](), vals: {}, marks: null, pick: null, done: false, ok: false });
  RT.st = S;
}
function rtRenderOspfCost() {
  const S = RT.st, it = S.item, done = S.done, path = (it.data && it.data.path) || [];
  rtMain().innerHTML = `<div class="rt-split">
    <div class="rt-pane rt-left">
      <div class="rt-left-body">
        <div class="rt-head"><h3>🧮 ${S.total + (done ? 0 : 1)}번째 문제</h3><small>· ${escHtml(it.cat)} · 지금까지 ${S.score} / ${S.total}</small></div>
        <div class="rt-given">${it.q}</div>
        <div class="pr-row" style="margin-top:10px;align-items:center">${rtInput('a', 'md', '숫자 답')}${done ? '' : '<button type="button" class="pr-btn indigo" style="min-height:36px" onclick="rtStreamCheck(); rtRender()">확인</button>'}</div>
        ${done ? `<div class="pr-result ${S.ok ? 'good' : 'bad'}"><b>${S.ok ? '정답!' : '오답'}</b>${S.ok ? '' : ' — 정답: <b class="rt-mono">' + escHtml(it.ans) + '</b>'}</div>
          <div class="pr-answer">${it.exp}</div>` : ''}
        <div class="rt-note" style="margin-top:8px">비용 = 10<sup>8</sup> / bps, 소수점 버림, 1 미만은 1 (100Mbps 이상은 모두 1) [추가6 p.49].</div>
      </div>
      <div class="rt-left-foot"><div class="pr-actions">${done ? '<button type="button" class="pr-btn rt-nextbtn" onclick="rtNext()">다음 문제 →</button>' : '<button type="button" class="pr-btn indigo" onclick="rtStreamCheck(); rtRender()">✅ 확인</button><button type="button" class="pr-btn ghost rt-nextbtn" onclick="rtNext()">건너뛰기 →</button>'}</div></div>
    </div>
    <div class="rt-pane rt-right">
      ${rtFigFoldBtn()}
      <div class="rt-figwrap${RT.figFold ? ' folded' : ''}">
        <div class="rt-lbl" style="margin-top:0">링크 구성</div>
        <div class="rt-fig">${rtCostSvg(path, done)}</div>
      </div>
    </div>
  </div>`;
  if (!done) { const el = rtMain().querySelector('input'); if (el && el.focus) el.focus({ preventScroll: true }); }
}
function rtRenderFwd() {
  const S = RT.st, it = S.item, done = S.done;
  rtMain().innerHTML = `<div class="rt-single">
    <div class="rt-left-body">
      <div class="rt-head"><h3>⚖️ ${S.total + (done ? 0 : 1)}번째 문제</h3><small>· ${escHtml(it.cat)} · 지금까지 ${S.score} / ${S.total}</small></div>
      <div class="rt-given">${it.q}</div>
      <div class="wq-choices rt-choices" style="margin-top:8px">${it.opts.map((o, i) => `<button type="button" class="wq-choice${done ? (i === it.ansIdx ? ' ok' : i === S.pick ? ' ng' : '') : ''}" ${done ? 'disabled' : ''} onclick="rtStreamPick(${i})"><pre>${i + 1}. ${escHtml(o)}</pre></button>`).join('')}</div>
      ${done ? `<div class="pr-result ${S.ok ? 'good' : 'bad'}"><b>${S.ok ? '정답!' : '오답'}</b>${S.ok ? '' : ' — 정답: <b class="rt-mono">' + escHtml(it.ans) + '</b>'}</div>
        <div class="pr-answer">${it.exp}</div>` : ''}
      <div class="rt-note" style="margin-top:8px">목적지 IP 를 줄마다 마스크와 AND → 같은 네트워크 줄 → 없으면 디폴트 경로 → 그것도 없으면 폐기 [추가5 p.8 · 12]. 숫자 키 1~4 로 바로 고를 수 있습니다.</div>
    </div>
    <div class="rt-left-foot"><div class="pr-actions"><button type="button" class="pr-btn rt-nextbtn" onclick="rtNext()">다음 문제 →</button></div></div>
  </div>`;
}
function rtStreamPick(i) {
  const S = RT.st;
  if (S.done) return;
  S.pick = i; S.done = true; S.ok = i === S.item.ansIdx; S.total++; if (S.ok) S.score++;
  rtRender();
}
function rtStreamCheck() {
  const S = RT.st;
  if (S.done || S.item.kind !== 'text' || !(S.vals.a || '').trim()) return;
  S.done = true; S.ok = !!S.item.check(S.vals.a); S.total++; if (S.ok) S.score++;
  S.marks = { a: S.ok };
}
function rtNewPath() {
  const lv = rtLv(), np = lv === 'hard' ? 3 : lv === 'mid' ? prRand(2, 3) : 2, L = rtBwList(), maxLen = lv === 'easy' ? 4 : 5;
  for (;;) {
    const paths = Array.from({ length: np }, () => Array.from({ length: prRand(1, maxLen) }, () => rtPickBw(L)));
    const sums = paths.map(p => p.reduce((s, b) => s + rtCost(b.bps), 0)), mn = Math.min(...sums), best = sums.indexOf(mn);
    if (sums.filter(s => s === mn).length > 1) continue;
    const trap = paths.some((p, i) => i !== best && p.length < paths[best].length);
    if (!trap && Math.random() < 0.7) continue;
    RT.st = { paths, sums, best, pick: null, vals: {}, marks: null, revealed: false };
    return;
  }
}
function rtPathFields(S) { return S.paths.map((p, i) => [`p${i}`, String(S.sums[i]), v => rtParseNum(v) === S.sums[i]]); }
function rtPathBars(S) {
  const mx = Math.max(...S.sums);
  return `<div class="rt-bars">${S.paths.map((p, i) => `<div class="rt-bar${i === S.best ? ' best' : ''}"><b style="width:48px">경로 ${'ABC'[i]}</b>${p.map(b => { const c = rtCost(b.bps); return `<span class="seg" style="width:${Math.max(18, c / mx * 220)}px" title="${escHtml(rtBwName(b))}">${c}</span>`; }).join('')}<span>= <b>${S.sums[i]}</b></span></div>`).join('')}</div>`;
}
function rtRenderPath() {
  const S = RT.st, F = rtPathFields(S), shown = rtShown(), nm = i => '경로 ' + 'ABC'[i];
  const pickOk = S.marks ? S.pick === S.best : null;
  const G = F.length + 1, okN = S.marks ? F.filter(f => S.marks[f[0]] === true).length + (pickOk ? 1 : 0) : 0;
  rtMain().innerHTML = `<div class="rt-split">
    <div class="rt-pane rt-left">
      <div class="rt-left-body">
        <div class="rt-head"><h3>🧮 OSPF 경로 비교</h3><small>· 참고 대역폭 100Mbps</small></div>
        <div class="rt-given">각 경로의 총 비용을 구하고 OSPF 가 고르는 경로를 고르세요.</div>
        ${S.paths.map((p, i) => `<div style="margin:5px 0"><b>${nm(i)}</b> <small style="color:var(--sub)">(${p.length}개 링크)</small><br>${rtPathHtml(p)}<div class="pr-row" style="margin:3px 0 0;align-items:center"><span class="pr-sub">총 비용</span>${rtInput(`p${i}`, 'md')}</div></div>`).join('')}
        <div class="rt-lbl">OSPF 가 고르는 경로</div>
        <div class="wq-choices rt-choices">${S.paths.map((p, i) => `<button type="button" class="wq-choice${S.pick === i ? ' sel' : ''}${shown ? (i === S.best ? ' ok' : i === S.pick ? ' ng' : '') : ''}" onclick="RT.st.pick = ${i}; rtRender()"><pre>${i + 1}. ${nm(i)}</pre></button>`).join('')}</div>
        ${S.marks ? rtSummary(okN, G) : ''}
      </div>
      <div class="rt-left-foot">${rtActions()}</div>
    </div>
    <div class="rt-pane rt-right">
      ${rtFigFoldBtn()}
      <div class="rt-figwrap${RT.figFold ? ' folded' : ''}">
        <div class="rt-lbl" style="margin-top:0">경로 그림${shown ? ' (초록 = 선택된 최단 비용 경로)' : ''}</div>
        <div class="rt-fig">${rtPathsSvg(S, shown)}</div>
      </div>
      ${shown ? `<div class="pr-answer" style="margin-top:8px"><b>풀이 — 링크 비용 막대</b>${rtPathBars(S)}${S.paths.map((p, i) => `<div class="pr-sub" style="margin-top:3px"><b>${nm(i)}</b>: ${p.map(rtCostWhy).join(' · ')}</div>`).join('')}
        <div class="pr-sub" style="margin-top:5px">→ 합이 가장 작은 <b>${nm(S.best)}</b>(${S.sums[S.best]}). 링크 수가 아니라 비용 합으로 고릅니다 [추가6 p.50].</div></div>` : ''}
    </div>
  </div>`;
}
function rtNewDijk() { RT.st = { g: rtNewGraph(), vals: {}, marks: null, revealed: false, step: null }; }
function rtDijkFields(S) {
  const g = S.g, res = g.res, F = [];
  for (let k = 1; k < g.n; k++) { const u = res.order[k]; F.push([`o${k}`, 'R' + (u + 1), v => rtParseR(v) === u]); }
  for (let v = 1; v < g.n; v++) {
    const f = rtFirstHop(res.prev, 0, v), d = res.dist[v];
    F.push([`d${v}`, String(d), x => rtParseNum(x) === d]);
    F.push([`h${v}`, f === v ? '직접' : 'R' + (f + 1), x => (f === v ? rtIsC(x) || rtParseR(x) === v : rtParseR(x) === f)]);
  }
  return F;
}
function rtDijkStepHtml(g, j) {
  const st = g.res.steps[j], nx = g.res.order[j];
  const cell = v => st.done.includes(v) ? '<td class="dn">확정</td>' : `<td class="${v === nx ? 'sel' : ''}">(${st.dist[v] === Infinity ? '∞' : st.dist[v]}, ${st.prev[v] < 0 ? '-' : 'R' + (st.prev[v] + 1)})</td>`;
  return `<div class="pr-tablewrap"><table class="pr-table rt-t rt-step rt-at"><tr><th>단계</th>${[...Array(g.n).keys()].map(v => `<th>R${v + 1}</th>`).join('')}</tr><tr><td>${j === 0 ? '초기화' : 'R' + (st.u + 1) + ' 확정'}</td>${[...Array(g.n).keys()].map(cell).join('')}</tr></table></div>
    <div class="rt-note">(거리, 이전 노드). 주황 칸 = 다음 최소 거리 노드${nx != null ? ` R${nx + 1}` : ''}. 그림: 초록 = 확정, 주황 테두리 = 방금 확정.</div>`;
}
function rtRenderDijk() {
  const S = RT.st, g = S.g, F = rtDijkFields(S), shown = rtShown(), j = S.step;
  const st = j == null ? null : g.res.steps[j];
  const order = [...Array(g.n - 1).keys()].map(k => `<td>${rtInput(`o${k + 1}`, 'sm', 'R?')}</td>`).join('');
  const rows = [...Array(g.n).keys()].slice(1).map(v => `<tr><td>R${v + 1}</td><td>${rtInput(`d${v}`, 'sm')}</td><td>${rtInput(`h${v}`, 'md', 'R? · 직접')}</td></tr>`).join('');
  rtMain().innerHTML = `<div class="rt-split">
    <div class="rt-pane rt-left">
      <div class="rt-left-body">
        <div class="rt-head"><h3>🧮 Dijkstra — R1 의 최단 경로</h3><small>· 추가6 p.28~48</small></div>
        <div class="rt-given">오른쪽 그래프의 선 위 숫자는 링크 비용이다. R1 에서 Dijkstra(SPF) 를 돌릴 때</div>
        <div class="rt-lbl">① 확정되는 순서 (R1 다음부터)</div>
        <div class="pr-tablewrap"><table class="pr-table rt-at"><tr>${[...Array(g.n - 1).keys()].map(k => `<th>${k + 2}번째</th>`).join('')}</tr><tr>${order}</tr></table></div>
        <div class="rt-lbl">② R1 의 라우팅 테이블 (바로 이웃이 최단이면 "직접")</div>
        <div class="pr-tablewrap"><table class="pr-table rt-t rt-at"><tr><th>목적지</th><th>Cost</th><th>Next Hop</th></tr>${rows}</table></div>
        ${rtFormSummary(F)}
      </div>
      <div class="rt-left-foot">${rtActions('다음 그래프', `<button type="button" class="pr-btn ghost" onclick="RT.st.step = 0; rtRender()">🪜 단계 넘기기</button>`)}</div>
    </div>
    <div class="rt-pane rt-right">
      ${rtFigFoldBtn()}
      <div class="rt-figwrap${RT.figFold ? ' folded' : ''}">
        <div class="rt-fig">${rtGraphSvg(g, st, shown && j == null)}</div>
      </div>
      ${j != null ? `<div class="rt-steps"><div class="rt-stepbar"><span class="t">${j === 0 ? '초기화' : `${j}단계: R${g.res.steps[j].u + 1} 확정`}</span><span class="sp"></span>
        <button type="button" class="rt-tg" onclick="RT.st.step = Math.max(0, RT.st.step - 1); rtRender()" ${j === 0 ? 'disabled' : ''}>◀ 이전</button>
        <button type="button" class="rt-tg" onclick="RT.st.step = Math.min(RT.st.g.res.steps.length - 1, RT.st.step + 1); rtRender()" ${j === g.res.steps.length - 1 ? 'disabled' : ''}>다음 ▶</button>
        <button type="button" class="rt-tg" onclick="RT.st.step = null; rtRender()">닫기</button></div><div class="pr-answer" style="margin-top:4px;padding:8px 10px">${rtDijkStepHtml(g, j)}</div></div>` : ''}
    </div>
  </div>`;
}

// ── 5. 실전 세트 ──
function rtNewExam(cnt) {
  cnt = cnt || (RT.st && RT.st.cnt) || 10;
  const kinds = [];
  while (kinds.length < cnt) kinds.push(...rtShuffle(RT_EXAM_KINDS));
  RT.st = { cnt, items: kinds.slice(0, cnt).map(k => RT_GEN[k]()), vals: {}, picks: {}, marks: null, graded: false };
}
function rtExamOk(S, i) { const it = S.items[i]; return it.kind === 'choice' ? S.picks[i] === it.ansIdx : !!it.check(S.vals['e' + i]); }
function rtRenderExam() {
  const S = RT.st, g = S.graded;
  S.marks = g ? Object.fromEntries(S.items.map((it, i) => ['e' + i, rtExamOk(S, i)])) : null;
  const score = g ? S.items.filter((it, i) => rtExamOk(S, i)).length : 0;
  const qs = S.items.map((it, i) => {
    const ok = g && rtExamOk(S, i);
    const body = it.kind === 'choice'
      ? `<div class="wq-choices rt-choices" style="margin-top:6px">${it.opts.map((o, k) => `<button type="button" class="wq-choice${S.picks[i] === k ? ' sel' : ''}${g ? (k === it.ansIdx ? ' ok' : S.picks[i] === k ? ' ng' : '') : ''}" ${g ? 'disabled' : ''} onclick="RT.st.picks[${i}] = ${k}; rtRender()"><pre>${k + 1}. ${escHtml(o)}</pre></button>`).join('')}</div>`
      : `<div style="margin-top:6px">${rtInput('e' + i, 'md', '답')}</div>`;
    return `<div class="rt-q"><span class="rt-qn">${i + 1}.</span><small class="pr-chip">${escHtml(it.cat)}</small>${g ? `<span class="rt-mark" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? '⭕' : '❌'}</span>` : ''}
      <div>${it.q}</div>${body}
      ${g ? `<div class="rt-exp pr-answer" style="margin-top:6px">${ok ? '' : `정답: <b class="rt-mono">${escHtml(it.ans)}</b><br>`}${it.exp}</div>` : ''}</div>`;
  }).join('');
  rtMain().innerHTML = `<div class="rt-single rt-exam">
    <div class="rt-head" style="flex:none"><h3>📝 실전 세트 (${S.cnt}문제)</h3><small>· 계산 · 갱신 · 포워딩만 (OX · 용어 없음)</small></div>
    ${g ? `<div class="pr-result ${score === S.cnt ? 'good' : 'bad'}" style="flex:none;margin:0 0 8px;padding:8px 12px"><b>${score} / ${S.cnt}</b> (${Math.round(score / S.cnt * 100)}점)</div>` : ''}
    <div class="rt-left-body">${qs}</div>
    <div class="rt-left-foot"><div class="pr-actions">
      ${g ? '' : '<button type="button" class="pr-btn indigo" onclick="rtCheck()">✅ 채점하기</button>'}
      <button type="button" class="pr-btn rt-nextbtn" onclick="rtNext()">🔁 새 시험지</button>
    </div></div>
  </div>`;
}

const RT_MODES = {
  as: { make: rtNewAs, render: rtRenderAs, check: rtAsCheck, reveal: rtAsRevealDo },
  'rip:net': { make: rtNewRip, render: rtRenderRip, check() { rtFormCheck(rtRipFields(RT.st)); }, reveal() { rtFormReveal(rtRipFields(RT.st)); } },
  'rip:v1': { make: rtNewRip, render: rtRenderRip, check() { rtFormCheck(rtRipFields(RT.st)); }, reveal() { rtFormReveal(rtRipFields(RT.st)); } },
  'rip:ex': { make: rtNewRipEx, render: rtRenderRipEx, check() { rtFormCheck(rtRipExFields(RT.st)); }, reveal() { rtFormReveal(rtRipExFields(RT.st)); } },
  'ospf:cost': { make() { rtStreamMake(RT_COST_KINDS); }, check: rtStreamCheck, reveal() {}, render: rtRenderOspfCost },
  'ospf:path': { make: rtNewPath, render: rtRenderPath, check() { rtFormCheck(rtPathFields(RT.st)); }, reveal() { rtFormReveal(rtPathFields(RT.st)); RT.st.pick = RT.st.best; } },
  'ospf:dijk': { make: rtNewDijk, render: rtRenderDijk, check() { rtFormCheck(rtDijkFields(RT.st)); }, reveal() { rtFormReveal(rtDijkFields(RT.st)); } },
  fwd: { make() { rtStreamMake(['lpmPick']); }, check: rtStreamCheck, reveal() {}, render: rtRenderFwd },
  exam: { make: rtNewExam, render: rtRenderExam, check() { RT.st.graded = true; }, reveal() {} },
};

registerPractice({
  id: 'routing', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🛣️', title: '라우팅 테이블 · 라우팅 프로토콜 연습',
  desc: '다른 AS 까지 포함한 라우팅 표(무작위 연습 기본 + 기출 6회분 그대로), RIP 갱신(무작위 · 강의 예제 · RIPv1), OSPF 비용 · Dijkstra 를 그림과 단계 풀이로 연습하세요',
  mount: rtMount,
  onKey(act, e) {
    if (!RT || act[0] !== 'c') return;
    const i = +act.slice(1) - 1, S = RT.st, k = rtModeKey();
    if (S.stream && S.item.kind === 'choice' && !S.done && i < S.item.opts.length) { e.preventDefault(); rtStreamPick(i); }
    else if (k === 'ospf:path' && i < S.paths.length) { e.preventDefault(); S.pick = i; rtRender(); }
  },
  onEnter(e) {
    if (!RT) return;
    const S = RT.st;
    if (S.stream && S.done) { e.preventDefault(); rtNext(); }
    else if (S.stream && S.item.kind === 'text') { e.preventDefault(); const el = rtMain().querySelector('input'); if (el) el.focus(); }
    else if (RT.view !== 'exam' && !S.stream && (rtAllOk() || S.revealed)) { e.preventDefault(); rtGoNext(); }
  },
});
