// ARP · 스위치 · 헤더 플러그인(8_ARP_스위치_헤더.js) 계산 검사 — tools/cn-calc.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 참조 구현과 비교)
//  참조 구현: 장비를 선으로 잇고(허브는 모든 선으로 되풀이, 스위치는 표를 배우며 전달) 프레임을 실제로 흘려 보낸다.
//            같은 LAN 인지는 라우터를 건너지 않고 선을 따라 닿는지로 정한다(플러그인의 lanOf 와 다른 방식).
//            ARP 는 두 해석을 고를 수 있다: strict = 질의한 쪽만 저장 · ARP 프레임은 스위치가 못 봄 / full = 받은 쪽도 저장 · ARP 질의(브로드캐스트) · 응답 프레임이 실제로 흐름
//  사용: node tools/cn-arp-check.js [무작위 횟수=3000]      (플러그인 경로 바꾸기: AR_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-arp-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PLUGIN = process.env.AR_PLUGIN ? path.resolve(process.env.AR_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '8_ARP_스위치_헤더.js');
const N = +process.argv[2] || 3000;

function loadEngine() {
  const ctx = vm.createContext(Object.create(null));
  vm.runInContext(`
    var __noop = new Proxy(function () {}, { get: function (t, k) { return k === Symbol.toPrimitive ? function () { return ''; } : __noop; }, apply: function () { return __noop; }, construct: function () { return __noop; } });
    var document = __noop, window = this, localStorage = __noop, console = { log: function () {}, warn: function () {} };
    var __reg = null; function registerPractice(m) { __reg = m; } function escHtml(s) { return String(s); }
    function prRand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }`, ctx);
  vm.runInContext(fs.readFileSync(PLUGIN, 'utf8'), ctx, { filename: path.basename(PLUGIN), timeout: 4000 });
  const call = (fn, ...a) => {
    ctx.__x = JSON.stringify(a);
    return JSON.parse(vm.runInContext(`(function () { var r = ${fn}.apply(null, JSON.parse(__x)); return r === undefined ? 'null' : JSON.stringify(r); })()`, ctx, { timeout: 4000 }));
  };
  const get = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  return { call, get, reg: () => get('__reg && { id: __reg.id, subject: __reg.subject, exams: __reg.exams, title: __reg.title }') };
}

// ════════ 참조 구현: 선 · 프레임 ════════
// 장비: 'h:A' 컴퓨터, 'i:1' 라우터 인터페이스, 's:L' 스위치(포트별 선), 'u:L' 허브
// 선: 포트 끝점 [장비, 포트] 두 개
function refBuild(T, swap) {
  const ports = {};   // 장비 → { 포트: [상대 장비, 상대 포트] }
  const wire = (a, pa, b, pb) => { (ports[a] = ports[a] || {})[pa] = [b, pb]; (ports[b] = ports[b] || {})[pb] = [a, pa]; };
  T.lans.forEach((l, L) => {
    const up = swap ? ['s:X', l.k] : ['i:' + l.k, 0];          // 라우터 대신 스위치면 큰 스위치의 포트 k
    if (l.kind === 'switch') { l.hosts.forEach(h => wire('h:' + h, 0, 's:' + L, l.port[h])); if (!swap) wire('i:' + l.k, 0, 's:' + L, l.port.R); }
    else if (l.kind === 'hub') { l.hosts.forEach((h, j) => wire('h:' + h, 0, 'u:' + L, j + 1)); wire(up[0], up[1], 'u:' + L, 99); }
    else { wire('h:' + l.hosts[0], 0, up[0], up[1]); }
  });
  return ports;
}
const macOf = d => d.startsWith('h:') ? d.slice(2).toLowerCase() : d.startsWith('i:') ? 'r' + d.slice(2) : null;
const ipOf = d => d.startsWith('h:') ? d.slice(2) : 'R' + d.slice(2);
// 라우터를 건너지 않고 닿는 끝 장비(컴퓨터 · 라우터 인터페이스)
function refReach(ports, from) {
  const seen = new Set([from]), out = [], st = [from];
  while (st.length) { const d = st.pop(); for (const p in ports[d] || {}) { const [e] = ports[d][p]; if (seen.has(e)) continue; seen.add(e); if (e.startsWith('h:') || e.startsWith('i:')) out.push(e); else st.push(e); } }
  return out;
}
function refSim(T, list, opt) {
  const swap = !!opt.swap, ports = refBuild(T, swap), arp = {}, sw = {}, got = [], seenFrames = [];
  // 프레임 하나를 장비 d 의 포트 p 에서 내보냄 → 받는 끝 장비 목록
  const emit = (d, p, fr, arpFrame) => {
    const q = [[d, p]], recv = [];
    while (q.length) {
      const [x, px] = q.shift(), [y, py] = ports[x][px];
      if (y.startsWith('h:') || y.startsWith('i:')) { if (fr.dst === 'ff' || fr.dst === macOf(y)) recv.push(y); continue; }
      if (y.startsWith('u:')) { for (const pp in ports[y]) if (+pp !== py) q.push([y, +pp]); continue; }
      // 스위치 (p.6-76)
      if (!(arpFrame && !opt.arpFrames)) (sw[y] = sw[y] || {})[fr.src] = py;
      const t = sw[y] || {};
      if (fr.dst !== 'ff' && fr.dst in t) { if (t[fr.dst] !== py) q.push([y, t[fr.dst]]); }
      else for (const pp in ports[y]) if (+pp !== py) q.push([y, +pp]);
    }
    return recv;
  };
  // 장비 d 가 같은 LAN 의 IP nh 로 IP 패킷을 넘김
  const xmit = (d, nh, pkt) => {
    const myArp = arp[ipOf(d)] = arp[ipOf(d)] || {};
    if (!(nh in myArp)) {
      if (opt.arpFrames) {
        const rq = emit(d, 0, { src: macOf(d), dst: 'ff' }, true), tgt = rq.find(e => ipOf(e) === nh);
        if (!tgt) throw new Error('ARP 대상 없음 ' + nh);
        if (opt.targetCaches) (arp[nh] = arp[nh] || {})[ipOf(d)] = macOf(d);
        emit(tgt, 0, { src: macOf(tgt), dst: macOf(d) }, true);
      }
      const tgtDev = refReach(ports, d).find(e => ipOf(e) === nh);
      myArp[nh] = macOf(tgtDev);
    }
    const fr = { src: macOf(d), dst: myArp[nh], sip: pkt.sip, dip: pkt.dip };
    seenFrames.push(Object.assign({ from: d }, fr));
    const rc = emit(d, 0, fr, false);
    if (rc.length !== 1) throw new Error('프레임 받는 장비 수 ' + rc.length);
    return rc[0];
  };
  const send = (a, b) => {
    const src = 'h:' + a, pkt = { sip: a, dip: b }, near = refReach(ports, src);
    if (swap || near.some(e => ipOf(e) === b)) { const r = xmit(src, b, pkt); got.push({ a, b, first: seenFrames[seenFrames.length - 1], last: seenFrames[seenFrames.length - 1], r }); return; }
    const gw = near.find(e => e.startsWith('i:'));
    const r1 = xmit(src, ipOf(gw), pkt), first = seenFrames[seenFrames.length - 1];
    // 라우터: 목적지에 닿는 인터페이스 찾기 (선을 따라)
    const outIf = Object.keys(ports).filter(d => d.startsWith('i:')).find(i => refReach(ports, i).some(e => ipOf(e) === b));
    const r2 = xmit(outIf, b, pkt), last = seenFrames[seenFrames.length - 1];
    if (r1 !== gw || r2 !== 'h:' + b) throw new Error('경로 이상');
    got.push({ a, b, first, last });
  };
  list.forEach(c => { send(c.a, c.b); if (c.two) send(c.b, c.a); });
  // 스위치 표를 LAN 번호로
  const swOut = {};
  for (const s in sw) swOut[s === 's:X' ? 'X' : +s.slice(2)] = sw[s];
  return { arp, sw: swOut, got };
}
const sortPairs = a => a.slice().sort((x, y) => (String(x[0]) + '|' + x[1]).localeCompare(String(y[0]) + '|' + y[1]));
const refArp = (T, list, n, m) => { const t = refSim(T, list, m).arp[n] || {}; return sortPairs(Object.keys(t).map(k => [k, t[k]])); };
const refSw = (T, list, L, m) => { const t = refSim(T, list, m).sw[L] || {}; return sortPairs(Object.keys(t).map(k => [k, t[k]])); };
const refHdr = (T, a, b, at, swap) => { const g = refSim(T, [{ a, b, two: false }], { swap, arpFrames: false }).got[0], f = at === 'sent' ? g.first : g.last; return { sip: f.sip, dip: f.dip, smac: f.src, dmac: f.dst }; };
const STRICT = { arpFrames: false, targetCaches: false }, FULL = { arpFrames: true, targetCaches: true };

// ── 참조 무작위 토폴로지 (플러그인 생성기와 따로) ──
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[rnd(0, a.length - 1)];
function refTopo() {
  const nL = rnd(2, 4), lans = []; let li = 0;
  for (let i = 0; i < nL; i++) {
    const kind = pick(['switch', 'switch', 'hub', 'direct']), n = kind === 'direct' ? 1 : kind === 'hub' ? rnd(2, 3) : rnd(1, 4);
    const hosts = 'ABCDEFGHIJ'.slice(li, li + n).split(''); li += n;
    if (li > 10) return refTopo();
    const port = {};
    if (kind === 'switch') { const ps = [...Array(n + 1).keys()].map(x => x + 1).sort(() => Math.random() - 0.5); hosts.forEach((h, j) => { port[h] = ps[j]; }); port.R = ps[n]; }
    lans.push({ k: i + 1, net: 'E' + (i + 1), kind, sw: kind === 'switch' ? 'S' + i : null, hosts, port });
  }
  return { lans };
}
function refComms(T) {
  const hs = [].concat(...T.lans.map(l => l.hosts)), out = [];
  const n = rnd(1, 5);
  for (let i = 0; i < n; i++) { const a = pick(hs); let b; do { b = pick(hs); } while (b === a); out.push({ a, b, two: Math.random() < 0.6 }); }
  return out;
}

let fail = 0, pass = 0;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function ok(name, v, info) { if (v) pass++; else { fail++; if (fail < 40) console.log('실패 · ' + name + (info ? ' · ' + info : '')); } }
const E = loadEngine();

// 1) 등록 정보
const reg = E.reg();
ok('registerPractice: id arp · 컴퓨터네트워크 · 기말고사', reg && reg.id === 'arp' && reg.subject === '컴퓨터네트워크' && eq(reg.exams, ['기말고사']), JSON.stringify(reg));

// 2) 기출 재현 (정답_대조표.md)
const EX = E.get('AR_EXAMS');
const exAns = (i) => { const c = EX[i]; return c.qs.map(q => E.call('(function (c, q) { if (c.all) c.comms = arAllPairs(c.T); return arQAnswer(c, q); })', c, q)); };
let a = exAns(0);
ok('2018-6① F 의 ARP = E-e, R3-r3', eq(a[0], [['E', 'e'], ['R3', 'r3']]), JSON.stringify(a[0]));
ok('2018-6② 라우터 E1 ARP = A-a, B-b', eq(a[1], [['A', 'a'], ['B', 'b']]), JSON.stringify(a[1]));
ok('2018-6③ A→C 송신 A,C,a,r1 / 수신 A,C,r2,c', eq(a[2], [{ sip: 'A', dip: 'C', smac: 'a', dmac: 'r1' }, { sip: 'A', dip: 'C', smac: 'r2', dmac: 'c' }]), JSON.stringify(a[2]));
ok('2018-6④ 라우터 대신 스위치 a·b 1, c·d 2, e·f 3', eq(a[3], [['a', 1], ['b', 1], ['c', 2], ['d', 2], ['e', 3], ['f', 3]]), JSON.stringify(a[3]));
a = exAns(1);
ok('2020-5① 라우터 인터페이스1 ARP = A-a', eq(a[0], [['A', 'a']]));
ok('2020-5② 스위치 a 1, r1 2', eq(a[1], [['a', 1], ['r1', 2]]), JSON.stringify(a[1]));
ok('2020-5③ B 수신 A,B,r2,b', eq(a[2], [{ sip: 'A', dip: 'B', smac: 'r2', dmac: 'b' }]));
a = exAns(2);
ok('2021-5① A 의 ARP = C-c, R1-r1', eq(a[0], [['C', 'c'], ['R1', 'r1']]), JSON.stringify(a[0]));
ok('2021-5① 라우터 인터페이스1 ARP = A-a', eq(a[1], [['A', 'a']]));
ok('2021-5② 스위치 a 1, c 3, r1 4 (B 없음)', eq(a[2], [['a', 1], ['c', 3], ['r1', 4]]), JSON.stringify(a[2]));
ok('2021-5③ D→A, A 수신 D,A,r1,a', eq(a[3], [{ sip: 'D', dip: 'A', smac: 'r1', dmac: 'a' }]));
a = exAns(3);
ok('2024-4① A 게이트웨이 R1', a[0] === 'R1');
ok('2024-4② 라우터 인터페이스1 ARP(③ 불포함) = A-a, B-b', eq(a[1], [['A', 'a'], ['B', 'b']]), JSON.stringify(a[1]));
ok('2024-4③ F 수신 C,F,r2,f', eq(a[2], [{ sip: 'C', dip: 'F', smac: 'r2', dmac: 'f' }]));
ok('2024-4④ 스위치1(③ 포함) a 1, b 2, c 3, r1 4', eq(a[3], [['a', 1], ['b', 2], ['c', 3], ['r1', 4]]), JSON.stringify(a[3]));
// 2024-4② 는 해석에 따라 갈린다 → 포함으로 내면 애매(그래서 불포함으로 못 박음), ④ 는 포함해도 애매하지 않음
const c24 = EX[3], l24 = c24.comms.concat([{ a: 'C', b: 'F', two: false }]);
ok('2024-4② 를 ③ 포함으로 물으면 두 해석이 갈림(→ 불포함으로 냄)', E.call('arAmbig', c24.T, l24, { t: 'arp', n: 'R1' }) === true);
ok('2024-4④ 는 ③ 포함이어도 두 해석이 같음', E.call('arAmbig', c24.T, l24, { t: 'sw', L: 0 }) === false);
ok('2024-4② 참조 구현 strict = A-a, B-b · full = A-a, B-b, C-c', eq(refArp(c24.T, l24, 'R1', STRICT), [['A', 'a'], ['B', 'b']]) && eq(refArp(c24.T, l24, 'R1', FULL), [['A', 'a'], ['B', 'b'], ['C', 'c']]));
// 2025-6②
const ch25 = E.get('AR_CHAIN_2025'), rows25 = E.call('arChainRows', ch25, 'rl');
ok('2025-6② 송신 202.31.20.66 → 210.92.10.33, MAC 66 → 65', eq([rows25[0].sip, rows25[0].dip, rows25[0].smac, rows25[0].dmac], ['202.31.20.66', '210.92.10.33', '66', '65']), JSON.stringify(rows25[0]));
ok('2025-6② 수신 MAC 34 → 33 (정답 대조표)', eq([rows25[1].sip, rows25[1].dip, rows25[1].smac, rows25[1].dmac], ['202.31.20.66', '210.92.10.33', '34', '33']), JSON.stringify(rows25[1]));
const r25 = E.call('arChainCheck', 'smac', '66', { row: rows25[1], rows: rows25, ch: ch25 });
ok('2025 PDF 학생 오답(수신 출발 MAC 66) → 구간마다 바뀜 안내', !r25.ok && r25.why.includes('구간마다'), r25.why);
const r25b = E.call('arChainCheck', 'dmac', '65', { row: rows25[1], rows: rows25, ch: ch25 });
ok('2025 PDF 학생 오답(수신 목적 MAC 65) → 첫 구간 목적지 안내', !r25b.ok && r25b.why.includes('첫 구간'), r25b.why);
// p.6-77 수업 예제
const lec = E.get('AR_LEARN_LEC'), runLec = E.call('arLearnRun', lec.sw, lec.frames);
ok('p.6-77 A → A\' 플러딩, A\' → A 포트 1, 표 A 1 · A\' 4', runLec[0].act === 'flood' && runLec[1].act === 1 && eq(runLec[1].table, { A: 1, "A'": 4 }), JSON.stringify(runLec));

// 3) 무작위: 참조 토폴로지 × 무작위 통신 — arSim strict/full 과 참조(선 · 프레임) 비교
let cmp = 0;
for (let t = 0; t < N; t++) {
  const T = refTopo(), list = refComms(T);
  for (const [nm, m, ref] of [['strict', 'strict', STRICT], ['full', 'full', FULL]]) {
    const pa = E.call('arSim', T, list, m), rr = refSim(T, list, ref);
    const norm = o => { const r = {}; Object.keys(o).sort().forEach(k => { r[k] = Object.keys(o[k]).sort().map(x => [x, o[k][x]]); }); return r; };
    ok(`무작위 ${nm} ARP 표 #${t}`, eq(norm(pa.arp), norm(rr.arp)), JSON.stringify({ T, list, p: norm(pa.arp), r: norm(rr.arp) }).slice(0, 600));
    ok(`무작위 ${nm} 스위치 표 #${t}`, eq(norm(pa.sw), norm(rr.sw)), JSON.stringify({ T, list, p: norm(pa.sw), r: norm(rr.sw) }).slice(0, 600));
    cmp += 2;
  }
  // 헤더
  const hs = [].concat(...T.lans.map(l => l.hosts)), x = pick(hs); let y; do { y = pick(hs); } while (y === x);
  for (const at of ['sent', 'recv']) { ok(`무작위 헤더 ${at} #${t}`, eq(E.call('arAnsHdr', T, x, y, at), refHdr(T, x, y, at)), JSON.stringify({ T, x, y, at })); cmp++; }
  // 라우터 대신 스위치 (허브 · 직결 LAN 만)
  if (T.lans.every(l => l.kind !== 'switch')) {
    const two = list.map(c => ({ a: c.a, b: c.b, two: true }));
    const rs = refSim(T, two, { swap: true, arpFrames: false }).sw.X || {};
    ok(`무작위 라우터 대신 스위치 #${t}`, eq(E.call('arAnsSwap', T, two), sortPairs(Object.keys(rs).map(k => [k, rs[k]]))));
    cmp++;
  }
}

// 4) 플러그인 생성기(① 기출형): 질문마다 참조와 같은 답 · 포함 질문은 두 해석이 같음 · 표가 비지 않음 · 행 수 안
const gen = { arpQ: 0, swQ: 0, inc: 0, exc: 0, one: 0, swap: 0, all: 0, gw: 0 };
for (let t = 0; t < N; t++) {
  const cs = E.call('arNewCase');
  if (cs.all) gen.all++; if (cs.one) gen.one++;
  ok('생성: 질문 4개', cs.qs.length === 4);
  cs.qs.forEach(q => {
    const list = cs.one && q.inc ? cs.comms.concat([{ a: cs.one.a, b: cs.one.b, two: false }]) : cs.comms;
    if (q.t === 'arp') {
      gen.arpQ++; if (cs.one) (q.inc ? gen.inc++ : gen.exc++);
      const p = E.call('arAnsArp', cs.T, list, q.n), r = refArp(cs.T, list, q.n, STRICT), f = refArp(cs.T, list, q.n, FULL);
      ok('생성 ARP = 참조', eq(p, r), JSON.stringify({ cs, q, p, r }).slice(0, 500));
      ok('생성 ARP 두 해석 같음(애매하지 않음)', eq(r, f), JSON.stringify({ cs, q, r, f }).slice(0, 500));
      ok('생성 ARP 표 1~4행', p.length >= 1 && p.length <= 4);
      if (cs.one) ok('생성: 한 방향 전송이 있으면 ARP 질문에 포함/불포함이 정해짐', typeof q.inc === 'boolean');
    } else if (q.t === 'sw') {
      gen.swQ++; if (cs.one) (q.inc ? gen.inc++ : gen.exc++);
      const p = E.call('arAnsSw', cs.T, list, q.L), r = refSw(cs.T, list, q.L, STRICT), f = refSw(cs.T, list, q.L, FULL);
      ok('생성 스위치 = 참조', eq(p, r), JSON.stringify({ cs, q, p, r }).slice(0, 500));
      ok('생성 스위치 두 해석 같음', eq(r, f), JSON.stringify({ cs, q, r, f }).slice(0, 500));
      ok('생성 스위치 표 1~6행 · 스위치 LAN', p.length >= 1 && p.length <= 6 && cs.T.lans[q.L].kind === 'switch');
    } else if (q.t === 'swap') {
      gen.swap++;
      ok('생성 swap: 허브 · 직결 LAN 만', cs.T.lans.every(l => l.kind !== 'switch'));
      const p = E.call('arAnsSwap', cs.T, cs.comms), rs = refSim(cs.T, cs.comms, { swap: true, arpFrames: false }).sw.X || {};
      ok('생성 swap = 참조', eq(p, sortPairs(Object.keys(rs).map(k => [k, rs[k]]))));
    } else if (q.t === 'hdr') {
      q.at.forEach(at => ok('생성 헤더 = 참조', eq(E.call('arAnsHdr', cs.T, q.a, q.b, at), refHdr(cs.T, q.a, q.b, at))));
    } else if (q.t === 'gw') gen.gw++;
  });
  if (!cs.all) {
    const busy = new Set([].concat(...cs.comms.map(c => [c.a, c.b])));
    ok('생성: 통신 안 한 컴퓨터가 있음', busy.size < [].concat(...cs.T.lans.map(l => l.hosts)).length);
    ok('생성: 다른 LAN 끼리 통신이 하나 이상', cs.comms.some(c => E.call('arLanOf', cs.T, c.a) !== E.call('arLanOf', cs.T, c.b)));
  }
}

// 5) 채점: 정답을 넣으면 만점 · 흔한 실수엔 안내
let gradeN = 0;
for (let t = 0; t < Math.min(N, 1500); t++) {
  const cs = E.call('arNewCase');
  cs.qs.forEach(q => {
    if (q.t !== 'arp' && q.t !== 'sw' && q.t !== 'swap') return;
    const list = cs.one && q.inc ? cs.comms.concat([{ a: cs.one.a, b: cs.one.b, two: false }]) : cs.comms;
    const exp = q.t === 'arp' ? E.call('arAnsArp', cs.T, list, q.n) : q.t === 'sw' ? E.call('arAnsSw', cs.T, list, q.L) : E.call('arAnsSwap', cs.T, cs.comms);
    const ctx = { kind: q.t, T: cs.T, exp, owner: q.n, L: q.L, oneSkip: cs.one && !q.inc && q.t !== 'swap' ? cs.one : null };
    const rows = exp.map(e => q.t === 'arp' ? [e[0], e[1]] : [e[0].toUpperCase(), String(e[1])]).reverse().concat([['', '']]);
    const g = E.call('arSetGrade', rows, ctx);
    ok('채점: 정답(순서 바꿈 · 대소문자 바꿈) → 만점', g.nOk === exp.length && g.nAll === exp.length && g.miss.length === 0, JSON.stringify({ q, exp, g }).slice(0, 400));
    gradeN++;
    // 하나 빼면 빠짐 안내
    if (exp.length > 1) { const g2 = E.call('arSetGrade', rows.slice(1), ctx); ok('채점: 하나 빼면 빠진 항목 안내 1개', g2.miss.length === 1 && g2.nOk === exp.length - 1); }
    // 다른 LAN 컴퓨터를 넣으면 안내
    if (q.t === 'arp' || q.t === 'sw') {
      const LO = q.t === 'arp' ? E.call('arLanOf', cs.T, q.n) : q.L, other = cs.T.lans.find((l, i) => i !== LO);
      const h = other.hosts[0];
      const bad = q.t === 'arp' ? [h, h.toLowerCase()] : [h.toLowerCase(), '1'];
      const g3 = E.call('arSetGrade', rows.concat([bad]), ctx), why = g3.whys[g3.whys.length - 1];
      ok(`채점: ${q.t} 다른 LAN 컴퓨터 → 안내`, g3.marks[g3.marks.length - 1] === false && (q.t === 'arp' ? /다른 LAN|노드만/.test(why) : why.includes('라우터를 지나면')), why);
      if (q.t === 'arp' && !E.call('arIsRouter', q.n)) {
        const gw = E.call('arGw', cs.T, q.n), g4 = E.call('arSetGrade', [[h, gw.toLowerCase()]], ctx);
        ok('채점: 다른 LAN 컴퓨터 + 게이트웨이 MAC 짝(2018 여백 A-r3 꼴) → 게이트웨이 안내', g4.whys[0].includes('게이트웨이'), g4.whys[0]);
      }
    }
  });
  const hq = cs.qs.find(q => q.t === 'hdr');
  if (E.call('arLanOf', cs.T, hq.a) !== E.call('arLanOf', cs.T, hq.b)) {
    const c = { T: cs.T, a: hq.a, b: hq.b };
    const r1 = E.call('arHdrCheck', 'smac', hq.a.toLowerCase(), Object.assign({ at: 'recv' }, c));
    ok('헤더: 받은 프레임 출발 MAC 에 처음 PC → 라우터 인터페이스 안내(s.16)', !r1.ok && r1.why.includes('s.16'), r1.why);
    const r2 = E.call('arHdrCheck', 'dmac', hq.b.toLowerCase(), Object.assign({ at: 'sent' }, c));
    ok('헤더: 보낸 프레임 목적 MAC 에 최종 PC → 게이트웨이 안내(p.6-58)', !r2.ok && r2.why.includes('게이트웨이'), r2.why);
    const gwIp = E.call('arGw', cs.T, hq.a), r3 = E.call('arHdrCheck', 'sip', gwIp, Object.assign({ at: 'recv' }, c));
    ok('헤더: 출발 IP 에 라우터 → IP 유지 안내', !r3.ok && r3.why.includes('바뀌지 않아요'), r3.why);
    const want = E.call('arAnsHdr', cs.T, hq.a, hq.b, 'recv');
    ok('헤더: 정답 4칸 → 모두 맞음', ['sip', 'dip', 'smac', 'dmac'].every(f => E.call('arHdrCheck', f, want[f].toUpperCase(), Object.assign({ at: 'recv' }, c)).ok));
  }
}

// 6) ② 구간별 헤더: 참조(장치 따라 걷기) · 넷째 자리 서로 다름 · 실수 안내
for (let t = 0; t < N; t++) {
  const ch = E.call('arChainNew'), dir = Math.random() < 0.5 ? 'lr' : 'rl', rows = E.call('arChainRows', ch, dir);
  const ifs = [].concat(...ch.links.map(l => [l.l, l.r])), o4 = ifs.map(x => x.slice(x.lastIndexOf('.') + 1));
  ok('② 인터페이스 넷째 자리가 모두 다름(MAC 이 겹치지 않음)', new Set(o4).size === o4.length, JSON.stringify(ifs));
  ok('② 링크 수 = 라우터 수 + 1, 라우터 1~3', ch.links.length === ch.nodes.length - 1 && ch.nodes.length >= 3 && ch.nodes.length <= 5);
  // 참조: 노드 줄을 따라 한 칸씩 — 보내는 인터페이스 = 지금 노드가 다음 노드를 향한 쪽
  const seq = ch.nodes.map((n, i) => i), path = dir === 'lr' ? seq : seq.slice().reverse();
  const ifToward = (i, j) => { const lk = ch.links[Math.min(i, j)]; return i < j ? lk.l : lk.r; };
  const sip = ifToward(path[0], path[1]), dip = ifToward(path[path.length - 1], path[path.length - 2]);
  const ref = [];
  for (let s = 0; s + 1 < path.length; s++) { const f = ifToward(path[s], path[s + 1]), g = ifToward(path[s + 1], path[s]); ref.push([sip, dip, f.split('.')[3], g.split('.')[3]]); }
  ok('② 구간 헤더 = 참조', eq(rows.map(r => [r.sip, r.dip, r.smac, r.dmac]), ref), JSON.stringify({ ch, dir, rows, ref }).slice(0, 500));
  rows.forEach(r => ok('② 정답 칸 → 맞음', ['sip', 'dip', 'smac', 'dmac'].every(f => E.call('arChainCheck', f, r[f], { row: r, rows, ch }).ok)));
  if (rows.length > 1) {
    const last = rows[rows.length - 1], w = E.call('arChainCheck', 'smac', rows[0].smac, { row: last, rows, ch });
    ok('② 마지막 구간 출발 MAC 에 처음 PC MAC → 구간마다 안내', !w.ok && w.why.includes('구간마다'), w.why);
    const w2 = E.call('arChainCheck', 'dip', rows[0].to, { row: rows[0], rows, ch });
    ok('② 첫 구간 목적 IP 에 다음 라우터 → 최종 수신 안내', !w2.ok && w2.why.includes('최종 수신'), w2.why);
    const w3 = E.call('arChainCheck', 'smac', rows[0].from, { row: rows[0], rows, ch });
    ok('② MAC 칸에 IP 전체 → 넷째 자리 안내', !w3.ok && w3.why.includes('넷째 자리'), w3.why);
  }
}

// 7) ③ 스위치 학습: 참조(세그먼트 모형) · 생성 조건 · 실수 안내
function refLearn(sw, frames) {
  const seg = {}; for (const p in sw.ports) sw.ports[p].forEach(m => { seg[m] = +p; });
  const t = new Map(), out = [];
  for (const [s, d] of frames) {
    t.set(s, seg[s]);
    let act;
    if (!t.has(d)) act = 'flood'; else if (t.get(d) === seg[s]) act = 'drop'; else act = t.get(d);
    out.push(act);
  }
  return { acts: out, table: Object.fromEntries(t) };
}
let drops = 0;
for (let t = 0; t < N; t++) {
  const c = E.call('arLearnNew'), run = E.call('arLearnRun', c.sw, c.frames), ref = refLearn(c.sw, c.frames);
  ok('③ 동작 = 참조', eq(run.map(r => r.act), ref.acts), JSON.stringify({ c, run: run.map(r => r.act), ref }));
  ok('③ 마지막 표 = 참조', eq(run[run.length - 1].table, ref.table));
  ok('③ 생성: 플러딩 · 포트 전달이 하나 이상', ref.acts.includes('flood') && ref.acts.some(a => typeof a === 'number'));
  if (ref.acts.includes('drop')) drops++;
  run.forEach((r, k) => {
    ok('③ 정답 동작 → 맞음', E.call('arLearnActCheck', r.act === 'flood' ? '플러딩' : r.act === 'drop' ? '버림' : String(r.act), { r, sw: c.sw, run, k }).ok);
    if (r.act === 'flood') {
      const dp = Object.keys(c.sw.ports).find(p => c.sw.ports[p].includes(r.d));
      if (dp && +dp !== r.inP) { const w = E.call('arLearnActCheck', dp, { r, sw: c.sw, run, k }); ok('③ 모르는 목적지에 그 포트 → 배운 적 없음 안내', !w.ok && w.why.includes('배운 적이 없어요'), w.why); }
      const all = Array.from({ length: c.sw.n }, (x, i) => i + 1).filter(p => p !== r.inP).join(',');
      ok('③ 플러딩을 포트 나열로 적어도 맞음', E.call('arLearnActCheck', all, { r, sw: c.sw, run, k }).ok, all);
    }
    if (typeof r.act === 'number') { const w = E.call('arLearnActCheck', '플러딩', { r, sw: c.sw, run, k }); ok('③ 아는 목적지에 플러딩 → 학습 안내', !w.ok && w.why.includes('학습됐어요'), w.why); }
  });
}
ok(`③ 허브 '버림' 문제도 나옴 (${drops}/${N})`, drops > N * 0.05);

// 8) OX 탭 없음 (연습 메뉴는 계산 · 표 · 추적만 — 2026-12-21, 지운 문항은 mockups/cn-ox-removed-2026-12-21/REMOVED.md)
ok('탭 3개(exam · hop · learn) · 함정 OX 없음', JSON.stringify(E.get('AR_VIEWS.map(function (v) { return v[0]; })')) === '["exam","hop","learn"]' && E.get('typeof AR_OX') === 'undefined');

console.log(`계산 검사: 통과 ${pass} · 실패 ${fail}`);
console.log(`  참조 비교 ${cmp}건(무작위 토폴로지 ${N}개 × strict/full · 헤더 · 라우터 대신 스위치), 채점 만점 확인 ${gradeN}표`);
console.log(`  생성기 ${N}문제: ARP 질문 ${gen.arpQ} · 스위치 ${gen.swQ} · 라우터 대신 스위치 ${gen.swap} · 게이트웨이 ${gen.gw} · 모든 컴퓨터 간 ${gen.all} · 한 방향 전송 ${gen.one} (포함 ${gen.inc} / 불포함 ${gen.exc})`);
process.exit(fail ? 1 : 0);
