// IP 단편화 플러그인(7_IP_단편화.js) 계산 검사 — tools/cn-calc.js 와 같은 방식(vm 으로 플러그인 순수 함수를 불러 참조 구현과 비교)
//  참조 구현: 원본 데이터를 바이트 하나씩 배열로 만들어 MTU 에 맞게 잘라 조각을 만든다(플러그인과 다른 방식).
//  사용: node tools/cn-frag-check.js [무작위 횟수=5000]      (플러그인 경로 바꾸기: FG_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-frag-check.js
//  pre-commit 훅이 플러그인/컴퓨터네트워크/7_ 이나 이 파일을 고친 커밋에서 돌린다.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PLUGIN = process.env.FG_PLUGIN ? path.resolve(process.env.FG_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '7_IP_단편화.js');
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
  const get = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  return { call, get, reg: () => get('__reg && { id: __reg.id, subject: __reg.subject, exams: __reg.exams, title: __reg.title }') };
}

// ── 참조 구현: 바이트 배열을 실제로 자른다 ──
// item = { bytes: [원본 데이터 바이트 번호...], mf, id }  (헤더 20)
function refCut(item, mtu, hdr = 20) {
  if (item.bytes.length + hdr <= mtu) return [item];
  let room = mtu - hdr; while (room % 8) room--;                // 8의 배수가 되도록 한 바이트씩 줄임
  const out = [];
  for (let i = 0; i < item.bytes.length; i += room) {
    const b = item.bytes.slice(i, i + room), last = i + room >= item.bytes.length;
    out.push({ bytes: b, mf: last ? item.mf : 1, id: item.id });
  }
  return out;
}
const refHead = (x, hdr = 20) => ({ start: x.bytes[0], end: x.bytes[x.bytes.length - 1], data: x.bytes.length, len: x.bytes.length + hdr, id: x.id, mf: x.mf, off: x.bytes[0] / 8 });
function refFragment(total, mtu, id) { return refCut({ bytes: [...Array(total - 20).keys()], mf: 0, id }, mtu).map(x => refHead(x)); }
function refRefrag(total, mtu, id, pick, mtu2) {
  const first = refCut({ bytes: [...Array(total - 20).keys()], mf: 0, id }, mtu);
  return refCut(first[pick - 1], mtu2).map(x => refHead(x));
}

let fail = 0, pass = 0;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function ok(name, v, info) { if (v) pass++; else { fail++; console.log('실패 · ' + name + (info ? ' · ' + info : '')); } }
const strip = fr => fr.map(f => ({ start: f.start, end: f.end, data: f.data, len: f.len, id: f.id, mf: f.mf, off: f.off }));
const E = loadEngine();

// 1) 등록 정보
const reg = E.reg();
ok('registerPractice: id frag · 컴퓨터네트워크 · 기말고사', reg && reg.id === 'frag' && reg.subject === '컴퓨터네트워크' && eq(reg.exams, ['기말고사']), JSON.stringify(reg));

// 2) 고정: 수업 예제 · 기출
const cols = fr => fr.map(f => [f.len, f.id, f.mf, f.off]);
ok('p.4-10 4000B MTU 1500', eq(cols(E.call('fgFragment', 4000, 1500, 'x').frags), [[1500, 'x', 1, 0], [1500, 'x', 1, 185], [1040, 'x', 0, 370]]));
ok('2018-3 4000B ID 422 → 1500/1500/1040, 0/185/370', eq(cols(E.call('fgFragment', 4000, 1500, 422).frags), [[1500, 422, 1, 0], [1500, 422, 1, 185], [1040, 422, 0, 370]]));
ok('2021-3 4000B ID 123', eq(cols(E.call('fgFragment', 4000, 1500, 123).frags), [[1500, 123, 1, 0], [1500, 123, 1, 185], [1040, 123, 0, 370]]));
ok('2024-2 2520B ID 422 → 1500/1040, 0/185', eq(cols(E.call('fgFragment', 2520, 1500, 422).frags), [[1500, 422, 1, 0], [1040, 422, 0, 185]]));
const f411 = E.call('fgFragment', 4020, 1420, 14567).frags;
ok('p.4-11 1차 4020B → 1420/1/0 · 1420/1/175 · 1220/0/350', eq(cols(f411), [[1420, 14567, 1, 0], [1420, 14567, 1, 175], [1220, 14567, 0, 350]]));
ok('p.4-11 데이터 범위 0000–1399 · 1400–2799 · 2800–3999', eq(f411.map(f => [f.start, f.end]), [[0, 1399], [1400, 2799], [2800, 3999]]));
const r411 = E.call('fgRefrag', f411[1], 820).frags;
ok('p.4-11 Fragment 2 → 820/1/175 · 620/1/275', eq(cols(r411), [[820, 14567, 1, 175], [620, 14567, 1, 275]]));
ok('p.4-11 Fragment 2.1 · 2.2 범위 1400–2199 · 2200–2799', eq(r411.map(f => [f.start, f.end]), [[1400, 2199], [2200, 2799]]));
ok('마지막 조각을 다시 나누면 끝 조각만 MF 0', eq(E.call('fgRefrag', f411[2], 820).frags.map(f => f.mf), [1, 0]));
ok('안 나눠도 되면 그대로 한 조각', eq(cols(E.call('fgFragment', 1500, 1500, 7).frags), [[1500, 7, 0, 0]]));
ok('DF = 1 이면 폐기', E.call('fgSplit', { start: 0, data: 3980, mtu: 1500, id: 1, mfIn: 0, df: 1 }).drop === true);
ok('FG_EXAMPLES 기출 3개', eq(E.get('FG_EXAMPLES.exams.map(function (e) { return [e.total, e.id]; })'), [[4000, 422], [4000, 123], [2520, 422]]));
ok('fgMaxData 1500 → 1480 · 576 → 552(내림)', E.call('fgMaxData', 1500) === 1480 && E.call('fgMaxData', 576) === 552);
ok('Flag 표기 mf · bits', E.call('fgFlagStr', 1, 'mf') === '1' && E.call('fgFlagStr', 0, 'mf') === '0' && E.call('fgFlagStr', 1, 'bits') === '001' && E.call('fgFlagStr', 0, 'bits') === '000');

// 3) 실수 안내 (기출 선배 오답 그대로)
const fr4000 = E.call('fgFragment', 4000, 1500, 123).frags, ctx = (k, extra) => Object.assign({ f: fr4000[k], frags: fr4000, hdr: 20, total: 4000, mtu: 1500, mode: 'mf' }, extra || {});
const chk = (field, v, k, extra) => E.call('fgCellCheck', field, v, ctx(k, extra));
ok('2021 오답 Length 1480 → 헤더 20 안내', /헤더 20 을 더하지/.test(chk('len', '1480', 0).why));
ok('2021 오답 Length 1020 → 헤더 20 안내', /헤더 20 을 더하지/.test(chk('len', '1020', 2).why));
ok('2021 오답 Offset 185(첫 조각) → 조각 크기 안내', /조각 크기가 아니라 시작 바이트/.test(chk('off', '185', 0).why));
ok('2021 오답 Offset 127.5 → 조각 크기 안내', /조각 크기가 아니라 시작 바이트/.test(chk('off', '127.5', 2).why));
ok('Offset 1480(바이트 그대로) → ÷ 8 안내', /그대로/.test(chk('off', '1480', 1).why));
ok('Offset 375(헤더 포함 누적) → Length 로 셌어요', /Length\(헤더 포함\)로 셌/.test(chk('off', '375', 2).why));
ok('Length 1060 → 헤더 두 번', /두 번/.test(chk('len', '1060', 2).why));
ok('Length 1000 (4000 − 3000) → 앞 조각 Length 를 뺐어요', /앞 조각들의 Length/.test(chk('len', '1000', 2).why));
ok('Flag 마지막에 1 → MF 0 안내', /MF = 0/.test(chk('flag', '1', 2).why));
ok('Flag 중간에 0 → MF 1 안내', /MF = 1/.test(chk('flag', '0', 1).why));
ok('Flag mf 모드에서 001 도 정답', chk('flag', '001', 0).ok === true);
ok('Flag bits 모드에서 1 → 3비트 안내', /3비트/.test(chk('flag', '1', 0, { mode: 'bits' }).why));
ok('Flag bits 011 → DF 안내', /DF 자리/.test(chk('flag', '011', 0, { mode: 'bits' }).why));
ok('Flag bits 101 → 예약 비트 안내', /예약 비트/.test(chk('flag', '101', 0, { mode: 'bits' }).why));
ok('ID 124 → 원본과 같아요', /원본 데이터그램과 같아요/.test(chk('id', '124', 1).why));
ok('ID "x" (수업 예제) 문자 비교', E.call('fgCellCheck', 'id', ' X ', { f: E.call('fgFragment', 4000, 1500, 'x').frags[0], hdr: 20 }).ok === true);
ok('쉼표 넣은 1,500 도 정답', chk('len', '1,500', 0).ok === true);
const rctx = (k, extra) => Object.assign({ f: r411[k], frags: r411, hdr: 20, parent: f411[1], mtu: 820, mode: 'mf' }, extra || {});
ok('다시 쪼개기: 끝 조각 MF 0 → 모두 MF 1 안내', /모두 MF = 1/.test(E.call('fgCellCheck', 'flag', '0', rctx(1)).why));
ok('다시 쪼개기: Offset 0 (조각 안 위치) → 원본 기준 안내', /원본 데이터 기준/.test(E.call('fgCellCheck', 'off', '0', rctx(0)).why));
ok('다시 쪼개기: Offset 100 (800/8, 조각 안 위치) → 안내', E.call('fgCellCheck', 'off', '100', rctx(1)).why !== '');
// 조각 개수 직접 정하기 (설정 count = 'self')
const cc = n => E.call('fgCountCheck', n, fr4000, { hdr: 20, mtu: 1500 });
ok('개수: 4000B MTU 1500 → 3 정답', cc(3).ok === true);
ok('개수: 2 → 모자람 안내', cc(2).ok === false && /모자라요/.test(cc(2).why));
ok('개수: 4 → 너무 많음 안내', cc(4).ok === false && /너무 많아요/.test(cc(4).why));
const fr2980 = E.call('fgFragment', 3000, 1500, 1).frags;   // 데이터 2980 → 1480 · 1480 · 20 = 3조각, 2980 ÷ 1500 올림 = 2
ok('개수: 3000B 에서 2 (MTU 로 나눔) → 헤더 안내', fr2980.length === 3 && /MTU 1500 로 나눴어요/.test(E.call('fgCountCheck', 2, fr2980, { hdr: 20, mtu: 1500 }).why));
const vals4000 = { b0len: '1500', b0id: '123', b0flag: '1', b0off: '0', b1len: '1500', b1id: '123', b1flag: '1', b1off: '185', b2len: '1040', b2id: '123', b2flag: '0', b2off: '370' };
const gctx = { hdr: 20, total: 4000, mtu: 1500, mode: 'mf' };
const g3 = E.call('fgGradeTable', fr4000, vals4000, 3, 'b', gctx);
ok('표 채점(직접 3행): 개수 + 12칸 모두 정답', g3.marks.bn === true && Object.keys(g3.marks).length === 13 && Object.values(g3.marks).every(Boolean));
const gNull = E.call('fgGradeTable', fr4000, vals4000, null, 'b', gctx);
ok('표 채점(행 수 고정): 개수 칸 없음 · 12칸 정답', !('bn' in gNull.marks) && Object.keys(gNull.marks).length === 12 && Object.values(gNull.marks).every(Boolean));
const g4 = E.call('fgGradeTable', fr4000, Object.assign({ b3len: '20', b3id: '123', b3flag: '0', b3off: '500' }, vals4000), 4, 'b', gctx);
ok('표 채점(4행): 개수 틀림 · 남는 행 4칸 틀림(안내는 개수 줄 하나) · 앞 12칸 정답', g4.marks.bn === false && g4.quiet.length === 4 && g4.quiet.every(k => g4.marks[k] === false) && ['b0len', 'b1off', 'b2flag'].every(k => g4.marks[k]));
const g2 = E.call('fgGradeTable', fr4000, { b0len: '1500', b0id: '123', b0flag: '1', b0off: '0', b1len: '2520', b1id: '123', b1flag: '0', b1off: '185' }, 2, 'b', gctx);
ok('표 채점(2행): 개수 틀림 · 2행 Length · Flag 틀림 · 칸 수 8 + 1', g2.marks.bn === false && Object.keys(g2.marks).length === 9 && !g2.marks.b1len && !g2.marks.b1flag && g2.marks.b0len);

// 거꾸로 읽기
const hd = { len: 1040, mf: 0, off: 370 }, rr = E.call('fgFromHeader', hd);
ok('거꾸로: 1040/0/370 → 데이터 1020 · 2960~3979 · 마지막 · 원본 4000', eq([rr.data, rr.start, rr.end, rr.last, rr.origTotal, rr.nextOff], [1020, 2960, 3979, true, 4000, null]));
const rr2 = E.call('fgFromHeader', { len: 1500, mf: 1, off: 185 });
ok('거꾸로: 1500/1/185 → 1480~2959 · 다음 Offset 370', eq([rr2.start, rr2.end, rr2.nextOff], [1480, 2959, 370]));
const rd = (field, v, r, h) => E.call('fgReadCheck', field, v, { r, h });
ok('거꾸로 실수: 시작 = Offset 그대로', /8바이트 단위/.test(rd('start', '370', rr, hd).why));
ok('거꾸로 실수: 데이터 = Length', /헤더 포함/.test(rd('data', '1040', rr, hd).why));
ok('거꾸로 실수: 끝 = 시작 + 크기', /− 1/.test(rd('end', '3980', rr, hd).why));
ok('거꾸로 실수: 원본 = 데이터 크기(3980)', /원본 데이터 크기/.test(rd('orig', '3980', rr, hd).why));
ok('거꾸로 실수: 다음 Offset 에 Length 더함', /Length\(헤더 포함\)를 더했/.test(rd('next', String((1480 + 1500) / 8), rr2, { len: 1500, mf: 1, off: 185 }).why));
ok('거꾸로 O/X 해석', rd('last', 'o', rr, hd).ok && rd('last', '아니오', rr2, { len: 1500, mf: 1, off: 185 }).ok && !rd('last', 'x', rr, hd).ok);

// 4) 무작위: 엔진 vs 참조 (MTU 를 8의 배수가 아닌 값까지 넓게)
for (let t = 0; t < N; t++) {
  const mtu = 68 + Math.floor(Math.random() * 1500), total = 21 + Math.floor(Math.random() * 9000), id = Math.floor(Math.random() * 65536);
  const a = strip(E.call('fgFragment', total, mtu, id).frags), b = refFragment(total, mtu, id);
  if (!eq(a, b)) { const i = a.findIndex((x, j) => !eq(x, b[j])); console.log(a.length, b.length, i, a[i], b[i]); ok(`무작위 단편화 total ${total} mtu ${mtu}`, false, JSON.stringify(a).slice(0, 200)); break; }
  pass++;
  // 칸 채점: 정답 값은 모두 맞음, 정답 + 8 은 틀림
  const fr = E.call('fgFragment', total, mtu, id).frags, k = Math.floor(Math.random() * fr.length), f = fr[k];
  const c = { f, frags: fr, hdr: 20, total, mtu, mode: Math.random() < 0.5 ? 'mf' : 'bits' };
  const good = ['len', 'id', 'flag', 'off'].every(fd => E.call('fgCellCheck', fd, fd === 'flag' ? E.call('fgFlagStr', f.mf, c.mode) : String(f[fd]), c).ok);
  const bad = ['len', 'id', 'off'].every(fd => !E.call('fgCellCheck', fd, String(f[fd] + 8), c).ok);
  if (!good || !bad) { ok(`무작위 칸 채점 total ${total} mtu ${mtu} k ${k}`, false); break; }
  // 조각 개수: 참조 조각 수만 정답, ±1 은 틀림 + 안내
  const cn = c2 => E.call('fgCountCheck', c2, fr, { hdr: 20, mtu });
  if (!cn(b.length).ok || (b.length > 1 && (cn(b.length - 1).ok || !cn(b.length - 1).why)) || cn(b.length + 1).ok || !cn(b.length + 1).why) { ok(`무작위 조각 개수 total ${total} mtu ${mtu}`, false); break; }
  // 거꾸로 읽기: 헤더만 보고 참조 조각의 범위 · 원본 크기를 되찾는다
  const r = E.call('fgFromHeader', { len: f.len, mf: f.mf, off: f.off }), rf = b[k];
  const nextRef = k + 1 < b.length ? b[k + 1].off : null;
  if (r.start !== rf.start || r.end !== rf.end || r.data !== rf.data || r.last !== (k === b.length - 1) || (r.last ? r.origTotal !== total : r.nextOff !== nextRef)) {
    ok(`무작위 거꾸로 total ${total} mtu ${mtu} k ${k}`, false, JSON.stringify(r)); break;
  }
  pass++;
}
for (let t = 0; t < N; t++) {
  const mtu = 300 + Math.floor(Math.random() * 1300), total = 600 + Math.floor(Math.random() * 6000), id = 5;
  const n1 = E.call('fgFragment', total, mtu, id).frags, pick = 1 + Math.floor(Math.random() * n1.length), mtu2 = 100 + Math.floor(Math.random() * 900);
  const a = strip(E.call('fgRefrag', n1[pick - 1], mtu2).frags), b = refRefrag(total, mtu, id, pick, mtu2);
  if (!eq(a, b)) { ok(`무작위 다시 쪼개기 total ${total} mtu ${mtu}/${mtu2} pick ${pick}`, false, JSON.stringify(a).slice(0, 200)); break; }
  pass++;
}

// 5) 문제 생성기: MTU − 20 은 8의 배수, Offset 정수, 조각 수 범위, 다시 쪼개기는 실제로 2~3 조각
const gen = E.get(`(function () {
  var out = { basic: [], refrag: [] };
  ['exam', 'mix'].forEach(function (m) {
    for (var i = 0; i < 3000; i++) { var c = fgNewCase(m, 2, 4); out.basic.push([m, c.total, c.mtu, c.id]); }
    for (var j = 0; j < 3000; j++) { var r = fgNewRefragCase(m); out.refrag.push([m, r.total, r.mtu, r.id, r.pick, r.mtu2]); }
  });
  return out;
})()`);
let gBad = '';
gen.basic.forEach(([m, total, mtu, id]) => {
  if (gBad) return;
  const fr = refFragment(total, mtu, id);
  if ((mtu - 20) % 8) gBad = `MTU ${mtu} − 20 이 8의 배수 아님`;
  else if (m === 'exam' && mtu !== 1500) gBad = `기출 모드인데 MTU ${mtu}`;
  else if (fr.length < 2 || fr.length > 4) gBad = `조각 수 ${fr.length} (total ${total})`;
  else if (fr.some(f => !Number.isInteger(f.off))) gBad = `Offset 정수 아님 (total ${total})`;
  else if (total % 10) gBad = `원본 크기 ${total} 이 10 단위 아님`;
  else if (!(id >= 100 && id <= 65535)) gBad = `ID ${id} 범위 밖`;
});
ok('생성기(①③): 8의 배수 MTU · Offset 정수 · 2~4조각 · 6000건', !gBad, gBad);
gBad = '';
gen.refrag.forEach(([m, total, mtu, id, pick, mtu2]) => {
  if (gBad) return;
  const sub = refRefrag(total, mtu, id, pick, mtu2);
  if ((mtu2 - 20) % 8 || (mtu - 20) % 8) gBad = `MTU ${mtu}/${mtu2}`;
  else if (mtu2 >= mtu) gBad = `두 번째 MTU 가 더 큼 ${mtu}/${mtu2}`;
  else if (sub.length < 2 || sub.length > 3) gBad = `다시 쪼갠 조각 수 ${sub.length}`;
  else if (sub.some(f => !Number.isInteger(f.off))) gBad = 'Offset 정수 아님';
});
ok('생성기(②): 실제로 2~3조각으로 다시 나뉨 · 6000건', !gBad, gBad);

// 6) OX 문항: 모두 쪽 번호 · 해설 있음
const ox = E.get('FG_OX');
ok(`OX ${ox.length}문항 모두 쪽 번호 · 해설`, ox.length >= 20 && ox.every(x => /^p\.4-\d/.test(x.p) && x.why && typeof x.a === 'boolean'));
ok('OX 에 기출 3개(2018 ⑦ · 2024 ③ · 2025 ⑧)', ['2018', '2024', '2025'].every(y => ox.some(x => x.src && x.src.startsWith(y))));

console.log(`\n${fail ? '❌' : '✅'} 통과 ${pass} · 실패 ${fail} (무작위 ${N}회 × 3, 조각 개수 채점 포함)`);
process.exit(fail ? 1 : 0);
