// 운영체제 RAID 계산 검증: 사용 가능 용량 · 저장 효율 · 고장 허용 디스크 수 · 읽기/쓰기 속도 배수의 정답을 계산한다. (문제의 정답 · 해설 숫자를 확인할 때 쓴다)
//  계산은 실행기 플러그인 엔진(플러그인/운영체제/8_RAID.js)으로 하고, 이 파일의 독립 구현(참조)으로 한 번 더 계산해 둘이 다르면 ⚠️ 로 알린다.
//  참조 구현은 용량을 "디스크 수 − 중복 디스크 수"(RAID 2 는 해밍 부등식 2^m ≥ d + m + 1)로, 고장 허용을 고장 디스크 조합 전수 검사로 구한다.
//  기준은 강의 12장(RAID) — 강의와 교과서가 다른 부분은 플러그인 머리 주석 참고.
//
//  한 레벨   node tools/os-raid-calc.js raid 5 4 2TB              RAID 5, 디스크 4개, 디스크 하나 2TB
//            node tools/os-raid-calc.js raid 50 6 1TB --groups 2  중첩(50 · 60)은 그룹 수(생략하면 2)
//            레벨 = 0 1 2 3 4 5 6 10 01 50 60. 출력: 용량 · 효율 · 고장 허용(최소 · 최대) · 읽기 · 쓰기, 배치 그림
//  전체 비교 node tools/os-raid-calc.js raid all 6 1TB             가능한 모든 레벨을 표로 (50 · 60 은 --groups, 기본 2)
//  최소 개수 node tools/os-raid-calc.js min 6 10TB 2TB [--groups 2]   용량 10TB 이상 만드는 최소 디스크 수
//  레벨 고르기 node tools/os-raid-calc.js pick 6 1TB 4TB [--tol 2]   디스크 6개 · 1TB 로 용량 4TB 이상 · 고장 2개 보장되는 레벨(0 1 5 6 10 50 60)
//            크기 = 2TB · 2T · 500GB · 500G (단위 없으면 TB). 1TB = 1000GB
//  자체 검사 node tools/os-raid-calc.js --self-test [횟수]   강의 예제 값 · 강의 배치 그림 · 입력 해석 고정 검사 + 엔진과 참조 구현을 모든 구성(디스크 2~16개)
//            · 무작위 입력으로 비교 + 가짜 DOM 으로 화면(mount · 채점 · 정답 보기 · 모드 전환) 그리기 점검
//            (pre-commit 훅이 플러그인/운영체제/8_ 이나 이 파일을 고친 커밋에서 실행)
//
//  엔진 파일 위치를 바꿔 시험할 때: RAID_PLUGIN=경로 node tools/os-raid-calc.js …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const PLUGIN = process.env.RAID_PLUGIN ? path.resolve(process.env.RAID_PLUGIN) : path.join(ROOT, '플러그인', '운영체제', '8_RAID.js');
const LEVELS = ['0', '1', '2', '3', '4', '5', '6', '10', '01', '50', '60'];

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
    calc: (lv, n, s, g) => call('rdCalc', lv, n, s, g == null ? undefined : g),
    check: (lv, n, g) => call('rdCheck', lv, n, g == null ? undefined : g),
    layout: (lv, n, g, rows) => call('rdLayout', lv, n, g == null ? undefined : g, rows),
    minDisks: (lv, need, s, g) => call('rdMinDisks', lv, need, s, g == null ? undefined : g),
    pick: (n, s, need, tol) => call('rdPickLevels', n, s, need, tol),
    examples: () => JSON.parse(vm.runInContext('JSON.stringify(RD_EXAMPLES)', ctx)),
    registered: () => JSON.parse(vm.runInContext('JSON.stringify({ id: __reg.id, subject: __reg.subject, exams: __reg.exams })', ctx)),
  };
}

// ── 참조 구현 (엔진과 따로 작성) ──
const MIN = { 0: 2, 1: 2, 2: 3, 3: 3, 4: 3, 5: 3, 6: 4, 10: 4, '01': 4, 50: 6, 60: 8 };
function refValid(lv, n, g) {
  if (!(n >= MIN[lv])) return false;
  if (lv === '2') { let p = 1; while (p < n + 1) p *= 2; return p === n + 1; }
  if (lv === '10' || lv === '01') return n % 2 === 0;
  if (lv === '50' || lv === '60') return g >= 2 && n % g === 0 && n / g >= (lv === '50' ? 3 : 4);
  return true;
}
// 데이터 디스크 수 = 전체 − 중복(미러 복제본 · 패리티 · ECC)
function refData(lv, n, g) {
  switch (lv) {
    case '0': return n;
    case '1': return n - (n - 1);                    // 하나만 원본, 나머지는 복제
    case '2': { let m = 1; while (2 ** m < n + 1) m++; return n - m; }   // 해밍: 2^m ≥ d + m + 1 을 만족하는 가장 작은 m
    case '3': case '4': case '5': return n - 1;
    case '6': return n - 2;
    case '10': case '01': return n - n / 2;          // 2벌 미러
    case '50': return g * (n / g - 1);               // 그룹마다 패리티 1
    case '60': return g * (n / g - 2);               // 그룹마다 패리티 2
  }
  throw new Error(lv);
}
// 고장 디스크 집합 f(번호 배열)에서 데이터가 살아남는가
function refSurvive(lv, n, g, f) {
  const k = f.length;
  if (lv === '0') return k === 0;
  if (lv === '1') return k < n;
  if (lv === '2' || lv === '3' || lv === '4' || lv === '5') return k <= 1;   // RAID 2 는 강의 "1개 에러 복구 가능"
  if (lv === '6') return k <= 2;
  if (lv === '10') { const pair = new Set(); for (const d of f) { const p = Math.floor(d / 2); if (pair.has(p)) return false; pair.add(p); } return true; }
  if (lv === '01') { const h = n / 2; return !(f.some(d => d < h) && f.some(d => d >= h)); }   // 두 RAID 0 묶음이 모두 깨지면 끝
  const per = n / g, lim = lv === '50' ? 1 : 2, cnt = {};
  for (const d of f) { const gi = Math.floor(d / per); cnt[gi] = (cnt[gi] || 0) + 1; if (cnt[gi] > lim) return false; }
  return true;
}
function refTol(lv, n, g) {
  // 크기별로: 모든 조합이 살아남는가(보장) / 하나라도 살아남는가(최대)
  const all = Array(n + 1).fill(true), any = Array(n + 1).fill(false);
  for (let m = 0; m < 1 << n; m++) {
    const f = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) f.push(i);
    const ok = refSurvive(lv, n, g, f);
    if (!ok) all[f.length] = false; else any[f.length] = true;
  }
  let tol = 0; while (tol + 1 <= n && all[tol + 1]) tol++;
  let tolMax = 0; for (let k = 0; k <= n; k++) if (any[k]) tolMax = k;
  return { tol, tolMax };
}
function refSpeed(lv, n, g) {
  const d = refData(lv, n, g);
  const read = { 0: n, 1: n, 2: null, 3: d, 4: d, 5: d, 6: d, 10: n, '01': n, 50: d, 60: d }[lv];
  const write = { 0: n, 1: 1, 2: null, 3: d, 4: d, 5: d, 6: d, 10: n / 2, '01': n / 2, 50: 1, 60: 1 }[lv];
  return { read, write };
}
function ref(lv, n, s, g) {
  if (!refValid(lv, n, g)) return { ok: false };
  const data = refData(lv, n, g), t = refTol(lv, n, g), sp = refSpeed(lv, n, g);
  return { ok: true, data, cap: data * s, effPct: Math.round(data / n * 10000) / 100, tol: t.tol, tolMax: t.tolMax, read: sp.read, write: sp.write };
}

// ── 출력 도우미 ──
function parseSize(v) {
  const m = String(v || '').replace(/\s/g, '').match(/^(\d+(?:\.\d+)?)(tb|t|gb|g)?$/i);
  if (!m) throw new Error(`크기를 알 수 없습니다: ${v} (예: 2TB, 500GB)`);
  return Math.round(+m[1] * (/^g/i.test(m[2] || 't') ? 1 : 1000) * 1000) / 1000;
}
function fmt(gb) { return gb >= 1000 ? `${Math.round(gb) / 1000}TB` : `${gb}GB`; }
function opt(args, name, def) { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; }
function normLv(v) { return String(v).replace(/^raid/i, '').replace(/\+/g, ''); }   // '1+0' → '10', '0+1' → '01'
function showOne(E, lv, n, s, g) {
  const e = E.calc(lv, n, s, g), r = ref(lv, n, s, g);
  if (!e.ok) { console.log(`RAID ${lv} · 디스크 ${n}개: 구성 불가 — ${e.err}`); return r.ok ? 1 : 0; }
  console.log(`RAID ${lv} · 디스크 ${n}개${e.g ? ` · 그룹 ${e.g}개(그룹당 ${n / e.g}개)` : ''} · 디스크 하나 ${fmt(s)}`);
  console.log(`  사용 가능 용량  ${e.f.cap} = ${fmt(e.cap)}   (데이터 디스크 ${e.data}개 분량)`);
  console.log(`  저장 효율      ${e.data}/${n}${e.effNum !== e.data ? ` = ${e.effNum}/${e.effDen}` : ''} = ${e.effPct}%`);
  console.log(`  고장 허용      ${e.tol}개 (보장)${e.tolMax !== e.tol ? ` · 위치가 좋으면 최대 ${e.tolMax}개` : ''}`);
  console.log(e.read == null ? '  읽기 · 쓰기    강의 표 "Depends"' : `  읽기 ${e.read}배 [${e.f.read}] · 쓰기 ${e.write}배 [${e.f.write}]`);
  const lay = E.layout(lv, n, g, 4);
  if (lay.groups.length) console.log('  ' + lay.groups.map(x => `[${x.name}: Disk${x.from + 1}~${x.to + 1}]`).join(' '));
  lay.rows.forEach(row => console.log('  ' + row.map(c => (c.t + (c.k === 'm' ? "'" : '')).padEnd(9)).join('')));
  console.log("  (pt = 패리티 · ' = 복제본)");
  const bad = !r.ok || ['cap', 'effPct', 'tol', 'tolMax', 'read', 'write'].some(k => r[k] !== e[k]);
  if (bad) console.log(`⚠️ 참조 구현과 다릅니다: ${JSON.stringify(r)}`);
  return bad ? 1 : 0;
}
function cmdRaid(args) {
  const E = loadEngine(), lv = normLv(args[0]), n = +args[1], s = parseSize(args[2]), g = +opt(args, '--groups', 2);
  if (!args[0] || !Number.isInteger(n) || !args[2]) throw new Error('사용법: raid <레벨|all> <디스크 수> <디스크 용량> [--groups G]');
  if (lv !== 'all') return showOne(E, lv, n, s, lv === '50' || lv === '60' ? g : undefined);
  console.log(`디스크 ${n}개 · 디스크 하나 ${fmt(s)} (50 · 60 은 그룹 ${g}개)`);
  console.log('레벨    용량        효율      고장허용(보장/최대)  읽기  쓰기');
  let bad = 0;
  for (const L of LEVELS) {
    const gg = L === '50' || L === '60' ? g : undefined, e = E.calc(L, n, s, gg), r = ref(L, n, s, gg);
    if (!e.ok) { console.log(`${L.padEnd(7)} 구성 불가 — ${e.err}`); if (r.ok) bad++; continue; }
    const diff = !r.ok || ['cap', 'effPct', 'tol', 'tolMax', 'read', 'write'].some(k => r[k] !== e[k]);
    if (diff) bad++;
    console.log(`${L.padEnd(7)} ${fmt(e.cap).padEnd(11)} ${(e.effPct + '%').padEnd(9)} ${`${e.tol} / ${e.tolMax}`.padEnd(20)} ${String(e.read == null ? '-' : e.read).padEnd(5)} ${e.write == null ? '-' : e.write}${diff ? '  ⚠️ 참조와 다름' : ''}`);
  }
  return bad ? 1 : 0;
}
function cmdMin(args) {
  const E = loadEngine(), lv = normLv(args[0]), need = parseSize(args[1]), s = parseSize(args[2]), g = lv === '50' || lv === '60' ? +opt(args, '--groups', 2) : undefined;
  const n = E.minDisks(lv, need, s, g);
  let rn = null;
  for (let m = 2; m <= 64 && rn == null; m++) if (refValid(lv, m, g) && refData(lv, m, g) * s >= need) rn = m;
  if (n == null) console.log(`RAID ${lv} 로는 ${fmt(need)} 이상을 만들 수 없습니다(디스크 64개까지 확인).`);
  else console.log(`RAID ${lv}${g ? ` (그룹 ${g}개)` : ''} · 디스크 하나 ${fmt(s)} → 용량 ${fmt(need)} 이상: 최소 ${n}개 (그때 용량 ${fmt(E.calc(lv, n, s, g).cap)})`);
  if (n !== rn) { console.log(`⚠️ 참조 구현과 다릅니다: ${rn}`); return 1; }
  return 0;
}
function cmdPick(args) {
  const E = loadEngine(), n = +args[0], s = parseSize(args[1]), need = parseSize(args[2]), tol = +opt(args, '--tol', 0);
  const got = E.pick(n, s, need, tol);
  const want = ['0', '1', '5', '6', '10', '50', '60'].filter(L => { const gg = L === '50' || L === '60' ? 2 : undefined, r = ref(L, n, s, gg); return r.ok && r.cap >= need && r.tol >= tol; });
  console.log(`디스크 ${n}개 · ${fmt(s)} · 용량 ${fmt(need)} 이상 · 고장 ${tol}개 보장: ${got.length ? got.map(x => 'RAID ' + x).join(', ') : '없음'}`);
  if (got.join() !== want.join()) { console.log(`⚠️ 참조 구현과 다릅니다: ${want.join(', ')}`); return 1; }
  return 0;
}

// ── 화면 그리기 점검 (가짜 DOM) ──
function renderSmoke() {
  const els = {}, store = {};
  const el = id => (els[id] = els[id] || { id, innerHTML: '', value: '', checked: false });
  const ctx = vm.createContext({
    console: { log() {}, warn() {} }, Math, JSON, String, Number, Array, Object, Set, Symbol,
    document: { getElementById: el }, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
    escHtml: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    prRand: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  });
  vm.runInContext('var __reg = null; function registerPractice(m) { __reg = m; }', ctx);
  vm.runInContext(fs.readFileSync(PLUGIN, 'utf8'), ctx, { filename: path.basename(PLUGIN), timeout: 2000 });
  const root = { innerHTML: '' }, problems = [];
  ctx.__root = root;
  const run = code => vm.runInContext(code, ctx, { timeout: 5000 });
  run('__reg.mount(__root)');
  if (!/rd-main/.test(root.innerHTML) || !/<style>/.test(root.innerHTML)) problems.push('mount 가 설정 카드를 그리지 않았습니다');
  let draws = 0;
  const main = () => el('rd-main').innerHTML;
  const ev = () => ({ prevented: false, preventDefault() { this.prevented = true; } });
  for (const mode of ['calc', 'min', 'pick', 'layout']) {
    for (const lv of ['any'].concat(LEVELS)) {
      run(`RD.opt.level = ${JSON.stringify(lv)}; rdSetMode(${JSON.stringify(mode)})`);
      for (let k = 0; k < 6; k++) {
        for (const step of ['rdNext()', 'rdGrade()', 'rdReveal()', 'rdExample()', 'rdReveal()']) {
          run(step); draws++;
          const h = main();
          if (!h || /undefined|NaN|\[object/.test(h)) { problems.push(`${mode}/${lv} ${step}: ${h ? h.match(/.{0,60}(undefined|NaN|\[object).{0,40}/)[0] : '빈 화면'}`); break; }
        }
        // 선택형: 번호 키 · Enter
        const e1 = ev(); ctx.__e = e1; run('__reg.onKey("c1", __e)');
        const e2 = ev(); ctx.__e = e2; run('__reg.onEnter(__e)');
      }
    }
  }
  // 입력 채점: 정답을 넣으면 모두 맞음
  run("rdSetMode('calc')");
  for (let k = 0; k < 200; k++) {
    run('rdNext(); rdFields(RD.st).forEach(function (f) { RD.st.vals[f[0]] = f[2]; }); rdGrade()');
    const bad = run('JSON.stringify(Object.keys(RD.st.marks).filter(function (k) { return !RD.st.marks[k]; }))');
    if (bad !== '[]') { problems.push(`정답 표시값으로 채점했는데 틀림: ${bad} ${run('JSON.stringify([RD.st.level, RD.st.n, RD.st.s, RD.st.g])')}`); break; }
  }
  run("rdSetMode('min')");
  for (let k = 0; k < 100; k++) {
    run('rdNext(); rdFields(RD.st).forEach(function (f) { RD.st.vals[f[0]] = f[2]; }); rdGrade()');
    if (run('Object.values(RD.st.marks).every(Boolean)') !== true) { problems.push('최소 디스크 수: 정답 표시값이 틀림으로 채점됨'); break; }
    if (run('rdMinDisks(RD.st.level, RD.st.need, RD.st.s, RD.st.g || undefined) === RD.st.n') !== true) { problems.push('최소 디스크 수 문제의 정답이 rdMinDisks 와 다름'); break; }
  }
  run("rdSetMode('pick')");
  for (let k = 0; k < 100; k++) {
    run('rdNext(); RD.st.ans.forEach(function (id) { rdToggle(id); }); rdGrade()');
    if (!/정답입니다/.test(main())) { problems.push('레벨 고르기: 정답을 모두 골랐는데 정답으로 안 나옴'); break; }
  }
  run("rdSetMode('layout')");
  for (let k = 0; k < 100; k++) {
    run('rdNext(); rdChoose(RD.st.ansIdx)');
    if (!/정답입니다/.test(main())) { problems.push('배치 그림: 정답 보기를 골랐는데 정답으로 안 나옴'); break; }
  }
  return { problems, draws };
}

function cmdSelfTest(args) {
  const N = +(args[0] || 300), E = loadEngine();
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pickA = a => a[R(0, a.length - 1)];
  let bad = 0, fixed = 0, cmp = 0;
  const expect = (what, got, want) => { fixed++; if (JSON.stringify(got) !== JSON.stringify(want)) { if (bad++ < 20) console.log(`⚠️ ${what}\n  기대 ${JSON.stringify(want)}\n  실제 ${JSON.stringify(got)}`); } };
  const same = (lv, n, s, g) => {
    cmp++;
    const e = E.calc(lv, n, s, g), r = ref(lv, n, s, g);
    if (e.ok !== r.ok || (e.ok && ['data', 'cap', 'effPct', 'tol', 'tolMax', 'read', 'write'].some(k => e[k] !== r[k]))) {
      if (bad++ < 20) console.log(`⚠️ RAID ${lv} n=${n} s=${s} g=${g}\n  엔진 ${JSON.stringify(e.ok ? [e.data, e.cap, e.effPct, e.tol, e.tolMax, e.read, e.write] : e.err)}\n  참조 ${JSON.stringify(r.ok ? [r.data, r.cap, r.effPct, r.tol, r.tolMax, r.read, r.write] : '구성 불가')}`);
      return;
    }
    if (!e.ok) return;
    // 효율 분수 = 약분한 data/n
    if (e.effNum * n !== e.data * e.effDen) { if (bad++ < 20) console.log(`⚠️ 효율 분수 RAID ${lv} n=${n}: ${e.effNum}/${e.effDen}`); }
    // 배치 그림과 계산이 맞는가: 줄마다 n 칸, 데이터 칸 수 = data, 데이터 이름 중복 없음(복제본 제외), 복제본은 같은 줄 데이터와 같은 이름
    const lay = E.layout(lv, n, g, 4), names = new Set();
    lay.rows.forEach((row, ri) => {
      const d = row.filter(c => c.k === 'd'), m = row.filter(c => c.k === 'm');
      const okRow = row.length === n && d.length === e.data && m.every(c => d.some(x => x.t === c.t)) && d.every(c => !names.has(c.t));
      d.forEach(c => names.add(c.t));
      if (lv === '1' && m.length !== n - 1) bad++;
      if (!okRow && bad++ < 20) console.log(`⚠️ 배치 그림 RAID ${lv} n=${n} g=${g} ${ri + 1}번째 줄: ${row.map(c => c.t + c.k).join(' ')}`);
    });
    if (lay.groups.length && lay.groups[lay.groups.length - 1].to !== n - 1 && bad++ < 20) console.log(`⚠️ 배치 그림 그룹 범위 RAID ${lv} n=${n}`);
  };
  // 1) 모든 구성(디스크 2~16개, 그룹 2~5개) 전수 비교 — 고장 조합은 2^n 전수
  for (const lv of LEVELS) for (let n = 2; n <= 16; n++) {
    if (lv === '50' || lv === '60') { for (let g = 1; g <= 5; g++) same(lv, n, 1000, g); }
    else same(lv, n, 1000);
  }
  // 2) 무작위 용량 · 최소 디스크 수 · 레벨 고르기
  for (let k = 0; k < N; k++) {
    const lv = pickA(LEVELS), n = R(2, 14), s = pickA([250, 500, 750, 1000, 2000, 3000, 4000, 8000, 12000, 20000]), g = lv === '50' || lv === '60' ? R(2, 3) : undefined;
    if (k % 3 === 0) same(lv, n, s, g);
    const need = s * R(1, 12) - pickA([0, 0, s / 2]);
    let rn = null;
    for (let m = 2; m <= 64 && rn == null; m++) if (refValid(lv, m, g) && refData(lv, m, g) * s >= need) rn = m;
    const en = E.minDisks(lv, need, s, g);
    cmp++;
    if (en !== rn && bad++ < 20) console.log(`⚠️ 최소 디스크 수 RAID ${lv} need=${need} s=${s} g=${g}: 엔진 ${en} 참조 ${rn}`);
    const pn = R(2, 12), tol = R(0, 3), pneed = s * R(1, 10);
    const want = ['0', '1', '5', '6', '10', '50', '60'].filter(L => { const r = ref(L, pn, s, L === '50' || L === '60' ? 2 : undefined); return r.ok && r.cap >= pneed && r.tol >= tol; });
    const got = E.pick(pn, s, pneed, tol);
    cmp++;
    if (got.join() !== want.join() && bad++ < 20) console.log(`⚠️ 레벨 고르기 n=${pn} s=${s} need=${pneed} tol=${tol}: 엔진 ${got} 참조 ${want}`);
  }
  // 3) 강의 예제 값 (슬라이드 숫자를 여기 따로 적어 둔다 — RD_EXAMPLES 를 고쳐도 이 검사는 그대로)
  const lec = [
    ['p.7 RAID 0', '0', 4, undefined, { cap: 4000, read: 4, write: 4, tol: 0 }],
    ['p.9 RAID 1', '1', 4, undefined, { cap: 1000, read: 4, write: 1, tol: 3 }],
    ['p.11 RAID 3', '3', 4, undefined, { cap: 3000, read: 3, write: 3, tol: 1 }],
    ['p.12 RAID 4', '4', 4, undefined, { cap: 3000, read: 3, write: 3, tol: 1 }],
    ['p.14 RAID 5', '5', 4, undefined, { cap: 3000, read: 3, write: 3, tol: 1 }],
    ['p.16 RAID 6', '6', 4, undefined, { cap: 2000, read: 2, write: 2, tol: 2 }],
    ['p.20 RAID 10', '10', 4, undefined, { cap: 2000, read: 4, write: 2, tol: 1 }],
    ['p.22 RAID 50', '50', 6, 2, { cap: 4000, read: 4, write: 1, tol: 1 }],
    ['p.23 RAID 60', '60', 8, 2, { cap: 4000, read: 4, write: 1, tol: 2 }],
    ['p.10 RAID 2 (데이터 4 + ECC 3)', '2', 7, undefined, { cap: 4000, read: null, write: null, tol: 1 }],
  ];
  for (const [nm, lv, n, g, want] of lec) { const e = E.calc(lv, n, 1000, g); expect(`강의 ${nm}`, { cap: e.cap, read: e.read, write: e.write, tol: e.tol }, want); }
  expect('강의 p.29 (S = 1TB, N = 6) 0 · 1 · 5 · 6 · 10', ['0', '1', '5', '6', '10'].map(lv => E.calc(lv, 6, 1000).cap), [6000, 1000, 5000, 4000, 3000]);
  expect('강의 p.17 최소 디스크 수 (0 1 2 3 4 5 6)', ['0', '1', '2', '3', '4', '5', '6'].map(lv => [1, 2, 3, 4, 5, 6, 7, 8].find(n => E.check(lv, n, undefined) === '')), [2, 2, 3, 3, 3, 3, 4]);
  expect('강의 최소 디스크 수 (10 · 01 · 50 · 60)', [E.check('10', 4) === '', E.check('01', 4) === '', E.check('50', 6, 2) === '', E.check('60', 8, 2) === '', E.check('10', 3) === '', E.check('50', 4, 2) === ''], [true, true, true, true, false, false]);
  expect('강의 p.17 효율 RAID 2 n=7 = 1 − 3/7', E.calc('2', 7, 1000).effPct, 57.14);
  expect('효율 RAID 1 n=3 · RAID 6 n=5', [E.calc('1', 3, 1000).effPct, E.calc('6', 5, 1000).effPct, E.calc('5', 4, 1000).effPct], [33.33, 60, 75]);
  // RD_EXAMPLES 가 엔진 계산과 맞는가
  for (const x of E.examples()) {
    const e = E.calc(x.level, x.n, x.s, x.g);
    const got = { cap: e.cap / 1000 }, want = { cap: x.cap };
    if (x.read !== undefined) Object.assign(got, { read: e.read, write: e.write, tol: e.tol }), Object.assign(want, { read: x.read, write: x.write, tol: x.tol });
    expect(`RD_EXAMPLES ${x.page} RAID ${x.level}`, got, want);
  }
  // 4) 강의 배치 그림
  const L = (lv, n, g, rows) => E.layout(lv, n, g, rows).rows.map(r => r.map(c => c.t).join(' '));
  expect('그림 p.7 RAID 0', L('0', 4, undefined, 2), ['A1 A2 A3 A4', 'A5 A6 A7 A8']);
  expect('그림 p.9 RAID 1', L('1', 4, undefined, 2), ['A1 A1 A1 A1', 'A2 A2 A2 A2']);
  expect('그림 p.10 RAID 2', L('2', 7, undefined, 3), ['A1 A2 A3 A4 Apt1 Apt2 Apt3', 'B1 B2 B3 B4 Bpt1 Bpt2 Bpt3', 'C1 C2 C3 C4 Cpt1 Cpt2 Cpt3']);
  expect('그림 p.11 RAID 3', L('3', 4, undefined, 3), ['A1 A2 A3 Apt(1-3)', 'A4 A5 A6 Apt(4-6)', 'A7 A8 A9 Apt(7-9)']);
  expect('그림 p.12 RAID 4', L('4', 4, undefined, 4), ['A1 A2 A3 Apt', 'B1 B2 B3 Bpt', 'C1 C2 C3 Cpt', 'D1 D2 D3 Dpt']);
  expect('그림 p.14 RAID 5', L('5', 4, undefined, 4), ['A1 A2 A3 Apt', 'B1 B2 Bpt B3', 'C1 Cpt C2 C3', 'Dpt D1 D2 D3']);
  expect('그림 p.16 RAID 6', L('6', 5, undefined, 4), ['A1 A2 A3 Apt Apt', 'B1 B2 Bpt Bpt B3', 'C1 Cpt Cpt C2 C3', 'Dpt Dpt D1 D2 D3']);
  expect('그림 p.19 RAID 01', L('01', 4, undefined, 3), ['A1 A2 A1 A2', 'A3 A4 A3 A4', 'A5 A6 A5 A6']);
  expect('그림 p.20 RAID 10', L('10', 4, undefined, 3), ['A1 A1 A2 A2', 'A3 A3 A4 A4', 'A5 A5 A6 A6']);
  expect('그림 p.22 RAID 50', L('50', 6, 2, 3), ['A1 A2 Apt A3 A4 Apt', 'B1 Bpt B2 B3 Bpt B4', 'Cpt C1 C2 Cpt C3 C4']);
  expect('그림 p.23 RAID 60', L('60', 8, 2, 4), ['A1 A2 Apt Apt A3 A4 Apt Apt', 'B1 Bpt Bpt B2 B3 Bpt Bpt B4', 'Cpt Cpt C1 C2 Cpt Cpt C3 C4', 'Dpt D1 D2 Dpt Dpt D3 D4 Dpt']);
  // 5) 입력 해석
  const ps = (v, u) => E.call('rdParseSize', v, u);
  expect('rdParseSize', [ps('6TB'), ps('6 tb'), ps('6T'), ps('1.5TB'), ps('1500GB'), ps('1500', 'GB'), ps('6', 'TB'), ps('6테라'), ps('abc'), ps('')], [6000, 6000, 6000, 1500, 1500, 1500, 6000, 6000, null, null]);
  const pp = v => E.call('rdParsePct', v);
  expect('rdParsePct', [pp('75'), pp('75%'), pp('3/4'), pp('0.75'), pp('57.14'), pp('x')], [75, 75, 75, 75, 57.14, null]);
  expect('rdParseInt', ['3', '3배', '3개', '3 x', 'x3', ''].map(v => E.call('rdParseInt', v)), [3, 3, 3, 3, null, null]);
  expect('rdPctOk (반올림 · 버림 · 분수 인정, 0.1 초과 차이는 틀림)', [['33.3', 100 / 3], ['33', 100 / 3], ['1/3', 100 / 3], ['57.1', 400 / 7], ['57', 400 / 7], ['58', 400 / 7], ['66', 200 / 3], ['67', 200 / 3], ['65', 200 / 3], ['75', 75], ['74', 75]].map(([v, x]) => E.call('rdPctOk', v, x)),
    [true, true, true, true, true, false, true, true, false, true, false]);
  expect('rdFmtSize', ['rdFmtSize'].flatMap(f => [6000, 1500, 500, 250].map(x => E.call(f, x))), ['6TB', '1.5TB', '500GB', '250GB']);
  expect('등록 정보', E.registered(), { id: 'raid', subject: '운영체제', exams: ['기말고사'] });
  // 6) 화면 그리기
  const sm = renderSmoke();
  sm.problems.slice(0, 10).forEach(p => console.log('⚠️ 화면 ' + p));
  bad += sm.problems.length;
  console.log(bad ? `자체 검사 실패: ${bad}건 다름` : `자체 검사 통과: 엔진 = 참조 ${cmp}건(모든 구성 디스크 2~16개 고장 조합 전수 + 무작위 ${N}회 · 최소 디스크 수 · 레벨 고르기), 강의 예제 · 배치 그림 · 입력 해석 고정 검사 ${fixed}건, 화면 그리기 ${sm.draws}회 + 정답 입력 채점 500회 통과`);
  return bad ? 1 : 0;
}

try {
  const [cmd, ...rest] = process.argv.slice(2);
  const code = cmd === 'raid' ? cmdRaid(rest) : cmd === 'min' ? cmdMin(rest) : cmd === 'pick' ? cmdPick(rest) : cmd === '--self-test' ? cmdSelfTest(rest) : null;
  if (code === null) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 19).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2); }
  process.exit(code);
} catch (e) { console.error('오류: ' + e.message + (process.env.RAID_DEBUG ? '\n' + e.stack : '')); process.exit(2); }
