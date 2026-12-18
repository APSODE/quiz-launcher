// NAT · PAT 플러그인(10_NAT_PAT.js) 계산 검사 — tools/cn-calc.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 참조 구현과 비교)
//  참조 구현: 'IP:포트' 문자열 열쇠의 Map 두 개(안 → 밖, 밖 → 안)를 가진 NAT 장치를 따로 만들어 패킷을 실제로 흘려 본다(플러그인과 다른 방식).
//  사용: node tools/cn-nat-check.js [무작위 횟수=4000]      (플러그인 경로 바꾸기: NAT_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-nat-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PLUGIN = process.env.NAT_PLUGIN ? path.resolve(process.env.NAT_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '10_NAT_PAT.js');
const N = +process.argv[2] || 4000;

function loadEngine() {
  const ctx = vm.createContext(Object.create(null));
  vm.runInContext(`
    var __noop = new Proxy(function () {}, { get: function (t, k) { return k === Symbol.toPrimitive ? function () { return ''; } : __noop; }, apply: function () { return __noop; }, construct: function () { return __noop; } });
    var document = __noop, window = this, localStorage = __noop, console = { log: function () {}, warn: function () {} };
    var __reg = null; function registerPractice(m) { __reg = m; } function escHtml(s) { return String(s); }
    function prRand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }`, ctx);
  vm.runInContext(fs.readFileSync(PLUGIN, 'utf8'), ctx, { filename: path.basename(PLUGIN), timeout: 2000 });
  const call = (fn, ...a) => {
    ctx.__x = JSON.stringify(a);
    return JSON.parse(vm.runInContext(`(function () { var r = ${fn}.apply(null, JSON.parse(__x)); return r === undefined ? 'null' : JSON.stringify(r); })()`, ctx, { timeout: 2000 }));
  };
  const get = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  return { call, get, reg: () => get('__reg && { id: __reg.id, subject: __reg.subject, exams: __reg.exams, title: __reg.title }') };
}

// ── 참조 구현: NAT 장치 ──
class RefNat {
  constructor(kind, rows) { this.kind = kind; this.o = new Map(); this.i = new Map(); (rows || []).forEach(r => this.add(r)); }
  key(ip, port) { return this.kind === 'pat' ? `${ip}|${port}` : ip; }
  add(r) { this.o.set(this.key(r.li, r.lp), [r.gi, r.gp]); this.i.set(this.key(r.gi, r.gp), [r.li, r.lp]); }
  // 패킷 = 'SRC>DST' 모양 문자열 둘로 다룬다
  pass(p, dir) {
    const [sip, sp, dip, dp] = [p.sip, p.sp, p.dip, p.dp];
    if (dir === 'out') {
      const m = this.o.get(this.key(sip, sp)); if (!m) return null;
      return { sip: m[0], sp: this.kind === 'pat' ? m[1] : sp, dip, dp };
    }
    const m = this.i.get(this.key(dip, dp)); if (!m) return null;
    return { sip, sp, dip: m[0], dp: this.kind === 'pat' ? m[1] : dp };
  }
}
const reply = p => ({ sip: p.dip, sp: p.dp, dip: p.sip, dp: p.sp });
function refLegs(kind, rows, start, dir) {
  const d = new RefNat(kind, rows), a = d.pass(start, dir); if (!a) return null;
  const b = reply(a), c = d.pass(b, dir === 'out' ? 'in' : 'out');
  return [a, b, c];
}
function refSim(setup, events) {
  const d = new RefNat(setup.kind, []), isNew = [], fail = [], rows = [];
  const ports = (setup.ports || []).slice(), pool = (setup.pool || []).slice(), sent = [];
  events.forEach((e, k) => {
    if (e.t === 'resp') {
      const out = sent[e.ref];                          // 인터넷으로 나간 패킷
      const back = out ? d.pass(reply(out), 'in') : null;
      isNew.push(false); fail.push(false); sent.push(null);
      if (!back || back.dip !== events[e.ref].sip || (setup.kind === 'pat' && back.dp !== events[e.ref].sp)) throw new Error('응답이 원래 컴퓨터로 못 감 ' + JSON.stringify({ k, e }));
      return;
    }
    const before = d.o.size;
    if (setup.kind === 'pat') { const r = { li: e.sip, lp: e.sp, gi: setup.pub, gp: ports.shift() }; d.add(r); rows.push(r); }
    else if (pool.length) { const r = { li: e.sip, gi: pool.shift() }; d.add(r); rows.push(r); }
    isNew.push(d.o.size > before); fail.push(d.o.size === before);
    sent.push(d.pass(e, 'out'));
  });
  return { isNew, fail, rows };
}
const isPriv = ip => { const a = ip.split('.').map(Number); return a[0] === 10 || (a[0] === 172 && a[1] >= 16 && a[1] <= 31) || (a[0] === 192 && a[1] === 168); };

let fail = 0, pass = 0;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function ok(name, v, info) { if (v) pass++; else { fail++; if (fail < 40) console.log('실패 · ' + name + (info ? ' · ' + info : '')); } }
const E = loadEngine();
const P = (sip, sp, dip, dp) => ({ sip, sp, dip, dp });

// 1) 등록 정보
const reg = E.reg();
ok('registerPractice: id nat · 컴퓨터네트워크 · 기말고사', reg && reg.id === 'nat' && reg.subject === '컴퓨터네트워크' && eq(reg.exams, ['기말고사']), JSON.stringify(reg));

// 2) 수업 예제 그대로 (슬라이드 숫자)
const EX = E.get('NAT_EXAMPLES');
const p19 = { kind: 'pat', rows: EX.pat.rows };
ok('p.19 A 10.6.6.61:2222 → 82.6.4.2:443 ⇒ SRC 32.8.2.66:7777', eq(E.call('natTranslate', p19, P('10.6.6.61', 2222, '82.6.4.2', 443), 'out').p, P('32.8.2.66', 7777, '82.6.4.2', 443)));
ok('p.19 B 10.6.6.62:3333 → 28.2.4.6:80 ⇒ 32.8.2.66:8888', eq(E.call('natTranslate', p19, P('10.6.6.62', 3333, '28.2.4.6', 80), 'out').p, P('32.8.2.66', 8888, '28.2.4.6', 80)));
ok('p.19 C 10.6.6.63:3333 (B 와 같은 사설 포트) ⇒ 32.8.2.66:9999', eq(E.call('natTranslate', p19, P('10.6.6.63', 3333, '28.2.4.6', 80), 'out').p, P('32.8.2.66', 9999, '28.2.4.6', 80)));
ok('p.20 82.6.4.2:443 → 32.8.2.66:7777 ⇒ DST 10.6.6.61:2222', eq(E.call('natTranslate', p19, P('82.6.4.2', 443, '32.8.2.66', 7777), 'in').p, P('82.6.4.2', 443, '10.6.6.61', 2222)));
ok('p.20 28.2.4.6:80 → 32.8.2.66:8888 ⇒ 10.6.6.62:3333', eq(E.call('natTranslate', p19, P('28.2.4.6', 80, '32.8.2.66', 8888), 'in').p, P('28.2.4.6', 80, '10.6.6.62', 3333)));
ok('p.20 28.2.4.6:80 → 32.8.2.66:9999 ⇒ 10.6.6.63:3333', eq(E.call('natTranslate', p19, P('28.2.4.6', 80, '32.8.2.66', 9999), 'in').p, P('28.2.4.6', 80, '10.6.6.63', 3333)));
ok('수업 예제 ② PAT(B) 세 단계', eq(E.call('natLegs', p19, EX.pat.start, 'out').legs, [P('32.8.2.66', 8888, '28.2.4.6', 80), P('28.2.4.6', 80, '32.8.2.66', 8888), P('28.2.4.6', 80, '10.6.6.62', 3333)]));
const p16 = { kind: 'dyn', rows: EX.dyn.rows };
ok('p.16 A 10.7.7.71:1111 → 86.8.6.6:443 ⇒ 54.5.4.1:1111 (포트 그대로)', eq(E.call('natTranslate', p16, P('10.7.7.71', 1111, '86.8.6.6', 443), 'out').p, P('54.5.4.1', 1111, '86.8.6.6', 443)));
ok('p.16 C ⇒ 54.5.4.3:3333', eq(E.call('natTranslate', p16, P('10.7.7.73', 3333, '86.8.6.8', 443), 'out').p, P('54.5.4.3', 3333, '86.8.6.8', 443)));
const simD = E.call('natSimulate', EX.simDyn.setup, EX.simDyn.events);
ok('p.16 사건 A · B · C · D → .1 · .2 · .3 · no IP available', eq(simD.steps.map(s => s.fail ? '없음' : s.row.gi), ['54.5.4.1', '54.5.4.2', '54.5.4.3', '없음']) && eq(simD.steps.map(s => s.isNew), [true, true, true, false]));
const p14 = { kind: 'static', rows: EX.static.rows };
ok('p.14 54.4.5.9:7772 → 73.8.2.33:80 ⇒ DST 10.2.2.33:80 / 응답 10.2.2.33:80 ⇒ SRC 73.8.2.33:80', eq(E.call('natLegs', p14, EX.static.start, 'in').legs,
  [P('54.4.5.9', 7772, '10.2.2.33', 80), P('10.2.2.33', 80, '54.4.5.9', 7772), P('73.8.2.33', 80, '54.4.5.9', 7772)]));
const p18 = E.call('natSimulate', { kind: 'pat', pub: '212.31.126.65', ports: [1111, 1222, 1333] },
  [{ t: 'out', sip: '192.168.0.2', sp: 111, dip: '1.1.1.1', dp: 80 }, { t: 'out', sip: '192.168.0.2', sp: 222, dip: '1.1.1.1', dp: 80 }, { t: 'out', sip: '192.168.0.3', sp: 333, dip: '1.1.1.1', dp: 80 }]);
ok('p.18 표: 192.168.0.2:111 → 212.31.126.65:1111 · .2:222 → 1222 · .3:333 → 1333', eq(p18.rows, [{ li: '192.168.0.2', lp: 111, gi: '212.31.126.65', gp: 1111 }, { li: '192.168.0.2', lp: 222, gi: '212.31.126.65', gp: 1222 }, { li: '192.168.0.3', lp: 333, gi: '212.31.126.65', gp: 1333 }]));
const simP = E.call('natSimulate', EX.simPat.setup, EX.simPat.events);
ok('③ 수업 예제 PAT: 응답은 새 줄 X, 공인 포트 7777 · 8888 · 9999', eq(simP.steps.map(s => s.isNew), [true, false, true, true]) && eq(simP.rows.map(r => r.gp), [7777, 8888, 9999]));
ok('p.7 사설 대역 판정', E.call('natIsPrivate', '10.0.0.1') && E.call('natIsPrivate', '172.16.0.1') && E.call('natIsPrivate', '172.31.255.255') && !E.call('natIsPrivate', '172.32.0.1') && !E.call('natIsPrivate', '172.15.0.1') && E.call('natIsPrivate', '192.168.10.5') && !E.call('natIsPrivate', '192.169.0.1'));
ok('표에 없는 공인 포트로 들어오면 줄 없음(null)', E.call('natTranslate', p19, P('82.6.4.2', 443, '32.8.2.66', 7778), 'in').p === null);

// 3) 기출 문항 (정답_대조표 2026-12-18) — OX 다섯 · 빈칸 하나가 은행에 있고 정답이 같은지
const OX = E.get('NAT_OX'), BL = E.get('NAT_BLANK');
const exam = { '2018 기말 ⑨': true, '2020 기말 ④': true, '2021 기말 ②': true, '2024 기말 ⑫': true, '2025 기말 ⑦': true };
for (const [k, a] of Object.entries(exam)) { const it = OX.find(x => x.src === k); ok(`기출 ${k} 있음 · 정답 ${a ? 'O' : 'X'}`, !!it && it.a === a); }
const b25 = BL.find(x => x.src === '2025 기말 2-③');
ok('기출 2025 빈칸 ③ PAT · NAT 오버로딩 정답, 동적 NAT · MTU 오답', !!b25 && E.call('natBlankCheck', 'PAT', b25).ok && E.call('natBlankCheck', 'NAT 오버로딩', b25).ok && E.call('natBlankCheck', ' pat ', b25).ok
  && !E.call('natBlankCheck', '동적 NAT', b25).ok && E.call('natBlankCheck', '동적 NAT', b25).why.includes('1:1') && !E.call('natBlankCheck', 'MTU', b25).ok);
ok('OX 모두 쪽 번호 · 해설 · 문장 겹침 없음', OX.every(x => /^p\.\d/.test(x.p) && x.why && typeof x.a === 'boolean') && new Set(OX.map(x => x.q)).size === OX.length, String(OX.length));
ok('OX 은 O · X 가 둘 다 넉넉히 (각 8개 이상)', OX.filter(x => x.a).length >= 8 && OX.filter(x => !x.a).length >= 8);
ok('빈칸 모두 정답 자기 자신을 받음', BL.every(b => b.a.every(a => E.call('natBlankCheck', a, b).ok)));

// 4) ② 무작위: 플러그인 생성기 → 플러그인 natLegs 와 참조 장치 비교 + 생성기 조건
let dupSeen = 0, pat = 0, kinds = { pat: 0, dyn: 0, static: 0 }, inDir = 0;
for (let n = 0; n < N; n++) {
  const kind = ['pat', 'dyn', 'static'][n % 3];
  const c = E.call('natNewPktCase', kind); kinds[c.kind]++;
  const mine = E.call('natLegs', { kind: c.kind, rows: c.rows }, c.start, c.dir), ref = refLegs(c.kind, c.rows, c.start, c.dir);
  ok(`② ${kind} 세 단계 = 참조 장치`, !!mine && !!ref && eq(mine.legs, ref), JSON.stringify(c));
  ok(`② ${kind} 사설 · 공인 구분`, c.rows.every(r => isPriv(r.li) && !isPriv(r.gi)) && c.servers.every(s => !isPriv(s)), JSON.stringify(c.rows));
  ok(`② ${kind} 응답이 처음 보낸 쪽으로 돌아옴`, eq(mine.legs[2], reply(c.dir === 'out' ? c.start : { sip: c.start.sip, sp: c.start.sp, dip: mine.row.li, dp: c.start.dp })) || c.dir === 'in' && eq(mine.legs[2].dip, c.start.sip));
  if (c.kind === 'pat') {
    pat++;
    const keys = c.rows.map(r => r.li + ':' + r.lp), gps = c.rows.map(r => r.gp);
    ok('② PAT 줄은 (사설 IP, 포트) 가 겹치지 않고 공인 포트도 겹치지 않음', new Set(keys).size === keys.length && new Set(gps).size === gps.length && c.rows.every(r => r.gi === c.pub));
    if (c.rows.some(r => r !== mine.row && r.lp === c.start.sp && r.li !== c.start.sip)) dupSeen++;
  } else {
    ok('② 정적 · 동적 줄은 사설 IP 가 겹치지 않음', new Set(c.rows.map(r => r.li)).size === c.rows.length && new Set(c.rows.map(r => r.gi)).size === c.rows.length);
    if (c.dir === 'in') inDir++;
  }
  // 칸 채점: 정답 12칸 모두 맞음, 처음 패킷을 그대로 베끼면 바뀌는 칸은 틀림
  const info = c.dir === 'out' ? [['out'], ['swap', 'net'], ['in']] : [['in'], ['swap', 'in'], ['out']];
  const prevs = [c.start, mine.legs[0], mine.legs[1]], hosts = {};
  let allOk = true, copyOk = true;
  info.forEach(([op, side], i) => ['sip', 'sp', 'dip', 'dp'].forEach(f => {
    const ctx = { ans: mine.legs[i], prev: prevs[i], op, side, kind: c.kind, rows: c.rows, row: mine.row, hosts };
    if (!E.call('natPktCheck', f, String(mine.legs[i][f]), ctx).ok) allOk = false;
    const r = E.call('natPktCheck', f, String(prevs[i][f]), ctx);
    if (r.ok !== (prevs[i][f] === mine.legs[i][f])) copyOk = false;
    if (!r.ok && !r.why) copyOk = false;                       // 베끼기 실수에는 늘 안내가 있어야 함
  }));
  ok(`② ${kind} 정답 12칸 모두 맞음`, allOk);
  ok(`② ${kind} 앞 단계 베끼기 → 바뀐 칸만 틀림 + 안내`, copyOk, JSON.stringify(c));
}
ok(`② PAT 문제 중 사설 포트 겹침(p.19 B · C)이 자주 나옴 (${dupSeen}/${pat})`, dupSeen / pat > 0.3);
ok(`② 정적 NAT 는 바깥에서 먼저 접속(p.14)도 나옴 (${inDir})`, inDir > N / 3 * 0.4);

// 5) ③ 무작위: natSimulate = 참조 장치, 생성기 조건
let failSeen = 0, respSeen = 0;
for (let n = 0; n < N; n++) {
  const kind = n % 2 ? 'pat' : 'dyn';
  const c = E.call('natNewSimCase', kind), sim = E.call('natSimulate', c.setup, c.events);
  let ref;
  try { ref = refSim(c.setup, c.events); } catch (e) { ok('③ 참조 장치 오류 없음', false, e.message + JSON.stringify(c)); continue; }
  ok(`③ ${kind} 새 줄 여부 = 참조`, eq(sim.steps.map(s => s.isNew), ref.isNew) && eq(sim.steps.map(s => s.fail), ref.fail), JSON.stringify(c));
  ok(`③ ${kind} 마지막 표 = 참조`, eq(sim.rows, ref.rows));
  const outs = c.events.filter(e => e.t === 'out');
  ok(`③ ${kind} 같은 출발지(${kind === 'pat' ? 'IP:포트' : 'IP'})를 두 번 내보내지 않음`, new Set(outs.map(e => kind === 'pat' ? e.sip + ':' + e.sp : e.sip)).size === outs.length);
  ok(`③ ${kind} 응답은 앞의 성공한 사건만 가리킴`, c.events.every((e, k) => e.t !== 'resp' || (e.ref < k && c.events[e.ref].t === 'out' && !sim.steps[e.ref].fail)));
  if (kind === 'pat') ok('③ PAT 공인 포트 수 = 나가는 사건 수, 겹치지 않음', c.setup.ports.length === outs.length && new Set(c.setup.ports).size === outs.length);
  if (sim.steps.some(s => s.fail)) failSeen++;
  respSeen += c.events.filter(e => e.t === 'resp').length ? 1 : 0;
  // 칸 채점: 정답 · 흔한 실수
  let idx = 0, allOk = true;
  c.events.forEach((e, k) => {
    const st = sim.steps[k], ctx = { kind: c.setup.kind, step: st, ev: e, setup: c.setup, k, rowIndex: e.t === 'out' && !st.fail ? idx++ : undefined };
    if (!E.call('natSimCheck', 'new', st.isNew ? 'O' : 'X', ctx).ok) allOk = false;
    if (e.t === 'resp') ok('③ 응답에 O → 새 줄 아님 안내', E.call('natSimCheck', 'new', 'O', ctx).why.includes('응답 패킷은'));
    if (e.t !== 'out') return;
    if (st.fail) {
      if (!E.call('natSimCheck', 'gi', '없음', ctx).ok) allOk = false;
      ok('③ 할당 실패 칸에 IP → 없음 안내', E.call('natSimCheck', 'gi', c.setup.pool[0], ctx).why.includes('없음'));
      return;
    }
    if (!E.call('natSimCheck', 'gi', st.row.gi, ctx).ok) allOk = false;
    if (kind === 'pat') {
      if (!E.call('natSimCheck', 'gp', String(st.row.gp), ctx).ok) allOk = false;
      const r = E.call('natSimCheck', 'gp', String(e.sp), ctx);
      ok('③ PAT 사설 포트 그대로 → 안내', !r.ok && r.why.includes('사설 포트를 그대로'));
      const other = c.setup.ports.find(p => p !== st.row.gp);
      if (other != null) { const r2 = E.call('natSimCheck', 'gp', String(other), ctx); ok('③ PAT 다른 순번 공인 포트 → 새 줄 순번 안내', !r2.ok && r2.why.includes('번째 새 줄')); }
    } else {
      const other = c.setup.pool.find(p => p !== st.row.gi);
      const r2 = E.call('natSimCheck', 'gi', other, ctx); ok('③ 동적 풀 순서 틀림 → 차례 안내', !r2.ok && r2.why.includes('차례로'));
    }
  });
  ok(`③ ${kind} 정답 칸 모두 맞음`, allOk, JSON.stringify(c));
}
ok(`③ 동적 NAT 할당 실패(p.16 D)가 자주 나옴 (${failSeen})`, failSeen > N / 2 * 0.5);
ok(`③ 응답 사건이 늘 있음 (${respSeen}/${N})`, respSeen === N);

// 6) ② 고정 실수 안내 (수업 예제 p.19 ~ 20 의 B)
{
  const c = EX.pat, L = E.call('natLegs', p19, c.start, 'out'), base = { kind: 'pat', rows: c.rows, row: L.row, hosts: { '10.6.6.61': 'A', '10.6.6.62': 'B', '10.6.6.63': 'C' } };
  const a = Object.assign({ ans: L.legs[0], prev: c.start, op: 'out' }, base), b = Object.assign({ ans: L.legs[1], prev: L.legs[0], op: 'swap', side: 'net' }, base), cc = Object.assign({ ans: L.legs[2], prev: L.legs[1], op: 'in' }, base);
  const W = (f, v, ctx) => E.call('natPktCheck', f, v, ctx);
  ok('ⓐ 출발지 IP 안 바꿈 → 공인 IP 로', W('sip', '10.6.6.62', a).why.includes('공인 IP 로 바꿔야'));
  ok('ⓐ PAT 포트 안 바꿈 → 포트도', W('sp', '3333', a).why.includes('PAT 는 포트도'));
  ok('ⓐ C 의 줄(9999) → 사설 포트만 보고', W('sp', '9999', a).why.includes('사설 포트만 보고') && W('sp', '9999', a).why.includes('C(10.6.6.63)'));
  ok('ⓐ A 의 줄(7777) → 다른 줄', W('sp', '7777', a).why.includes('다른 줄'));
  ok('ⓐ 목적지 바꿈 → 출발지만', W('dip', '28.2.4.7', a).why.includes('출발지만'));
  ok('ⓐ 출발지 칸에 서버 → 뒤바꿈', W('sip', '28.2.4.6', a).why.includes('바꿔 적었어요'));
  ok('ⓐ IP 칸에 IP:포트 → 주소만', W('sip', '32.8.2.66:8888', a).why.includes('주소만'));
  ok('ⓑ 안 뒤바꿈 → 응답은 뒤바뀜', W('sip', '32.8.2.66', b).why.includes('뒤바뀌어요') && W('dp', '80', b).why.includes('뒤바뀌어요'));
  ok('ⓑ 인터넷 쪽에 사설 → 아직 공인', W('dip', '10.6.6.62', b).why.includes('아직 공인') && W('dp', '3333', b).why.includes('아직 공인'));
  ok('ⓒ 공인 그대로 → 사설로 되돌림', W('dip', '32.8.2.66', cc).why.includes('되돌려요') && W('dp', '8888', cc).why.includes('목적지 포트도'));
  ok('ⓒ C 로 보냄 → 포트로 줄 찾기', W('dip', '10.6.6.63', cc).why.includes('포트'));
  ok('ⓒ 출발지 바꿈 → 출발지는 그대로', W('sip', '32.8.2.66', cc).why.includes('그대로'));
  ok('정답 칸 쉼표 · 앞 콜론 받음', W('sp', '8,888', a).ok && W('dp', ':3333', cc).ok);
  ok('잘못된 IP 형식', W('sip', '32.8.2.666', a).why.includes('형식'));
  const d = EX.dyn, Ld = E.call('natLegs', p16, d.start, 'out');
  ok('동적: 포트 바꿈 → 포트는 그대로', E.call('natPktCheck', 'sp', '1234', { ans: Ld.legs[0], prev: d.start, op: 'out', kind: 'dyn', rows: d.rows, row: Ld.row }).why.includes('포트는 그대로'));
  ok('동적: B 의 공인(.2) → 다른 컴퓨터 줄', E.call('natPktCheck', 'sip', '54.5.4.2', { ans: Ld.legs[0], prev: d.start, op: 'out', kind: 'dyn', rows: d.rows, row: Ld.row, hosts: {} }).why.includes('다른 컴퓨터'));
  const s = EX.static, Ls = E.call('natLegs', p14, s.start, 'in');
  ok('정적 ⓑ 서버 응답 출발지에 공인 → 자기 사설 주소', E.call('natPktCheck', 'sip', '73.8.2.33', { ans: Ls.legs[1], prev: Ls.legs[0], op: 'swap', side: 'in', kind: 'static', rows: s.rows, row: Ls.row }).why.includes('사설 주소'));
}

// 7) ④ 주소 이름
for (let n = 0; n < 500; n++) {
  const c = E.call('natNewRoleCase');
  ok('④ 주소 수 = 목적지 NAT 있으면 4, 없으면 3', c.items.length === (c.destNat ? 4 : 3));
  ok('④ IL · OL 은 사설, IG · OG 는 공인', isPriv(c.a) && !isPriv(c.ig) && !isPriv(c.og) && (c.destNat ? isPriv(c.ol) : c.ol === c.og));
  c.items.forEach(it => {
    it.want.forEach(w => ok('④ 정답 받음', E.call('natRoleCheck', w, { want: it.want }).ok && E.call('natRoleCheck', E.get('NAT_ROLE_NAME')[w], { want: it.want }).ok));
    ['IL', 'IG', 'OG', 'OL'].filter(w => !it.want.includes(w)).forEach(w => { const r = E.call('natRoleCheck', w, { want: it.want }); ok('④ 오답 → 안내 있음', !r.ok && !!r.why); });
  });
}
ok('④ 목적지 공인이면 OG · OL 둘 다 정답(p.10)', E.call('natRoleCheck', 'outside local', { want: ['OG', 'OL'] }).ok && E.call('natRoleCheck', '아웃사이드 글로벌', { want: ['OG', 'OL'] }).ok);
ok('④ IL ↔ IG 헷갈림 → Local/Global 안내', E.call('natRoleCheck', 'IG', { want: ['IL'] }).why.includes('Local'));
ok('④ IL ↔ OL 헷갈림 → Inside/Outside 안내', E.call('natRoleCheck', 'OL', { want: ['IL'] }).why.includes('Inside'));

console.log(`\n계산 검사: 통과 ${pass} · 실패 ${fail}`);
process.exit(fail ? 1 : 0);
