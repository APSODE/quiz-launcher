// 9_파일시스템.js — quiz_launcher 플러그인: 파일시스템 계산 연습 (chmod 권한 8진수 ↔ rwx · 명령 적용, i-node 블록 개수, 연결 · 인덱스 할당)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 fsy / FSY 접두어.
// 규칙은 강의 13장(파일시스템) 기준:
//   - chmod (p.48~54): 대상 = 소유자(u) · 그룹(g) · 기타 사용자(o) · 모두(a), 권한 = 읽기 r(4) · 쓰기 w(2) · 실행 x(1).
//     숫자 방식은 묶음마다 4 · 2 · 1 을 더한 8진수 세 자리(예: rwx rw- r-- → 111 110 100 → 764), 문자 방식은 + (추가) · - (제거) · = (설정).
//     숫자 방식 명령(chmod 754)은 이전 권한과 상관없이 그 값으로 바꾼다. 권한 문자열 맨 앞 '-'(p.51 의 -rw-r--r--)는 파일 종류 자리라 답에 써도 · 빼도 맞음.
//   - 연결 할당 (p.22~23): 디렉터리 엔트리에 Start · End, 블록마다 다음 블록 주소, 끝은 EOF. k번째 블록은 Start 부터 링크를 따라 k개를 읽는다.
//   - 인덱스 할당 (p.24~25): 디렉터리 엔트리에 인덱스 블록 번호, 인덱스 블록에 데이터 블록 주소(끝 -1). 파일이 쓰는 블록 = 데이터 + 인덱스 블록 1개.
//   - i-node 다단계 인덱스 (p.31~32 그림): 1~12번 직접, 13번 단일 간접, 14번 이중 간접, 15번 삼중 간접, 포인터 블록 하나에 128칸(1~128번).
//     그림에 블록 크기는 없어 "블록 512바이트 · 포인터 4바이트 → 128칸"으로 둔다(설정에서 1 · 2 · 4KiB 블록으로 바꿀 수 있다).
//     필요한 블록 수에서 i-node 자체는 i-node 테이블에 있으므로 세지 않는다. 포인터 블록은 앞에서부터 꽉 채워 쓴다.
//   - 비트맵 크기 (강의 밖 예상 유형 — 13장 · 기출에 공식 없음, 연습자료 bitmap-size-and-block.png): 빈 공간 관리용 비트맵은 블록 하나에 1비트
//     (1 = 사용 중, 0 = 빈 블록). 전체 블록 수 = 용량 ÷ 블록 크기, 비트맵 = 블록 수 비트 = ⌈블록 수 ÷ 8⌉ 바이트,
//     저장 블록 수 = ⌈비트맵 바이트 ÷ 블록 크기⌉. 단위는 KB = KiB = 1,024바이트(2의 거듭제곱)로 보고 지문은 GiB · KiB 로 쓴다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 권한은 9비트 정수(소유자 r 이 256, 기타 x 가 1). tools/os-fs-calc.js 가 vm 에서 불러 참조 구현과 비교한다)
//   fsyOctToBits('754')        → 9비트 정수 (8진수 세 자리, 앞에 0 하나 허용. 아니면 null)
//   fsyBitsToOct(bits)         → '754'
//   fsySymToBits('rwxr-xr--')  → 9비트 정수 (맨 앞 파일 종류 '-' · 공백 허용, 자리마다 r/w/x 또는 '-'. 아니면 null)
//   fsyBitsToSym(bits)         → 'rwxr-xr--'
//   fsyApply(bits, cmd)        → { bits, steps: [{ clause, who, op, what, before, after }] } | null
//                                cmd = '754'(숫자 방식) 또는 'u+x' · 'go-w' · 'a=r' · 'ug+rw' (쉼표로 여러 개). 대상 생략은 받지 않는다(umask 는 강의 밖)
//   fsyInodeRange(direct, n)   → { direct, single, dbl, tri, total }   단계별로 가리킬 수 있는 데이터 블록 수 (n, n², n³)
//   fsyInodeLocate(k, direct, n) → { ptr, level, entries, from, to } | null   파일의 k번째(1부터) 데이터 블록:
//                                ptr = i-node 포인터 번호(직접은 k, 단일 direct+1, 이중 direct+2, 삼중 direct+3), level = 거치는 포인터 블록 수,
//                                entries = 거치는 포인터 블록마다 칸 번호(1~n, 위 단계부터), from ~ to = 그 단계가 맡는 블록 번호 범위
//   fsyInodeCount(data, direct, n) → { data, dd: [직접, 단일, 이중, 삼중 데이터 블록 수], pb: [단일, 이중, 삼중 포인터 블록 수], ptr, total } | null(너무 큼)
//                                단일 = 1, 이중 = 1 + ⌈남은/n⌉, 삼중 = 1 + ⌈남은/n²⌉ + ⌈남은/n⌉
//   fsyBlocksFor(size, bs)     → ⌈size / bs⌉
//   fsyLinked(start, next)     → 블록 순서 배열 (next = { 블록: 다음 블록, 끝은 -1 }, 고리 · 끊김이면 null)
//   fsyIndexed(list)           → 인덱스 블록 내용에서 -1 앞까지의 데이터 블록 배열
//   fsyBitmap(cap, bs)         → { blocks, bits, bytes, store }   blocks = ⌊cap ÷ bs⌋, bits = blocks, bytes = ⌈blocks ÷ 8⌉, store = ⌈bytes ÷ bs⌉ (정수 바이트)
//   fsyParseInt / fsyParseSize / fsyParseList / fsyParseOct / fsyParseSym   입력 해석 (실패 = null)
//   FSY_EXAMPLES               강의 예제
// ════════════════════════════════════════════════════════
const FSY_WHO = { u: 2, g: 1, o: 0 };                 // 묶음 자리 (소유자가 가장 높은 3비트)
const FSY_PERM = { r: 4, w: 2, x: 1 };
const FSY_WHO_NAME = { u: '소유자', g: '그룹', o: '기타 사용자' };

function fsyOctToBits(s) {
  const t = String(s == null ? '' : s).trim();
  if (!/^0?[0-7]{3}$/.test(t)) return null;
  const d = t.slice(-3);
  return (+d[0] << 6) | (+d[1] << 3) | +d[2];
}
function fsyBitsToOct(b) { return [(b >> 6) & 7, (b >> 3) & 7, b & 7].join(''); }
function fsySymToBits(s) {
  let t = String(s == null ? '' : s).replace(/\s+/g, '');
  if (t.length === 10 && t[0] === '-') t = t.slice(1);
  if (!/^[r-][w-][x-][r-][w-][x-][r-][w-][x-]$/.test(t)) return null;
  let b = 0;
  for (let i = 0; i < 9; i++) if (t[i] !== '-') b |= 1 << (8 - i);
  return b;
}
function fsyBitsToSym(b) {
  let s = '';
  for (let i = 0; i < 9; i++) s += (b >> (8 - i)) & 1 ? 'rwx'[i % 3] : '-';
  return s;
}
function fsyApply(bits, cmd) {
  const c = String(cmd == null ? '' : cmd).trim();
  const oct = fsyOctToBits(c);
  if (oct !== null) return { bits: oct, steps: [{ clause: c, who: 'ugo', op: '#', what: '', before: bits, after: oct }] };
  const steps = [];
  let cur = bits;
  for (const clause of c.split(',')) {
    const m = /^([ugoa]+)([+\-=])([rwx]*)$/.exec(clause.trim());
    if (!m || (m[2] !== '=' && !m[3])) return null;
    const who = m[1].includes('a') ? 'ugo' : ['u', 'g', 'o'].filter(w => m[1].includes(w)).join('');
    let mask = 0;
    for (const p of m[3]) mask |= FSY_PERM[p];
    const before = cur;
    for (const w of who) {
      const sh = FSY_WHO[w] * 3, old = (cur >> sh) & 7;
      const nv = m[2] === '+' ? old | mask : m[2] === '-' ? old & ~mask & 7 : mask;
      cur = (cur & ~(7 << sh)) | (nv << sh);
    }
    steps.push({ clause: clause.trim(), who, op: m[2], what: m[3], before, after: cur });
  }
  return { bits: cur, steps };
}
function fsyInodeRange(direct, n) {
  const r = { direct, single: n, dbl: n * n, tri: n * n * n };
  r.total = r.direct + r.single + r.dbl + r.tri;
  return r;
}
function fsyInodeLocate(k, direct, n) {
  if (!Number.isInteger(k) || k < 1) return null;
  if (k <= direct) return { ptr: k, level: 0, entries: [], from: 1, to: direct };
  let r = k - direct, base = direct;
  for (let level = 1; level <= 3; level++) {
    const span = n ** level;
    if (r <= span) {
      const entries = [];
      let x = r - 1;
      for (let l = level - 1; l >= 0; l--) { const p = n ** l; entries.push(Math.floor(x / p) + 1); x %= p; }
      return { ptr: direct + level, level, entries, from: base + 1, to: base + span };
    }
    r -= span; base += span;
  }
  return null;
}
function fsyInodeCount(data, direct, n) {
  if (!Number.isInteger(data) || data < 0) return null;
  let r = data;
  const take = cap => { const t = Math.min(r, cap); r -= t; return t; };
  const dd = [take(direct), take(n), take(n * n), take(n * n * n)];
  if (r > 0) return null;
  const pb = [dd[1] ? 1 : 0, dd[2] ? 1 + Math.ceil(dd[2] / n) : 0, dd[3] ? 1 + Math.ceil(dd[3] / (n * n)) + Math.ceil(dd[3] / n) : 0];
  const ptr = pb[0] + pb[1] + pb[2];
  return { data, dd, pb, ptr, total: data + ptr };
}
function fsyBlocksFor(size, bs) { return Math.ceil(size / bs); }
function fsyLinked(start, next) {
  const out = [], seen = new Set();
  let b = start;
  while (b !== -1) {
    if (seen.has(b) || !(b in next)) return null;
    seen.add(b); out.push(b); b = next[b];
  }
  return out;
}
function fsyIndexed(list) { const i = list.indexOf(-1); return (i < 0 ? list : list.slice(0, i)).slice(); }
function fsyBitmap(capBytes, blockBytes) {
  const blocks = Math.floor(capBytes / blockBytes), bytes = Math.ceil(blocks / 8);
  return { blocks, bits: blocks, bytes, store: Math.ceil(bytes / blockBytes) };
}

// ── 입력 해석 ──
// 정수: 1,234 · 1234개 · 2^14 · 128^2 · 128*128 · 128×128 (곱은 2개 이상도 됨)
function fsyParseInt(v) {
  const s = String(v == null ? '' : v).replace(/[\s,]/g, '').replace(/(개|번째|번|블록|칸)$/, '').replace(/×/g, '*');
  if (!s || !/^[\d^*]+$/.test(s)) return null;
  let r = 1;
  for (const f of s.split('*')) {
    const m = /^(\d+)(?:\^(\d+))?$/.exec(f);
    if (!m) return null;
    r *= m[2] ? (+m[1]) ** +m[2] : +m[1];
  }
  return Number.isSafeInteger(r) ? r : null;
}
// 크기(바이트): 1,082,202,112 · 4096바이트 · 4KiB · 4KB · 4K · 1.5MiB · 2^30 · 2^30B (K/M/G 는 1,024 기준)
function fsyParseSize(v) {
  const s = String(v == null ? '' : v).replace(/[\s,]/g, '');
  let m = /^2\^(\d+)(B|바이트)?$/i.exec(s);
  if (m) return 2 ** +m[1];
  m = /^(\d+(?:\.\d+)?)(?:(K|M|G|T)(?:i?B)?|B|바이트)?$/i.exec(s);
  if (!m) return null;
  const mul = m[2] ? 1024 ** ('KMGT'.indexOf(m[2].toUpperCase()) + 1) : 1, x = +m[1] * mul;
  return Number.isSafeInteger(x) ? x : null;
}
function fsyParseList(v) {
  const t = String(v == null ? '' : v).replace(/->/g, ' ').split(/[\s,→>·]+/).filter(Boolean);
  return t.length && t.every(x => /^-?\d+$/.test(x)) ? t.map(Number) : null;
}
function fsyParseOct(v) { return fsyOctToBits(String(v == null ? '' : v).replace(/\s+/g, '')); }
function fsyParseSym(v) { return fsySymToBits(v); }

const FSY_EXAMPLES = {
  // p.54 숫자 방식 예제, p.51 문자 형식 예, p.54 rwx rw- r-- → 764
  o2s: [{ oct: '755', src: 'p.54' }, { oct: '644', src: 'p.54' }],
  s2o: [{ sym: '-rw-r--r--', src: 'p.51' }, { sym: 'rwxrw-r--', src: 'p.54' }],
  // p.53 문자 방식 예제 (시작 권한은 강의에 없어 644 로 둔다)
  cmd: [{ start: '644', cmd: 'u+x', src: 'p.53' }, { start: '644', cmd: 'go-w', src: 'p.53' }, { start: '644', cmd: 'a=r', src: 'p.53' }, { start: '644', cmd: '755', src: 'p.54' }],
  inode: { direct: 12, n: 128, bs: 512, ptrSize: 4 },     // p.32 그림
  locate: [13, 200],
  count: { size: 100 * 1024 },
  linked: { name: 'Pics', start: 2, end: 7, chain: [2, 13, 18, 12, 7] },   // p.22
  indexed: { name: 'Pics', index: 11, list: [2, 13, 18, 12, 7, -1] },       // p.24
  // 비트맵: 연습자료 1.6 예시(8GiB · 4KiB → 2^21개 · 256KiB · 64블록)와 올림 예(512MiB · 64KiB → 1KiB · 1블록)
  bitmap: [{ cap: 8 * 2 ** 30, bs: 4096, src: '연습자료 예시' }, { cap: 512 * 2 ** 20, bs: 65536, src: '올림 예' }],
};

// ════════════════════════════════════════════════════════
//  문제 만들기
// ════════════════════════════════════════════════════════
function fsyPick(a) { return a[prRand(0, a.length - 1)]; }
function fsyComma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fsyShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = prRand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function fsyHuman(b) {
  for (const [m, u] of [[2 ** 40, 'TiB'], [2 ** 30, 'GiB'], [2 ** 20, 'MiB'], [2 ** 10, 'KiB']]) if (b >= m && b % m === 0) return fsyComma(b / m) + u;
  return fsyComma(b) + '바이트';
}
function fsyRandDigit() { return fsyPick([7, 7, 6, 6, 5, 5, 4, 4, 0, 0, 1, 2, 3]); }
function fsyRandBits() {
  for (;;) {
    const b = (fsyPick([7, 7, 6, 6, 5, 4]) << 6) | (fsyRandDigit() << 3) | fsyRandDigit();
    if (b !== 0o777 || !prRand(0, 4)) return b;
  }
}
function fsyInodeParams(ex) {
  if (ex || FSY.opt.n === '128') return { direct: 12, n: 128, bs: 512, ptrSize: 4 };
  const bs = fsyPick([1024, 2048, 4096]);
  return { direct: 12, n: bs / 4, bs, ptrSize: 4 };
}

function fsyMakeO2s(ex) {
  if (ex) { const e = FSY_EXAMPLES.o2s[FSY.exi.o2s++ % FSY_EXAMPLES.o2s.length]; return { bits: fsyOctToBits(e.oct), name: `강의 예제 (${e.src})` }; }
  return { bits: fsyRandBits() };
}
function fsyMakeS2o(ex) {
  if (ex) { const e = FSY_EXAMPLES.s2o[FSY.exi.s2o++ % FSY_EXAMPLES.s2o.length]; return { bits: fsySymToBits(e.sym), lead: e.sym.length === 10, name: `강의 예제 (${e.src})` }; }
  return { bits: fsyRandBits(), lead: !!prRand(0, 2) };
}
function fsyRandClause() {
  const who = fsyPick(['u', 'g', 'o', 'a', 'u', 'g', 'o', 'go', 'ug', 'a']);
  const op = fsyPick(['+', '+', '+', '-', '-', '-', '=']);
  const what = fsyPick(['r', 'w', 'x', 'r', 'w', 'x', 'rw', 'rx', 'wx', 'rwx']);
  return who + op + what;
}
function fsyMakeCmd(ex) {
  let start, cmd, name;
  if (ex) {
    const e = FSY_EXAMPLES.cmd[FSY.exi.cmd++ % FSY_EXAMPLES.cmd.length];
    start = fsyOctToBits(e.start); cmd = e.cmd; name = `강의 예제 (${e.src}, 시작 권한은 임의로 644)`;
  } else {
    for (let t = 0; t < 50; t++) {
      start = fsyRandBits();
      cmd = !prRand(0, 5) ? fsyBitsToOct(fsyRandBits()) : fsyRandClause();
      if (fsyApply(start, cmd).bits !== start || t > 40) break;   // 바뀌는 게 없는 명령은 되도록 피한다
    }
  }
  return { start, cmd, startSym: ex ? false : !!prRand(0, 1), run: fsyApply(start, cmd), name };
}
function fsyMakeRange(ex) {
  const p = fsyInodeParams(ex);
  return Object.assign(p, { run: fsyInodeRange(p.direct, p.n), name: ex ? '강의 그림 (p.32)' : '' });
}
function fsyMakeLocate(ex) {
  const p = fsyInodeParams(ex), R = fsyInodeRange(p.direct, p.n);
  let k;
  if (ex) k = FSY_EXAMPLES.locate[FSY.exi.locate++ % FSY_EXAMPLES.locate.length];
  else {
    const lv = fsyPick([0, 1, 1, 1, 2, 2, 2, 2, 3, 3]);
    const lo = [1, p.direct + 1, p.direct + R.single + 1, p.direct + R.single + R.dbl + 1][lv];
    const hi = [p.direct, p.direct + R.single, p.direct + R.single + R.dbl, R.total][lv];
    k = prRand(0, 5) ? prRand(lo, hi) : fsyPick([lo, hi]);     // 가끔 경계값
  }
  return Object.assign(p, { k, run: fsyInodeLocate(k, p.direct, p.n), name: ex ? `p.32 그림 기준${k === 200 ? ' (13장 단답 문제)' : ''}` : '' });
}
function fsyMakeCount(ex) {
  const p = fsyInodeParams(ex), n = p.n;
  let size;
  if (ex) size = FSY_EXAMPLES.count.size;
  else {
    const lv = fsyPick([0, 1, 1, 2, 2, 2, 3]);
    const lo = [1, p.direct + 1, p.direct + n + 1, p.direct + n + n * n + 1][lv];
    const hi = [p.direct, p.direct + n, p.direct + n + n * n, p.direct + n + n * n + Math.min(n * n * n, 4 * n * n)][lv];
    const D = prRand(lo, hi);
    if (prRand(0, 1)) {                   // KiB 단위로 딱 떨어지는 크기 (블록 수는 올림)
      const kib = Math.max(1, Math.round(D * p.bs / 1024) - prRand(0, 1));
      size = kib * 1024;
    } else size = (D - 1) * p.bs + prRand(1, p.bs);
    if (fsyBlocksFor(size, p.bs) > p.direct + n + n * n + n * n * n) size = (D - 1) * p.bs + 1;
  }
  const data = fsyBlocksFor(size, p.bs);
  return Object.assign(p, { size, data, run: fsyInodeCount(data, p.direct, p.n), name: ex ? 'p.32 그림 기준 (파일 크기는 임의)' : '' });
}
function fsyMakeAlloc(ex) {
  let how, blocks, idx = null, name = '', fname = 'A';
  if (ex) {
    how = FSY.exi.alloc++ % 2 ? 'indexed' : 'linked';
    if (how === 'linked') { blocks = FSY_EXAMPLES.linked.chain.slice(); name = '강의 예제 (p.22)'; }
    else { blocks = fsyIndexed(FSY_EXAMPLES.indexed.list); idx = FSY_EXAMPLES.indexed.index; name = '강의 예제 (p.24)'; }
    fname = 'Pics';
  } else {
    how = prRand(0, 1) ? 'linked' : 'indexed';
    const all = fsyShuffle([...Array(20).keys()]), cnt = prRand(4, 7);
    blocks = all.slice(0, cnt);
    if (how === 'indexed') idx = all[cnt];
    fname = fsyPick(['A', 'B', 'Pics', 'data', 'memo']);
  }
  const n = blocks.length, next = {};
  blocks.forEach((b, i) => { next[b] = i + 1 < n ? blocks[i + 1] : -1; });
  const k = ex ? 3 : prRand(2, n - 1), j = ex ? 2 : prRand(1, n - 2);
  return { how, blocks, next, idx, fname, k, j, list: how === 'indexed' ? blocks.concat([-1]) : null, name };
}
// 비트맵: 용량 = h × (MiB · GiB · TiB), 블록 512B ~ 64KiB. type = basic(딱 떨어짐) · ceil(저장 블록 수 올림) · rev(거꾸로 용량 구하기)
const FSY_BM_H2 = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512], FSY_BM_HX = [3, 5, 6, 10, 12, 20, 24, 48, 96, 192, 320, 384];
function fsyBmOk(type, cap, bs) {
  const R = fsyBitmap(cap, bs);
  if (cap % bs || R.blocks % 8 || R.blocks < 8 || R.store > 8192) return false;
  return type === 'ceil' ? R.bytes % bs !== 0 : R.bytes % bs === 0;
}
function fsyMakeBitmap(ex) {
  let cap, bs, type, given = 'cap', name = '';
  if (ex) {
    const e = FSY_EXAMPLES.bitmap[FSY.exi.bitmap++ % FSY_EXAMPLES.bitmap.length];
    cap = e.cap; bs = e.bs; type = fsyBitmap(cap, bs).bytes % bs ? 'ceil' : 'basic'; name = e.src;
  } else {
    type = fsyPick(['basic', 'basic', 'ceil', 'rev']);
    const hs = prRand(0, 3) ? FSY_BM_H2 : FSY_BM_HX;      // 가끔 3 · 5 · 6 · 12 같은 배수 용량
    for (let t = 0; !cap; t++) {
      bs = 2 ** prRand(9, 16);
      const cand = [];
      for (const U of [20, 30, 40]) for (const h of (t > 20 ? FSY_BM_H2 : hs)) {
        if (U === 40 && h > 16) continue;
        if (fsyBmOk(type === 'ceil' ? 'ceil' : 'basic', h * 2 ** U, bs)) cand.push(h * 2 ** U);
      }
      if (cand.length) cap = fsyPick(cand);
    }
    if (type === 'rev') given = prRand(0, 1) ? 'bytes' : 'store';
  }
  return { cap, bs, type, given, run: fsyBitmap(cap, bs), name };
}

// ════════════════════════════════════════════════════════
//  채점 칸 [key, label, 정답 표시, check, placeholder, cls]
// ════════════════════════════════════════════════════════
function fsyIntChk(n) { return v => fsyParseInt(v) === n; }
function fsySizeChk(b) { return v => fsyParseSize(v) === b; }
function fsyListChk(l) { return v => { const g = fsyParseList(v); return !!g && g.join(',') === l.join(','); }; }
function fsyOctChk(b) { return v => fsyParseOct(v) === b; }
function fsySymChk(b) { return v => fsyParseSym(v) === b; }
const FSY_FIELDS = {
  o2s: S => [['sym', '권한 문자열 (rwx 9자리)', fsyBitsToSym(S.bits), fsySymChk(S.bits), '예: rw-r--r--', 'wide']],
  s2o: S => [['oct', '숫자 방식 (8진수 3자리)', fsyBitsToOct(S.bits), fsyOctChk(S.bits), '예: 644']],
  cmd: S => [
    ['oct', '실행 후 권한 — 숫자 방식', fsyBitsToOct(S.run.bits), fsyOctChk(S.run.bits), '예: 644'],
    ['sym', '실행 후 권한 — 문자열', fsyBitsToSym(S.run.bits), fsySymChk(S.run.bits), '예: rw-r--r--'],
  ],
  range: S => {
    const R = S.run;
    return [
      ['n', '포인터 블록 하나의 칸 수', fsyComma(S.n), fsyIntChk(S.n), '예: 128'],
      ['direct', `직접 블록 (1~${S.direct}번)`, fsyComma(R.direct), fsyIntChk(R.direct)],
      ['single', `단일 간접 (${S.direct + 1}번)`, fsyComma(R.single), fsyIntChk(R.single)],
      ['dbl', `이중 간접 (${S.direct + 2}번)`, fsyComma(R.dbl), fsyIntChk(R.dbl), '예: 128^2'],
      ['tri', `삼중 간접 (${S.direct + 3}번)`, fsyComma(R.tri), fsyIntChk(R.tri), '예: 128^3'],
      ['total', '합계 (데이터 블록 수)', fsyComma(R.total), fsyIntChk(R.total)],
      ['max', '최대 파일 크기 (바이트)', fsyComma(R.total * S.bs), fsySizeChk(R.total * S.bs), '예: 1,234,567 · 2^20', 'wide'],
    ];
  },
  locate: S => {
    const R = S.run, F = [
      ['ptr', 'i-node 포인터 번호', String(R.ptr), fsyIntChk(R.ptr), `1 ~ ${S.direct + 3}`],
      ['level', '거치는 포인터(인덱스) 블록 수', String(R.level), fsyIntChk(R.level), '0 ~ 3'],
    ];
    if (R.level) F.push(['ent', '포인터 블록의 칸 번호 (위 단계부터)', R.entries.join(' '), fsyListChk(R.entries), R.level > 1 ? '예: 1 60' : '예: 60', 'wide']);
    return F;
  },
  count: S => {
    const R = S.run;
    return [
      ['data', '데이터 블록 수', fsyComma(R.data), fsyIntChk(R.data)],
      ['ptr', '포인터(인덱스) 블록 수', fsyComma(R.ptr), fsyIntChk(R.ptr)],
      ['total', '전체 블록 수', fsyComma(R.total), fsyIntChk(R.total)],
    ];
  },
  alloc: S => {
    const n = S.blocks.length;
    if (S.how === 'linked') return [
      ['order', '파일의 블록 순서', S.blocks.join(' → '), fsyListChk(S.blocks), '예: 2 13 18', 'wide'],
      ['n', '데이터 블록 수', String(n), fsyIntChk(n)],
      ['k', `${S.k}번째 블록을 읽을 때 읽는 블록 수`, String(S.k), fsyIntChk(S.k)],
      ['lost', `${S.j}번째 블록의 링크 손상 시 따라갈 수 없는 블록 수`, String(n - S.j), fsyIntChk(n - S.j)],
    ];
    return [
      ['order', '파일의 블록 순서', S.blocks.join(' → '), fsyListChk(S.blocks), '예: 2 13 18', 'wide'],
      ['n', '데이터 블록 수', String(n), fsyIntChk(n)],
      ['used', '파일이 쓰는 전체 블록 수 (인덱스 블록 포함)', String(n + 1), fsyIntChk(n + 1)],
      ['k', `${S.k}번째 블록을 읽을 때 읽는 블록 수`, '2', fsyIntChk(2)],
    ];
  },
  bitmap: S => {
    const R = S.run;
    const blk = ['blocks', '전체 블록 수 (개)', fsyComma(R.blocks), fsyIntChk(R.blocks), '예: 2,097,152 · 2^21'];
    const bm = ['bytes', '비트맵 크기 (바이트)', fsyHuman(R.bytes), fsySizeChk(R.bytes), '예: 256KiB · 2^18 · 262144'];
    const st = ['store', '비트맵 저장 블록 수 (개)', fsyComma(R.store), fsyIntChk(R.store), '예: 64'];
    if (S.type !== 'rev') return [blk, bm, st];
    const cap = ['cap', '디스크 전체 용량', fsyHuman(S.cap), fsySizeChk(S.cap), '예: 8GiB · 2^33'];
    return S.given === 'bytes' ? [blk, cap] : [bm, blk, cap];
  },
};

// ════════════════════════════════════════════════════════
//  문제 · 풀이 화면
// ════════════════════════════════════════════════════════
function fsyCode(s) { return `<code class="fsy-mono">${escHtml(s)}</code>`; }
// 권한 비트 표: 행 = 소유자 · 그룹 · 기타, 열 = r(4) w(2) x(1) · 합 · 문자. prev 가 있으면 바뀐 비트를 칠한다
function fsyBitTable(bits, prev) {
  const rows = ['u', 'g', 'o'].map(w => {
    const sh = FSY_WHO[w] * 3, d = (bits >> sh) & 7, pd = prev == null ? null : (prev >> sh) & 7;
    const cells = [4, 2, 1].map(v => {
      const on = d & v ? 1 : 0, chg = pd !== null && ((pd & v ? 1 : 0) !== on);
      return `<td class="${on ? 'on' : 'off'}${chg ? ' chg' : ''}">${on}</td>`;
    }).join('');
    const parts = [4, 2, 1].filter(v => d & v);
    const sum = `${parts.length ? parts.join(' + ') : '0'}${parts.length > 1 ? ' = ' + d : ''}`;
    const before = pd === null ? '' : `<td>${fsyBitsToSym(pd << 6).slice(0, 3)} (${pd})</td>`;
    return `<tr><th>${FSY_WHO_NAME[w]} (${w})</th>${before}${cells}<td>${sum}</td><td class="fsy-mono"><b>${fsyBitsToSym(d << 6).slice(0, 3)}</b></td><td><b>${d}</b></td></tr>`;
  }).join('');
  return `<div class="pr-tablewrap"><table class="pr-table fsy-bt"><tr><th>대상</th>${prev == null ? '' : '<th>이전</th>'}<th>r (4)</th><th>w (2)</th><th>x (1)</th><th>합</th><th>문자</th><th>숫자</th></tr>${rows}</table></div>`;
}
function fsySol(final, steps, tip) {
  return `<div class="fsy-final">답: ${final}</div><ol class="fsy-steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>${tip ? `<div class="pr-sub">💡 ${tip}</div>` : ''}`;
}
// x = m × 2^e (m 홀수) → '2<sup>e</sup>' 또는 'm × 2<sup>e</sup>'
function fsyPow(x) {
  let m = x, e = 0;
  while (m > 1 && m % 2 === 0) { m /= 2; e++; }
  return m === 1 ? `2<sup>${e}</sup>` : e ? `${fsyComma(m)} × 2<sup>${e}</sup>` : fsyComma(m);
}
function fsyBytesTxt(b) { const h = fsyHuman(b), c = fsyComma(b) + '바이트'; return h === c ? c : `${c} = ${h}`; }
function fsyBinGroups(b) { return [(b >> 6) & 7, (b >> 3) & 7, b & 7].map(d => d.toString(2).padStart(3, '0')).join(' '); }

const FSY_VIEWS = [['o2s', '🔢 8진수 → rwx'], ['s2o', '🔤 rwx → 8진수'], ['cmd', '⌨️ chmod 명령 적용'], ['range', '📐 i-node 최대 블록 수'],
  ['locate', '🧭 n번째 블록 찾기'], ['count', '🧱 필요한 블록 수'], ['alloc', '🔗 연결 · 인덱스 할당'], ['bitmap', '🗺️ 비트맵 크기'], ['mix', '🎲 섞어서']];
const FSY_KINDS = ['o2s', 's2o', 'cmd', 'range', 'locate', 'count', 'alloc', 'bitmap'];
const FSY_MODES = {
  o2s: {
    title: '🔢 숫자 방식(8진수) → 권한 문자열', make: fsyMakeO2s,
    given: S => `${fsyCode(`chmod ${fsyBitsToOct(S.bits)} 파일명`)}을 실행한 뒤의 권한을 <b>rwx 문자 9자리</b>로 쓰세요.`,
    rule: '읽기 r = 4, 쓰기 w = 2, 실행 x = 1. 숫자 한 자리를 4 · 2 · 1의 합으로 나눠 켜진 자리에 문자를, 꺼진 자리에 -를 씁니다.',
    exp: S => fsySol(fsyCode(fsyBitsToSym(S.bits)), [
      `세 자리를 소유자 · 그룹 · 기타 사용자 순서로 나눕니다: ${fsyBitsToOct(S.bits).split('').join(' · ')}`,
      `자리마다 2진수 3비트로 바꿉니다: ${fsyBitsToOct(S.bits).split('').join(' ')} → <b>${fsyBinGroups(S.bits)}</b>`,
      `1인 비트는 r · w · x, 0인 비트는 -로 씁니다 → <b>${fsyBitsToSym(S.bits).replace(/(...)(?=.)/g, '$1 ')}</b>`,
    ]) + fsyBitTable(S.bits),
  },
  s2o: {
    title: '🔤 권한 문자열 → 숫자 방식(8진수)', make: fsyMakeS2o,
    given: S => `권한 ${fsyCode((S.lead ? '-' : '') + fsyBitsToSym(S.bits))}을 숫자(8진수) 방식으로 쓰세요.${S.lead ? '<br><span class="pr-sub">맨 앞 -는 파일 종류 자리라 권한 9자리에 들어가지 않습니다.</span>' : ''}`,
    rule: '세 글자씩 소유자 · 그룹 · 기타 사용자로 나누고, 묶음마다 r = 4 · w = 2 · x = 1을 더합니다.',
    exp: S => fsySol(fsyCode(fsyBitsToOct(S.bits)), [
      `세 글자씩 나눕니다: <b>${fsyBitsToSym(S.bits).replace(/(...)(?=.)/g, '$1 ')}</b>`,
      `문자가 있으면 1, -이면 0 → <b>${fsyBinGroups(S.bits)}</b>`,
      `묶음마다 4 · 2 · 1을 더합니다 → <b>${fsyBitsToOct(S.bits).split('').join(' ')}</b>`,
    ]) + fsyBitTable(S.bits),
  },
  cmd: {
    title: '⌨️ chmod 명령 적용', make: fsyMakeCmd,
    given: S => `현재 권한이 ${fsyCode(S.startSym ? '-' + fsyBitsToSym(S.start) : fsyBitsToOct(S.start))}인 파일에 ${fsyCode(`chmod ${S.cmd} 파일명`)}을 실행했습니다. 실행 후 권한을 쓰세요.`,
    rule: 'u = 소유자, g = 그룹, o = 기타 사용자, a = 모두 · + 권한 추가, - 권한 제거, = 권한 설정(나머지는 지움). 숫자 방식은 이전 권한과 상관없이 그 값으로 바꿉니다.',
    exp: S => {
      const R = S.run, st = R.steps[0], steps = [`시작 권한 = ${fsyBitsToOct(S.start)} = <b>${fsyBitsToSym(S.start)}</b>`];
      if (st.op === '#') steps.push(`숫자 방식이므로 이전 권한과 상관없이 <b>${fsyBitsToOct(R.bits)}</b>로 바뀝니다.`);
      else R.steps.forEach(s => {
        const who = s.who.split('').map(w => FSY_WHO_NAME[w]).join(' · ');
        const what = s.what ? s.what.split('').map(p => `${p}(${FSY_PERM[p]})`).join(' · ') : '없음';
        const act = s.op === '+' ? `${who}에게 ${what}을(를) 추가합니다` : s.op === '-' ? `${who}에게서 ${what}을(를) 제거합니다`
          : `${who}의 권한을 ${what}(으)로 설정합니다(나머지 권한은 지웁니다)`;
        steps.push(`${fsyCode(s.clause)}: ${act} → <b>${fsyBitsToSym(s.after)}</b>`);
      });
      steps.push(`묶음마다 4 · 2 · 1을 더하면 <b>${fsyBitsToOct(R.bits)}</b>입니다.`);
      return fsySol(`${fsyCode(fsyBitsToOct(R.bits))} = ${fsyCode(fsyBitsToSym(R.bits))}`, steps, '노란 칸은 명령으로 바뀐 비트입니다.') + fsyBitTable(R.bits, S.start);
    },
  },
  range: {
    title: '📐 i-node로 가리킬 수 있는 최대 블록 수', make: fsyMakeRange,
    given: S => `블록 크기 <b>${fsyHuman(S.bs)}</b>, 블록 주소(포인터) <b>${S.ptrSize}바이트</b>입니다.<br>
      i-node 포인터: 1~${S.direct}번 직접, ${S.direct + 1}번 단일 간접, ${S.direct + 2}번 이중 간접, ${S.direct + 3}번 삼중 간접 (p.32 그림 구조)`,
    rule: '포인터 블록 하나의 칸 수 n = 블록 크기 ÷ 포인터 크기. 단일 간접은 n개, 이중 간접은 n × n개, 삼중 간접은 n × n × n개의 데이터 블록을 가리킵니다.',
    exp: S => {
      const R = S.run, n = S.n;
      return fsySol(`${fsyComma(R.total)}블록, 최대 ${fsyComma(R.total * S.bs)}바이트`, [
        `n = ${fsyComma(S.bs)} ÷ ${S.ptrSize} = <b>${fsyComma(n)}</b>칸`,
        `직접 블록: 포인터 ${S.direct}개가 데이터 블록을 바로 가리킴 → <b>${R.direct}</b>`,
        `단일 간접: 포인터 블록 1개 × ${fsyComma(n)}칸 → <b>${fsyComma(R.single)}</b>`,
        `이중 간접: ${fsyComma(n)} × ${fsyComma(n)} = <b>${fsyComma(R.dbl)}</b>`,
        `삼중 간접: ${fsyComma(n)} × ${fsyComma(n)} × ${fsyComma(n)} = <b>${fsyComma(R.tri)}</b>`,
        `합계 = ${R.direct} + ${fsyComma(R.single)} + ${fsyComma(R.dbl)} + ${fsyComma(R.tri)} = <b>${fsyComma(R.total)}</b>블록`,
        `최대 파일 크기 = ${fsyComma(R.total)} × ${fsyComma(S.bs)} = <b>${fsyComma(R.total * S.bs)}바이트</b>`,
      ], '간접 단계가 하나 늘 때마다 가리킬 수 있는 블록 수가 n배가 됩니다. 소형 파일은 직접 블록만으로, 대형 파일은 간접 블록으로 관리합니다(p.31).');
    },
  },
  locate: {
    title: '🧭 파일의 n번째 데이터 블록 찾기', make: fsyMakeLocate,
    given: S => `i-node 포인터: 1~${S.direct}번 직접, ${S.direct + 1}번 단일 간접, ${S.direct + 2}번 이중 간접, ${S.direct + 3}번 삼중 간접.
      포인터 블록 하나에 <b>${fsyComma(S.n)}칸</b>(1~${fsyComma(S.n)}번)이 있습니다.<br>파일의 <b>${fsyComma(S.k)}번째</b> 데이터 블록을 찾으려면?`,
    rule: '직접 블록이 1~12번째, 단일 간접이 그다음 n개, 이중 간접이 그다음 n²개, 삼중 간접이 그다음 n³개를 맡습니다. 칸 번호는 그 단계 안에서 몇 번째인지로 구합니다.',
    exp: S => {
      const R = S.run, n = S.n, names = ['직접 블록', '단일 간접', '이중 간접', '삼중 간접'];
      const R0 = fsyInodeRange(S.direct, n), bounds = [S.direct, S.direct + R0.single, S.direct + R0.single + R0.dbl, R0.total];
      const steps = [`단계별 범위: 직접 1~${S.direct} · 단일 간접 ${S.direct + 1}~${fsyComma(bounds[1])} · 이중 간접 ${fsyComma(bounds[1] + 1)}~${fsyComma(bounds[2])} · 삼중 간접 ${fsyComma(bounds[2] + 1)}~${fsyComma(bounds[3])}`,
        `${fsyComma(S.k)}번째는 <b>${names[R.level]}</b> 범위(${fsyComma(R.from)}~${fsyComma(R.to)})이므로 i-node <b>${R.ptr}번</b> 포인터를 씁니다.`];
      if (R.level) {
        const r = S.k - R.from + 1;
        steps.push(`그 단계 안에서 ${fsyComma(S.k)} − ${fsyComma(R.from - 1)} = <b>${fsyComma(r)}번째</b>입니다.`);
        let x = r - 1;
        for (let l = R.level - 1; l >= 0; l--) {
          const p = n ** l, e = Math.floor(x / p) + 1;
          steps.push(l ? `${R.level - l}단계 포인터 블록: ⌊${fsyComma(x)} ÷ ${fsyComma(p)}⌋ + 1 = <b>${e}번 칸</b> (나머지 ${fsyComma(x % p)})` : `${R.level}단계(마지막) 포인터 블록: ${fsyComma(x)} + 1 = <b>${e}번 칸</b> → 데이터 블록`);
          x %= p;
        }
        steps.push(`거치는 포인터 블록은 <b>${R.level}개</b>입니다.`);
      } else steps.push('직접 블록이라 포인터 블록을 거치지 않습니다(<b>0개</b>).');
      return fsySol(`${R.ptr}번 포인터 (${names[R.level]})${R.level ? `, 칸 ${R.entries.join(' → ')}` : ''}`, steps, '칸 번호 계산은 (그 단계 안 순번 − 1)을 n진수로 쓴 뒤 자리마다 1을 더한 것과 같습니다.');
    },
  },
  count: {
    title: '🧱 파일 크기 → 필요한 블록 수', make: fsyMakeCount,
    given: S => `파일 크기 <b>${fsyHuman(S.size)}</b>${S.size >= 1024 && S.size % 1024 === 0 ? ` (= ${fsyComma(S.size)}바이트)` : ''}, 블록 크기 <b>${fsyHuman(S.bs)}</b>, 포인터 블록 하나에 <b>${fsyComma(S.n)}칸</b>입니다.<br>
      i-node 포인터: 1~${S.direct}번 직접, ${S.direct + 1}번 단일 간접, ${S.direct + 2}번 이중 간접, ${S.direct + 3}번 삼중 간접. 파일을 저장하는 데 필요한 블록 수는? (i-node 자체는 세지 않습니다)`,
    rule: '데이터 블록 = ⌈파일 크기 ÷ 블록 크기⌉. 직접 블록을 먼저 다 쓰고, 넘치면 단일 → 이중 → 삼중 간접 순서로 포인터 블록을 앞에서부터 채웁니다.',
    exp: S => {
      const R = S.run, n = S.n, steps = [`데이터 블록 = ⌈${fsyComma(S.size)} ÷ ${fsyComma(S.bs)}⌉ = <b>${fsyComma(R.data)}</b>개`,
        `직접 블록: ${R.dd[0]}개 (포인터 블록 0개)`];
      if (R.dd[1]) steps.push(`단일 간접: 남은 데이터 블록 ${fsyComma(R.dd[1])}개 (최대 ${fsyComma(n)}) → 포인터 블록 <b>1개</b>`);
      if (R.dd[2]) steps.push(`이중 간접: 남은 ${fsyComma(R.dd[2])}개 → 맨 위 포인터 블록 1개 + 아래 포인터 블록 ⌈${fsyComma(R.dd[2])} ÷ ${fsyComma(n)}⌉ = ${fsyComma(Math.ceil(R.dd[2] / n))}개 → <b>${fsyComma(R.pb[1])}개</b>`);
      if (R.dd[3]) steps.push(`삼중 간접: 남은 ${fsyComma(R.dd[3])}개 → 맨 위 1개 + 가운데 ⌈${fsyComma(R.dd[3])} ÷ ${fsyComma(n * n)}⌉ = ${fsyComma(Math.ceil(R.dd[3] / (n * n)))}개 + 아래 ⌈${fsyComma(R.dd[3])} ÷ ${fsyComma(n)}⌉ = ${fsyComma(Math.ceil(R.dd[3] / n))}개 → <b>${fsyComma(R.pb[2])}개</b>`);
      steps.push(`포인터 블록 합계 = ${R.pb.filter(x => x).map(fsyComma).join(' + ') || '0'} = <b>${fsyComma(R.ptr)}</b>개`);
      steps.push(`전체 = ${fsyComma(R.data)} + ${fsyComma(R.ptr)} = <b>${fsyComma(R.total)}</b>개`);
      return fsySol(`데이터 ${fsyComma(R.data)} + 포인터 ${fsyComma(R.ptr)} = ${fsyComma(R.total)}블록`, steps,
        `블록 크기로 나누어떨어지지 않으면 마지막 블록은 일부만 쓰여도 한 블록을 차지합니다. 직접 블록 ${S.direct}개 안에 들어가는 파일은 포인터 블록이 필요 없습니다.`);
    },
  },
  alloc: {
    title: '🔗 연결 할당 · 인덱스 할당', make: fsyMakeAlloc,
    given: S => {
      const used = new Set(S.blocks);
      const cells = [...Array(20).keys()].map(b => {
        if (S.how === 'linked' && used.has(b)) return `<div class="fsy-cell used"><b>${b}</b><small>다음 ${S.next[b] === -1 ? 'EOF' : S.next[b]}</small></div>`;
        if (S.how === 'indexed' && b === S.idx) return `<div class="fsy-cell idx"><b>${b}</b><small>인덱스</small></div>`;
        return `<div class="fsy-cell${S.how === 'indexed' && used.has(b) ? ' used' : ''}"><b>${b}</b></div>`;
      }).join('');
      const dir = S.how === 'linked'
        ? `<table class="pr-table"><tr><th>File</th><th>Start</th><th>End</th></tr><tr><td>${escHtml(S.fname)}</td><td>${S.blocks[0]}</td><td>${S.blocks[S.blocks.length - 1]}</td></tr></table>`
        : `<table class="pr-table"><tr><th>File</th><th>Index Block</th></tr><tr><td>${escHtml(S.fname)}</td><td>${S.idx}</td></tr></table>
           <div class="fsy-idxbox"><div class="pr-sub">인덱스 블록 ${S.idx}의 내용</div>${S.list.map(x => `<div>${x}</div>`).join('')}</div>`;
      return `<b>${S.how === 'linked' ? '연결 할당' : '인덱스 할당'}</b>으로 저장된 파일 ${escHtml(S.fname)}의 디스크 블록(0~19)과 디렉터리 엔트리입니다.
        <div class="fsy-alloc"><div class="fsy-disk">${cells}</div><div>${dir}</div></div>
        <span class="pr-sub">디렉터리 엔트리는 메모리에 있고, 블록을 하나 읽을 때마다 1개로 셉니다.${S.how === 'linked' ? ' 링크는 Start부터 따라갑니다.' : ''}</span>`;
    },
    rule: S => (S.how === 'linked' ? '연결 할당: 디렉터리 엔트리에 첫 블록(Start)과 마지막 블록(End), 블록마다 다음 블록 주소, 끝은 EOF — 중간 블록은 처음부터 링크를 따라 순서대로 읽어야 합니다.'
      : '인덱스 할당: 디렉터리 엔트리에 인덱스 블록 번호, 인덱스 블록에 데이터 블록 주소를 순서대로 모아 둡니다(끝 -1). 원하는 블록을 인덱스 블록에서 바로 찾아갑니다.'),
    exp: S => {
      const n = S.blocks.length, order = S.blocks.join(' → ');
      if (S.how === 'linked') return fsySol(`${order} (${n}블록)`, [
        `Start ${S.blocks[0]}에서 시작해 블록마다 적힌 다음 주소를 따라갑니다: <b>${order} → EOF</b>`,
        `데이터 블록 수 = <b>${n}</b>개`,
        `${S.k}번째 블록은 1번째부터 링크를 따라가야 하므로 ${S.blocks.slice(0, S.k).join(', ')}을(를) 읽습니다 → <b>${S.k}개</b>`,
        `${S.j}번째 블록(${S.blocks[S.j - 1]})의 링크가 손상되면 ${S.j + 1}~${n}번째 블록(${S.blocks.slice(S.j).join(', ')})으로 갈 수 없습니다 → <b>${n - S.j}개</b>`,
      ], '연결 할당은 무작위 접근이 느리고, 링크 하나가 손상되면 그 뒤 블록을 모두 잃습니다(p.23).');
      return fsySol(`${order} (${n}블록, 인덱스 포함 ${n + 1}블록)`, [
        `인덱스 블록 ${S.idx}의 내용을 -1 앞까지 읽습니다: <b>${order}</b>`,
        `데이터 블록 수 = <b>${n}</b>개`,
        `파일이 쓰는 블록 = 데이터 ${n} + 인덱스 블록 1 = <b>${n + 1}개</b>`,
        `${S.k}번째 블록은 인덱스 블록 ${S.idx}에서 ${S.k}번째 주소(${S.blocks[S.k - 1]})를 보고 바로 읽습니다 → 인덱스 블록 1 + 데이터 블록 1 = <b>2개</b>`,
      ], '인덱스 할당은 무작위 접근이 빠르지만 파일마다 인덱스 블록 하나가 더 필요합니다(p.25).');
    },
  },
  bitmap: {
    title: '🗺️ 비트맵 크기와 저장 블록 수', make: fsyMakeBitmap,
    given: S => {
      const R = S.run, H = fsyHuman, bm = '블록마다 사용 여부를 1비트(1 = 사용 중, 0 = 빈 블록)로 표시하는 빈 공간 관리 비트맵';
      if (S.type !== 'rev') return `디스크 전체 용량 <b>${H(S.cap)}</b>, 블록 크기 <b>${H(S.bs)}</b>인 파일시스템에서 ${bm}을 씁니다.<br>
        전체 블록 수, 비트맵 크기(바이트), 비트맵을 저장하는 데 필요한 블록 수는?`;
      if (S.given === 'bytes') return `블록 크기 <b>${H(S.bs)}</b>인 파일시스템의 ${bm} 크기가 <b>${H(R.bytes)}</b>입니다.<br>전체 블록 수와 디스크 전체 용량은?`;
      return `블록 크기 <b>${H(S.bs)}</b>인 파일시스템의 ${bm}이 블록 <b>${fsyComma(R.store)}개</b>를 빈틈없이 꽉 채웁니다.<br>비트맵 크기(바이트), 전체 블록 수, 디스크 전체 용량은?`;
    },
    rule: '강의 밖 예상 유형. 전체 블록 수 = 용량 ÷ 블록 크기 · 비트맵 = 블록 수 비트 = 블록 수 ÷ 8 바이트 · 저장 블록 수 = ⌈비트맵 크기 ÷ 블록 크기⌉ (KB = KiB = 1,024바이트)',
    exp: S => {
      const R = S.run, H = fsyHuman, P = fsyPow, b = Math.log2(S.bs);
      const tip = '비트 → 바이트는 8(2<sup>3</sup>)로 나눕니다 — ÷ 8을 빼먹으면 답이 8배가 됩니다. 블록 크기를 2배로 하면 블록 수 · 비트맵 크기는 절반, (딱 떨어질 때) 저장 블록 수는 1/4이 됩니다. '
        + '이 비트맵은 파일에 블록을 붙이는 방법(연결 · 인덱스 할당)이 아니라 빈 블록을 찾는 <b>빈 공간 관리</b> 방법입니다.';
      if (S.type === 'rev') {
        const steps = [];
        if (S.given === 'store') steps.push(`비트맵 크기 = 저장 블록 수 × 블록 크기 = ${fsyComma(R.store)} × ${H(S.bs)} = <b>${fsyBytesTxt(R.bytes)}</b>`);
        steps.push(`블록 하나에 1비트이므로 전체 블록 수 = 비트맵 비트 수 = ${H(R.bytes)} × 8 = ${P(R.bytes)} × 2<sup>3</sup> = <b>${P(R.blocks)} = ${fsyComma(R.blocks)}개</b>`);
        steps.push(`디스크 전체 용량 = 블록 수 × 블록 크기 = ${P(R.blocks)} × 2<sup>${b}</sup> = <b>${P(S.cap)}바이트 = ${H(S.cap)}</b>`);
        return fsySol(`${S.given === 'store' ? `비트맵 ${H(R.bytes)}, ` : ''}블록 ${fsyComma(R.blocks)}개, 용량 ${H(S.cap)}`, steps, '거꾸로 풀 때는 바이트 → 비트로 8을 <b>곱합니다</b>. ' + tip);
      }
      const exact = R.bytes % S.bs === 0, q = Number((R.bytes / S.bs).toPrecision(6));
      return fsySol(`블록 ${fsyComma(R.blocks)}개, 비트맵 ${H(R.bytes)}, 저장 블록 ${fsyComma(R.store)}개`, [
        `전체 블록 수 = ${H(S.cap)} ÷ ${H(S.bs)} = ${P(S.cap)} ÷ 2<sup>${b}</sup> = <b>${P(R.blocks)} = ${fsyComma(R.blocks)}개</b>`,
        `비트맵 = 블록 하나에 1비트 → ${P(R.blocks)}비트 ÷ 2<sup>3</sup>(8) = <b>${P(R.bytes)}바이트${fsyBytesTxt(R.bytes).includes('=') ? ' = ' + H(R.bytes) : ''}</b>`,
        exact ? `저장 블록 수 = ${H(R.bytes)} ÷ ${H(S.bs)} = <b>${fsyComma(R.store)}개</b>`
          : `저장 블록 수 = ⌈${H(R.bytes)} ÷ ${H(S.bs)}⌉ = ⌈${q}⌉ — 블록 일부만 써도 한 블록을 차지하므로 올림 → <b>${fsyComma(R.store)}개</b>`,
      ], tip);
    },
  },
};

// ── 화면 ──
let FSY = null;
const FSY_CSS = `
  .fsy-given { font-size: 16px; line-height: 1.8; margin: 0 0 12px; }
  .fsy-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .fsy-rule { font-size: 13px; color: #475569; background: #f8fafc; border-left: 3px solid #6366f1; padding: 6px 10px; margin: 0 0 12px; border-radius: 4px; }
  .fsy-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
  .fsy-grid .pr-num { width: 100%; text-align: left; }
  .fsy-grid .wide { grid-column: 1 / -1; }
  .fsy-final { font-weight: 800; margin: 2px 0 6px; line-height: 1.6; }
  .fsy-steps { margin: 4px 0 6px; padding-left: 22px; line-height: 1.8; font-size: 13.5px; }
  .fsy-bt td.on { color: #4338ca; font-weight: 800; } .fsy-bt td.off { color: #94a3b8; }
  .fsy-bt td.chg { background: #fef3c7; }
  .fsy-bt th:first-child { text-align: left; white-space: nowrap; }
  .fsy-alloc { display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start; margin: 8px 0; }
  .fsy-disk { display: grid; grid-template-columns: repeat(4, 64px); gap: 6px; }
  .fsy-cell { border: 1.5px solid #cbd5e1; border-radius: 6px; text-align: center; padding: 4px 2px; font-size: 14px; line-height: 1.25; min-height: 40px; }
  .fsy-cell small { display: block; font-size: 11px; color: #64748b; }
  .fsy-cell.used { background: #e0e7ff; border-color: #6366f1; }
  .fsy-cell.idx { background: #fef3c7; border-color: #f59e0b; }
  .fsy-idxbox { border: 1.5px solid #94a3b8; border-radius: 6px; padding: 4px 14px 6px; margin-top: 8px; text-align: center; font-family: ui-monospace, monospace; display: inline-block; }
  @media (prefers-color-scheme: dark) {
    .fsy-rule { background: #1e293b; color: #cbd5e1; } .fsy-bt td.chg { background: #78350f; }
    .fsy-cell.used { background: #312e81; } .fsy-cell.idx { background: #78350f; } .fsy-cell small { color: #94a3b8; }
  }
`;
function fsyLoadOpt() {
  const d = { view: 'o2s', n: '128' };
  try {
    const o = JSON.parse(localStorage.getItem('fsyOpt') || 'null');
    if (o && typeof o === 'object') {
      if (FSY_VIEWS.some(v => v[0] === o.view)) d.view = o.view;
      if (o.n === '128' || o.n === 'var') d.n = o.n;
    }
  } catch (e) { /* 저장소 없음 */ }
  return d;
}
function fsySaveOpt() { try { localStorage.setItem('fsyOpt', JSON.stringify(FSY.opt)); } catch (e) { /* 무시 */ } }
function fsyMount(root) {
  FSY = { opt: fsyLoadOpt(), st: null, exi: { o2s: 0, s2o: 0, cmd: 0, locate: 0, alloc: 0, bitmap: 0 } };
  root.innerHTML = `<style>${FSY_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="fsy-views"></div>
      <div class="pr-row" style="margin:12px 0 0;align-items:center;gap:14px;flex-wrap:wrap">
        <label class="pr-f">i-node 블록 크기 <select id="fsy-n" onchange="fsySetN(this.value)">
          <option value="128">512바이트 · 포인터 블록 128칸 (강의 그림)</option><option value="var">1 · 2 · 4KiB 무작위 (포인터 4바이트)</option></select></label>
      </div>
      <div class="pr-sub" style="margin-top:8px">권한 문자열은 맨 앞 파일 종류 자리(-)를 써도 · 빼도 됩니다. 개수 칸은 <code>16384</code> · <code>16,384</code> · <code>128^2</code> · <code>128*128</code> 모두 됩니다.
        크기 칸은 바이트 수 또는 <code>4KiB</code> · <code>8GiB</code> · <code>2^20</code>처럼 씁니다(K · M · G · T는 1,024 기준, KB = KiB). 블록 순서는 공백 · 쉼표 · →로 구분합니다. 입력칸에서 Enter = 채점.</div>
    </div>
    <div id="fsy-main"></div>`;
  document.getElementById('fsy-n').value = FSY.opt.n;
  fsySetView(FSY.opt.view);
}
function fsySetView(v) {
  FSY.opt.view = v; fsySaveOpt();
  document.getElementById('fsy-views').innerHTML = FSY_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="fsySetView('${id}')">${nm}</button>`).join('');
  fsyNext();
}
function fsySetN(v) { FSY.opt.n = v === 'var' ? 'var' : '128'; fsySaveOpt(); if (['range', 'locate', 'count'].includes(FSY.st && FSY.st.kind)) fsyNext(); }
function fsyMain() { return document.getElementById('fsy-main'); }
function fsyNew(kind, ex) { return Object.assign(FSY_MODES[kind].make(ex), { kind, vals: {}, marks: null, revealed: false }); }
function fsyNext() { const v = FSY.opt.view; FSY.st = fsyNew(v === 'mix' ? fsyPick(FSY_KINDS) : v, false); fsyRender(); }
function fsyExample() { const v = FSY.opt.view, k = v === 'mix' ? FSY.st.kind : v; FSY.st = fsyNew(k, true); fsyRender(); }
function fsyFields(S) { return FSY_FIELDS[S.kind](S); }
function fsyInput(key, ph) {
  const S = FSY.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num fsy-mono${mk}" value="${escHtml(S.vals[key] == null ? '' : S.vals[key])}" placeholder="${escHtml(ph || '')}" spellcheck="false" autocomplete="off"
    oninput="FSY.st.vals['${key}'] = this.value" onkeydown="fsyKey(event)">`;
}
function fsyKey(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); fsyCheck(); } }
function fsyCheck() { const S = FSY.st; S.marks = {}; fsyFields(S).forEach(([k, , , c]) => { S.marks[k] = !!c(S.vals[k]); }); fsyRender(); }
function fsyReveal() { const S = FSY.st; S.revealed = true; S.marks = null; fsyFields(S).forEach(([k, , a]) => { S.vals[k] = String(a); }); fsyRender(); }
function fsyRender() {
  const S = FSY.st, M = FSY_MODES[S.kind], F = fsyFields(S);
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f[0]]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '🎉 모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답${ok === F.length ? '' : ' · 빨간 칸을 다시 확인하세요.'}</div>`;
  }
  fsyMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">${M.title}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    <div class="fsy-given">${M.given(S)}</div>
    <div class="fsy-rule">${escHtml(typeof M.rule === 'function' ? M.rule(S) : M.rule)}</div>
    <div class="fsy-grid">${F.map(([k, l, , , ph, c]) => `<label class="pr-f ${c || ''}">${l}${fsyInput(k, ph)}</label>`).join('')}</div>
    ${summary}
    ${S.marks || S.revealed ? `<div class="pr-answer"><b>풀이</b>${M.exp(S)}</div>` : ''}
    <div class="pr-actions">
      <button class="pr-btn indigo" onclick="fsyCheck()">✅ 채점하기</button>
      <button class="pr-btn ghost" onclick="fsyReveal()">👀 정답 보기</button>
      <button class="pr-btn" onclick="fsyNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="fsyExample()">📄 강의 예제</button></div></div>`;
}

registerPractice({
  id: 'filesys', subject: '운영체제', exams: ['기말고사'], icon: '🗂️', title: '파일시스템 계산 연습',
  desc: 'chmod 권한(8진수 ↔ rwx 문자열, u+x · go-w · a=r · 754 같은 명령 적용 결과)과 블록 개수(i-node 직접 · 간접 블록으로 가리킬 수 있는 최대 블록 수, n번째 블록의 포인터 위치, 파일 크기별 필요한 블록 수, 연결 · 인덱스 할당), 빈 공간 비트맵 크기 · 저장 블록 수(강의 밖 예상 유형)를 무작위 문제로 풀고 비트 표 · 대입 과정으로 확인하세요 (강의 13장)',
  mount: fsyMount,
  onEnter(e) { if (FSY && FSY.st && (FSY.st.marks || FSY.st.revealed)) { e.preventDefault(); fsyNext(); } },
});
