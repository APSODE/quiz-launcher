// 1_모평균_구간추정.js — quiz_launcher 플러그인: 모평균 μ의 신뢰구간 연습 (σ 앎 Z · σ 모름 t/Z · 원자료 · Σx·Σx²)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 숫자를 바꿔 문제를 무작위로 만든다. 최상위 이름은 모두 sm / SM 접두어 (2_비율_분산_구간추정.js 는 sp / SP).
// 규칙은 강의 7장 p.36~42(모평균의 신뢰구간) 기준:
//   σ를 앎                  → x̄ ± z_{α/2} · σ/√n
//   σ를 모름, n > 30        → x̄ ± z_{α/2} · S/√n     (예7-12)
//   σ를 모름, n ≤ 30        → x̄ ± t_{α/2}(n−1) · S/√n (예7-11)
//   S = √(Σ(x − x̄)² / (n − 1)) (계산기 sx), Σx · Σx² 로 주면 S² = (Σx² − (Σx)²/n) / (n − 1)  (과제 8-6 방식)
//   신뢰수준은 90 · 95 · 99%만. z 값은 강의 p.38 값 1.645 · 1.96 · 2.57 (99% 는 강의대로 2.57, 정확값 2.5758)
//   t 값은 자유도 1~30 표(소수 셋째 자리)를 이 파일에 넣어 두고 문제 본문에 보여 준다 (fx-570ES PLUS 에는 t 분포 함수가 없다)
//   표 값은 tools/stats-ci-tables.py 가 scipy 로 검산한다.
//   강의 예제: 예7-9 (236.67, 254.71) — 슬라이드의 (236.14, 263.86)은 예7-10 답을 옮긴 오류라 정정값을 쓴다.
//   채점: 칸마다 |입력 − 정답| ≤ 0.01 이면 맞음. 정답은 문제에 보여 준 값(표 값 포함)으로 계산한 값.
//   숫자 만들기: 중간값(x̄ · S · S² · 표준오차 · 오차한계)을 소수 셋째 · 넷째 자리로 반올림해 계산하고 답을 둘째 자리로 반올림해도
//   정답과 0.0095 안에 들어오는 문제만 낸다 (smStable) — 반올림 방식 때문에 맞는 답이 틀림이 되지 않게.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수, tools/stats-ci-calc.js 가 참조 구현과 비교)
//   smStats(data)            → { n, mean, s2, s }
//   smFromSums(n, sx, sxx)   → { n, mean, s2, s }
//   smDist(p)                → 'z' | 't'   (p.kind === 'known' 이거나 n > 30 이면 z)
//   smCrit(dist, level, df)  → 표 값
//   smSolve(p, r)            p = { kind: 'known' | 'unknown' | 'raw' | 'sums', level, n, xbar, sd, data, sx, sxx }
//                            → { n, dist, df, crit, xbar, sd, s2, se, margin, lo, hi }  (r = 중간값 반올림 자릿수, 없으면 반올림 안 함)
//   smOk(v, exact)           숫자 칸 채점 (절대 0.01)
// ════════════════════════════════════════════════════════
const SM_MODES = [['known', 'σ 앎 (Z)'], ['unknown', 'σ 모름 (요약값)'], ['raw', '원자료 (t)'], ['sums', 'Σx · Σx²'], ['mix', '섞어서']];
const SM_LEVELS = [90, 95, 99];
const SM_TOL = 0.01;
const SM_Z = {"90":1.645,"95":1.96,"99":2.57};
const SM_T = {"90":[null,6.314,2.92,2.353,2.132,2.015,1.943,1.895,1.86,1.833,1.812,1.796,1.782,1.771,1.761,1.753,1.746,1.74,1.734,1.729,1.725,1.721,1.717,1.714,1.711,1.708,1.706,1.703,1.701,1.699,1.697],"95":[null,12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306,2.262,2.228,2.201,2.179,2.16,2.145,2.131,2.12,2.11,2.101,2.093,2.086,2.08,2.074,2.069,2.064,2.06,2.056,2.052,2.048,2.045,2.042],"99":[null,63.657,9.925,5.841,4.604,4.032,3.707,3.499,3.355,3.25,3.169,3.106,3.055,3.012,2.977,2.947,2.921,2.898,2.878,2.861,2.845,2.831,2.819,2.807,2.797,2.787,2.779,2.771,2.763,2.756,2.75]};

function smR(x, d) { if (d == null) return x; const m = Math.pow(10, d); return Math.round(x * m) / m; }
function smStats(data) {
  const n = data.length;
  let sum = 0; data.forEach(v => { sum += v; });
  const mean = sum / n;
  let q = 0; data.forEach(v => { q += (v - mean) * (v - mean); });
  const s2 = n > 1 ? q / (n - 1) : 0;
  return { n, mean, s2, s: Math.sqrt(s2) };
}
function smFromSums(n, sx, sxx) { const mean = sx / n, s2 = (sxx - sx * sx / n) / (n - 1); return { n, mean, s2, s: Math.sqrt(s2) }; }
function smDist(p) { return p.kind === 'known' || p.n > 30 ? 'z' : 't'; }
function smCrit(dist, level, df) { return dist === 'z' ? SM_Z[level] : SM_T[level][df]; }
function smSolve(p, r) {
  let n = p.n, xbar, sd, s2;
  if (p.kind === 'raw') { const st = smStats(p.data); n = st.n; xbar = smR(st.mean, r); sd = smR(st.s, r); s2 = st.s2; }
  else if (p.kind === 'sums') { const st = smFromSums(p.n, p.sx, p.sxx); xbar = smR(st.mean, r); s2 = smR(st.s2, r); sd = Math.sqrt(s2); }
  else { xbar = p.xbar; sd = p.sd; s2 = sd * sd; }
  const dist = smDist({ kind: p.kind, n }), df = n - 1, crit = smCrit(dist, p.level, df);
  const se = smR(sd / Math.sqrt(n), r), margin = smR(crit * se, r);
  return { n, dist, df, crit, xbar, sd, s2, se, margin, lo: xbar - margin, hi: xbar + margin };
}
function smParse(v) {
  const s = String(v == null ? '' : v).replace(/[−–]/g, '-').replace(/\s|,/g, '');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null;
}
function smOk(v, exact) { const x = smParse(v); return x !== null && Math.abs(x - exact) <= SM_TOL + 1e-9; }
function smNum(x) { return String(+(+x).toFixed(6)); }                 // 부동소수 찌꺼기 없이 보여 주기
function smShow(x, d) { return String(+(+x).toFixed(d)); }            // 정답 표시 (끝의 0 은 뺀다)
function smPick(a) { return a[prRand(0, a.length - 1)]; }
function smUni(lo, hi) { return lo + Math.random() * (hi - lo); }
function smNorm() { let u = 0; while (u === 0) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }

// ── 문제 만들기 ──
// 상황: s = 조사 내용({n} = 표본 크기), unit = 단위, mu · sd = 만들 값 범위, dp = 원자료 소수 자리
const SM_CTX = [
  { s: '사람 {n}명의 혈중 콜레스테롤 수준', unit: 'mg/dL', mu: [180, 260], sd: [20, 50], dp: 0 },
  { s: '신입생 {n}명의 학력고사 성적', unit: '점', mu: [200, 300], sd: [50, 120], dp: 0 },
  { s: '쥐 {n}마리가 미로를 통과하는 데 걸린 시간', unit: '초', mu: [25, 45], sd: [3, 8], dp: 0 },
  { s: '{n}곳에서 받은 빗물의 pH', unit: '', mu: [3, 6.5], sd: [0.5, 1.5], dp: 1 },
  { s: '여름 {n}일 동안의 최고 미세먼지 농도', unit: '㎍/㎥', mu: [25, 70], sd: [3, 15], dp: 0 },
  { s: '배터리 {n}개의 수명', unit: '시간', mu: [300, 600], sd: [20, 60], dp: 0 },
  { s: '과자 {n}봉지의 무게', unit: 'g', mu: [95, 105], sd: [1, 4], dp: 1 },
  { s: '학생 {n}명의 하루 통학 시간', unit: '분', mu: [30, 80], sd: [8, 20], dp: 0 },
  { s: '엔진 {n}개의 탄소 배출량', unit: 'ppm', mu: [12, 22], sd: [2, 4], dp: 1 },
  { s: '야구공을 {n}번 던진 거리', unit: 'm', mu: [50, 70], sd: [3, 6], dp: 1 },
];
// 강의 · 과제 예제 (강의 예제 버튼으로 차례로 본다)
const SM_EX = [
  { name: '예7-9 (정정값)', ctx: 0, p: { kind: 'known', level: 95, n: 100, xbar: 245.69, sd: 46.02 } },
  { name: '예7-10', ctx: 1, p: { kind: 'known', level: 95, n: 200, xbar: 250, sd: 100 } },
  { name: '예7-11', ctx: 2, p: { kind: 'raw', level: 95, data: [32, 38, 42, 29, 30, 37, 33, 40, 37, 35] } },
  { name: '예7-12 (95%)', ctx: 3, p: { kind: 'unknown', level: 95, n: 40, xbar: 3.7, sd: 1.2 } },
  { name: '예7-12 (99%)', ctx: 3, p: { kind: 'unknown', level: 99, n: 40, xbar: 3.7, sd: 1.2 } },
  { name: '과제 7-17', ctx: 4, p: { kind: 'raw', level: 95, data: [30, 28, 36, 34, 32, 35, 29, 30, 33, 37, 30, 28, 33, 34, 28, 36] } },
];

function smRandP(kind) {
  const c = SM_CTX[prRand(0, SM_CTX.length - 1)], level = smPick(SM_LEVELS);
  const mu = smUni(c.mu[0], c.mu[1]), sd = smUni(c.sd[0], c.sd[1]);
  const p = { kind, level };
  if (kind === 'known' || kind === 'unknown') {
    p.n = kind === 'known' ? (Math.random() < 0.5 ? smPick([16, 25, 36, 49, 64, 81, 100, 121, 144, 196, 225]) : prRand(9, 200))
      : (Math.random() < 0.5 ? prRand(6, 30) : prRand(31, 150));
    p.xbar = smR(mu, 2); p.sd = smR(sd, 2);
  } else if (kind === 'raw') {
    const n = prRand(6, 16);
    p.data = [];
    for (let i = 0; i < n; i++) p.data.push(smR(Math.max(c.mu[0] * 0.5, mu + sd * smNorm()), c.dp));
  } else {   // sums
    p.n = Math.random() < 0.35 ? prRand(12, 30) : prRand(31, 80);
    p.sx = smR(p.n * mu, 2);
    p.sxx = smR((p.n - 1) * sd * sd + p.sx * p.sx / p.n, 2);
  }
  return { p, ctx: SM_CTX.indexOf(c) };
}
// 중간값을 반올림해 풀어도 답(둘째 자리 반올림)이 0.0095 안에 드는가
function smStable(p, keys) {
  const ex = smSolve(p);
  if (!(ex.sd > 0) || !isFinite(ex.margin)) return false;
  return [3, 4].every(r => { const a = smSolve(p, r); return keys.every(k => Math.abs(smR(a[k], 2) - ex[k]) <= 0.0095); });
}
const SM_DIST_OPTS = [['z', 'Z (표준정규)'], ['t', 't (자유도 n − 1)']];
function smFields(kind, c) {
  const F = [];
  const num = (k, label, d) => F.push({ k, label, type: 'num', exact: c[k], show: smShow(c[k], d) });
  const dist = () => F.push({ k: 'dist', label: '쓸 분포', type: 'choice', exact: c.dist, opts: SM_DIST_OPTS, show: c.dist === 'z' ? 'Z' : `t(${c.df})` });
  if (kind === 'raw') { num('xbar', '표본평균 x̄', 4); num('sd', '표본표준편차 S', 4); }
  if (kind === 'sums') { num('xbar', '표본평균 x̄', 4); num('s2', '표본분산 S²', 4); }
  if (kind !== 'raw') dist();
  if (kind === 'known') num('se', '표준오차 σ/√n', 4);
  num('margin', '오차한계', 4);
  num('lo', '신뢰구간 하한', 2);
  num('hi', '신뢰구간 상한', 2);
  return F;
}
function smMake(exIdx) {
  let p, ctx, name = '';
  if (exIdx != null) { const e = SM_EX[exIdx % SM_EX.length]; p = JSON.parse(JSON.stringify(e.p)); ctx = e.ctx; name = e.name; }
  else {
    let kind = SM.opt.mode;
    if (kind === 'mix') kind = smPick(['known', 'unknown', 'raw', 'sums']);
    for (let tries = 0; tries < 300; tries++) {
      const g = smRandP(kind);
      p = g.p; ctx = g.ctx;
      const keys = smFields(kind, smSolve(p)).filter(f => f.type === 'num').map(f => f.k);
      if (smStable(p, keys)) break;
    }
  }
  const c = smSolve(p);
  return { mode: p.kind, p, ctx, c, fields: smFields(p.kind, c), vals: {}, marks: null, revealed: false, name };
}

// ── 화면 ──
let SM = null;
const SM_CSS = `
  .sm-given { font-size: 15px; line-height: 1.9; }
  .sm-given b { font-family: var(--mono); font-weight: 600; }
  .sm-data { font-family: var(--mono); font-size: 14px; background: var(--bg); border-radius: 10px; padding: 8px 12px; margin: 6px 0; line-height: 1.8; word-break: break-word; }
  .sm-tbl { margin: 10px 0 4px; font-size: 13px; background: var(--bg); border-radius: 10px; padding: 8px 12px; line-height: 1.9; }
  .sm-tbl b { font-family: var(--mono); font-weight: 600; }
  .sm-tbl .cap { color: var(--sub); font-size: 12px; }
  .sm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px 18px; margin-top: 12px; }
  .sm-grid .pr-num { width: 100%; text-align: left; font-family: var(--mono); }
  .sm-ch { display: flex; gap: 6px; flex-wrap: wrap; }
  .sm-ch button { border: 1px solid var(--off-line); background: var(--card); color: var(--ink); border-radius: 8px; padding: 6px 10px; font-size: 13px; cursor: pointer; font-family: inherit; }
  .sm-ch button.on { background: var(--ink); color: var(--card); border-color: var(--ink); }
  .sm-ch.ok button.on { background: var(--ok); border-color: var(--ok); }
  .sm-ch.ng button.on { background: var(--bad); border-color: var(--bad); }
  .sm-ch.ng { outline: 2px solid var(--bad-bg); border-radius: 9px; }
  .sm-steps { font-family: var(--mono); line-height: 1.9; font-size: 13px; }
  .sm-calc { font-family: var(--mono); font-size: 12.5px; background: var(--bg); border-radius: 10px; padding: 10px 12px; margin: 8px 0 4px; white-space: pre; overflow-x: auto; line-height: 1.7; }
  .sm-tip { font-size: 12px; color: var(--sub); line-height: 1.7; }
`;
function smLoadOpt() {
  const d = { mode: 'known' };
  try { const o = Object.assign(d, JSON.parse(localStorage.getItem('smOpt') || '{}')); if (!SM_MODES.some(m => m[0] === o.mode)) o.mode = 'known'; return o; } catch (e) { return d; }
}
function smSaveOpt() { try { localStorage.setItem('smOpt', JSON.stringify(SM.opt)); } catch (e) { /* 무시 */ } }
function smMount(root) {
  SM = { opt: smLoadOpt(), st: null, ex: 0 };
  root.innerHTML = `<style>${SM_CSS}</style>
    <div class="pr-card">
      <div class="pr-seg" id="sm-modes"></div>
      <div class="pr-sub" style="margin-top:8px">숫자로 쓰세요. 칸마다 정답과 0.01 이내면 맞음입니다. 신뢰수준은 90 · 95 · 99%만 나오고, 필요한 분포표 값은 문제 아래에 있습니다. 입력칸에서 Enter = 채점, 채점 뒤 Enter = 다음 문제.</div>
    </div>
    <div id="sm-main"></div>`;
  smDrawModes();
  smNext();
}
function smDrawModes() {
  document.getElementById('sm-modes').innerHTML = SM_MODES.map(([id, nm]) =>
    `<button class="${SM.opt.mode === id ? 'active' : ''}" onclick="smSetMode('${id}')">${nm}</button>`).join('');
}
function smSetMode(m) { SM.opt.mode = m; smSaveOpt(); smDrawModes(); smNext(); }
function smNext() { SM.st = smMake(null); smRender(); }
function smExample() { SM.st = smMake(SM.ex); SM.ex = (SM.ex + 1) % SM_EX.length; smRender(); }
function smKey(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (SM.st.marks || SM.st.revealed) smNext(); else smCheck(); } }
function smPickOpt(k, v) { const S = SM.st; if (S.revealed) return; S.vals[k] = v; if (S.marks) S.marks = null; smRender(); }
function smCheck() {
  const S = SM.st; S.marks = {};
  S.fields.forEach(f => { S.marks[f.k] = f.type === 'choice' ? S.vals[f.k] === f.exact : smOk(S.vals[f.k], f.exact); });
  smRender();
}
function smReveal() { const S = SM.st; S.revealed = true; S.marks = null; S.fields.forEach(f => { S.vals[f.k] = f.type === 'choice' ? f.exact : f.show; }); smRender(); }

// ── 문제 · 풀이 글 ──
function smUnit(c) { return c.unit ? ' ' + c.unit : ''; }
function smGiven(S) {
  const p = S.p, c = SM_CTX[S.ctx], u = smUnit(c), n = p.kind === 'raw' ? p.data.length : p.n;
  const what = escHtml(c.s).replace('{n}', `<b>${n}</b>`) + (c.unit ? ` (단위: ${escHtml(c.unit)})` : '');
  let body;
  if (p.kind === 'known') body = `조사: ${what}, 모집단은 정규분포<br>
    표본평균 x̄ = <b>${smNum(p.xbar)}</b>${u}, 모표준편차 σ = <b>${smNum(p.sd)}</b>${u} (알려져 있음)`;
  else if (p.kind === 'unknown') body = `조사: ${what}, 모집단은 정규분포<br>
    표본평균 x̄ = <b>${smNum(p.xbar)}</b>${u}, 표본표준편차 S = <b>${smNum(p.sd)}</b>${u} (모표준편차는 모름)`;
  else if (p.kind === 'raw') body = `조사: ${what}, 모집단은 정규분포 · σ 모름
    <div class="sm-data">${p.data.map(smNum).join(', ')}</div>`;
  else body = `조사: ${what}, 모집단은 정규분포 · σ 모름 · 원자료 대신 합만 주어짐<br>
    Σx = <b>${smNum(p.sx)}</b>, Σx² = <b>${smNum(p.sxx)}</b>`;
  return `${body}<br>→ 모평균 μ의 <b>${p.level}%</b> 신뢰구간을 구하라.`;
}
function smTable(S) {
  const df = S.c.df, zr = SM_LEVELS.map(l => `z<sub>${smNum((100 - l) / 200)}</sub> = <b>${SM_Z[l]}</b>`).join(' · ');
  const tr = df <= 30 ? SM_LEVELS.map(l => `t<sub>${smNum((100 - l) / 200)}</sub>(${df}) = <b>${SM_T[l][df]}</b>`).join(' · ')
    : `자유도 ${df}: t표의 30을 넘으므로 표준정규(Z)와 같게 본다 (n > 30)`;
  return `<div class="sm-tbl"><div class="cap">분포표 값 (아래첨자 = 오른쪽 꼬리 넓이)</div>Z: ${zr}<br>t: ${tr}</div>`;
}
function smCalcBlock(lines) {
  const w = Math.max(...lines.map(l => l[0].length)) + 3;
  return `<div class="sm-calc">${lines.map(([k, note]) => escHtml(note ? k.padEnd(w) + '→ ' + note : k)).join('\n')}</div>`;
}
function smExplain(S) {
  const p = S.p, c = S.c, F4 = x => smShow(x, 4), lv = p.level, a2 = smNum((100 - lv) / 200);
  const L = [];
  const critNm = c.dist === 'z' ? `z<sub>${a2}</sub>` : `t<sub>${a2}</sub>(${c.df})`;
  if (p.kind === 'known') L.push(`σ를 알고 있음 → <b>Z</b> (n과 상관없이)`);
  else if (c.dist === 'z') L.push(`σ 모름, n = ${c.n} > 30 → S를 σ 대신 쓰고 <b>Z</b>`);
  else L.push(`σ 모름, n = ${c.n} ≤ 30 → <b>t(n − 1) = t(${c.df})</b>`);
  if (p.kind === 'raw') {
    L.push(`x̄ = Σx ÷ n = ${smNum(p.data.reduce((s, v) => s + v, 0))} ÷ ${c.n} = <b>${F4(c.xbar)}</b>`);
    L.push(`S = √(Σ(x − x̄)² ÷ (n − 1)) = <b>${F4(c.sd)}</b> (계산기 sx, S² = ${F4(c.s2)})`);
  } else if (p.kind === 'sums') {
    L.push(`x̄ = Σx ÷ n = ${smNum(p.sx)} ÷ ${c.n} = <b>${F4(c.xbar)}</b>`);
    L.push(`S² = (Σx² − (Σx)² ÷ n) ÷ (n − 1) = (${smNum(p.sxx)} − ${smNum(p.sx)}² ÷ ${c.n}) ÷ ${c.df} = <b>${F4(c.s2)}</b> (S = ${F4(c.sd)})`);
  }
  L.push(`${lv}% → α = ${smNum((100 - lv) / 100)}, α/2 = ${a2} → 표에서 ${critNm} = <b>${c.crit}</b>`);
  const sdNm = p.kind === 'known' ? 'σ' : 'S';
  L.push(`표준오차 = ${sdNm} ÷ √n = ${F4(c.sd)} ÷ √${c.n} = <b>${F4(c.se)}</b>`);
  L.push(`오차한계 = ${c.crit} × ${F4(c.se)} = <b>${F4(c.margin)}</b>`);
  L.push(`신뢰구간 = (${F4(c.xbar)} − ${F4(c.margin)}, ${F4(c.xbar)} + ${F4(c.margin)}) = <b>(${smShow(c.lo, 2)}, ${smShow(c.hi, 2)})</b>`);
  let lines;
  if (p.kind === 'raw') lines = [
    [`MODE 3 1 → 자료 ${c.n}개 입력(값 = 값 = …) → AC`, ''],
    ['[n] =', `${c.n} 확인`], ['[x̄] =', F4(c.xbar)], ['[sx] =', F4(c.sd)],
    [`${c.crit} × [sx] ÷ √(${c.n}) =`, `A     [오차한계 ${F4(c.margin)}]`],
    ['[x̄] − ALPHA A =', `하한 ${smShow(c.lo, 2)}`], ['[x̄] + ALPHA A =', `상한 ${smShow(c.hi, 2)}`]];
  else if (p.kind === 'sums') lines = [
    [`${smNum(p.sx)} ÷ ${c.n} =`, `A     [x̄ = ${F4(c.xbar)}]`],
    [`(${smNum(p.sxx)} − ${smNum(p.sx)}² ÷ ${c.n}) ÷ ${c.df} =`, `B     [S² = ${F4(c.s2)}]`],
    [`${c.crit} × √(ALPHA B) ÷ √(${c.n}) =`, `C     [오차한계 ${F4(c.margin)}]`],
    ['ALPHA A − ALPHA C =', `하한 ${smShow(c.lo, 2)}`], ['ALPHA A + ALPHA C =', `상한 ${smShow(c.hi, 2)}`]];
  else lines = [
    [`${smNum(p.sd)} ÷ √(${c.n}) =`, `A     [표준오차 ${F4(c.se)}]`],
    [`${c.crit} × ALPHA A =`, `B     [오차한계 ${F4(c.margin)}]`],
    [`${smNum(p.xbar)} − ALPHA B =`, `하한 ${smShow(c.lo, 2)}`], [`${smNum(p.xbar)} + ALPHA B =`, `상한 ${smShow(c.hi, 2)}`]];
  return `<div class="sm-steps">${L.map((x, i) => `(${i + 1}) ${x}`).join('<br>')}</div>
    <div style="margin-top:10px"><b>계산기 입력 (fx-570ES PLUS)</b></div>${smCalcBlock(lines)}
    <div class="sm-tip">→ A 는 결과가 보일 때 SHIFT RCL (−) 로 A에 저장(B = SHIFT RCL °'", C = SHIFT RCL hyp), 식 안의 A 는 ALPHA (−).
    [n] [x̄] [sx] 는 STAT 모드(MODE 3 1)에서 SHIFT 1 → Var. 표본표준편차 S는 σx 가 아니라 <b>sx</b>. t · χ² 분포는 계산기에 없으니 표 값을 그대로 넣는다.</div>`;
}
function smRender() {
  const S = SM.st, F = S.fields, done = S.marks || S.revealed, title = SM_MODES.find(m => m[0] === S.mode)[1];
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f.k]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답</div>`;
  }
  const inp = f => {
    const mk = S.marks && f.k in S.marks ? (S.marks[f.k] ? ' ok' : ' ng') : '';
    if (f.type === 'choice') return `<div class="pr-f">${f.label}<div class="sm-ch${mk}">${f.opts.map(([id, nm]) =>
      `<button class="${S.vals[f.k] === id ? 'on' : ''}" onclick="smPickOpt('${f.k}', '${id}')">${escHtml(nm)}</button>`).join('')}</div></div>`;
    return `<label class="pr-f">${f.label}<input class="pr-num${mk}" value="${escHtml(S.vals[f.k] == null ? '' : S.vals[f.k])}" spellcheck="false" autocomplete="off" inputmode="decimal"
      oninput="SM.st.vals['${f.k}'] = this.value" onkeydown="smKey(event)"></label>`;
  };
  document.getElementById('sm-main').innerHTML = `<div class="pr-card">
    <h3 class="pr-h">📏 모평균 구간추정 · ${title}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    <div class="sm-given">${smGiven(S)}</div>
    ${smTable(S)}
    <div class="sm-grid">${F.map(inp).join('')}</div>
    ${summary}
    <div class="pr-actions">
      <button class="pr-btn" onclick="smCheck()">채점하기</button>
      <button class="pr-btn ghost" onclick="smReveal()">정답 보기</button>
      <button class="pr-btn" onclick="smNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="smExample()">강의 예제</button></div>
    ${done ? `<div class="pr-answer"><b>풀이</b>${smExplain(S)}</div>` : ''}</div>`;
}

registerPractice({
  id: 'statsmeanci', subject: '확률및통계', exams: ['기말고사'], icon: '📏', title: '모평균 구간추정 연습',
  desc: '모평균 μ의 90 · 95 · 99% 신뢰구간을 숫자를 바꿔 가며 연습하세요 — σ 앎(Z), σ 모름(n ≤ 30 이면 t, n > 30 이면 Z), 원자료로 x̄ · S 구하기, Σx · Σx² 로 주는 문제. 틀리면 풀이와 fx-570ES PLUS 입력 순서를 보여 줍니다 (강의 7장 p.36~42)',
  mount: smMount,
  onEnter(e) { if (SM && SM.st && (SM.st.marks || SM.st.revealed)) { e.preventDefault(); smNext(); } },
});
