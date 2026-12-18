// 신호 인코딩 플러그인(9_신호_인코딩.js) 계산 검사 — tools/cn-calc.js · B1 fg-check.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 참조 구현과 비교)
//  참조 구현은 플러그인과 다른 방식으로 푼다:
//   PCM   — 레벨 선을 δ 씩 더해 늘어놓고, 표본 이하인 가장 큰 선을 앞에서부터 찾는다
//   맨체스터 — 반 비트마다 클락(앞 1 · 뒤 0) XOR 데이터 (p.19)
//   FM · PM — m(t) 를 0.001초 간격으로 재서 값이 가장 큰 · 작은 곳(FM), 차분 기울기가 가장 큰 · 작은 곳(PM)을 찾아 보기 id 로 옮긴다
//   계산 — 문제 종류마다 식을 따로 적어 비교
//  사용: node tools/cn-encoding-check.js [무작위 횟수=4000]      (플러그인 경로 바꾸기: ENC_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm --name enc-check -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-encoding-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PLUGIN = process.env.ENC_PLUGIN ? path.resolve(process.env.ENC_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '9_신호_인코딩.js');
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
    return JSON.parse(vm.runInContext(`(function () { var r = ${fn}.apply(null, JSON.parse(__x)); return r === undefined ? 'null' : JSON.stringify(r); })()`, ctx, { timeout: 4000 }));
  };
  const get = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  return { call, get };
}

let fail = 0, pass = 0; const seen = {};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const seq = (a, b) => eq([...a].sort(), [...b].sort());
function ok(name, v, info) { if (v) pass++; else { fail++; if (!seen[name] || seen[name]++ < 3) { seen[name] = seen[name] || 1; console.log('실패 · ' + name + (info ? ' · ' + info : '')); } } }
const E = loadEngine();
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[rnd(0, a.length - 1)];

// 1) 등록 정보
const reg = E.get('__reg && { id: __reg.id, subject: __reg.subject, exams: __reg.exams, title: __reg.title }');
ok('registerPractice: id encoding · 컴퓨터네트워크 · 기말고사', reg && reg.id === 'encoding' && reg.subject === '컴퓨터네트워크' && eq(reg.exams, ['기말고사']), JSON.stringify(reg));
const views = E.get('ENC_VIEWS').map(v => v[0]);
ok('탭 5개: pcm · man · angle · digital · trap', eq(views, ['pcm', 'man', 'angle', 'digital', 'trap']), views.join());

// ══════════ PCM ══════════
const M = x => Math.round(x * 1000);
function refPcm(min, max, n, v) {
  const L = 2 ** n, step = (M(max) - M(min)) / L, lines = [];
  for (let k = 0, at = M(min); k < L; k++, at += step) lines.push(at);
  let k = 0;
  for (let i = 0; i < L; i++) if (lines[i] <= M(v)) k = i;
  return { k, level: lines[k] / 1000, code: k.toString(2).padStart(n, '0'), delta: step / 1000 };
}
// 고정: 기출 · 수업 예제
const fixed = [
  ['2018-7 −5~+5 3비트', -5, 5, 3, [-3.72, 4.76], ['001', '111'], 1.25, [-3.75, 3.75]],
  ['2020-6 −16~+16 4비트', -16, 16, 4, [-13.72, 4.76], ['0001', '1010'], 2, [-14, 4]],
  ['p.49 예제 1 (n=3, D=10)', 0, 10, 3, [4.3, 8.0, 9.5, 7.7, 4.3, 1.4, 0.5, 1.3, 2.8], '011 110 111 110 011 001 000 001 010'.split(' '), 1.25, null],
  ['p.52 예제 2 (n=2, D=10)', 0, 10, 2, [4.3, 8.0, 9.5, 7.7, 4.3, 1.4, 0.5, 1.3, 2.8], '01 11 11 11 01 00 00 00 01'.split(' '), 2.5, null],
];
for (const [nm, mn, mx, n, vs, codes, d, lvls] of fixed) {
  const got = vs.map(v => E.call('encPcmSample', v, mn, mx, n));
  ok(nm + ' 부호', eq(got.map(g => g.code), codes), got.map(g => g.code).join(' '));
  ok(nm + ' δ', E.call('encPcm', mn, mx, n).delta === d);
  if (lvls) ok(nm + ' 레벨 값', eq(got.map(g => g.level), lvls), got.map(g => g.level).join(' '));
  vs.forEach((v, i) => ok(`${nm} 채점: ${v} → ${codes[i]} 정답`, E.call('encPcmCheck', 'code', codes[i], { min: mn, max: mx, n, v }).ok));
}
// p.52: 반올림이면 4.3 → 10 (오답) — 내림이 근거
ok('p.52 4.3 을 반올림한 10 → 반올림 안내', /반올림/.test(E.call('encPcmCheck', 'code', '10', { min: 0, max: 10, n: 2, v: 4.3 }).why));
// 무작위: 참조와 비교 (생성기 문제 + 아무 범위)
let pcmN = 0;
for (let t = 0; t < N; t++) {
  const c = E.call('encNewPcm', { range: pick(['signed', 'zero']), bits: pick(['exam', 'mix']) });
  const P = E.call('encPcm', c.min, c.max, c.n);
  ok('생성기: δ 가 1/1000 단위로 끝남', Number.isInteger(M(P.delta)) && M(P.delta) * 2 ** c.n === M(c.max) - M(c.min), JSON.stringify(c));
  ok('생성기: 표본 2~3개, 범위 안(최댓값 · 레벨 선 위 아님), 소수 둘째 자리', c.vs.length >= 2 && c.vs.length <= 3 && c.vs.every(v => M(v) > M(c.min) && M(v) < M(c.max) && (M(v) - M(c.min)) % M(P.delta) !== 0 && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9), JSON.stringify(c));
  for (const v of c.vs) {
    const a = E.call('encPcmSample', v, c.min, c.max, c.n), r = refPcm(c.min, c.max, c.n, v);
    ok('PCM 참조 비교', a.k === r.k && a.code === r.code && M(a.level) === M(r.level), JSON.stringify([c, v, a, r]));
    pcmN++;
  }
  // 아무 범위 · 아무 표본
  const n = rnd(1, 6), d = pick([0.5, 1, 1.25, 2, 2.5, 4, 5, 0.25]), D = d * 2 ** n, mn = pick([0, -D / 2, -D / 4, 3]), mx = mn + D;
  const v = Math.round((mn + Math.random() * D * 0.9999) * 100) / 100;
  if (M(v) < M(mx) && M(v) >= M(mn)) {
    const a = E.call('encPcmSample', v, mn, mx, n), r = refPcm(mn, mx, n, v);
    ok('PCM 참조 비교(아무 범위)', a.k === r.k && a.code === r.code && M(a.level) === M(r.level), JSON.stringify([mn, mx, n, v, a, r])); pcmN++;
  }
}
// 실수 안내
const c18 = { min: -5, max: 5, n: 3 };
const why = (f, raw, c) => E.call('encPcmCheck', f, raw, c).why;
ok('δ: 10/7 (2ⁿ−1) → 2ⁿ 안내', /2ⁿ − 1/.test(why('delta', '1.43', c18)));
ok('δ: 5/8 (반쪽 범위) → 전체 범위 안내', /전체 범위/.test(why('delta', '0.625', c18)));
ok('δ: 8/10 (거꾸로) → 거꾸로 안내', /거꾸로/.test(why('delta', '0.8', c18)));
ok('δ: 10/3 (n 으로 나눔) → 2ⁿ 안내', /레벨 수 2ⁿ/.test(why('delta', '3.33', c18)));
ok('δ: 1,25 쉼표 아닌 1.250 도 정답', E.call('encPcmCheck', 'delta', '1.250', c18).ok);
const c1 = Object.assign({ v: -3.72 }, c18), c2 = Object.assign({ v: 4.76 }, c18);
ok('부호: 1 (자릿수 모자람) → 0 채움 안내', /앞에 0/.test(why('code', '1', c1)));
ok('부호: 7 (10진수) → 2진수 안내', /10진수/.test(why('code', '7', c2)));
ok('부호: 반올림 → 반올림 안내 (−3.10 은 001, 반올림하면 010)', /반올림/.test(why('code', '010', Object.assign({ v: -3.1 }, c18))) && E.call('encPcmSample', -3.1, -5, 5, 3).code === '001');
ok('부호: 최솟값 안 뺌 (2.6 → ⌊2.6/1.25⌋ = 2 = 010) → 최솟값부터 안내', /가장 작은 값/.test(why('code', '010', Object.assign({ v: 2.6 }, c18))));
ok('레벨: 표본 값 그대로 → 내림 안내', /표본 값 그대로/.test(why('level', '-3.72', c1)));
ok('레벨: 부호를 적음 → 레벨 값 칸 안내', /부호\(2진수\)/.test(why('level', '001', c1)));
ok('레벨: −3.75 정답 · 유니코드 빼기 −3.75 도', E.call('encPcmCheck', 'level', '−3.75', c1).ok && E.call('encPcmCheck', 'level', '-3.750', c1).ok);
ok('레벨: 위 레벨 −2.5 → 반올림 또는 위 레벨 안내', /반올림|위 레벨/.test(why('level', '-2.5', c1)));

// ══════════ 맨체스터 ══════════
const refMan = bits => [...bits].flatMap(b => [1 ^ +b, 0 ^ +b]);
ok('p.20 101001 → LH HL LH HL HL LH (그림 판독)', E.call('encHalvesStr', E.call('encManHalves', '101001'), 6) === 'LH HL LH HL HL LH');
for (let t = 0; t < N; t++) {
  const bits = E.call('encNewBits');
  ok('생성기: 6~8비트, 0 과 1 섞임', /^[01]{6,8}$/.test(bits) && /0/.test(bits) && /1/.test(bits), bits);
  const h = E.call('encManHalves', bits);
  ok('맨체스터 = 클락 XOR 데이터 (참조)', eq(h, refMan(bits)), bits);
  ok('되읽기', E.call('encManDecode', h) === bits);
  ok('글자로 다시 읽기(H/L 문자열 ↔ 반 비트)', eq(E.call('encParseHalves', E.call('encHalvesStr', h, bits.length)).h, h));
  ok('그리기 채점: 정답', E.call('encManCheckDraw', bits, h).ok);
  const inv = h.map(x => 1 - x), r = E.call('encManCheckDraw', bits, inv);
  ok('그리기 채점: 전부 반대 → 반대 안내', !r.ok && /전부 반대/.test(r.why));
  const flat = h.slice(); flat[1] = flat[0]; const r2 = E.call('encManCheckDraw', bits, flat);
  ok('그리기 채점: HH/LL → 중간 전이 안내 · 그 비트만 틀림', !r2.ok && /전이/.test(r2.why) && r2.bitOk.filter(x => !x).length === 1 && r2.bitOk[0] === false);
  const rr = E.call('encManCheckRead', bits, [...bits].map(b => 1 - b).join(''));
  ok('읽기 채점: 반대로 읽음 → 안내', !rr.ok && /반대로/.test(rr.why));
}
ok('글자: ㅣㅗ (한글 자판 L H) = LH', eq(E.call('encParseHalves', 'ㅣㅗ').h, [0, 1]));
ok('글자: ㅚ (한글 자판 H 다음 L 이 합쳐짐) = HL', eq(E.call('encParseHalves', 'ㅚ').h, [1, 0]));
ok('글자: 01 10 → [0,1,1,0], 모르는 글자 표시', eq(E.call('encParseHalves', '01 10').h, [0, 1, 1, 0]) && E.call('encParseHalves', 'LX').bad);

// ══════════ FM · PM ══════════
// 1/1000초 정수 격자로 따로 푼다 (오른쪽 연속 값, 꺾이는 곳은 왼쪽 극한도 따로 잰다)
function refAngle(segs) {
  const Tm = segs[segs.length - 1].t1 * 1000, knotMs = new Set([0].concat(segs.map(s => s.t1 * 1000)));
  const segAt = ms => segs.findIndex(s => ms >= s.t0 * 1000 && ms < s.t1 * 1000);
  const mR = ms => { const i = segAt(ms); if (i < 0) return segs[segs.length - 1].b; const s = segs[i]; return s.a + (s.b - s.a) * (ms - s.t0 * 1000) / ((s.t1 - s.t0) * 1000); };
  const mL = ms => { const s = segs.find(x => x.t1 * 1000 === ms); return s ? s.b : mR(ms); };
  const isJump = ms => ms > 0 && ms < Tm && Math.abs(mL(ms) - mR(ms)) > 1e-9;
  const samples = [];
  for (let ms = 0; ms <= Tm; ms++) {
    const k = ms / 1000;
    if (knotMs.has(ms)) {
      if (isJump(ms)) samples.push([mL(ms), `p${k}-`], [mR(ms), `p${k}+`]);
      else samples.push([ms === Tm ? mL(ms) : mR(ms), 'p' + k]);
    } else samples.push([mR(ms), 's' + segAt(ms)]);
  }
  const hi = Math.max(...samples.map(x => x[0])), lo = Math.min(...samples.map(x => x[0]));
  const fmHi = [...new Set(samples.filter(x => x[0] > hi - 1e-9).map(x => x[1]))];
  const fmLo = [...new Set(samples.filter(x => x[0] < lo + 1e-9).map(x => x[1]))];
  const ds = [];
  for (let ms = 0; ms < Tm; ms++) ds.push([(mR(ms + 1) - mR(ms)) * 1000, isJump(ms + 1) ? 'p' + (ms + 1) / 1000 : 's' + segAt(ms)]);
  const dmx = Math.max(...ds.map(x => x[0])), dmn = Math.min(...ds.map(x => x[0]));
  const pmHi = [...new Set(ds.filter(x => x[0] > dmx - 1e-6).map(x => x[1]))];
  const pmLo = [...new Set(ds.filter(x => x[0] < dmn + 1e-6).map(x => x[1]))];
  return { fmHi, fmLo, pmHi, pmLo };
}
const ex24 = E.get('ENC_EXAMPLES.angleExam.segs'), a24 = E.call('encAngleAnswer', ex24);
ok('2024-6: FM 고 = 1초 직전, 저 = 1초 직후 (정답 대조표)', eq(a24.fmHi, ['p1-']) && eq(a24.fmLo, ['p1+']), JSON.stringify(a24));
ok('2024-6: PM 고 = 0~1 · 1~2 구간 전체, 저 = 1초 (뚝 떨어지는 순간)', seq(a24.pmHi, ['s0', 's1']) && eq(a24.pmLo, ['p1']), JSON.stringify(a24));
ok('2024-6: 참조와 같음', (() => { const r = refAngle(ex24); return seq(r.fmHi, a24.fmHi) && seq(r.fmLo, a24.fmLo) && seq(r.pmHi, a24.pmHi) && seq(r.pmLo, a24.pmLo); })(), JSON.stringify(refAngle(ex24)));
const ROWS = ['fmHi', 'fmLo', 'pmHi', 'pmLo'];
ok('2024-6 채점: FM 고에 PM 답 → FM 은 값 안내', /FM 은 기울기가 아니라/.test(E.call('encAngleCheck', 'fmHi', ['s0', 's1'], a24).why));
ok('2024-6 채점: PM 고에 FM 답 → PM 은 기울기 안내', /PM 은 m\(t\) 값이 아니라/.test(E.call('encAngleCheck', 'pmHi', ['p1-'], a24).why));
ok('2024-6 채점: PM 고에 0~1 만 → 모두 고르기 안내', /모두/.test(E.call('encAngleCheck', 'pmHi', ['s0'], a24).why));
ok('2024-6 채점: FM 고에 점프 순간 → 직전/직후 안내', /직전 또는 직후/.test(E.call('encAngleCheck', 'fmHi', ['p1'], a24).why));
ok('2024-6 채점: PM 저에 구간 → 뚝 떨어지는 순간 안내', /떨어지는 순간/.test(E.call('encAngleCheck', 'pmLo', ['s1'], a24).why));
ok('2024-6 채점: FM 고 · 저 바꿈 → 고 · 저 안내', /고 · 저가 바뀌었/.test(E.call('encAngleCheck', 'fmHi', ['p1+'], a24).why));
let angN = 0;
for (let t = 0; t < Math.max(600, N / 4); t++) {
  const g = E.call('encNewAngle'), segs = g.segs, ans = E.call('encAngleAnswer', segs), opts = E.call('encAngleOptions', segs).map(o => o.id), r = refAngle(segs);
  const jumps = E.call('encJumps', segs);
  ok('생성기: 0 ~ T 초(2~4), 이어진 구간, 값 −1 ~ 1 의 0.5 단위', segs[0].t0 === 0 && g.T === segs[segs.length - 1].t1 && g.T >= 2 && g.T <= 4 && segs.every((s, i) => !i || s.t0 === segs[i - 1].t1) && segs.every(s => [s.a, s.b].every(v => Math.abs(v) <= 1 && Number.isInteger(v * 2))), JSON.stringify(segs));
  ok('생성기: 점프 0~2개, 같은 쪽(솟음 · 떨어짐) 점프는 하나씩만', jumps.length <= 2 && jumps.filter(j => j.d > 0).length <= 1 && jumps.filter(j => j.d < 0).length <= 1, JSON.stringify(segs));
  ok('생성기: 최대 · 최소가 평평한 구간이 아님', !segs.some(s => s.a === s.b && (s.a === Math.max(...segs.flatMap(x => [x.a, x.b])) || s.a === Math.min(...segs.flatMap(x => [x.a, x.b])))), JSON.stringify(segs));
  ok('정답이 모두 보기 안에', ROWS.every(k => ans[k].length && ans[k].every(id => opts.includes(id))), JSON.stringify([segs, ans, opts]));
  ok('FM · PM 정답 = 참조(촘촘 재기)', ROWS.every(k => seq(ans[k], r[k])), JSON.stringify([segs, ans, r]));
  ok('정답을 고르면 채점 정답', ROWS.every(k => E.call('encAngleCheck', k, ans[k], ans).ok));
  angN++;
}

// ══════════ 계산 ══════════
const refCalc = (kind, p) => {
  const lg = x => Math.log(x) / Math.LN2;
  switch (kind) {
    case 'log': return [lg(p.S)];
    case 'pow': return [Math.pow(2, p.L)];
    case 'qam': return [p.a * p.ph, lg(p.a * p.ph)];
    case 'rate': return [p.B * lg(p.S)];
    case 'rev': return [lg(p.S), p.S];
    case 'angle': return [p.deg / 360, p.deg / p.sec / 360];
    case 'nyq': return [p.hi * 2];
    case 'psk': return [360 / p.n];
    case 'pcmL': return [Math.pow(2, p.n)];
  }
};
ok('p.63 예: 5초 · 5400° → 15주기 · 3Hz', eq(E.call('encCalcMake', 'angle', { sec: 5, deg: 5400 }).fields.map(f => f.ans), [15, 3]));
ok('p.35 예: 8-QAM, Baud 8 → 24 bps', E.call('encCalcMake', 'rate', { S: 8, B: 8 }).fields[0].ans === 24);
ok('p.41 예: 20 ~ 4000Hz → 8000번', E.call('encCalcMake', 'nyq', { lo: 20, hi: 4000 }).fields[0].ans === 8000);
ok('p.35: 진폭 2 × 위상 4 → 8가지 · 3비트', eq(E.call('encCalcMake', 'qam', { a: 2, ph: 4 }).fields.map(f => f.ans), [8, 3]));
const kinds = new Set();
for (let t = 0; t < N; t++) {
  const q = E.call('encNewCalc'), made = E.call('encCalcMake', q.kind, q.p), want = refCalc(q.kind, q.p);
  kinds.add(q.kind);
  ok('계산 정답 = 참조 식', eq(made.fields.map(f => f.ans), want), JSON.stringify([q, made.fields]));
  ok('계산 정답이 깔끔한 수(소수 둘째 자리 안)', want.every(x => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9), JSON.stringify(q));
  made.fields.forEach(f => ok('정답을 적으면 정답', E.call('encCalcCheck', q.kind, f.k, String(f.ans), q.p).ok));
}
ok('계산 9종류가 모두 나옴', kinds.size === 9, [...kinds].join());
const cw = (kind, k, raw, p) => E.call('encCalcCheck', kind, k, raw, p).why;
ok('계산 안내: L = S/2', /log₂S/.test(cw('log', 'a', '8', { S: 16 })));
ok('계산 안내: Bit rate = Baud × S', /비트 수 log₂/.test(cw('rate', 'a', '64', { S: 8, B: 8 })));
ok('계산 안내: 각도 ÷ 360 에서 멈춤', /주기 신호 수예요/.test(cw('angle', 'b', '15', { sec: 5, deg: 5400 })));
ok('계산 안내: 나이퀴스트 = 최고 주파수', /두 배/.test(cw('nyq', 'a', '4000', { lo: 20, hi: 4000 })));
ok('계산 안내: QAM 진폭 + 위상', /곱해요/.test(cw('qam', 'a', '6', { a: 2, ph: 4 })));
ok('계산 안내: PCM 2n', /2ⁿ/.test(cw('pcmL', 'a', '16', { n: 8 })));

// ══════════ 디지털 변조 파형 ══════════
const qam = ['000', '001', '010', '011', '100', '101', '110', '111'].map(b => E.call('encQamSym', b));
ok('8-QAM: 8가지 모두 다름, 진폭 2 × 위상 4 (p.35)', new Set(qam.map(s => s.a + '/' + s.p)).size === 8 && new Set(qam.map(s => s.a)).size === 2 && new Set(qam.map(s => s.p)).size === 4 && qam.every(s => s.f === qam[0].f));
const sy = k => ['0', '1'].map(b => E.get(`(function(){ return ENC_DIG.${k}.sym('${b}'); })()`));
const diff = ([x, y]) => ['a', 'f', 'p'].filter(z => x[z] !== y[z]);
ok('ASK 는 진폭만 다름 (p.26)', eq(diff(sy('ASK')), ['a']));
ok('FSK 는 주파수만 다름 (p.29)', eq(diff(sy('FSK')), ['f']));
ok('PSK 는 위상만 다름 (p.31)', eq(diff(sy('PSK')), ['p']));

// ══════════ OX ══════════
const ox = E.get('ENC_OX'), extra = E.get('ENC_OX_EXTRA');
ok('OX 30개 이상 · 모두 쪽 번호 · 정답 O/X 섞임', ox.length >= 30 && ox.every(x => /p\.\d/.test(x.p) && typeof x.a === 'boolean') && ox.some(x => x.a) && ox.some(x => !x.a), ox.length);
ok('OX 에 범위 밖 말(숨은 단말 · 숨겨진) 없음', !ox.some(x => /숨은|숨겨진/.test(x.q + x.why)));
ok('ENC_EXTRA 켜짐 → 보충 문항도 나옴(칩 표시)', E.get('ENC_EXTRA') === true && E.get('encOxList().length') === ox.length + extra.length && extra.every(x => x.extra === true));
ok('보충 문항은 "슬라이드 밖" 표시', extra.every(x => /슬라이드 밖/.test(x.p)));
ok('OX 문장에 "에러가 증가" 같은 슬라이드 밖 문장 없음', !ox.some(x => /에러|오류 확률|잡음/.test(x.q)));

console.log(`\nPCM 비교 ${pcmN}건 · FM/PM 무작위 ${angN}건 · 계산 ${N}건 · 맨체스터 ${N}건`);
console.log(fail ? `실패 ${fail}건 (통과 ${pass}건)` : `모두 통과 — ${pass}건`);
process.exit(fail ? 1 : 0);
