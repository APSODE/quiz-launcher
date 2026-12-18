// CRC 플러그인(12_CRC.js) 계산 검사 — tools/cn-calc.js · 단편화 fg-check.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 참조 구현과 비교)
//  참조 구현: 비트열을 BigInt 로 보고 다항식 나눗셈(최고차 비트가 1 이면 G 를 그 자리로 밀어 XOR)으로 나머지 · 몫을 구한다(플러그인의 '지금 값' 계단 방식과 다름).
//  사용: node tools/cn-crc-check.js [무작위 횟수=5000]      (플러그인 경로 바꾸기: CRC_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-crc-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PLUGIN = process.env.CRC_PLUGIN ? path.resolve(process.env.CRC_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '12_CRC.js');
const N = +process.argv[2] || 5000;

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
  const get = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx, { timeout: 20000 }));
  return { call, get, reg: () => get('__reg && { id: __reg.id, subject: __reg.subject, exams: __reg.exams, title: __reg.title }') };
}

// ── 참조 구현 (BigInt 다항식 나눗셈) ──
function refDiv(dividend, g) {
  const r = g.length - 1, G = BigInt('0b' + g);
  let x = BigInt('0b' + dividend), q = 0n;
  for (let i = dividend.length - 1; i >= r; i--) {
    if ((x >> BigInt(i)) & 1n) { x ^= G << BigInt(i - r); q |= 1n << BigInt(i - r); }
  }
  const pad = (v, n) => v.toString(2).padStart(n, '0');
  return { rem: pad(x, r), quotient: pad(q, dividend.length - r) };
}
function refEncode(d, g) { const r = g.length - 1, dv = refDiv(d + '0'.repeat(r), g); return { rem: dv.rem, quotient: dv.quotient, sent: d + dv.rem, padded: d + '0'.repeat(r) }; }
const rb = n => Array.from({ length: n }, () => (Math.random() < 0.5 ? '0' : '1')).join('');

let fail = 0, pass = 0;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function ok(name, v, info) { if (v) pass++; else { fail++; console.log('실패 · ' + name + (info ? ' · ' + info : '')); } }
const E = loadEngine();

// 1) 등록 정보
const reg = E.reg();
ok('registerPractice: id crc · 컴퓨터네트워크 · 기말고사', reg && reg.id === 'crc' && reg.subject === '컴퓨터네트워크' && eq(reg.exams, ['기말고사']), JSON.stringify(reg));

// 2) 고정: 수업 예제 · 기출
const e13 = E.call('crcEncode', '100100', '1101');
ok('p.6-13 D 100100 G 1101 → 나머지 001 · 몫 111101 · 100100001', e13.rem === '001' && e13.quotient === '111101' && e13.sent === '100100001' && e13.padded === '100100000', JSON.stringify([e13.rem, e13.quotient]));
ok('p.6-13 계단 지금 값 1001 · 1000 · 1010 · 1110 · 0110 · 1100', eq(e13.steps.map(s => s.win), ['1001', '1000', '1010', '1110', '0110', '1100']));
ok('p.6-13 다섯째 단계는 0000 으로 XOR (몫 0)', e13.steps[4].sub === '0000' && e13.steps[4].q === '0');
const r14 = E.call('crcReceive', '100100001', '1101');
ok('p.6-14 받는 쪽 100100001 ÷ 1101 → 000 · 받아들임', r14.rem === '000' && r14.ok === true && r14.quotient === '111101');
const e15 = E.call('crcEncode', '101110', '1001');
ok('p.6-15 D 101110 G 1001 → 몫 101011 · R 011', e15.rem === '011' && e15.quotient === '101011' && e15.sent === '101110011');
ok('p.6-15 계단 1011 · 0101 · 1010 · 0110 · 1100 · 1010', eq(e15.steps.map(s => s.win), ['1011', '0101', '1010', '0110', '1100', '1010']));
ok('p.6-15 Receiver 101110011 → 000', E.call('crcReceive', '101110011', '1001').rem === '000');
const e18 = E.call('crcEncode', '10100011', '1001');
ok('2018 기말 5번: 1001 / 10100011 → 10100011101 (나머지 101)', e18.sent === '10100011101' && e18.rem === '101', e18.sent);
ok('CRC_EXAMPLES: 기출 2018 · 수업 예제 · 받는 쪽 2개', eq(E.get('CRC_EXAMPLES.exams.map(function (e) { return [e.g, e.d]; })'), [['1001', '10100011']]) && E.get('CRC_EXAMPLES.recv.length') === 2);
ok('crcBits 띄어쓰기 무시 · 다른 글자 거부', E.call('crcBits', ' 1 0 0 1 ') === '1001' && E.call('crcBits', '10a1') === null && E.call('crcBits', '') === null);
ok('crcXor 1101 ⊕ 1001 = 0100', E.call('crcXor', '1101', '1001') === '0100');

// 3) 무작위 비교: 보내는 쪽 · 받는 쪽 · 계단 표 일관성
let bad = '';
for (let t = 0; t < N && !bad; t++) {
  const g = '1' + rb(Math.floor(Math.random() * 5) + 1), d = rb(Math.floor(Math.random() * 12) + g.length - 1 || 1);
  if (!d) continue;
  const p = E.call('crcEncode', d, g), q = refEncode(d, g);
  if (p.rem !== q.rem || p.quotient !== q.quotient || p.sent !== q.sent || p.padded !== q.padded) { bad = `보내는 쪽 G ${g} D ${d}: ${p.rem}/${q.rem}`; break; }
  if (refDiv(p.sent, g).rem.includes('1')) { bad = `보낸 비트열이 G 로 안 나누어떨어짐 ${g} ${d}`; break; }
  const r = g.length - 1;
  for (let i = 0; i < p.steps.length; i++) {
    const s = p.steps[i];
    if (s.sub !== (s.win[0] === '1' ? g : '0'.repeat(r + 1)) || '0' + s.res !== E.call('crcXor', s.win, s.sub) || s.q !== s.win[0]) { bad = `계단 ${i} 규칙 ${g} ${d}`; break; }
    const nx = p.steps[i + 1];
    if (nx && nx.win !== s.res + p.padded[i + r + 1]) { bad = `계단 ${i} 내리기 ${g} ${d}`; break; }
  }
  if (p.steps[0] && p.steps[0].win !== p.padded.slice(0, r + 1)) bad = `첫 지금 값 ${g} ${d}`;
  // 받는 쪽: 아무 비트열
  const x = rb(d.length + r), rv = E.call('crcReceive', x, g), rr = refDiv(x, g);
  if (rv.rem !== rr.rem || rv.quotient !== rr.quotient || rv.ok !== !rr.rem.includes('1')) bad = `받는 쪽 ${x} ÷ ${g}: ${rv.rem}/${rr.rem}`;
}
ok(`무작위 ${N}회: 나머지 · 몫 · 보내는 비트열 · 계단 표 · 받는 쪽 = 참조 구현`, !bad, bad);
ok('보통 나눗셈 나머지(실수 안내용) 1304 mod 9 = 8 → 1000', E.call('crcArithRem', '10100011000', '1001') === '1000');

// 4) 실수 안내
const C18 = (vals) => ({ g: '1001', d: '10100011', res: e18, vals: vals || {} });
const why = (f, v, c) => E.call('crcCellCheck', f, v, c).why;
const okc = (f, v, c) => E.call('crcCellCheck', f, v, c).ok;
ok('r: 4(G 비트 수) → r+1 안내', /r\+1 = 4 비트라 CRC 는 r = 3/.test(why('r', '4', C18())));
ok('r: 3 · "3비트" 정답', okc('r', '3', C18()) && okc('r', '3비트', C18()));
ok('나눌 값: 0 을 4 개 → 하나 적게 안내', /하나 적은 3 개/.test(why('padded', '101000110000', C18())));
ok('나눌 값: D 그대로 → 0 붙이기 안내', /0 을 r = 3 개/.test(why('padded', '10100011', C18())));
ok('나머지: 띄어 쓴 1 0 1 정답', okc('rem', '1 0 1', C18()));
ok('나머지: 보통 나눗셈 1000 → XOR 안내', /XOR/.test(why('rem', '1000', C18())));
const dOnly = refDiv('10100011', '1001').rem;
ok(`나머지: D 만 나눈 ${dOnly} → 0 붙이기 안내`, dOnly === '101' || /붙이지 않고/.test(why('rem', dOnly, C18())));
const C13 = { g: '1101', d: '100100', res: e13 };
ok('나머지: 1 (001 의 앞 0 빠짐) → r 자리 안내', /3 자리를 다/.test(why('rem', '1', C13)));
ok('나머지: 0001 → r 비트 안내', /맨 앞 0 은 떼/.test(why('rem', '0001', C13)));
ok('나머지: 몫 111101 → 몫 안내', /몫을 적었/.test(why('rem', '111101', C13)));
ok('보내는 비트열: 덧붙인 0 그대로 → R 넣기 안내', /나머지 R\(101\)을 넣어야/.test(why('sent', '10100011000', C18())));
ok('보내는 비트열: R 을 앞에 → 뒤에 안내', /D 앞이 아니라 뒤/.test(why('sent', '10110100011', C18())));
ok('보내는 비트열: 틀린 나머지 칸을 따라감 → 나머지부터 안내', /나머지 칸이 틀려서/.test(why('sent', '10100011110', C18({ rem: '110' }))));
ok('보내는 비트열: 1001001 (001 앞 0 뺌) → 앞 0 안내', /앞 0 도 그대로/.test(why('sent', '1001001', C13)));
const S13 = i => Object.assign({ i }, C13);
ok('아래 값: 0 단계에 G → 0000 안내(p.13)', /G 대신 0000/.test(why('sub', '1101', S13(4))));
ok('아래 값: 0 단계 000(p.15 꼴) 정답 · 0000 정답', okc('sub', '000', S13(4)) && okc('sub', '0000', S13(4)));
ok('아래 값: 1 단계에 0000 → G 안내', /G\(1101\)로 XOR/.test(why('sub', '0000', S13(0))));
ok('지금 값: 비트 안 내림(000) → 내리기 안내', /다음 비트 0 을 하나 내려/.test(why('win', E.call('crcEncode', '100100', '1101').steps[0].res, S13(1))));
ok('지금 값: 0110 의 p.15 꼴 110 정답', okc('win', '110', S13(4)));
ok('몫: 111111 → 자리 안내', /5번째 자리/.test(why('quot', '111111', C13)));
ok('몫: 자리 수 틀림 → 단계 수 안내', /6 자리/.test(why('quot', '11101', C13)));
const R14 = vals => ({ g: '1101', recv: '100100001', res: r14, vals: vals || {} });
const recvPad = refEncode('100100001', '1101').rem;
ok(`받는 쪽 나머지: 0 을 또 붙여 나눈 ${recvPad} → p.14 안내`, recvPad === '000' || /0 을 또 붙이지 않고/.test(why('rem', recvPad, R14())));
const rbad = E.call('crcReceive', '100100011', '1101'), recvPad2 = refEncode('100100011', '1101').rem;
ok(`받는 쪽 나머지(오류 있는 비트열): 0 붙인 ${recvPad2} → p.14 안내`, recvPad2 === rbad.rem || /0 을 또 붙이지 않고/.test(why('rem', recvPad2, { g: '1101', recv: '100100011', res: rbad })));
ok('판정: 오류 없음 · 받음 · o · accept 는 O', ['O', 'o', '정상', '받음', '받아들임', '오류 없음', 'accept'].every(s => E.call('crcParseJudge', s) === 'O'));
ok('판정: 오류 · 버림 · 폐기 · x · reject 는 X', ['X', 'x', '오류', '버림', '폐기', 'reject', '에러'].every(s => E.call('crcParseJudge', s) === 'X'));
ok('판정: 나머지 000 인데 X → p.14 안내', /받아들여요/.test(why('judge', 'X', R14())));
ok('판정: 나머지 0 아닌데 O → 버림 안내', /버려요/.test(why('judge', 'O', { g: '1101', recv: '100100011', res: rbad })));
ok('판정: 자기 나머지와 어긋남 안내', /어긋나요/.test(why('judge', 'X', R14({ rem: '000' }))));

// 5) 문제 생성기
const gen = E.get(`(function () {
  var out = { send: [], recv: [] };
  ['exam', 'mix'].forEach(function (m) {
    for (var i = 0; i < 3000; i++) { var c = crcNewCase(m); out.send.push([m, c.g, c.d]); }
    for (var j = 0; j < 3000; j++) { var r = crcNewRecvCase(m, j % 2 === 0); out.recv.push([m, r.g, r.d, r.sent, r.recv, r.kind, r.pat, r.at]); }
  });
  return out;
})()`);
let gBad = '', zeroStep = 0, repeat = 0, prev = '';
gen.send.forEach(([m, g, d]) => {
  if (gBad) return;
  if (g[0] !== '1' || g[g.length - 1] !== '1') gBad = `G ${g} 맨 앞 · 끝이 1 아님`;
  else if (d[0] !== '1') gBad = `D ${d} 맨 앞 0`;
  else if (m === 'exam' && (g.length !== 4 || d.length < 6 || d.length > 8)) gBad = `기출 크기 밖 G ${g} D ${d}`;
  else if (m === 'mix' && (g.length < 3 || g.length > 5 || d.length < 5 || d.length > 10)) gBad = `섞기 크기 밖 G ${g} D ${d}`;
  if (refEncode(d, g).quotient.includes('0')) zeroStep++;
  if (g + '/' + d === prev) repeat++;
  prev = g + '/' + d;
});
ok('생성기(①②): G 맨 앞 · 끝 1, D 맨 앞 1, 크기 범위 · 6000건', !gBad, gBad);
ok(`생성기: 0000 단계가 있는 문제 ${(zeroStep / 60).toFixed(1)}% ≥ 80%`, zeroStep / gen.send.length >= 0.8);
ok('생성기: 같은 문제가 바로 이어 나오지 않음', repeat === 0, String(repeat));
gBad = '';
const kinds = {};
gen.recv.forEach(([m, g, d, sent, recv, kind, pat, at]) => {
  if (gBad) return;
  kinds[kind] = (kinds[kind] || 0) + 1;
  const r = g.length - 1, rem = refDiv(recv, g).rem, zero = !rem.includes('1');
  if (refEncode(d, g).sent !== sent) gBad = `보낸 비트열 틀림 ${g} ${d}`;
  else if (kind === 'clean' && (recv !== sent || !zero)) gBad = 'clean 인데 다름';
  else if ((kind === 'bit' || kind === 'burst') && zero) gBad = `찾을 수 있는 오류인데 나머지 0 (${kind} ${g} ${sent} → ${recv})`;
  else if (kind === 'burst' && (pat.length < 2 || pat.length > r || pat[0] !== '1' || pat[pat.length - 1] !== '1')) gBad = `버스트 길이 ${pat} (r ${r})`;
  else if (kind === 'hidden' && (recv === sent || !zero)) gBad = '못 찾는 오류인데 나머지 0 아님';
  else if (recv.length !== d.length + r) gBad = '받은 비트열 길이';
});
ok('생성기(③): clean = 나머지 0, 1비트 · 버스트(≤ r) = 반드시 검출, 못 찾는 오류 = 나머지 0 · 6000건', !gBad, gBad + ' ' + JSON.stringify(kinds));
ok('생성기(③): 종류가 다 나옴(clean · bit · burst · hidden)', ['clean', 'bit', 'burst', 'hidden'].every(k => kinds[k] > 0), JSON.stringify(kinds));

// 6) OX · 빈칸 문항
const ox = E.get('CRC_OX');
ok(`OX · 빈칸 ${ox.length}문항 모두 쪽 번호 · 해설`, ox.length >= 25 && ox.every(x => /^p\.6-\d/.test(x.p) && x.why && (x.b ? Array.isArray(x.b) && x.b.length : typeof x.a === 'boolean')));
ok('기출 OX 3개(2019 ⑥ · 2020 ② · 2021 ④) + 2018 · 2025 빈칸', ['2019', '2020', '2021', '2018', '2025'].every(y => ox.some(x => x.src && x.src.startsWith(y))));
const b25 = E.get('CRC_OX.findIndex(function (x) { return x.src && x.src.indexOf("2025") === 0; })');
const bOk = v => E.get(`crcBlankOk(CRC_OX[${b25}], ${JSON.stringify(v)})`);
ok('2025 ②⑤ 빈칸: FCS · CRC · fcs · 순환 중복 검사 모두 정답', ['FCS', 'CRC', 'fcs', ' crc ', '순환 중복 검사', '(CRC)'].every(bOk));
ok('2025 ②⑤ 빈칸: MTU(학생 오답) · 체크섬은 틀림', !bOk('MTU') && !bOk('체크섬') && !bOk(''));
const sets = E.get('(function () { var a = []; for (var i = 0; i < 300; i++) { CRC = { st: null }; crcMakeTrap(); a.push(CRC.st.order); } return a; })()');
ok('④ 세트: 10문항 · 겹침 없음 · 빈칸 2~3개', sets.every(o => o.length === 10 && new Set(o).size === 10 && (n => n >= 2 && n <= 3)(o.filter(i => ox[i].b).length)));

console.log(`\n${fail ? '❌' : '✅'} 통과 ${pass} · 실패 ${fail} (무작위 ${N}회 비교, 생성기 12,000건)`);
process.exit(fail ? 1 : 0);
