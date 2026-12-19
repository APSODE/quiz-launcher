// 라우팅 플러그인(5_라우팅_테이블.js) 계산 검사 — tools/cn-arp-check.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 독립 참조 구현과 비교)
// 사용: node tools/cn-routing-check.js [횟수=400]   (플러그인 경로 바꾸기: RT_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-routing-check.js 400
//  1. 기출 6회분 + p.83 정답이 정답_대조표.md 의 '확정' 칸과 같은지, '미확정' 칸은 채점 안 함인지
//  2. 기존 변형(rtAsMake) + 새 무작위 생성기(2b_gen.js: 모든 꼴 × 난이도 × 세부 조건):
//     경로 비용 · Next Hop 집합 · Interface 를 단순 경로 전부 세기(DFS)로 따로 계산해 비교, BGP 출구는 따로 정렬, 애매한 문제 0건
//  3. 인터페이스 글자: 시계 각도(도 단위)로 따로 계산
//  4. 채점기: 정답 그대로 → 만점, 칸 하나 틀리면 그 칸만 틀림, 같은 비용 다른 길도 정답, 줄 순서 섞어도 정답, 수퍼넷 묶음/안 묶음
//  5. RIP 갱신: 강의 p.16 · 2019 · 무작위(따로 짠 p.14 알고리즘), Dijkstra(벨만-포드), OSPF 비용, 포워딩, OX 문항 없음, 개념 한 장
const vm = require('vm'), fs = require('fs'), path = require('path');
const FILE = process.env.RT_PLUGIN ? path.resolve(process.env.RT_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '5_라우팅_테이블.js');
const NUM = +(process.argv[2] || 400);
const store = {};
const ctx = { console, Math, JSON, Object, Array, Set, Map, String, Number, Infinity, Error, setInterval() { return 1; }, clearInterval() {},
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
  escHtml: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  prRand: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a, registerPractice(m) { ctx.MOD = m; } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(FILE, 'utf8') + `
;this.X = { RT_AS_TPL, RT_YEARS, RT_PRESETS, RT_PRESET_FIX, RT_G_KEYS, RT_GEN_STAT, RT_GEN, RT_EXAM_KINDS, RT_RIP_LEC, RT_RIP_2019,
  rtDefOpt, rtAsMake, rtAsGen, rtGenOk, rtAsSolve, rtAsBuild, rtStr, rtParseIp, rtCost, rtRipApply, rtRipBuild, rtRipRandNet, rtRipRandV1,
  rtDijk, rtNewGraph, rtSpfTrace, rtAsSteps, rtAsSvg, rtAsWhy, rtAsCheck, rtAsRevealDo, rtRipFields, rtMask, rtClassN, rtIp, rtNet, rtIn,
  rtRipLaneSvg, rtRipFlowSvg, rtConceptList, rtConceptNow };
this.SET = (view, opt, st, sub) => { RT = { view, sub: sub || { rip: 'net', ospf: 'cost' }, opt, st }; return RT; };
this.GET = () => RT;`, ctx);
const X = ctx.X;
let pass = 0, fail = 0;
const ok = (name, v, info) => { if (v) pass++; else { fail++; if (fail < 40) console.log('실패 ·', name, info === undefined ? '' : JSON.stringify(info).slice(0, 400)); } };
const OPT = () => ({ ...X.rtDefOpt(), lv: 'easy', stage: 's3', year: 'y2025', net: 'type', ext: 'skip', lpm: false, zoom: 'fit' });

// ── 0. 기본값(무작위 우선) & 개념 한 장 목록 ──
{
  const d = X.rtDefOpt();
  ok('기본 모드 = 무작위 연습 (as)', d.src === 'gen' && d.preset === 'free', d);
  ok('기본 모드 = 무작위 연습 (rip)', d.ripSrc === 'gen', d);
  const cards = X.rtConceptList();
  ok('개념 카드 목록 9장', cards.length === 9 && cards.every(c => c.id && c.title && c.html.includes('rt-card')), cards.length);
  [['as', {}], ['rip', { rip: 'net' }], ['rip', { rip: 'v1' }], ['rip', { rip: 'ex' }], ['ospf', { ospf: 'cost' }], ['ospf', { ospf: 'path' }], ['ospf', { ospf: 'dijk' }], ['fwd', {}], ['exam', {}]].forEach(([v, s]) => {
    ctx.SET(v, OPT(), null, { rip: 'net', ospf: 'cost', ...s });
    const now = X.rtConceptNow();
    ok(`개념 지금 탭 (${v}:${s.rip || s.ospf || ''})`, Array.isArray(now) && now.length >= 1 && now.every(id => cards.some(c => c.id === id)), now);
  });
}

// ── 1. 기출 · 강의 정답 (정답_대조표.md 의 확정 칸) ──
const EXP = {
  y2018: [['202.31.20.0/27', 20, ['202.31.20.33', '202.31.20.162'], null, 1], ['202.31.20.32/27', 10, ['C'], null, 1], ['202.31.20.64/27', 11, ['202.31.20.33'], null, 1], ['202.31.20.96/27', 1, ['C'], null, 1],
    ['202.31.20.128/27', 10, ['202.31.20.162'], null, 1], ['202.31.20.160/27', 5, ['C'], null, 1], ['202.31.20.192/27', 6, ['202.31.20.162'], null, 1], ['202.31.20.224/27', 6, ['202.31.20.162'], null, 1],
    ['210.92.10.0/24', null, ['202.31.20.162'], null, 1], ['200.50.30.0/24', null, ['202.31.20.162'], null, 1], ['10.10.10.0/24', 20, ['202.31.20.162'], null, 0], ['10.10.30.0/24', 15, ['202.31.20.162'], null, 0], ['10.10.20.0/24', null, ['202.31.20.162'], null, 0]],
  y2019: [['202.31.20.0/27', 10, ['C'], 'a', 1], ['202.31.20.96/27', 1, ['C'], null, 1], ['202.31.20.160/27', 2, ['C'], null, 1], ['202.31.20.128/27', 4, ['202.31.20.162'], null, 1], ['202.31.20.192/27', 3, ['202.31.20.162'], null, 1],
    ['10.10.10.0/24', 14, ['202.31.20.162'], null, 0], ['210.92.10.32/27', null, ['202.31.20.162'], null, 1], ['210.92.10.160/27', null, ['202.31.20.162'], null, 1], ['150.10.10.0/24', null, ['202.31.20.162'], null, 0], ['200.50.30.0/24', null, ['202.31.20.162'], null, 1]],
  y2020: [['202.31.20.0/27', 3, ['202.31.20.162'], 'b', 1], ['202.31.20.32/27', 10, ['C'], 'a', 1], ['202.31.20.64/27', 13, ['202.31.20.162'], 'b', 1], ['202.31.20.160/27', 2, ['C'], 'b', 1], ['10.10.10.0/24', 12, ['202.31.20.162'], 'b', 0], ['210.92.10.32/27', null, ['202.31.20.162'], 'b', 1]],
  y2021: [['202.31.20.0/27', 1, ['202.31.20.33', '202.31.20.162'], 'ab', 1], ['202.31.20.32/27', 0, ['C'], 'a', 1], ['202.31.20.64/27', 1, ['202.31.20.33'], 'a', 1], ['202.31.20.160/27', 0, ['C'], 'b', 1], ['10.10.10.0/24', 1, ['202.31.20.162'], 'b', 0], ['210.92.10.32/27', null, ['202.31.20.162'], 'b', 1]],
  y2024: [['202.31.20.64/27', 1, ['C'], null, 1], ['210.92.10.32/27', null, ['202.31.20.34'], null, 1], ['10.10.10.0/24', 14, ['202.31.20.34'], null, 1]],
  y2025: [['202.31.20.64/27', 1, ['C'], null, 1], ['202.31.20.160/27', 10, ['202.31.20.34'], null, 1], ['10.10.10.0/24', null, null, null, 1], ['10.10.30.0/24', 15, ['202.31.20.34'], null, 1], ['210.92.10.32/27', null, ['202.31.20.34'], null, 1], ['200.10.10.0/24', null, ['202.31.20.34'], null, 1]],
  p83: [['202.31.20.0/24', 0, ['C'], 'a', 1], ['202.31.10.0/24', 1, ['202.31.20.1'], 'a', 1], ['10.10.10.0/24', 2, ['202.31.20.1'], 'a', 0], ['200.1.10.0/24', null, ['202.31.20.1'], 'a', 1]],
};
for (const key of Object.keys(EXP)) {
  const sc = X.rtAsMake(key, false), sol = sc.sol;
  ok(`${key} 줄 수`, sol.ask.length === EXP[key].length, sol.ask.map(r => r.cidr));
  EXP[key].forEach(([net, cost, nh, ifc, req]) => {
    const r = sol.ask.find(x => x.cidr === net);
    ok(`${key} ${net} 있음`, !!r);
    if (!r) return;
    ok(`${key} ${net} 필수 여부`, !!r.req === !!req, r.req);
    if (cost == null) ok(`${key} ${net} Cost 미확정 → 채점 안 함`, r.costOpen === true, r.cost);
    else ok(`${key} ${net} Cost ${cost}`, !r.costOpen && r.cost === cost, r.cost);
    if (nh == null) ok(`${key} ${net} Next Hop 미확정 → 채점 안 함`, r.nhOpen === true);
    else ok(`${key} ${net} Next Hop ${nh}`, !r.nhOpen && JSON.stringify(r.alts.map(a => a.nh).sort()) === JSON.stringify(nh.slice().sort()), r.alts.map(a => a.nh));
    if (sc.cols.includes('if')) {
      if (ifc == null) ok(`${key} ${net} Interface 미확정 → 채점 안 함`, r.ifOpen === true);
      else ok(`${key} ${net} Interface ${ifc}`, !r.ifOpen && r.alts.map(a => a.ifc).sort().join('') === ifc, r.alts.map(a => a.ifc));
    }
  });
}
{ const s = X.rtAsMake('y2018', false); ok('2018 AS 안 묶음 .192/26 도 정답(대안)', s.sol.altRows.some(r => r.cidr === '202.31.20.192/26')); ok('2018 AS 100 수퍼넷 /27 8개', s.sol.ask.find(r => r.cidr === '210.92.10.0/24').members.length === 8); }
{ const s = X.rtAsMake('y2025', false), H = s.sol.header; ok('2025 ② 헤더', H.sIp === '202.31.20.66' && H.sMac === '34' && H.dIp === '210.92.10.33' && H.dMac === '33', H);
  ok('2025 BGP: LOCAL_PREF 150 인 Router 6 출구, LOCAL_PREF 에서 결정', Object.values(s.sol.bgp).filter(Boolean).every(b => s.nodes[b.win.E].id === 'R6' && b.stage === 'lp')); }
{ const s = X.rtAsMake('p83', false), E = s.sol.ebgp; ok('p.83 eBGP 메시지', E.nets.join() === '200.1.10.0/24' && E.nh === '10.10.10.1' && E.path === '100', E); }
{ const s = X.rtAsMake('y2020', false), r = s.sol.ask.find(x => x.cidr === '210.92.10.32/27'); ok('2020 AS 밖 후보식 2 + 100 = 102', r.cand.v === 102, r.cand); }

// ── 2. 독립 참조: 단순 경로 전부 세기 · BGP 따로 · 시계 각도 ──
function refLetters(sc, i) {
  const L = sc.links.map((l, k) => [l, k]).filter(([l]) => l.a === i || l.b === i);
  const deg = ([l]) => { const me = sc.nodes[i], o = sc.nodes[l.a === i ? l.b : l.a], p = l.via && l.via.length ? (l.a === i ? l.via[0] : l.via[l.via.length - 1]) : [o.x, o.y];
    const phi = Math.atan2(-(p[1] - me.y), p[0] - me.x) * 180 / Math.PI; return ((180 - phi) % 360 + 360) % 360; };
  const out = {}; L.sort((p, q) => deg(p) - deg(q)).forEach(([, k], j) => { out[k] = 'abcdefgh'[j]; }); return out;
}
function refSolve(sc) {
  const N = sc.nodes, L = sc.links, t = sc.target, my = N[t].as, rip = sc.ases[my].proto === 'rip';
  const ours = i => N[i].kind === 'r' && N[i].as === my, w = l => rip ? 1 : Math.max(1, Math.floor(1e8 / l.bw));
  const nb = i => L.map((l, k) => [l, k]).filter(([l]) => (l.a === i || l.b === i) && ours(l.a) && ours(l.b)).map(([l, k]) => [l.a === i ? l.b : l.a, k]);
  const best = {};
  const dfs = (u, c, seen, first) => { if (!best[u] || c < best[u].c) best[u] = { c, first: new Set(first == null ? [] : [first]) }; else if (c === best[u].c && first != null) best[u].first.add(first);
    nb(u).forEach(([v, k]) => { if (!seen.has(v)) { seen.add(v); dfs(v, c + w(L[k]), seen, first == null ? k : first); seen.delete(v); } }); };
  dfs(t, 0, new Set([t]), null);
  const lt = refLetters(sc, t), ipOf = (k, i) => (L[k].a === i ? L[k].ha : L[k].hb);
  const hopsOf = (X) => [...best[X].first].map(k => ({ nh: X === t ? 'C' : ctx.X.rtStr(ipOf(k, L[k].a === t ? L[k].b : L[k].a)), ifc: lt[k] }));
  const asN = new Map(); L.forEach(l => { if (N[l.a].kind === 'r' && N[l.b].kind === 'r' && N[l.a].as !== N[l.b].as) { [[l.a, l.b], [l.b, l.a]].forEach(([p, q]) => { if (!asN.has(N[p].as)) asN.set(N[p].as, new Set()); asN.get(N[p].as).add(N[q].as); }); } });
  const asHops = (a, b) => { if (a === b) return 1; const d = new Map([[a, 1]]), q = [a]; while (q.length) { const x = q.shift(); for (const y of asN.get(x) || []) if (y !== my && !d.has(y)) { d.set(y, d.get(x) + 1); q.push(y); } } return d.has(b) ? d.get(b) : null; };
  const lp = k => { const e = sc.lp.find(x => x.link === k); return e ? e.v : (sc.lpAll || 100); };
  const exitFor = destAs => {
    const c = [];
    L.forEach((l, k) => { const E = ours(l.a) ? l.a : ours(l.b) ? l.b : -1; if (E < 0) return; const o = E === l.a ? l.b : l.a; if (N[o].kind !== 'r' || N[o].as === my) return; const h = asHops(N[o].as, destAs); if (h != null) c.push({ k, E, o, lp: lp(k), h, igp: best[E].c }); });
    c.sort((p, q) => (q.lp - p.lp) || (p.h - q.h) || (p.igp - q.igp));
    return c[0];
  };
  const out = {};
  L.forEach((l, k) => {
    const rs = [l.a, l.b].filter(i => N[i].kind === 'r'), ourR = rs.filter(ours);
    if (ourR.length) {
      const c = Math.min(...ourR.map(X => best[X].c + (rip ? 0 : w(l))));
      const Xs = ourR.filter(X => best[X].c + (rip ? 0 : w(l)) === c);
      const hops = Xs.includes(t) ? [{ nh: 'C', ifc: lt[k] }] : Xs.flatMap(hopsOf);
      out[ctx.X.rtStr(l.ip) + '/' + l.n] = { cost: c, nh: [...new Set(hops.map(h => h.nh))].sort(), ifc: [...new Set(hops.map(h => h.ifc))].sort() };
    } else {
      const dests = [...new Set(rs.map(i => N[i].as))], ex = dests.map(exitFor).filter(Boolean).sort((p, q) => (q.lp - p.lp) || (p.h - q.h) || (p.igp - q.igp))[0];
      if (!ex) return;
      const hops = ex.E === t ? [{ nh: ctx.X.rtStr(ipOf(ex.k, ex.o)), ifc: lt[ex.k] }] : hopsOf(ex.E);
      out[ctx.X.rtStr(l.ip) + '/' + l.n] = { cost: null, nh: [...new Set(hops.map(h => h.nh))].sort(), ifc: [...new Set(hops.map(h => h.ifc))].sort(), E: ex.E, igp: best[ex.E].c };
    }
  });
  return out;
}
let nRef = 0, nGen = 0;
function verifyScenario(sc, tag, checkGrader) {
  const sol = sc.sol, ref = refSolve(sc);
  sc.nodes.forEach((n, i) => { if (n.kind === 'r') ok(`${tag} 글자`, JSON.stringify(refLetters(sc, i)) === JSON.stringify(sc.ifl[i])); });
  sol.rows.filter(r => !r.members && r.cat !== 'none').forEach(r => {
    const R = ref[r.cidr]; nRef++;
    if (!R) { ok(`${tag} 참조에 ${r.cidr}`, false); return; }
    if (r.cat !== 'ext') ok(`${tag} ${r.cidr} Cost`, r.cost === R.cost, [r.cost, R.cost]);
    else ok(`${tag} ${r.cidr} 후보식`, r.cand.igp === R.igp && (sc.bgpCost == null ? r.cand.v == null : r.cand.v === R.igp + sc.bgpCost), [r.cand, R.igp]);
    ok(`${tag} ${r.cidr} Next Hop 집합`, JSON.stringify(r.alts.map(a => a.nh).sort()) === JSON.stringify(R.nh), [r.alts.map(a => a.nh), R.nh]);
    ok(`${tag} ${r.cidr} Interface 집합`, JSON.stringify([...new Set(r.alts.map(a => a.ifc))].sort()) === JSON.stringify(R.ifc), [r.alts.map(a => a.ifc), R.ifc]);
  });
  sol.ask.filter(r => r.members).forEach(r => ok(`${tag} 수퍼넷 ${r.cidr}`, r.members.every(m => JSON.stringify(ref[m.cidr].nh) === JSON.stringify(r.alts.map(a => a.nh).sort())) && r.members.length === 2 ** (r.members[0].n - r.n)));
  try {
    const st = X.rtAsSteps(sc, sol);
    st.forEach(s => X.rtAsSvg(sc, s.hl, s.aid, 'fit'));
    sol.ask.forEach(r => ['net', 'mask', 'cost', 'nh', 'if'].forEach(c => X.rtAsWhy(sc, sol, r, c)));
    const tr = X.rtSpfTrace(sc, sol), last = tr[tr.length - 1];
    ok(`${tag} SPF 단계 끝 = 최단 거리`, sol.R.every(i => last.dist[i] === sol.D[sc.target][i]));
    ok(`${tag} 단계 · 그림`, st.length >= 4);
  } catch (e) { ok(`${tag} 단계 · 그림 오류`, false, e.stack); }
  if (!checkGrader) return;
  for (const net of ['type', 'given']) {
    const opt = { ...OPT(), net }, RTv = ctx.SET('as', opt, null);
    const typed = net === 'type' && !sc.rows;
    const mkSt = () => ({ sc, sol, typed, nRows: typed ? sol.ask.filter(r => r.req).length + 1 : sol.ask.length, vals: {}, marks: null, revealed: false });
    RTv.st = mkSt(); X.rtAsRevealDo();
    const vals = { ...RTv.st.vals };
    Object.keys(vals).forEach(k => { vals[k] = String(vals[k]).split(' / ')[0]; if (/^\(|^\?$/.test(vals[k])) vals[k] = ''; });
    let order = [...Array(RTv.st.nRows).keys()];
    if (typed) order = order.sort(() => Math.random() - 0.5);
    const st = mkSt(); st.nRows = RTv.st.nRows;
    order.forEach((src, dst) => sol.ask.length && Object.keys(vals).forEach(k => { const m = k.match(/^r(\d+)_(\w+)$/); if (m && +m[1] === src) st.vals[`r${dst}_${m[2]}`] = vals[k]; }));
    Object.keys(vals).forEach(k => { if (!/^r\d+_/.test(k)) st.vals[k] = vals[k]; });
    RTv.st = st; X.rtAsCheck();
    ok(`${tag} ${net} 정답 그대로 → 만점`, st.score[0] === st.score[1] && st.score[1] > 0 && !st.missing.length && !Object.values(st.marks).includes(false), [st.score, st.missing.map(r => r.cidr), Object.entries(st.marks).filter(e => e[1] === false)]);
    const tie = sol.ask.findIndex(r => r.alts.length > 1 && !r.nhOpen);
    if (tie >= 0) {
      const st2 = { ...mkSt(), vals: { ...st.vals }, nRows: st.nRows };
      const i2 = typed ? order.indexOf(sol.ask.filter(r => r.req).concat(sol.ask.filter(r => !r.req)).indexOf(sol.ask[tie])) : tie;
      st2.vals[`r${i2}_nh`] = sol.ask[tie].alts[1].nh; if (sc.cols.includes('if')) st2.vals[`r${i2}_if`] = sol.ask[tie].alts[1].ifc;
      RTv.st = st2; X.rtAsCheck();
      ok(`${tag} 같은 비용 다른 길도 정답`, st2.score[0] === st2.score[1], [st2.score, sol.ask[tie].cidr]);
    }
    const gradedKey = Object.keys(st.marks).find(k => st.marks[k] === true && /_cost$/.test(k)) || Object.keys(st.marks).find(k => st.marks[k] === true && /^r\d+_nh$/.test(k));
    if (gradedKey) {
      const st3 = { ...mkSt(), vals: { ...st.vals }, nRows: st.nRows };
      st3.vals[gradedKey] = /_cost$/.test(gradedKey) ? String(+st.vals[gradedKey] + 1) : '1.2.3.4';
      RTv.st = st3; X.rtAsCheck();
      ok(`${tag} 칸 하나 틀림 → 하나만 틀림`, st3.score[1] - st3.score[0] === 1 && st3.marks[gradedKey] === false, [st3.score, gradedKey]);
    }
    if (typed) {
      const st4 = { ...mkSt(), vals: { ...st.vals }, nRows: st.nRows };
      const victim = Object.keys(st4.vals).find(k => /^r\d+_net$/.test(k) && sol.ask.find(r => r.req && r.cidr.split('/')[0] === st4.vals[k]));
      const vi = victim.match(/^r(\d+)/)[1]; Object.keys(st4.vals).forEach(k => { if (k.startsWith(`r${vi}_`)) st4.vals[k] = ''; });
      RTv.st = st4; X.rtAsCheck();
      ok(`${tag} 줄 빠짐 → 빠진 네트워크 1개`, st4.missing.length === 1 && st4.score[0] < st4.score[1], [st4.missing.length, st4.score]);
    }
  }
}

// 2a. 기출 원본 + 기존 변형(rtAsMake)
const keys = ['p83', 'p95', 'y2018', 'y2019', 'y2020', 'y2021', 'y2024', 'y2025'];
for (let it = 0; it < Math.max(20, Math.floor(NUM / 2)); it++) for (const key of keys) {
  for (const rand of [false, true]) {
    if (!rand && it > 0 && key !== 'p95') continue;
    let sc;
    try { sc = X.rtAsMake(key, rand, key === 'p95' ? X.RT_AS_TPL.p95.targets[it % 8] : null); } catch (e) { ok(`${key} 생성`, false, e.message); continue; }
    verifyScenario(sc, `${key}${rand ? '*' : ''}`, true);
  }
}

// 2b. 새 무작위 생성기(2b_gen.js): 모든 꼴 × 난이도 × 세부 조건 대규모 검증
const GEN_EACH = Math.max(8, Math.floor(NUM / 10));
for (const [preset] of X.RT_PRESETS) {
  for (const lv of ['easy', 'mid', 'hard']) {
    for (let i = 0; i < GEN_EACH; i++) {
      let sc;
      try { sc = X.rtAsGen(preset, lv, {}); nGen++; } catch (e) { ok(`gen:${preset}:${lv}`, false, e.message); continue; }
      if (sc.cfg) ok(`gen:${preset}:${lv} 유일성 통과`, X.rtGenOk(sc, sc.sol, sc.cfg).length === 0, X.rtGenOk(sc, sc.sol, sc.cfg));
      ok(`gen:${preset}:${lv} 애매한 줄 없음`, !sc.sol.rows.some(r => r.amb));
      ok(`gen:${preset}:${lv} 필수 줄 미확정 없음`, !sc.sol.ask.filter(r => r.req).some(r => r.nhOpen || r.ifOpen));
      verifyScenario(sc, `gen:${preset}:${lv}`, i < 6);
    }
  }
}
// 세부 조건 조합 검증 (/26 · /28 · 수퍼넷 · LP 여러 값 · 동점 있음/없음 · 헤더 · RIP/OSPF)
const G_COMBOS = [
  { nAs: 2, lp: 'multi' }, { nAs: 2, sup: 'on', n: 26 }, { nAs: 3, sup: 'on', n: 28 },
  { proto: 'rip', tie: 'yes' }, { proto: 'ospf', tie: 'yes' }, { proto: 'ospf', tie: 'no', hdr: 'on' },
  { nAs: 2, proto: 'rip', lp: 'multi', tie: 'yes', hdr: 'on', n: 26 },
  { nAs: 3, proto: 'ospf', sup: 'on', lp: 'multi', tie: 'no', hdr: 'on', n: 28 },
];
for (const g of G_COMBOS) {
  for (const lv of ['easy', 'mid', 'hard']) {
    for (let i = 0; i < Math.max(3, Math.floor(NUM / 60)); i++) {
      let sc;
      try { sc = X.rtAsGen('free', lv, g); nGen++; } catch (e) { ok(`gen:combo:${lv}`, false, [g, e.message]); continue; }
      ok(`gen:combo:${lv} 유일성`, X.rtGenOk(sc, sc.sol, sc.cfg).length === 0);
      verifyScenario(sc, `gen:combo:${lv}`, i === 0);
    }
  }
}

// 2018 수퍼넷: AS 안 .192/26 한 줄로 써도 정답, AS 100 을 /27 로 쓰면 틀림 + 안내
{
  const sc = X.rtAsMake('y2018', false), sol = sc.sol, RTv = ctx.SET('as', OPT(), null);
  const st = { sc, sol, typed: true, nRows: 20, vals: {}, marks: null };
  let i = 0;
  sol.ask.filter(r => r.req && !['202.31.20.192/27', '202.31.20.224/27'].includes(r.cidr)).forEach(r => { st.vals[`r${i}_net`] = r.cidr.split('/')[0]; st.vals[`r${i}_mask`] = '/' + r.n; st.vals[`r${i}_cost`] = r.costOpen ? '' : String(r.cost); st.vals[`r${i}_nh`] = r.alts[0].nh; i++; });
  Object.assign(st.vals, { [`r${i}_net`]: '202.31.20.192', [`r${i}_mask`]: '255.255.255.192', [`r${i}_cost`]: '6', [`r${i}_nh`]: '202.31.20.162' });
  RTv.st = st; X.rtAsCheck();
  ok('2018 AS 안 /26 묶음 → 만점', st.score[0] === st.score[1] && !st.missing.length, [st.score, st.missing.map(r => r.cidr)]);
  st.vals[`r${i + 1}_net`] = '210.92.10.32'; st.vals[`r${i + 1}_mask`] = '/27'; X.rtAsCheck();
  ok('2018 /27 따로 쓰면 수퍼넷 안내', st.extraNote.some(x => x.includes('210.92.10.0/24')), st.extraNote);
}
// AS 밖 Cost '후보식으로 채점' 설정
{
  const sc = X.rtAsMake('y2020', false), sol = sc.sol, RTv = ctx.SET('as', { ...OPT(), ext: 'cand', net: 'given' }, null);
  RTv.st = { sc, sol, typed: false, nRows: sol.ask.length, vals: {}, marks: null };
  X.rtAsRevealDo(); const v = RTv.st.vals; Object.keys(v).forEach(k => { v[k] = String(v[k]).split(' / ')[0].replace(/[()]/g, ''); });
  RTv.st.marks = null; X.rtAsCheck();
  const i = sol.ask.findIndex(r => r.cidr === '210.92.10.32/27');
  ok('후보식 채점: 102 정답', RTv.st.marks[`r${i}_cost`] === true && RTv.st.score[0] === RTv.st.score[1], [RTv.st.marks[`r${i}_cost`], RTv.st.score]);
}

// ── 5. RIP · Dijkstra · OSPF 비용 · 포워딩 ──
function refRip(table, msg, from) {
  const out = JSON.parse(JSON.stringify(table));
  for (const n of Object.keys(msg)) { const h = Math.min(16, msg[n].cost + 1); if (!(n in out)) out[n] = { cost: h, nh: from }; else if (out[n].nh === from) out[n] = { ...out[n], cost: h }; else if (h < out[n].cost) out[n] = { ...out[n], cost: h, nh: from }; }
  return out;
}
{
  const L = X.rtRipBuild('net', X.RT_RIP_LEC), o = L.res.out;
  ok('강의 p.16 · 2024-3 갱신', [['Net1', 2, 'A'], ['Net2', 3, 'B'], ['Net3', 5, 'B'], ['Net4', 6, 'C'], ['Net5', 6, 'B']].every(([n, c, h]) => o[n].cost === c && o[n].nh === h), o);
  const V = X.rtRipBuild('v1', X.RT_RIP_2019), p = V.res.out;
  const want = [['192.168.1.0', 24, 2, '160.1.1.1', 'S0'], ['10.0.0.0', 8, 6, '160.2.2.2', 'S1'], ['200.10.10.0', 24, 6, '160.3.3.3', 'S2'], ['202.31.20.0', 24, 7, '160.2.2.2', 'S1'], ['150.10.0.0', 16, 4, '160.2.2.2', 'S1']];
  ok('2019-3 RIPv1 갱신(정답_대조표)', want.every(([n, m, c, h, f]) => p[n].mask === m && p[n].cost === c && p[n].nh === h && p[n].ifc === f) && V.nets.length === 5, p);
}
for (let i = 0; i < NUM * 5; i++) {
  const R = i % 2 ? X.rtRipRandNet() : X.rtRipRandV1(), ref = refRip(R.table, R.msg, R.from);
  ok('RIP 무작위 = p.14 참조', R.nets.every(n => ref[n].cost === R.res.out[n].cost && ref[n].nh === R.res.out[n].nh), { t: R.table, m: R.msg });
  if (R.v1) {
    ok('RIPv1 마스크 = 클래스', R.nets.every(n => { const a = +n.split('.')[0]; return R.res.out[n].mask === (a < 128 ? 8 : a < 192 ? 16 : 24); }));
    const fIf = Object.values(R.table).find(e => e.nh === R.from).ifc;
    ok('RIPv1 새 · 교체 줄 Interface = 받은 이웃 쪽', R.nets.every(n => (['new', 'same', 'small'].includes(R.res.why[n]) ? R.res.out[n].ifc === fIf : R.res.out[n].ifc === R.table[n].ifc)));
  }
  ok('RIP 경우 섞임', new Set(Object.values(R.res.why)).size >= 3);
  X.rtRipLaneSvg(R, i % R.nets.length, idx => idx <= i % R.nets.length); X.rtRipFlowSvg(R.res.why[R.nets[0]]);
}
for (let i = 0; i < NUM * 3; i++) {
  ctx.SET('ospf', { ...OPT(), lv: ['easy', 'mid', 'hard'][i % 3] }, null);
  const g = X.rtNewGraph(), d = Array(g.n).fill(Infinity); d[0] = 0;
  for (let k = 0; k < g.n; k++) g.E.forEach(e => { if (d[e.a] + e.w < d[e.b]) d[e.b] = d[e.a] + e.w; if (d[e.b] + e.w < d[e.a]) d[e.a] = d[e.b] + e.w; });
  ok('Dijkstra = 벨만-포드', JSON.stringify(d) === JSON.stringify(g.res.dist), [d, g.res.dist]);
}
[[1e8, 1], [5e7, 2], [2e7, 5], [1e7, 10], [2048000, 48], [1544000, 64], [128000, 781], [64000, 1562], [56000, 1785], [1e9, 1]].forEach(([b, c]) => ok(`OSPF 비용 ${b}`, X.rtCost(b) === c));
for (const lv of ['easy', 'mid', 'hard']) for (const lpm of [false, true]) for (let i = 0; i < NUM; i++) {
  ctx.SET('fwd', { ...OPT(), lv, lpm }, null);
  const it = X.RT_GEN.lpmPick();
  ok('포워딩 문항 = 보기 선택', it.kind === 'choice' && it.opts.length >= 3);
}
const seenCats = new Set();
for (let i = 0; i < NUM * 3; i++) {
  ctx.SET('exam', { ...OPT(), lv: ['easy', 'mid', 'hard'][i % 3] }, null);
  const k = X.RT_EXAM_KINDS[i % X.RT_EXAM_KINDS.length], it = X.RT_GEN[k]();
  seenCats.add(it.cat);
  ok('OX 아님', !(it.kind === 'choice' && it.opts.every(o => /^[OX]$/.test(o))) && !/맞으면|틀리면|O\/X|OX/.test(it.q), it.q);
  if (k === 'ospfCost') ok('OSPF 비용 정답 = 10^8/bps 버림', it.check(it.ans));
}
ok('실전 세트 종류에 ip route · 관리 거리 없음', !X.RT_EXAM_KINDS.some(k => /ipCmd|adNum|adPick/.test(k)) && !('ipCmd' in X.RT_GEN) && !('adNum' in X.RT_GEN), X.RT_EXAM_KINDS);
{ ctx.SET('ospf', { ...OPT(), lv: 'easy' }, null); const seen = new Set(); for (let i = 0; i < 400; i++) { const it = X.RT_GEN.ospfCost(); seen.add(it.ans + '|' + /20Mbps|50Mbps/.test(it.q)); } ok('쉬움에 20Mbps · 50Mbps 나옴', [...seen].some(s => s === '5|true') && [...seen].some(s => s === '2|true'), [...seen]); }
const src = fs.readFileSync(FILE, 'utf8');
ok('플러그인에 ip route 명령 · 스텁 문항 없음', !/ip route|스텁/.test(src.replace(/\/\/.*$/gm, '')));
console.log(`계산 검사: 통과 ${pass} · 실패 ${fail} (참조 비교 줄 ${nRef}개 · 무작위 생성 ${nGen}개 [시도 ${X.RT_GEN_STAT.tries} · 실패 ${X.RT_GEN_STAT.fail}], 문항 종류 ${[...seenCats].join(' · ')})`);
process.exit(fail ? 1 : 0);
