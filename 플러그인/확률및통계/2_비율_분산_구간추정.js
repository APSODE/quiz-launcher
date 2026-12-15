// 2_비율_분산_구간추정.js — quiz_launcher 플러그인: 모비율 P · 모분산 σ²의 신뢰구간 연습
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 숫자를 바꿔 문제를 무작위로 만든다. 최상위 이름은 모두 sp / SP 접두어 (1_모평균_구간추정.js 는 sm / SM).
// 규칙은 강의 7장 p.43~46 기준:
//   모비율 P   → p̂ ± z_{α/2} · √(p̂(1 − p̂)/n)          (표준오차의 P 는 추정량 p̂ 로 바꿔 쓴다, 예7-13)
//              신뢰구간이 기준 비율 p₀ 위에 통째로 있으면 "p₀보다 크다고 할 수 있다" (예7-13 과반수 판단, 과제 7-20)
//   모분산 σ²  → ( (n − 1)S² / χ²_{α/2}(n − 1),  (n − 1)S² / χ²_{1−α/2}(n − 1) )   — 큰 χ² 로 나눈 것이 하한
//   χ²_a 는 오른쪽 넓이가 a 인 값(교재 표 형식, 유효숫자 6자리). 자유도 1~30 표를 이 파일에 넣어 두고 문제 본문에 보여 준다.
//   z 값은 강의 p.38 값 1.645 · 1.96 · 2.57. 표 값은 tools/stats-ci-tables.py 가 scipy 로 검산한다.
//   신뢰수준은 90 · 95 · 99%만.
//   강의 예제: 예7-14 는 슬라이드의 x̄ = 61.8 · S² = 18.05 가 계산 오류라 정정값 x̄ = 61.6 · S² = 19.6089(≈ 19.61) 로 푼다 → (9.28, 65.35)
//   두 모평균의 차 · 두 모비율의 차 신뢰구간은 7장 강의에 없어 넣지 않았다.
//   채점: 칸마다 |입력 − 정답| ≤ 0.01 이면 맞음. 정답은 문제에 보여 준 값(표 값 포함)으로 계산한 값.
//   숫자 만들기: 중간값을 소수 셋째 · 넷째 자리로 반올림해 계산하고 답을 둘째 자리로 반올림해도 정답과 0.0095 안에 드는 문제만 낸다 (spStable).
//   비율 판단 문제는 구간 끝이 p₀ 와 0.005 넘게 떨어진 것만 낸다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수, tools/stats-ci-calc.js 가 참조 구현과 비교)
//   spProp(p, r)   p = { n, x, level, p0 } → { phat, z, se, margin, lo, hi, verdict: 'above' | 'contains' | 'below' }
//   spVar(p, r)    p = { kind: 'var' | 'varraw', level, n, s | s2 | data } → { n, df, xbar, s2, ss, chiHi, chiLo, aHi, aLo, lo, hi }
//   spStats(data)  → { n, mean, s2 }
//   spChiKeys(level) → [오른쪽 넓이 α/2, 1 − α/2]
//   spOk(v, exact) 숫자 칸 채점 (절대 0.01)
//   (r = 중간값 반올림 자릿수, 없으면 반올림 안 함)
// ════════════════════════════════════════════════════════
const SP_MODES = [['prop', '모비율'], ['var', '모분산 (요약값)'], ['varraw', '모분산 (원자료)'], ['mix', '섞어서']];
const SP_LEVELS = [90, 95, 99];
const SP_TOL = 0.01;
const SP_Z = {"90":1.645,"95":1.96,"99":2.57};
const SP_CHI = {"0.995":[null,3.92704e-05,0.0100251,0.0717218,0.206989,0.411742,0.675727,0.989256,1.34441,1.73493,2.15586,2.60322,3.07382,3.56503,4.07467,4.60092,5.14221,5.69722,6.2648,6.84397,7.43384,8.03365,8.64272,9.26042,9.88623,10.5197,11.1602,11.8076,12.4613,13.1211,13.7867],"0.975":[null,0.000982069,0.0506356,0.215795,0.484419,0.831212,1.23734,1.68987,2.17973,2.70039,3.24697,3.81575,4.40379,5.00875,5.62873,6.26214,6.90766,7.56419,8.23075,8.90652,9.59078,10.2829,10.9823,11.6886,12.4012,13.1197,13.8439,14.5734,15.3079,16.0471,16.7908],"0.95":[null,0.00393214,0.102587,0.351846,0.710723,1.14548,1.63538,2.16735,2.73264,3.32511,3.9403,4.57481,5.22603,5.89186,6.57063,7.26094,7.96165,8.67176,9.39046,10.117,10.8508,11.5913,12.338,13.0905,13.8484,14.6114,15.3792,16.1514,16.9279,17.7084,18.4927],"0.05":[null,3.84146,5.99146,7.81473,9.48773,11.0705,12.5916,14.0671,15.5073,16.919,18.307,19.6751,21.0261,22.362,23.6848,24.9958,26.2962,27.5871,28.8693,30.1435,31.4104,32.6706,33.9244,35.1725,36.415,37.6525,38.8851,40.1133,41.3371,42.557,43.773],"0.025":[null,5.02389,7.37776,9.3484,11.1433,12.8325,14.4494,16.0128,17.5345,19.0228,20.4832,21.92,23.3367,24.7356,26.1189,27.4884,28.8454,30.191,31.5264,32.8523,34.1696,35.4789,36.7807,38.0756,39.3641,40.6465,41.9232,43.1945,44.4608,45.7223,46.9792],"0.005":[null,7.87944,10.5966,12.8382,14.8603,16.7496,18.5476,20.2777,21.955,23.5894,25.1882,26.7568,28.2995,29.8195,31.3193,32.8013,34.2672,35.7185,37.1565,38.5823,39.9968,41.4011,42.7957,44.1813,45.5585,46.9279,48.2899,49.6449,50.9934,52.3356,53.672]};
const SP_CHI_AREAS = ['0.995', '0.975', '0.95', '0.05', '0.025', '0.005'];

function spR(x, d) { if (d == null) return x; const m = Math.pow(10, d); return Math.round(x * m) / m; }
function spStats(data) {
  const n = data.length;
  let sum = 0; data.forEach(v => { sum += v; });
  const mean = sum / n;
  let q = 0; data.forEach(v => { q += (v - mean) * (v - mean); });
  return { n, mean, s2: n > 1 ? q / (n - 1) : 0 };
}
function spChiKeys(level) { return { 90: ['0.05', '0.95'], 95: ['0.025', '0.975'], 99: ['0.005', '0.995'] }[level]; }
function spProp(p, r) {
  const phat = spR(p.x / p.n, r), z = SP_Z[p.level], se = spR(Math.sqrt(phat * (1 - phat) / p.n), r), margin = spR(z * se, r);
  const lo = phat - margin, hi = phat + margin;
  const verdict = p.p0 == null ? null : lo > p.p0 ? 'above' : hi < p.p0 ? 'below' : 'contains';
  return { n: p.n, phat, z, se, margin, lo, hi, verdict };
}
function spVar(p, r) {
  let n = p.n, xbar = null, s2;
  if (p.kind === 'varraw') { const st = spStats(p.data); n = st.n; xbar = st.mean; s2 = spR(st.s2, r); }
  else s2 = p.s2 != null ? p.s2 : spR(p.s * p.s, r);
  const df = n - 1, [aHi, aLo] = spChiKeys(p.level), chiHi = SP_CHI[aHi][df], chiLo = SP_CHI[aLo][df];
  const ss = spR(df * s2, r);
  return { n, df, xbar, s2, ss, chiHi, chiLo, aHi, aLo, lo: ss / chiHi, hi: ss / chiLo };
}
function spParse(v) {
  const s = String(v == null ? '' : v).replace(/[−–]/g, '-').replace(/\s|,/g, '');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null;
}
function spOk(v, exact) { const x = spParse(v); return x !== null && Math.abs(x - exact) <= SP_TOL + 1e-9; }
function spNum(x) { return String(+(+x).toFixed(6)); }
function spShow(x, d) { return String(+(+x).toFixed(d)); }
function spPick(a) { return a[prRand(0, a.length - 1)]; }
function spUni(lo, hi) { return lo + Math.random() * (hi - lo); }
function spNorm() { let u = 0; while (u === 0) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }

// ── 문제 만들기 ──
// 비율 상황: s = 조사 내용({n} 전체 · {x} 해당), p0 = 판단 기준 비율, pr = 만들 비율 범위, q = 판단 질문
const SP_PCTX = [
  { s: '선거 하루 전 유권자 {n}명 중 한 후보를 지지한다고 답한 사람 {x}명', p0: 0.5, pr: [0.4, 0.6], q: '이 후보가 과반수(0.5)의 표를 얻는다고 할 수 있나?' },
  { s: '성인 {n}명 중 새 정책에 찬성한 사람 {x}명', p0: 0.5, pr: [0.35, 0.65], q: '찬성률이 0.5보다 크다고 할 수 있나?' },
  { s: '생산한 제품 {n}개 중 불량품 {x}개', p0: 0.05, pr: [0.02, 0.1], q: '불량률이 기준 0.05보다 크다고 할 수 있나?' },
  { s: '가구 {n}곳 중 그 프로그램을 본 가구 {x}곳', p0: 0.2, pr: [0.12, 0.3], q: '시청률이 0.2보다 크다고 할 수 있나?' },
  { s: '타석 {n}번 중 안타 {x}번', p0: 0.3, pr: [0.22, 0.4], q: '타율이 0.3보다 크다고 할 수 있나?' },
  { s: '학생 {n}명 중 아침을 거르는 학생 {x}명', p0: 0.4, pr: [0.3, 0.5], q: '아침을 거르는 비율이 0.4보다 크다고 할 수 있나?' },
];
// 분산 상황: s = 조사 내용({n} = 표본 크기), unit = 단위, mu · sd = 만들 값 범위, dp = 원자료 소수 자리
const SP_VCTX = [
  { s: '야구공을 {n}번 던진 거리', unit: 'm', mu: [50, 70], sd: [3, 6], dp: 1 },
  { s: '여름 {n}일 동안의 최고 미세먼지 농도', unit: '㎍/㎥', mu: [25, 70], sd: [3, 15], dp: 0 },
  { s: '과자 {n}봉지의 무게', unit: 'g', mu: [95, 105], sd: [1, 4], dp: 1 },
  { s: '쥐 {n}마리가 미로를 통과하는 데 걸린 시간', unit: '초', mu: [25, 45], sd: [3, 8], dp: 0 },
  { s: '부품 {n}개의 지름', unit: 'mm', mu: [20, 30], sd: [0.3, 1.2], dp: 2 },
  { s: '학생 {n}명의 하루 통학 시간', unit: '분', mu: [30, 80], sd: [8, 20], dp: 0 },
  { s: '엔진 {n}개의 탄소 배출량', unit: 'ppm', mu: [12, 22], sd: [2, 4], dp: 1 },
];
const SP_EX = [
  { name: '예7-13', ctx: 0, p: { kind: 'prop', level: 95, n: 1000, x: 540, p0: 0.5 } },
  { name: '과제 7-20', ctx: 0, p: { kind: 'prop', level: 95, n: 100, x: 49, p0: 0.5 } },
  { name: '예7-14 (정정값)', ctx: 0, p: { kind: 'varraw', level: 95, data: [68.2, 57.3, 62.6, 58.9, 67.4, 55.2, 63.5, 61.2, 57.2, 64.5] } },
  { name: '과제 7-23', ctx: 1, p: { kind: 'varraw', level: 95, data: [30, 28, 36, 34, 32, 35, 29, 30, 33, 37, 30, 28, 33, 34, 28, 36] } },
];

function spRandP(kind) {
  const level = spPick(SP_LEVELS);
  if (kind === 'prop') {
    const ci = prRand(0, SP_PCTX.length - 1), c = SP_PCTX[ci];
    const n = spPick([100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000]);
    const x = Math.round(n * spUni(c.pr[0], c.pr[1]));
    return { p: { kind, level, n, x, p0: c.p0 }, ctx: ci };
  }
  const ci = prRand(0, SP_VCTX.length - 1), c = SP_VCTX[ci], mu = spUni(c.mu[0], c.mu[1]), sd = spUni(c.sd[0], c.sd[1]);
  const p = { kind, level };
  if (kind === 'var') {
    p.n = prRand(6, 31);
    if (Math.random() < 0.5) p.s = spR(sd, 2); else p.s2 = spR(sd * sd, 2);
  } else {
    const n = prRand(6, 14);
    p.data = [];
    for (let i = 0; i < n; i++) p.data.push(spR(Math.max(c.mu[0] * 0.5, mu + sd * spNorm()), c.dp));
  }
  return { p, ctx: ci };
}
function spSolve(p, r) { return p.kind === 'prop' ? spProp(p, r) : spVar(p, r); }
function spStable(p, keys) {
  const ex = spSolve(p);
  if (p.kind === 'prop') {
    if (ex.lo <= 0 || ex.hi >= 1 || p.x < 5 || p.n - p.x < 5) return false;
    if (Math.min(Math.abs(ex.lo - p.p0), Math.abs(ex.hi - p.p0)) <= 0.005) return false;
  } else if (!(ex.s2 > 0)) return false;
  return [3, 4].every(r => { const a = spSolve(p, r); return keys.every(k => Math.abs(spR(a[k], 2) - ex[k]) <= 0.0095); });
}
const SP_VERDICT = [['above', 'p₀보다 크다고 할 수 있다'], ['contains', '단정할 수 없다 (구간이 p₀을 포함)'], ['below', 'p₀보다 작다고 할 수 있다']];
function spBoundDigits(x) { return Math.abs(x) >= 1 ? 2 : 4; }
function spFields(p, c) {
  const F = [];
  const num = (k, label, d) => F.push({ k, label, type: 'num', exact: c[k], show: spShow(c[k], d == null ? spBoundDigits(c[k]) : d) });
  if (p.kind === 'prop') {
    num('phat', '표본비율 p̂', 4); num('se', '표준오차 √(p̂(1−p̂)/n)', 4); num('lo', '신뢰구간 하한', 4); num('hi', '신뢰구간 상한', 4);
    F.push({ k: 'verdict', label: '판단', type: 'choice', exact: c.verdict, opts: SP_VERDICT, show: SP_VERDICT.find(o => o[0] === c.verdict)[1] });
    return F;
  }
  if (p.kind === 'varraw') num('xbar', '표본평균 x̄', 4);
  if (p.kind === 'varraw' || p.s != null) num('s2', '표본분산 S²', 4);
  num('ss', '(n − 1)S²', 4);
  num('lo', '신뢰구간 하한', null);
  num('hi', '신뢰구간 상한', null);
  return F;
}
function spMake(exIdx) {
  let p, ctx, name = '';
  if (exIdx != null) { const e = SP_EX[exIdx % SP_EX.length]; p = JSON.parse(JSON.stringify(e.p)); ctx = e.ctx; name = e.name; }
  else {
    let kind = SP.opt.mode;
    if (kind === 'mix') kind = spPick(['prop', 'var', 'varraw']);
    for (let tries = 0; tries < 300; tries++) {
      const g = spRandP(kind);
      p = g.p; ctx = g.ctx;
      const keys = spFields(p, spSolve(p)).filter(f => f.type === 'num').map(f => f.k);
      if (spStable(p, keys)) break;
    }
  }
  const c = spSolve(p);
  return { mode: p.kind, p, ctx, c, fields: spFields(p, c), vals: {}, marks: null, revealed: false, name };
}

// ── 화면 ──
let SP = null;
const SP_CSS = `
  .sp-given { font-size: 15px; line-height: 1.9; }
  .sp-given b { font-family: var(--mono); font-weight: 600; }
  .sp-data { font-family: var(--mono); font-size: 14px; background: var(--bg); border-radius: 10px; padding: 8px 12px; margin: 6px 0; line-height: 1.8; word-break: break-word; }
  .sp-tbl { margin: 10px 0 4px; font-size: 13px; background: var(--bg); border-radius: 10px; padding: 8px 12px; line-height: 1.9; }
  .sp-tbl b { font-family: var(--mono); font-weight: 600; }
  .sp-tbl .cap { color: var(--sub); font-size: 12px; }
  .sp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px 18px; margin-top: 12px; }
  .sp-grid .pr-num { width: 100%; text-align: left; font-family: var(--mono); }
  .sp-wide { grid-column: 1 / -1; }
  .sp-ch { display: flex; gap: 6px; flex-wrap: wrap; }
  .sp-ch button { border: 1px solid var(--off-line); background: var(--card); color: var(--ink); border-radius: 8px; padding: 6px 10px; font-size: 13px; cursor: pointer; font-family: inherit; }
  .sp-ch button.on { background: var(--ink); color: var(--card); border-color: var(--ink); }
  .sp-ch.ok button.on { background: var(--ok); border-color: var(--ok); }
  .sp-ch.ng button.on { background: var(--bad); border-color: var(--bad); }
  .sp-ch.ng { outline: 2px solid var(--bad-bg); border-radius: 9px; }
  .sp-steps { font-family: var(--mono); line-height: 1.9; font-size: 13px; }
  .sp-calc { font-family: var(--mono); font-size: 12.5px; background: var(--bg); border-radius: 10px; padding: 10px 12px; margin: 8px 0 4px; white-space: pre; overflow-x: auto; line-height: 1.7; }
  .sp-tip { font-size: 12px; color: var(--sub); line-height: 1.7; }
`;
function spLoadOpt() {
  const d = { mode: 'prop' };
  try { const o = Object.assign(d, JSON.parse(localStorage.getItem('spOpt') || '{}')); if (!SP_MODES.some(m => m[0] === o.mode)) o.mode = 'prop'; return o; } catch (e) { return d; }
}
function spSaveOpt() { try { localStorage.setItem('spOpt', JSON.stringify(SP.opt)); } catch (e) { /* 무시 */ } }
function spMount(root) {
  SP = { opt: spLoadOpt(), st: null, ex: 0 };
  root.innerHTML = `<style>${SP_CSS}</style>
    <div class="pr-card">
      <div class="pr-seg" id="sp-modes"></div>
      <div class="pr-sub" style="margin-top:8px">숫자로 쓰세요. 칸마다 정답과 0.01 이내면 맞음입니다. 신뢰수준은 90 · 95 · 99%만 나오고, 필요한 분포표 값은 문제 아래에 있습니다. 입력칸에서 Enter = 채점, 채점 뒤 Enter = 다음 문제.</div>
    </div>
    <div id="sp-main"></div>`;
  spDrawModes();
  spNext();
}
function spDrawModes() {
  document.getElementById('sp-modes').innerHTML = SP_MODES.map(([id, nm]) =>
    `<button class="${SP.opt.mode === id ? 'active' : ''}" onclick="spSetMode('${id}')">${nm}</button>`).join('');
}
function spSetMode(m) { SP.opt.mode = m; spSaveOpt(); spDrawModes(); spNext(); }
function spNext() { SP.st = spMake(null); spRender(); }
function spExample() { SP.st = spMake(SP.ex); SP.ex = (SP.ex + 1) % SP_EX.length; spRender(); }
function spKey(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (SP.st.marks || SP.st.revealed) spNext(); else spCheck(); } }
function spPickOpt(k, v) { const S = SP.st; if (S.revealed) return; S.vals[k] = v; if (S.marks) S.marks = null; spRender(); }
function spCheck() {
  const S = SP.st; S.marks = {};
  S.fields.forEach(f => { S.marks[f.k] = f.type === 'choice' ? S.vals[f.k] === f.exact : spOk(S.vals[f.k], f.exact); });
  spRender();
}
function spReveal() { const S = SP.st; S.revealed = true; S.marks = null; S.fields.forEach(f => { S.vals[f.k] = f.type === 'choice' ? f.exact : f.show; }); spRender(); }

// ── 문제 · 풀이 글 ──
function spGiven(S) {
  const p = S.p;
  if (p.kind === 'prop') {
    const c = SP_PCTX[S.ctx];
    return `조사: ${escHtml(c.s).replace('{n}', `<b>${p.n}</b>`).replace('{x}', `<b>${p.x}</b>`)}<br>
      → 모비율 P의 <b>${p.level}%</b> 신뢰구간을 구하고, ${escHtml(c.q)} (p₀ = <b>${spNum(p.p0)}</b>)`;
  }
  const c = SP_VCTX[S.ctx], u = c.unit ? ' ' + c.unit : '', n = p.kind === 'varraw' ? p.data.length : p.n;
  const what = escHtml(c.s).replace('{n}', `<b>${n}</b>`) + (c.unit ? ` (단위: ${escHtml(c.unit)})` : '');
  let body = `조사: ${what}, 모집단은 정규분포`;
  if (p.kind === 'varraw') body += `<div class="sp-data">${p.data.map(spNum).join(', ')}</div>`;
  else body += p.s != null ? `<br>표본표준편차 S = <b>${spNum(p.s)}</b>${u}` : `<br>표본분산 S² = <b>${spNum(p.s2)}</b>`;
  return `${body}<br>→ 모분산 σ²의 <b>${p.level}%</b> 신뢰구간을 구하라.`;
}
function spTable(S) {
  if (S.p.kind === 'prop') return `<div class="sp-tbl"><div class="cap">분포표 값 (아래첨자 = 오른쪽 꼬리 넓이)</div>Z: ${SP_LEVELS.map(l => `z<sub>${spNum((100 - l) / 200)}</sub> = <b>${SP_Z[l]}</b>`).join(' · ')}</div>`;
  const df = S.c.df;
  return `<div class="sp-tbl"><div class="cap">χ² 분포표 값, 자유도 ${df} (아래첨자 = 오른쪽 꼬리 넓이)</div>${SP_CHI_AREAS.map(a => `χ²<sub>${a}</sub>(${df}) = <b>${SP_CHI[a][df]}</b>`).join(' · ')}</div>`;
}
function spCalcBlock(lines) {
  const w = Math.max(...lines.map(l => l[0].length)) + 3;
  return `<div class="sp-calc">${lines.map(([k, note]) => escHtml(note ? k.padEnd(w) + '→ ' + note : k)).join('\n')}</div>`;
}
const SP_TIP = `<div class="sp-tip">→ A 는 결과가 보일 때 SHIFT RCL (−) 로 A에 저장(B = SHIFT RCL °'"), 식 안의 A 는 ALPHA (−).
  [n] [x̄] [sx] 는 STAT 모드(MODE 3 1)에서 SHIFT 1 → Var. 표본표준편차 S는 σx 가 아니라 <b>sx</b>. χ² 분포는 계산기에 없으니 표 값을 그대로 넣는다.</div>`;
function spExplain(S) {
  const p = S.p, c = S.c, F4 = x => spShow(x, 4), B = x => spShow(x, spBoundDigits(x)), lv = p.level, L = [];
  let lines;
  if (p.kind === 'prop') {
    const a2 = spNum((100 - lv) / 200);
    L.push(`p̂ = x ÷ n = ${p.x} ÷ ${p.n} = <b>${F4(c.phat)}</b>`);
    L.push(`표준오차 = √(p̂(1 − p̂) ÷ n) = √(${F4(c.phat)} × ${F4(1 - c.phat)} ÷ ${p.n}) = <b>${F4(c.se)}</b> (신뢰구간은 모르는 P 대신 p̂ 를 넣는다)`);
    L.push(`${lv}% → α/2 = ${a2} → z<sub>${a2}</sub> = <b>${c.z}</b>`);
    L.push(`오차한계 = ${c.z} × ${F4(c.se)} = <b>${F4(c.margin)}</b>`);
    L.push(`신뢰구간 = (${F4(c.phat)} − ${F4(c.margin)}, ${F4(c.phat)} + ${F4(c.margin)}) = <b>(${F4(c.lo)}, ${F4(c.hi)})</b>`);
    L.push(c.verdict === 'above' ? `구간 전체가 p₀ = ${spNum(p.p0)}보다 큼 → <b>p₀보다 크다고 할 수 있다</b>`
      : c.verdict === 'below' ? `구간 전체가 p₀ = ${spNum(p.p0)}보다 작음 → <b>p₀보다 작다고 할 수 있다</b>`
        : `구간이 p₀ = ${spNum(p.p0)}을 포함 → p₀보다 큰 값도 작은 값도 가능하므로 <b>단정할 수 없다</b>`);
    lines = [[`${p.x} ÷ ${p.n} =`, `B     [p̂ = ${F4(c.phat)}]`],
      [`√(ALPHA B × (1 − ALPHA B) ÷ ${p.n}) =`, `A     [표준오차 ${F4(c.se)}]`],
      [`ALPHA B − ${c.z} × ALPHA A =`, `하한 ${F4(c.lo)}`], [`ALPHA B + ${c.z} × ALPHA A =`, `상한 ${F4(c.hi)}`]];
  } else {
    L.push(`n = ${c.n} → 자유도 n − 1 = <b>${c.df}</b>`);
    if (p.kind === 'varraw') L.push(`x̄ = <b>${F4(c.xbar)}</b>, S² = Σ(x − x̄)² ÷ (n − 1) = <b>${F4(c.s2)}</b> (계산기 sx 를 제곱)`);
    else if (p.s != null) L.push(`S² = ${spNum(p.s)}² = <b>${F4(c.s2)}</b>`);
    else L.push(`S² = <b>${spNum(p.s2)}</b> (문제에 주어짐)`);
    L.push(`${lv}% → 오른쪽 넓이 α/2 = ${c.aHi} 와 1 − α/2 = ${c.aLo} → χ²<sub>${c.aHi}</sub>(${c.df}) = <b>${c.chiHi}</b>, χ²<sub>${c.aLo}</sub>(${c.df}) = <b>${c.chiLo}</b>`);
    L.push(`(n − 1)S² = ${c.df} × ${F4(c.s2)} = <b>${F4(c.ss)}</b>`);
    L.push(`하한 = (n − 1)S² ÷ χ²<sub>${c.aHi}</sub> = ${F4(c.ss)} ÷ ${c.chiHi} = <b>${B(c.lo)}</b> (큰 χ² 로 나눈 값이 하한)`);
    L.push(`상한 = (n − 1)S² ÷ χ²<sub>${c.aLo}</sub> = ${F4(c.ss)} ÷ ${c.chiLo} = <b>${B(c.hi)}</b>`);
    L.push(`신뢰구간 = <b>(${B(c.lo)}, ${B(c.hi)})</b>`);
    const tail = s2 => [[`${c.df} × ${s2} ÷ ${c.chiHi} =`, `하한 ${B(c.lo)}`], [`${c.df} × ${s2} ÷ ${c.chiLo} =`, `상한 ${B(c.hi)}`]];
    if (p.kind === 'varraw') lines = [[`MODE 3 1 → 자료 ${c.n}개 입력(값 = 값 = …) → AC`, ''], ['[n] =', `${c.n} 확인`], ['[x̄] =', F4(c.xbar)],
      ['[sx]² =', `A     [S² = ${F4(c.s2)}]`]].concat(tail('ALPHA A'));
    else if (p.s != null) lines = [[`${spNum(p.s)}² =`, `A     [S² = ${F4(c.s2)}]`]].concat(tail('ALPHA A'));
    else lines = tail(spNum(p.s2));
  }
  return `<div class="sp-steps">${L.map((x, i) => `(${i + 1}) ${x}`).join('<br>')}</div>
    <div style="margin-top:10px"><b>계산기 입력 (fx-570ES PLUS)</b></div>${spCalcBlock(lines)}${SP_TIP}`;
}
function spRender() {
  const S = SP.st, F = S.fields, done = S.marks || S.revealed, title = SP_MODES.find(m => m[0] === S.mode)[1];
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f.k]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답</div>`;
  }
  const inp = f => {
    const mk = S.marks && f.k in S.marks ? (S.marks[f.k] ? ' ok' : ' ng') : '';
    if (f.type === 'choice') return `<div class="pr-f sp-wide">${f.label}<div class="sp-ch${mk}">${f.opts.map(([id, nm]) =>
      `<button class="${S.vals[f.k] === id ? 'on' : ''}" onclick="spPickOpt('${f.k}', '${id}')">${escHtml(nm)}</button>`).join('')}</div></div>`;
    return `<label class="pr-f">${f.label}<input class="pr-num${mk}" value="${escHtml(S.vals[f.k] == null ? '' : S.vals[f.k])}" spellcheck="false" autocomplete="off" inputmode="decimal"
      oninput="SP.st.vals['${f.k}'] = this.value" onkeydown="spKey(event)"></label>`;
  };
  document.getElementById('sp-main').innerHTML = `<div class="pr-card">
    <h3 class="pr-h">📐 ${S.mode === 'prop' ? '모비율' : '모분산'} 구간추정 · ${title}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    <div class="sp-given">${spGiven(S)}</div>
    ${spTable(S)}
    <div class="sp-grid">${F.map(inp).join('')}</div>
    ${summary}
    <div class="pr-actions">
      <button class="pr-btn" onclick="spCheck()">채점하기</button>
      <button class="pr-btn ghost" onclick="spReveal()">정답 보기</button>
      <button class="pr-btn" onclick="spNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="spExample()">강의 예제</button></div>
    ${done ? `<div class="pr-answer"><b>풀이</b>${spExplain(S)}</div>` : ''}</div>`;
}

registerPractice({
  id: 'statspropvarci', subject: '확률및통계', exams: ['기말고사'], icon: '📐', title: '모비율 · 모분산 구간추정 연습',
  desc: '모비율 P(p̂ ± z·√(p̂(1−p̂)/n), 기준 비율보다 크다고 할 수 있는지 판단)와 모분산 σ²(χ² 분포, 요약값 · 원자료)의 90 · 95 · 99% 신뢰구간을 숫자를 바꿔 가며 연습하세요. 틀리면 풀이와 fx-570ES PLUS 입력 순서를 보여 줍니다 (강의 7장 p.43~46)',
  mount: spMount,
  onEnter(e) { if (SP && SP.st && (SP.st.marks || SP.st.revealed)) { e.preventDefault(); spNext(); } },
});
