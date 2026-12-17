// 운영체제 디스크 접근시간 계산 검증: 임의 섹터 · 연속 섹터 접근시간과 거꾸로 풀기(섹터 수 · 탐색시간 · 회전속도)의 정답을 계산한다. (문제의 정답 · 해설 숫자를 확인할 때 쓴다)
//  계산은 실행기 플러그인 엔진(플러그인/운영체제/10_디스크접근시간.js)으로 하고, 이 파일의 독립 구현(참조)으로 한 번 더 계산해 둘이 다르면 ⚠️ 로 알린다.
//  참조 구현은 공식을 쓰지 않고 섹터를 하나씩 읽는 과정을 초 단위로 흉내 내어 더한다(임의 = 매번 탐색 · 회전지연, 연속 = 처음 한 번만).
//  기준은 강의 11장 p.9~11 — 플러그인 머리 주석 참고.
//
//  접근시간  node tools/os-disk-calc.js access 6000 50 10 5        회전속도(rpm) · 트랙당 블록 수 · 평균 탐색시간(msec) · 섹터 수
//  거꾸로    node tools/os-disk-calc.js solve k rand 76 --rpm 6000 --spt 50 --seek 10      임의 76 msec → 섹터 수
//            node tools/os-disk-calc.js solve seek seq 16 --rpm 6000 --spt 50 --k 5       연속 16 msec → 평균 탐색시간
//            node tools/os-disk-calc.js solve rpm rand 76 --spt 50 --seek 10 --k 5        임의 76 msec → 회전속도
//  자체 검사 node tools/os-disk-calc.js --self-test [횟수]   강의 예제(76 · 16) 고정 검사 + 엔진과 참조 구현을 무작위 입력으로 비교
//            + 거꾸로 풀기 되돌림 검사 + 가짜 DOM 으로 화면(mount · 채점 · 정답 보기 · 모드 · 그림 전환) 그리기 점검
//            (pre-commit 훅이 플러그인/운영체제/10_ 이나 이 파일을 고친 커밋에서 실행)
//
//  엔진 파일 위치를 바꿔 시험할 때: DISK_PLUGIN=경로 node tools/os-disk-calc.js …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const PLUGIN = process.env.DISK_PLUGIN ? path.resolve(process.env.DISK_PLUGIN) : path.join(ROOT, '플러그인', '운영체제', '10_디스크접근시간.js');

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
    calc: p => call('daCalc', p),
    solveK: (kind, t, p) => call('daSolveK', kind, t, p),
    solveSeek: (kind, t, p) => call('daSolveSeek', kind, t, p),
    solveRpm: (kind, t, p) => call('daSolveRpm', kind, t, p),
    ok: (v, exact, kind, clean) => call('daOk', v, exact, kind, !!clean),
    clean: c => call('daClean', c),
    consts: () => JSON.parse(vm.runInContext('JSON.stringify({ ex: DA_EX, rpms: DA_RPMS, nice: DA_NICE_RPMS, spts: DA_SPTS, seeks: DA_SEEKS })', ctx)),
    registered: () => JSON.parse(vm.runInContext('JSON.stringify({ id: __reg.id, subject: __reg.subject, exams: __reg.exams })', ctx)),
  };
}

// ── 참조 구현 (엔진과 따로 작성): 섹터를 하나씩 읽으며 초 단위로 시간을 더한다 ──
function ref(p) {
  const turnSec = 1 / (p.rpm / 60);          // 한 바퀴 도는 데 걸리는 초
  const waitSec = turnSec * 0.5;              // 평균적으로 반 바퀴 기다린다
  const sectorSec = turnSec * (1 / p.spt);    // 한 섹터가 헤드 아래를 지나가는 초
  const seekSec = p.seek / 1000;
  let rand = 0, seq = 0;
  for (let i = 0; i < p.k; i++) {
    rand += seekSec + waitSec + sectorSec;               // 임의: 섹터마다 다시 찾아가고 다시 기다린다
    seq += (i === 0 ? seekSec + waitSec : 0) + sectorSec;  // 연속: 처음 한 번만 찾아가고 기다린다
  }
  const ms = x => x * 1000;
  return { rot: ms(turnSec), lat: ms(waitSec), xfer: ms(sectorSec), rand: ms(rand), seq: ms(seq), diff: ms(rand - seq), ratio: rand / seq };
}
const r3 = x => Math.round(x * 1000) / 1000;
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
function opt(args, name, def) { const i = args.indexOf(name); return i >= 0 ? +args[i + 1] : def; }

function cmdAccess(args) {
  const [rpm, spt, seek, k] = args.map(Number);
  if (![rpm, spt, seek, k].every(x => x > 0)) { console.error('사용법: access <rpm> <트랙당 블록 수> <평균 탐색 msec> <섹터 수>'); return 2; }
  const E = loadEngine(), p = { rpm, spt, seek, k }, a = E.calc(p), b = ref(p);
  const rows = [['1회전 시간', 'rot'], ['평균 회전지연시간', 'lat'], ['1블록 전송시간', 'xfer'], [`임의 섹터 ${k}개`, 'rand'], [`연속 섹터 ${k}개`, 'seq'], ['임의 − 연속', 'diff'], ['임의 ÷ 연속 (배)', 'ratio']];
  let bad = 0;
  for (const [nm, key] of rows) {
    const same = near(a[key], b[key]); if (!same) bad++;
    console.log(`${nm.padEnd(14)} ${String(r3(a[key])).padStart(10)}${key === 'ratio' ? '' : ' msec'}${same ? '' : `   ⚠️ 참조 구현 ${r3(b[key])}`}`);
  }
  console.log(`\n식: 임의 = (${seek} + ${r3(a.lat)} + ${r3(a.xfer)}) × ${k}, 연속 = ${seek} + ${r3(a.lat)} + ${r3(a.xfer)} × ${k}`);
  return bad ? 1 : 0;
}
function cmdSolve(args) {
  const [what, kind, t] = [args[0], args[1], +args[2]];
  if (!['k', 'seek', 'rpm'].includes(what) || !['rand', 'seq'].includes(kind) || !(t > 0)) {
    console.error('사용법: solve k|seek|rpm rand|seq <접근시간 msec> [--rpm N] [--spt N] [--seek N] [--k N]'); return 2;
  }
  const E = loadEngine(), p = { rpm: opt(args, '--rpm'), spt: opt(args, '--spt'), seek: opt(args, '--seek'), k: opt(args, '--k') };
  const need = { k: ['rpm', 'spt', 'seek'], seek: ['rpm', 'spt', 'k'], rpm: ['spt', 'seek', 'k'] }[what];
  const miss = need.filter(n => !(p[n] > 0));
  if (miss.length) { console.error(`필요한 값이 없습니다: ${miss.map(n => '--' + n).join(' ')}`); return 2; }
  const v = what === 'k' ? E.solveK(kind, t, p) : what === 'seek' ? E.solveSeek(kind, t, p) : E.solveRpm(kind, t, p);
  // 참조 확인: 구한 값을 넣어 다시 계산하면 t 가 나와야 한다
  const back = ref(Object.assign({}, p, { [what]: v }))[kind];
  const unit = { k: '개', seek: ' msec', rpm: ' rpm' }[what];
  console.log(`${{ k: '섹터 수', seek: '평균 탐색시간', rpm: '회전속도' }[what]} = ${r3(v)}${unit}${what === 'k' && Math.abs(v - Math.round(v)) > 1e-6 ? '  (정수가 아님 — 주어진 값을 확인하세요)' : ''}`);
  if (Math.abs(back - t) > 1e-6) { console.log(`⚠️ 되돌려 계산하면 ${r3(back)} msec (주어진 ${t})`); return 1; }
  return 0;
}

// ── 화면 점검 (가짜 DOM) ──
function renderSmoke() {
  const els = {}, store = {};
  const el = id => (els[id] = els[id] || { id, innerHTML: '', value: '', textContent: '' });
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
  if (!/da-main/.test(root.innerHTML) || !/<style>/.test(root.innerHTML)) problems.push('mount 가 설정 카드를 그리지 않았습니다');
  let draws = 0;
  const html = () => el('da-main').innerHTML + el('da-fig').innerHTML;
  const badHtml = h => !h || /undefined|NaN|Infinity|\[object/.test(h);
  for (const mode of ['basic', 'compare', 'reverse', 'form', 'mix']) {
    run(`daSetMode(${JSON.stringify(mode)})`);
    for (let k = 0; k < 40; k++) {
      for (const step of ['daNext()', "daSetView('seq')", 'daCheck()', "daSetView('rand')", 'daReveal()', 'daExample()', 'daCheck()', 'daReveal()']) {
        run(step); draws++;
        const h = html();
        if (badHtml(h)) { problems.push(`${mode} ${step}: ${h ? h.match(/.{0,60}(undefined|NaN|Infinity|\[object).{0,40}/)[0] : '빈 화면'}`); break; }
      }
      const e = { prevented: false, preventDefault() { this.prevented = true; } }; ctx.__e = e; run('__reg.onEnter(__e)');
    }
    // 정답 표시값을 넣으면 모두 맞음, 한 칸을 틀리게 하면 그 칸만 틀림
    for (let k = 0; k < 300; k++) {
      run('daNext(); DA.st.fields.forEach(function (f) { DA.st.vals[f[0]] = f[2]; }); daCheck()');
      const bad = run('JSON.stringify(Object.keys(DA.st.marks).filter(function (k) { return !DA.st.marks[k]; }))');
      if (bad !== '[]') { problems.push(`${mode}: 정답 표시값으로 채점했는데 틀림 ${bad} ${run('JSON.stringify([DA.st.mode, DA.st.sub, DA.st.kind, DA.st.p])')}`); break; }
      if (run('/딱 떨어지지 않는 문제/.test(daGiven(DA.st)) === daClean(DA.st.c)')) { problems.push(`${mode}: 반올림 안내가 문제와 맞지 않음`); break; }
      const wrong = run(`(function () { var S = DA.st, i = Math.floor(Math.random() * S.fields.length), f = S.fields[i];
        S.vals[f[0]] = String(+f[2] + (f[3] === 'ratio' ? 0.1 : 1)); daCheck(); return JSON.stringify([f[0], S.marks[f[0]]]); })()`);
      if (JSON.parse(wrong)[1] !== false) { problems.push(`${mode}: 틀린 값(정답 + 1)을 맞음으로 채점 ${wrong}`); break; }
    }
  }
  // 거꾸로 풀기에 주어지는 시간은 반올림 없이 딱 떨어져야 한다
  run("daSetMode('reverse')");
  for (let k = 0; k < 300; k++) {
    run('daNext()');
    if (run('Math.abs((DA.st.kind === "rand" ? DA.st.c.rand : DA.st.c.seq) - DA.st.t) > 1e-6')) { problems.push(`거꾸로 풀기에 반올림된 시간이 나옴 ${run('JSON.stringify([DA.st.sub, DA.st.kind, DA.st.p, DA.st.t])')}`); break; }
  }
  // 섹터 수를 구하는 문제는 채점 전 그림에 섹터를 칠하지 않는다
  run("daSetMode('reverse')");
  for (let k = 0; k < 200; k++) {
    run('daNext()');
    if (run('!!DA.st.hide.k') && /fill="#20201F"\/><text/.test(el('da-fig').innerHTML) && /<path d="M[^"]*Z" fill="#20201F"/.test(el('da-fig').innerHTML)) { problems.push('섹터 수를 구하는 문제인데 채점 전에 섹터가 그려짐'); break; }
  }
  return { problems, draws };
}

function cmdSelfTest(args) {
  const N = Math.max(1, +(args[0] || 300));
  const E = loadEngine(), C = E.consts(), fails = [];
  const fail = m => { if (fails.length < 30) fails.push(m); };
  // 1) 등록 정보
  const reg = E.registered();
  if (reg.id !== 'diskaccess' || reg.subject !== '운영체제' || JSON.stringify(reg.exams) !== '["기말고사"]') fail(`등록 정보가 다름: ${JSON.stringify(reg)}`);
  // 2) 강의 예제 (p.9~11)
  const ex = E.calc(C.ex);
  const want = { rot: 10, lat: 5, xfer: 0.2, rand: 76, seq: 16 };
  for (const k in want) if (Math.abs(ex[k] - want[k]) > 1e-9) fail(`강의 예제 ${k}: ${ex[k]} (기대 ${want[k]})`);
  // 3) 엔진 vs 참조 — 출제 값 범위 전부 + 무작위
  let cmp = 0;
  const check = p => {
    const a = E.calc(p), b = ref(p); cmp++;
    for (const k of ['rot', 'lat', 'xfer', 'rand', 'seq', 'diff', 'ratio']) if (!near(a[k], b[k])) { fail(`${JSON.stringify(p)} ${k}: 엔진 ${a[k]} · 참조 ${b[k]}`); return; }
  };
  for (const rpm of C.rpms.concat(C.nice)) for (const spt of C.spts) for (const seek of C.seeks) for (const k of [1, 3, 5, 8]) check({ rpm, spt, seek, k });
  for (let i = 0; i < N; i++) check({ rpm: 600 + Math.floor(Math.random() * 20000), spt: 1 + Math.floor(Math.random() * 500), seek: Math.random() * 20, k: 1 + Math.floor(Math.random() * 30) });
  // 4) 거꾸로 풀기: 소수 셋째 자리로 반올림한 시간에서 원래 값이 나오는가 (화면 채점 기준으로)
  let rev = 0;
  for (let i = 0; i < N * 4; i++) {
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const p = { rpm: pick(C.rpms.concat(C.nice)), spt: pick(C.spts), seek: pick(C.seeks), k: 3 + Math.floor(Math.random() * 6) };
    for (const kind of ['rand', 'seq']) {
      const exact = ref(p)[kind], t = r3(exact);
      if (Math.abs(exact - t) > 1e-6) continue;   // 화면은 딱 떨어지는 조합만 낸다 (daExact)
      rev++;
      const k = E.solveK(kind, t, p), s = E.solveSeek(kind, t, p), rp = E.solveRpm(kind, t, p);
      if (Math.round(k) !== p.k || Math.abs(k - p.k) > 0.01) fail(`섹터 수 되돌림 ${kind} ${JSON.stringify(p)} t=${t}: ${k}`);
      if (!E.ok(r3(s), p.seek, 'ms')) fail(`탐색시간 되돌림 ${kind} ${JSON.stringify(p)} t=${t}: ${s}`);
      if (C.nice.includes(p.rpm) && !E.ok(Math.round(rp), p.rpm, 'int')) fail(`회전속도 되돌림 ${kind} ${JSON.stringify(p)} t=${t}: ${rp}`);
    }
  }
  // 5) 채점 함수
  const okCases = [['76', 76, 'ms', true], ['76 msec', 76, 'ms', true], ['76ms', 76, 'ms', true], ['4.167', 25 / 6, 'ms', true], ['4.17', 25 / 6, 'ms', true],
    ['4.2', 25 / 6, 'ms', false], ['77', 76, 'ms', false], ['', 76, 'ms', false], ['abc', 76, 'ms', false], ['5', 5, 'int', true], ['5개', 5, 'int', true], ['5.5', 5, 'int', false],
    ['84.28', 84.28, 'sum', true], ['84.14', 84.28, 'sum', false], ['84.272', 84.28, 'sum', true], ['84.3', 84.28, 'sum', false], ['100.1', 100, 'ms', false],
    ['7500', 7500, 'int', true], ['7,500 rpm', 7500, 'int', true], ['4.75', 76 / 16, 'ratio', true], ['4.8', 76 / 16, 'ratio', false], ['4.75배', 76 / 16, 'ratio', true]];
  for (const [v, x, kind, exp] of okCases) if (E.ok(v, x, kind) !== exp) fail(`채점 daOk(${JSON.stringify(v)}, ${x}, ${kind}) = ${!exp} (기대 ${exp})`);
  for (const [v, x, kind, exp] of [['84.28', 12.04 * 7, 'sum', true], ['84.280', 12.04 * 7, 'sum', true], ['84.27', 84.28, 'sum', false], ['84.281', 84.28, 'sum', false], ['0.041', 0.04, 'ms', false],
    ['0.04', 4 / 100, 'ms', true], ['6.86', 84.28 / 12.28, 'ratio', true], ['6.863', 84.28 / 12.28, 'ratio', true], ['6.87', 84.28 / 12.28, 'ratio', false]])
    if (E.ok(v, x, kind, true) !== exp) fail(`딱 떨어지는 문제 채점 daOk(${JSON.stringify(v)}, ${x}, ${kind}) = ${!exp} (기대 ${exp})`);
  // 중간값(1회전 · 회전지연 · 전송)을 차례로 셋째 자리로 반올림해 푼 합계는 맞음, 전송 한 번을 빠뜨린 합계는 틀림 — 출제 값 범위 전부
  for (const rpm of C.rpms.concat(C.nice)) for (const spt of C.spts) for (const seek of C.seeks) for (let k = 3; k <= 8; k++) {
    const a = ref({ rpm, spt, seek, k }), rot = r3(a.rot), lat = r3(rot / 2), xfer = r3(rot / spt), clean = E.clean(a), rand = (seek + lat + xfer) * k, seq = seek + lat + xfer * k;
    for (const [nm, x, v] of [['임의', a.rand, rand], ['연속', a.seq, seq], ['차이', a.diff, rand - seq]])
      if (!E.ok(String(r3(v)), x, 'sum', clean)) fail(`중간값 반올림한 ${nm} ${r3(v)} 을 틀림으로 채점 (정답 ${x}) ${JSON.stringify({ rpm, spt, seek, k })}`);
    if (clean) for (const [nm, x] of [['임의', a.rand], ['연속', a.seq], ['차이', a.diff]])
      if (E.ok(String(r3(x + 0.001)), x, 'sum', true)) fail(`딱 떨어지는 문제인데 ${nm} 에 오차를 허용함 (정답 ${x}) ${JSON.stringify({ rpm, spt, seek, k })}`);
    for (const [nm, x] of [['임의', a.rand], ['연속', a.seq]])
      if (E.ok(String(r3(x - a.xfer)), x, 'sum', clean)) fail(`전송 한 번 빠뜨린 ${nm} 을 맞음으로 채점 (정답 ${x}) ${JSON.stringify({ rpm, spt, seek, k })}`);
  }
  // 6) 화면
  const sm = renderSmoke();
  sm.problems.forEach(fail);
  if (fails.length) { console.log(`❌ 디스크 접근시간 자체 검사 실패 (${fails.length}건)`); fails.forEach(m => console.log('  - ' + m)); return 1; }
  console.log(`✅ 디스크 접근시간 자체 검사 통과 — 강의 예제 76 · 16, 엔진 vs 참조 ${cmp}건, 거꾸로 풀기 ${rev}건, 채점 ${okCases.length}건, 화면 그리기 ${sm.draws}번`);
  return 0;
}

const [cmd, ...rest] = process.argv.slice(2);
const code = cmd === 'access' ? cmdAccess(rest) : cmd === 'solve' ? cmdSolve(rest) : cmd === '--self-test' ? cmdSelfTest(rest) : null;
if (code === null) {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 13).map(l => l.slice(3)).join('\n'));
  process.exit(cmd ? 2 : 0);
}
process.exit(code);
