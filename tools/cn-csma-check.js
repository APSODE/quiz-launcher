// CSMA/CA 백오프 플러그인(11_CSMA_CA.js) 계산 검사 — tools/cn-calc.js · B1 fg-check.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 참조 구현과 비교)
//  참조 구현: 1µs 씩 시간을 흘리며 단말마다 상태(DIFS 세기 · 슬롯 세기 · 타임아웃)를 따로 굴리는 시뮬레이터(플러그인의 '차례' 계산과 다른 방식).
//  사용: node tools/cn-csma-check.js [무작위 횟수=3000]      (플러그인 경로 바꾸기: CS_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm --name csma-calc-check -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-csma-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PLUGIN = process.env.CS_PLUGIN ? path.resolve(process.env.CS_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '11_CSMA_CA.js');
const N = +process.argv[2] || 3000;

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
    return JSON.parse(vm.runInContext(`(function () { var r = ${fn}.apply(null, JSON.parse(__x)); return r === undefined ? 'null' : JSON.stringify(r); })()`, ctx, { timeout: 4000 }));
  };
  const get = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  const run = (code) => JSON.parse(vm.runInContext(code, ctx, { timeout: 8000 }));
  return { call, get, run, ctx };
}
const E = loadEngine();
let pass = 0, fail = 0;
const ok = (name, v, info) => { if (v) pass++; else { fail++; console.log('실패 · ' + name + (info === undefined ? '' : ' · ' + JSON.stringify(info).slice(0, 400))); } };
const sec = (t) => console.log('\n── ' + t);

// ── 참조 구현: 1µs 단위 시뮬레이터 ──
// sc = { slot, difs, data, ack, to, st: [{ n, frames, draws }] } → 전송 사건 [{ t, senders, collide, cnt{n: 그 순간 카운터} }] | { asym }
function refSim(sc, maxT = 60000) {
  const S = sc.st.map(s => ({ n: s.n, left: s.frames, k: 0, cnt: null, di: 0, draws: s.draws.slice(), ph: s.frames > 0 ? 'difs' : 'done', dc: 0, sl: 0, ready: 0 }));
  let txEnd = -1, txWho = [], ackEnd = -1;
  const ev = [];
  for (let t = 0; t < maxT; t++) {
    // 1) 끝나는 것 처리
    if (t === txEnd) {
      if (txWho.length === 1) { ackEnd = t + sc.ack; const s = txWho[0]; s.left--; s.k = 0; s.cnt = null; s.ph = s.left > 0 ? 'difs' : 'done'; s.dc = 0; }
      else {
        // 충돌한 단말 말고 보낼 프레임이 남은 단말이 있으면 비대칭(그 단말이 언제 DIFS 를 시작하는지 슬라이드에 없음 — 플러그인은 그런 문제를 만들지 않음)
        if (S.some(s => txWho.indexOf(s) < 0 && s.ph !== 'done')) return { asym: true, ev };
        for (const s of txWho) { s.k++; s.cnt = null; s.ph = 'wait'; s.ready = t + sc.to; }
      }
      txWho = [];
    }
    for (const s of S) if (s.ph === 'wait' && t >= s.ready) { s.ph = 'difs'; s.dc = 0; }
    // 2) 지금 보내는 단말
    const busyNow = () => t < txEnd || t < ackEnd;
    if (!busyNow()) {
      const go = S.filter(s => s.ph === 'bo' && s.cnt === 0);
      if (go.length) {
        const cnt = {};
        for (const s of S) if (s.ph === 'bo' || s.ph === 'difs') cnt[s.n] = s.cnt;
        ev.push({ t, senders: go.map(s => s.n).sort(), collide: go.length > 1, cnt });
        for (const s of go) s.ph = 'tx';
        txWho = go; txEnd = t + sc.data;
      }
    }
    if (S.every(s => s.ph === 'done') && t >= ackEnd) return { ev };
    // 3) 1µs 흘리기
    const idle = !busyNow();
    for (const s of S) {
      if (s.ph === 'difs') {
        if (!idle) { s.dc = 0; continue; }
        s.dc++;
        if (s.dc === sc.difs) {
          if (s.cnt == null) { const m = Math.min(5 + s.k, 10); const v = s.draws[s.di++]; if (v == null || v < 0 || v > 2 ** m - 1) return { err: 'draw', ev }; s.cnt = v; }
          s.ph = 'bo'; s.sl = 0;
        }
      } else if (s.ph === 'bo') {
        if (!idle) { s.ph = 'difs'; s.dc = 0; s.sl = 0; continue; }
        s.sl++;
        if (s.sl === sc.slot) { s.cnt--; s.sl = 0; }
      }
    }
  }
  return { err: 'timeout', ev };
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// ════ 1. 수업 예제 p.20 ════
sec('1. 수업 예제 p.20 (A 5 → 7, C 8, 802.11b, DATA 300 · ACK 40)');
const lecSc = E.run(`JSON.stringify(csFromExample(CS_EXAMPLES.lec))`);
const lec = E.call('csSim', lecSc);
ok('차례 3개 · 오류 없음', lec.rounds.length === 3 && !lec.err && !lec.asym, lec);
const [r1, r2, r3] = lec.rounds;
ok('차례 1: A 가 50 + 5×20 = 150 에 보냄, C 는 8 → 3 정지', r1.senders.join() === 'A' && r1.start === 150 && r1.after.C === 3 && r1.before.C === 8 && r1.before.A === 5, r1);
ok('차례 1: DATA 150~450 · ACK 450~490', r1.end === 450 && r1.ackEnd === 490);
ok('차례 2: A 새 타이머 7(뽑음), C 3 이어감 → C 가 540 + 3×20 = 600 에 보냄, A 는 4', r2.drawn.A && r2.drawn.A.v === 7 && !r2.drawn.C && r2.senders.join() === 'C' && r2.start === 600 && r2.after.A === 4, r2);
ok('차례 3: A 4 이어감 → 990 + 80 = 1070', r3.senders.join() === 'A' && r3.start === 1070 && !r3.drawn.A && r3.before.A === 4, r3);
const lecRef = refSim(lecSc);
ok('참조 구현도 150 · 600 · 1070', lecRef.ev && lecRef.ev.map(e => e.t).join() === '150,600,1070', lecRef);

// ════ 2. 무작위 비교 ════
sec(`2. 플러그인 csSim ↔ 참조 구현(1µs 시뮬레이터) 무작위 ${N}회`);
let cmp = 0, asymN = 0, colN = 0;
for (let i = 0; i < N; i++) {
  const std = pick(['b', 'a']), sd = std === 'b' ? { slot: 20, difs: 50 } : { slot: 9, difs: 34 };
  const n = rint(1, 3), names = ['A', 'C', 'D'].slice(0, n);
  const small = Math.random() < 0.5;          // 작은 값에서 뽑으면 충돌이 잦다
  const st = names.map(nm => ({ n: nm, frames: rint(1, 3), draws: Array.from({ length: 14 }, () => small ? rint(0, 4) : rint(0, 31)) }));
  const sc = Object.assign({ std, data: pick([100, 150, 200, 300, 500]), ack: pick([30, 40, 60]), to: pick([40, 60, 80, 100]), t0: 0, st }, sd);
  const P = E.call('csSim', sc), R = refSim(sc);
  if (P.err) { ok('플러그인 오류 없음', false, { sc, err: P.err }); continue; }
  if (P.asym) { asymN++; ok('비대칭은 참조 구현도 비대칭', !!R.asym, { sc, R: R.ev && R.ev.length }); continue; }
  if (R.err || R.asym) { ok('참조 구현 정상', false, { sc, R }); continue; }
  const pe = P.rounds.map(r => ({ t: r.start, senders: r.senders.slice().sort(), collide: r.collide, cnt: r.after }));
  const same = pe.length === R.ev.length && pe.every((e, k) => e.t === R.ev[k].t && e.senders.join() === R.ev[k].senders.join() && e.collide === R.ev[k].collide &&
    JSON.stringify(Object.keys(e.cnt).sort().map(x => [x, e.cnt[x]])) === JSON.stringify(Object.keys(R.ev[k].cnt).sort().map(x => [x, R.ev[k].cnt[x]])));
  if (P.rounds.some(r => r.collide)) colN++;
  ok('차례마다 시각 · 보내는 단말 · 충돌 · 카운터 같음', same, { sc, pe, ref: R.ev });
  cmp++;
}
console.log(`  비교 ${cmp}건 (충돌 있는 경우 ${colN}) · 비대칭으로 뺀 경우 ${asymN}`);

// 큰 m 범위 값(충돌 뒤 32 이상)도 비교 — 값을 정해진 규칙으로 뽑아 양쪽에 같은 목록을 준다
sec('2-2. 충돌 뒤 넓어진 범위(m 6 ~ 10) 값으로 비교');
let wide = 0;
for (let i = 0; i < Math.round(N / 3); i++) {
  const std = pick(['b', 'a']), sd = std === 'b' ? { slot: 20, difs: 50 } : { slot: 9, difs: 34 };
  const same = rint(0, 6);
  const st = [{ n: 'A', frames: rint(1, 2), draws: [same] }, { n: 'C', frames: rint(1, 2), draws: [same] }];
  // 차례대로 m 을 알 수 없으니 플러그인 뽑기 함수로 값을 정하고(범위 확인은 플러그인 · 참조 둘 다 함), 같은 목록을 참조 구현에 준다
  const sc = Object.assign({ std, data: pick([100, 200, 300]), ack: pick([30, 40]), to: pick([50, 80]), t0: 0, st }, sd);
  const P = E.run(`(function () { var sc = ${JSON.stringify(sc)}; var r = csSim(sc, function (n, m) { return prRand(0, csMax(m)); }); return JSON.stringify(r); })()`);
  if (P.err || P.asym) { ok('두 단말 충돌 문제는 비대칭 없음', false, P.err || 'asym'); continue; }
  const sc2 = JSON.parse(JSON.stringify(sc)); sc2.st.forEach(s => { s.draws = P.draws[s.n]; });
  const R = refSim(sc2);
  const pe = P.rounds.map(r => r.start + ':' + r.senders.slice().sort().join('')), re = (R.ev || []).map(e => e.t + ':' + e.senders.join(''));
  ok('넓은 범위 값으로도 같음', !R.err && !R.asym && pe.join() === re.join(), { sc2, pe, re, R: R.err });
  if (P.rounds.some(r => r.drawn && Object.values(r.drawn).some(d => d.v > 31))) wide++;
}
console.log(`  32 이상 값이 실제로 쓰인 경우 ${wide}`);

// ════ 3. m · 범위 ════
sec('3. m = min(5 + 충돌 수, 10), 최대값 2^m − 1 (p.14)');
const ms = [0, 1, 2, 3, 4, 5, 6, 7, 10].map(k => E.call('csM', k));
ok('m: 5 6 7 8 9 10 10 10 10', ms.join() === '5,6,7,8,9,10,10,10,10', ms);
ok('최대값: m 5 → 31, m 10 → 1023', E.call('csMax', 5) === 31 && E.call('csMax', 10) === 1023);

// ════ 4. 문제 생성기 ════
sec('4. 문제 생성기 조건');
for (let i = 0; i < 300; i++) {
  const std = pick(['b', 'a']), n = pick([2, 3]);
  const c = E.call('csNewBasic', std, n), P = E.call('csSim', c);
  ok('① 충돌 없음 · 비대칭 없음 · 차례 2~5 · 값 남김 없음', !P.err && !P.asym && !P.unused && !P.rounds.some(r => r.collide) && P.rounds.length >= 2 && P.rounds.length <= 5, { c, P: P.err });
  ok('① 단말 수 · 표준 값(p.14)', c.st.length === n && (std === 'b' ? c.slot === 20 && c.difs === 50 : c.slot === 9 && c.difs === 34));
  const R = refSim(c);
  ok('① 참조 구현과 같은 시각', R.ev && R.ev.map(e => e.t).join() === P.rounds.map(r => r.start).join());
  const d = E.call('csNewCollide', std);
  if (!d) { ok('③ 생성 실패 없음', false); continue; }
  const Q = E.call('csSim', d);
  ok('③ 첫 차례 충돌 · 두 단말 · 비대칭 없음 · 차례 3~5', !Q.err && !Q.asym && !Q.unused && Q.rounds[0].collide && d.st.length === 2 && Q.rounds.length >= 3 && Q.rounds.length <= 5, { d, Q: Q.err });
  ok('③ 충돌 뒤 값 하나 이상 31 초과', d.st.some(s => s.draws.slice(1).some(v => v > 31)), d.st);
  ok('③ 충돌 차례의 다음 m = 6', Object.values(Q.rounds[0].mNext).every(m => m === 6));
  const w = E.call('csNewWindow', std);
  ok('② 충돌 수 4줄: 0 하나 · 5 이상 하나', w.ks.length === 4 && w.ks.filter(k => k === 0).length === 1 && w.ks.filter(k => k >= 5).length === 1);
}

// ════ 5. 칸 채점 · 실수 안내 ════
sec('5. 칸 채점 · 실수 안내');
const cc = (kind, raw, c) => E.call('csCellCheck', kind, raw, c);
const C1 = { r: r1, prev: null, sc: lecSc }, C2 = { r: r2, prev: r1, sc: lecSc }, C3 = { r: r3, prev: r2, sc: lecSc };
ok('정답 형식: 150 · "150µs" · "150 us" · "1,070"', cc('at', '150', C1).ok && cc('at', '150µs', C1).ok && cc('at', '150 us', C1).ok && cc('at', '1,070', C3).ok);
ok('보내는 단말: "a" · " A "', cc('who', 'a', C1).ok && cc('who', ' A ', C1).ok);
ok('빈칸 · 글자', !cc('at', '', C1).ok && /빈칸/.test(cc('at', '', C1).why) && /수로/.test(cc('at', 'abc', C1).why));
ok('DIFS 빠뜨림(100) → DIFS 안내', /DIFS/.test(cc('at', '100', C1).why), cc('at', '100', C1));
ok('ACK 빠뜨림(560) → ACK 안내', /ACK/.test(cc('at', '560', C2).why), cc('at', '560', C2));
ok('슬롯 하나 차이(130 · 170)', /슬롯 하나/.test(cc('at', '130', C1).why) && /슬롯 하나/.test(cc('at', '170', C1).why));
ok('× 슬롯 빠뜨림(55)', /슬롯 시간/.test(cc('at', '55', C1).why), cc('at', '55', C1));
ok('카운터: 안 줄임(C 8) → 줄었다 안내', /줄었습니다/.test(cc('cnt', '8', Object.assign({ n: 'C' }, C1)).why));
ok('카운터: 보내는 단말에 5 → 0 안내', /0 이 되는 순간/.test(cc('cnt', '5', Object.assign({ n: 'A' }, C1)).why));
// 차례 3 에서 A 는 보내는 단말(0) — 되돌림 실수는 차례 2 이후 멈춘 단말로 본다
const reSc = { std: 'b', slot: 20, difs: 50, data: 300, ack: 40, to: 0, t0: 0, st: [{ n: 'A', frames: 1, draws: [9] }, { n: 'C', frames: 2, draws: [3, 2] }, { n: 'D', frames: 1, draws: [12] }] };
const reR = E.call('csSim', reSc);
// 차례1 C(3) 보냄, A 6 · D 9 / 차례2 C 새로 2 → C 보냄, A 4 · D 7 / 차례3 A 4 → 보냄, D 3
const q2 = { r: reR.rounds[1], prev: reR.rounds[0], sc: reSc };
ok('되돌림 시나리오 계산(차례2 A 4 · D 7)', reR.rounds[1].after.A === 4 && reR.rounds[1].after.D === 7, reR.rounds.map(r => [r.senders, r.after]));
ok('카운터: 처음 값 9 로 되돌림 → 안내', /되돌아가지/.test(cc('cnt', '9', Object.assign({ n: 'A' }, q2)).why), cc('cnt', '9', Object.assign({ n: 'A' }, q2)));
const nxSc = { std: 'b', slot: 20, difs: 50, data: 300, ack: 40, to: 0, t0: 0, st: [{ n: 'A', frames: 1, draws: [2] }, { n: 'C', frames: 2, draws: [10, 25] }] };
const nxR = E.call('csSim', nxSc);
ok('카운터: 멈춘 C 에 다음 값 25 → 새로 뽑지 않음 안내', /새로 뽑지 않고/.test(cc('cnt', '25', { r: nxR.rounds[0], prev: null, sc: nxSc, n: 'C' }).why), cc('cnt', '25', { r: nxR.rounds[0], prev: null, sc: nxSc, n: 'C' }));
ok('카운터: 한 슬롯 차이(C 4 · 2)', /한 슬롯/.test(cc('cnt', '4', Object.assign({ n: 'C' }, C1)).why) && /한 슬롯/.test(cc('cnt', '2', Object.assign({ n: 'C' }, C1)).why));
ok('보내는 단말: 차례 2 에 A(새로 뽑은 7) → 이어 가는 C 가 더 작음 안내', /이어 가는 C/.test(cc('who', 'A', C2).why), cc('who', 'A', C2));
const colSc = { std: 'b', slot: 20, difs: 50, data: 200, ack: 40, to: 80, t0: 0, st: [{ n: 'A', frames: 1, draws: [4, 40] }, { n: 'C', frames: 1, draws: [4, 9] }] };
const colR = E.call('csSim', colSc), k1 = colR.rounds[0], k2 = colR.rounds[1];
ok('충돌 시나리오: 차례1 A · C 130 충돌, 차례2 타임아웃 끝 410 → DIFS 460 → C 9 → 640', k1.collide && k1.start === 130 && k1.wait === 410 && k2.idle === 410 && k2.senders.join() === 'C' && k2.start === 640 && k2.after.A === 31, { k1, k2 });
const K2 = { r: k2, prev: k1, sc: colSc }, K1 = { r: k1, prev: null, sc: colSc };
ok('보내는 단말: "A,C" · "c a 충돌" 정답', cc('who', 'A,C', K1).ok && cc('who', 'c a 충돌', K1).ok);
ok('충돌인데 하나만 → 충돌 안내', /충돌/.test(cc('who', 'A', K1).why));
ok('충돌 아닌데 둘 → 안내', /카운터가 같을 때만/.test(cc('who', 'A C', C1).why));
ok('타임아웃 빠뜨림(560) → 타임아웃 안내', /타임아웃/.test(cc('at', '560', K2).why), cc('at', '560', K2));
ok('m 칸: 6 정답 · 1(충돌 수) · 5(그대로) · 11(상한)', cc('m', '6', { r: k1, k: 1 }).ok && /5 에서 시작/.test(cc('m', '1', { r: k1, k: 1 }).why) && /1 커집니다/.test(cc('m', '5', { r: k1, k: 1 }).why) && /10 에서/.test(cc('m', '11', { r: k1, k: 6 }).why));
const W = { k: 2, m: 7, slot: 20, difs: 50 };
ok('② m 7 · 최대 127 · 2540µs 정답', cc('bm', '7', W).ok && cc('bmax', '127', W).ok && cc('bwait', '2540', W).ok && cc('bwait', '2,540µs', W).ok);
ok('② 2^m(128) → −1 안내 · 2560 → −1 안내 · 127 → × 슬롯 안내 · +DIFS 안내', /2\^m − 1/.test(cc('bmax', '128', W).why) && /2\^m − 1/.test(cc('bwait', '2560', W).why) && /슬롯 시간/.test(cc('bwait', '127', W).why) && /DIFS/.test(cc('bwait', '2590', W).why));
ok('② m 상한(충돌 7 → 10, 12 쓰면 안내)', cc('bm', '10', { k: 7, m: 10 }).ok && /10 에서/.test(cc('bm', '12', { k: 7, m: 10 }).why));

// ════ 6. 함정 OX · 기출 정답 재현 · 범위 ════
sec('6. 함정 OX (기출 정답 재현 · 쪽 번호 · 범위 제외어)');
const OX = E.get('CS_OX');
ok('문항 20개 이상', OX.length >= 20, OX.length);
ok('모든 문항에 쪽 번호 · 해설', OX.every(o => /^p\.\d/.test(o.p) && o.why && typeof o.a === 'boolean'));
const ex = { '2024 기출 ⑪': false, '2025 기출 ⑫': false, '2018 기출 ③': false, '2021 기출 ⑥': false };
Object.keys(ex).forEach(k => { const o = OX.find(x => x.src === k); ok(`기출 ${k} 정답 ${ex[k] ? 'O' : 'X'} (정답_대조표)`, !!o && o.a === ex[k], o); });
ok('O · X 가 한쪽으로 쏠리지 않음(각 7개 이상)', OX.filter(o => o.a).length >= 7 && OX.filter(o => !o.a).length >= 7);
const shown = JSON.stringify(OX) + E.get('__reg && __reg.desc') + E.get('__reg && __reg.title');
ok('보이는 글에 범위 밖 말 없음(숨은 단말 · RTS · CTS · SIFS)', !/숨은|숨겨진|RTS|CTS|SIFS|hidden/i.test(shown));
ok('등록: id csma · 컴퓨터네트워크 · 기말고사', E.get('__reg && [__reg.id, __reg.subject, __reg.exams[0]]').join() === 'csma,컴퓨터네트워크,기말고사');

// 최상위 이름 접두어
const src = fs.readFileSync(PLUGIN, 'utf8');
const tops = [...src.matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
ok('최상위 이름이 모두 cs / CS 접두어', tops.every(t => /^(cs|CS)/.test(t)), tops.filter(t => !/^(cs|CS)/.test(t)));

console.log(`\n통과 ${pass} · 실패 ${fail}`);
process.exit(fail ? 1 : 0);
