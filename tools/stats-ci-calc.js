// 확률및통계 구간추정 계산 검증: 모평균 · 모비율 · 모분산 신뢰구간의 정답을 계산한다. (문제의 정답 · 해설 숫자를 확인할 때 쓴다)
//  계산은 실행기 플러그인 엔진(플러그인/확률및통계/1_모평균_구간추정.js · 2_비율_분산_구간추정.js)으로 하고,
//  이 파일의 독립 구현(참조)으로 한 번 더 계산해 둘이 다르면 ⚠️ 로 알린다.
//  참조 구현은 플러그인의 표를 쓰지 않는다: t · χ² 임계값을 확률밀도 적분 · 불완전 감마 급수 + 이분법으로 직접 구해
//  표 형식(t 소수 셋째 자리, χ² 유효숫자 6자리)으로 반올림하고, 분산은 Σx² − (Σx)²/n 식으로 따로 계산한다.
//  기준은 강의 7장 p.36~46 — 플러그인 머리 주석 참고. 표 값의 scipy 검산은 tools/stats-ci-tables.py.
//
//  모평균    node tools/stats-ci-calc.js mean 95 --n 100 --xbar 245.69 --sd 46.02 [--unknown]   σ 앎(기본) · --unknown = S
//            node tools/stats-ci-calc.js mean-raw 95 32 38 42 29 30 37 33 40 37 35               원자료
//            node tools/stats-ci-calc.js mean-sums 95 --n 49 --sx 50.3 --sxx 68                   Σx · Σx²
//  모비율    node tools/stats-ci-calc.js prop 95 1000 540 [--p0 0.5]
//  모분산    node tools/stats-ci-calc.js var 95 --n 10 --s2 19.61      (--s 4.43 도 됨)
//            node tools/stats-ci-calc.js var-raw 95 68.2 57.3 62.6 58.9 67.4 55.2 63.5 61.2 57.2 64.5
//  자체 검사 node tools/stats-ci-calc.js --self-test [횟수]   강의 예제 고정 검사 + 표 값 재계산 + 엔진과 참조 구현을 무작위 입력으로 비교
//            + 만든 문제(모드별) 정답 · 반올림 흔들림 검사 + 가짜 DOM 으로 화면(mount · 채점 · 정답 보기 · 모드 · 예제) 그리기 점검
//            (pre-commit 훅이 플러그인/확률및통계/1_ · 2_ 나 이 파일을 고친 커밋에서 실행)
//
//  엔진 파일 위치를 바꿔 시험할 때: STATS_MEAN_PLUGIN=경로 STATS_PV_PLUGIN=경로 node tools/stats-ci-calc.js …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const P_MEAN = process.env.STATS_MEAN_PLUGIN ? path.resolve(process.env.STATS_MEAN_PLUGIN) : path.join(ROOT, '플러그인', '확률및통계', '1_모평균_구간추정.js');
const P_PV = process.env.STATS_PV_PLUGIN ? path.resolve(process.env.STATS_PV_PLUGIN) : path.join(ROOT, '플러그인', '확률및통계', '2_비율_분산_구간추정.js');

// ── 플러그인 엔진 불러오기 (vm 샌드박스, DOM 은 아무것도 안 하는 대역) ──
function loadEngine(file) {
  const ctx = vm.createContext(Object.create(null));
  vm.runInContext(`
    var __noop = new Proxy(function () {}, { get: function (t, k) { return k === Symbol.toPrimitive ? function () { return ''; } : __noop; }, apply: function () { return __noop; }, construct: function () { return __noop; } });
    var document = __noop, window = this, localStorage = __noop, console = { log: function () {}, warn: function () {} };
    var __reg = null; function registerPractice(m) { __reg = m; } function escHtml(s) { return String(s); }
    function prRand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }`, ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: path.basename(file), timeout: 2000 });
  const call = (fn, ...a) => {
    ctx.__x = JSON.stringify(a);
    return JSON.parse(vm.runInContext(`(function () { var r = ${fn}.apply(null, JSON.parse(__x)); return r === undefined ? 'null' : JSON.stringify(r); })()`, ctx, { timeout: 2000 }));
  };
  const get = expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  return { call, get };
}

// ── 참조 구현: 분포 임계값 (플러그인 표와 따로 계산) ──
function lgamma(a) {   // 정수 · 반정수만 (자유도/2): Γ(n) = (n−1)!, Γ(n + 1/2) = √π · (1/2)(3/2)…(n − 1/2)
  if (Math.abs(a * 2 - Math.round(a * 2)) > 1e-12 || a <= 0) throw new Error('lgamma: 정수 · 반정수만 ' + a);
  let s = 0, x = a;
  while (x > 1.25) { x -= 1; s += Math.log(x); }
  return x < 0.75 ? s + 0.5 * Math.log(Math.PI) : s;   // 남은 x 는 1 (Γ = 1) 또는 0.5 (Γ = √π)
}
function simpson(f, a, b, m) { const h = (b - a) / m; let s = f(a) + f(b); for (let i = 1; i < m; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
function bisect(f, lo, hi, target) { for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (f(mid) > target) lo = mid; else hi = mid; } return (lo + hi) / 2; }   // f 는 감소 함수
const normUpper = x => 0.5 - simpson(t => Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI), 0, x, 2000);
function tUpper(x, v) {
  const k = Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2)) / Math.sqrt(v * Math.PI);
  return 0.5 - simpson(t => k * Math.pow(1 + t * t / v, -(v + 1) / 2), 0, x, 4000);
}
function chiUpper(x, k) {   // 1 − P(k/2, x/2), P = 정규화 하부 불완전 감마 (급수)
  const a = k / 2, y = x / 2;
  let term = 1 / a, sum = term;
  for (let n = 1; n < 2000; n++) { term *= y / (a + n); sum += term; if (term < sum * 1e-17) break; }
  return 1 - Math.exp(a * Math.log(y) - y - lgamma(a)) * sum;
}
const REF_Z = { 90: 1.645, 95: 1.96, 99: 2.57 };   // 강의 7장 p.38 신뢰계수 (99% 는 강의 값 2.57)
const refTCache = {}, refChiCache = {};
function refT(level, df) {   // t_{α/2}(df), 소수 셋째 자리
  const key = level + ':' + df;
  if (!(key in refTCache)) refTCache[key] = Math.round(bisect(x => tUpper(x, df), 0, 200, (100 - level) / 200) * 1000) / 1000;
  return refTCache[key];
}
function refChi(area, df) {   // 오른쪽 넓이 area 인 χ² 값, 유효숫자 6자리
  const key = area + ':' + df;
  if (!(key in refChiCache)) refChiCache[key] = +bisect(x => chiUpper(x, df), 1e-9, 200, area).toPrecision(6);
  return refChiCache[key];
}
const rnd = (x, d) => d == null ? x : Math.round(x * Math.pow(10, d)) / Math.pow(10, d);

// ── 참조 구현: 신뢰구간 ──
// p 형식은 플러그인과 같다. r = 중간값 반올림 자릿수 (반올림 흔들림 검사용)
function refMoments(data) {
  let s = 0, q = 0;
  for (const v of data) { s += v; q += v * v; }
  const n = data.length;
  return { n, mean: s / n, s2: (q - s * s / n) / (n - 1) };
}
function refMean(p, r) {
  let n, xbar, sd;
  if (p.kind === 'raw') { const m = refMoments(p.data); n = m.n; xbar = rnd(m.mean, r); sd = rnd(Math.sqrt(m.s2), r); }
  else if (p.kind === 'sums') { n = p.n; xbar = rnd(p.sx / n, r); sd = Math.sqrt(rnd((p.sxx - p.sx * p.sx / n) / (n - 1), r)); }
  else { n = p.n; xbar = p.xbar; sd = p.sd; }
  const useZ = p.kind === 'known' || n >= 31;
  const crit = useZ ? REF_Z[p.level] : refT(p.level, n - 1);
  const se = rnd(sd / Math.sqrt(n), r), margin = rnd(crit * se, r);
  return { n, dist: useZ ? 'z' : 't', df: n - 1, crit, xbar, sd, s2: sd * sd, se, margin, lo: xbar - margin, hi: xbar + margin };
}
function refProp(p, r) {
  const phat = rnd(p.x / p.n, r), se = rnd(Math.sqrt(phat * (1 - phat) / p.n), r), margin = rnd(REF_Z[p.level] * se, r);
  const lo = phat - margin, hi = phat + margin;
  return { phat, se, margin, lo, hi, verdict: p.p0 == null ? null : hi < p.p0 ? 'below' : lo > p.p0 ? 'above' : 'contains' };
}
function refVar(p, r) {
  let n, s2, xbar = null;
  if (p.kind === 'varraw') { const m = refMoments(p.data); n = m.n; xbar = m.mean; s2 = rnd(m.s2, r); }
  else { n = p.n; s2 = p.s2 != null ? p.s2 : rnd(p.s * p.s, r); }
  const df = n - 1, a = (100 - p.level) / 100, ss = rnd(df * s2, r);
  const chiHi = refChi(+(a / 2).toFixed(4), df), chiLo = refChi(+(1 - a / 2).toFixed(4), df);
  return { n, df, xbar, s2, ss, chiHi, chiLo, lo: ss / chiHi, hi: ss / chiLo };
}
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
function optOf(args, name) { const i = args.indexOf(name); return i >= 0 ? +args[i + 1] : undefined; }
const f4 = x => String(+x.toFixed(4));

// ── 명령 ──
function show(rows, a, b) {
  let bad = 0;
  for (const [nm, k] of rows) {
    if (a[k] == null) continue;
    const same = typeof a[k] !== 'number' ? a[k] === b[k] : near(a[k], b[k]);
    if (!same) bad++;
    console.log(`${nm.padEnd(12)} ${String(typeof a[k] === 'number' ? f4(a[k]) : a[k]).padStart(12)}${same ? '' : `   ⚠️ 참조 구현 ${typeof b[k] === 'number' ? f4(b[k]) : b[k]}`}`);
  }
  console.log(`\n${a.lo != null ? `신뢰구간 (${a.lo.toFixed(2)}, ${a.hi.toFixed(2)})  [넷째 자리 (${f4(a.lo)}, ${f4(a.hi)})]` : ''}`);
  return bad ? 1 : 0;
}
function cmdMean(kind, args) {
  const level = +args[0];
  if (![90, 95, 99].includes(level)) { console.error('신뢰수준은 90 · 95 · 99 중 하나'); return 2; }
  let p;
  if (kind === 'raw') p = { kind, level, data: args.slice(1).map(Number) };
  else if (kind === 'sums') p = { kind, level, n: optOf(args, '--n'), sx: optOf(args, '--sx'), sxx: optOf(args, '--sxx') };
  else p = { kind: args.includes('--unknown') ? 'unknown' : 'known', level, n: optOf(args, '--n'), xbar: optOf(args, '--xbar'), sd: optOf(args, '--sd') };
  const E = loadEngine(P_MEAN), a = E.call('smSolve', p), b = refMean(p);
  return show([['쓸 분포', 'dist'], ['자유도', 'df'], ['임계값', 'crit'], ['x̄', 'xbar'], ['S 또는 σ', 'sd'], ['S²', 's2'], ['표준오차', 'se'], ['오차한계', 'margin'], ['하한', 'lo'], ['상한', 'hi']], a, b);
}
function cmdProp(args) {
  const p = { kind: 'prop', level: +args[0], n: +args[1], x: +args[2], p0: optOf(args, '--p0') };
  const E = loadEngine(P_PV), a = E.call('spProp', p), b = refProp(p);
  return show([['p̂', 'phat'], ['표준오차', 'se'], ['오차한계', 'margin'], ['하한', 'lo'], ['상한', 'hi'], ['판단', 'verdict']], a, b);
}
function cmdVar(kind, args) {
  const p = kind === 'varraw' ? { kind, level: +args[0], data: args.slice(1).map(Number) }
    : { kind, level: +args[0], n: optOf(args, '--n'), s2: optOf(args, '--s2'), s: optOf(args, '--s') };
  const E = loadEngine(P_PV), a = E.call('spVar', p), b = refVar(p);
  return show([['자유도', 'df'], ['x̄', 'xbar'], ['S²', 's2'], ['(n−1)S²', 'ss'], ['χ² 큰 값', 'chiHi'], ['χ² 작은 값', 'chiLo'], ['하한', 'lo'], ['상한', 'hi']], a, b);
}

// ── 화면 점검 (가짜 DOM) + 만든 문제 검사 ──
function makeDomCtx(file) {
  const els = {}, store = {};
  const el = id => (els[id] = els[id] || { id, innerHTML: '', value: '', textContent: '' });
  const ctx = vm.createContext({
    console: { log() {}, warn() {} }, Math, JSON, String, Number, Array, Object, Set, Symbol,
    document: { getElementById: el }, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
    escHtml: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    prRand: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  });
  vm.runInContext('var __reg = null; function registerPractice(m) { __reg = m; }', ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: path.basename(file), timeout: 2000 });
  return { ctx, el, run: code => vm.runInContext(code, ctx, { timeout: 5000 }) };
}
const badHtml = h => !h || /undefined|NaN|Infinity|\[object/.test(h);
function screenCheck(file, pre, modes, refSolve, N, fail) {
  const { ctx, el, run } = makeDomCtx(file), P = pre.toUpperCase(), root = { innerHTML: '' };
  ctx.__root = root;
  run('__reg.mount(__root)');
  if (!new RegExp(pre + '-main').test(root.innerHTML) || !/<style>/.test(root.innerHTML)) fail(`${pre}: mount 가 설정 카드를 그리지 않았습니다`);
  const html = () => el(pre + '-main').innerHTML + el(pre + '-modes').innerHTML;
  let draws = 0, probs = 0;
  const firstChoice = `(${P}.st.fields.find(function (f) { return f.type === 'choice'; }) || {}).k`;
  for (const mode of modes) {
    run(`${pre}SetMode(${JSON.stringify(mode)})`);
    // 1) 화면 그리기
    for (let k = 0; k < 30; k++) {
      for (const step of [`${pre}Next()`, `${pre}Check()`, `${pre}Reveal()`, `${pre}Example()`, `${pre}Check()`,
        `(function () { var k = ${firstChoice}; if (k) ${pre}PickOpt(k, ${P}.st.fields.find(function (f) { return f.k === k; }).opts[0][0]); })()`, `${pre}Reveal()`]) {
        run(step); draws++;
        const h = html();
        if (badHtml(h)) { fail(`${pre} ${mode} ${step}: ${h ? h.match(/.{0,60}(undefined|NaN|Infinity|\[object).{0,40}/)[0] : '빈 화면'}`); break; }
      }
      const e = { prevented: false, preventDefault() { this.prevented = true; } }; ctx.__e = e; run('__reg.onEnter(__e)');
      if (!e.prevented) fail(`${pre} ${mode}: 정답 보기 뒤 Enter 가 다음 문제로 넘어가지 않음`);
    }
    // 2) 만든 문제: 참조 구현과 같은 정답, 표시 정답은 맞음 · 한 칸 틀리면 그 칸만 틀림, 반올림 흔들림 없음
    for (let k = 0; k < N; k++) {
      run(`${pre}Next()`); probs++;
      const S = JSON.parse(run(`JSON.stringify(${P}.st)`)), p = S.p, ref = refSolve(p);
      if (![90, 95, 99].includes(p.level)) { fail(`${pre} ${mode}: 신뢰수준 ${p.level}`); break; }
      if ((ref.df != null && ref.df > 30 && (ref.dist === 't' || p.kind === 'var' || p.kind === 'varraw'))) { fail(`${pre} ${mode}: 표에 없는 자유도 ${ref.df}`); break; }
      let bad = null;
      for (const f of S.fields) {
        if (f.type === 'choice') {
          const want = f.k === 'dist' ? ref.dist : ref.verdict;
          if (f.exact !== want) bad = `${f.k}: 엔진 ${f.exact} · 참조 ${want}`;
        } else if (!(Math.abs(f.exact - ref[f.k]) <= 1e-9 * Math.max(1, Math.abs(ref[f.k])))) bad = `${f.k}: 엔진 ${f.exact} · 참조 ${ref[f.k]}`;
        else if (!(Math.abs(+f.show - ref[f.k]) <= 0.005 + 1e-9)) bad = `${f.k}: 표시 정답 ${f.show} · 참조 ${ref[f.k]}`;
        else for (const r of [3, 4]) { const v = rnd(refSolve(p, r)[f.k], 2); if (Math.abs(v - ref[f.k]) > 0.01) bad = `${f.k}: 중간값 ${r}자리 반올림 → ${v} · 정답 ${ref[f.k]}`; }
        if (bad) break;
      }
      if (bad) { fail(`${pre} ${mode}: ${bad} ${JSON.stringify(p)}`); break; }
      run(`${P}.st.fields.forEach(function (f) { ${P}.st.vals[f.k] = f.type === 'choice' ? f.exact : f.show; }); ${pre}Check()`);
      const wrongOk = run(`JSON.stringify(Object.keys(${P}.st.marks).filter(function (k) { return !${P}.st.marks[k]; }))`);
      if (wrongOk !== '[]') { fail(`${pre} ${mode}: 정답 표시값으로 채점했는데 틀림 ${wrongOk} ${JSON.stringify(p)}`); break; }
      const one = JSON.parse(run(`(function () { var S = ${P}.st, i = Math.floor(Math.random() * S.fields.length), f = S.fields[i];
        S.vals[f.k] = f.type === 'choice' ? f.opts.filter(function (o) { return o[0] !== f.exact; })[0][0] : String(+f.show + (Math.random() < 0.5 ? 0.02 : -0.02));
        ${pre}Check(); return JSON.stringify([f.k, Object.keys(S.marks).filter(function (k) { return !S.marks[k]; })]); })()`));
      if (JSON.stringify(one[1]) !== JSON.stringify([one[0]])) { fail(`${pre} ${mode}: 한 칸(${one[0]})만 틀리게 했는데 틀림 = ${JSON.stringify(one[1])}`); break; }
      run(`${pre}Reveal()`);
      const ans = el(pre + '-main').innerHTML;
      if (!/계산기 입력/.test(ans) || !/→ (하한|상한)/.test(ans)) { fail(`${pre} ${mode}: 풀이에 계산기 입력 순서가 없음`); break; }
    }
  }
  return { draws, probs };
}

function cmdSelfTest(args) {
  const N = Math.max(1, +(args[0] || 300)), fails = [];
  const fail = m => { if (fails.length < 30) fails.push(m); };
  const EM = loadEngine(P_MEAN), EP = loadEngine(P_PV);
  // 1) 등록 정보
  const rm = EM.get('{ id: __reg.id, subject: __reg.subject, exams: __reg.exams }'), rp = EP.get('{ id: __reg.id, subject: __reg.subject, exams: __reg.exams }');
  if (rm.id !== 'statsmeanci' || rm.subject !== '확률및통계' || JSON.stringify(rm.exams) !== '["기말고사"]') fail(`1번 등록 정보가 다름: ${JSON.stringify(rm)}`);
  if (rp.id !== 'statspropvarci' || rp.subject !== '확률및통계' || JSON.stringify(rp.exams) !== '["기말고사"]') fail(`2번 등록 정보가 다름: ${JSON.stringify(rp)}`);
  // 2) 표 값을 참조 구현으로 다시 계산
  let tbl = 0;
  const T = EM.get('SM_T'), CHI = EP.get('SP_CHI'), ZM = EM.get('SM_Z'), ZP = EP.get('SP_Z');
  for (const lv of [90, 95, 99]) {
    tbl += 2;
    if (ZM[lv] !== REF_Z[lv] || ZP[lv] !== REF_Z[lv]) fail(`z 표 ${lv}%: ${ZM[lv]} · ${ZP[lv]}`);
    const zex = bisect(normUpper, 0, 10, (100 - lv) / 200);
    if (Math.abs(REF_Z[lv] - zex) > 0.006) fail(`z ${lv}% 값 ${REF_Z[lv]} 이 정확값 ${zex.toFixed(4)} 와 너무 다름`);
    for (let df = 1; df <= 30; df++) { tbl++; if (T[lv][df] !== refT(lv, df)) fail(`t 표 ${lv}% df=${df}: 플러그인 ${T[lv][df]} · 참조 ${refT(lv, df)}`); }
  }
  for (const a of ['0.995', '0.975', '0.95', '0.05', '0.025', '0.005'])
    for (let df = 1; df <= 30; df++) { tbl++; if (CHI[a][df] !== refChi(+a, df)) fail(`χ² 표 ${a} df=${df}: 플러그인 ${CHI[a][df]} · 참조 ${refChi(+a, df)}`); }
  // 3) 강의 · 과제 예제 (정정값 포함)
  const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
  const exMean = [
    ['예7-9 (정정값 — 슬라이드 답은 예7-10 복붙)', { kind: 'known', level: 95, n: 100, xbar: 245.69, sd: 46.02 }, 236.67, 254.71],
    ['예7-10', { kind: 'known', level: 95, n: 200, xbar: 250, sd: 100 }, 236.14, 263.86],
    ['예7-11 (t 2.262)', { kind: 'raw', level: 95, data: [32, 38, 42, 29, 30, 37, 33, 40, 37, 35] }, 32.25, 38.35],
    ['예7-12 95%', { kind: 'unknown', level: 95, n: 40, xbar: 3.7, sd: 1.2 }, 3.33, 4.07],
    ['예7-12 99%', { kind: 'unknown', level: 99, n: 40, xbar: 3.7, sd: 1.2 }, 3.21, 4.19],
    ['과제 7-17', { kind: 'raw', level: 95, data: [30, 28, 36, 34, 32, 35, 29, 30, 33, 37, 30, 28, 33, 34, 28, 36] }, 30.41, 33.72],
  ];
  for (const [nm, p, lo, hi] of exMean) {
    const a = EM.call('smSolve', p);
    if (r2(a.lo) !== lo || r2(a.hi) !== hi) fail(`${nm}: (${r2(a.lo)}, ${r2(a.hi)}) (기대 (${lo}, ${hi}))`);
  }
  const p13 = EP.call('spProp', { level: 95, n: 1000, x: 540, p0: 0.5 }), p20 = EP.call('spProp', { level: 95, n: 100, x: 49, p0: 0.5 });
  if (r2(p13.lo) !== 0.51 || r2(p13.hi) !== 0.57 || p13.verdict !== 'above') fail(`예7-13: ${JSON.stringify(p13)}`);
  if (r3(p20.lo) !== 0.392 || r3(p20.hi) !== 0.588 || p20.verdict !== 'contains') fail(`과제 7-20: ${JSON.stringify(p20)}`);
  const v14 = EP.call('spVar', { kind: 'varraw', level: 95, data: [68.2, 57.3, 62.6, 58.9, 67.4, 55.2, 63.5, 61.2, 57.2, 64.5] });
  if (r2(v14.xbar) !== 61.6 || r2(v14.s2) !== 19.61 || r2(v14.lo) !== 9.28 || r2(v14.hi) !== 65.35) fail(`예7-14 (정정값 x̄ 61.6 · S² 19.61): ${JSON.stringify(v14)}`);
  const v23 = EP.call('spVar', { kind: 'varraw', level: 95, data: [30, 28, 36, 34, 32, 35, 29, 30, 33, 37, 30, 28, 33, 34, 28, 36] });
  if (r2(v23.lo) !== 5.27 || r2(v23.hi) !== 23.15) fail(`과제 7-23: (${r2(v23.lo)}, ${r2(v23.hi)}) (기대 (5.27, 23.15))`);
  // 4) 엔진 vs 참조 — 무작위
  let cmp = 0;
  const U = (a, b) => a + Math.random() * (b - a), I = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), L = () => [90, 95, 99][I(0, 2)];
  const cmpObj = (nm, p, a, b, keys) => {
    cmp++;
    for (const k of keys) {
      const ok = typeof b[k] === 'number' ? near(a[k], b[k]) || Math.abs(a[k] - b[k]) <= 1e-9 * Math.max(1, Math.abs(b[k])) * 1e3 : a[k] === b[k];
      if (!ok) { fail(`${nm} ${JSON.stringify(p)} ${k}: 엔진 ${a[k]} · 참조 ${b[k]}`); return; }
    }
  };
  for (let i = 0; i < N * 10; i++) {
    const kind = ['known', 'unknown', 'raw', 'sums'][i % 4], level = L();
    let p;
    if (kind === 'raw') { const n = I(2, 30), m = U(-50, 500), s = U(0.1, 60); p = { kind, level, data: Array.from({ length: n }, () => Math.round((m + s * (Math.random() * 2 - 1)) * 100) / 100) }; }
    else if (kind === 'sums') { const n = I(2, 200), m = U(1, 300), s = U(0.5, 40); p = { kind, level, n, sx: n * m, sxx: (n - 1) * s * s + n * m * m }; }
    else p = { kind, level, n: I(2, 500), xbar: U(-100, 1000), sd: U(0.01, 200) };
    const keys = ['n', 'dist', 'df', 'crit', 'xbar', 'sd', 'se', 'margin', 'lo', 'hi'];
    cmpObj('모평균', p, EM.call('smSolve', p), refMean(p), keys);
    cmpObj('모평균(반올림 3)', p, EM.call('smSolve', p, 3), refMean(p, 3), keys);
  }
  for (let i = 0; i < N * 5; i++) {
    const n = I(10, 3000), p = { kind: 'prop', level: L(), n, x: I(1, n - 1), p0: [0.05, 0.2, 0.3, 0.4, 0.5][I(0, 4)] };
    cmpObj('모비율', p, EP.call('spProp', p), refProp(p), ['phat', 'se', 'margin', 'lo', 'hi', 'verdict']);
    cmpObj('모비율(반올림 3)', p, EP.call('spProp', p, 3), refProp(p, 3), ['phat', 'se', 'margin', 'lo', 'hi', 'verdict']);
  }
  for (let i = 0; i < N * 5; i++) {
    const level = L(), r = Math.random();
    const p = r < 0.33 ? { kind: 'var', level, n: I(2, 31), s2: U(0.01, 500) } : r < 0.66 ? { kind: 'var', level, n: I(2, 31), s: U(0.1, 30) }
      : { kind: 'varraw', level, data: Array.from({ length: I(2, 31) }, () => Math.round(U(0, 100) * 10) / 10) };
    cmpObj('모분산', p, EP.call('spVar', p), refVar(p), ['n', 'df', 's2', 'ss', 'chiHi', 'chiLo', 'lo', 'hi']);
  }
  // 5) 채점 함수
  const okCases = [['236.67', 236.6701, true], ['236.661', 236.6701, true], ['236.66', 236.6701, false], ['236.68', 236.6701, true], ['236.69', 236.6701, false], ['236.65', 236.6701, false],
    [' 236.67 ', 236.6701, true], ['1,236.67', 1236.6701, true], ['−3.5', -3.5, true], ['-3.5', -3.5, true], ['.392', 0.392, true], ['0.40', 0.392, true],
    ['0.41', 0.392, false], ['', 0, false], ['abc', 1, false], ['1e3', 1000, false], ['5.27', 5.2727, true]];
  for (const [v, x, exp] of okCases) {
    if (EM.call('smOk', v, x) !== exp) fail(`채점 smOk(${JSON.stringify(v)}, ${x}) = ${!exp} (기대 ${exp})`);
    if (EP.call('spOk', v, x) !== exp) fail(`채점 spOk(${JSON.stringify(v)}, ${x}) = ${!exp} (기대 ${exp})`);
  }
  // 6) 만든 문제 · 화면
  const s1 = screenCheck(P_MEAN, 'sm', ['known', 'unknown', 'raw', 'sums', 'mix'], refMean, N, fail);
  const s2 = screenCheck(P_PV, 'sp', ['prop', 'var', 'varraw', 'mix'], (p, r) => p.kind === 'prop' ? refProp(p, r) : refVar(p, r), N, fail);
  if (fails.length) { console.log(`❌ 구간추정 자체 검사 실패 (${fails.length}건)`); fails.forEach(m => console.log('  - ' + m)); return 1; }
  console.log(`✅ 구간추정 자체 검사 통과 — 표 값 재계산 ${tbl}개, 강의 · 과제 예제 ${exMean.length + 4}개, 엔진 vs 참조 ${cmp}건, 채점 ${okCases.length * 2}건, `
    + `만든 문제 ${s1.probs + s2.probs}개(정답 · 반올림 흔들림 · 칸별 채점), 화면 그리기 ${s1.draws + s2.draws}번`);
  return 0;
}

const [cmd, ...rest] = process.argv.slice(2);
const code = cmd === 'mean' ? cmdMean('known', rest) : cmd === 'mean-raw' ? cmdMean('raw', rest) : cmd === 'mean-sums' ? cmdMean('sums', rest)
  : cmd === 'prop' ? cmdProp(rest) : cmd === 'var' ? cmdVar('var', rest) : cmd === 'var-raw' ? cmdVar('varraw', rest)
    : cmd === '--self-test' ? cmdSelfTest(rest) : null;
if (code === null) {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 17).map(l => l.slice(3)).join('\n'));
  process.exit(cmd ? 2 : 0);
}
process.exit(code);
