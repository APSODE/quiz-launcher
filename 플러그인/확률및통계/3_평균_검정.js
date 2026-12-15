// 3_평균_검정.js — quiz_launcher 플러그인: 모평균 가설검정 연습 (단일 모평균 · 두 모평균 차(독립) · 대응 표본)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 숫자를 바꿔 문제를 무작위로 만들고, 정답은 아래 계산 함수가 구한다. 최상위 이름은 모두 ht / HT 접두어.
//
// 강의 기준 (확통 8장 가설과 검정 8.1~8.4절, 과제_계산기풀이.md)
//   판정: 양측 |T| > c, 오른쪽 단측 T > c, 왼쪽 단측 T < −c 이면 H₀ 기각 (c = 표의 임계값, 양측은 α/2 · 단측은 α)
//   단일 모평균 (8.2)  T = (X̄ − μ₀) / (σ/√n) — σ를 알면 Z
//                      σ를 모르면 S로 바꾸고 n > 30 → Z, n ≤ 30 → t(n − 1)
//   두 모평균 (8.3)    σ₁ · σ₂를 알면 T = (X̄₁ − X̄₂) / √(σ₁²/n₁ + σ₂²/n₂) ~ Z
//                      모분산이 같다고 할 때 Sp² = ((n₁−1)S₁² + (n₂−1)S₂²) / (n₁+n₂−2), T = (X̄₁ − X̄₂) / √(Sp²(1/n₁ + 1/n₂))
//                        n₁+n₂ > 30 → Z, n₁+n₂ ≤ 30 → t(n₁+n₂−2)
//                      같다는 조건이 없으면 T = (X̄₁ − X̄₂) / √(S₁²/n₁ + S₂²/n₂) — 강의는 n₁+n₂ > 30(Z)만 다룬다 → 소표본은 내지 않는다
//   대응 표본 (8.4)    d = 첫째 − 둘째, T = d̄ / (S_d/√n), n > 30 → Z, n ≤ 30 → t(n − 1)
//   Σx · Σx²만 줄 때(과제 8-6)  X̄ = Σx/n, S² = (Σx² − (Σx)²/n) / (n − 1)
//   슬라이드 정정: 예8-5는 오른쪽 단측(H₁: μ₁ > μ₂)이고 T = 4는 기각역(> 1.645)에 속하므로 H₀ 기각이 맞다
//                  (슬라이드의 "양측검정 · 기각역에 속하지 않으므로 기각"은 오타). 예8-8의 T는 정확히 3.494(슬라이드 3.491 · 3.901).
//   예8-2의 X̄ = 10.08 · S = 12.07은 주어진 자료와 맞지 않아(자료 평균 9.28) 예제로 쓰지 않는다.
//   유의수준은 0.10 · 0.05 · 0.01만. 계산기(fx-570ES PLUS)에 분포 함수가 없으므로 문제에 표의 해당 부분을 보여 준다.
//   z 표 값은 강의 · 과제 표기(1.282 · 1.645 · 1.96 · 2.33 · 2.57), t 표는 scipy stats.t.isf 소수 셋째 자리.
//   채점: 숫자 칸은 절대오차 0.01 이내면 맞음, 결론 · 분포는 고르기. 통계량이 임계값에 너무 가까워
//         (|차이| < max(0.05, 임계값의 2%)) 반올림에 따라 결론이 바뀔 수 있는 문제는 만들지 않는다(htSafe).
//   숫자 만들기: 중간값(X̄ · S · S² · Sp² · 표준오차)을 소수 셋째 · 넷째 자리로 반올림해 풀고 답을 둘째 자리로 반올림해도
//         정답과 0.0095 안에 들어오는 문제만 낸다 (htStable) — 반올림 때문에 맞게 푼 답이 틀림이 되지 않게.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — tools/stats-test-calc.js 가 vm 에서 불러 독립 구현과 비교한다)
//   htStats(xs)                       → { n, mean, var, sd }            표본분산은 n − 1로 나눔
//   htFromSums(n, sx, sxx)            → { n, mean, var, sd }
//   htOne({ n, mean, sd, sigma?, mu0 })                → { dist: 'z'|'t', df, se, stat }
//   htTwo({ kind: 'known'|'pooled'|'welch', n1, m1, v1, n2, m2, v2 })   v = 분산(known 이면 모분산)
//                                     → { dist, df, sp2, se, stat }
//   htPaired({ n, dbar, sd })         → { dist, df, se, stat }
//   htCrit(dist, alt, alpha, df)      표의 임계값 (alt = 'two' | 'right' | 'left', 왼쪽 단측은 음수)
//   htDecide(stat, alt, c)            → 'reject' | 'accept'
//   htSafe(stat, alt, c)              결론이 반올림에 흔들리지 않을 만큼 떨어져 있나
//   htRough(S, d) · htStable(S)       중간값을 소수 d자리로 반올림해 푼 값 · 셋째 · 넷째 자리로 반올림해도 모든 칸이 맞음인가
//   htOk(v, exact, kind)              입력 채점 (kind = 'num' | 'pm'(± 둘 다) | 'int' | 'sel')
// ════════════════════════════════════════════════════════
const HT_MODES = [['one', '단일 모평균'], ['two', '두 모평균 (독립)'], ['paired', '대응 표본'], ['mix', '섞어서']];
const HT_ALPHAS = [0.10, 0.05, 0.01];
const HT_ZA = [0.10, 0.05, 0.025, 0.01, 0.005];   // 표의 열 = 오른쪽 꼬리 넓이
const HT_Z = [1.282, 1.645, 1.96, 2.33, 2.57];    // 강의 · 과제 표기 (정확값 1.2816 · 1.6449 · 1.9600 · 2.3263 · 2.5758)
const HT_T = [null,   // 자유도 1~30, 열 = α 0.10 · 0.05 · 0.025 · 0.01 · 0.005
  [3.078, 6.314, 12.706, 31.821, 63.657],
  [1.886, 2.92, 4.303, 6.965, 9.925],
  [1.638, 2.353, 3.182, 4.541, 5.841],
  [1.533, 2.132, 2.776, 3.747, 4.604],
  [1.476, 2.015, 2.571, 3.365, 4.032],
  [1.44, 1.943, 2.447, 3.143, 3.707],
  [1.415, 1.895, 2.365, 2.998, 3.499],
  [1.397, 1.86, 2.306, 2.896, 3.355],
  [1.383, 1.833, 2.262, 2.821, 3.25],
  [1.372, 1.812, 2.228, 2.764, 3.169],
  [1.363, 1.796, 2.201, 2.718, 3.106],
  [1.356, 1.782, 2.179, 2.681, 3.055],
  [1.35, 1.771, 2.16, 2.65, 3.012],
  [1.345, 1.761, 2.145, 2.624, 2.977],
  [1.341, 1.753, 2.131, 2.602, 2.947],
  [1.337, 1.746, 2.12, 2.583, 2.921],
  [1.333, 1.74, 2.11, 2.567, 2.898],
  [1.33, 1.734, 2.101, 2.552, 2.878],
  [1.328, 1.729, 2.093, 2.539, 2.861],
  [1.325, 1.725, 2.086, 2.528, 2.845],
  [1.323, 1.721, 2.08, 2.518, 2.831],
  [1.321, 1.717, 2.074, 2.508, 2.819],
  [1.319, 1.714, 2.069, 2.5, 2.807],
  [1.318, 1.711, 2.064, 2.492, 2.797],
  [1.316, 1.708, 2.06, 2.485, 2.787],
  [1.315, 1.706, 2.056, 2.479, 2.779],
  [1.314, 1.703, 2.052, 2.473, 2.771],
  [1.313, 1.701, 2.048, 2.467, 2.763],
  [1.311, 1.699, 2.045, 2.462, 2.756],
  [1.31, 1.697, 2.042, 2.457, 2.75]];
function htCol(a) { return HT_ZA.findIndex(x => Math.abs(x - a) < 1e-9); }
function htTail(alt, alpha) { return alt === 'two' ? alpha / 2 : alpha; }
function htCrit(dist, alt, alpha, df) {
  const a = htTail(alt, alpha), c = dist === 'z' ? HT_Z[htCol(a)] : HT_T[df][htCol(a)];
  return alt === 'left' ? -c : c;
}
function htDecide(stat, alt, c) {
  const rej = alt === 'two' ? Math.abs(stat) > Math.abs(c) : alt === 'right' ? stat > c : stat < c;
  return rej ? 'reject' : 'accept';
}
function htSafe(stat, alt, c) {
  const cc = Math.abs(c), s = alt === 'two' ? Math.abs(stat) : alt === 'left' ? -stat : stat;
  return Math.abs(s - cc) >= Math.max(0.05, 0.02 * cc);
}
function htStats(xs) {
  const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n, ss = xs.reduce((a, x) => a + (x - m) * (x - m), 0);
  return { n, mean: m, var: ss / (n - 1), sd: Math.sqrt(ss / (n - 1)) };
}
function htFromSums(n, sx, sxx) { const v = (sxx - sx * sx / n) / (n - 1); return { n, mean: sx / n, var: v, sd: Math.sqrt(v) }; }
function htOne(p) {
  const known = p.sigma != null, dist = known || p.n > 30 ? 'z' : 't', se = (known ? p.sigma : p.sd) / Math.sqrt(p.n);
  return { dist, df: dist === 't' ? p.n - 1 : null, se, stat: (p.mean - p.mu0) / se };
}
function htTwo(p) {
  const N = p.n1 + p.n2;
  if (p.kind === 'pooled') {
    const sp2 = ((p.n1 - 1) * p.v1 + (p.n2 - 1) * p.v2) / (N - 2), se = Math.sqrt(sp2 * (1 / p.n1 + 1 / p.n2)), dist = N > 30 ? 'z' : 't';
    return { dist, df: dist === 't' ? N - 2 : null, sp2, se, stat: (p.m1 - p.m2) / se };
  }
  const se = Math.sqrt(p.v1 / p.n1 + p.v2 / p.n2);
  return { dist: 'z', df: null, sp2: null, se, stat: (p.m1 - p.m2) / se };
}
function htPaired(p) {
  const se = p.sd / Math.sqrt(p.n), dist = p.n > 30 ? 'z' : 't';
  return { dist, df: dist === 't' ? p.n - 1 : null, se, stat: p.dbar / se };
}
function htNum(v) {
  const s = String(v == null ? '' : v).replace(/\s/g, '').replace(/[−–]/g, '-').replace(/,/g, '');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null;
}
function htOk(v, exact, kind) {
  if (kind === 'sel') return v === exact;
  const x = htNum(v);
  if (x === null) return false;
  if (kind === 'int') return x === exact;
  if (kind === 'pm') return Math.abs(Math.abs(x) - Math.abs(exact)) <= 0.01 + 1e-9;
  return Math.abs(x - exact) <= 0.01 + 1e-9;
}

// ── 숫자 표기 ──
function htR(x, d) { const k = Math.pow(10, d); return (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * k + 1e-5) / k; }   // 손으로 하듯 반올림 (음수도 크기 기준, 꼭 절반이면 올림)
function htFmt(x, d) { const v = htR(x, d == null ? 4 : d); return (v < 0 ? '−' : '') + String(Math.abs(v)); }
function htLt(s) { return s.replace(/ < /g, ' &lt; ').replace(/ > /g, ' &gt; '); }   // 글 속 부등호 (태그와 헷갈리지 않게)
function htKey(x) { return x < 0 ? '(−)' + String(Math.abs(x)) : String(x); }   // 계산기 입력: 음수는 (−) 키
function htA(a) { return a === 0.1 ? '0.10' : String(a); }
function htPick(a) { return a[prRand(0, a.length - 1)]; }
function htU(a, b) { return a + Math.random() * (b - a); }
function htGauss() { let u = 0; while (u === 0) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }
function htTarget(alt) {   // 만들 통계량의 대략적인 값 (기각 · 채택이 고르게 나오게)
  if (alt === 'two') return (Math.random() < 0.5 ? -1 : 1) * htU(0.2, 4);
  return alt === 'right' ? htU(-1, 4) : htU(-4, 1);
}
// 조사 고르기: 앞말에 받침이 있으면 a, 없으면 b (영문 · 숫자 · 단위는 읽는 소리 기준, '으로'는 ㄹ 받침이면 b)
const HT_READ = { g: '그램', kg: '킬로그램', mg: '밀리그램', ml: '밀리리터', mm: '밀리미터', cm: '센티미터', m: '미터', ppm: '피피엠' };
function htJ(w, a, b) {
  const t = String(w).trim().split(' ').pop(), c = (HT_READ[t] || t).slice(-1), i = '0123456789LMNR'.indexOf(c);
  const k = i >= 0 ? '영일이삼사오육칠팔구엘엠엔알'[i] : c, j = k >= '가' && k <= '힣' ? (k.charCodeAt(0) - 0xAC00) % 28 : 0;
  return j && !(a === '으로' && j === 8) ? a : b;
}
const HT_ALT_SYM = { two: '≠', right: '>', left: '<' };
const HT_ALT_NAME = { two: '양측', right: '오른쪽 단측', left: '왼쪽 단측' };

// ── 문제 상황 ──
const HT_ONE_CTX = [
  { what: '과자 한 봉지의 무게', cnt: '봉지', unit: 'g', mu: [100, 120, 150], sd: [3, 10], dec: 1 },
  { what: '음료수 한 병의 함량', cnt: '병', unit: 'ml', mu: [250, 300, 500], sd: [4, 12], dec: 1 },
  { what: '배터리 사용 시간', unit: '시간', mu: [10, 12, 15], sd: [0.8, 2.4], dec: 2 },
  { what: '하루 공부 시간', cnt: '명', unit: '분', mu: [90, 120, 150], sd: [15, 40], dec: 1 },
  { what: '부품의 길이', unit: 'mm', mu: [20, 25, 50], sd: [0.3, 1.2], dec: 2 },
  { what: '담배의 타르 함량', cnt: '개비', unit: 'mg', mu: [4, 5, 6], sd: [0.1, 0.5], dec: 2 },
];
const HT_TWO_CTX = [
  { what: '시험 점수', unit: '점', g: ['A반', 'B반'], mu: [70, 75, 80], sd: [6, 18], dec: 1 },
  { what: '제품 무게', unit: 'g', g: ['공장 1', '공장 2'], mu: [200, 250], sd: [3, 10], dec: 1 },
  { what: '가공 시간', unit: '초', g: ['기계 A', '기계 B'], mu: [30, 45, 60], sd: [2, 6], dec: 1 },
  { what: '미세먼지 농도', unit: '㎍/㎥', g: ['지역 1', '지역 2'], mu: [35, 45], sd: [4, 10], dec: 1 },
  { what: '체중 감소량', unit: 'kg', g: ['약 I', '약 II'], mu: [5, 8, 10], sd: [1.5, 3], dec: 2 },
];
const HT_PAIR_CTX = [
  { what: '체중', cnt: '명', unit: 'kg', a: '시작 전', b: '한 달 뒤', base: [60, 95], spread: 12, dsd: [2, 6], dec: 0 },
  { what: '측정값', unit: '', a: '기기 A', b: '기기 B', base: [30, 55], spread: 8, dsd: [0.5, 2], dec: 1 },
  { what: '타자 속도', cnt: '명', unit: '타/분', a: '연습 후', b: '연습 전', base: [200, 300], spread: 40, dsd: [5, 20], dec: 0 },
  { what: '혈압', cnt: '명', unit: 'mmHg', a: '복용 전', b: '복용 후', base: [120, 150], spread: 10, dsd: [3, 8], dec: 0 },
];

// ── 강의 · 과제 예제 ──
const HT_EX = {
  one: [
    { name: '예8-1', variant: 'large', what: '초등학교 신입생의 신장', cnt: '명', unit: 'cm', n: 100, mean: 145, sd: 20, mu0: 140, alt: 'right', alpha: 0.05 },
    { name: '예8-3', variant: 'small', what: '담배의 타르 함량', cnt: '개비', unit: 'mg', n: 25, mean: 3.90, sd: 0.14, mu0: 4, alt: 'left', alpha: 0.05 },
    { name: '과제 8-10', variant: 'raw', what: '엔진의 탄소 배출량', cnt: '대', unit: 'ppm', xs: [15.6, 16.2, 22.5, 20.5, 16.4, 19.4, 16.6, 17.9, 12.7, 13.9], mu0: 20, alt: 'left', alpha: 0.05 },
    { name: '과제 8-6 (a)', variant: 'sums', what: '측정값', unit: '', n: 49, sx: 50.3, sxx: 68, mu0: 1.18, alt: 'left', alpha: 0.05 },
  ],
  two: [
    { name: '예8-4', kind: 'pooled', what: '학력고사 성적', unit: '점', g: ['남학생', '여학생'], n1: 100, m1: 82, s1: 20, n2: 100, m2: 78, s2: 18, showVar: false, alt: 'two', alpha: 0.05 },
    { name: '예8-5', kind: 'welch', what: '체중조절 효과', unit: 'kg', g: ['체중조절약 I', '체중조절약 II'], n1: 40, m1: 10, v1: 4.3, n2: 40, m2: 8, v2: 5.7, showVar: true, alt: 'right', alpha: 0.05,
      note: '슬라이드는 "양측검정 … 기각역에 속하지 않으므로 기각"이라고 적었지만 오타입니다. 이 문제는 오른쪽 단측(H₁: μ₁ > μ₂)이고 T = 4는 기각역(T > 1.645)에 속하므로 H₀ 기각이 맞습니다.' },
    { name: '예8-6', kind: 'pooled', what: '제동거리', unit: 'm', g: ['제동장치 1', '제동장치 2'], n1: 10, m1: 10.37, v1: 0.105, n2: 10, m2: 9.83, v2: 0.058, showVar: true, alt: 'two', alpha: 0.05,
      note: '슬라이드의 4.24는 Sp를 0.285로 반올림해서 나온 값이고, 반올림 없이 계산하면 4.2296입니다.' },
  ],
  paired: [
    { name: '예8-7', variant: 'raw', what: '타이어 마모율', unit: '', a: '타이어 A', b: '타이어 B', xs: [10.6, 9.4, 12.3, 9.7, 8.3], ys: [10.2, 9.8, 11.8, 9.1, 8.8], alt: 'two', alpha: 0.05 },
    { name: '예8-8', variant: 'raw', what: '체중', cnt: '명', unit: 'kg', a: '처음 체중', b: '한 달 후 체중', xs: [110, 95, 87, 105, 70, 123, 77, 99], ys: [95, 91, 85, 98, 68, 110, 74, 95], alt: 'right', alpha: 0.05,
      note: '슬라이드 판정 부분의 "T(X) = 3.901"은 3.491의 오타입니다(S_d = 5.0639, T = 3.4909). S_d를 5.06으로 반올림해 계산하면 3.4938이 됩니다.' },
    { name: '과제 8-23', variant: 'raw', what: '측정결과', unit: '', a: '기기 A', b: '기기 B', xs: [36.3, 48.4, 40.2, 54.7, 28.7, 42.8, 36.1, 39.0], ys: [35.1, 46.8, 37.3, 50.6, 29.1, 41.0, 35.3, 39.1], alt: 'two', alpha: 0.05 },
  ],
};

// ── 문제 만들기 ──
// S = { mode, variant, kind, alt, alpha, ctx, p, r, crit, dec, fields:[[key, 라벨, 정답 표시, 채점 종류, 정확한 값, 고르기 목록]], vals, marks, revealed, name, note, hyp }
function htF(key, label, exact, kind, opts) {
  const shown = kind === 'sel' ? (opts.find(o => o[0] === exact) || [, ''])[1] : kind === 'int' ? String(exact) : htFmt(exact);
  return [key, label, shown, kind || 'num', exact, opts || null];
}
const HT_DEC_OPTS = [['reject', 'H₀ 기각'], ['accept', 'H₀ 채택']];
const HT_DIST_OPTS = [['z', 'Z (표준정규분포)'], ['t', 't 분포']];
function htMake(ex) {
  let mode = HT.opt.mode;
  if (mode === 'mix') mode = htPick(['one', 'one', 'two', 'two', 'paired']);
  let S = null;
  if (ex) {
    const list = HT_EX[mode], i = HT.exIdx[mode] = ((HT.exIdx[mode] == null ? -1 : HT.exIdx[mode]) + 1) % list.length;
    S = htBuild(mode, list[i]);
  } else {
    for (let tries = 0; tries < 400 && !S; tries++) S = htBuild(mode, null);
    if (!S) S = htBuild(mode, HT_EX[mode][0]);
  }
  S.hyp = !!HT.opt.hyp && !ex;
  S.fields = htFields(S);
  S.vals = {}; S.marks = null; S.revealed = false;
  return S;
}
// 문제 하나 (ex 가 있으면 그 값으로, 없으면 무작위 — 결론이 아슬아슬하면 null)
function htBuild(mode, ex) {
  const S = { mode, name: ex ? ex.name : '', note: ex && ex.note || '' };
  S.alt = ex ? ex.alt : htPick(['two', 'right', 'left']);
  S.alpha = ex ? ex.alpha : htPick(HT_ALPHAS);
  if (mode === 'one') htBuildOne(S, ex);
  else if (mode === 'two') htBuildTwo(S, ex);
  else htBuildPaired(S, ex);
  S.crit = htCrit(S.r.dist, S.alt, S.alpha, S.r.df);
  S.dec = htDecide(S.r.stat, S.alt, S.crit);
  if (!ex && (!htSafe(S.r.stat, S.alt, S.crit) || Math.abs(S.r.stat) > 9 || Math.abs(S.r.stat) < 0.05 || !htStable(S))) return null;
  return S;
}
// 중간값(평균 · 표준편차 · 분산 · 합동분산 · 표준오차)을 소수 d자리로 반올림하며 푼 값
function htRough(S, d) {
  const p = S.p, R = x => htR(x, d), o = {};
  if (S.mode === 'one') {
    o.mean = R(p.mean);
    if (S.variant === 'sums') o.var = R(p.var);
    o.sd = p.sigma != null ? p.sigma : R(o.var != null ? Math.sqrt(o.var) : p.sd);
    o.stat = (o.mean - p.mu0) / R(o.sd / Math.sqrt(p.n));
  } else if (S.mode === 'two') {
    o.m1 = R(p.m1); o.m2 = R(p.m2);
    const v1 = R(p.v1), v2 = R(p.v2);
    if (S.kind === 'pooled') o.sp2 = R(((p.n1 - 1) * v1 + (p.n2 - 1) * v2) / (p.n1 + p.n2 - 2));
    o.stat = (o.m1 - o.m2) / R(Math.sqrt(S.kind === 'pooled' ? o.sp2 * R(1 / p.n1 + 1 / p.n2) : R(v1 / p.n1) + R(v2 / p.n2)));
  } else {
    o.dbar = R(p.dbar); o.sdd = R(p.sd);
    o.stat = o.dbar / R(o.sdd / Math.sqrt(p.n));
  }
  return o;
}
function htStable(S) {
  const F = htFields(S).filter(f => f[3] === 'num' && f[0] !== 'crit');
  return [3, 4].every(d => { const a = htRough(S, d); return F.every(([k, , , , exact]) => Math.abs(htR(a[k], 2) - exact) <= 0.0095); });
}
function htBuildOne(S, ex) {
  S.variant = ex ? ex.variant : htPick(['sigma', 'large', 'small', 'small', 'raw', 'sums']);
  const ctx = ex || htPick(S.variant === 'sums' ? HT_ONE_CTX.filter(c => c.mu[0] <= 60) : HT_ONE_CTX);   // Σx²가 너무 커지지 않게
  S.ctx = { what: ctx.what, unit: ctx.unit, cnt: ctx.cnt || '개' };
  const p = {};
  if (ex) {
    p.mu0 = ex.mu0;
    if (ex.xs) { S.xs = ex.xs.slice(); Object.assign(p, htStats(S.xs)); }
    else if (ex.variant === 'sums') { S.sx = ex.sx; S.sxx = ex.sxx; Object.assign(p, htFromSums(ex.n, ex.sx, ex.sxx)); }
    else Object.assign(p, { n: ex.n, mean: ex.mean, sd: ex.sd, sigma: ex.sigma });
  } else {
    p.mu0 = htPick(ctx.mu);
    const sd = htR(htU(ctx.sd[0], ctx.sd[1]), ctx.dec), v = S.variant;
    const n = v === 'sigma' ? prRand(9, 50) : v === 'large' ? prRand(31, 120) : v === 'small' ? prRand(5, 30) : v === 'raw' ? prRand(6, 10) : prRand(36, 64);
    const shift = htTarget(S.alt) * sd / Math.sqrt(n);
    if (v === 'raw' || v === 'sums') {
      const d = v === 'sums' ? 1 : (ctx.sd[1] < 1.5 ? 2 : 1), xs = [];
      for (let i = 0; i < n; i++) xs.push(htR(p.mu0 + shift + sd * htGauss(), d));
      if (v === 'raw') { S.xs = xs; Object.assign(p, htStats(xs)); }
      else {
        S.sx = htR(xs.reduce((a, b) => a + b, 0), 1); S.sxx = htR(xs.reduce((a, b) => a + b * b, 0), 2);
        Object.assign(p, htFromSums(n, S.sx, S.sxx));
      }
    } else {
      p.n = n; p.mean = htR(p.mu0 + shift, ctx.dec);
      if (v === 'sigma') p.sigma = sd; else p.sd = sd;
    }
  }
  S.p = p; S.r = htOne(p);
}
function htBuildTwo(S, ex) {
  const ctx = ex || htPick(HT_TWO_CTX);
  S.ctx = { what: ctx.what, unit: ctx.unit, g: ctx.g.slice() };
  let p;
  if (ex) {
    S.kind = ex.kind; S.variant = ex.kind; S.showVar = ex.showVar;
    p = { kind: ex.kind === 'known' ? 'known' : ex.kind, n1: ex.n1, m1: ex.m1, n2: ex.n2, m2: ex.m2,
      v1: ex.v1 != null ? ex.v1 : ex.s1 * ex.s1, v2: ex.v2 != null ? ex.v2 : ex.s2 * ex.s2, s1: ex.s1, s2: ex.s2 };
  } else {
    S.variant = htPick(['known', 'pooledL', 'pooledS', 'pooledS', 'welch', 'raw']);
    S.kind = S.variant === 'known' ? 'known' : S.variant === 'welch' ? 'welch' : 'pooled';
    S.showVar = Math.random() < 0.5;
    const v = S.variant, base = htPick(ctx.mu);
    let n1, n2;
    if (v === 'pooledS' || v === 'raw') { n1 = prRand(5, v === 'raw' ? 8 : 15); n2 = prRand(5, v === 'raw' ? 8 : 15); if (n1 + n2 > 30) n2 = 30 - n1; }
    else { do { n1 = prRand(10, 60); n2 = prRand(10, 60); } while (n1 + n2 <= 30); }
    const s1 = htR(htU(ctx.sd[0], ctx.sd[1]), ctx.dec), s2 = htR(S.kind === 'welch' || S.kind === 'known' ? htU(ctx.sd[0], ctx.sd[1]) : s1 * htU(0.75, 1.3), ctx.dec);
    const se = Math.sqrt(s1 * s1 / n1 + s2 * s2 / n2), diff = htTarget(S.alt) * se;
    p = { kind: S.kind, n1, n2 };
    if (v === 'raw') {
      const d = ctx.sd[1] < 4 ? 2 : 1, xs = [], ys = [];
      for (let i = 0; i < n1; i++) xs.push(htR(base + diff + s1 * htGauss(), d));
      for (let i = 0; i < n2; i++) ys.push(htR(base + s2 * htGauss(), d));
      S.xs = xs; S.ys = ys;
      const a = htStats(xs), b = htStats(ys);
      Object.assign(p, { m1: a.mean, v1: a.var, m2: b.mean, v2: b.var });
    } else {
      p.m2 = htR(base, ctx.dec); p.m1 = htR(base + diff, ctx.dec);
      if (S.showVar) { p.v1 = htR(s1 * s1, 2); p.v2 = htR(s2 * s2, 2); }
      else { p.s1 = s1; p.s2 = s2; p.v1 = s1 * s1; p.v2 = s2 * s2; }
    }
  }
  S.p = p; S.r = htTwo(p);
}
function htBuildPaired(S, ex) {
  const ctx = ex || htPick(HT_PAIR_CTX);
  S.ctx = { what: ctx.what, unit: ctx.unit, cnt: ctx.cnt || '개', a: ctx.a, b: ctx.b };
  let p;
  if (ex) {
    S.variant = ex.variant;
    S.xs = ex.xs.slice(); S.ys = ex.ys.slice();
    S.ds = S.xs.map((x, i) => htR(x - S.ys[i], 6));
    const st = htStats(S.ds); p = { n: st.n, dbar: st.mean, sd: st.sd };
  } else {
    S.variant = htPick(['raw', 'raw', 'summary']);
    const dsd = htR(htU(ctx.dsd[0], ctx.dsd[1]), ctx.dec ? 1 : 0) || 1;
    if (S.variant === 'raw') {
      const n = prRand(5, 10), shift = htTarget(S.alt) * dsd / Math.sqrt(n), xs = [], ys = [];
      for (let i = 0; i < n; i++) {
        const b = htR(htU(ctx.base[0], ctx.base[1]) + ctx.spread * htGauss() * 0.3, ctx.dec);
        ys.push(b); xs.push(htR(b + shift + dsd * htGauss(), ctx.dec));
      }
      S.xs = xs; S.ys = ys; S.ds = xs.map((x, i) => htR(x - ys[i], 6));
      const st = htStats(S.ds);
      if (!(st.sd > 0)) return htBuildPaired(S, null);
      p = { n, dbar: st.mean, sd: st.sd };
    } else {
      const n = Math.random() < 0.6 ? prRand(8, 30) : prRand(31, 60), sd = htR(dsd, 2);
      p = { n, dbar: htR(htTarget(S.alt) * sd / Math.sqrt(n), 2), sd };
    }
  }
  S.p = p; S.r = htPaired(p);
}
function htAltOpts(S) {
  const sym = S.mode === 'one' ? ['μ', S.p.mu0] : S.mode === 'two' ? ['μ₁', 'μ₂'] : ['μ_D', 0];
  return ['two', 'right', 'left'].map(a => [a, `${sym[0]} ${HT_ALT_SYM[a]} ${sym[1]} (${HT_ALT_NAME[a]})`]);
}
function htFields(S) {
  const F = [], r = S.r;
  if (S.hyp) F.push(htF('alt', '대립가설 H₁', S.alt, 'sel', htAltOpts(S)));
  if (S.mode === 'one' && S.variant === 'raw') F.push(htF('mean', '표본평균 X̄', S.p.mean), htF('sd', '표본표준편차 S', S.p.sd));
  if (S.mode === 'one' && S.variant === 'sums') F.push(htF('mean', '표본평균 X̄', S.p.mean), htF('var', '표본분산 S²', S.p.var));
  if (S.mode === 'two' && S.variant === 'raw') F.push(htF('m1', `${S.ctx.g[0]} 평균 X̄₁`, S.p.m1), htF('m2', `${S.ctx.g[1]} 평균 X̄₂`, S.p.m2));
  if (S.mode === 'two' && S.kind === 'pooled') F.push(htF('sp2', '합동표본분산 Sp²', r.sp2));
  if (S.mode === 'paired' && S.variant === 'raw') F.push(htF('dbar', '차이의 평균 d̄', S.p.dbar), htF('sdd', '차이의 표준편차 S_d', S.p.sd));
  F.push(htF('dist', '검정통계량의 분포', r.dist, 'sel', HT_DIST_OPTS));
  F.push(htF('stat', '검정통계량 T(X)', r.stat));
  F.push(htF('crit', '임계값 (왼쪽 단측이면 − 부호)', S.crit, S.alt === 'two' ? 'pm' : 'num'));
  F.push(htF('dec', '결론', S.dec, 'sel', HT_DEC_OPTS));
  return F;
}

// ── 화면 ──
let HT = null;
const HT_CSS = `
  .ht-given { font-size: 15px; line-height: 1.85; }
  .ht-given b { font-family: var(--mono); font-weight: 600; }
  .ht-hyp { margin: 6px 0 2px; font-family: var(--mono); font-size: 14px; }
  .ht-data { overflow-x: auto; margin: 6px 0; }
  .ht-data table { border-collapse: collapse; font-family: var(--mono); font-size: 13px; }
  .ht-data th, .ht-data td { padding: 4px 9px; border-bottom: 1px solid var(--line2); text-align: center; }
  .ht-data th { color: var(--sub); font-weight: 600; font-size: 12px; text-align: left; white-space: nowrap; }
  .ht-tbox { background: var(--bg); border-radius: 12px; padding: 8px 12px; margin-top: 10px; overflow-x: auto; }
  .ht-tbox .cap { font-size: 12px; color: var(--sub); margin-bottom: 2px; }
  .ht-tbox table { border-collapse: collapse; font-family: var(--mono); font-size: 12.5px; }
  .ht-tbox th, .ht-tbox td { padding: 3px 8px; text-align: center; white-space: nowrap; }
  .ht-tbox th { color: var(--sub); font-weight: 600; }
  .ht-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px 18px; margin-top: 12px; }
  .ht-grid .pr-num { width: 100%; text-align: left; font-family: var(--mono); }
  .ht-grid select.pr-num { font-family: inherit; }
  .ht-opt { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 8px; font-size: 13px; color: var(--sub); }
  .ht-opt label { display: inline-flex; gap: 6px; align-items: center; cursor: pointer; }
  .ht-steps { font-family: var(--mono); font-size: 13px; line-height: 1.9; }
  .ht-calc { background: var(--card); border-radius: 10px; padding: 8px 12px; margin: 6px 0 0; font-family: var(--mono); font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; overflow-x: auto; }
  .ht-note { margin-top: 8px; font-size: 12.5px; color: var(--sub); }
  .ht-tip { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 6px; }
  .ht-h4 { font-weight: 700; margin: 10px 0 2px; font-size: 13px; }
`;
function htLoadOpt() {
  const d = { mode: 'one', hyp: false };
  try { const o = Object.assign(d, JSON.parse(localStorage.getItem('htOpt') || '{}')); if (!HT_MODES.some(m => m[0] === o.mode)) o.mode = 'one'; return o; } catch (e) { return d; }
}
function htSaveOpt() { try { localStorage.setItem('htOpt', JSON.stringify(HT.opt)); } catch (e) { /* 무시 */ } }
function htMount(root) {
  HT = { opt: htLoadOpt(), st: null, exIdx: {} };
  root.innerHTML = `<style>${HT_CSS}</style>
    <div class="pr-card">
      <div class="pr-seg" id="ht-modes"></div>
      <div class="ht-opt"><label><input type="checkbox" id="ht-hyp" ${HT.opt.hyp ? 'checked' : ''} onchange="htSetHyp(this.checked)"> 가설은 문장으로만 주기 (H₁ 직접 고르기)</label></div>
      <div class="pr-sub" style="margin-top:8px">숫자 칸은 소수 둘째 자리까지 맞으면 정답(절대오차 0.01). 계산기 값을 반올림하지 말고 그대로 이어서 쓰세요(적는다면 소수 넷째 자리까지). 입력칸에서 Enter = 채점, 채점 뒤 Enter = 다음 문제.</div>
    </div>
    <div id="ht-main"></div>`;
  htDrawModes();
  htNext();
}
function htDrawModes() {
  document.getElementById('ht-modes').innerHTML = HT_MODES.map(([id, nm]) =>
    `<button class="${HT.opt.mode === id ? 'active' : ''}" onclick="htSetMode('${id}')">${nm}</button>`).join('');
}
function htSetMode(m) { HT.opt.mode = m; htSaveOpt(); htDrawModes(); htNext(); }
function htSetHyp(on) { HT.opt.hyp = !!on; htSaveOpt(); htNext(); }
function htNext() { HT.st = htMake(false); htRender(); }
function htExample() { HT.st = htMake(true); htRender(); }
function htKeyDown(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (HT.st.marks || HT.st.revealed) htNext(); else htCheck(); } }
function htCheck() { const S = HT.st; S.marks = {}; S.fields.forEach(([k, , , kind, exact]) => { S.marks[k] = htOk(S.vals[k], exact, kind); }); htRender(); }
function htReveal() { const S = HT.st; S.revealed = true; S.marks = null; S.fields.forEach(([k, , shown, kind, exact]) => { S.vals[k] = kind === 'sel' ? exact : shown; }); htRender(); }

// ── 문제 글 ──
function htU2(u) { return u ? ' ' + u : ''; }
function htDataTable(rows) {
  return `<div class="ht-data"><table>${rows.map(([h, xs]) => `<tr><th>${escHtml(h)}</th>${xs.map(x => `<td>${escHtml(htFmt(x, 6))}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
function htParamSym(S) { return S.mode === 'one' ? ['μ', htFmt(S.p.mu0, 6)] : S.mode === 'two' ? ['μ₁', 'μ₂'] : ['μ_D', '0']; }
function htGiven(S) {
  const p = S.p, c = S.ctx, u = htU2(c.unit), L = [];
  const what = escHtml(c.what) + htJ(c.what, '을', '를');
  if (S.mode === 'one') {
    if (S.variant === 'raw') L.push(`${what} 알아보려고 <b>${S.xs.length}</b>${c.cnt}${htJ(c.cnt, '을', '를')} 임의로 뽑아 잰 결과${c.unit ? ` (단위 ${escHtml(c.unit)})` : ''}`);
    else if (S.variant === 'sums') L.push(`${what} <b>${p.n}</b>${c.cnt} 관측했더니 Σxᵢ = <b>${htFmt(S.sx, 6)}</b>, Σxᵢ² = <b>${htFmt(S.sxx, 6)}</b>`);
    else {
      L.push(`${what} 알아보려고 <b>${p.n}</b>${c.cnt}${htJ(c.cnt, '을', '를')} 임의로 뽑았더니 표본평균 X̄ = <b>${htFmt(p.mean, 6)}</b>${escHtml(u)}`);
      L.push(p.sigma != null ? `모표준편차는 σ = <b>${htFmt(p.sigma, 6)}</b>${escHtml(u)} (알려져 있음)` : `표본표준편차 S = <b>${htFmt(p.sd, 6)}</b>${escHtml(u)} (모표준편차는 모름)`);
    }
    L.push('모집단은 정규분포를 따른다.');
  } else if (S.mode === 'two') {
    const g = c.g;
    if (S.variant === 'raw') L.push(`두 집단의 ${escHtml(c.what)}${c.unit ? ' (' + escHtml(c.unit) + ')' : ''}. 두 모집단은 정규분포를 따르고 <b>모분산이 같다고 가정</b>한다.`);
    else {
      const sv = (i) => {
        const n = p['n' + i], m = p['m' + i];
        if (S.kind === 'known') return `${escHtml(g[i - 1])}: n${i === 1 ? '₁' : '₂'} = <b>${n}</b>, X̄${i === 1 ? '₁' : '₂'} = <b>${htFmt(m, 6)}</b>, ${S.showVar ? `모분산 σ${i === 1 ? '₁' : '₂'}² = <b>${htFmt(p['v' + i], 6)}</b>` : `모표준편차 σ${i === 1 ? '₁' : '₂'} = <b>${htFmt(Math.sqrt(p['v' + i]), 6)}</b>`}`;
        return `${escHtml(g[i - 1])}: n${i === 1 ? '₁' : '₂'} = <b>${n}</b>, X̄${i === 1 ? '₁' : '₂'} = <b>${htFmt(m, 6)}</b>, ${S.showVar ? `표본분산 S${i === 1 ? '₁' : '₂'}² = <b>${htFmt(p['v' + i], 6)}</b>` : `표본표준편차 S${i === 1 ? '₁' : '₂'} = <b>${htFmt(p['s' + i], 6)}</b>`}`;
      };
      L.push(`두 집단의 ${what} 조사한 결과${c.unit ? ' (단위 ' + escHtml(c.unit) + ')' : ''}`);
      L.push(sv(1)); L.push(sv(2));
      L.push(S.kind === 'known' ? `두 모집단은 정규분포를 따르고, 두 ${S.showVar ? '모분산' : '모표준편차'}${S.showVar ? '은' : '는'} 알려진 값이다.` : S.kind === 'pooled' ? '두 모집단은 정규분포를 따르고 <b>모분산이 같다고 가정</b>한다.' : '두 모분산이 같다는 조건은 주어지지 않았다.');
    }
  } else {
    const pair = `${escHtml(c.a)} · ${escHtml(c.b)}${htJ(c.b, '으로', '로')}`;
    if (S.variant === 'raw') L.push(`같은 대상 <b>${S.xs.length}</b>${c.cnt}의 ${what} ${pair} 짝지어 잰 결과${c.unit ? ' (단위 ' + escHtml(c.unit) + ')' : ''}. 차이 D = ${escHtml(c.a)} − ${escHtml(c.b)}`);
    else L.push(`같은 대상 <b>${p.n}</b>${c.cnt}의 ${what} ${pair} 짝지어 재고 차이 D = ${escHtml(c.a)} − ${escHtml(c.b)}${htJ(c.b, '을', '를')} 구했더니 차이의 평균 d̄ = <b>${htFmt(p.dbar, 6)}</b>, 차이의 표준편차 S_d = <b>${htFmt(p.sd, 6)}</b>`);
    L.push('차이 D는 정규분포를 따른다.');
  }
  let data = '';
  if (S.mode === 'one' && S.variant === 'raw') data = htDataTable([['자료', S.xs]]);
  if (S.mode === 'two' && S.variant === 'raw') data = htDataTable([[c.g[0], S.xs], [c.g[1], S.ys]]);
  if (S.mode === 'paired' && S.variant === 'raw') data = htDataTable([['대상', S.xs.map((x, i) => i + 1)], [c.a, S.xs], [c.b, S.ys]]);
  const [par, val] = htParamSym(S);
  const hyp = S.hyp ? `<div class="ht-hyp">H₀: ${par} = ${val}</div><div>${htQuestion(S)}</div>`
    : `<div class="ht-hyp">H₀: ${par} = ${val} &nbsp; vs &nbsp; H₁: ${par} ${HT_ALT_SYM[S.alt]} ${val}</div>`;
  return `<div class="ht-given">${L.join('<br>')}${data}${htLt(hyp)}<div>유의수준 α = <b>${S.alpha.toFixed(2)}</b>${S.alpha === 0.1 ? '으로' : '로'} 검정하라.</div></div>${htTableBox(S)}`;
}
function htQuestion(S) {
  const c = S.ctx, w = { two: '다르다고', right: '크다고', left: '작다고' }[S.alt];
  const cmp = x => `${escHtml(x)}${S.alt === 'two' ? htJ(x, '과', '와') : '보다'} ${w} 할 수 있는가?`, sj = x => escHtml(x) + htJ(x, '이', '가');
  if (S.mode === 'one') return `${escHtml(c.what)} 평균이 ${cmp(htFmt(S.p.mu0, 6) + htU2(c.unit))}`;
  if (S.mode === 'two') return `${escHtml(c.g[0])}의 평균 ${sj(c.what)} ${cmp(c.g[1])}`;
  return `${escHtml(c.a)}의 평균 ${sj(c.what)} ${cmp(c.b)} (D = ${escHtml(c.a)} − ${escHtml(c.b)})`;
}
// 문제에 보여 줄 분포표 (Z 표 전체 + t 표는 후보 자유도 근처 3행)
function htTdf(S) {
  if (S.mode === 'one') return S.p.n - 1;
  if (S.mode === 'two') return S.p.n1 + S.p.n2 - 2;
  return S.p.n - 1;
}
function htTableBox(S) {
  const head = `<tr><th>오른쪽 넓이 α</th>${HT_ZA.map(a => `<th>${htA(a)}</th>`).join('')}</tr>`;
  let h = `<div class="ht-tbox"><div class="cap">표준정규분포표 (z<sub>α</sub>: 오른쪽 넓이가 α인 값)</div><table>${head}<tr><th>z<sub>α</sub></th>${HT_Z.map(v => `<td>${v}</td>`).join('')}</tr></table>`;
  const df = htTdf(S);
  if (df <= 30) {
    const rows = [df - 1, df, df + 1].filter(d => d >= 1 && d <= 30);
    h += `<div class="cap" style="margin-top:6px">t 분포표 (t<sub>α</sub>(자유도): 오른쪽 넓이가 α인 값)</div><table>${head.replace('오른쪽 넓이 α', '자유도 \\ α')}${rows.map(d => `<tr><th>${d}</th>${HT_T[d].map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  return h + '</div>';
}

// ── 풀이 · 계산기 입력 ──
const HT_TIP = `<div class="ht-tip">→ A 는 결과가 보일 때 SHIFT RCL (−) 로 A에 저장(B = SHIFT RCL °'", C = hyp, D = sin, M = M+), 식 안의 ALPHA A 는 ALPHA (−).
    [n] [x̄] [sx] 는 STAT 모드(MODE 3 1)에서 SHIFT 1 → Var. 표본표준편차 S는 σx 가 아니라 <b>sx</b>. 음수는 (−) 키, 빼기는 − 키. t 분포는 계산기에 없으니 표 값으로 판정한다.</div>`;
function htCritText(S) {
  const a = htTail(S.alt, S.alpha), c = Math.abs(S.crit), nm = S.r.dist === 'z' ? `z<sub>${htA(a)}</sub>` : `t<sub>${htA(a)}</sub>(${S.r.df})`;
  return { nm, c, txt: S.alt === 'two' ? `양측 → α/2 = ${a} → ${nm} = ${c}, 기각역 |T| > ${c}` : S.alt === 'right' ? `오른쪽 단측 → ${nm} = ${c}, 기각역 T > ${c}` : `왼쪽 단측 → −${nm} = −${c}, 기각역 T < −${c}` };
}
function htExplain(S) {
  const p = S.p, r = S.r, L = [], C = [], F = htFmt, K = htKey;
  const [par, val] = htParamSym(S);
  L.push(`가설: H₀: ${par} = ${val} vs H₁: ${par} ${HT_ALT_SYM[S.alt]} ${val} (${HT_ALT_NAME[S.alt]})`);
  if (S.mode === 'one') {
    if (S.variant === 'raw') {
      L.push(`자료 ${p.n}개 → X̄ = <b>${F(p.mean)}</b>, S = <b>${F(p.sd)}</b> (S는 n − 1로 나눈 표본표준편차)`);
      C.push(`MODE 3 1 → ${p.n}개 입력(값 = 값 = …) → AC`, `[n] =                         → ${p.n} 확인`, `[x̄] =                        → ${F(p.mean, 6)}`, `[sx] =                        → ${F(p.sd, 6)}`);
    } else if (S.variant === 'sums') {
      L.push(`X̄ = Σx ÷ n = ${F(S.sx, 6)} ÷ ${p.n} = <b>${F(p.mean)}</b>, S² = (Σx² − (Σx)² ÷ n) ÷ (n − 1) = (${F(S.sxx, 6)} − ${F(S.sx, 6)}² ÷ ${p.n}) ÷ ${p.n - 1} = <b>${F(p.var)}</b>`);
      C.push(`${K(S.sx)} ÷ ${p.n} =                       → A     [X̄ = ${F(p.mean, 6)}]`, `(${K(S.sxx)} − ${K(S.sx)}² ÷ ${p.n}) ÷ ${p.n - 1} =       → B     [S² = ${F(p.var, 6)}]`);
    }
    const known = p.sigma != null;
    L.push(known ? `분포: σ를 안다 → <b>Z</b>` : p.n > 30 ? `분포: σ는 모르지만 n = ${p.n} > 30 → <b>Z</b> (S를 σ 대신 씀)` : `분포: σ를 모르고 n = ${p.n} ≤ 30 → <b>t(${p.n - 1})</b>`);
    const s = known ? p.sigma : p.sd;
    L.push(`T = (X̄ − μ₀) ÷ (${known ? 'σ' : 'S'} ÷ √n) = (${F(p.mean)} − ${F(p.mu0, 6)}) ÷ (${F(s)} ÷ √${p.n}) = <b>${F(r.stat)}</b>`);
    if (S.variant === 'raw') C.push(`([x̄] − ${K(p.mu0)}) ÷ ([sx] ÷ √(${p.n})) =     [T = ${F(r.stat)}]`);
    else if (S.variant === 'sums') C.push(`(ALPHA A − ${K(p.mu0)}) ÷ (√(ALPHA B) ÷ √(${p.n})) =     [T = ${F(r.stat)}]`);
    else C.push(`(${K(p.mean)} − ${K(p.mu0)}) ÷ (${K(s)} ÷ √(${p.n})) =     [T = ${F(r.stat)}]`);
  } else if (S.mode === 'two') {
    const N = p.n1 + p.n2;
    if (S.variant === 'raw') {
      L.push(`자료 → X̄₁ = <b>${F(p.m1)}</b>, S₁² = ${F(p.v1)} / X̄₂ = <b>${F(p.m2)}</b>, S₂² = ${F(p.v2)}`);
      C.push(`MODE 3 1 → ${escHtml(S.ctx.g[0])} ${p.n1}개 입력 → AC`, `[x̄] =        → A     [${F(p.m1, 6)}]`, `[sx]² =       → B     [${F(p.v1, 6)}]`,
        `SHIFT 1 → Data → SHIFT 1 → Edit → Del-A → ${escHtml(S.ctx.g[1])} ${p.n2}개 입력 → AC`, `[x̄] =        → C     [${F(p.m2, 6)}]`, `[sx]² =       → D     [${F(p.v2, 6)}]`);
    }
    const vt = i => S.showVar || S.variant === 'raw' ? F(p['v' + i], 6) : `${F(S.kind === 'known' ? Math.sqrt(p['v' + i]) : p['s' + i], 6)}²`;
    const vk = i => S.variant === 'raw' ? (i === 1 ? 'ALPHA B' : 'ALPHA D') : S.showVar ? K(p['v' + i]) : `${K(S.kind === 'known' ? htR(Math.sqrt(p['v' + i]), 6) : p['s' + i])}²`;
    const m1k = S.variant === 'raw' ? 'ALPHA A' : K(p.m1), m2k = S.variant === 'raw' ? 'ALPHA C' : K(p.m2);
    if (S.kind === 'pooled') {
      L.push(`모분산이 같다 → 합동표본분산 Sp² = ((n₁−1)S₁² + (n₂−1)S₂²) ÷ (n₁+n₂−2) = (${p.n1 - 1} × ${vt(1)} + ${p.n2 - 1} × ${vt(2)}) ÷ ${N - 2} = <b>${F(r.sp2)}</b>`);
      L.push(N > 30 ? `분포: n₁ + n₂ = ${N} > 30 → <b>Z</b>` : `분포: n₁ + n₂ = ${N} ≤ 30 → <b>t(${N - 2})</b>`);
      L.push(`T = (X̄₁ − X̄₂) ÷ √(Sp² × (1/n₁ + 1/n₂)) = (${F(p.m1)} − ${F(p.m2)}) ÷ √(${F(r.sp2)} × (1/${p.n1} + 1/${p.n2})) = <b>${F(r.stat)}</b>`);
      C.push(`(${p.n1 - 1} × ${vk(1)} + ${p.n2 - 1} × ${vk(2)}) ÷ (${p.n1} + ${p.n2} − 2) =     → M     [Sp² = ${F(r.sp2, 6)}]`);
      C.push(`(${m1k} − ${m2k}) ÷ √(ALPHA M × (1 ÷ ${p.n1} + 1 ÷ ${p.n2})) =     [T = ${F(r.stat)}]`);
    } else {
      const nm = S.kind === 'known' ? 'σ' : 'S';
      L.push(S.kind === 'known' ? '분포: 두 모표준편차를 안다 → <b>Z</b>' : `분포: 모분산이 같다는 조건 없음, n₁ + n₂ = ${N} > 30 → <b>Z</b> (각자의 표본분산을 씀)`);
      L.push(`T = (X̄₁ − X̄₂) ÷ √(${nm}₁²/n₁ + ${nm}₂²/n₂) = (${F(p.m1)} − ${F(p.m2)}) ÷ √(${vt(1)}/${p.n1} + ${vt(2)}/${p.n2}) = <b>${F(r.stat)}</b>`);
      C.push(`(${m1k} − ${m2k}) ÷ √(${vk(1)} ÷ ${p.n1} + ${vk(2)} ÷ ${p.n2}) =     [T = ${F(r.stat)}]`);
    }
  } else {
    if (S.variant === 'raw') {
      L.push(`차이 D = ${escHtml(S.ctx.a)} − ${escHtml(S.ctx.b)}: ${S.ds.map(d => F(d, 6)).join(', ')}`);
      L.push(`d̄ = <b>${F(p.dbar)}</b>, S_d = <b>${F(p.sd)}</b>`);
      C.push(`MODE 3 1 → 뺄셈식 그대로 입력: ${S.xs.slice(0, 3).map((x, i) => `${F(x, 6)}−${F(S.ys[i], 6)} =`).join('  ')}${p.n > 3 ? ' …' : ''} → AC`, `[n] =                         → ${p.n} 확인`, `[x̄] =                        → ${F(p.dbar, 6)}   (d̄)`, `[sx] =                        → ${F(p.sd, 6)}   (S_d)`);
    }
    L.push(p.n > 30 ? `분포: n = ${p.n} > 30 → <b>Z</b>` : `분포: n = ${p.n} ≤ 30 → <b>t(${p.n - 1})</b>`);
    L.push(`T = d̄ ÷ (S_d ÷ √n) = ${F(p.dbar)} ÷ (${F(p.sd)} ÷ √${p.n}) = <b>${F(r.stat)}</b>`);
    C.push(S.variant === 'raw' ? `[x̄] ÷ ([sx] ÷ √(${p.n})) =     [T = ${F(r.stat)}]` : `${K(p.dbar)} ÷ (${K(p.sd)} ÷ √(${p.n})) =     [T = ${F(r.stat)}]`);
  }
  const ct = htCritText(S);
  L.push(`표에서 찾을 값: ${ct.txt}`);
  const inside = S.dec === 'reject';
  const cmp = S.alt === 'two' ? `|${F(r.stat)}| ${inside ? '>' : '≤'} ${ct.c}` : S.alt === 'right' ? `${F(r.stat)} ${inside ? '>' : '≤'} ${ct.c}` : `${F(r.stat)} ${inside ? '<' : '≥'} −${ct.c}`;
  L.push(`판정: ${cmp} → 기각역에 ${inside ? '속함' : '속하지 않음'} → <b>H₀ ${inside ? '기각' : '채택'}</b>`);
  return `<div class="ht-steps">${L.map((x, i) => `(${i + 1}) ${htLt(x)}`).join('<br>')}</div>
    <div class="ht-h4">계산기 입력 (fx-570ES PLUS, STAT 모드 계산 화면)</div><div class="ht-calc">${C.join('\n').replace(/ {4,}/g, '   ')}</div>
    ${HT_TIP}
    ${S.note ? `<div class="ht-note">※ ${escHtml(S.note)}</div>` : ''}`;
}
function htRender() {
  const S = HT.st, F = S.fields, done = S.marks || S.revealed, title = HT_MODES.find(m => m[0] === S.mode)[1];
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f[0]]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답</div>`;
  }
  const inp = ([k, l, , kind, , opts]) => {
    const mk = S.marks && k in S.marks ? (S.marks[k] ? ' ok' : ' ng') : '';
    const v = S.vals[k] == null ? '' : S.vals[k];
    if (kind === 'sel') return `<label class="pr-f">${escHtml(l)}<select class="pr-num${mk}" onchange="HT.st.vals['${k}'] = this.value" onkeydown="htKeyDown(event)">
      <option value="">고르세요</option>${opts.map(([ov, ol]) => `<option value="${ov}" ${v === ov ? 'selected' : ''}>${escHtml(ol)}</option>`).join('')}</select></label>`;
    return `<label class="pr-f">${escHtml(l)}<input class="pr-num${mk}" value="${escHtml(v)}" spellcheck="false" autocomplete="off" inputmode="decimal"
      oninput="HT.st.vals['${k}'] = this.value" onkeydown="htKeyDown(event)"></label>`;
  };
  document.getElementById('ht-main').innerHTML = `<div class="pr-card">
    <h3 class="pr-h">📐 ${title}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    ${htGiven(S)}
    <div class="ht-grid">${F.map(inp).join('')}</div>
    ${summary}
    <div class="pr-actions">
      <button class="pr-btn" onclick="htCheck()">채점하기</button>
      <button class="pr-btn ghost" onclick="htReveal()">정답 보기</button>
      <button class="pr-btn" onclick="htNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="htExample()">강의 · 과제 예제</button></div>
    ${done ? `<div class="pr-answer"><b>풀이</b>${htExplain(S)}</div>` : ''}</div>`;
}

registerPractice({
  id: 'meantest', subject: '확률및통계', exams: ['기말고사'], icon: '📐', title: '평균 검정 연습 (z · t)',
  desc: '단일 모평균, 두 모평균 차(독립 — σ를 앎 · 등분산 합동분산 · 대표본), 대응 표본의 z · t 검정을 숫자를 바꿔 끝없이 연습하세요 — 통계량 · 임계값 · 결론 칸별 채점, 풀이와 계산기(fx-570ES PLUS) 입력 순서 (강의 8장 8.1~8.4절)',
  mount: htMount,
  onEnter(e) { if (HT && HT.st && (HT.st.marks || HT.st.revealed)) { e.preventDefault(); htNext(); } },
});
