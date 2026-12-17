// 운영체제 파일시스템 계산 검증: chmod 권한(8진수 ↔ rwx, 명령 적용)과 블록 개수(i-node 직접 · 간접 블록, 연결 · 인덱스 할당)의 정답을 계산한다.
//  계산은 실행기 플러그인 엔진(플러그인/운영체제/9_파일시스템.js)으로 하고, 이 파일의 독립 구현(참조)으로 한 번 더 계산해
//  둘이 다르면 ⚠️ 로 알린다. 참조 구현은 권한을 문자 9개 배열로, i-node 를 블록 하나씩 채워 가는 방식으로 계산한다.
//
//  권한 변환 node tools/os-fs-calc.js chmod 754                 → rwxr-xr-- 와 비트 표
//            node tools/os-fs-calc.js chmod -rw-r--r--          → 644
//  명령 적용 node tools/os-fs-calc.js chmod 644 a+x              → 755 (명령 여러 개는 차례로 적용: chmod rwxr-x--- g+w o+r)
//            node tools/os-fs-calc.js chmod 644 "u+x,go-w"      명령: u · g · o · a 와 + · - · =, 또는 숫자 방식 754
//  최대 블록 node tools/os-fs-calc.js blocks range [--bs 512] [--ptr 4] [--n 128] [--direct 12]
//            단계별로 가리킬 수 있는 데이터 블록 수(직접 · 단일 · 이중 · 삼중)와 최대 파일 크기. 기본은 강의 그림(p.32): 직접 12 · 128칸 · 블록 512바이트
//  블록 찾기 node tools/os-fs-calc.js blocks locate 200 [--n 128] [--direct 12]
//            파일의 k번째 데이터 블록 → i-node 포인터 번호 · 거치는 포인터 블록 수 · 칸 번호
//  필요 블록 node tools/os-fs-calc.js blocks count 100KiB [--bs 512] [--n 128]    또는  blocks count --data 5000
//            데이터 블록 = ⌈크기 ÷ 블록 크기⌉, 포인터(인덱스) 블록 수, 전체 (i-node 자체는 세지 않음)
//  연결 할당 node tools/os-fs-calc.js alloc linked --start 2 --next "2:13, 13:18, 18:12, 12:7, 7:-1"
//  인덱스    node tools/os-fs-calc.js alloc index --list "2 13 18 12 7 -1"
//            블록 순서 · 데이터 블록 수 · k번째 블록을 읽을 때 읽는 블록 수 (--k 3)
//  비트맵    node tools/os-fs-calc.js bitmap 8GiB 4KiB
//            전체 블록 수 · 비트맵 크기(블록 수 비트 = ⌈÷ 8⌉ 바이트) · 비트맵 저장 블록 수 ⌈비트맵 ÷ 블록 크기⌉
//  자체 검사 node tools/os-fs-calc.js --self-test [횟수]   엔진과 참조 구현을 무작위 입력으로 비교 + 강의 예제 고정 검사
//            (pre-commit 훅이 플러그인/운영체제/9_ 를 고친 커밋에서 실행)
//
//  크기 = 4096 · 4,096 · 4KiB · 4KB · 4K · 2^12 (K/M/G 는 1,024 기준). 엔진 파일 위치를 바꿔 시험할 때: FS_PLUGIN=경로 node tools/os-fs-calc.js …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const PLUGIN = process.env.FS_PLUGIN ? path.resolve(process.env.FS_PLUGIN) : path.join(ROOT, '플러그인', '운영체제', '9_파일시스템.js');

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
    octToBits: s => call('fsyOctToBits', s), bitsToOct: b => call('fsyBitsToOct', b),
    symToBits: s => call('fsySymToBits', s), bitsToSym: b => call('fsyBitsToSym', b),
    apply: (b, c) => call('fsyApply', b, c),
    range: (d, n) => call('fsyInodeRange', d, n), locate: (k, d, n) => call('fsyInodeLocate', k, d, n),
    count: (data, d, n) => call('fsyInodeCount', data, d, n), blocksFor: (s, bs) => call('fsyBlocksFor', s, bs),
    linked: (start, next) => call('fsyLinked', start, next), indexed: l => call('fsyIndexed', l),
    bitmap: (cap, bs) => call('fsyBitmap', cap, bs),
    // 문제 생성기를 kind 마다 n번 돌려: 정답 표시 문자열이 자기 채점 칸을 통과하는지, 풀이 화면이 오류 없이 만들어지는지 + 비트맵 문제 원본
    gen: (kind, n) => { ctx.__k = kind; ctx.__n = n; return JSON.parse(vm.runInContext(`(function () {
      FSY = { opt: { n: Math.random() < 0.5 ? '128' : 'var' }, exi: { o2s: 0, s2o: 0, cmd: 0, locate: 0, alloc: 0, bitmap: 0 } };
      var out = { bad: [], items: [] };
      for (var i = 0; i < __n; i++) {
        var ex = i < 4, S = Object.assign(FSY_MODES[__k].make(ex), { kind: __k });
        var F = FSY_FIELDS[__k](S);
        F.forEach(function (f) { if (!f[3](f[2])) out.bad.push({ kind: __k, ex: ex, field: f[0], shown: f[2] }); });
        try { FSY_MODES[__k].exp(S); FSY_MODES[__k].given(S); } catch (e) { out.bad.push({ kind: __k, err: String(e) }); }
        if (__k === 'bitmap') out.items.push({ ex: ex, cap: S.cap, bs: S.bs, type: S.type, given: S.given, run: S.run, fields: F.map(function (f) { return f[0]; }) });
      }
      return JSON.stringify(out); })()`, ctx, { timeout: 60000 })); },
    parseInt: v => call('fsyParseInt', v), parseSize: v => call('fsyParseSize', v), parseList: v => call('fsyParseList', v),
    examples: () => JSON.parse(vm.runInContext('JSON.stringify(FSY_EXAMPLES)', ctx)),
    registered: () => JSON.parse(vm.runInContext('JSON.stringify({ id: __reg && __reg.id, subject: __reg && __reg.subject, exams: __reg && __reg.exams })', ctx)),
  };
}

// ── 참조 구현 (엔진과 따로 작성) ──
const REF_DIGIT = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
function refOctToSym(oct) { return oct.split('').map(d => REF_DIGIT[+d]).join(''); }
function refSymToOct(sym) {
  const t = sym.length === 10 ? sym.slice(1) : sym;
  return [0, 3, 6].map(i => REF_DIGIT.indexOf(t.slice(i, i + 3))).join('');
}
// 권한을 문자 9개 배열로 두고 명령의 자리를 직접 고친다
function refApply(sym, cmd) {
  if (/^0?[0-7]{3}$/.test(cmd)) return refOctToSym(cmd.slice(-3));
  const a = sym.split('');
  for (const cl of cmd.split(',')) {
    const m = /^([ugoa]+)([+\-=])([rwx]*)$/.exec(cl.trim());
    if (!m) return null;
    const groups = new Set();
    for (const w of m[1]) (w === 'a' ? [0, 1, 2] : [{ u: 0, g: 1, o: 2 }[w]]).forEach(g => groups.add(g));
    for (const g of groups) {
      ['r', 'w', 'x'].forEach((p, i) => {
        const pos = g * 3 + i, has = m[3].includes(p);
        if (m[2] === '+' && has) a[pos] = p;
        else if (m[2] === '-' && has) a[pos] = '-';
        else if (m[2] === '=') a[pos] = has ? p : '-';
      });
    }
  }
  return a.join('');
}
// i-node: 데이터 블록을 하나씩 붙여 가며 각 블록의 경로(포인터 번호 · 칸 번호)와 새로 필요한 포인터 블록을 센다
function* refWalk(direct, n, limit) {
  let k = 0;
  for (let i = 1; i <= direct; i++) { if (++k > limit) return; yield { k, ptr: i, level: 0, entries: [] }; }
  for (let level = 1; level <= 3; level++) {
    const e = Array(level).fill(1);
    for (;;) {
      if (++k > limit) return;
      yield { k, ptr: direct + level, level, entries: e.slice() };
      let i = level - 1;
      while (i >= 0 && e[i] === n) { e[i] = 1; i--; }
      if (i < 0) break;
      e[i]++;
    }
  }
}
function refLocate(k, direct, n) {     // 큰 n 용: 범위를 차례로 빼고, 칸 번호는 아래 자리부터 나머지로 구한다
  let r = k;
  if (r <= direct) return { ptr: r, level: 0, entries: [] };
  r -= direct;
  let span = 1;
  for (let level = 1; level <= 3; level++) {
    span *= n;
    if (r <= span) {
      const entries = [];
      let x = r - 1;
      for (let i = 0; i < level; i++) { entries.unshift((x % n) + 1); x = Math.floor(x / n); }
      return { ptr: direct + level, level, entries };
    }
    r -= span;
  }
  return null;
}
function refCount(data, direct, n) {   // 블록을 하나씩 채우며, 칸 번호가 1로 시작하는 단계마다 포인터 블록을 새로 만든다
  const pb = [0, 0, 0];
  let total = 0;
  for (const b of refWalk(direct, n, data)) {
    total++;
    if (!b.level) continue;
    for (let m = 0; m < b.level; m++) if (b.entries.slice(m).every(x => x === 1)) pb[b.level - 1]++;
  }
  if (total < data) return null;
  const ptr = pb[0] + pb[1] + pb[2];
  return { data, pb, ptr, total: data + ptr };
}
function refCountFast(data, direct, n) {   // 큰 n 용: 단계마다 "포인터 블록 하나가 맡는 데이터 블록 수"로 나눈다
  let r = Math.max(0, data - direct);
  const pb = [0, 0, 0];
  for (let level = 1; level <= 3; level++) {
    const span = n ** level, here = Math.min(r, span);
    if (here > 0) for (let m = 0; m < level; m++) pb[level - 1] += Math.ceil(here / n ** (level - m));   // 깊이 m 의 포인터 블록 하나가 n^(level−m)개를 맡는다
    r -= here;
  }
  if (r > 0) return null;
  const ptr = pb[0] + pb[1] + pb[2];
  return { data, pb, ptr, total: data + ptr };
}

// 비트맵: BigInt 로 블록 수 · 바이트 · 저장 블록 수를 나눗셈 그대로 계산
function refBitmap(cap, bs) {
  const C = BigInt(cap), B = BigInt(bs), blocks = C / B, bytes = (blocks + 7n) / 8n, store = (bytes + B - 1n) / B;
  return { blocks: Number(blocks), bits: Number(blocks), bytes: Number(bytes), store: Number(store) };
}

// ── 출력 도우미 ──
function opt(args, k) { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; }
function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function bitTable(E, bits, prev) {
  const rows = [['소유자 (u)', 6], ['그룹   (g)', 3], ['기타   (o)', 0]].map(([nm, sh]) => {
    const d = (bits >> sh) & 7, p = prev == null ? null : (prev >> sh) & 7;
    const bin = [4, 2, 1].map(v => (d & v ? '1' : '0')).join(' ');
    return `  ${nm}  ${p === null ? '' : `${REF_DIGIT[p]} (${p}) → `}${REF_DIGIT[d]}  r w x = ${bin}  → ${[4, 2, 1].filter(v => d & v).join('+') || '0'} = ${d}`;
  });
  return rows.join('\n');
}
function humanSize(b) {
  for (const [m, u] of [[2 ** 40, 'TiB'], [2 ** 30, 'GiB'], [2 ** 20, 'MiB'], [2 ** 10, 'KiB']]) if (b >= m && b % m === 0) return b / m + u;
  return b + 'B';
}
function warnIf(label, a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) { console.log(`⚠️ ${label}: 엔진 ${JSON.stringify(a)} ≠ 참조 ${JSON.stringify(b)}`); return 1; } return 0; }
function inodeArgs(args, E) {
  const direct = +(opt(args, '--direct') || 12);
  const bs = opt(args, '--bs') ? E.parseSize(opt(args, '--bs')) : 512, ptr = +(opt(args, '--ptr') || 4);
  const n = opt(args, '--n') ? +opt(args, '--n') : bs / ptr;
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(direct) || direct < 0 || !bs) throw new Error('--bs · --ptr · --n · --direct 값을 확인하세요');
  return { direct, bs, ptr, n };
}

function cmdChmod(args) {
  const E = loadEngine();
  const [perm, ...cmds] = args;
  if (!perm) throw new Error('예: chmod 754 · chmod -rw-r--r-- · chmod 644 a+x');
  let bits = E.octToBits(perm);
  const fromSym = bits === null;
  if (fromSym) bits = E.symToBits(perm);
  if (bits === null) throw new Error(`권한 '${perm}'을 읽을 수 없습니다 (8진수 3자리 또는 rwx 9자리)`);
  let bad = 0;
  const oct = E.bitsToOct(bits), sym = E.bitsToSym(bits);
  console.log(`권한 ${oct} = ${sym}`);
  bad += fromSym ? warnIf('rwx → 8진수', oct, refSymToOct(perm)) : warnIf('8진수 → rwx', sym, refOctToSym(perm.slice(-3)));
  console.log(bitTable(E, bits));
  let cur = bits, curSym = sym;
  for (const c of cmds) {
    const r = E.apply(cur, c);
    if (!r) throw new Error(`명령 '${c}'을 읽을 수 없습니다 (u · g · o · a 와 + · - · =, 또는 754)`);
    console.log(`\nchmod ${c}`);
    r.steps.forEach(s => { if (s.op !== '#') console.log(`  ${s.clause}: ${E.bitsToSym(s.before)} → ${E.bitsToSym(s.after)}`); });
    console.log(`→ ${E.bitsToOct(r.bits)} = ${E.bitsToSym(r.bits)}`);
    console.log(bitTable(E, r.bits, cur));
    const ref = refApply(curSym, c);
    bad += warnIf(`명령 ${c}`, E.bitsToSym(r.bits), ref);
    cur = r.bits; curSym = ref || E.bitsToSym(r.bits);
  }
  return bad ? 1 : 0;
}
function cmdBlocks(args) {
  const E = loadEngine(), [sub, val] = args, P = inodeArgs(args, E);
  const head = `직접 ${P.direct} · ${P.direct + 1}번 단일 간접 · ${P.direct + 2}번 이중 간접 · ${P.direct + 3}번 삼중 간접, 포인터 블록 하나에 ${comma(P.n)}칸`;
  if (sub === 'range') {
    const r = E.range(P.direct, P.n);
    console.log(head + `, 블록 ${comma(P.bs)}바이트`);
    console.log(`  직접       ${comma(r.direct)}\n  단일 간접  ${comma(r.single)}\n  이중 간접  ${comma(r.dbl)}\n  삼중 간접  ${comma(r.tri)}\n  합계       ${comma(r.total)}블록`);
    console.log(`  최대 파일 크기 = ${comma(r.total)} × ${comma(P.bs)} = ${comma(r.total * P.bs)}바이트`);
    return warnIf('range', [r.direct, r.single, r.dbl, r.tri], [P.direct, P.n, P.n * P.n, P.n * P.n * P.n]);
  }
  if (sub === 'locate') {
    const k = E.parseInt(val);
    if (!k) throw new Error('예: blocks locate 200');
    const r = E.locate(k, P.direct, P.n);
    if (!r) { console.log(`${comma(k)}번째 블록은 i-node 로 가리킬 수 있는 범위를 넘습니다`); return 0; }
    console.log(head);
    console.log(`${comma(k)}번째 데이터 블록 → i-node ${r.ptr}번 포인터 (${['직접', '단일 간접', '이중 간접', '삼중 간접'][r.level]}, 범위 ${comma(r.from)}~${comma(r.to)})`);
    console.log(`  거치는 포인터 블록 ${r.level}개${r.level ? `, 칸 번호 ${r.entries.join(' → ')}` : ''}`);
    const ref = refLocate(k, P.direct, P.n);
    return warnIf('locate', [r.ptr, r.level, r.entries], [ref.ptr, ref.level, ref.entries]);
  }
  if (sub === 'count') {
    let data;
    if (opt(args, '--data')) data = E.parseInt(opt(args, '--data'));
    else {
      const size = E.parseSize(val);
      if (!size) throw new Error('예: blocks count 100KiB --bs 512  또는  blocks count --data 5000');
      data = E.blocksFor(size, P.bs);
      console.log(`데이터 블록 = ⌈${comma(size)} ÷ ${comma(P.bs)}⌉ = ${comma(data)}`);
    }
    const r = E.count(data, P.direct, P.n);
    if (!r) { console.log('i-node 로 가리킬 수 있는 범위를 넘습니다'); return 0; }
    console.log(head);
    console.log(`  데이터 블록: 직접 ${comma(r.dd[0])} · 단일 ${comma(r.dd[1])} · 이중 ${comma(r.dd[2])} · 삼중 ${comma(r.dd[3])}`);
    console.log(`  포인터 블록: 단일 ${r.pb[0]} · 이중 ${comma(r.pb[1])} · 삼중 ${comma(r.pb[2])} = ${comma(r.ptr)}`);
    console.log(`  전체 = ${comma(r.data)} + ${comma(r.ptr)} = ${comma(r.total)}블록`);
    const ref = refCountFast(data, P.direct, P.n);
    return warnIf('count', [r.pb, r.ptr, r.total], [ref.pb, ref.ptr, ref.total]);
  }
  throw new Error('blocks range | locate <k> | count <크기>');
}
function cmdAlloc(args) {
  const E = loadEngine(), [sub] = args, k = opt(args, '--k') ? +opt(args, '--k') : null;
  if (sub === 'linked') {
    const start = +opt(args, '--start'), next = {};
    String(opt(args, '--next') || '').split(',').forEach(p => { const m = /^\s*(\d+)\s*:\s*(-?\d+)\s*$/.exec(p); if (m) next[+m[1]] = +m[2]; });
    const order = E.linked(start, next);
    if (!order) throw new Error('링크가 끊겼거나 고리가 있습니다 (--next "2:13, 13:18, …, 7:-1")');
    console.log(`블록 순서 ${order.join(' → ')} → EOF, 데이터 블록 ${order.length}개`);
    if (k) console.log(`${k}번째 블록을 읽으려면 Start 부터 ${k}개 읽음 (${order.slice(0, k).join(', ')})`);
    order.slice(0, -1).forEach((b, i) => console.log(`  ${i + 1}번째(${b}) 링크 손상 → 따라갈 수 없는 블록 ${order.length - i - 1}개`));
    return 0;
  }
  if (sub === 'index') {
    const list = E.parseList(opt(args, '--list') || '');
    if (!list) throw new Error('--list "2 13 18 12 7 -1"');
    const d = E.indexed(list);
    console.log(`블록 순서 ${d.join(' → ')}, 데이터 블록 ${d.length}개, 인덱스 블록 포함 ${d.length + 1}개`);
    if (k) console.log(`${k}번째 블록(${d[k - 1]})을 읽으려면 인덱스 블록 1 + 데이터 블록 1 = 2개 읽음`);
    return 0;
  }
  throw new Error('alloc linked --start … --next … | alloc index --list …');
}

function cmdBitmap(args) {
  const E = loadEngine(), cap = E.parseSize(args[0]), bs = E.parseSize(args[1]);
  if (!cap || !bs) throw new Error('예: bitmap 8GiB 4KiB');
  const r = E.bitmap(cap, bs);
  console.log(`용량 ${comma(cap)}바이트 · 블록 ${comma(bs)}바이트`);
  console.log(`  전체 블록 수 = ${comma(cap)} ÷ ${comma(bs)} = ${comma(r.blocks)}개${cap % bs ? ' (나머지 버림)' : ''}`);
  console.log(`  비트맵 = ${comma(r.bits)}비트 = ⌈÷ 8⌉ = ${comma(r.bytes)}바이트`);
  console.log(`  저장 블록 수 = ⌈${comma(r.bytes)} ÷ ${comma(bs)}⌉ = ${comma(r.store)}개`);
  return warnIf('bitmap', r, refBitmap(cap, bs));
}
function cmdSelfTest(args) {
  const N = +(args[0] || 300), E = loadEngine();
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  let bad = 0, fixed = 0;
  const diff = (what, inp, e, r) => { if (bad++ < 8) console.log(`⚠️ ${what} ${JSON.stringify(inp)}\n  엔진 ${JSON.stringify(e)}\n  참조 ${JSON.stringify(r)}`); };
  // 1. 권한 변환: 512가지 전부
  for (let b = 0; b < 512; b++) {
    const oct = E.bitsToOct(b), sym = E.bitsToSym(b);
    if (sym !== refOctToSym(oct) || refSymToOct(sym) !== oct || E.octToBits(oct) !== b || E.symToBits(sym) !== b || E.symToBits('-' + sym) !== b) diff('권한 변환', b, [oct, sym], [refOctToSym(oct)]);
  }
  // 2. 명령 적용: 무작위 시작 권한 · 명령
  const WHO = ['u', 'g', 'o', 'a', 'ug', 'go', 'uo', 'ugo', 'ua'], OPS = ['+', '-', '='], WHAT = ['r', 'w', 'x', 'rw', 'rx', 'wx', 'rwx', ''];
  for (let i = 0; i < N * 4; i++) {
    const b = R(0, 511);
    const clause = () => { const op = OPS[R(0, 2)]; let w = WHAT[R(0, WHAT.length - 1)]; if (!w && op !== '=') w = 'x'; return WHO[R(0, WHO.length - 1)] + op + w; };
    const cmd = !R(0, 5) ? R(0, 511).toString(8).padStart(3, '0') : [...Array(R(1, 3))].map(clause).join(',');
    const e = E.apply(b, cmd), r = refApply(E.bitsToSym(b), cmd);
    if (!e || E.bitsToSym(e.bits) !== r) diff('chmod', { start: E.bitsToOct(b), cmd }, e && E.bitsToSym(e.bits), r);
  }
  ['', 'x', '+x', 'u+', 'u*x', 'z+x', '8', '1234', 'u+x,'].forEach(c => { fixed++; if (E.apply(0o644, c) !== null) diff('잘못된 명령은 null', c, E.apply(0o644, c), null); });
  // 3. i-node: 작은 n 은 전부 열거해 블록마다 위치 · 개수 비교
  for (let i = 0; i < Math.max(20, N / 5); i++) {
    const n = R(2, 6), direct = R(0, 12), lim = direct + n + n * n + n * n * n;
    const rg = E.range(direct, n);
    if (rg.total !== lim) diff('range', { direct, n }, rg, lim);
    let pb = [0, 0, 0], cnt = 0;
    for (const w of refWalk(direct, n, lim)) {
      cnt++;
      if (w.level) for (let m = 0; m < w.level; m++) if (w.entries.slice(m).every(x => x === 1)) pb[w.level - 1]++;
      const e = E.locate(w.k, direct, n);
      if (!e || e.ptr !== w.ptr || e.level !== w.level || e.entries.join() !== w.entries.join()) { diff('locate', { k: w.k, direct, n }, e, w); break; }
      if (!R(0, 3) || w.k === lim) {
        const c = E.count(w.k, direct, n);
        if (!c || c.pb.join() !== pb.join() || c.total !== w.k + pb[0] + pb[1] + pb[2]) { diff('count', { data: w.k, direct, n }, c, pb); break; }
      }
    }
    if (E.locate(lim + 1, direct, n) !== null || E.count(lim + 1, direct, n) !== null) diff('범위 밖은 null', { direct, n }, [E.locate(lim + 1, direct, n), E.count(lim + 1, direct, n)], null);
    if (cnt !== lim) diff('refWalk 개수', { direct, n }, cnt, lim);
  }
  // 큰 n (128 · 256 · 1024): 위치는 계산식 참조, 개수는 블록 하나씩 채우는 참조(n = 128, 데이터 블록 수가 너무 크지 않을 때)
  for (let i = 0; i < N; i++) {
    const n = [128, 128, 256, 1024][R(0, 3)], direct = 12, lim = direct + n + n * n + n * n * n;
    const lv = R(0, 3), lo = [1, direct + 1, direct + n + 1, direct + n + n * n + 1][lv], hi = [direct, direct + n, direct + n + n * n, lim][lv];
    const k = R(0, 4) ? R(lo, hi) : [lo, hi][R(0, 1)];
    const e = E.locate(k, direct, n), r = refLocate(k, direct, n);
    if (!e || e.ptr !== r.ptr || e.level !== r.level || e.entries.join() !== r.entries.join()) diff('locate', { k, n }, e, r);
    const c = E.count(k, direct, n), f = refCountFast(k, direct, n);
    if (!c || c.pb.join() !== f.pb.join() || c.total !== f.total) diff('count', { data: k, n }, c, f);
  }
  for (let i = 0; i < 12; i++) {
    const data = [1, 12, 13, 140, 141, 268, 269, 16524, 16525, 16653, 16654, 40000][i];
    const c = E.count(data, 12, 128), s = refCount(data, 12, 128);
    if (!c || c.pb.join() !== s.pb.join() || c.total !== s.total) diff('count 경계', { data }, c, s);
  }
  // 4. 블록 수 올림 · 입력 해석
  for (let i = 0; i < N; i++) {
    const bs = 2 ** R(9, 12), size = R(1, 50 * bs);
    if (E.blocksFor(size, bs) !== Math.floor((size + bs - 1) / bs)) diff('blocksFor', { size, bs }, E.blocksFor(size, bs), Math.floor((size + bs - 1) / bs));
  }
  const expect = (what, got, want) => { fixed++; if (JSON.stringify(got) !== JSON.stringify(want)) { if (bad++ < 30) console.log(`⚠️ ${what}\n  기대 ${JSON.stringify(want)}\n  실제 ${JSON.stringify(got)}`); } };
  [['16384', 16384], ['16,384', 16384], ['128^2', 16384], ['128*128', 16384], ['128×128', 16384], ['2^14', 16384], ['5개', 5], ['14번', 14], ['abc', null], ['', null], ['1.5', null]]
    .forEach(([v, w]) => expect(`fsyParseInt(${JSON.stringify(v)})`, E.parseInt(v), w));
  [['4096', 4096], ['4,096', 4096], ['4KiB', 4096], ['4KB', 4096], ['4K', 4096], ['2^12', 4096], ['1MiB', 2 ** 20], ['1.5MiB', 1.5 * 2 ** 20], ['512바이트', 512], ['0.5', null], ['x', null]]
    .forEach(([v, w]) => expect(`fsyParseSize(${JSON.stringify(v)})`, E.parseSize(v), w));
  [['2 13 18', [2, 13, 18]], ['2, 13, 18', [2, 13, 18]], ['2 → 13 → 18', [2, 13, 18]], ['2->13->18', [2, 13, 18]], ['1 60', [1, 60]], ['a b', null], ['', null]]
    .forEach(([v, w]) => expect(`fsyParseList(${JSON.stringify(v)})`, E.parseList(v), w));
  // 4-2. 비트맵: 무작위(2의 거듭제곱 아닌 값 포함) 엔진 = 참조
  for (let i = 0; i < N * 2; i++) {
    const bs = R(0, 1) ? 2 ** R(9, 16) : R(1, 70000);
    const cap = R(0, 2) ? R(0, 4096) * 2 ** R(10, 40) + (R(0, 1) ? R(0, bs * 20) : 0) : R(0, 10 ** 7);
    if (!Number.isSafeInteger(cap)) continue;
    const e = E.bitmap(cap, bs), r = refBitmap(cap, bs);
    if (JSON.stringify(e) !== JSON.stringify(r)) diff('bitmap', { cap, bs }, e, r);
  }
  // 4-3. 문제 생성기: 모든 탭에서 정답 표시가 자기 칸을 통과 · 풀이 화면 오류 없음, 비트맵 문제는 정수 · 조건 확인
  const GEN = Math.max(200, N), typeCnt = { basic: 0, ceil: 0, rev: 0 };
  let oddCap = 0;
  for (const kind of ['o2s', 's2o', 'cmd', 'range', 'locate', 'count', 'alloc', 'bitmap']) {
    const g = E.gen(kind, kind === 'bitmap' ? GEN * 3 : GEN);
    g.bad.forEach(b => diff('생성기', b, null, null));
    for (const it of g.items) {
      const { cap, bs, type, given, run } = it, r = refBitmap(cap, bs);
      const why = [];
      if (JSON.stringify(run) !== JSON.stringify(r)) why.push('계산 다름');
      if (!Number.isSafeInteger(cap) || cap % bs) why.push('용량이 블록 크기로 안 나눠짐');
      if (r.blocks % 8) why.push('블록 수가 8의 배수 아님');
      if (!(bs >= 512 && bs <= 65536 && (bs & (bs - 1)) === 0)) why.push('블록 크기');
      if (!/^\d+(MiB|GiB|TiB)$/.test(humanSize(cap)) || +humanSize(cap).replace(/\D/g, '') >= 1024) why.push('용량 표기 ' + humanSize(cap));
      if (type === 'ceil' ? r.bytes % bs === 0 : r.bytes % bs !== 0) why.push('올림 조건');
      if (type === 'rev' && !['bytes', 'store'].includes(given)) why.push('거꾸로 주는 값');
      if (why.length) diff('비트맵 생성기 ' + why.join(' · '), it, run, r);
      if (!it.ex) { typeCnt[type]++; if ((cap / 2 ** Math.floor(Math.log2(cap))) !== 1) oddCap++; }
    }
  }
  const tot = typeCnt.basic + typeCnt.ceil + typeCnt.rev;
  console.log(`  비트맵 생성기 ${tot}문제: 기본 ${typeCnt.basic} · 올림 ${typeCnt.ceil} · 거꾸로 ${typeCnt.rev} · 배수 용량 ${oddCap}`);
  if (typeCnt.ceil < tot * 0.15 || typeCnt.rev < tot * 0.15 || oddCap < tot * 0.08) diff('비트맵 비율', typeCnt, oddCap, null);
  // 5. 강의 예제 · 13장 문제 고정 검사
  const o = s => E.bitsToOct(s), y = s => E.bitsToSym(s);
  expect('p.54 chmod 755', y(E.octToBits('755')), 'rwxr-xr-x');
  expect('p.54 chmod 644', y(E.octToBits('644')), 'rw-r--r--');
  expect('p.51 -rw-r--r--', o(E.symToBits('-rw-r--r--')), '644');
  expect('p.54 rwx rw- r-- → 764', o(E.symToBits('rwx rw- r--')), '764');
  expect('OX -rw-r----- → 640', o(E.symToBits('-rw-r-----')), '640');
  expect('단답 -rwxr-x--x → 751', o(E.symToBits('-rwxr-x--x')), '751');
  expect('단답 chmod 754', y(E.octToBits('754')), 'rwxr-xr--');
  expect('OX 644 a+x → 755', o(E.apply(0o644, 'a+x').bits), '755');
  expect('OX 755 go-x → 744', o(E.apply(0o755, 'go-x').bits), '744');
  expect('단답 666 go-w → 644', o(E.apply(0o666, 'go-w').bits), '644');
  expect('p.53 644 u+x → 744', o(E.apply(0o644, 'u+x').bits), '744');
  expect('p.53 666 go-w → 644', o(E.apply(0o666, 'go-w').bits), '644');
  expect('p.53 750 a=r → 444', o(E.apply(0o750, 'a=r').bits), '444');
  expect('숫자 방식은 덮어씀', o(E.apply(0o777, '640').bits), '640');
  expect('여러 명령 u+x,go-w', o(E.apply(0o666, 'u+x,go-w').bits), '744');
  expect('o= (기타 권한 지움)', o(E.apply(0o757, 'o=').bits), '750');
  const rg = E.range(12, 128);
  expect('p.32 단계별 블록 수', [rg.direct, rg.single, rg.dbl, rg.tri, rg.total], [12, 128, 16384, 2097152, 2113676]);
  expect('단답 이중 간접 128×128', rg.dbl, 16384);
  expect('OX 13번째 블록은 단일 간접(13번)', [E.locate(13, 12, 128).ptr, E.locate(13, 12, 128).entries], [13, [1]]);
  expect('단답 200번째 → 14번', [E.locate(200, 12, 128).ptr, E.locate(200, 12, 128).entries], [14, [1, 60]]);
  expect('12번째 → 직접 12번', [E.locate(12, 12, 128).ptr, E.locate(12, 12, 128).level], [12, 0]);
  expect('140 · 141번째 경계', [E.locate(140, 12, 128).ptr, E.locate(141, 12, 128).ptr], [13, 14]);
  expect('16524 · 16525번째 경계', [E.locate(16524, 12, 128).entries, E.locate(16525, 12, 128).ptr], [[128, 128], 15]);
  expect('마지막 블록', E.locate(2113676, 12, 128).entries, [128, 128, 128]);
  expect('100KiB · 512바이트 → 200 + 3', (c => [c.data, c.pb, c.total])(E.count(E.blocksFor(100 * 1024, 512), 12, 128)), [200, [1, 2, 0], 203]);
  expect('직접만 (12블록)', E.count(12, 12, 128).ptr, 0);
  expect('p.22 연결 할당 Pics', E.linked(2, { 2: 13, 13: 18, 18: 12, 12: 7, 7: -1 }), [2, 13, 18, 12, 7]);
  expect('p.24 인덱스 블록 11', E.indexed([2, 13, 18, 12, 7, -1]), [2, 13, 18, 12, 7]);
  expect('고리는 null', E.linked(1, { 1: 2, 2: 1 }), null);
  expect('연습자료 8GiB · 4KiB → 2^21 · 262144바이트 · 64', E.bitmap(8 * 2 ** 30, 4096), { blocks: 2 ** 21, bits: 2 ** 21, bytes: 262144, store: 64 });
  expect('올림 512MiB · 64KiB → 1KiB · 1블록', E.bitmap(512 * 2 ** 20, 65536), { blocks: 8192, bits: 8192, bytes: 1024, store: 1 });
  expect('블록 수 8의 배수 아님 → 바이트 올림', E.bitmap(10 * 4096, 4096), { blocks: 10, bits: 10, bytes: 2, store: 1 });
  expect('2의 거듭제곱 아님 6GiB · 4KiB', E.bitmap(6 * 2 ** 30, 4096), { blocks: 1572864, bits: 1572864, bytes: 196608, store: 48 });
  expect('fsyParseInt 2^21개', E.parseInt('2^21개'), 2 ** 21);
  expect('fsyParseSize 256KiB · 256KB · 2^18', [E.parseSize('256KiB'), E.parseSize('256KB'), E.parseSize('2^18')], [262144, 262144, 262144]);
  expect('fsyParseSize 8GiB · 1TiB', [E.parseSize('8GiB'), E.parseSize('1TiB')], [2 ** 33, 2 ** 40]);
  const X = E.examples();
  expect('FSY_EXAMPLES 비트맵', X.bitmap.map(b => [b.cap, b.bs]), [[2 ** 33, 4096], [2 ** 29, 65536]]);
  expect('FSY_EXAMPLES 강의 값', [X.inode, X.linked.chain, X.indexed.index, X.indexed.list], [{ direct: 12, n: 128, bs: 512, ptrSize: 4 }, [2, 13, 18, 12, 7], 11, [2, 13, 18, 12, 7, -1]]);
  expect('registerPractice', E.registered(), { id: 'filesys', subject: '운영체제', exams: ['기말고사'] });
  console.log(bad ? `자체 검사 실패: ${bad}건 다름 (${N}회)`
    : `자체 검사 통과: 권한 변환 512가지 · chmod 명령 ${N * 4}회 · i-node 전수 열거 ${Math.max(20, N / 5)}회 · 큰 n 위치 · 개수 ${N}회 · 블록 수 올림 ${N}회 · 비트맵 ${N * 2}회 엔진 = 참조, 문제 생성기 탭마다 ${GEN}회(비트맵 ${GEN * 3}회), 강의 예제 · 입력 해석 고정 검사 ${fixed}건 통과`);
  return bad ? 1 : 0;
}

try {
  const [cmd, ...rest] = process.argv.slice(2);
  const code = cmd === 'chmod' ? cmdChmod(rest) : cmd === 'blocks' ? cmdBlocks(rest) : cmd === 'alloc' ? cmdAlloc(rest) : cmd === 'bitmap' ? cmdBitmap(rest) : cmd === '--self-test' ? cmdSelfTest(rest) : null;
  if (code === null) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 24).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2); }
  process.exit(code);
} catch (e) { console.error('오류: ' + e.message); process.exit(2); }
