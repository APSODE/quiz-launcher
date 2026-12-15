// 확률및통계 가설검정 계산 검증: 평균 · 비율 · 분산 검정과 일원 분산분석의 정답을 계산한다. (문제의 정답 · 해설 숫자를 확인할 때 쓴다)
//  계산은 실행기 플러그인 엔진(플러그인/확률및통계/3_평균_검정.js · 4_비율_분산_검정.js · 5_일원_분산분석.js)으로 하고,
//  이 파일의 독립 구현(참조)으로 한 번 더 계산해 둘이 다르면 ⚠️ 로 알린다.
//  참조 구현은 엔진과 다른 방법으로 계산한다 — 평균 · 분산은 웰포드(한 번 훑기), 합동분산은 편차 제곱합에서 바로,
//  분산분석은 CM 공식 대신 편차 제곱합 Σnᵢ(X̄ᵢ − X̄)² · ΣΣ(x − X̄ᵢ)², 임계값은 불완전 감마 · 베타 함수로 직접 구한 분포의 역함수.
//  기준은 강의 8장 · 10장 — 플러그인 머리 주석 참고.
//
//  단일 평균  node tools/stats-test-calc.js one n=25 mean=3.9 sd=0.14 mu0=4 alt=left alpha=0.05      (σ를 알면 sigma=, 원자료는 data="1 2 3")
//  두 평균    node tools/stats-test-calc.js two kind=pooled n1=100 m1=82 s1=20 n2=100 m2=78 s2=18 alt=two alpha=0.05   (kind=known|pooled|welch, 분산이면 v1= v2=)
//  대응       node tools/stats-test-calc.js paired a="10.6 9.4 12.3" b="10.2 9.8 11.8" alt=two alpha=0.05   (D = a − b, 요약값이면 n= dbar= sd=)
//  모비율     node tools/stats-test-calc.js prop n=300 x=10 p0=0.05 alt=left alpha=0.05
//  두 모비율  node tools/stats-test-calc.js prop2 n1=50 x1=9 n2=50 x2=5 alt=two alpha=0.05
//  모분산     node tools/stats-test-calc.js var n=10 v=0.16 v0=1 alt=left alpha=0.05
//  두 모분산  node tools/stats-test-calc.js var2 n1=13 v1=0.049 n2=18 v2=0.019 alt=two alpha=0.10
//  분산분석   node tools/stats-test-calc.js anova "65 87 73 79 81 69 | 75 69 83 81 72 79 90 | 59 78 67 62 83 76 | 94 89 80 88" alpha=0.05
//  자체 검사  node tools/stats-test-calc.js --self-test [횟수]   강의 · 과제 예제 고정값 + 임계값 표 전체를 분포 역함수와 비교
//            + 엔진과 참조 구현을 무작위 입력으로 비교 + 가짜 DOM 으로 세 플러그인 화면(모드 · 채점 · 정답 보기 · 예제) 점검
//            + 중간값을 소수 셋째 · 넷째 자리로 반올림해 손으로 푼 답도 맞음인지 + 해설의 계산기 입력 줄을 그대로 계산한 값이 적힌 값 · 정답 칸과 같은지
//            (pre-commit 훅이 플러그인/확률및통계/[345]_ 나 이 파일을 고친 커밋에서 실행)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const DIR = process.env.STATS_PLUGIN_DIR ? path.resolve(process.env.STATS_PLUGIN_DIR) : path.join(ROOT, '플러그인', '확률및통계');
const FILES = { ht: '3_평균_검정.js', hp: '4_비율_분산_검정.js', av: '5_일원_분산분석.js' };

// ── 플러그인 엔진 불러오기 (vm 샌드박스, DOM 은 아무것도 안 하는 대역) ──
function loadEngine(key) {
  const ctx = vm.createContext(Object.create(null));
  vm.runInContext(`
    var __noop = new Proxy(function () {}, { get: function (t, k) { return k === Symbol.toPrimitive ? function () { return ''; } : __noop; }, apply: function () { return __noop; }, construct: function () { return __noop; } });
    var document = __noop, window = this, localStorage = __noop, console = { log: function () {}, warn: function () {} };
    var __reg = null; function registerPractice(m) { __reg = m; } function escHtml(s) { return String(s); }
    function prRand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }`, ctx);
  const file = path.join(DIR, FILES[key]);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: FILES[key], timeout: 2000 });
  const call = (fn, ...a) => {
    ctx.__x = JSON.stringify(a);
    return JSON.parse(vm.runInContext(`(function () { var r = ${fn}.apply(null, JSON.parse(__x)); return r === undefined ? 'null' : JSON.stringify(r); })()`, ctx, { timeout: 2000 }));
  };
  const get = expr => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  return { call, get };
}

// ── 분포 함수 (참조: 엔진의 표와 따로, 불완전 감마 · 베타 함수로 직접 계산) ──
function lnGamma(x) {
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function gammaQ(a, x) {   // 위쪽 정규화 불완전 감마 Q(a, x)
  if (x <= 0) return 1;
  if (x < a + 1) {
    let sum = 1 / a, del = sum, ap = a;
    for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a); b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}
function betaCf(a, b, x) {
  let c = 1, d = 1 - (a + b) * x / (a + 1);
  if (Math.abs(d) < 1e-300) d = 1e-300;
  d = 1 / d; let h = d;
  for (let m = 1; m < 1000; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
function betaI(a, b, x) {   // 정규화 불완전 베타 I_x(a, b)
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betaCf(a, b, x) / a : 1 - bt * betaCf(b, a, 1 - x) / b;
}
const SF = {   // 오른쪽 꼬리 넓이 (x > 0)
  z: x => 0.5 * gammaQ(0.5, x * x / 2),
  t: (x, v) => 0.5 * betaI(v / 2, 0.5, v / (v + x * x)),
  chi: (x, k) => gammaQ(k / 2, x / 2),
  f: (x, d1, d2) => betaI(d2 / 2, d1 / 2, d2 / (d2 + d1 * x)),
};
function isf(kind, a, ...df) {   // 오른쪽 넓이가 a인 값 (이분법)
  let lo = 0, hi = 1;
  while (SF[kind](hi, ...df) > a) hi *= 2;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (SF[kind](m, ...df) > a) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// ── 참조 구현 (엔진과 따로 작성) ──
function welford(xs) {   // 한 번 훑으며 평균 · 편차 제곱합
  let n = 0, mean = 0, m2 = 0;
  for (const x of xs) { n++; const d = x - mean; mean += d / n; m2 += d * (x - mean); }
  return { n, mean, var: m2 / (n - 1), sd: Math.sqrt(m2 / (n - 1)), ss: m2 };
}
const REF = {
  one(p) {   // { n, mean, sd | sigma, mu0 }
    const z = p.sigma != null || p.n >= 31, s = p.sigma != null ? p.sigma : p.sd;
    return { dist: z ? 'z' : 't', df: z ? null : p.n - 1, stat: (p.mean - p.mu0) * Math.sqrt(p.n) / s };
  },
  two(p) {   // { kind, n1, m1, v1, n2, m2, v2 }
    const d = p.m1 - p.m2;
    if (p.kind === 'pooled') {
      const ss = p.v1 * (p.n1 - 1) + p.v2 * (p.n2 - 1), dfp = p.n1 + p.n2 - 2, sp2 = ss / dfp;
      return { dist: dfp + 2 >= 31 ? 'z' : 't', df: dfp + 2 >= 31 ? null : dfp, sp2, stat: d / Math.sqrt(sp2 / p.n1 + sp2 / p.n2) };
    }
    return { dist: 'z', df: null, sp2: null, stat: d / Math.sqrt(p.v1 / p.n1 + p.v2 / p.n2) };
  },
  paired(p) { const z = p.n >= 31; return { dist: z ? 'z' : 't', df: z ? null : p.n - 1, stat: p.dbar * Math.sqrt(p.n) / p.sd }; },
  prop(p) { const ph = p.phat != null ? p.phat : p.x / p.n; return { phat: ph, stat: (ph - p.p0) * Math.sqrt(p.n) / Math.sqrt(p.p0 * (1 - p.p0)) }; },
  prop2(p) {
    const q = (p.x1 + p.x2) / (p.n1 + p.n2);
    return { pool: q, stat: (p.x1 * p.n2 - p.x2 * p.n1) / (p.n1 * p.n2) / Math.sqrt(q * (1 - q) * (p.n1 + p.n2) / (p.n1 * p.n2)) };
  },
  var(p) { return { df: p.n - 1, stat: p.v * (p.n - 1) / p.v0 }; },
  var2(p) {   // 분자 = 양측이면 큰 쪽, 단측이면 H₁에서 크다고 한 쪽
    const top = p.alt === 'two' ? (p.v2 > p.v1 ? 2 : 1) : p.alt === 'left' ? 2 : 1;
    return top === 1 ? { f: p.v1 / p.v2, d1: p.n1 - 1, d2: p.n2 - 1 } : { f: p.v2 / p.v1, d1: p.n2 - 1, d2: p.n1 - 1 };
  },
  anova(groups) {
    const st = groups.map(welford), all = welford([].concat(...groups)), k = groups.length, N = all.n;
    const sstr = st.reduce((a, s) => a + s.n * (s.mean - all.mean) ** 2, 0), sse = st.reduce((a, s) => a + s.ss, 0);
    return { k, N, sstr, sse, sst: all.ss, df1: k - 1, df2: N - k, dft: N - 1, mstr: sstr / (k - 1), mse: sse / (N - k), f: (sstr / (k - 1)) / (sse / (N - k)) };
  },
  // 판정: 통계량이 기각역(꼬리 넓이 기준)에 들어가나 — 임계값을 분포 역함수로 직접 구해 비교
  rejectZT(stat, dist, df, alt, alpha) {
    const tail = alt === 'two' ? alpha / 2 : alpha, c = dist === 'z' ? isf('z', tail) : isf('t', tail, df);
    return alt === 'two' ? Math.abs(stat) > c : alt === 'right' ? stat > c : stat < -c;
  },
  rejectChi(stat, df, alt, alpha) {
    if (alt === 'right') return stat > isf('chi', alpha, df);
    if (alt === 'left') return stat < isf('chi', 1 - alpha, df);
    return stat < isf('chi', 1 - alpha / 2, df) || stat > isf('chi', alpha / 2, df);
  },
  rejectF(f, d1, d2, alt, alpha) { return f > isf('f', alt === 'two' ? alpha / 2 : alpha, d1, d2); },
};
const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-9 : tol) * Math.max(1, Math.abs(a), Math.abs(b));
const r4 = x => Math.round(x * 1e4) / 1e4;
const nums = s => String(s).trim().split(/[\s,]+/).filter(Boolean).map(Number);
function kv(args) { const o = {}; args.forEach(a => { const i = a.indexOf('='); if (i > 0) o[a.slice(0, i)] = a.slice(i + 1); }); return o; }
const NUMK = ['n', 'mean', 'sd', 'sigma', 'mu0', 'n1', 'm1', 's1', 'v1', 'n2', 'm2', 's2', 'v2', 'dbar', 'x', 'p0', 'phat', 'x1', 'x2', 'v', 'v0', 'alpha'];
function opts(args) { const o = kv(args); NUMK.forEach(k => { if (o[k] != null) o[k] = +o[k]; }); if (o.alpha == null) o.alpha = 0.05; if (!o.alt) o.alt = 'two'; return o; }

// ── 명령 ──
function show(rows, extra) {
  let bad = 0;
  for (const [nm, a, b] of rows) {
    const same = typeof a === 'number' ? near(a, b, 1e-9) : a === b; if (!same) bad++;
    console.log(`${nm.padEnd(16)} ${String(typeof a === 'number' ? r4(a) : a).padStart(12)}${same ? '' : `   ⚠️ 참조 구현 ${typeof b === 'number' ? r4(b) : b}`}`);
  }
  if (extra) console.log(extra);
  return bad ? 1 : 0;
}
function decText(rej) { return rej ? 'H₀ 기각' : 'H₀ 채택'; }
function cmdMeanLike(kind, args) {
  const o = opts(args), E = loadEngine('ht');
  let p, a, b;
  if (kind === 'one') {
    if (o.data) { const s = E.call('htStats', nums(o.data)); p = { n: s.n, mean: s.mean, sd: s.sd, mu0: o.mu0 }; console.log(`자료 → n = ${s.n}, X̄ = ${r4(s.mean)}, S = ${r4(s.sd)}`); }
    else p = { n: o.n, mean: o.mean, sd: o.sd, sigma: o.sigma, mu0: o.mu0 };
    if (p.sigma == null) delete p.sigma;
    a = E.call('htOne', p); b = REF.one(p);
  } else if (kind === 'two') {
    p = { kind: o.kind || 'pooled', n1: o.n1, m1: o.m1, n2: o.n2, m2: o.m2, v1: o.v1 != null ? o.v1 : o.s1 * o.s1, v2: o.v2 != null ? o.v2 : o.s2 * o.s2 };
    a = E.call('htTwo', p); b = REF.two(p);
  } else {
    if (o.a) { const ds = nums(o.a).map((x, i) => x - nums(o.b)[i]), s = welford(ds); p = { n: s.n, dbar: s.mean, sd: s.sd }; console.log(`차이 D → n = ${s.n}, d̄ = ${r4(s.mean)}, S_d = ${r4(s.sd)}`); }
    else p = { n: o.n, dbar: o.dbar, sd: o.sd };
    a = E.call('htPaired', p); b = REF.paired(p);
  }
  const c = E.call('htCrit', a.dist, o.alt, o.alpha, a.df), dec = E.call('htDecide', a.stat, o.alt, c);
  const rows = [['분포', a.dist === 't' ? `t(${a.df})` : 'Z', b.dist === 't' ? `t(${b.df})` : 'Z']];
  if (a.sp2 != null) rows.push(['합동분산 Sp²', a.sp2, b.sp2]);
  rows.push(['검정통계량', a.stat, b.stat], ['결론', dec === 'reject' ? 'H₀ 기각' : 'H₀ 채택', decText(REF.rejectZT(b.stat, b.dist, b.df, o.alt, o.alpha))]);
  return show(rows, `임계값(표) ${c}${E.call('htSafe', a.stat, o.alt, c) ? '' : '   ⚠️ 통계량이 임계값에 가까움 — 반올림에 따라 결론이 바뀔 수 있음'}`);
}
function cmdPropVar(kind, args) {
  const o = opts(args), E = loadEngine('hp');
  let a, b, rows, rej;
  if (kind === 'prop') {
    const p = o.phat != null ? { n: o.n, phat: o.phat, p0: o.p0 } : { n: o.n, x: o.x, p0: o.p0 };
    a = E.call('hpProp', p); b = REF.prop(p);
    rows = [['표본비율 P̂', a.phat, b.phat], ['검정통계량', a.stat, b.stat]]; rej = REF.rejectZT(b.stat, 'z', null, o.alt, o.alpha);
  } else if (kind === 'prop2') {
    const p = { n1: o.n1, x1: o.x1, n2: o.n2, x2: o.x2 };
    a = E.call('hpProp2', p); b = REF.prop2(p);
    rows = [['합동비율 P̂', a.pool, b.pool], ['검정통계량', a.stat, b.stat]]; rej = REF.rejectZT(b.stat, 'z', null, o.alt, o.alpha);
  } else if (kind === 'var') {
    const p = { n: o.n, v: o.v != null ? o.v : o.s * o.s, v0: o.v0 != null ? o.v0 : o.s0 * o.s0 };
    a = E.call('hpVar', p); b = REF.var(p);
    rows = [['자유도', a.df, b.df], ['χ²', a.stat, b.stat]]; rej = REF.rejectChi(b.stat, b.df, o.alt, o.alpha);
  } else {
    const p = { n1: o.n1, v1: o.v1, n2: o.n2, v2: o.v2, alt: o.alt };
    a = E.call('hpVar2', p); b = REF.var2(p); a.stat = a.f;
    rows = [['F', a.f, b.f], ['분자 자유도', a.d1, b.d1], ['분모 자유도', a.d2, b.d2]]; rej = REF.rejectF(b.f, b.d1, b.d2, o.alt, o.alpha);
  }
  const cr = E.call('hpCrits', kind, o.alt, o.alpha, a.df, a.d1, a.d2), st = kind === 'var2' ? a.f : a.stat;
  const dec = cr.lo == null && cr.hi == null ? '(표에 없는 자유도)' : E.call('hpDecide', kind, st, o.alt, cr) === 'reject' ? 'H₀ 기각' : 'H₀ 채택';
  rows.push(['결론', dec, decText(rej)]);
  return show(rows, `임계값(표) ${JSON.stringify(cr)}`);
}
function cmdAnova(args) {
  const groups = String(args[0] || '').split('|').map(nums).filter(g => g.length), o = opts(args.slice(1));
  if (groups.length < 2) { console.error('사용법: anova "집단1 값들 | 집단2 값들 | …" [alpha=0.05]'); return 2; }
  const E = loadEngine('av'), a = E.call('avCalc', groups), b = REF.anova(groups), c = E.call('avCrit', o.alpha, a.df1, a.df2);
  const rows = [['처리제곱합 SSTr', a.sstr, b.sstr], ['오차제곱합 SSE', a.sse, b.sse], ['총제곱합 SST', a.sst, b.sst], ['처리 자유도', a.df1, b.df1], ['오차 자유도', a.df2, b.df2],
    ['MSTr', a.mstr, b.mstr], ['MSE', a.mse, b.mse], ['F', a.f, b.f]];
  if (c != null) rows.push(['결론', E.call('avDecide', a.f, c) === 'reject' ? 'H₀ 기각' : 'H₀ 채택', decText(REF.rejectF(b.f, b.df1, b.df2, 'right', o.alpha))]);
  return show(rows, `임계값 F(${a.df1}, ${a.df2}) = ${c == null ? '표에 없음' : c}`);
}

// ── 자체 검사 ──
function cmdSelfTest(args) {
  const N = Math.max(1, +(args[0] || 300)), fails = [];
  const fail = m => { if (fails.length < 40) fails.push(m); };
  const H = loadEngine('ht'), P = loadEngine('hp'), A = loadEngine('av');
  const pick = a => a[Math.floor(Math.random() * a.length)], U = (a, b) => a + Math.random() * (b - a), I = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const ALTS = ['two', 'right', 'left'], ALPHAS = [0.1, 0.05, 0.01];
  const expect = (nm, got, want, tol) => { if (!(Math.abs(got - want) <= tol)) fail(`${nm}: ${got} (기대 ${want})`); };
  // 1) 등록 정보
  for (const [E, id] of [[H, 'meantest'], [P, 'propvartest'], [A, 'anova1']]) {
    const reg = E.get('{ id: __reg.id, subject: __reg.subject, exams: __reg.exams }');
    if (reg.id !== id || reg.subject !== '확률및통계' || JSON.stringify(reg.exams) !== '["기말고사"]') fail(`등록 정보가 다름: ${JSON.stringify(reg)}`);
  }
  // 2) 임계값 표 ↔ 분포 역함수 (z 표는 강의 표기 2.33 · 2.57 이라 0.006까지)
  let tabs = 0;
  const ZA = [0.1, 0.05, 0.025, 0.01, 0.005];
  for (const E of [H, P]) {
    const z = E.get(E === H ? 'HT_Z' : 'HP_Z');
    ZA.forEach((a, i) => { tabs++; if (Math.abs(z[i] - isf('z', a)) > 0.006) fail(`z 표 ${a}: ${z[i]} (정확 ${isf('z', a)})`); });
  }
  const T = H.get('HT_T');
  for (let df = 1; df <= 30; df++) ZA.forEach((a, i) => { tabs++; if (Math.abs(T[df][i] - isf('t', a, df)) > 0.0006) fail(`t 표 ${a}(${df}): ${T[df][i]} (정확 ${r4(isf('t', a, df))})`); });
  const CHI = P.get('HP_CHI'), CA = P.get('HP_CA');
  for (let df = 1; df <= 30; df++) CA.forEach((a, i) => { tabs++; if (Math.abs(CHI[df][i] - isf('chi', a, df)) > 0.0006) fail(`χ² 표 ${a}(${df}): ${CHI[df][i]} (정확 ${r4(isf('chi', a, df))})`); });
  for (const [E, pre] of [[P, 'HP'], [A, 'AV']]) {
    const F1 = E.get(pre + '_F1'), F2 = E.get(pre + '_F2'), FT = E.get(pre + '_F');
    for (const a of Object.keys(FT)) for (const d2 of F2) F1.forEach((d1, i) => {
      tabs++; const want = isf('f', +a, d1, d2);
      if (Math.abs(FT[a][d2][i] - want) > 0.0051 + 1e-9) fail(`F 표(${pre}) ${a}(${d1}, ${d2}): ${FT[a][d2][i]} (정확 ${r4(want)})`);
    });
  }
  // 3) 강의 · 과제 예제 (슬라이드 정정 포함)
  const ex = [
    ['예8-1', H.call('htOne', { n: 100, mean: 145, sd: 20, mu0: 140 }).stat, 2.5, 1e-9],
    ['예8-3', H.call('htOne', { n: 25, mean: 3.9, sd: 0.14, mu0: 4 }).stat, -3.5714, 1e-4],
    ['예8-4', H.call('htTwo', { kind: 'pooled', n1: 100, m1: 82, v1: 400, n2: 100, m2: 78, v2: 324 }).stat, 1.4866, 1e-4],
    ['예8-5', H.call('htTwo', { kind: 'welch', n1: 40, m1: 10, v1: 4.3, n2: 40, m2: 8, v2: 5.7 }).stat, 4, 1e-9],
    ['예8-6', H.call('htTwo', { kind: 'pooled', n1: 10, m1: 10.37, v1: 0.105, n2: 10, m2: 9.83, v2: 0.058 }).stat, 4.2296, 1e-4],
    ['예8-7', H.call('htPaired', (s => ({ n: s.n, dbar: s.mean, sd: s.sd }))(welford([0.4, -0.4, 0.5, 0.6, -0.5]))).stat, 0.510, 1e-3],
    ['예8-8', H.call('htPaired', (s => ({ n: s.n, dbar: s.mean, sd: s.sd }))(welford([15, 4, 2, 7, 2, 13, 3, 4]))).stat, 3.4909, 1e-4],
    ['과제 8-6', H.call('htOne', Object.assign(H.call('htFromSums', 49, 50.3, 68), { mu0: 1.18 })).stat, -1.8398, 1e-4],
    ['과제 8-10', H.call('htOne', Object.assign(H.call('htStats', [15.6, 16.2, 22.5, 20.5, 16.4, 19.4, 16.6, 17.9, 12.7, 13.9]), { mu0: 20 })).stat, -3.002, 1e-3],
    ['과제 8-12 (c)', H.call('htTwo', { kind: 'pooled', n1: 12, m1: 17.5, v1: 9.5, n2: 13, m2: 14.3, v2: 8.7 }).stat, 2.652, 1e-3],
    ['예8-9', P.call('hpProp', { n: 300, x: 10, p0: 0.05 }).stat, -1.3245, 1e-4],
    ['예8-10', P.call('hpProp', { n: 400, x: 100, p0: 0.2 }).stat, 2.5, 1e-9],
    ['과제 8-29', P.call('hpProp', { n: 70, x: 6, p0: 0.15 }).stat, -1.506, 1e-3],
    ['예8-11', P.call('hpProp2', { n1: 50, x1: 9, n2: 50, x2: 5 }).stat, 1.1528, 1e-4],
    ['과제 8-32', P.call('hpProp2', { n1: 500, x1: 200, n2: 500, x2: 250 }).stat, -3.178, 1e-3],
    ['과제 8-35', P.call('hpProp2', { n1: 120, x1: 107, n2: 141, x2: 73 }).stat, 6.508, 1e-3],
    ['예8-12', P.call('hpVar', { n: 10, v: 0.16, v0: 1 }).stat, 1.44, 1e-9],
    ['예8-13', P.call('hpVar', { n: 15, v: 0.4225, v0: 0.36 }).stat, 16.4306, 1e-4],
    ['과제 8-39', P.call('hpVar', { n: 25, v: 19.6, v0: 16 }).stat, 29.4, 1e-9],
    ['예8-14', P.call('hpVar2', { n1: 13, v1: 0.049, n2: 18, v2: 0.019, alt: 'two' }).f, 2.5789, 1e-4],
    ['예8-15', P.call('hpVar2', { n1: 25, v1: 76, n2: 25, v2: 46, alt: 'right' }).f, 1.6522, 1e-4],
  ];
  ex.forEach(([nm, got, want, tol]) => expect(nm, got, want, tol));
  // 슬라이드 정정 · 결론
  const crit = (dist, alt, a, df) => H.call('htCrit', dist, alt, a, df);
  if (H.call('htDecide', 4, 'right', crit('z', 'right', 0.05, null)) !== 'reject') fail('예8-5: 오른쪽 단측 T = 4 → H₀ 기각이어야 함');
  if (crit('t', 'two', 0.05, 9) !== 2.262 || crit('t', 'left', 0.05, 24) !== -1.711 || crit('z', 'two', 0.01, null) !== 2.57) fail('t · z 표 값이 강의 값과 다름');
  const hcr = (t, alt, a, df, d1, d2) => P.call('hpCrits', t, alt, a, df, d1, d2);
  if (hcr('var', 'left', 0.05, 9).lo !== 3.325 || hcr('var', 'right', 0.01, 14).hi !== 29.141) fail('χ² 임계값이 예8-12 · 13과 다름');
  if (hcr('var2', 'two', 0.1, null, 12, 17).hi !== 2.38 || hcr('var2', 'right', 0.05, null, 24, 24).hi !== 1.98) fail('F 임계값이 예8-14 · 15와 다름');
  const lv = P.call('hpVar2', { n1: 11, v1: 3, n2: 21, v2: 9, alt: 'left' });
  if (lv.f !== 3 || lv.d1 !== 20 || lv.d2 !== 10) fail(`왼쪽 단측 F 규칙(크다고 주장하는 σ₂²를 분자로): ${JSON.stringify(lv)}`);
  const e102 = A.call('avCalc', [[65, 87, 73, 79, 81, 69], [75, 69, 83, 81, 72, 79, 90], [59, 78, 67, 62, 83, 76], [94, 89, 80, 88]]);
  expect('예10-2 SST(TSS)', e102.sst, 1909.2174, 1e-4); expect('예10-2 SSTr(SST)', e102.sstr, 712.5864, 1e-4);
  expect('예10-2 SSE (슬라이드 1,996.6 → 1,196.6)', e102.sse, 1196.631, 1e-3); expect('예10-2 F', e102.f, 3.7715, 1e-4);
  if (A.call('avCrit', 0.05, 3, 19) !== 3.13 || A.call('avDecide', e102.f, 3.13) !== 'reject') fail('예10-2: F(3, 19) = 3.13, 기각이어야 함');
  const e109 = A.call('avCalc', [[30.1, 31.6, 25.4, 33.3, 29.0, 30.9, 28.5, 29.3, 31.2, 32.7], [34.5, 30.3, 31.7, 29.0, 30.5, 32.6, 33.1, 31.9, 23.2, 26.7], [28.3, 27.1, 28.3, 30.2, 31.5, 29.4, 30.4, 24.6, 32.3, 28.7]]);
  expect('과제 10-9 SSE', e109.sse, 192.541, 1e-3); expect('과제 10-9 F', e109.f, 0.675, 1e-3);
  const e107 = A.call('avSolve', { df1: 4, dft: 34, sstr: 24.7, sst: 62.4 });
  expect('과제 10-7 F', e107.f, 4.914, 1e-3); expect('과제 10-7 MSE', e107.mse, 1.2567, 1e-4);
  // 4) 엔진 vs 참조 — 무작위 입력
  let cmp = 0;
  const same = (nm, a, b, keys) => { cmp++; for (const k of keys) if (typeof b[k] === 'number' ? !near(a[k], b[k], 1e-9) : a[k] !== b[k]) { fail(`${nm} ${k}: 엔진 ${a[k]} · 참조 ${b[k]}`); return; } };
  for (let i = 0; i < N; i++) {
    const xs = Array.from({ length: I(2, 40) }, () => Math.round(U(-50, 200) * 100) / 100), st = H.call('htStats', xs), w = welford(xs);
    same('htStats', st, w, ['n', 'mean', 'var']);
    const sx = xs.reduce((a, b) => a + b, 0), sxx = xs.reduce((a, b) => a + b * b, 0), fs = H.call('htFromSums', xs.length, sx, sxx);
    if (!near(fs.mean, w.mean, 1e-9) || !near(fs.var, w.var, 1e-6)) fail(`htFromSums: ${JSON.stringify(fs)} · 참조 ${w.mean} ${w.var}`);
    const one = { n: I(2, 150), mean: U(0, 100), sd: U(0.1, 30), mu0: U(0, 100) };
    if (Math.random() < 0.3) one.sigma = U(0.1, 30);
    same('htOne', H.call('htOne', one), REF.one(one), ['dist', 'df', 'stat']);
    const two = { kind: pick(['known', 'pooled', 'welch']), n1: I(2, 80), m1: U(0, 100), v1: U(0.01, 400), n2: I(2, 80), m2: U(0, 100), v2: U(0.01, 400) };
    same('htTwo', H.call('htTwo', two), REF.two(two), ['dist', 'df', 'stat'].concat(two.kind === 'pooled' ? ['sp2'] : []));
    const pr = { n: I(2, 120), dbar: U(-20, 20), sd: U(0.1, 15) };
    same('htPaired', H.call('htPaired', pr), REF.paired(pr), ['dist', 'df', 'stat']);
    const pp = { n: I(10, 2000), p0: U(0.01, 0.99) }; pp.x = I(0, pp.n);
    same('hpProp', P.call('hpProp', pp), REF.prop(pp), ['phat', 'stat']);
    const p2 = { n1: I(10, 1000), n2: I(10, 1000) }; p2.x1 = I(1, p2.n1 - 1); p2.x2 = I(1, p2.n2 - 1);
    same('hpProp2', P.call('hpProp2', p2), REF.prop2(p2), ['pool', 'stat']);
    const pv = { n: I(2, 31), v: U(0.001, 50), v0: U(0.001, 50) };
    same('hpVar', P.call('hpVar', pv), REF.var(pv), ['df', 'stat']);
    const v2 = { n1: I(2, 61), v1: U(0.01, 100), n2: I(2, 61), v2: U(0.01, 100), alt: pick(ALTS) };
    same('hpVar2', P.call('hpVar2', v2), REF.var2(v2), ['f', 'd1', 'd2']);
    const gs = Array.from({ length: I(2, 6) }, () => Array.from({ length: I(2, 9) }, () => Math.round(U(0, 100) * 10) / 10));
    const an = A.call('avCalc', gs), ar = REF.anova(gs);
    cmp++;
    for (const k of ['sstr', 'sse', 'sst', 'mstr', 'mse', 'f']) if (!near(an[k], ar[k], 1e-7)) { fail(`avCalc ${k}: 엔진 ${an[k]} · 참조 ${ar[k]} ${JSON.stringify(gs)}`); break; }
    for (const k of ['df1', 'df2', 'dft']) if (an[k] !== ar[k]) fail(`avCalc ${k}: 엔진 ${an[k]} · 참조 ${ar[k]}`);
    if (ar.f < 1e-6) continue;   // 집단 평균이 우연히 모두 같으면 F = 0 이라 F에서 MSE를 되짚을 수 없다
    // 빈칸 채우기: 어느 조합을 줘도 같은 표가 나오나
    const tb = A.call('avTable', { k: ar.k, N: ar.N, sstr: ar.sstr, sse: ar.sse });
    for (const give of [['df1', 'dft', 'sstr', 'sst'], ['df1', 'df2', 'mstr', 'mse'], ['df1', 'dft', 'sstr', 'f'], ['df2', 'dft', 'sse', 'mstr']]) {
      const g = {}; give.forEach(k => { g[k] = tb[k]; });
      const sv = A.call('avSolve', g);
      for (const k of ['df1', 'df2', 'dft', 'sstr', 'sse', 'sst', 'mstr', 'mse', 'f']) if (!near(sv[k], tb[k], 1e-7)) { fail(`avSolve ${give.join('·')} → ${k}: ${sv[k]} (기대 ${tb[k]})`); break; }
    }
  }
  // 5) 채점 함수
  const okCases = [['2.5', 2.5, 'num', true], ['2.509', 2.5, 'num', true], ['2.511', 2.5, 'num', false], ['−3.571', -3.5714, 'num', true], ['-3.57', -3.5714, 'num', true],
    ['3.57', -3.5714, 'num', false], ['1,196.6', 1196.631, 'num', false], ['1,196.63', 1196.631, 'num', true], ['', 2.5, 'num', false], ['abc', 2.5, 'num', false],
    ['-1.96', 1.96, 'pm', true], ['1.96', 1.96, 'pm', true], ['1.95', 1.96, 'pm', true], ['1.94', 1.96, 'pm', false], ['19', 19, 'int', true], ['19.0', 19, 'int', true], ['19.5', 19, 'int', false],
    ['reject', 'reject', 'sel', true], ['accept', 'reject', 'sel', false]];
  for (const E of [[H, 'htOk'], [P, 'hpOk'], [A, 'avOk']]) for (const [v, x, kind, exp] of okCases) {
    if (E[1] === 'avOk' && kind === 'pm') continue;
    if (E[0].call(E[1], v, x, kind) !== exp) fail(`채점 ${E[1]}(${JSON.stringify(v)}, ${x}, ${kind}) = ${!exp} (기대 ${exp})`);
  }
  // 6) 화면 + 만든 문제의 결론이 정확한 임계값 · 반올림한 통계량에서도 같은가
  const sm = renderSmoke(N);
  sm.problems.forEach(fail);
  if (fails.length) { console.log(`❌ 확률및통계 검정 자체 검사 실패 (${fails.length}건)`); fails.forEach(m => console.log('  - ' + m)); return 1; }
  console.log(`✅ 확률및통계 검정 자체 검사 통과 — 임계값 표 ${tabs}칸, 강의 · 과제 예제 ${ex.length + 12}건, 엔진 vs 참조 ${cmp}건, 채점 ${okCases.length * 3 - 4}건, 화면 그리기 ${sm.draws}번, 만든 문제 ${sm.probs}개(결론 · 중간값 반올림 · 계산기 입력)`);
  return 0;
}

// ── 화면 점검 (가짜 DOM) ──
function renderSmoke(N) {
  const problems = [];
  let draws = 0, probs = 0;
  const SPEC = {
    ht: { file: FILES.ht, P: 'HT', p: 'ht', modes: ['one', 'two', 'paired', 'mix'], main: 'ht-main', hyp: true },
    hp: { file: FILES.hp, P: 'HP', p: 'hp', modes: ['prop', 'prop2', 'var', 'var2', 'mix'], main: 'hp-main', hyp: true },
    av: { file: FILES.av, P: 'AV', p: 'av', modes: ['raw', 'fill', 'mix'], main: 'av-main', hyp: false },
  };
  for (const key of Object.keys(SPEC)) {
    const sp = SPEC[key], els = {}, store = {};
    const el = id => (els[id] = els[id] || { id, innerHTML: '', value: '', textContent: '' });
    const ctx = vm.createContext({
      console: { log() {}, warn() {} }, Math, JSON, String, Number, Array, Object, Set, Symbol, isFinite,
      document: { getElementById: el }, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
      escHtml: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
      prRand: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    });
    vm.runInContext('var __reg = null; function registerPractice(m) { __reg = m; }', ctx);
    vm.runInContext(fs.readFileSync(path.join(DIR, sp.file), 'utf8'), ctx, { filename: sp.file, timeout: 2000 });
    const root = { innerHTML: '' };
    ctx.__root = root;
    const run = code => vm.runInContext(code, ctx, { timeout: 10000 });
    run('__reg.mount(__root)');
    if (!new RegExp(sp.main).test(root.innerHTML) || !/<style>/.test(root.innerHTML)) problems.push(`${key}: mount 가 설정 카드를 그리지 않았습니다`);
    const html = () => el(sp.main).innerHTML;
    const badHtml = h => !h || /undefined|NaN|Infinity|\[object|null<|>null/.test(h) || /<[\s\d−-]/.test(h) || /을\(를\)|이\(가\)|와\(과\)|은\(는\)/.test(h);
    const S = `${sp.P}.st`;
    for (const hyp of sp.hyp ? [false, true] : [false]) {
      if (sp.hyp) run(`${sp.p}SetHyp(${hyp})`);
      for (const mode of sp.modes) {
        run(`${sp.p}SetMode(${JSON.stringify(mode)})`);
        for (let k = 0; k < 25; k++) {
          for (const step of [`${sp.p}Next()`, `${sp.p}Check()`, `${sp.p}Reveal()`, `${sp.p}Example()`, `${sp.p}Check()`, `${sp.p}Reveal()`]) {
            run(step); draws++;
            const h = html();
            if (badHtml(h)) { const m = h && (h.match(/.{0,60}(undefined|NaN|Infinity|\[object|null<|>null|<[\s\d−-]).{0,40}/) || [''])[0]; problems.push(`${key} ${mode} ${step}: ${m || '빈 화면'}`); break; }
          }
          const e = { prevented: false, preventDefault() { this.prevented = true; } }; ctx.__e = e; run('__reg.onEnter(__e)');
        }
        if (mode !== 'mix') for (let k = 0; k < 4; k++) {   // 강의 · 과제 예제의 계산기 입력도 그대로 계산해 본다
          run(`${sp.p}Example(); ${sp.p}Reveal()`);
          const st = JSON.parse(run(`JSON.stringify(${S})`)), msg = checkKeys(key, st, html());
          if (msg) problems.push(`${key} ${mode} ${st.name}: ${msg}`);
        }
        // 정답 표시값을 넣으면 모두 맞음, 한 칸을 틀리게 하면 그 칸만 틀림 · 결론이 정확한 임계값 · 반올림한 통계량에서도 같음
        const reps = mode === 'mix' ? Math.ceil(N / 3) : N;
        for (let k = 0; k < reps; k++) {
          run(`${sp.p}Next(); ${S}.fields.forEach(function (f) { ${S}.vals[f[0]] = f[3] === 'sel' ? f[4] : f[2]; }); ${sp.p}Check()`);
          const bad = run(`JSON.stringify(Object.keys(${S}.marks).filter(function (k) { return !${S}.marks[k]; }))`);
          if (bad !== '[]') { problems.push(`${key} ${mode}: 정답 표시값으로 채점했는데 틀림 ${bad} ${run(`JSON.stringify(${S}.fields.map(function (f) { return [f[0], f[2], f[4]]; }))`)}`); break; }
          const wrong = JSON.parse(run(`(function () { var S = ${S}, i = Math.floor(Math.random() * S.fields.length), f = S.fields[i];
            if (f[3] === 'sel') { var o = f[5].filter(function (x) { return x[0] !== f[4]; })[0]; S.vals[f[0]] = o[0]; }
            else S.vals[f[0]] = String((f[3] === 'pm' ? Math.abs(f[4]) : f[4]) + (f[3] === 'int' ? 1 : 0.05));
            ${sp.p}Check(); return JSON.stringify([f[0], S.vals[f[0]], S.marks[f[0]]]); })()`));
          if (wrong[2] !== false) { problems.push(`${key} ${mode}: 틀린 값을 맞음으로 채점 ${JSON.stringify(wrong)}`); break; }
          const st = JSON.parse(run(`JSON.stringify(${S})`));
          probs++;
          const msg = checkProblem(key, st) || checkRounding(key, st) || checkKeys(key, st, html());
          if (msg) { problems.push(`${key} ${mode}: ${msg} ${JSON.stringify(st.p || st.given || st.groups).slice(0, 200)}`); break; }
        }
      }
    }
  }
  return { problems, draws, probs };
}
// 학생이 중간값을 소수 d자리로 반올림해 풀고 답을 둘째 자리로 적어도 0.01 안에 드는가 (엔진의 ○○Rough 와 따로 작성)
function checkRounding(key, S) {
  for (const d of [3, 4]) {
    const half = (x, n) => +((x < 0 ? -1 : 1) * Math.floor(Math.abs(x) * 10 ** n + 0.5 + 1e-5) / 10 ** n).toFixed(n), q = x => half(x, d), a = {};
    if (key === 'ht') {
      const p = S.p;
      if (S.mode === 'one') {
        const w = S.xs ? welford(S.xs) : { mean: p.mean, sd: p.sigma != null ? p.sigma : p.sd };
        a.mean = q(w.mean); a.sd = q(w.sd);
        if (S.variant === 'sums') { a.mean = q(S.sx / p.n); a.var = q((S.sxx - S.sx * S.sx / p.n) / (p.n - 1)); a.sd = q(Math.sqrt(a.var)); }
        a.stat = (a.mean - p.mu0) / q(a.sd / Math.sqrt(p.n));
      } else if (S.mode === 'two') {
        a.m1 = q(p.m1); a.m2 = q(p.m2);
        const v = [q(p.v1), q(p.v2)];
        if (p.kind === 'pooled') { a.sp2 = q((v[0] * (p.n1 - 1) + v[1] * (p.n2 - 1)) / (p.n1 + p.n2 - 2)); a.stat = (a.m1 - a.m2) / q(Math.sqrt(a.sp2 * q(1 / p.n1 + 1 / p.n2))); }
        else a.stat = (a.m1 - a.m2) / q(Math.sqrt(q(v[0] / p.n1) + q(v[1] / p.n2)));
      } else { a.dbar = q(p.dbar); a.sdd = q(p.sd); a.stat = a.dbar / q(a.sdd / Math.sqrt(p.n)); }
    } else if (key === 'hp') {
      const p = S.p;
      if (S.mode === 'prop') { a.phat = q(p.phat != null ? p.phat : p.x / p.n); a.stat = (a.phat - p.p0) / q(Math.sqrt(p.p0 * (1 - p.p0) / p.n)); }
      else if (S.mode === 'prop2') { a.pool = q((p.x1 + p.x2) / (p.n1 + p.n2)); a.stat = (q(p.x1 / p.n1) - q(p.x2 / p.n2)) / q(Math.sqrt(a.pool * (1 - a.pool) * q(1 / p.n1 + 1 / p.n2))); }
      else if (S.mode === 'var') a.stat = q((p.n - 1) * q(p.v)) / q(p.v0);
      else a.f = Math.max(p.v1, p.v2) / Math.min(p.v1, p.v2);
      if (S.mode === 'var2' && S.alt !== 'two') a.f = S.alt === 'right' ? p.v1 / p.v2 : p.v2 / p.v1;
    } else if (S.mode === 'raw') {
      const all = [].concat(...S.groups), sum = g => g.reduce((x, y) => x + y, 0), cm = q(sum(all) ** 2 / all.length);
      a.sst = all.reduce((x, y) => x + y * y, 0) - cm; a.sstr = sum(S.groups.map(g => q(sum(g) ** 2 / g.length))) - cm; a.sse = a.sst - a.sstr;
      a.mstr = q(a.sstr / (S.groups.length - 1)); a.mse = q(a.sse / (all.length - S.groups.length)); a.f = a.mstr / a.mse;
    } else {   // 빈칸 채우기: 준 칸에서 손으로 푸는 순서대로
      const g = S.given, t = S.solved; Object.assign(a, g);
      if (a.mstr == null) a.mstr = q(a.sstr / t.df1); else if (a.sstr == null) a.sstr = q(a.mstr * t.df1);
      if (a.sse == null && a.sst != null) a.sse = q(a.sst - a.sstr);
      if (a.mse == null) a.mse = a.sse != null ? q(a.sse / t.df2) : q(a.mstr / a.f);
      if (a.sse == null) a.sse = q(a.mse * t.df2);
      if (a.sst == null) a.sst = q(a.sstr + a.sse);
      if (a.f == null) a.f = a.mstr / a.mse;
    }
    for (const [k, , , kind, exact] of S.fields) {
      if (kind !== 'num' || k === 'crit' || k === 'lo' || k === 'hi') continue;
      if (a[k] == null || !(Math.abs(half(a[k], 2) - exact) <= 0.01)) return `중간값을 소수 ${d}자리로 반올림하면 ${k} 칸이 틀림이 됨 (${a[k]} · 정답 ${exact})`;
    }
  }
  return '';
}
// 해설의 계산기 입력 줄을 그대로 계산해 [적힌 값]과 비교하고, 숫자 칸의 정답이 모두 그 과정에서 나오는지 본다
function checkKeys(key, S, h) {
  const m = h.match(/<div class="(?:ht|hp|av)-calc">([\s\S]*?)<\/div>/);
  if (!m) return '계산기 입력이 없음';
  const sets = key === 'av' && S.groups ? [[].concat(...S.groups), ...S.groups] : key === 'ht' && S.xs ? (S.mode === 'paired' ? [S.xs.map((x, i) => x - S.ys[i])] : S.ys ? [S.xs, S.ys] : [S.xs]) : [];
  const V = {}, seen = [];
  let st = null;
  for (const raw of m[1].split('\n')) {
    const ln = raw.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/^\s*[①-⑨]?\s*/, '');
    if (/^0 = 다음 SHIFT RCL M\+/.test(ln)) { V.M = 0; continue; }
    if (/MODE 3 1|Del-A/.test(ln)) { if (!sets.length) return `넣을 자료가 없는데 입력하라고 함: ${ln}`; st = welford(sets.shift()); continue; }
    const t = ln.match(/^(.+?) =\s*(M\+)?\s*(?:→ ([ABCDM])(?![가-힣\w]))?(.*)$/);
    if (!t) return `계산기 줄을 읽을 수 없음: ${ln}`;
    const js = t[1].replace(/\(−\)([\d.]+)/g, '(-$1)').replace(/\[n\]/g, 'st.n').replace(/\[x̄\]/g, 'st.mean').replace(/\[sx\]/g, 'st.sd').replace(/ALPHA ([ABCDM])/g, 'V.$1')
      .replace(/²/g, '**2').replace(/√\(/g, 'Math.sqrt(').replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-');
    let x;
    try { x = new Function('st', 'V', `return ${js}`)(st, V); } catch (e) { return `계산기 식이 잘못됨: ${ln}`; }
    if (t[2]) V.M += x;
    if (t[3]) V[t[3]] = x;
    seen.push(x);
    const note = t[4].match(/(?:\[(?:[^\]=]*= )?|→ )(−?[\d.]+)/);
    if (!note) return `계산기 줄에 확인할 값이 없음: ${ln}`;
    const want = +note[1].replace('−', '-');
    if (!(Math.abs(x - want) <= 6e-5)) return `계산기 줄 값이 다름: ${ln} → ${x}`;
  }
  if (sets.length) return '입력하지 않은 자료가 남음';
  for (const [k, , , kind, exact] of S.fields) {
    if (kind !== 'num' || ['crit', 'lo', 'hi'].includes(k)) continue;
    if (!seen.some(x => Math.abs(x - exact) <= 1e-4)) return `${k} 칸의 값이 계산기 입력에 나오지 않음 (정답 ${exact})`;
  }
  return '';
}
// 만든 문제 하나를 참조 구현으로 다시 풀어 결론을 비교한다 (정확한 임계값, 통계량을 소수 둘째 자리로 반올림해도 같아야 함)
function checkProblem(key, S) {
  const r2 = x => Math.round(x * 100) / 100;
  const want = S.dec === 'reject';
  if (key === 'ht') {
    const ref = S.mode === 'one' ? REF.one(S.p) : S.mode === 'two' ? REF.two(S.p) : REF.paired(S.p);
    if (ref.dist !== S.r.dist || ref.df !== S.r.df) return `분포가 다름 (엔진 ${S.r.dist}${S.r.df || ''} · 참조 ${ref.dist}${ref.df || ''})`;
    if (!near(ref.stat, S.r.stat, 1e-9)) return `통계량이 다름 (엔진 ${S.r.stat} · 참조 ${ref.stat})`;
    if (S.mode === 'two' && S.p.kind === 'welch' && S.p.n1 + S.p.n2 <= 30) return '등분산 조건 없는 소표본(강의에 없음)을 냈음';
    for (const s of [ref.stat, r2(ref.stat)]) if (REF.rejectZT(s, ref.dist, ref.df, S.alt, S.alpha) !== want) return `결론이 정확한 임계값 · 반올림 통계량(${s})과 다름`;
    if (S.mode === 'one' && S.xs && !near(welford(S.xs).mean, S.p.mean, 1e-9)) return '원자료 평균이 다름';
  } else if (key === 'hp') {
    if (S.mode === 'prop' || S.mode === 'prop2') {
      const ref = S.mode === 'prop' ? REF.prop(S.p) : REF.prop2(S.p);
      if (!near(ref.stat, S.r.stat, 1e-9)) return `통계량이 다름 (엔진 ${S.r.stat} · 참조 ${ref.stat})`;
      for (const s of [ref.stat, r2(ref.stat)]) if (REF.rejectZT(s, 'z', null, S.alt, S.alpha) !== want) return `결론이 정확한 임계값 · 반올림 통계량(${s})과 다름`;
    } else if (S.mode === 'var') {
      const ref = REF.var(S.p);
      if (!near(ref.stat, S.r.stat, 1e-9) || ref.df !== S.r.df) return `χ²가 다름 (엔진 ${S.r.stat} · 참조 ${ref.stat})`;
      if (ref.df > 30) return `χ² 표에 없는 자유도 ${ref.df}`;
      for (const s of [ref.stat, r2(ref.stat)]) if (REF.rejectChi(s, ref.df, S.alt, S.alpha) !== want) return `결론이 정확한 임계값 · 반올림 통계량(${s})과 다름`;
    } else {
      const ref = REF.var2(S.p);
      if (!near(ref.f, S.r.f, 1e-9) || ref.d1 !== S.r.d1 || ref.d2 !== S.r.d2) return `F가 다름 (엔진 ${JSON.stringify(S.r)} · 참조 ${JSON.stringify(ref)})`;
      for (const s of [ref.f, r2(ref.f)]) if (REF.rejectF(s, ref.d1, ref.d2, S.alt, S.alpha) !== want) return `결론이 정확한 임계값 · 반올림 F(${s})와 다름`;
    }
  } else {
    let f, d1, d2;
    if (S.mode === 'raw') {
      const ref = REF.anova(S.groups);
      for (const k of ['sstr', 'sse', 'sst', 'f']) if (!near(ref[k], S.t[k], 1e-7)) return `${k}가 다름 (엔진 ${S.t[k]} · 참조 ${ref[k]})`;
      if (ref.N > 30) return `관측값이 너무 많음 (${ref.N}개)`;
      f = ref.f; d1 = ref.df1; d2 = ref.df2;
    } else {
      const v = S.solved;   // 주어진 칸과 구한 칸이 서로 맞는지 (관계식 전부)
      const rel = [[v.df1 + v.df2, v.dft], [v.sstr + v.sse, v.sst], [v.sstr / v.df1, v.mstr], [v.sse / v.df2, v.mse], [v.mstr / v.mse, v.f]];
      if (rel.some(([a, b]) => !near(a, b, 1e-7))) return `빈칸 표의 관계식이 맞지 않음 ${JSON.stringify(v)}`;
      if (Object.keys(S.given).filter(k => !['k', 'n'].includes(k)).length + S.need.length !== 9) return '주어진 칸 + 빈칸이 9칸이 아님';
      f = v.f; d1 = v.df1; d2 = v.df2;
    }
    for (const s of [f, r2(f)]) if (REF.rejectF(s, d1, d2, 'right', S.alpha) !== want) return `결론이 정확한 임계값 · 반올림 F(${s})와 다름`;
  }
  return '';
}

const [cmd, ...rest] = process.argv.slice(2);
const CMDS = {
  one: a => cmdMeanLike('one', a), two: a => cmdMeanLike('two', a), paired: a => cmdMeanLike('paired', a),
  prop: a => cmdPropVar('prop', a), prop2: a => cmdPropVar('prop2', a), var: a => cmdPropVar('var', a), var2: a => cmdPropVar('var2', a),
  anova: cmdAnova, '--self-test': cmdSelfTest,
};
if (!CMDS[cmd]) {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 20).map(l => l.slice(3)).join('\n'));
  process.exit(cmd ? 2 : 0);
}
process.exit(CMDS[cmd](rest));
