// 8_ARP_스위치_헤더.js — quiz_launcher 플러그인: ARP 테이블 · 스위치 테이블 · 패킷 헤더(IP · MAC) 추적 연습
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 ar / AR 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg).
//
// 수업 기준 (쪽 번호: Chapter_6 - part.pptx 는 슬라이드 아래 "6-N", 추가_데이터 흐름.ppt · 추가1_네트워크 모델.ppt 는 "- N -")
//   p.6-52  ARP 는 L2 와 L3 사이(Layer 2.5, 매핑 계층)
//   p.6-53  ARP = IP 로 MAC 을 알아냄. ARP 테이블: LAN 위의 IP 노드(호스트 · 라우터)마다 하나, "some LAN nodes" 의 <IP; MAC; TTL>, TTL 보통 20분
//           → ARP 테이블에는 같은 LAN 노드만 들어간다
//   p.6-54  A 가 B 에게 보낼 때 B 의 MAC 이 표에 없으면 B 의 IP 를 담아 브로드캐스트(FF-FF-FF-FF-FF-FF) 질의, B 가 A 의 MAC 으로 응답,
//           A 가 IP-MAC 짝을 캐시(저장). plug-and-play(관리자 개입 없음)
//           ※ 슬라이드는 "질의한 A 가 저장" 만 말한다. 질의를 받은 B 도 A 를 저장하는지는 슬라이드에 없음 → 한 방향 전송이
//             끼는 문제는 두 해석(아래 arSim 'strict' · 'full')의 답이 같을 때만 묻고, 다르면 "그 전송 전 상태(불포함)" 로 못 박는다.
//   p.6-55~56  ARP 질의 · 응답 그림 (같은 LAN, 상대가 라우터)
//   p.6-57~62  다른 LAN 으로: A 는 첫 홉 라우터 R 의 IP · MAC 을 안다. A 가 만든 프레임 = MAC 출발 A · 목적 R(A 쪽 인터페이스),
//              IP 출발 A · 목적 B. R 이 다시 만든 프레임 = MAC 출발 R(B 쪽 인터페이스) · 목적 B, IP 는 그대로 A → B
//   p.6-66  스타: 스위치 링크마다 따로(충돌 없음) · p.6-72  스위치는 2계층, 호스트에 투명, plug-and-play · self-learning
//   p.6-73  스위치 인터페이스 1~6, A-A' 와 B-B' 동시 전송 · p.6-74  스위치 표 항목 = (MAC, 인터페이스, 시간 기록)
//   p.6-75  self-learning: 프레임을 받으면 보낸 쪽(sender)의 위치 = 들어온 LAN 세그먼트(incoming LAN segment) 를 기록
//           → 허브(1계층, 네트워크 모델 s.30) 뒤의 여러 대는 허브가 꽂힌 같은 포트로 기록된다
//   p.6-76  받으면 1) 들어온 링크 · 보낸 MAC 기록 2) 목적지 MAC 으로 표 조회 3) 있으면: 들어온 세그먼트와 같으면 버림, 아니면 그 포트로
//           없으면 들어온 포트 빼고 모두(플러딩)
//   p.6-77  예제: A → A' 플러딩 후 A' → A 는 포트 1 로만. 표 A 1 · A' 4 · p.6-79 C → I, I → C (여러 스위치도 같은 방식)
//   p.6-81  스위치는 링크 계층(MAC), 라우터는 네트워크 계층(IP) 장비
//   데이터 흐름 s.14  출발지 IP = 최초 송신자, 목적지 IP = 최종 수신자 · s.15  출발지 MAC = 현재 송신자, 목적지 MAC = 다음 수신자
//   데이터 흐름 s.16  라우터를 거칠 때마다 MAC 변경, IP 는 종단 간 유지 · s.18  라우터 셋을 거치는 그림 · s.10 MAC 48비트, 로컬 통신용
//   네트워크 모델 s.30  라우터 3계층 · 스위치 2계층 · 리피터 · 허브 1계층
//   추가4 NAT DHCP p.28  DHCP Offer 의 Router 칸 = 단말의 Default Gateway IP 주소 (게이트웨이 = 자기 LAN 쪽 라우터 인터페이스 IP)
//
// 기출 (정답은 기출분석_기말/정답_대조표.md — 선배 손글씨 답은 쓰지 않음)
//   2018-6 (20점) 라우터 인터페이스 3개 · 허브 LAN 3개 · 모든 컴퓨터 간 교환: ① F 의 ARP = E-e, R3-r3 ② 라우터 E1 ARP = A-a, B-b
//          ③ A → C: 보냄 A, C, a, r1 / 받음 A, C, r2, c ④ 라우터 대신 스위치: a · b 1, c · d 2, e · f 3
//   2019-6 (10점) A - 스위치 - 라우터 - B, 헤더 (② 라우터를 스위치로 바꾸면 MAC 도 A → B 그대로) — 기호(A1IP …) 표기라 ① 탭엔 넣지 않음
//   2020-5 (15점) A - 스위치(1, 2) - 라우터 - B: ① 라우터 인터페이스 1 ARP = A-a ② 스위치 a 1, r1 2 ③ B 가 받음 A, B, r2, b
//   2021-5 (15점) 스위치(A 1 · B 2 · C 3 · 라우터 4), D 는 인터페이스 2 직결, A-D · A-C 만: ① A = C-c, R1-r1 / 라우터 1 = A-a
//          ② a 1, c 3, r1 4 ③ D → A, A 가 받음 D, A, r1, a
//   2024-4 (15점) 스위치1(A · B · C · 라우터 4) · 스위치2(라우터 1 · D 2 · E 3 · F 4), A-D · B-E 만, ③ C → F 한 방향
//          ① A 의 게이트웨이 R1 ② 라우터 인터페이스 1 ARP = A-a, B-b ③ F 가 받음 C, F, r2, f ④ 스위치1 = a 1, b 2, c 3, r1 4 (③ 포함)
//          ※ ② 에 ③ 을 넣을지 지문에 없음(경향분석 8절 확인 12번). 라우터가 C 의 질의를 받고 C 를 저장하는지는 슬라이드에 없으므로
//            ② 는 "③ 전 상태(불포함)" 로 못 박아 A-a, B-b 만 정답. ④ 는 지문대로 포함(어느 해석이든 c 3 이 더해질 뿐 같음)
//   2025-6② (일부) 오른쪽 PC 202.31.20.66 → 왼쪽 위 PC 210.92.10.33, MAC = IP 넷째 자리: 받음 IP 202.31.20.66 → 210.92.10.33, MAC 34 → 33
//          (2025 PDF 학생 답 66 · 65 는 첫 구간 MAC — 실수 안내에 넣음). 중간 경로는 6① 라우팅 표 문제라 ② 탭 예제는 첫 · 마지막 구간만
//   OX: 2018① ARP = MAC→IP (X) · 2019③ ARP 는 MAC 알고 IP 모를 때 (X) · 2019⑦ 스위치 표는 목적지 주소로 (X) · 2020⑥ 스위치여도 충돌 (X)
//       2020⑧ 다른 서브넷 두 PC MAC 같아도 됨 (O, 추론 근거 s.10 · s.16) · 2025⑬ ARP 는 링크 · 네트워크 계층 사이 (O)
//
// 슬라이드에 없어 넣지 않은 것: 받은 쪽이 질의자를 저장(위 'full' 해석은 애매함 검사에만 씀) · ARP 표 TTL 만료로 지워지는 시점 계산 ·
//   스위치 표 TTL · VLAN(범위 밖) · 프록시 ARP · 같은 IP 대역 판정(서브넷 마스크로 같은 LAN 인지 고르기 — 그림의 LAN 으로만 판단)
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 검사 tools/cn-arp-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   토폴로지 T = { lans: [{ k(라우터 인터페이스 번호), net('E1'), kind('switch' | 'hub' | 'direct'), sw('스위치1' | null), hosts: ['A', …], port: { A: 1, …, R: 4 } }] }
//   노드 이름: 컴퓨터 'A'(IP A · MAC a), 라우터 인터페이스 'R1'(IP R1 · MAC r1)
//   arMac(n) · arLanOf(T, n) · arGw(T, h)
//   arSim(T, list, model)      list = [{ a, b, two }] 차례대로 (two = 송·수신, 아니면 a → b 한 방향)
//                              model 'strict' = 질의한 쪽만 저장 · 데이터 프레임만 스위치 학습(슬라이드 그대로)
//                              model 'full'   = 질의 받은 쪽도 저장 · ARP 질의 · 응답 프레임도 스위치가 학습
//                              → { arp: { 노드: { IP노드: MAC } }, sw: { LAN번호: { MAC: 포트 } } }
//   arAnsArp(T, list, n) · arAnsSw(T, list, L) · arAnsSwap(T, list) · arAnsHdr(T, a, b, at)
//   arAmbig(T, list, q)        두 해석의 답이 다르면 true (그 질문은 '불포함' 으로 낸다)
//   arSetGrade(kind, rows, c)  ARP · 스위치 표 채점(순서 무관, 빈 행 무시) → { marks[], whys[], miss[], nOk, nAll }
//   arHdrCheck(field, raw, c)  헤더 칸 채점 + 실수 안내 → { ok, why }
//   arChainNew(opt) · arChainRows(ch, dir) · arChainCheck(field, raw, c)      ② 탭 (여러 라우터, 주소 = 숫자, MAC = IP 넷째 자리)
//   arLearnRun(sw, frames) · arLearnActCheck(raw, c)                          ③ 탭 (스위치 자가 학습 · 플러딩 · 버림)
// ════════════════════════════════════════════════════════
const AR_LETTERS = 'ABCDEFGHIJ';
function arMac(n) { return String(n).toLowerCase(); }
function arIsRouter(n) { return /^R\d$/.test(n); }
function arLanOf(T, n) {
  if (arIsRouter(n)) return T.lans.findIndex(l => l.k === +n.slice(1));
  return T.lans.findIndex(l => l.hosts.indexOf(n) >= 0);
}
function arGw(T, h) { return 'R' + T.lans[arLanOf(T, h)].k; }
function arPortOf(T, L, n) { const l = T.lans[L]; return l.kind === 'switch' ? l.port[arIsRouter(n) ? 'R' : n] : null; }
function arHosts(T) { return [].concat(...T.lans.map(l => l.hosts)); }
// 모든 컴퓨터 간 송·수신 (2018 형)
function arAllPairs(T) { const h = arHosts(T), out = []; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) out.push({ a: h[i], b: h[j], two: true }); return out; }

function arSim(T, list, model) {
  const arp = {}, sw = {};
  const learn = (L, n) => { const p = arPortOf(T, L, n); if (p == null) return; (sw[L] = sw[L] || {})[arMac(n)] = p; };
  const hop = (L, x, y) => {
    const tx = arp[x] = arp[x] || {};
    if (!(y in tx)) {
      tx[y] = arMac(y);                                   // 질의한 쪽이 저장 (p.6-54)
      if (model === 'full') { learn(L, x); const ty = arp[y] = arp[y] || {}; ty[x] = arMac(x); learn(L, y); }
    }
    learn(L, x);                                          // 데이터 프레임: 출발지 MAC 학습 (p.6-75)
  };
  const send = (x, y) => {
    const Lx = arLanOf(T, x), Ly = arLanOf(T, y);
    if (Lx === Ly) hop(Lx, x, y);
    else { hop(Lx, x, 'R' + T.lans[Lx].k); hop(Ly, 'R' + T.lans[Ly].k, y); }
  };
  (list || []).forEach(c => { send(c.a, c.b); if (c.two) send(c.b, c.a); });
  return { arp, sw };
}
const arSortPairs = a => a.slice().sort((x, y) => (String(x[0]) + '|' + x[1]).localeCompare(String(y[0]) + '|' + y[1]));
function arAnsArp(T, list, n, model) { const t = arSim(T, list, model || 'strict').arp[n] || {}; return arSortPairs(Object.keys(t).map(ip => [ip, t[ip]])); }
function arAnsSw(T, list, L, model) { const t = arSim(T, list, model || 'strict').sw[L] || {}; return arSortPairs(Object.keys(t).map(m => [m, t[m]])); }
// 라우터 대신 스위치 (2018-6④): 포트 k = 라우터 인터페이스 k 자리. 모두 같은 LAN 이 되어 출발지 MAC 만 학습
function arAnsSwap(T, list) {
  const t = {};
  (list || []).forEach(c => { t[arMac(c.a)] = T.lans[arLanOf(T, c.a)].k; if (c.two) t[arMac(c.b)] = T.lans[arLanOf(T, c.b)].k; });
  return arSortPairs(Object.keys(t).map(m => [m, t[m]]));
}
// at 'sent' = 보낸 쪽이 처음 내보낸 프레임, 'recv' = 받는 쪽에 마지막으로 도착한 프레임
function arAnsHdr(T, a, b, at, swap) {
  const La = arLanOf(T, a), Lb = arLanOf(T, b), same = swap || La === Lb;
  if (same) return { sip: a, dip: b, smac: arMac(a), dmac: arMac(b) };
  return at === 'sent' ? { sip: a, dip: b, smac: arMac(a), dmac: 'r' + T.lans[La].k } : { sip: a, dip: b, smac: 'r' + T.lans[Lb].k, dmac: arMac(b) };
}
function arAmbig(T, list, q) {
  if (q.t === 'arp') return JSON.stringify(arAnsArp(T, list, q.n, 'strict')) !== JSON.stringify(arAnsArp(T, list, q.n, 'full'));
  if (q.t === 'sw') return JSON.stringify(arAnsSw(T, list, q.L, 'strict')) !== JSON.stringify(arAnsSw(T, list, q.L, 'full'));
  return false;
}
// 질문 q 에 쓰는 통신 목록 (q.inc = 한 방향 전송 포함)
function arListFor(c, q) { return c.one && q.inc ? c.comms.concat([{ a: c.one.a, b: c.one.b, two: false }]) : c.comms; }

// ── 입력 해석 ──
// 'A' · 'a' → 'A', 'R1' · 'r1' · 'Router1' · '라우터1' → 'R1' (칸이 IP 인지 MAC 인지 정하므로 대소문자는 보지 않는다)
function arNodeOf(raw) {
  const t = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').toLowerCase().replace(/^(router|라우터)/, 'r').replace(/(인터페이스)/, '');
  if (/^[a-j]$/.test(t)) return t.toUpperCase();
  const m = t.match(/^r(\d)$/); if (m) return 'R' + m[1];
  return null;
}
function arPortOfRaw(raw) {
  const t = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').toLowerCase().replace(/^(포트|port|p|인터페이스)/, '').replace(/번$/, '');
  return /^\d+$/.test(t) ? +t : null;
}
const arBlank = s => String(s == null ? '' : s).trim() === '';
function arHas(T, n) { return !!n && arLanOf(T, n) >= 0; }

// ── 표 채점 (ARP · 스위치) ──
// rows = [[칸1, 칸2], …], c = { kind: 'arp' | 'sw' | 'swap', T, exp: [[a, b]], owner(arp: 노드), L(sw: LAN 번호), talked: 통신 목록(포함 여부 반영), oneSkip: 뺀 한 방향 전송 }
function arSetGrade(rows, c) {
  const T = c.T, exp = c.exp.map(e => [String(e[0]), String(e[1])]), used = new Set(), marks = [], whys = [];
  const keyOf = c.kind === 'arp' ? (r => arNodeOf(r[0])) : (r => { const n = arNodeOf(r[0]); return n ? arMac(n) : null; });
  rows.forEach((r, i) => {
    if (arBlank(r[0]) && arBlank(r[1])) { marks[i] = null; whys[i] = ''; return; }
    const res = c.kind === 'arp' ? arArpRow(r, c, exp, used) : arSwRow(r, c, exp, used);
    marks[i] = res.ok; whys[i] = res.why;
    if (res.ok) used.add(keyOf(r));
  });
  const miss = exp.filter(e => !used.has(c.kind === 'arp' ? e[0] : e[0])).map(e => arMissHint(e, c));
  const nOk = marks.filter(m => m === true).length, nBad = marks.filter(m => m === false).length;
  return { marks, whys, miss, nOk, nAll: exp.length + nBad };
}
function arArpRow(r, c, exp, used) {
  const T = c.T, O = c.owner, ip = arNodeOf(r[0]), mac = arNodeOf(r[1]);
  if (arBlank(r[0])) return { ok: false, why: 'IP 칸이 비었어요 — 한 줄에 IP 와 MAC 을 짝으로 적어요.' };
  if (!ip) return { ok: false, why: `'${String(r[0]).trim()}' 는 그림에 없는 이름이에요 — IP 칸에는 A · R1 처럼 적어요.` };
  if (arBlank(r[1])) return { ok: false, why: `MAC 칸이 비었어요 — ARP 테이블은 IP 와 MAC 의 짝이에요 (p.6-53).` };
  if (!arHas(T, ip)) return { ok: false, why: `'${String(r[0]).trim()}' 는 그림에 없는 이름이에요 — IP 칸에는 A · R1 처럼 적어요.` };
  if (!mac || !arHas(T, mac)) return { ok: false, why: `'${String(r[1]).trim()}' 는 그림에 없는 MAC 이에요.` };
  if (used.has(ip)) return { ok: false, why: `${ip} 를 두 번 적었어요.` };
  const LO = arLanOf(T, O), Li = arLanOf(T, ip), lanName = T.lans[LO].net;
  if (ip === O) return { ok: false, why: '자기 자신은 ARP 테이블에 넣지 않아요 — 상대의 MAC 을 묻고 저장하는 표예요 (p.6-54).' };
  const e = exp.find(x => x[0] === ip);
  if (e) {
    if (arMac(mac) === e[1]) return { ok: true, why: '' };
    if (arIsRouter(ip)) return { ok: false, why: `게이트웨이 ${ip} 의 짝은 같은 인터페이스의 MAC ${e[1]} 이에요.` };
    if (arIsRouter(mac)) return { ok: false, why: `${ip} 는 같은 LAN 이라 바로 보내요 — 짝은 ${ip} 자신의 MAC ${e[1]} 이에요 (라우터 MAC 이 아님).` };
    return { ok: false, why: `IP ${ip} 와 짝인 MAC 은 ${e[1]} 이에요 (IP 대문자 · MAC 소문자 짝).` };
  }
  if (Li !== LO) {
    const gw = arIsRouter(O) ? null : arGw(T, O);
    if (arIsRouter(ip)) return { ok: false, why: `${ip} 는 다른 LAN(${T.lans[Li].net}) 쪽 라우터 인터페이스예요 — ${arIsRouter(O) ? '한 인터페이스의 표엔 그 LAN 노드만' : `이 컴퓨터의 게이트웨이는 같은 LAN 쪽 ${gw}`} (p.6-53, 6-57).` };
    if (mac && arIsRouter(mac)) return { ok: false, why: `${ip} 는 다른 LAN 이라 ARP 테이블에 없어요 — 다른 LAN 으로 보낼 때는 IP 는 ${ip} 그대로 두고 MAC 만 게이트웨이(${arMac(gw || mac)})로 보내요. 표에 남는 것은 게이트웨이 짝이에요 (p.6-58).` };
    return { ok: false, why: arIsRouter(O)
      ? `${ip} 는 ${T.lans[Li].net} 쪽 컴퓨터예요 — 라우터 인터페이스 ${O.slice(1)} 의 ARP 테이블엔 ${lanName} 의 노드만 들어가요 (p.6-53).`
      : `${ip} 는 다른 LAN(${T.lans[Li].net}) 이라 ARP 로 묻지 않아요 — ARP 테이블엔 같은 LAN 노드만 (p.6-53, 6-57).` };
  }
  if (c.oneSkip && (c.oneSkip.a === ip || c.oneSkip.b === ip)) return { ok: false, why: `문제 조건이 '${c.oneSkip.a} → ${c.oneSkip.b} 전송 전 상태(불포함)' 예요 — 그 전송으로 생길 항목은 빼요.` };
  return { ok: false, why: `${ip} 와는 주고받은 적이 없어요 — ARP 는 보낼 일이 생길 때 물어서 저장해요 (p.6-54).` };
}
function arSwRow(r, c, exp, used) {
  const T = c.T, n = arNodeOf(r[0]), p = arPortOfRaw(r[1]);
  if (arBlank(r[0])) return { ok: false, why: 'MAC 칸이 비었어요 — 스위치 테이블은 MAC 과 포트의 짝이에요 (p.6-74).' };
  if (!arHas(T, n)) return { ok: false, why: `'${String(r[0]).trim()}' 는 그림에 없는 MAC 이에요.` };
  const m = arMac(n);
  if (used.has(m)) return { ok: false, why: `${m} 을 두 번 적었어요.` };
  if (arBlank(r[1])) return { ok: false, why: `${m} 의 포트가 비었어요.` };
  if (p == null) return { ok: false, why: '포트는 숫자로 적어요.' };
  const e = exp.find(x => x[0] === m);
  if (e) {
    if (+e[1] === p) return { ok: true, why: '' };
    if (c.kind === 'swap' && T.lans[arLanOf(T, n)].kind === 'hub') return { ok: false, why: `${m} 은 허브 뒤에 있어요 — 허브(1계층)는 그대로 전달하므로 허브가 꽂힌 포트 ${e[1]} 로 들어온 것으로 기록돼요 (p.6-75 incoming LAN segment).` };
    return { ok: false, why: `${m} 의 프레임은 포트 ${e[1]} 로 들어와요 — 스위치는 들어온 포트를 기록해요 (p.6-75).` };
  }
  if (c.kind === 'swap') return { ok: false, why: `${n} 는 주고받은 적이 없어 학습되지 않았어요 (출발지 MAC 학습, p.6-75).` };
  const L = c.L, Ln = arLanOf(T, n);
  if (Ln !== L) return { ok: false, why: arIsRouter(n)
    ? `${m} 은 다른 LAN 쪽 라우터 인터페이스예요 — 이 스위치에 붙은 것은 ${'r' + T.lans[L].k} 쪽이에요.`
    : `${m} 은 다른 LAN 의 MAC 이에요 — 라우터를 지나면 출발지 MAC 이 라우터 인터페이스(${'r' + T.lans[L].k})로 바뀌어 들어오므로 ${m} 은 이 스위치에 안 보여요 (s.16, p.6-60).` };
  if (c.oneSkip && (c.oneSkip.a === n || arLanOf(T, c.oneSkip.a) === L)) return { ok: false, why: `문제 조건이 '${c.oneSkip.a} → ${c.oneSkip.b} 전송 전 상태(불포함)' 예요 — 그 전송으로 배운 항목은 빼요.` };
  return { ok: false, why: `${arIsRouter(n) ? `라우터 인터페이스 ${n.slice(1)} 는 이 LAN 으로 프레임을 보낸 적이 없어요` : `${n} 는 프레임을 보낸 적이 없어요`} — 스위치는 보낸 쪽(출발지) MAC 만 배워요 (p.6-75).` };
}
function arMissHint(e, c) {
  const T = c.T;
  if (c.kind === 'arp') {
    const ip = e[0];
    if (arIsRouter(ip)) return '다른 LAN 과 주고받았으니 게이트웨이(자기 LAN 쪽 라우터 인터페이스) 항목이 있어야 해요 (p.6-57~58).';
    if (arIsRouter(c.owner)) return '라우터를 거쳐 주고받은 이 LAN 의 컴퓨터가 빠졌어요 — 라우터도 마지막 구간에서 그 컴퓨터의 MAC 을 물어요 (p.6-53, 6-60).';
    return '같은 LAN 에서 주고받은 상대가 빠졌어요 (p.6-54).';
  }
  const n = e[0];
  if (/^r\d$/.test(n)) return '라우터 인터페이스도 이 스위치로 프레임을 보냈어요(다른 LAN 에서 온 것) — 라우터가 꽂힌 포트로 학습돼요 (p.6-75).';
  return '이 스위치로 프레임을 보낸 컴퓨터가 빠졌어요 (출발지 MAC 학습, p.6-75).';
}

// ── 헤더 칸 채점 ──  field = 'sip' | 'dip' | 'smac' | 'dmac', c = { T, a, b, at, swap }
const AR_HDR_NAME = { sip: 'Source IP', dip: 'Destination IP', smac: 'Source MAC', dmac: 'Destination MAC' };
const AR_HDR_SHORT = { sip: '출발지 IP', dip: '목적지 IP', smac: '출발지 MAC', dmac: '목적지 MAC' };
function arHdrCheck(field, raw, c) {
  if (arBlank(raw)) return { ok: false, why: '빈칸이에요.' };
  const T = c.T, want = arAnsHdr(T, c.a, c.b, c.at, c.swap), v = arNodeOf(raw);
  if (!arHas(T, v)) return { ok: false, why: `'${String(raw).trim()}' 는 그림에 없는 이름이에요.` };
  const isIp = field === 'sip' || field === 'dip', got = isIp ? v : arMac(v);
  if (got === want[field]) return { ok: true, why: '' };
  const La = arLanOf(T, c.a), Lb = arLanOf(T, c.b), remote = !c.swap && La !== Lb;
  if (isIp) {
    if (arIsRouter(v)) return { ok: false, why: field === 'sip'
      ? `IP 주소는 라우터를 지나도 바뀌지 않아요 — 출발지 IP 는 처음 보낸 ${c.a} (s.14, s.16).`
      : `목적지 IP 는 최종 수신자 ${c.b} 예요 — 라우터를 거쳐도 그대로 (s.14, p.6-58).` };
    if ((field === 'sip' && v === c.b) || (field === 'dip' && v === c.a)) return { ok: false, why: `출발지와 목적지를 바꿔 적었어요 — ${c.a} 가 ${c.b} 에게 보내요.` };
    return { ok: false, why: field === 'sip' ? `출발지 IP = 최초 송신자 ${c.a} (s.14).` : `목적지 IP = 최종 수신자 ${c.b} (s.14).` };
  }
  if ((field === 'smac' && got === arMac(c.b) && want.dmac === arMac(c.b)) || (field === 'dmac' && got === arMac(c.a) && want.smac === arMac(c.a)))
    return { ok: false, why: '출발지와 목적지 MAC 을 바꿔 적었어요.' };
  if (remote && field === 'dmac' && c.at === 'sent' && got === arMac(c.b))
    return { ok: false, why: `${c.b} 는 다른 LAN 이라 첫 프레임의 목적지 MAC 은 게이트웨이 ${want.dmac} 예요 — IP 만 ${c.b} (p.6-58, s.15 '다음 수신자').` };
  if (remote && field === 'smac' && c.at === 'recv' && got === arMac(c.a))
    return { ok: false, why: `라우터를 지나면 출발지 MAC 은 지금 보내는 장치 = ${c.b} 쪽 라우터 인터페이스 ${want.smac} 로 바뀌어요 (s.16, p.6-60).` };
  if (remote && /^r\d$/.test(got)) return { ok: false, why: `라우터의 다른 쪽 인터페이스예요 — ${c.at === 'sent' ? `${c.a} 가 있는 LAN` : `${c.b} 가 있는 LAN`} 에 붙은 인터페이스 ${want[field]} 이 맞아요.` };
  if (!remote && /^r\d$/.test(got)) return { ok: false, why: `${c.a} 와 ${c.b} 는 같은 LAN 이라 라우터를 거치지 않아요 — MAC 도 ${want.smac} → ${want.dmac} 그대로 (p.6-54).` };
  if (remote && field === 'smac' && c.at === 'sent') return { ok: false, why: `첫 프레임의 출발지 MAC 은 보내는 ${c.a} 자신의 ${want.smac} (s.15 '현재 송신자').` };
  if (remote && field === 'dmac' && c.at === 'recv') return { ok: false, why: `마지막 구간의 목적지 MAC 은 받는 ${c.b} 의 ${want.dmac} (s.15 '다음 수신자').` };
  return { ok: false, why: `${AR_HDR_NAME[field]} 는 ${want[field]} 예요.` };
}

// ════════════════════════════════════════════════════════
//  기출 (토폴로지 · 통신 · 질문) — 정답 대조표와 같은 답이 나오는지 check/ar-check.js 가 확인
//  질문 q: { t: 'gw', h } · { t: 'arp', n, inc } · { t: 'sw', L, inc } · { t: 'swap' } · { t: 'hdr', a, b, at: ['sent'] | ['recv'] | ['sent', 'recv'] }
// ════════════════════════════════════════════════════════
const AR_EXAMS = [
  { tag: '2018 기말 6번', all: true,
    T: { lans: [{ k: 1, net: 'E1', kind: 'hub', sw: null, hosts: ['A', 'B'], port: {} }, { k: 2, net: 'E2', kind: 'hub', sw: null, hosts: ['C', 'D'], port: {} }, { k: 3, net: 'E3', kind: 'hub', sw: null, hosts: ['E', 'F'], port: {} }] },
    one: null,
    qs: [{ t: 'arp', n: 'F' }, { t: 'arp', n: 'R1' }, { t: 'hdr', a: 'A', b: 'C', at: ['sent', 'recv'] }, { t: 'swap' }] },
  { tag: '2020 기말 5번', all: false, comms: [{ a: 'A', b: 'B', two: true }],
    T: { lans: [{ k: 1, net: 'E1', kind: 'switch', sw: '스위치', hosts: ['A'], port: { A: 1, R: 2 } }, { k: 2, net: 'E2', kind: 'direct', sw: null, hosts: ['B'], port: {} }] },
    one: null,
    qs: [{ t: 'arp', n: 'R1' }, { t: 'sw', L: 0 }, { t: 'hdr', a: 'A', b: 'B', at: ['recv'] }] },
  { tag: '2021 기말 5번', all: false, comms: [{ a: 'A', b: 'D', two: true }, { a: 'A', b: 'C', two: true }],
    T: { lans: [{ k: 1, net: 'E1', kind: 'switch', sw: '스위치', hosts: ['A', 'B', 'C'], port: { A: 1, B: 2, C: 3, R: 4 } }, { k: 2, net: 'E2', kind: 'direct', sw: null, hosts: ['D'], port: {} }] },
    one: null,
    qs: [{ t: 'arp', n: 'A' }, { t: 'arp', n: 'R1' }, { t: 'sw', L: 0 }, { t: 'hdr', a: 'D', b: 'A', at: ['recv'] }] },
  { tag: '2024 기말 4번', all: false, comms: [{ a: 'A', b: 'D', two: true }, { a: 'B', b: 'E', two: true }],
    T: { lans: [{ k: 1, net: 'E1', kind: 'switch', sw: '스위치1', hosts: ['A', 'B', 'C'], port: { A: 1, B: 2, C: 3, R: 4 } }, { k: 2, net: 'E2', kind: 'switch', sw: '스위치2', hosts: ['D', 'E', 'F'], port: { R: 1, D: 2, E: 3, F: 4 } }] },
    one: { a: 'C', b: 'F' },
    qs: [{ t: 'gw', h: 'A' }, { t: 'arp', n: 'R1', inc: false }, { t: 'hdr', a: 'C', b: 'F', at: ['recv'] }, { t: 'sw', L: 0, inc: true }] },
];
function arCaseComms(c) { return c.all ? arAllPairs(c.T) : c.comms; }

// ════════════════════════════════════════════════════════
//  ① 무작위 기출형 만들기
// ════════════════════════════════════════════════════════
function arPick(a) { return a[prRand(0, a.length - 1)]; }
function arShuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = prRand(0, i); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
const AR_ROWS_ARP = 4, AR_ROWS_SW = 6;
function arNewTopo() {
  const hubFam = Math.random() < 0.18, nL = hubFam ? 3 : (Math.random() < 0.3 ? 3 : 2);
  let kinds;
  for (;;) {
    kinds = Array.from({ length: nL }, () => hubFam ? 'hub' : arPick(['switch', 'switch', 'switch', 'hub', 'direct']));
    if (hubFam || kinds.includes('switch')) break;
  }
  let li = 0, nSw = kinds.filter(k => k === 'switch').length, swi = 0;
  const lans = kinds.map((kind, i) => {
    const n = kind === 'direct' ? 1 : kind === 'hub' ? 2 : prRand(nL === 3 ? 1 : 2, 3);
    const hosts = AR_LETTERS.slice(li, li + n).split(''); li += n;
    const port = {};
    if (kind === 'switch') {
      const rFirst = Math.random() < 0.4;
      hosts.forEach((h, j) => { port[h] = rFirst ? j + 2 : j + 1; });
      port.R = rFirst ? 1 : n + 1;
      swi++;
    }
    return { k: i + 1, net: 'E' + (i + 1), kind, sw: kind === 'switch' ? (nSw > 1 ? '스위치' + swi : '스위치') : null, hosts, port };
  });
  return { lans, hubFam };
}
function arNewCase() {
  for (let t = 0; t < 400; t++) {
    const tp = arNewTopo(), T = { lans: tp.lans }, hs = arHosts(T);
    const all = tp.hubFam ? Math.random() < 0.7 : (hs.length <= 6 && Math.random() < 0.2);
    let comms = [];
    if (all) comms = arAllPairs(T);
    else {
      const pairs = arShuffle(arAllPairs(T)), want = prRand(2, Math.min(3, pairs.length - 1));
      comms = pairs.slice(0, want);
      if (!comms.some(c => arLanOf(T, c.a) !== arLanOf(T, c.b))) continue;
      const busy = new Set([].concat(...comms.map(c => [c.a, c.b])));
      if (busy.size === hs.length) continue;                       // 통신 안 한 컴퓨터가 하나는 있게
    }
    comms = comms.map(c => Math.random() < 0.5 ? c : { a: c.b, b: c.a, two: true });
    // 한 방향 전송 (헤더 문제) — 새 짝이면 표 질문에 포함/불포함을 밝힌다
    let one = null, hq;
    const fresh = all ? [] : arAllPairs(T).filter(p => !comms.some(c => (c.a === p.a && c.b === p.b) || (c.a === p.b && c.b === p.a)));
    if (fresh.length && Math.random() < 0.6) {
      const cross = fresh.filter(p => arLanOf(T, p.a) !== arLanOf(T, p.b)), p = arPick(cross.length && Math.random() < 0.8 ? cross : fresh);
      one = Math.random() < 0.5 ? { a: p.a, b: p.b } : { a: p.b, b: p.a };
      hq = { t: 'hdr', a: one.a, b: one.b, at: arPick([['recv'], ['recv'], ['sent'], ['sent', 'recv']]) };
    } else {
      const c = arPick(comms.filter(x => arLanOf(T, x.a) !== arLanOf(T, x.b)).concat(comms)), rev = Math.random() < 0.5;
      hq = { t: 'hdr', a: rev ? c.b : c.a, b: rev ? c.a : c.b, at: arPick([['recv'], ['recv'], ['sent'], ['sent', 'recv']]) };
    }
    const cs = { T, all, comms, one, qs: [] };
    const incFor = q => { if (!one) return undefined; q.inc = Math.random() < 0.5; if (q.inc && arAmbig(T, arListFor(cs, q), q)) q.inc = false; return q; };
    const nonEmpty = q => (q.t === 'arp' ? arAnsArp(T, arListFor(cs, q), q.n) : q.t === 'sw' ? arAnsSw(T, arListFor(cs, q), q.L) : [1]).length > 0;
    // 질문 ① 게이트웨이 또는 컴퓨터의 ARP
    let q1;
    if (Math.random() < 0.25) q1 = { t: 'gw', h: arPick(hs.filter(h => T.lans[arLanOf(T, h)].kind !== 'direct').concat(hs)) };
    else {
      const cand = arShuffle(hs).map(h => incFor({ t: 'arp', n: h }) || { t: 'arp', n: h }).filter(q => nonEmpty(q));
      const rich = cand.filter(q => arAnsArp(T, arListFor(cs, q), q.n).some(e => arIsRouter(e[0])) && arAnsArp(T, arListFor(cs, q), q.n).length >= 2);
      q1 = rich[0] || cand[0];
    }
    // 질문 ② 라우터 인터페이스 ARP
    const q2 = arShuffle(T.lans.map(l => 'R' + l.k)).map(n => incFor({ t: 'arp', n }) || { t: 'arp', n }).filter(nonEmpty)[0];
    // 질문 ④ 스위치 테이블 (허브만이면 '라우터 대신 스위치')
    let q4;
    if (tp.hubFam) q4 = { t: 'swap' };
    else q4 = arShuffle(T.lans.map((l, i) => i).filter(i => T.lans[i].kind === 'switch')).map(L => incFor({ t: 'sw', L }) || { t: 'sw', L }).filter(nonEmpty)[0];
    if (!q1 || !q2 || !q4) continue;
    if (q4.t === 'swap' && arAnsSwap(T, comms).length > AR_ROWS_SW) continue;
    if (q4.t === 'sw' && arAnsSw(T, arListFor(cs, q4), q4.L).length > AR_ROWS_SW) continue;
    if ([q1, q2].some(q => q.t === 'arp' && arAnsArp(T, arListFor(cs, q), q.n).length > AR_ROWS_ARP)) continue;
    cs.qs = [q1, q2, hq, q4];
    return cs;
  }
  return JSON.parse(JSON.stringify(AR_EXAMS[3]));
}

// ════════════════════════════════════════════════════════
//  ② 헤더 추적 (여러 라우터) — 주소는 숫자, MAC = IP 넷째 자리 (2025-6② 조건)
//   ch = { nodes: [{ nm, ifs: [IP…] }], links: [{ net, l: IP(왼쪽 장치), r: IP(오른쪽 장치), sw }] , gap(가운데 생략) }
//   왼쪽 PC = nodes[0], 오른쪽 PC = nodes[last]. link i 는 nodes[i] 의 오른쪽 IP 와 nodes[i+1] 의 왼쪽 IP 를 잇는다
// ════════════════════════════════════════════════════════
const AR_PFX = ['202.31.20', '210.92.10', '192.168.10', '200.10.10', '150.10.10'];
function arOct4(ip) { return String(ip).split('.').pop(); }
function arChainNew() {
  const k = prRand(1, 3), nLink = k + 1, blocks = arShuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, nLink);
  const pA = arPick(AR_PFX), pB = Math.random() < 0.5 ? pA : arPick(AR_PFX.filter(p => p !== pA));
  const links = blocks.map((b, i) => {
    const pf = i === nLink - 1 ? pB : pA, base = b * 32, lo = Math.random() < 0.5;
    return { net: `${pf}.${base}/27`, l: `${pf}.${base + (lo ? 1 : 2)}`, r: `${pf}.${base + (lo ? 2 : 1)}`, sw: (i === 0 || i === nLink - 1) && Math.random() < 0.3 };
  });
  const rnames = arShuffle([1, 2, 3, 4, 5, 6]).slice(0, k).map(n => 'Router' + n);
  const nodes = [{ nm: 'PC1', pc: true }].concat(rnames.map(n => ({ nm: n }))).concat([{ nm: 'PC2', pc: true }]);
  return { nodes, links, gap: false };
}
// 2025-6② 예제: 가운데 경로는 6① 라우팅 표 문제(LOCAL_PREF)라 생략하고 첫 · 마지막 구간만 묻는다
const AR_CHAIN_2025 = { tag: '2025 기말 6번 ②', gap: true, dir: 'rl',
  nodes: [{ nm: '왼쪽 위 PC', pc: true }, { nm: 'Router1' }, { nm: 'Router3' }, { nm: '오른쪽 PC', pc: true }],
  links: [{ net: '210.92.10.32/27', l: '210.92.10.33', r: '210.92.10.34' }, { net: '(라우팅 표대로 여러 라우터)', l: '', r: '', hidden: true }, { net: '202.31.20.64/27', l: '202.31.20.65', r: '202.31.20.66' }] };
// dir 'lr' = 왼쪽 PC → 오른쪽 PC, 'rl' = 반대. → 구간마다 { i, from, to, sip, dip, smac, dmac, net, sw }
function arChainRows(ch, dir) {
  const L = ch.links, n = L.length, src = dir === 'rl' ? L[n - 1].r : L[0].l, dst = dir === 'rl' ? L[0].l : L[n - 1].r;
  const order = dir === 'rl' ? L.map((x, i) => i).reverse() : L.map((x, i) => i);
  return order.filter(i => !L[i].hidden).map(i => {
    const lk = L[i], from = dir === 'rl' ? lk.r : lk.l, to = dir === 'rl' ? lk.l : lk.r;
    const fromNode = ch.nodes[dir === 'rl' ? i + 1 : i].nm, toNode = ch.nodes[dir === 'rl' ? i : i + 1].nm;
    return { i, from, to, fromNode, toNode, net: lk.net, sw: !!lk.sw, sip: src, dip: dst, smac: arOct4(from), dmac: arOct4(to) };
  });
}
function arChainAllIps(ch) { return [].concat(...ch.links.filter(l => !l.hidden).map(l => [l.l, l.r])); }
// c = { row, rows(이 문제 구간 전부), ch }
function arChainCheck(field, raw, c) {
  const t = String(raw == null ? '' : raw).trim().replace(/\s+/g, '');
  if (!t) return { ok: false, why: '빈칸이에요.' };
  const r = c.row, want = r[field], isIp = field === 'sip' || field === 'dip';
  if (isIp) {
    if (t === want) return { ok: true, why: '' };
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(t)) return { ok: false, why: /^\d+$/.test(t) ? 'IP 칸에는 네 자리 전체(예: 202.31.20.66)를 적어요.' : 'IP 주소 형식(예: 202.31.20.66)으로 적어요.' };
    if ((field === 'sip' && t === r.dip) || (field === 'dip' && t === r.sip)) return { ok: false, why: '출발지와 목적지 IP 를 바꿔 적었어요.' };
    if (field === 'sip' && (t === r.from)) return { ok: false, why: `IP 는 라우터를 지나도 그대로예요 — 이 구간을 보내는 ${r.fromNode} 가 아니라 처음 보낸 PC 의 ${want} (s.14, s.16).` };
    if (field === 'dip' && (t === r.to)) return { ok: false, why: `목적지 IP 는 다음 장치(${r.toNode})가 아니라 최종 수신 PC 의 ${want} (s.14, p.6-58).` };
    if (arChainAllIps(c.ch).indexOf(t) >= 0) return { ok: false, why: `라우터 주소예요 — IP 는 끝까지 ${field === 'sip' ? '처음 보낸 PC' : '최종 수신 PC'} 그대로 (s.16).` };
    return { ok: false, why: `${AR_HDR_NAME[field]} 는 ${want} 예요.` };
  }
  if (t === want) return { ok: true, why: '' };
  if (/^\d+\.\d+\.\d+\.\d+$/.test(t)) return { ok: false, why: `MAC 칸은 문제 조건대로 IP 넷째 자리 숫자만 적어요 (예: ${t} → ${arOct4(t)}).` };
  const first = c.rows[0], last = c.rows[c.rows.length - 1];
  if ((field === 'smac' && t === r.dmac) || (field === 'dmac' && t === r.smac)) return { ok: false, why: '출발지와 목적지 MAC 을 바꿔 적었어요.' };
  if (field === 'smac' && r !== first && t === first.smac) return { ok: false, why: `처음 보낸 PC 의 MAC(${first.smac}) 이에요 — MAC 은 구간마다 바뀌어 이 구간을 보내는 ${r.fromNode} 의 ${want} 예요 (s.15~16, p.6-60).` };
  if (field === 'dmac' && r !== last && t === last.dmac) return { ok: false, why: `최종 수신 PC 의 MAC(${last.dmac}) 이에요 — 이 구간의 목적지 MAC 은 다음 장치 ${r.toNode} 의 ${want} (s.15 '다음 수신자', p.6-58).` };
  if (field === 'dmac' && r !== first && t === first.dmac) return { ok: false, why: `첫 구간의 목적지 MAC(${first.dmac}, ${first.toNode}) 이에요 — 이 구간의 목적지 MAC 은 ${r.toNode} 의 ${want} (s.15~16).` };
  const other = c.rows.find(x => x !== r && (x.smac === t || x.dmac === t));
  if (other) {
    const sameDev = (field === 'smac' && (other.toNode === r.fromNode)) || (field === 'dmac' && (other.fromNode === r.toNode));
    return { ok: false, why: sameDev ? `같은 ${field === 'smac' ? r.fromNode : r.toNode} 라도 이 구간(${r.net})에 붙은 인터페이스의 MAC ${want} 이에요.` : `다른 구간의 MAC 이에요 — 이 구간 ${r.fromNode} → ${r.toNode} 만 보세요 (s.15).` };
  }
  return { ok: false, why: `${AR_HDR_NAME[field]} 는 ${want} 예요.` };
}

// ════════════════════════════════════════════════════════
//  ③ 스위치 자가 학습 — sw = { ports: { 포트: [MAC…] } (허브면 둘), n: 포트 수 }, frames = [[출발, 목적], …]
//   → [{ learn: [MAC, 포트], act: 'flood' | 'drop' | 포트번호, table(그 뒤 표) }]  (p.6-75~77)
// ════════════════════════════════════════════════════════
function arSwPortOf(sw, m) { for (const p in sw.ports) if (sw.ports[p].indexOf(m) >= 0) return +p; return null; }
function arLearnRun(sw, frames) {
  const tbl = {}, out = [];
  frames.forEach(([s, d]) => {
    const inP = arSwPortOf(sw, s); tbl[s] = inP;
    const act = !(d in tbl) ? 'flood' : tbl[d] === inP ? 'drop' : tbl[d];
    out.push({ s, d, inP, act, table: Object.assign({}, tbl) });
  });
  return out;
}
function arLearnNew() {
  for (let t = 0; t < 300; t++) {
    const n = prRand(4, 6), hub = Math.random() < 0.45, ports = {}, names = [];
    let li = 0;
    for (let p = 1; p <= n; p++) {
      const k = hub && p === (n > 4 ? 2 : 1) ? 2 : (Math.random() < 0.8 ? 1 : 0);
      if (!k) continue;
      ports[p] = AR_LETTERS.slice(li, li + k).split(''); li += k; names.push(...ports[p]);
    }
    if (names.length < 3) continue;
    const sw = { n, ports }, nf = prRand(4, 5), frames = [];
    for (let i = 0; i < nf; i++) {
      let s, d; do { s = arPick(names); d = Math.random() < 0.45 && frames.length ? frames[prRand(0, frames.length - 1)][0] : arPick(names); } while (s === d);
      frames.push([s, d]);
    }
    const run = arLearnRun(sw, frames), acts = run.map(r => typeof r.act === 'number' ? 'fw' : r.act);
    if (!acts.includes('flood') || !acts.includes('fw')) continue;
    if (hub && !acts.includes('drop') && Math.random() < 0.6) continue;
    return { sw, frames };
  }
  return JSON.parse(JSON.stringify(AR_LEARN_LEC));
}
// p.6-73 · 6-77 그림: 인터페이스 1~6 에 A · B · C · A' · B' · C' (슬라이드 배치: 1 A, 2 B, 3 C, 4 A', 5 B', 6 C')
const AR_LEARN_LEC = { tag: '수업 예제 p.6-77', sw: { n: 6, ports: { 1: ['A'], 2: ['B'], 3: ['C'], 4: ["A'"], 5: ["B'"], 6: ["C'"] } }, frames: [['A', "A'"], ["A'", 'A']] };
function arActParse(raw) {
  const t = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').toLowerCase().replace(/^(포트|port|인터페이스)/, '').replace(/번$/, '');
  if (!t) return null;
  if (/^(플러딩|플러드|flood|flooding|f|전체|모두|모든포트)$/.test(t)) return 'flood';
  if (/^(버림|폐기|drop|d|x|버리기)$/.test(t)) return 'drop';
  if (/^\d+$/.test(t)) return +t;
  if (/^\d+([,·/]\d+)+$/.test(t)) return t.split(/[,·/]/).map(Number).sort((a, b) => a - b).join(',');
  return undefined;
}
// c = { r(정답 한 줄), sw, run(앞 줄까지), k(몇 번째) }
function arLearnActCheck(raw, c) {
  const v = arActParse(raw), r = c.r, sw = c.sw;
  if (v === null) return { ok: false, why: '빈칸이에요.' };
  if (v === undefined) return { ok: false, why: '포트 번호, 또는 플러딩 · 버림 으로 적어요.' };
  const allBut = Object.keys(sw.ports).map(Number).concat(Array.from({ length: sw.n }, (x, i) => i + 1)).filter((p, i, a) => a.indexOf(p) === i && p !== r.inP).sort((a, b) => a - b).join(',');
  const got = v === allBut ? 'flood' : v;
  if (got === r.act) return { ok: true, why: '' };
  const prev = c.k > 0 ? c.run[c.k - 1].table : {};
  if (r.act === 'flood') {
    if (typeof got === 'number' && got === arSwPortOf(sw, r.d)) return { ok: false, why: `스위치는 아직 ${r.d} 를 배운 적이 없어요(${r.d} 가 보낸 프레임이 없었음) — 표에 없으면 들어온 포트 ${r.inP} 빼고 모두로 플러딩 (p.6-76~77).` };
    if (typeof got === 'string' && got.indexOf(',') >= 0) return { ok: false, why: `플러딩은 들어온 포트 ${r.inP} 만 빼고 모든 포트예요 (${allBut}).` };
    return { ok: false, why: `표에 ${r.d} 가 없어요 → 플러딩 (p.6-76).` };
  }
  if (r.act === 'drop') return { ok: false, why: `${r.d} 는 표에 포트 ${prev[r.d]} 로 있고, 프레임이 들어온 포트도 ${r.inP} — 같은 세그먼트(허브)라 스위치는 버려요 (p.6-76).` };
  if (got === 'flood') return { ok: false, why: `${r.d} 는 앞에서 프레임을 보내 포트 ${prev[r.d]} 로 학습됐어요 — 그 포트로만 보내요 (p.6-77).` };
  if (got === 'drop') return { ok: false, why: `${r.d} 는 포트 ${prev[r.d]}, 프레임은 포트 ${r.inP} 로 들어왔어요 — 다른 포트라 버리지 않고 ${prev[r.d]} 로 보내요 (p.6-76).` };
  if (got === r.inP) return { ok: false, why: `들어온 포트(${r.inP})로 되돌려 보내지 않아요 — 표에서 ${r.d} 는 포트 ${prev[r.d]} (p.6-76).` };
  return { ok: false, why: `표에서 ${r.d} 는 포트 ${prev[r.d]} 예요 (p.6-76).` };
}
// ③ 마지막 표 행 채점 (이름 = 컴퓨터 이름, ' 포함)
function arLearnRowKey(raw) { const t = String(raw == null ? '' : raw).trim().replace(/\s+/g, '').replace(/’/g, "'").toUpperCase(); return t; }

// ════════════════════════════════════════════════════════
//  ④ 함정 OX
// ════════════════════════════════════════════════════════
const AR_OX = [
  { q: 'ARP 는 MAC 주소로 IP 주소를 알아내는 프로토콜이다.', a: false, why: '반대예요 — IP 주소를 알 때 그 인터페이스의 MAC 주소를 알아내요.', p: 'p.6-53', src: '2018 기말 1②' },
  { q: 'ARP 는 MAC 주소는 알고 있으나 IP 주소를 모를 때 사용한다.', a: false, why: 'IP 를 알고 MAC 을 모를 때 써요.', p: 'p.6-53', src: '2019 기말 1③' },
  { q: 'ARP 는 링크 계층과 네트워크 계층 사이에서 동작한다.', a: true, why: 'L2 와 L3 사이, Layer 2.5(매핑 계층)로 분류해요.', p: 'p.6-52', src: '2025 기말 1⑬' },
  { q: 'ARP 질의(Request)는 목적지 MAC 을 FF-FF-FF-FF-FF-FF 로 해 같은 LAN 전체에 보낸다.', a: true, why: '브로드캐스트 질의라 LAN 의 모든 노드가 받아요.', p: 'p.6-54' },
  { q: 'ARP 응답(Reply)도 질의처럼 LAN 전체에 브로드캐스트한다.', a: false, why: '응답은 질의한 A 의 MAC 으로 보내요(유니캐스트).', p: 'p.6-54' },
  { q: 'ARP 테이블 항목은 시간이 지나면(TTL, 보통 20분) 지워진다.', a: true, why: '<IP; MAC; TTL> — TTL 이 지나면 잊어요(soft state).', p: 'p.6-53~54' },
  { q: 'ARP 테이블은 네트워크 관리자가 직접 입력해야 만들어진다.', a: false, why: 'plug-and-play — 노드가 관리자 개입 없이 스스로 만들어요.', p: 'p.6-54' },
  { q: 'ARP 테이블에는 같은 LAN 에 있는 노드의 IP · MAC 만 들어간다.', a: true, why: 'LAN 위 노드들의 IP/MAC 짝이에요. 다른 LAN 으로는 게이트웨이(라우터) MAC 으로 보내요.', p: 'p.6-53, 6-58' },
  { q: '다른 LAN 의 컴퓨터 B 에게 보낼 때, A 가 만든 프레임의 목적지 MAC 은 B 의 MAC 이다.', a: false, why: '첫 홉 라우터 R(A 쪽 인터페이스)의 MAC 이에요. 목적지 IP 만 B.', p: 'p.6-58' },
  { q: '라우터를 지나면 IP 헤더의 출발지 IP 가 라우터 인터페이스의 IP 로 바뀐다.', a: false, why: 'IP 주소는 종단 간 유지 — 바뀌는 것은 MAC 이에요.', p: '데이터 흐름 s.16, p.6-60' },
  { q: '라우터를 거칠 때마다 출발지 MAC 은 현재 장치, 목적지 MAC 은 다음 장치의 MAC 으로 바뀐다.', a: true, why: 'MAC 은 로컬 네트워크에서만 유효해요.', p: '데이터 흐름 s.15~16' },
  { q: '스위치 테이블은 프레임의 목적지 주소를 이용하여 유지 관리된다.', a: false, why: '학습은 출발지 MAC + 들어온 포트로 해요. 목적지 MAC 은 표를 찾아볼 때 써요.', p: 'p.6-75~76', src: '2019 기말 1⑦' },
  { q: '스위치 테이블에 목적지 MAC 이 없으면 들어온 포트를 뺀 모든 포트로 보낸다.', a: true, why: '플러딩(flood).', p: 'p.6-76~77' },
  { q: '목적지가 프레임이 들어온 포트와 같은 세그먼트에 있으면 스위치는 그 프레임을 버린다.', a: true, why: 'if destination on segment from which frame arrived then drop frame.', p: 'p.6-76' },
  { q: '허브 뒤에 두 컴퓨터가 있으면 스위치는 두 MAC 을 서로 다른 포트로 기록한다.', a: false, why: '허브는 1계층이라 둘 다 허브가 꽂힌 같은 포트(들어온 LAN 세그먼트)로 기록돼요.', p: 'p.6-75, 네트워크 모델 s.30' },
  { q: '스위치를 이용하여 여러 컴퓨터를 연결해도 패킷 간 충돌은 발생한다.', a: false, why: '스위치 링크마다 따로 충돌 영역이라 충돌이 없어요.', p: 'p.6-66, 6-73', src: '2020 기말 1⑥' },
  { q: '스위치는 호스트에게 투명해서 호스트는 스위치가 있는지 모른다.', a: true, why: 'transparent — 스위치는 프레임의 MAC 을 바꾸지 않아요.', p: 'p.6-72' },
  { q: '스위치도 라우터처럼 IP 주소를 보고 포워딩 테이블을 만든다.', a: false, why: '스위치는 링크 계층(MAC) 장비 — 스스로 배워요. IP 로 표를 계산하는 것은 라우터.', p: 'p.6-81' },
  { q: '다른 서브넷에 있는 두 컴퓨터의 MAC 주소가 같아도 동작에 문제없다.', a: true, why: 'MAC 은 로컬(같은 네트워크) 통신에만 쓰이고 라우터를 지나면 바뀌어요 — 슬라이드에 이 문장 자체는 없고 두 사실에서 나온 답.', p: '데이터 흐름 s.10, s.16', src: '2020 기말 1⑧' },
  { q: '허브는 2계층(데이터 링크) 장비다.', a: false, why: '리피터 · 허브는 1계층, 스위치가 2계층, 라우터가 3계층.', p: '네트워크 모델 s.30' },
];

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let AR = null;
const AR_VIEWS = [['exam', '① 기출형 표 채우기'], ['hop', '② 구간별 헤더'], ['learn', '③ 스위치 학습'], ['trap', '④ 함정 OX']];
const AR_CSS = `
  .ar-in { width: 64px; font-family: var(--mono); }
  .ar-in.wide { width: 140px; }
  .ar-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .ar-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .ar-given { font-size: 15px; line-height: 1.8; margin: 0 0 10px; }
  .ar-given .m { font-family: var(--mono); font-weight: 600; }
  .ar-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .ar-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .ar-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .ar-topo { display: flex; flex-wrap: wrap; gap: 10px; align-items: stretch; margin: 6px 0 12px; }
  .ar-box { border: 1.5px solid var(--ink); border-radius: 12px; padding: 8px 12px; background: var(--card); min-width: 150px; }
  .ar-box h4 { margin: 0 0 4px; font-size: 13px; }
  .ar-box h4 small { font-weight: 500; color: var(--sub); }
  .ar-box ul { list-style: none; padding: 0; margin: 0; font-size: 13px; line-height: 1.7; }
  .ar-box li b { font-family: var(--mono); }
  .ar-box .pt { display: inline-block; min-width: 46px; color: var(--sub); font-size: 12px; }
  .ar-box.rt { border-style: dashed; background: var(--wait-bg); }
  .ar-box.rt.swap { background: var(--sage-bg); }
  .ar-wire { align-self: center; color: var(--sub); font-size: 18px; }
  .ar-q { margin: 14px 0 0; padding-top: 12px; border-top: 1px solid var(--line); }
  .ar-q:first-of-type { border-top: 0; padding-top: 0; }
  .ar-qh { font-size: 15px; line-height: 1.6; margin: 0 0 6px; }
  .ar-qh .no { font-weight: 800; margin-right: 4px; }
  .ar-tag { display: inline-block; font-size: 12px; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: var(--hl); margin-left: 4px; }
  .ar-tag.no { background: var(--bad-bg); }
  .ar-tbl { width: auto; }
  .ar-tbl th { white-space: nowrap; }
  .ar-tbl td.k, .ar-tbl th.k { font-family: var(--sans); font-weight: 700; white-space: nowrap; text-align: left; }
  .ar-tbl tr.ok td { background: var(--sage-bg); }
  .ar-tbl tr.ng td { background: var(--bad-bg); }
  .ar-why { list-style: none; padding: 0; margin: 6px 0 0; }
  .ar-why li { padding: 3px 0; }
  .ar-why li b { font-family: var(--sans); }
  .ar-steps { margin: 6px 0 8px; padding-left: 20px; }
  .ar-steps li { margin: 2px 0; }
  .ar-chain { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 6px 0 12px; font-size: 13px; }
  .ar-chain .nd { border: 1.5px solid var(--ink); border-radius: 10px; padding: 4px 10px; background: var(--card); text-align: center; line-height: 1.45; }
  .ar-chain .nd.pc { background: var(--wait-bg); }
  .ar-chain .nd.sw { border-style: dashed; font-size: 12px; display: inline-block; padding: 0 6px; margin-bottom: 3px; }
  .ar-chain .ln { line-height: 1.5; }
  .ar-chain .nd small { display: block; font-family: var(--mono); font-size: 12px; }
  .ar-chain .ln { color: var(--sub); font-family: var(--mono); font-size: 11px; text-align: center; line-height: 1.3; }
  .ar-chain .gap { color: var(--sub); font-size: 12px; padding: 0 6px; }
  .ar-ox { font-size: 16px; line-height: 1.75; margin: 4px 0 12px; }
  .ar-oxb { display: flex; gap: 10px; }
  .ar-oxb button { min-width: 86px; min-height: 48px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
  .ar-oxb button.ok { background: var(--hl); border-color: var(--hl); }
  .ar-oxb button.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .ar-oxb button:disabled { cursor: default; }
  .ar-oxb kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .ar-prog { font-size: 12px; color: var(--sub); margin-bottom: 8px; font-family: var(--mono); }
  .ar-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  @media (max-width: 560px) {
    .ar-topo { flex-direction: column; }
    .ar-wire { transform: rotate(90deg); align-self: flex-start; margin-left: 20px; }
    .ar-tbl { width: 100%; table-layout: fixed; }
    .ar-tbl th, .ar-tbl td { padding: 6px 3px; font-size: 12px; }
    .ar-tbl .ar-in { width: 100%; min-width: 0; box-sizing: border-box; padding-left: 2px; padding-right: 2px; font-size: 15px; }
    .ar-tbl.hdr, .ar-tbl.hdr tbody { display: block; width: 100%; }
    .ar-tbl.hdr tr:first-child { display: none; }
    .ar-tbl.hdr tr { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 10px; padding: 8px 0; border-bottom: 1px solid var(--line); }
    .ar-tbl.hdr td { display: block; padding: 0; border: 0; text-align: left; }
    .ar-tbl.hdr td.k { grid-column: 1 / -1; white-space: normal; }
    .ar-tbl.hdr td.k br { display: none; }
    .ar-tbl.hdr td[data-l]::before { content: attr(data-l); display: block; font-size: 11px; color: var(--sub); font-family: var(--sans); }
    .ar-tbl.hdr.sol td { font-size: 12px; overflow-wrap: anywhere; }
    .ar-tbl .w { display: none; }
    .ar-chain .nd { padding: 3px 6px; }
  }
`;
function arLoadOpt() {
  try {
    const o = JSON.parse(localStorage.getItem('arOpt') || 'null');
    if (o) return { hopRows: o.hopRows === 'ends' ? 'ends' : 'all' };
  } catch (e) { /* 저장소 없음 */ }
  return { hopRows: 'all' };
}
function arSaveOpt() { try { localStorage.setItem('arOpt', JSON.stringify(AR.opt)); } catch (e) { /* 무시 */ } }
function arMount(root) {
  AR = { view: 'exam', opt: arLoadOpt(), st: null, exam: 0 };
  root.innerHTML = `<style>${AR_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="ar-views"></div>
      <div class="ar-opts" id="ar-opts"></div>
      <div class="pr-sub" style="margin-top:10px">대문자 = IP 주소, 소문자 = MAC 주소(기출 표기). 칸이 IP 인지 MAC 인지 정해져 있어 대소문자는 채점하지 않습니다.
        칸에서 Enter = 다음 칸(빈 행에서 Enter = 다음 표로), 끝에서 채점 · Ctrl+Enter = 바로 채점 · 모두 맞으면 Enter = 다음 문제.</div>
    </div>
    <div id="ar-main"></div>`;
  arSetView('exam');
}
function arSetOpt(k, v) { AR.opt[k] = v; arSaveOpt(); arRenderOpts(); arNext(); }
function arSeg(k, pairs) {
  return `<div class="pr-seg">${pairs.map(([v, nm]) => `<button class="${AR.opt[k] === v ? 'active' : ''}" onclick="arSetOpt('${k}', '${v}')">${nm}</button>`).join('')}</div>`;
}
function arRenderOpts() {
  let h = '';
  if (AR.view === 'hop') h += `<span class="k">묻는 구간</span>${arSeg('hopRows', [['all', '모든 구간'], ['ends', '보낸 것 · 받은 것만 (기출형)']])}`;
  document.getElementById('ar-opts').innerHTML = h;
}
function arSetView(v) {
  AR.view = v;
  document.getElementById('ar-views').innerHTML = AR_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="arSetView('${id}')">${nm}</button>`).join('');
  arRenderOpts();
  arNext();
}
function arMain() { return document.getElementById('ar-main'); }
function arMode() { return AR_MODES[AR.view]; }
function arNext() { arMode().make(); arRender(); }
function arRender() { arMode().render(); }
function arCheck() {
  arMode().check(); arRender();
  const bad = arMain().querySelector('input.ar-in.ng'), res = arMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function arReveal() { AR.st.revealed = true; arRender(); }
function arAllOk() { const S = AR.st; return !!S && !!S.marks && S.nAll > 0 && S.nOk === S.nAll; }
// 칸 안 Enter: 다음 칸 → 끝이면 채점. 표의 빈 행 첫 칸에서 Enter = 그 표는 끝, 다음 표 첫 칸으로. Ctrl+Enter = 바로 채점
function arKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (arAllOk()) { arNext(); arFocusFirst(); return; }
  if (e.ctrlKey || e.metaKey) { arCheck(); return; }
  const ins = [...arMain().querySelectorAll('input.ar-in')], k = ins.indexOf(e.target), cur = e.target;
  let nx = ins[k + 1];
  if (cur.dataset.row0 === '1' && !cur.value.trim()) {
    const sec = cur.dataset.sec; nx = ins.slice(k + 1).find(x => x.dataset.sec !== sec);
  }
  if (nx) { nx.focus(); return; }
  arCheck();
}
function arFocusFirst() { const x = arMain().querySelector('input.ar-in'); if (x) x.focus(); }
// 입력칸 (값 AR.st.vals[key], 채점 AR.st.cell[key] = true/false/undefined)
function arInput(key, ph, opt) {
  const S = AR.st, o = opt || {}, mk = S.cell && key in S.cell && S.cell[key] != null ? (S.cell[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num ar-in${o.wide ? ' wide' : ''}${mk}" data-k="${key}" data-sec="${o.sec || ''}" data-row0="${o.row0 ? 1 : 0}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" autocapitalize="off" inputmode="${o.mode || 'text'}"
    aria-label="${escHtml(o.label || key)}" oninput="AR.st.vals['${key}'] = this.value" onkeydown="arKey(event)">`;
}
function arActions(extra) {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="arCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="arReveal()">👀 풀이 보기</button>
    <button class="pr-btn" onclick="arNext()">다음 문제 →</button>${extra || ''}</div>`;
}
// 채점 결과 + 틀린 것 안내 (.pr-result 라 채점 전에는 AI 질문 글에서 빠진다)
function arResult() {
  const S = AR.st;
  if (!S.marks) return '';
  if (arAllOk()) return `<div class="pr-result good"><b>🎉 모두 정답입니다!</b> ${S.nOk} / ${S.nAll} · Enter = 다음 문제</div>`;
  const list = S.notes.map(n => `<li><b>${escHtml(n[0])}</b> — ${escHtml(n[1])}</li>`).join('');
  return `<div class="pr-result bad"><b>채점 결과</b> ${S.nOk} / ${S.nAll} · 빨간 칸을 고쳐 Enter 로 다시 채점하세요.<ul class="ar-why">${list}</ul></div>`;
}

// ── ① 기출형 ──
function arTopoHtml(T, swap) {
  const lanBox = (l, i) => {
    const kindNm = l.kind === 'switch' ? l.sw : l.kind === 'hub' ? '허브' : '직접 연결';
    let li;
    if (l.kind === 'switch') {
      const items = l.hosts.map(h => [l.port[h], `컴퓨터 ${h} <small>(${h} / ${arMac(h)})</small>`]).concat([[l.port.R, `라우터 인터페이스 ${l.k} <small>(R${l.k} / r${l.k})</small>`]]).sort((a, b) => a[0] - b[0]);
      li = items.map(([p, t]) => `<li><span class="pt">포트 ${p}</span> ${t}</li>`).join('');
    } else li = l.hosts.map(h => `<li>컴퓨터 <b>${h}</b> <small>(${h} / ${arMac(h)})</small></li>`).join('') + `<li>↔ 라우터 인터페이스 ${l.k}</li>`;
    return `<div class="ar-box"><h4>${swap ? `포트 ${l.k}` : `이더넷 ${l.net}`} <small>· ${kindNm}</small></h4><ul>${li}</ul></div>`;
  };
  const rt = swap
    ? `<div class="ar-box rt swap"><h4>스위치 <small>(라우터 자리)</small></h4><ul>${T.lans.map(l => `<li><span class="pt">포트 ${l.k}</span> ${l.net} 쪽</li>`).join('')}</ul></div>`
    : `<div class="ar-box rt"><h4>라우터</h4><ul>${T.lans.map(l => `<li><span class="pt">인터페이스 ${l.k}</span> <b>R${l.k}</b> / <b>r${l.k}</b> <small>(${l.net})</small></li>`).join('')}</ul></div>`;
  const ls = T.lans.map(lanBox);
  return `<div class="ar-topo">${ls[0]}<span class="ar-wire" aria-hidden="true">⇄</span>${rt}<span class="ar-wire" aria-hidden="true">⇄</span>${ls.slice(1).join('')}</div>`;
}
function arCommText(cs) {
  if (cs.all) return '모든 컴퓨터들 간에 패킷 교환이 이루어졌다';
  return `컴퓨터 ${cs.comms.map(c => `${c.a}와 ${c.b}`).join(' 간에, ')} 간에만 데이터 송·수신이 이루어졌다`;
}
const AR_NO = ['①', '②', '③', '④', '⑤'];
function arQText(cs, q, i) {
  const one = cs.one, oneTxt = one ? `${AR_NO[cs.qs.findIndex(x => x.t === 'hdr')]}의 ${one.a} → ${one.b} 전송` : '';
  const incTag = (q.t === 'arp' || q.t === 'sw') && one ? (q.inc ? `<span class="ar-tag">${oneTxt} 포함</span>` : `<span class="ar-tag no">${oneTxt} 전 상태 — 불포함</span>`) : '';
  if (q.t === 'gw') return `컴퓨터 ${q.h}의 게이트웨이(Gateway) 주소를 쓰시오.`;
  if (q.t === 'arp') return `${arIsRouter(q.n) ? `라우터 인터페이스 ${q.n.slice(1)}` : `컴퓨터 ${q.n}`}${arIsRouter(q.n) ? '의 ARP 테이블을 작성하시오.' : '가 가지고 있는 ARP 테이블을 작성하시오.'} ${incTag}`;
  if (q.t === 'sw') return `${cs.T.lans[q.L].sw}의 스위치 테이블을 작성하시오. ${incTag}`;
  if (q.t === 'swap') return '위 그림에서 라우터 대신에 스위치로 연결되어 있다고 하자(포트 번호 = 인터페이스 번호). 이 스위치가 가지고 있는 스위치 테이블을 작성하시오.';
  if (q.t === 'hdr') {
    const lead = one && q.a === one.a && q.b === one.b ? `컴퓨터 ${q.a}는 컴퓨터 ${q.b}에게 패킷을 전송하였다. ` : `컴퓨터 ${q.a}가 컴퓨터 ${q.b}에게 패킷을 보낸다고 할 때, `;
    const what = q.at.length === 2 ? `${q.a}가 보내는 패킷의 헤더와 ${q.b}가 수신한 패킷 헤더의` : q.at[0] === 'sent' ? `${q.a}가 보내는 패킷 헤더의` : `${q.b}가 수신한 패킷 헤더에 포함된`;
    return `${lead}${what} Source IP, Destination IP, Source MAC, Destination MAC 을 쓰시오.`;
  }
  return '';
}
function arExamMake(c) {
  const cs = c ? JSON.parse(JSON.stringify(c)) : arNewCase();
  if (cs.all) cs.comms = arAllPairs(cs.T);
  AR.st = { c: cs, vals: {}, marks: null, cell: null, revealed: false, notes: [], nOk: 0, nAll: 0 };
}
function arExamExample() { const e = AR_EXAMS[AR.exam++ % AR_EXAMS.length]; arExamMake(e); arRender(); arFocusFirst(); }
function arQAnswer(cs, q) {
  const T = cs.T;
  if (q.t === 'gw') return arGw(T, q.h);
  if (q.t === 'arp') return arAnsArp(T, arListFor(cs, q), q.n);
  if (q.t === 'sw') return arAnsSw(T, arListFor(cs, q), q.L);
  if (q.t === 'swap') return arAnsSwap(T, cs.comms);
  if (q.t === 'hdr') return q.at.map(at => arAnsHdr(T, q.a, q.b, at));
}
function arQInputs(cs, q, i) {
  const pre = 'q' + i;
  if (q.t === 'gw') return `<div>게이트웨이 주소: ${arInput(pre + 'g', 'R?', { sec: pre, label: '게이트웨이 주소' })}</div>`;
  if (q.t === 'arp' || q.t === 'sw' || q.t === 'swap') {
    const arp = q.t === 'arp', n = arp ? AR_ROWS_ARP : AR_ROWS_SW, S = AR.st, rm = S.rowMarks && S.rowMarks[pre] || [];
    const head = arp ? '<th>IP 주소</th><th>MAC 주소</th>' : '<th>MAC 주소</th><th>포트</th>';
    const body = Array.from({ length: n }, (x, r) => `<tr class="${rm[r] == null ? '' : rm[r] ? 'ok' : 'ng'}"><td>${arInput(`${pre}r${r}a`, r === 0 ? (arp ? 'A' : 'a') : '', { sec: pre, row0: true, label: `${AR_NO[i]} ${r + 1}행 ${arp ? 'IP' : 'MAC'}` })}</td><td>${arInput(`${pre}r${r}b`, r === 0 ? (arp ? 'a' : '1') : '', { sec: pre, label: `${AR_NO[i]} ${r + 1}행 ${arp ? 'MAC' : '포트'}`, mode: arp ? 'text' : 'numeric' })}</td></tr>`).join('');
    return `<div class="pr-tablewrap"><table class="pr-table ar-tbl">${'<tr>' + head + '</tr>'}${body}</table></div><div class="ar-note">순서는 상관없어요. 필요한 만큼만 채우고 나머지 행은 비워 두세요.</div>`;
  }
  if (q.t === 'hdr') {
    const rows = q.at.map((at, j) => `<tr><td class="k">${at === 'sent' ? `${q.a} 송신` : `${q.b} 수신`}</td>${['sip', 'dip', 'smac', 'dmac'].map(f => `<td data-l="${AR_HDR_SHORT[f]}">${arInput(`${pre}h${j}${f}`, '', { sec: pre, label: `${AR_NO[i]} ${at === 'sent' ? '송신' : '수신'} ${AR_HDR_NAME[f]}` })}</td>`).join('')}</tr>`).join('');
    return `<div class="pr-tablewrap"><table class="pr-table ar-tbl hdr"><tr><th class="k">패킷</th><th>Source IP</th><th>Destination IP</th><th>Source MAC</th><th>Destination MAC</th></tr>${rows}</table></div>`;
  }
  return '';
}
function arExamCheck() {
  const S = AR.st, cs = S.c, T = cs.T;
  S.marks = true; S.cell = {}; S.rowMarks = {}; S.notes = []; S.nOk = 0; S.nAll = 0;
  cs.qs.forEach((q, i) => {
    const pre = 'q' + i, no = AR_NO[i];
    if (q.t === 'gw') {
      const v = arNodeOf(S.vals[pre + 'g']), want = arGw(T, q.h);
      const ok = v === want; S.cell[pre + 'g'] = ok; S.nAll++; if (ok) S.nOk++;
      else S.notes.push([`${no} 게이트웨이`, arBlank(S.vals[pre + 'g']) ? '빈칸이에요.' : arIsRouter(v || '') ? `${q.h} 가 있는 ${T.lans[arLanOf(T, q.h)].net} 쪽 인터페이스의 IP 예요 (DHCP 의 Default Gateway = 라우터 인터페이스 IP, NAT p.28 · p.6-57).` : `게이트웨이는 라우터 인터페이스(같은 LAN 쪽)의 IP 예요.`]);
      return;
    }
    if (q.t === 'arp' || q.t === 'sw' || q.t === 'swap') {
      const n = q.t === 'arp' ? AR_ROWS_ARP : AR_ROWS_SW, rows = Array.from({ length: n }, (x, r) => [S.vals[`${pre}r${r}a`], S.vals[`${pre}r${r}b`]]);
      const exp = arQAnswer(cs, q), list = q.t === 'swap' ? cs.comms : arListFor(cs, q);
      const g = arSetGrade(rows, { kind: q.t, T, exp, owner: q.n, L: q.L, talked: list, oneSkip: cs.one && !q.inc && q.t !== 'swap' ? cs.one : null });
      S.rowMarks[pre] = g.marks;
      g.marks.forEach((m, r) => { if (m != null) { S.cell[`${pre}r${r}a`] = m; S.cell[`${pre}r${r}b`] = m; } if (m === false) S.notes.push([`${no} ${r + 1}행`, g.whys[r]]); });
      g.miss.forEach(h => S.notes.push([`${no} 빠진 항목`, h]));
      S.nOk += g.nOk; S.nAll += g.nAll;
      return;
    }
    if (q.t === 'hdr') q.at.forEach((at, j) => ['sip', 'dip', 'smac', 'dmac'].forEach(f => {
      const r = arHdrCheck(f, S.vals[`${pre}h${j}${f}`], { T, a: q.a, b: q.b, at });
      S.cell[`${pre}h${j}${f}`] = r.ok; S.nAll++; if (r.ok) S.nOk++; else S.notes.push([`${no} ${at === 'sent' ? '송신' : '수신'} ${AR_HDR_NAME[f]}`, r.why]);
    }));
  });
}
function arPairTxt(p) { return `${p[0]} – ${p[1]}`; }
function arHopsTxt(T, a, b) {
  const La = arLanOf(T, a), Lb = arLanOf(T, b);
  if (La === Lb) return `${a} → ${b} (같은 ${T.lans[La].net}, 라우터 안 거침)`;
  return `${a} → R${T.lans[La].k} (${T.lans[La].net}) · R${T.lans[Lb].k} → ${b} (${T.lans[Lb].net})`;
}
function arExamSol() {
  const S = AR.st, cs = S.c, T = cs.T;
  const comm = cs.comms.map(c => `<li>${c.a} ↔ ${c.b}: ${escHtml(arHopsTxt(T, c.a, c.b))}${c.two ? ' · 답장은 거꾸로' : ''}</li>`).join('');
  const qs = cs.qs.map((q, i) => {
    const ans = arQAnswer(cs, q), no = AR_NO[i];
    if (q.t === 'gw') return `<li>${no} <b>${ans}</b> — ${q.h} 가 다른 LAN 으로 보낼 때 첫 홉이 되는 같은 LAN 쪽 라우터 인터페이스 IP.</li>`;
    if (q.t === 'arp') {
      const why = arIsRouter(q.n) ? `라우터 인터페이스 ${q.n.slice(1)} 는 ${T.lans[arLanOf(T, q.n)].net} 쪽에서 마지막 구간을 보낼 상대의 MAC 을 물어 저장해요.` : `같은 LAN 상대는 직접, 다른 LAN 상대는 게이트웨이 R${T.lans[arLanOf(T, q.n)].k} 로 보내므로 게이트웨이 짝이 남아요.`;
      return `<li>${no} <b>${ans.map(arPairTxt).join(', ') || '(없음)'}</b> — ${why}${cs.one && !q.inc ? ` (${cs.one.a} → ${cs.one.b} 전송은 빼고)` : ''}</li>`;
    }
    if (q.t === 'sw') return `<li>${no} <b>${ans.map(arPairTxt).join(', ')}</b> — ${T.lans[q.L].net} 안에서 프레임을 보낸 쪽(출발지)만 들어온 포트로 기록. 다른 LAN 에서 온 프레임은 출발지 MAC 이 r${T.lans[q.L].k} 이에요.${cs.one && !q.inc ? ` (${cs.one.a} → ${cs.one.b} 전송은 빼고)` : ''}</li>`;
    if (q.t === 'swap') return `<li>${no} <b>${ans.map(arPairTxt).join(', ')}</b> — 라우터 자리에 스위치를 두면 포트 k 에 E<i>k</i> 의 허브가 꽂혀요. 허브 뒤의 컴퓨터는 같은 포트로 기록돼요 (p.6-75).</li>`;
    if (q.t === 'hdr') return `<li>${no} ${ans.map((h, j) => `${q.at[j] === 'sent' ? `${q.a} 송신` : `${q.b} 수신`}: <b>${h.sip}, ${h.dip}, ${h.smac}, ${h.dmac}</b>`).join(' / ')} — IP 는 끝까지 ${q.a} → ${q.b}, MAC 은 구간마다 (현재 보내는 장치 → 다음 장치).</li>`;
    return '';
  }).join('');
  return `<div class="pr-answer"><b>풀이</b>
    <ol class="ar-steps"><li>통신마다 거치는 구간을 적어요 (같은 LAN 이면 한 구간, 다른 LAN 이면 라우터까지 · 라우터부터 두 구간)<ul>${comm}${cs.one ? `<li>${cs.one.a} → ${cs.one.b} (한 방향): ${escHtml(arHopsTxt(T, cs.one.a, cs.one.b))}</li>` : ''}</ul></li>
    <li>구간을 보내는 장치가 받는 장치의 MAC 을 ARP 로 물어 저장(p.6-54) · 스위치는 그 구간 프레임의 출발지 MAC 을 들어온 포트로 기록(p.6-75)</li></ol>
    <ul class="ar-why">${qs}</ul></div>`;
}
function arExamRender() {
  const S = AR.st, cs = S.c, T = cs.T;
  const tag = cs.tag ? `<span class="pr-chip">${escHtml(cs.tag)}</span> ` : '';
  const qs = cs.qs.map((q, i) => `<div class="ar-q"><p class="ar-qh"><span class="no">${AR_NO[i]}</span>${arQText(cs, q, i)}</p>${arQInputs(cs, q, i)}</div>`).join('');
  arMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">① 기출형 표 채우기</h3>
    <p class="ar-given">${tag}그림에서 ${arHosts(T).join(', ')}와 ${arHosts(T).map(arMac).join(', ')}는 각 컴퓨터의 IP 주소와 MAC 주소이다. 라우터 인터페이스 k 의 IP · MAC 은 R<i>k</i> · r<i>k</i> 이다.
      <b>${arCommText(cs)}</b>고 가정한다.</p>
    ${arTopoHtml(T)}
    ${qs}
    ${arActions(`<button class="pr-btn ghost" onclick="arExamExample()">📝 기출 (${escHtml(AR_EXAMS[AR.exam % AR_EXAMS.length].tag.replace(' 기말', ''))})</button>`)}
    ${arResult()}
    ${S.marks || S.revealed ? arExamSol() : ''}
  </div>`;
}

// ── ② 구간별 헤더 ──
function arHopMake(ex) {
  const ch = ex ? JSON.parse(JSON.stringify(ex)) : arChainNew(), dir = ex ? ex.dir : (Math.random() < 0.5 ? 'lr' : 'rl');
  let rows = arChainRows(ch, dir);
  const ends = ch.gap || AR.opt.hopRows === 'ends';
  const ask = ends ? (rows.length === 1 ? [0] : [0, rows.length - 1]) : rows.map((r, i) => i);
  AR.st = { ch, dir, rows, ask, vals: {}, marks: null, cell: null, revealed: false, notes: [], nOk: 0, nAll: 0 };
}
function arHopExample() { arHopMake(AR_CHAIN_2025); arRender(); arFocusFirst(); }
function arChainHtml(ch) {
  const nd = (n, L, R) => `<div class="nd${n.pc ? ' pc' : ''}">${escHtml(n.nm)}${L ? `<small>${escHtml(L)}</small>` : ''}${R ? `<small>${escHtml(R)}</small>` : ''}</div>`;
  let h = '';
  ch.nodes.forEach((n, i) => {
    const left = i > 0 ? ch.links[i - 1] : null, right = i < ch.links.length ? ch.links[i] : null;
    const L = left && !left.hidden ? left.r : '', R = right && !right.hidden ? right.l : '';
    h += nd(n, L && R ? `◀ ${L}` : L, L && R ? `${R} ▶` : R);
    if (right) h += right.hidden ? `<span class="gap">⋯ ${escHtml(right.net)} ⋯</span>`
      : `<span class="ln">${right.sw ? '━ <span class="nd sw">스위치</span> ━' : '━━━━'}<br>${escHtml(right.net)}</span>`;
  });
  return `<div class="ar-chain">${h}</div>`;
}
function arHopCheck() {
  const S = AR.st; S.marks = true; S.cell = {}; S.notes = []; S.nOk = 0; S.nAll = 0;
  const asked = S.ask.map(i => S.rows[i]);
  S.ask.forEach((ri, j) => ['sip', 'dip', 'smac', 'dmac'].forEach(f => {
    const r = arChainCheck(f, S.vals[`h${j}${f}`], { row: S.rows[ri], rows: S.rows, ch: S.ch });
    S.cell[`h${j}${f}`] = r.ok; S.nAll++; if (r.ok) S.nOk++; else S.notes.push([`${arHopRowName(S, ri)} ${AR_HDR_NAME[f]}`, r.why]);
  }));
  void asked;
}
function arHopRowName(S, ri) {
  const r = S.rows[ri];
  if (S.ch.gap || AR.opt.hopRows === 'ends') return ri === 0 ? '송신자가 보낸 것' : '수신자가 받은 것';
  return `구간 ${ri + 1}`;
}
function arHopRender() {
  const S = AR.st, ch = S.ch, src = S.rows[0], last = S.rows[S.rows.length - 1];
  const srcNm = S.dir === 'rl' ? ch.nodes[ch.nodes.length - 1].nm : ch.nodes[0].nm, dstNm = S.dir === 'rl' ? ch.nodes[0].nm : ch.nodes[ch.nodes.length - 1].nm;
  const tag = ch.tag ? `<span class="pr-chip">${escHtml(ch.tag)}</span> ` : '';
  const rows = S.ask.map((ri, j) => {
    const r = S.rows[ri];
    return `<tr><td class="k">${escHtml(arHopRowName(S, ri))} <br><small>${escHtml(r.fromNode)} → ${escHtml(r.toNode)}${r.sw ? ' (스위치 거침)' : ''}</small></td>${['sip', 'dip', 'smac', 'dmac'].map(f => `<td data-l="${AR_HDR_SHORT[f]}">${arInput(`h${j}${f}`, '', { sec: 'h', wide: f === 'sip' || f === 'dip', mode: f === 'smac' || f === 'dmac' ? 'numeric' : 'decimal', label: `${arHopRowName(S, ri)} ${AR_HDR_NAME[f]}` })}</td>`).join('')}</tr>`;
  }).join('');
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b>
    <ol class="ar-steps"><li>IP 는 끝까지 그대로: 출발지 <b>${src.sip}</b> (${escHtml(srcNm)}) → 목적지 <b>${src.dip}</b> (${escHtml(dstNm)}) — 데이터 흐름 s.14, s.16</li>
    <li>MAC 은 구간마다 (지금 보내는 인터페이스 → 다음 장치 인터페이스), MAC = IP 넷째 자리 — s.15</li>${ch.links.some(l => l.sw) ? '<li>스위치는 MAC 을 바꾸지 않아요(투명, p.6-72) — 구간이 나뉘지 않음</li>' : ''}</ol>
    <div class="pr-tablewrap"><table class="pr-table ar-tbl hdr sol"><tr><th class="k">구간</th><th>Source IP</th><th>Destination IP</th><th>Source MAC</th><th>Destination MAC</th></tr>
    ${S.rows.map((r, i) => `<tr><td class="k">${escHtml(r.fromNode)} → ${escHtml(r.toNode)}</td><td data-l="출발지 IP">${r.sip}</td><td data-l="목적지 IP">${r.dip}</td><td data-l="출발지 MAC"><b>${r.smac}</b> <small>(${r.from})</small></td><td data-l="목적지 MAC"><b>${r.dmac}</b> <small>(${r.to})</small></td></tr>`).join('')}</table></div></div>`;
  arMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">② 구간별 헤더</h3>
    <p class="ar-given">${tag}송신자는 <b>${escHtml(srcNm)}</b>, 수신자는 <b>${escHtml(dstNm)}</b> 이다. 각 인터페이스의 MAC 주소는 IP 주소의 4번째 숫자이다 (예: IP 10.20.30.40 → MAC 40).
      ${ch.gap ? '가운데 경로는 라우팅 표대로 정해진다고 하고, 처음 보낸 것과 마지막에 받은 것만 묻는다.' : ''} 각 구간에서 프레임 · 패킷에 담긴 주소를 쓰시오.</p>
    ${arChainHtml(ch)}
    <div class="pr-tablewrap"><table class="pr-table ar-tbl hdr"><tr><th class="k">구간</th><th>Source IP</th><th>Destination IP</th><th>Source MAC</th><th>Destination MAC</th></tr>${rows}</table></div>
    ${arActions('<button class="pr-btn ghost" onclick="arHopExample()">📝 기출 (2025 6번 ②)</button>')}
    ${arResult()}
    ${sol}
  </div>`;
  void last;
}

// ── ③ 스위치 자가 학습 ──
function arLearnMake(ex) {
  const c = ex ? JSON.parse(JSON.stringify(ex)) : arLearnNew();
  AR.st = { c, run: arLearnRun(c.sw, c.frames), vals: {}, marks: null, cell: null, revealed: false, notes: [], nOk: 0, nAll: 0 };
}
function arLearnExample() { arLearnMake(AR_LEARN_LEC); arRender(); arFocusFirst(); }
function arLearnCheck() {
  const S = AR.st, sw = S.c.sw; S.marks = true; S.cell = {}; S.rowMarks = {}; S.notes = []; S.nOk = 0; S.nAll = 0;
  S.run.forEach((r, k) => {
    const res = arLearnActCheck(S.vals['f' + k], { r, sw, run: S.run, k });
    S.cell['f' + k] = res.ok; S.nAll++; if (res.ok) S.nOk++; else S.notes.push([`프레임 ${k + 1} (${r.s} → ${r.d})`, res.why]);
  });
  // 마지막 스위치 테이블
  const fin = S.run[S.run.length - 1].table, exp = Object.keys(fin).map(m => [m, fin[m]]), used = new Set(), marks = [];
  for (let i = 0; i < AR_ROWS_SW; i++) {
    const a = S.vals[`t${i}a`], b = S.vals[`t${i}b`];
    if (arBlank(a) && arBlank(b)) { marks.push(null); continue; }
    const m = arLearnRowKey(a), p = arPortOfRaw(b), e = exp.find(x => x[0].toUpperCase() === m);
    let ok = false, why = '';
    const known = [].concat(...Object.values(sw.ports)).map(y => y.toUpperCase());
    if (arBlank(a)) why = 'MAC 칸이 비었어요.';
    else if (!e) why = known.indexOf(m) < 0 ? `'${String(a).trim()}' 는 그림에 없는 MAC 이에요.`
      : S.c.frames.some(f => f[1].toUpperCase() === m) ? `${m} 는 받기만 했어요 — 스위치는 목적지가 아니라 출발지 MAC 을 기록해요 (p.6-75).` : `${m} 는 프레임을 보낸 적이 없어요 (p.6-75).`;
    else if (used.has(m)) why = `${m} 를 두 번 적었어요.`;
    else if (p == null) why = '포트는 숫자로 적어요.';
    else if (p !== e[1]) why = Object.values(sw.ports).some(x => x.length > 1 && x.map(y => y.toUpperCase()).indexOf(m) >= 0) ? `${m} 은 허브 뒤 — 허브가 꽂힌 포트 ${e[1]} 로 기록돼요 (p.6-75).` : `${m} 의 프레임은 포트 ${e[1]} 로 들어와요.`;
    else ok = true;
    if (ok) used.add(m);
    marks.push(ok); S.cell[`t${i}a`] = ok; S.cell[`t${i}b`] = ok;
    if (!ok) S.notes.push([`마지막 표 ${i + 1}행`, why]);
  }
  S.rowMarks.t = marks;
  const nBad = marks.filter(m => m === false).length, nGood = marks.filter(m => m === true).length;
  exp.filter(e => !used.has(e[0].toUpperCase())).forEach(() => S.notes.push(['마지막 표 빠진 항목', '프레임을 보낸 컴퓨터는 모두 기록돼요(출발지 · 들어온 포트, p.6-75).']));
  S.nOk += nGood; S.nAll += exp.length + nBad;
}
function arActTxt(a) { return a === 'flood' ? '플러딩' : a === 'drop' ? '버림' : `포트 ${a}`; }
function arLearnRender() {
  const S = AR.st, c = S.c, sw = c.sw, tag = c.tag ? `<span class="pr-chip">${escHtml(c.tag)}</span> ` : '';
  const portLi = Array.from({ length: sw.n }, (x, i) => i + 1).map(p => `<li><span class="pt">포트 ${p}</span> ${sw.ports[p] ? sw.ports[p].length > 1 ? `허브 — ${sw.ports[p].map(escHtml).join(', ')}` : `컴퓨터 <b>${escHtml(sw.ports[p][0])}</b>` : '<small>(비어 있음)</small>'}</li>`).join('');
  const fr = S.run.map((r, k) => `<tr><td class="k">${k + 1}</td><td>${escHtml(r.s)} → ${escHtml(r.d)}</td><td>${arInput('f' + k, k === 0 ? '번호·플러딩·버림' : '', { sec: 'f', wide: true, label: `프레임 ${k + 1} 보내는 곳` })}</td></tr>`).join('');
  const rm = S.rowMarks && S.rowMarks.t || [];
  const tb = Array.from({ length: AR_ROWS_SW }, (x, i) => `<tr class="${rm[i] == null ? '' : rm[i] ? 'ok' : 'ng'}"><td>${arInput(`t${i}a`, i === 0 ? 'A' : '', { sec: 't', row0: true, label: `마지막 표 ${i + 1}행 MAC` })}</td><td>${arInput(`t${i}b`, i === 0 ? '1' : '', { sec: 't', mode: 'numeric', label: `마지막 표 ${i + 1}행 포트` })}</td></tr>`).join('');
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b> — 받으면 ① 출발지 MAC · 들어온 포트 기록 ② 목적지 MAC 찾기 ③ 없으면 플러딩 · 같은 포트면 버림 · 아니면 그 포트 (p.6-76)
    <div class="pr-tablewrap"><table class="pr-table ar-tbl"><tr><th class="k">#</th><th>프레임</th><th>기록</th><th>보내는 곳</th><th class="w">그 뒤 표</th></tr>
    ${S.run.map((r, k) => `<tr><td class="k">${k + 1}</td><td>${escHtml(r.s)} → ${escHtml(r.d)}</td><td>${escHtml(r.s)} · ${r.inP}</td><td><b>${arActTxt(r.act)}</b></td><td class="w">${Object.keys(r.table).map(m => `${escHtml(m)} ${r.table[m]}`).join(', ')}</td></tr>`).join('')}</table></div></div>`;
  arMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">③ 스위치 자가 학습</h3>
    <p class="ar-given">${tag}스위치 테이블은 처음에 비어 있다. 아래 프레임이 차례로 들어올 때 스위치가 각 프레임을 <b>어느 포트로 보내는지</b>(포트 번호 · 플러딩 · 버림) 쓰고, 마지막 스위치 테이블을 쓰시오. MAC 주소는 컴퓨터 이름으로 적는다.</p>
    <div class="ar-topo"><div class="ar-box rt swap"><h4>스위치 <small>(포트 ${sw.n}개)</small></h4><ul>${portLi}</ul></div></div>
    <div class="pr-tablewrap"><table class="pr-table ar-tbl"><tr><th class="k">#</th><th>프레임 (출발 → 목적)</th><th>보내는 곳</th></tr>${fr}</table></div>
    <p class="ar-qh" style="margin-top:12px">마지막 스위치 테이블</p>
    <div class="pr-tablewrap"><table class="pr-table ar-tbl"><tr><th>MAC 주소</th><th>포트</th></tr>${tb}</table></div>
    ${arActions('<button class="pr-btn ghost" onclick="arLearnExample()">📝 수업 예제 (p.6-77)</button>')}
    ${arResult()}
    ${sol}
  </div>`;
}

// ── ④ 함정 OX ──
function arTrapMake() { AR.st = { order: arShuffle(AR_OX.map((x, i) => i)).slice(0, 10), i: 0, pick: null, score: 0, done: false }; }
function arTrapPick(b) { const S = AR.st; if (S.done || S.pick != null) return; S.pick = b; if (b === AR_OX[S.order[S.i]].a) S.score++; arRender(); }
function arTrapNext() { const S = AR.st; if (S.pick == null) return; S.i++; S.pick = null; if (S.i >= S.order.length) S.done = true; arRender(); }
function arTrapRender() {
  const S = AR.st;
  if (S.done) {
    arMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">④ 함정 OX</h3>
      <div class="pr-result ${S.score === S.order.length ? 'good' : 'bad'}" style="font-size:15px"><b>${S.score} / ${S.order.length}</b> 맞았습니다.</div>
      <div class="pr-actions"><button class="pr-btn" onclick="arNext()">🔁 새 세트 (Enter)</button></div></div>`;
    return;
  }
  const it = AR_OX[S.order[S.i]], p = S.pick, a = p != null;
  const cls = b => (!a ? '' : b === it.a ? 'ok' : b === p ? 'ng' : '');
  arMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">④ 함정 OX</h3>
    <div class="ar-prog">${S.i + 1} / ${S.order.length} · 맞음 ${S.score}</div>
    <div class="ar-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}${escHtml(it.q)}</div>
    <div class="ar-oxb ar-choices"><button class="${cls(true)}" ${a ? 'disabled' : ''} onclick="arTrapPick(true)">O<kbd>O</kbd></button><button class="${cls(false)}" ${a ? 'disabled' : ''} onclick="arTrapPick(false)">X<kbd>X</kbd></button></div>
    ${a ? `<div class="pr-answer">${p === it.a ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${it.a ? 'O' : 'X'}</b> — ${escHtml(it.why)} <span class="pr-chip">${escHtml(it.p)}</span></div>
      <div class="pr-actions"><button class="pr-btn" onclick="arTrapNext()">다음 → (Enter)</button></div>` : ''}</div>`;
}

const AR_MODES = {
  exam: { make() { arExamMake(); }, render: arExamRender, check: arExamCheck },
  hop: { make() { arHopMake(); }, render: arHopRender, check: arHopCheck },
  learn: { make() { arLearnMake(); }, render: arLearnRender, check: arLearnCheck },
  trap: { make: arTrapMake, render: arTrapRender, check() {} },
};

registerPractice({
  id: 'arp', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🔀', title: 'ARP · 스위치 테이블 · 패킷 헤더',
  desc: '누가 누구와 통신했는지 보고 ARP 테이블 · 스위치 테이블 · 헤더(출발지/목적지 IP · MAC)를 채워 보세요(기출형). 여러 라우터를 지나는 구간별 헤더, 스위치 자가 학습(플러딩 · 버림), 함정 OX 도 있습니다. 틀린 칸에는 흔한 실수(다른 LAN 상대를 ARP 에 넣음, 받은 프레임의 출발지 MAC 을 처음 PC 로 씀 등)를 알려 줍니다',
  mount: arMount,
  onKey(act, e) {
    if (!AR || AR.view !== 'trap' || (act !== 'o' && act !== 'x')) return;
    e.preventDefault(); arTrapPick(act === 'o');
  },
  onEnter(e) {
    if (!AR) return;
    if (AR.view === 'trap') { e.preventDefault(); if (AR.st.done) arNext(); else arTrapNext(); return; }
    if (arAllOk() || AR.st.revealed) { e.preventDefault(); arNext(); arFocusFirst(); }
  },
});
