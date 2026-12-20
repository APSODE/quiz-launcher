// 컴퓨터네트워크 계산 검증: TCP RTT 추정 · RTO, 혼잡 윈도우(cwnd · ssthresh)의 정답을 계산한다. (문제의 정답 · 해설 숫자를 확인할 때 쓴다)
//  계산은 실행기 플러그인 엔진(플러그인/컴퓨터네트워크/6_RTT_혼잡제어.js)으로 하고, 이 파일의 독립 구현(참조)으로 한 번 더
//  계산해 둘이 다르면 ⚠️ 로 알린다. 참조 구현은 RTT 를 분수(BigInt) 정확 계산으로, cwnd 를 ACK 하나씩 따라가는 방식으로 계산한다.
//
//  RTT      node tools/cn-calc.js rtt "1.5, 2.5" [--rto0 6] [--alpha 0.125] [--beta 0.25] [--round class|round|none|all] [--dev-old]
//           node tools/cn-calc.js rtt "1.2, 0.9*, 1.4" --est 1.0 --dev 0.25      (초깃값 직접 입력)
//           SampleRTT 를 쉼표로 구분, 뒤에 * 를 붙이면 재전송(Karn 알고리즘으로 제외). 출력: 회차별 EstimatedRTT · DevRTT · RTO
//           --round 기본은 class(수업 방식: Est 그대로, Dev · RTO 둘째 자리 버림 → 수업 예제 4.74). all 이면 세 방식 모두
//           --dev-old: |Sample − Est| 에 이전 EstimatedRTT 를 쓴다(RFC 6298 순서). 기본은 새로 구한 Est(수업 예제 p.69)
//  cwnd     node tools/cn-calc.js cwnd --rounds 15 --ssthresh 8 [--cwnd 1] [--events "8:3중복, 14:타임아웃"] [--variant reno|tahoe|both]
//           [--plus3] [--no-cap] [--half exact]
//           출력: 라운드별 cwnd · ssthresh · 단계(느린 시작 / 혼잡 회피), 느린 시작 라운드 목록
//           --plus3: Reno 3중복 뒤 cwnd = ssthresh + 3 (FSM). 기본은 cwnd = ssthresh (그래프 p.124)
//           --no-cap: 느린 시작 2배가 ssthresh 를 넘어도 그대로. 기본은 ssthresh 에서 멈춤 (그래프 p.124 의 4 → 6)
//           --half exact: ssthresh = cwnd/2 를 소수 그대로. 기본은 내림
//  처리율   node tools/cn-calc.js tput --w 20 --mss 1500 --rtt 100      평균 처리율 (3/4)·W·MSS/RTT (RTT 는 ms)
//  자체 검사 node tools/cn-calc.js --self-test [횟수]   엔진과 참조 구현을 무작위 입력으로 비교 + 수업 예제 고정 검사
//           (pre-commit 훅이 플러그인/컴퓨터네트워크/6_ 을 고친 커밋에서 실행)
//
//  엔진 파일 위치를 바꿔 시험할 때: CN_PLUGIN=경로 node tools/cn-calc.js …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const PLUGIN = process.env.CN_PLUGIN ? path.resolve(process.env.CN_PLUGIN) : path.join(ROOT, '플러그인', '컴퓨터네트워크', '6_RTT_혼잡제어.js');

// ── 플러그인 엔진 불러오기 (vm 샌드박스, DOM 은 아무것도 안 하는 대역) ──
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
  return {
    call,
    rtt: (samples, o) => call('tcRtt', samples, o),
    cwnd: o => call('tcCwnd', o),
    tput: (W, mss, rtt) => call('tcTput', W, mss, rtt),
    examples: () => JSON.parse(vm.runInContext('JSON.stringify(TC_EXAMPLES)', ctx)),
    registered: () => JSON.parse(vm.runInContext('JSON.stringify(__reg && { id: __reg.id, subject: __reg.subject, exams: __reg.exams })', ctx)),
    get: expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx)),
  };
}

// ── 참조 구현 1: RTT (분수 정확 계산, BigInt) ──
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
function Q(n, d = 1n) { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; }
const qAdd = (x, y) => Q(x.n * y.d + y.n * x.d, x.d * y.d);
const qSub = (x, y) => Q(x.n * y.d - y.n * x.d, x.d * y.d);
const qMul = (x, y) => Q(x.n * y.n, x.d * y.d);
const qAbs = x => Q(x.n < 0n ? -x.n : x.n, x.d);
const qNum = x => Number(x.n) / Number(x.d);
function qDec(s) {               // "1.625" → 정확한 분수
  const m = String(s).match(/^(\d*)(?:\.(\d+))?$/);
  if (!m) throw new Error('숫자가 아닙니다: ' + s);
  const f = m[2] || '';
  return Q(BigInt((m[1] || '0') + f), 10n ** BigInt(f.length));
}
const qFromNum = x => qDec(Number(x).toFixed(10).replace(/0+$/, '').replace(/\.$/, ''));
function qTo2(x, mode) {         // 소수 둘째 자리: class = 버림, round = 반올림(0.5 올림), none = 그대로
  if (mode === 'none') return x;
  const h = x.n * 100n;
  let k = h / x.d;               // 양수라 버림
  if (mode === 'round' && (h % x.d) * 2n >= x.d) k += 1n;
  return Q(k, 100n);
}
function refRtt(samples, o) {
  const m = o.round || 'class', a = qFromNum(o.alpha), b = qFromNum(o.beta), one = Q(1n), four = Q(4n);
  const estQ = x => (m === 'round' ? qTo2(x, 'round') : x);
  let est = null, dev = null, rto;
  if (o.init === 'given') { est = estQ(qFromNum(o.est0)); dev = qTo2(qFromNum(o.dev0), m); rto = qTo2(qAdd(est, qMul(four, dev)), m); }
  else rto = qFromNum(o.rto0);
  const rto0 = rto, rows = [];
  for (const x of samples) {
    if (x.re) { rows.push({ skip: true, est, dev, rto }); continue; }
    const s = qFromNum(x.v);
    if (est === null) { est = estQ(s); dev = qTo2(qMul(s, Q(1n, 2n)), m); }
    else {
      const eNew = estQ(qAdd(qMul(qSub(one, a), est), qMul(a, s)));
      const diff = qAbs(qSub(s, o.devOld ? est : eNew));
      dev = qTo2(qAdd(qMul(qSub(one, b), dev), qMul(b, diff)), m);
      est = eNew;
    }
    rto = qTo2(qAdd(est, qMul(four, dev)), m);
    rows.push({ skip: false, est, dev, rto });
  }
  return { rto0, rows };
}
// 엔진(부동소수) 결과와 참조(분수) 결과 비교 — 1e-7 안이면 같다
function rttSame(e, r) {
  const near = (x, y) => (x == null || y == null ? x == null && y == null : Math.abs(x - qNum(y)) < 1e-7);
  if (!near(e.rto0, r.rto0) || e.rows.length !== r.rows.length) return false;
  return e.rows.every((x, i) => x.skip === r.rows[i].skip && near(x.est, r.rows[i].est) && near(x.dev, r.rows[i].dev) && near(x.rto, r.rows[i].rto));
}

// ── 참조 구현 2: cwnd (ACK 하나씩) ──
//  한 라운드 = cwnd 만큼 보낸 세그먼트의 ACK 가 돌아오는 동안. 손실 사건이 있는 라운드는 ACK 로 늘리지 않고 끝에서 줄인다.
//  느린 시작: ACK 마다 +1 (cap 이면 ssthresh 에 닿은 뒤 그 라운드의 남은 ACK 는 늘리지 않음 → 다음 라운드부터 혼잡 회피)
//  혼잡 회피: ACK 마다 +1/N (N = 그 라운드에 보낸 세그먼트 수) → 라운드마다 +1
function refCwnd(o) {
  const evAt = new Map(o.events || []);
  let cwnd = o.cwnd0 || 1, ssth = o.ssth0;
  const rows = [];
  for (let r = 1; r <= o.rounds; r++) {
    const start = cwnd, ss = start < ssth, ev = evAt.get(r) || null;
    rows.push({ r, cwnd: start, ssth, phase: ss ? 'SS' : 'CA', ev });
    if (ev) {
      ssth = Math.max(1, o.half === 'exact' ? start / 2 : Math.trunc(start / 2));   // 1 MSS 아래로는 내리지 않음
      cwnd = ev === 'timeout' || o.variant === 'tahoe' ? 1 : ssth + (o.plus3 ? 3 : 0);
      continue;
    }
    const acks = Math.ceil(start);
    let c = start, added = 0;
    for (let k = 0; k < acks; k++) {
      if (ss) {
        let inc = Math.min(1, start - added);
        if (o.cap !== false) inc = Math.min(inc, Math.max(0, ssth - c));
        c += inc; added += inc;
      } else c += 1 / acks;
    }
    cwnd = Math.round(c * 1e9) / 1e9;
  }
  return rows;
}
const cwKey = rows => JSON.stringify(rows.map(r => [r.r, r.cwnd, r.ssth, r.phase, r.ev]));

// ── 출력 도우미 ──
function opt(args, k) { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }
const has = (args, k) => args.includes(k);
const f2 = x => { if (x == null) return '—'; let s = String(Number(Number(x).toFixed(6))); if (!s.includes('.') || s.split('.')[1].length < 2) s = Number(x).toFixed(2); return s; };
const fp = x => String(Number(Number(x).toFixed(6)));
function parseSamples(s) {
  return String(s || '').split(/[,\s]+/).filter(Boolean).map(t => {
    const m = t.match(/^(\d+(?:\.\d+)?|\.\d+)(\*)?$/);
    if (!m) throw new Error('SampleRTT 를 해석할 수 없습니다: ' + t);
    return { v: Number(m[1]), re: !!m[2] };
  });
}
function parseEvents(s) {
  const out = [], re = /(\d+)\s*[:=]?\s*(3\s*중복|3\s*dup(?:\s*ack)?|중복|dup(?:\s*ack)?|d|타임아웃|timeout|to|t)/gi;
  let m;
  while ((m = re.exec(String(s || '')))) out.push([Number(m[1]), /^(t|to|timeout|타임아웃)$/i.test(m[2]) ? 'timeout' : 'dup3']);
  return out.sort((a, b) => a[0] - b[0]);
}
const ROUND_NAME = { class: '수업 방식 (Est 그대로, Dev · RTO 둘째 자리 버림)', round: '모두 둘째 자리 반올림', none: '반올림 없음' };
const EV_NAME = { dup3: '3중복 ACK', timeout: '타임아웃' };
function ranges(list) {
  if (!list.length) return '없음';
  const out = []; let a = list[0], b = list[0];
  for (let i = 1; i <= list.length; i++) { if (list[i] === b + 1) { b = list[i]; continue; } out.push(a === b ? String(a) : `${a}~${b}`); a = b = list[i]; }
  return out.join(', ');
}

function cmdRtt(args) {
  const samples = parseSamples(args[0]);
  if (!samples.length) throw new Error('SampleRTT 를 적어 주세요. 예: node tools/cn-calc.js rtt "1.5, 2.5"');
  const base = { alpha: Number(opt(args, '--alpha') || 0.125), beta: Number(opt(args, '--beta') || 0.25), devOld: has(args, '--dev-old') };
  if (opt(args, '--est') != null) Object.assign(base, { init: 'given', est0: Number(opt(args, '--est')), dev0: Number(opt(args, '--dev') || 0) });
  else Object.assign(base, { init: 'rfc', rto0: Number(opt(args, '--rto0') || 6) });
  const modeArg = opt(args, '--round') || 'class', modes = modeArg === 'all' ? ['class', 'round', 'none'] : [modeArg];
  const E = loadEngine();
  let bad = 0;
  for (const m of modes) {
    if (!ROUND_NAME[m]) throw new Error('--round 는 class · round · none · all 중 하나입니다');
    const o = Object.assign({}, base, { round: m }), r = E.rtt(samples, o), ref = refRtt(samples, o);
    console.log(`\n[${ROUND_NAME[m]}] α = ${o.alpha}, β = ${o.beta}, |Sample − Est| 에 ${o.devOld ? '이전' : '새'} EstimatedRTT`);
    console.log(`  처음        ${o.init === 'given' ? `Est ${f2(o.est0)}  Dev ${f2(o.dev0)}  ` : ''}RTO ${f2(r.rto0)}`);
    r.rows.forEach(x => {
      if (x.skip) { console.log(`  ${String(x.i).padStart(2)}. ${f2(x.s).padStart(6)}*  재전송 → Karn 알고리즘으로 제외 (Est ${f2(x.est)}  Dev ${f2(x.dev)}  RTO ${f2(x.rto)} 그대로)`); return; }
      const how = x.first ? `Est = ${f2(x.s)}, Dev = ${f2(x.s)}/2 = ${fp(x.devRaw)}`
        : `Est = ${fp(1 - o.alpha)}×${f2(x.estPrev)} + ${fp(o.alpha)}×${f2(x.s)} = ${fp(x.estRaw)}, Dev = ${fp(1 - o.beta)}×${f2(x.devPrev)} + ${fp(o.beta)}×|${f2(x.s)} − ${f2(x.diffRef)}| = ${fp(x.devRaw)}`;
      console.log(`  ${String(x.i).padStart(2)}. ${f2(x.s).padStart(6)}   Est ${f2(x.est).padEnd(8)} Dev ${f2(x.dev).padEnd(6)} RTO ${f2(x.rto).padEnd(6)}  (${how}, RTO = ${f2(x.est)} + 4×${f2(x.dev)} = ${fp(x.rtoRaw)})`);
    });
    if (!rttSame(r, ref)) { bad++; console.log('  ⚠️ 참조 구현과 다름: ' + ref.rows.map(x => (x.skip ? '제외' : `Est ${qNum(x.est)} Dev ${qNum(x.dev)} RTO ${qNum(x.rto)}`)).join(' | ')); }
    console.log(`  → 마지막 RTO = ${f2(r.final.rto)}`);
  }
  return bad ? 1 : 0;
}
function cmdCwnd(args) {
  const rounds = Number(opt(args, '--rounds') || 15), ssth0 = Number(opt(args, '--ssthresh') || 8), cwnd0 = Number(opt(args, '--cwnd') || 1);
  const events = parseEvents(opt(args, '--events') || ''), vArg = opt(args, '--variant') || 'both';
  const vs = vArg === 'both' ? ['tahoe', 'reno'] : [vArg];
  const E = loadEngine();
  let bad = 0;
  for (const v of vs) {
    const o = { rounds, cwnd0, ssth0, variant: v, events, plus3: has(args, '--plus3'), cap: !has(args, '--no-cap'), half: opt(args, '--half') === 'exact' ? 'exact' : 'floor' };
    const r = E.cwnd(o).rows, ref = refCwnd(o);
    console.log(`\n[TCP ${v === 'reno' ? 'Reno' : 'Tahoe'}] 처음 cwnd ${cwnd0}, ssthresh ${ssth0}${events.length ? ', 사건 ' + events.map(([k, t]) => `${k}라운드 ${EV_NAME[t]}`).join(' · ') : ''}`);
    console.log('  라운드  cwnd  ssthresh  단계');
    r.forEach(x => console.log(`  ${String(x.r).padStart(5)}  ${fp(x.cwnd).padStart(5)}  ${fp(x.ssth).padStart(8)}  ${x.phase === 'SS' ? '느린 시작' : '혼잡 회피'}${x.ev ? `  ← ${EV_NAME[x.ev]}: ssthresh ${fp(x.ssthNext)}, 다음 cwnd ${fp(x.next)}` : ''}`));
    console.log(`  cwnd: ${r.map(x => fp(x.cwnd)).join(' ')}`);
    console.log(`  느린 시작 라운드: ${ranges(r.filter(x => x.phase === 'SS').map(x => x.r))}`);
    if (cwKey(r) !== cwKey(ref)) { bad++; console.log('  ⚠️ 참조 구현과 다름: ' + ref.map(x => fp(x.cwnd)).join(' ')); }
  }
  return bad ? 1 : 0;
}
function cmdTput(args) {
  const W = Number(opt(args, '--w')), mss = Number(opt(args, '--mss') || 1500), rtt = Number(opt(args, '--rtt') || 100);
  if (!(W > 0) || !(rtt > 0)) throw new Error('--w 와 --rtt 를 주세요');
  const t = loadEngine().tput(W, mss, rtt), ref = 0.75 * W * mss * 1000 / rtt;
  console.log(`평균 처리율 ≈ 0.75 × ${W} × ${mss}B / ${rtt / 1000}s = ${t.Bps} B/s = ${t.bps} bps (${t.bps / 1e6} Mbps)`);
  if (Math.abs(t.Bps - ref) > 1e-6 * ref) { console.log(`  ⚠️ 참조 구현과 다름: ${ref}`); return 1; }
  return 0;
}

function cmdSelfTest(args) {
  const N = +(args[0] || 300), E = loadEngine();
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pickA = a => a[R(0, a.length - 1)];
  let bad = 0;
  const randSample = () => pickA([() => R(5, 35) / 10, () => R(2, 14) / 4, () => R(50, 350) / 100, () => R(1, 400) / 1000 * 10])();
  for (let k = 0; k < N; k++) {
    // RTT: 측정 1~7개, 재전송 섞기, α · β 여러 값, 세 가지 자릿수 규칙 · 두 가지 Dev 순서
    const n = R(1, 7), samples = [...Array(n)].map(() => ({ v: randSample(), re: !R(0, 4) }));
    const o = { alpha: pickA([0.125, 0.125, 0.1, 0.2, 0.25]), beta: pickA([0.25, 0.25, 0.125, 0.5]), devOld: !R(0, 2) };
    if (R(0, 2)) Object.assign(o, { init: 'rfc', rto0: pickA([6, 3, 1]) }); else Object.assign(o, { init: 'given', est0: R(2, 12) / 4, dev0: R(1, 20) / 20 });
    for (const m of ['class', 'round', 'none']) {
      const oo = Object.assign({}, o, { round: m }), e = E.rtt(samples, oo), r = refRtt(samples, oo);
      if (!rttSame(e, r)) { if (bad++ < 5) console.log(`⚠️ rtt ${JSON.stringify({ samples, o: oo })}\n  엔진 ${JSON.stringify(e.rows.map(x => [x.est, x.dev, x.rto]))}\n  참조 ${JSON.stringify(r.rows.map(x => [x.est && qNum(x.est), x.dev && qNum(x.dev), x.rto && qNum(x.rto)]))}`); }
    }
    // cwnd: 라운드 1~30, 사건 0~3개, 방식 · 설정 조합
    const rounds = R(1, 30), events = [];
    let at = R(1, 8);
    for (let j = 0; j < R(0, 3) && at <= rounds; j++) { events.push([at, pickA(['dup3', 'timeout'])]); at += R(1, 8); }
    const co = { rounds, cwnd0: pickA([1, 1, 1, 2, 4]), ssth0: pickA([2, 4, 6, 8, 10, 12, 16, 32, 64]), variant: pickA(['reno', 'tahoe']), events,
      plus3: !R(0, 3), cap: !!R(0, 3), half: R(0, 3) ? 'floor' : 'exact' };
    const ce = E.cwnd(co).rows, cr = refCwnd(co);
    if (cwKey(ce) !== cwKey(cr)) { if (bad++ < 5) console.log(`⚠️ cwnd ${JSON.stringify(co)}\n  엔진 ${ce.map(x => fp(x.cwnd)).join(' ')}\n  참조 ${cr.map(x => fp(x.cwnd)).join(' ')}`); }
  }
  // 수업 예제 · 입력 해석 고정 검사
  let fixed = 0;
  const expect = (what, got, want) => { fixed++; if (JSON.stringify(got) !== JSON.stringify(want)) { if (bad++ < 20) console.log(`⚠️ ${what}\n  기대 ${JSON.stringify(want)}\n  실제 ${JSON.stringify(got)}`); } };
  const X = E.examples(), ex = { alpha: 0.125, beta: 0.25, init: 'rfc', rto0: 6 }, two = [{ v: 1.5, re: false }, { v: 2.5, re: false }];
  expect('TC_EXAMPLES.rtt', X.rtt, { samples: two, alpha: 0.125, beta: 0.25, init: 'rfc', rto0: 6 });
  expect('TC_EXAMPLES.cwnd', X.cwnd, { rounds: 15, cwnd0: 1, ssth0: 8, events: [[8, 'dup3']] });
  const rr = m => E.rtt(two, Object.assign({}, ex, { round: m })).rows.map(x => [x.est, x.dev, x.rto]);
  expect('수업 예제 p.69 (수업 방식)', rr('class'), [[1.5, 0.75, 4.5], [1.625, 0.78, 4.74]]);
  expect('수업 예제 p.69 (반올림 없음)', rr('none'), [[1.5, 0.75, 4.5], [1.625, 0.78125, 4.75]]);
  expect('수업 예제 p.69 (모두 반올림)', rr('round'), [[1.5, 0.75, 4.5], [1.63, 0.78, 4.75]]);
  expect('수업 예제 처음 RTO', E.rtt(two, Object.assign({}, ex, { round: 'class' })).rto0, 6);
  expect('Karn: 재전송 측정은 값 유지', E.rtt([{ v: 1.5, re: false }, { v: 9, re: true }, { v: 2.5, re: false }], Object.assign({}, ex, { round: 'class' })).rows.map(x => x.rto), [4.5, 4.5, 4.74]);
  expect('첫 측정이 재전송이면 처음 RTO 유지', E.rtt([{ v: 3, re: true }, { v: 1.5, re: false }], Object.assign({}, ex, { round: 'class' })).rows.map(x => x.rto), [6, 4.5]);
  expect('이전 Est 순서(RFC 6298) 예', E.rtt(two, Object.assign({}, ex, { round: 'none', devOld: true })).rows[1].dev, 0.8125);
  expect('초깃값 직접 입력', E.rtt([{ v: 1.2, re: false }], { alpha: 0.125, beta: 0.25, init: 'given', est0: 1, dev0: 0.25, round: 'none' }).rows[0].est, 1.025);
  const cw = (v, extra) => E.cwnd(Object.assign({ variant: v, plus3: false, cap: true, half: 'floor' }, X.cwnd, extra || {})).rows.map(x => x.cwnd);
  expect('수업 그래프 p.124 Tahoe', cw('tahoe'), [1, 2, 4, 8, 9, 10, 11, 12, 1, 2, 4, 6, 7, 8, 9]);
  expect('수업 그래프 p.124 Reno', cw('reno'), [1, 2, 4, 8, 9, 10, 11, 12, 6, 7, 8, 9, 10, 11, 12]);
  expect('Reno +3 (FSM)', cw('reno', { plus3: true }).slice(8, 10), [9, 10]);
  expect('cap 끄면 Tahoe 4 → 8', cw('tahoe', { cap: false }).slice(10, 13), [4, 8, 9]);
  expect('ssthresh 8 → 6 (p.124)', E.cwnd(Object.assign({ variant: 'tahoe', cap: true, half: 'floor' }, X.cwnd)).rows[10].ssth, 6);
  expect('타임아웃은 Reno 도 1', E.cwnd({ rounds: 3, cwnd0: 10, ssth0: 4, variant: 'reno', events: [[1, 'timeout']], cap: true, half: 'floor' }).rows.map(x => [x.cwnd, x.ssth]), [[10, 4], [1, 5], [2, 5]]);
  expect('홀수 내림 / 소수 그대로', [E.cwnd({ rounds: 2, cwnd0: 9, ssth0: 4, variant: 'reno', events: [[1, 'dup3']], half: 'floor' }).rows[1].cwnd, E.cwnd({ rounds: 2, cwnd0: 9, ssth0: 4, variant: 'reno', events: [[1, 'dup3']], half: 'exact' }).rows[1].cwnd], [4, 4.5]);
  expect('cwnd 1 에서 3중복이어도 1 아래로 안 내려감', E.cwnd({ rounds: 3, cwnd0: 1, ssth0: 8, variant: 'reno', events: [[1, 'dup3']], cap: true, half: 'floor' }).rows.map(x => [x.cwnd, x.ssth]), [[1, 8], [1, 1], [2, 1]]);
  expect('평균 처리율', E.tput(20, 1500, 100), { Bps: 225000, bps: 1800000 });
  const ps = v => E.call('tcParseSamples', v);
  expect('tcParseSamples', ps('1.5, 2.5, 2.0*'), [{ v: 1.5, re: false }, { v: 2.5, re: false }, { v: 2, re: true }]);
  expect('tcParseSamples 재전송 표기', ps('1.5 2r 3재'), [{ v: 1.5, re: false }, { v: 2, re: true }, { v: 3, re: true }]);
  expect('tcParseSamples 오류', ps('1.5, abc'), null);
  const pe = v => E.call('tcParseEvents', v);
  expect('tcParseEvents', pe('8:3중복, 14:타임아웃'), [[8, 'dup3'], [14, 'timeout']]);
  expect('tcParseEvents 짧은 표기', pe('14t 8d'), [[8, 'dup3'], [14, 'timeout']]);
  expect('tcParseEvents 빈칸', pe(''), []);
  expect('tcParseEvents 오류', pe('8:무엇'), null);
  expect('tcParseEvents 중복 라운드', pe('8d 8t'), null);
  const pr = v => E.call('tcParseRounds', v);
  expect('tcParseRounds', pr('1-4, 9~11'), [1, 2, 3, 4, 9, 10, 11]);
  expect('tcParseRounds 낱개', pr('1,2,3'), [1, 2, 3]);
  expect('tcParseNum', [E.call('tcParseNum', '4.74s'), E.call('tcParseNum', '4.74초'), E.call('tcParseNum', '1,500'), E.call('tcParseNum', 'x')], [4.74, 4.74, 1500, null]);
  expect('등록 정보', E.registered(), { id: 'rttcwnd', subject: '컴퓨터네트워크', exams: ['기말고사'] });
  // 실전 세트 비중(2026-12-21): 10칸 중 RTT 계열 1칸(est · dev · rto · first · karn 중 무작위), 나머지는 cwnd 쪽
  expect('실전 세트 RTT 비중', E.get(`[TC_EXAM_KINDS.length, TC_EXAM_KINDS.filter(function (k) { return k === 'rtt'; }).length,
    TC_EXAM_KINDS.every(function (k) { return k === 'rtt' || typeof TC_GEN[k] === 'function'; }), TC_EXAM_RTT.every(function (k) { return typeof TC_GEN[k] === 'function'; })]`), [10, 1, true, true]);
  console.log(bad ? `자체 검사 실패: ${bad}건 다름 (${N}회)` : `자체 검사 통과: RTT ${N * 3}회(자릿수 규칙 3가지) · cwnd ${N}회 엔진 = 참조, 수업 예제 · 입력 해석 고정 검사 ${fixed}건 통과`);
  return bad ? 1 : 0;
}

try {
  const [cmd, ...rest] = process.argv.slice(2);
  const code = cmd === 'rtt' ? cmdRtt(rest) : cmd === 'cwnd' ? cmdCwnd(rest) : cmd === 'tput' ? cmdTput(rest) : cmd === '--self-test' ? cmdSelfTest(rest) : null;
  if (code === null) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 22).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2); }
  process.exit(code);
} catch (e) { console.error('오류: ' + e.message); process.exit(2); }
