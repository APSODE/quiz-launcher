// 4_서브넷_슈퍼넷 계산 검사 — 플러그인을 vm 에서 불러 독립 참조 구현(비트 문자열 · 위에서 아래로 나누는 트리)과 무작위 대조
// 사용: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-subnet-check.js [반복 수, 기본 2000]
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = process.env.SN_PLUGIN || path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '4_서브넷_슈퍼넷.js');
const N = +(process.argv[2] || 2000);
const ctx = { console, Math, JSON, Number, String, Array, Object, Map, Set, isFinite, localStorage: { getItem: () => null, setItem() {} } };
ctx.prRand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
ctx.escHtml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
ctx.registerPractice = m => { ctx.__mod = m; };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(FILE, 'utf8'), ctx, { filename: FILE });
const P = (e) => vm.runInContext(e, ctx);
const G = new Proxy({}, { get: (_, k) => P(k) });
let pass = 0, fail = 0; const fails = {};
const ok = (name, v, info) => { if (v) pass++; else { fail++; fails[name] = (fails[name] || 0) + 1; if (fails[name] <= 3) console.log('실패 · ' + name + (info !== undefined ? ' · ' + JSON.stringify(info).slice(0, 400) : '')); } };
const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

// ── 참조 구현 (비트 문자열) ──
const bits = x => x.toString(2).padStart(32, '0');
const fromBits = s => parseInt(s, 2);
const rNet = (ip, n) => fromBits(bits(ip).slice(0, n).padEnd(32, '0'));
const rBc = (ip, n) => fromBits(bits(ip).slice(0, n).padEnd(32, '1'));
const rMask = n => fromBits('1'.repeat(n).padEnd(32, '0'));
const rStr = x => bits(x).match(/.{8}/g).map(b => parseInt(b, 2)).join('.');
const rHosts = n => n >= 31 ? 0 : 2 ** (32 - n) - 2;
const rNeed = h => { for (let p = 30; p >= 0; p--) if (2 ** (32 - p) - 2 >= h) return p; return 0; };
const rCls = ip => { const b = bits(ip); return b[0] === '0' ? 'A' : b.startsWith('10') ? 'B' : b.startsWith('110') ? 'C' : b.startsWith('1110') ? 'D' : 'E'; };
// 수퍼넷 참조: 주소 집합을 위에서 아래로 반씩 나누며 완전히 덮인 블록만 꺼냄 (블록 하나가 전부 들어가면 그 블록, 아니면 반으로)
function rCover(blocks) {
  const iv = blocks.map(b => [rNet(b.ip, b.n), rBc(b.ip, b.n)]).sort((a, b) => a[0] - b[0]);
  const inside = (s, e) => { let c = s; for (const [a, b] of iv) { if (b < c) continue; if (a > c) return false; c = b + 1; if (c > e) return true; } return c > e; };
  const touch = (s, e) => iv.some(([a, b]) => a <= e && b >= s);
  const out = [];
  const go = (s, n) => { const e = s + 2 ** (32 - n) - 1; if (!touch(s, e)) return; if (inside(s, e)) { out.push({ ip: s, n }); return; } go(s, n + 1); go(s + 2 ** (31 - n), n + 1); };
  go(0, 0);
  return out;
}
const key = L => L.map(b => b.ip + '/' + b.n).sort().join(',');

// ════ 1. 기본 계산 ════
for (let t = 0; t < N * 20; t++) {
  const ip = R(0, 2 ** 32 - 1), n = R(0, 32);
  ok('네트워크', G.snNet(ip, n) === rNet(ip, n), { ip, n });
  ok('브로드캐스트', G.snBc(ip, n) === rBc(ip, n), { ip, n });
  ok('마스크', G.snMask(n) === rMask(n), n);
  ok('점-10진', G.snStr(ip) === rStr(ip), ip);
  ok('주소 해석 왕복', G.snParseIp(rStr(ip)) === ip, ip);
  ok('마스크 → prefix', G.snParsePrefix(rStr(rMask(n))) === n, n);
  if (n <= 30) ok('호스트 수', G.snHosts(n) === rHosts(n), n);
  ok('클래스', G.snClass(ip) === rCls(ip), ip);
  const h = R(1, 2 ** 20); ok('필요 prefix', G.snNeedPrefix(h) === rNeed(h), h);
}
ok('마스크 아닌 값 거부', G.snParsePrefix('255.255.0.255') === null && G.snParsePrefix('255.0.255.0') === null);

// ════ 2. 수퍼넷팅: 생성기 · 참조 대조 · 채점 ════
P(`SN = { view: 'agg', src: 'rand', opt: snLoadOpt(), st: null }`);
const aggMode = P('SN_MODES.agg');
for (const diff of ['easy', 'mid', 'hard']) {
  P(`SN.opt.diff = '${diff}'; SN.opt.aggCols = 'basic'`);
  for (let t = 0; t < N; t++) {
    const st = aggMode.make(), c = st.c, blocks = c.blocks;
    const ref = rCover(blocks);
    ok(`수퍼넷 참조 일치(${diff})`, key(ref) === key(c.ans), { b: blocks.map(b => rStr(b.ip) + '/' + b.n), ans: c.ans.map(b => rStr(b.ip) + '/' + b.n), ref: ref.map(b => rStr(b.ip) + '/' + b.n) });
    // 주어진 블록 겹침 없음 · 결과가 정확히 같은 주소 집합 · 이웃 형제끼리 더 못 합침(최소)
    const tot = L => L.reduce((s, b) => s + 2 ** (32 - b.n), 0);
    ok('주어진 블록 겹침 없음', tot(blocks) === tot(c.ans));
    ok('결과는 정렬 · 경계 맞음', c.ans.every(b => rNet(b.ip, b.n) === b.ip));
    const sib = c.ans.some(a => c.ans.some(b => a !== b && a.n === b.n && a.n > 0 && rNet(a.ip, a.n - 1) === rNet(b.ip, b.n - 1)));
    ok('결과 최소(형제 블록 남지 않음)', !sib);
    ok(`크기 제한(${diff})`, c.ans.length <= { easy: 3, mid: 4, hard: 5 }[diff] && blocks.length <= { easy: 8, mid: 10, hard: 12 }[diff]);
    // 채점: 정답(행 순서 섞음) → 만점
    const S = Object.assign({ vals: {} }, st);
    const order = c.ans.map((b, i) => i).sort(() => Math.random() - 0.5);
    order.forEach((j, i) => { S.vals['a' + i] = rStr(c.ans[j].ip); S.vals['m' + i] = Math.random() < 0.3 ? '/' + c.ans[j].n : rStr(rMask(c.ans[j].n)); });
    let g = aggMode.grade(S);
    ok('수퍼넷 정답 만점(순서 섞음 · /n 표기)', st.F.every(f => g.marks[f.k]), g.whys);
    // 한 블록을 두 반쪽으로 나눠 적으면 틀림
    const big = c.ans.findIndex(b => b.n < 32);
    if (big >= 0 && c.ans.length + 1 <= c.rows) {
      const S2 = Object.assign({ vals: {} }, st); let i = 0;
      c.ans.forEach((b, j) => { if (j === big) { S2.vals['a' + i] = rStr(b.ip); S2.vals['m' + i++] = '/' + (b.n + 1); S2.vals['a' + i] = rStr(b.ip + 2 ** (31 - b.n)); S2.vals['m' + i++] = '/' + (b.n + 1); } else { S2.vals['a' + i] = rStr(b.ip); S2.vals['m' + i++] = '/' + b.n; } });
      g = aggMode.grade(S2);
      ok('덜 묶으면 틀림', !st.F.every(f => g.marks[f.k]));
    }
    // 블록 하나 빠뜨리면 빈 행이 틀림으로
    if (c.ans.length >= 2) {
      const S3 = Object.assign({ vals: {} }, st);
      c.ans.slice(1).forEach((b, i) => { S3.vals['a' + i] = rStr(b.ip); S3.vals['m' + i] = '/' + b.n; });
      g = aggMode.grade(S3);
      ok('빠진 블록 → 틀림 + 안내', !st.F.every(f => g.marks[f.k]) && Object.values(g.whys).some(w => /빠졌/.test(w)));
    }
    // 전부 감싸는 가장 작은 블록 하나(넘치는 주소 포함)는 틀림
    if (c.ans.length >= 2) {
      const lo = Math.min(...c.ans.map(b => b.ip)), hi = Math.max(...c.ans.map(b => b.ip + 2 ** (32 - b.n) - 1));
      let n = 32; while (n > 0 && rNet(lo, n) !== rNet(hi, n)) n--;
      const S4 = Object.assign({ vals: { a0: rStr(rNet(lo, n)), m0: '/' + n } }, st);
      g = aggMode.grade(S4);
      ok('넘치게 묶으면 틀림', !g.marks.a0 || !g.marks.m0);
    }
  }
}
// 범위 칸까지(p.85~86)
P(`SN.opt.aggCols = 'full'`);
for (let t = 0; t < N / 4; t++) {
  const st = aggMode.make(), S = Object.assign({ vals: {} }, st);
  st.c.ans.forEach((b, i) => { const bc = rBc(b.ip, b.n); Object.assign(S.vals, { ['a' + i]: rStr(b.ip), ['m' + i]: rStr(rMask(b.n)), ['b' + i]: rStr(bc), ['f' + i]: rStr(b.ip + 1), ['l' + i]: rStr(bc - 1) }); });
  const g = aggMode.grade(S); ok('범위 칸 포함 정답 만점', st.F.every(f => g.marks[f.k]), g.whys);
}
P(`SN.opt.aggCols = 'basic'`);
// 기출 · 수업 예제 정답
const aggEx = { y2018: ['192.168.64.0/24'], y2020: ['192.168.4.0/22', '192.168.64.128/26'], y2025: ['192.168.4.0/22', '192.168.8.0/23'], p73: ['200.20.0.0/22'], p78: ['192.168.48.0/20'], p83: ['192.168.0.0/23'], p85: ['192.168.4.0/22'] };
for (const [id, want] of Object.entries(aggEx)) {
  const st = aggMode.make(id), got = st.c.ans.map(b => G.snCidr(b.ip, b.n));
  ok('기출·예제 수퍼넷 ' + id, got.join(',') === want.join(','), got);
}
{ const st = aggMode.make('y2018'); ok('2018-2 마스크 255.255.255.0', P(`snStr(snMask(${st.c.ans[0].n}))`) === '255.255.255.0'); }
{ const st = aggMode.make('p85'), b = st.c.ans[0]; ok('p.86 브로드캐스트 192.168.7.255 · 범위 .4.1~.7.254', rStr(rBc(b.ip, b.n)) === '192.168.7.255' && rStr(b.ip + 1) === '192.168.4.1' && rStr(rBc(b.ip, b.n) - 1) === '192.168.7.254' && st.c.full); }
// 슬라이드 '한 블록으로 불가' 예(p.77 · p.81)는 나누면 여러 블록
ok('p.77 1~4 → 한 블록 불가', P(`snCollapse(['200.20.1.0/24','200.20.2.0/24','200.20.3.0/24','200.20.4.0/24'].map(snB)).out.length`) > 1);
ok('p.81 52~64/22 → 한 블록 불가', P(`snCollapse(['192.168.52.0/22','192.168.56.0/22','192.168.60.0/22','192.168.64.0/22'].map(snB)).out.length`) > 1);

// ════ 3. VLSM ════
P(`SN.view = 'vlsm'`);
const vl = P('SN_MODES.vlsm');
function rVlsm(base, subs) {     // 참조: 크기 = h + 2 이상 가장 작은 2의 거듭제곱, 큰 것부터(같으면 이름순) 앞에서부터
  const sz = h => { let s = 4; while (s < h + 2) s *= 2; return s; };
  const L = subs.map(s => ({ name: s.name, h: s.h, size: sz(s.h) })).sort((a, b) => b.h - a.h || (a.name < b.name ? -1 : 1));
  let cur = base.ip; return L.map(x => { const o = { name: x.name, ip: cur, n: 32 - Math.log2(x.size) }; cur += x.size; return o; });
}
function fillVlsm(st, rowsFrom, full) {
  const S = Object.assign({ vals: {} }, st);
  rowsFrom.forEach((a, i) => { const bc = a.ip + 2 ** (32 - a.n) - 1; Object.assign(S.vals, { ['n' + i]: a.name, ['a' + i]: rStr(a.ip), ['m' + i]: Math.random() < 0.3 ? '/' + a.n : rStr(rMask(a.n)) }); if (full) Object.assign(S.vals, { ['f' + i]: rStr(a.ip + 1), ['l' + i]: rStr(bc - 1), ['b' + i]: rStr(bc) }); });
  return S;
}
const allOk = (st, g) => st.F.every(f => g.marks[f.k]);
for (const diff of ['easy', 'mid', 'hard']) {
  P(`SN.opt.diff = '${diff}'; SN.opt.vlsmCols = 'full'; SN.opt.vlsmStrict = 'canon'`);
  for (let t = 0; t < N; t++) {
    const st = vl.make(), c = st.c, ref = rVlsm(c.base, c.subs);
    ok(`VLSM 정석 배치 참조 일치(${diff})`, JSON.stringify(ref) === JSON.stringify(c.canon.map(a => ({ name: a.name, ip: a.ip, n: a.n }))), { ref, got: c.canon });
    const end = ref.length ? ref[ref.length - 1].ip + 2 ** (32 - ref[ref.length - 1].n) - 1 : 0;
    ok('VLSM 주어진 블록 안에 들어감', end <= rBc(c.base.ip, c.base.n));
    ok('VLSM 빈 행이 서브넷 수보다 많음', c.rows > c.subs.length);
    ok('VLSM 라우터 사이 링크 존재 · 호스트 2', c.subs.some(s => s.kind === 'link' && s.h === 2));
    // 이름: 그림 왼쪽부터 A, B, C (x 가 겹치지 않음)
    const xs = c.topo.items.map(it => it.x);
    ok('VLSM 이름은 왼쪽부터 · x 겹침 없음', new Set(xs).size === xs.length && c.topo.items.every((it, i) => it.name === String.fromCharCode(65 + i) && (i === 0 || it.x > c.topo.items[i - 1].x)));
    // 정답(정석 순서 행) 만점, 행 섞어도 만점
    let g = vl.grade(fillVlsm(st, c.canon, true)); ok('VLSM 정석 답 만점', allOk(st, g), g.whys);
    g = vl.grade(fillVlsm(st, c.canon.slice().sort(() => Math.random() - 0.5), true)); ok('VLSM 행 순서 섞어도 만점', allOk(st, g), g.whys);
    // 같은 크기끼리 자리를 바꿔도 정석 모드에서 정답
    const sw = c.canon.map(a => Object.assign({}, a)); const pair = [];
    sw.forEach((a, i) => sw.forEach((b, j) => { if (i < j && a.n === b.n) pair.push([i, j]); }));
    if (pair.length) { const [i, j] = pair[0]; const t2 = sw[i].ip; sw[i].ip = sw[j].ip; sw[j].ip = t2; g = vl.grade(fillVlsm(st, sw, true)); ok('VLSM 같은 크기끼리 자리 바꿈 = 정답', allOk(st, g), g.whys); }
    // 남는 행에 없는 이름을 쓰면 틀림
    const S5 = fillVlsm(st, c.canon, true); S5.vals['n' + c.canon.length] = String.fromCharCode(65 + c.subs.length); S5.vals['a' + c.canon.length] = rStr(c.base.ip);
    g = vl.grade(S5); ok('VLSM 없는 서브넷 이름 → 틀림', !allOk(st, g) && /없습니다/.test(g.whys['n' + c.canon.length] || ''), g.whys);
    // 라우터 사이 링크를 빠뜨리면 틀림 + 안내
    const noLink = c.canon.filter(a => c.subs.find(s => s.name === a.name).kind !== 'link');
    g = vl.grade(fillVlsm(st, noLink, true)); ok('VLSM 링크 빠뜨림 → 틀림 · 링크 안내', !allOk(st, g) && Object.values(g.whys).some(w => /링크/.test(w)));
    // 호스트 수 −2 를 잊은 마스크(한 단계 작은 블록)는 틀림
    const tight = c.canon.find(a => 2 ** (32 - a.n) - 2 >= a.h && 2 ** (31 - a.n) >= a.h && a.n < 30);
    if (tight) { const S6 = fillVlsm(st, c.canon, true); const i = c.canon.indexOf(tight); S6.vals['m' + i] = '/' + (tight.n + 1); g = vl.grade(S6); ok('VLSM −2 잊은 마스크 → 틀림', !g.marks['m' + i]); }
    // 겹치지만 않으면 모드: 작은 것부터 배치(다른 유효 배치)도 정답, 정석 모드에선 (배치가 다르면) 틀림
    const alt = []; let cur = c.base.ip;
    c.canon.slice().reverse().forEach(a => { const s = 2 ** (32 - a.n); cur = Math.ceil(cur / s) * s; alt.push({ name: a.name, ip: cur, n: a.n }); cur += s; });
    if (cur - 1 <= rBc(c.base.ip, c.base.n)) {
      P(`SN.opt.vlsmStrict = 'free'`); g = vl.grade(fillVlsm(st, alt, true)); ok('VLSM 자유 배치 모드: 다른 유효 배치 정답', allOk(st, g), g.whys);
      P(`SN.opt.vlsmStrict = 'canon'`);
      const same = key(alt) === key(c.canon); g = vl.grade(fillVlsm(st, alt, true));
      ok('VLSM 정석 모드: 다른 배치는 틀림', same || !allOk(st, g));
    }
  }
}
// 주소 · 마스크만 칸
P(`SN.opt.vlsmCols = 'short'`);
for (let t = 0; t < N / 4; t++) { const st = vl.make(), g = vl.grade(fillVlsm(st, st.c.canon, false)); ok('VLSM 주소 · 마스크만 만점', allOk(st, g), g.whys); }
P(`SN.opt.vlsmCols = 'full'`);
// 기출 2019-2 · p.57 · p.61
{
  const st = vl.make('y2019'), got = st.c.canon.map(a => `${a.name} ${rStr(a.ip)}/${a.n}`).join(' | ');
  ok('2019-2 VLSM 정답(대조표)', got === 'A 210.92.10.0/25 | C 210.92.10.128/26 | B 210.92.10.192/30', got);
  ok('2019-2 서브넷 3개 · 행 4줄 · B 가 링크', st.c.subs.length === 3 && st.c.rows === 4 && st.c.subs[1].kind === 'link');
  const A = st.c.canon[0], B = st.c.canon[2];
  ok('2019-2 A 범위 .1~.126 브로드캐스트 .127', st.F.find(f => f.k === 'f0').ans === '210.92.10.1' && st.F.find(f => f.k === 'l0').ans === '210.92.10.126' && st.F.find(f => f.k === 'b0').ans === '210.92.10.127' && A.name === 'A');
  ok('2019-2 B .193~.194 · .195', st.F.find(f => f.k === 'f2').ans === '210.92.10.193' && st.F.find(f => f.k === 'l2').ans === '210.92.10.194' && st.F.find(f => f.k === 'b2').ans === '210.92.10.195' && B.name === 'B');
  const p51 = vl.make('p51').c.canon.map(a => `${a.name} .${rStr(a.ip).split('.')[3]}/${a.n}`).join(' ');
  ok('p.57 결과 B .0/25 · A .128/26 · C .192/27 · D .224/28', p51 === 'B .0/25 A .128/26 C .192/27 D .224/28', p51);
  const p58 = vl.make('p58').c.canon.map(a => `${a.name} .${rStr(a.ip).split('.')[3]}/${a.n}`).join(' ');
  ok('p.61 결과 B .0/26 · A .64/27 · C .96/27 · D .128/28 · WAN1 .144/30 · WAN2 .148/30', p58 === 'B .0/26 A .64/27 C .96/27 D .128/28 WAN1 .144/30 WAN2 .148/30', p58);
}

// ════ 4. 고정 길이 서브넷팅 ════
P(`SN.view = 'flsm'`);
const fl = P('SN_MODES.flsm');
for (const diff of ['easy', 'mid', 'hard']) for (const zero of [true, false]) {
  P(`SN.opt.diff = '${diff}'; SN.opt.zero = ${zero}`);
  for (let t = 0; t < N / 2; t++) {
    const st = fl.make(), c = st.c;
    let b = 0; if (c.type === 'cnt') { while (2 ** b - (zero ? 0 : 2) < c.need) b++; } else b = rNeed(c.need) - c.n0;
    const n1 = c.n0 + b;
    ok('서브넷팅 새 prefix 참조 일치', n1 === c.n1 && n1 <= 30 && b >= 1, { c, n1 });
    const sz = 2 ** (32 - n1);
    st.F.forEach(f => {
      let want;
      if (f.k === 'n1') want = '/' + n1; else if (f.k === 'mask') want = rStr(rMask(n1)); else if (f.k === 'cnt') want = String(2 ** b - (zero ? 0 : 2)); else if (f.k === 'hosts') want = String(rHosts(n1));
      else { const [, idx, w] = f.k.match(/^s(\d+)_(\w+)$/); const net = c.base + +idx * sz; want = rStr({ net, first: net + 1, last: net + sz - 2, bc: net + sz - 1 }[w]); ok('서브넷팅 표 번호 범위', zero ? +idx >= 0 && +idx < 2 ** b : +idx >= 1 && +idx < 2 ** b - 1); }
      ok('서브넷팅 칸 정답 참조 일치', f.ans === want && f.ok(want), { k: f.k, ans: f.ans, want });
    });
  }
}
P(`SN.opt.zero = true`);
{ const st = fl.make('p38'); ok('p.38~39 /26 · .64 · .128 · .192', st.c.n1 === 26 && st.F.find(f => f.k === 's1_net').ans === '202.31.175.64' && st.F.find(f => f.k === 's3_bc').ans === '202.31.175.255' && st.F.find(f => f.k === 's2_last').ans === '202.31.175.190'); }
{ const st = fl.make('p40'); ok('p.40~41 호스트 100 → /25 · .128 · 범위 .129~.254', st.c.n1 === 25 && st.F.find(f => f.k === 's1_net').ans === '202.31.175.128' && st.F.find(f => f.k === 's1_last').ans === '202.31.175.254'); }

// ════ 5. 주소 분석 ════
P(`SN.view = 'addr'`);
const ad = P('SN_MODES.addr');
for (const diff of ['easy', 'mid', 'hard']) for (const giv of ['mix', 'class']) {
  P(`SN.opt.diff = '${diff}'; SN.opt.addrGiven = '${giv}'`);
  for (let t = 0; t < N; t++) {
    const st = ad.make(), { ip, n } = st.c;
    if (giv === 'class') ok('클래스 기본 prefix', n === { A: 8, B: 16, C: 24 }[rCls(ip)]);
    const want = { mask: rStr(rMask(n)), pre: '/' + n, net: rStr(rNet(ip, n)), bc: rStr(rBc(ip, n)), first: rStr(rNet(ip, n) + 1), last: rStr(rBc(ip, n) - 1), hosts: String(rHosts(n)), cls: rCls(ip) };
    st.F.forEach(f => {
      if (f.k === 'hid') { const h = rStr(ip).split('.').slice(n / 8).join('.'); ok('호스트 부분', f.ans === '.' + h && f.ok('.' + h) && f.ok(h) && f.ok('0.'.repeat(n / 8) + h)); return; }
      ok('주소 분석 칸 참조 일치 ' + f.k, f.ans === want[f.k] && f.ok(want[f.k]), { k: f.k, ans: f.ans, want: want[f.k] });
      if (['net', 'bc', 'first', 'last'].includes(f.k) && n <= 30) ok('주소 분석 1 차이 → 틀림', !f.ok(rStr((G.snParseIp(want[f.k]) + 1) % 2 ** 32)));
    });
  }
}
{
  const want = { a0: ['C', '255.255.255.0', '202.31.201.0', '.156', '202.31.201.255'], a1: ['B', '255.255.0.0', '145.96.0.0', '.199.251', '145.96.255.255'], a2: ['A', '255.0.0.0', '113.0.0.0', '.56.48.72', '113.255.255.255'], a3: ['C', '255.255.255.0', '198.172.231.0', '.201', '198.172.231.255'], a4: ['B', '255.255.0.0', '175.210.0.0', '.76.159', '175.210.255.255'] };
  for (const [id, w] of Object.entries(want)) { const st = ad.make(id); ok('p.21 예제 ' + id, st.F.map(f => f.ans).join(' ') === w.join(' '), st.F.map(f => f.ans)); }
}

// ════ 6. 계산 칸 문항 (변환 · 실전 세트) ════
const itemRef = (it) => {
  const d = it.data;
  switch (it.kind) {
    case 'mask': return [rStr(rMask(d.n))];
    case 'prefix': return ['/' + d.n];
    case 'hosts': return [String(rHosts(d.n))];
    case 'need': return ['/' + rNeed(d.h)];
    case 'count': return [String(2 ** (d.n1 - d.n0) - (d.zero ? 0 : 2))];
    case 'kth': { const sz = 2 ** (32 - d.n1), net = d.base + (d.zero ? d.k - 1 : d.k) * sz; return [rStr({ net, bc: net + sz - 1, first: net + 1, last: net + sz - 2 }[d.what])]; }
    case 'addr': return [rStr({ net: rNet(d.ip, d.n), bc: rBc(d.ip, d.n), first: rNet(d.ip, d.n) + 1, last: rBc(d.ip, d.n) - 1 }[d.what])];
    case 'same': return [rStr(rNet(d.ip1, d.n)), rStr(rNet(d.ip2, d.n))];
    case 'bits': { const n0 = { A: 8, B: 16, C: 24 }[d.cls]; let b = 0; while (2 ** b < d.c) b++; return [String(b), String(2 ** (32 - n0 - b) - 2)]; }
    case 'agglist': return [rCover(d.blocks).map(b => rStr(b.ip) + '/' + b.n).sort().join(', ')];
    case 'lpm': { let best = null; d.table.forEach(r => { if (bits(d.ip).slice(0, r.n) === bits(r.ip).slice(0, r.n) && (!best || r.n > best.n)) best = r; }); const ties = d.table.filter(r => bits(d.ip).slice(0, r.n) === bits(r.ip).slice(0, r.n) && r.n === best.n).length; return [String(best.ifc), ties]; }
  }
};
P(`SN.view = 'exam'; SN.opt.lpm = true`);
const ex = P('SN_MODES.exam'), cv = P('SN_MODES.conv');
for (const diff of ['easy', 'mid', 'hard']) for (const zero of [true, false]) {
  P(`SN.opt.diff = '${diff}'; SN.opt.zero = ${zero}; SN.opt.examN = 20`);
  for (let t = 0; t < N / 4; t++) {
    const st = ex.make();
    st.c.items.forEach(it => {
      const ref = itemRef(it);
      if (it.kind === 'lpm') { ok('최장 일치 참조 · 동점 없음', it.ins[0].ans === ref[0] && ref[1] === 1); ok('최장 일치 판정', it.ins[0].ok(ref[0])); return; }
      if (it.kind === 'agglist') { ok('수퍼넷 목록 참조 일치', it.ins[0].ans.split(', ').sort().join(', ') === ref[0], { a: it.ins[0].ans, ref }); ok('수퍼넷 목록 순서 무관', it.ins[0].ok(ref[0].split(', ').reverse().join(', '))); return; }
      it.ins.forEach((x, i) => { ok('문항 참조 일치 ' + it.kind, x.ans === ref[i] && x.ok(ref[i]), { kind: it.kind, ans: x.ans, ref: ref[i], d: it.data }); });
    });
    ok('실전 세트 20문제 · OX/고르기 없음', st.c.items.length === 20 && st.c.items.every(it => it.ins.every(x => typeof x.ok === 'function')));
  }
}
P(`SN.view = 'conv'`);
for (let t = 0; t < N / 4; t++) { const st = cv.make(); ok('변환 표 6줄 · 다른 종류 이웃', st.c.items.length === P('SN.opt.convN') && st.c.items.every((it, i) => i === 0 || it.kind !== st.c.items[i - 1].kind)); }

// ════ 7. 최장 일치(보충) 탭 ════
P(`SN.view = 'lpm'`);
const lp = P('SN_MODES.lpm');
for (let t = 0; t < N; t++) {
  const st = lp.make();
  st.c.dests.forEach((ip, i) => {
    let best = null; st.c.table.forEach(r => { if (bits(ip).slice(0, r.n) === bits(r.ip).slice(0, r.n) && (!best || r.n > best.n)) best = r; });
    const ties = st.c.table.filter(r => bits(ip).slice(0, r.n) === bits(r.ip).slice(0, r.n) && r.n === best.n).length;
    ok('최장 일치 탭 참조 · 유일', st.F[i].ans === String(best.ifc) && ties === 1);
  });
}

// ════ 8. 정적 검사: OX · 고르기 문항 · 슬라이드 밖 규칙 표시 ════
const src = fs.readFileSync(FILE, 'utf8');
ok('OX · 고르기 문항 코드 없음', !/wq-choice|ansIdx|SN_AGG_OPTS|'같은 서브넷', '다른 서브넷'|kind: 'choice'/.test(src));
ok('최장 일치 기본 숨김', P('snLoadOpt().lpm') === false);
ok('2의 거듭제곱 아니면 집약 불가 문구 없음', !/집약 불가 — 블록 크기의 합이 2의 거듭제곱이 아니다/.test(src));

console.log(`\n계산 검사: ${pass.toLocaleString()}건 통과 · 실패 ${fail}`);
if (fail) { console.log(fails); process.exit(1); }
