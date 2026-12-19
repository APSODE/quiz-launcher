// 13_TCP_흐름_연결.js 계산 검사 — 참조 구현(바이트 하나하나를 흉내 내는 방식)과 난이도별 무작위 비교 + 수업 예제 · 기출 정답 + 채점 함수
// 사용: node tools/cn-tcpflow-check.js [횟수=3000]   (플러그인 경로 바꾸기: TF_PLUGIN=경로)
//  로컬에 node 가 없으면: docker run --rm -v "$PWD":/w -w /w node:26-bookworm-slim node tools/cn-tcpflow-check.js 3000
const fs = require('fs'), vm = require('vm'), path = require('path');
const N = +process.argv[2] || 3000;
const file = process.env.TF_PLUGIN ? path.resolve(process.env.TF_PLUGIN) : path.join(__dirname, '..', '플러그인', '컴퓨터네트워크', '13_TCP_흐름_연결.js');
const ctx = { console, Math, JSON, localStorage: undefined, prRand: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a, escHtml: s => String(s), registerPractice() {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(file, 'utf8') + '\n;this.P = { tfRw, tfSend, tfSeq, tfConn, tfAck, tfFast, tfNum, tfNone, tfFlags, tfState, TF_EXAMPLES, tfNewRw, tfNewSend, tfNewSeq, tfNewConn, tfNewAck, tfNewFast, tfValidRw, tfValidSend, tfValidSeq, tfValidConn, tfValidAck, tfValidFast, TF_MODES, tfOkVal, tfAnsText, tfLoadOpt, set TF(v) { TF = v; }, get TF() { return TF; } };', ctx);
const P = ctx.P;
let pass = 0, fail = 0;
const eq = (name, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (ok) pass++; else { fail++; if (fail < 25) console.log('실패 ·', name, '\n  나옴', JSON.stringify(a), '\n  기대', JSON.stringify(b)); } return ok; };
const ok = (name, v, info) => { if (v) pass++; else { fail++; if (fail < 25) console.log('실패 ·', name, info === undefined ? '' : JSON.stringify(info)); } return !!v; };

// ───── 참조 구현 ─────
// ① 버퍼를 바이트 목록으로: 받으면 번호를 뒤에 붙이고, 앱이 읽으면 앞에서 뗀다
function refRw(c) {
  const q = []; for (let b = c.seq0 - c.init; b < c.seq0; b++) q.push(b);
  let nextByte = c.seq0; const out = [];
  for (const s of c.steps) {
    if (s.t === 'rcv') { if (c.buf - q.length < s.n) return { err: '넘침' }; for (let k = 0; k < s.n; k++) q.push(nextByte++); }
    else { if (q.length < s.n) return { err: '모자람' }; q.splice(0, s.n); }
    out.push({ held: q.length, rwnd: c.buf - q.length });
  }
  const rw = c.buf - q.length;
  return { out, ack: nextByte, start: nextByte, end: nextByte + rw - 1 };
}
// ② 바이트마다 상태(보냄 · 확인됨)를 두고, 허락 구간 [AN, AN+W−1] 안에서 안 보낸 바이트 수를 센다
function refSend(c) {
  const sent = new Set(), acked = new Set(); let an = c.an0, w = c.w0, next = c.an0;
  const snap = () => {
    let base = c.an0; while (acked.has(base)) base++;
    let usable = 0; for (let b = an; b <= an + w - 1; b++) if (!sent.has(b)) usable++;
    return { base, next, end: an + w - 1, usable };
  };
  const out = [snap()];
  for (const e of c.ev) {
    if (e.t === 'send') { for (let k = 0; k < e.n; k++) { if (next > an + w - 1) return { err: '창 밖으로 보냄' }; sent.add(next++); } }
    else { for (let b = c.an0; b < e.an; b++) { if (!sent.has(b)) return { err: '안 보낸 바이트 확인' }; acked.add(b); } an = e.an; w = e.w; if (an + w - 1 < next - 1) return { err: '창이 보낸 데 뒤로 줄어듦' }; }
    out.push(snap());
  }
  return { out };
}
// ③ 양쪽 바이트 흐름: 보낸 바이트 목록, 받은 쪽 ACK = 상대 시작 + 상대가 보낸 바이트 수
function refSeq(c) {
  const st = c.isn ? { c: c.isn.c + 1, s: c.isn.s + 1 } : { c: c.next.c, s: c.next.s }, bytes = { c: [], s: [] };
  return c.rows.map(x => {
    const o = x.d === 'c' ? 's' : 'c', seq = st[x.d] + bytes[x.d].length, ack = st[o] + bytes[o].length;
    for (let k = 0; k < x.n; k++) bytes[x.d].push(seq + k);
    return { seq, ack, last: x.n ? bytes[x.d][bytes[x.d].length - 1] : undefined };
  });
}
// ④ 상태 기계(p.94 · 97 화살표)와 번호 소비 표(p.98)를 따로 적용
const FSM = {
  c: { 'CLOSED|send SYN': 'SYN_SENT', 'SYN_SENT|recv SYN+ACK': 'ESTABLISHED', 'ESTABLISHED|send FIN': 'FIN_WAIT_1', 'FIN_WAIT_1|recv ACK': 'FIN_WAIT_2', 'FIN_WAIT_2|recv FIN': 'TIME_WAIT' },
  s: { 'LISTEN|recv SYN': 'SYN_RCVD', 'SYN_RCVD|recv ACK': 'ESTABLISHED', 'ESTABLISHED|recv FIN': 'CLOSE_WAIT', 'CLOSE_WAIT|send FIN': 'LAST_ACK', 'LAST_ACK|recv ACK': 'CLOSED' },
};
const CONSUME = { SYN: 1, 'SYN+ACK': 1, FIN: 1, ACK: 0 };
function refConn(c) {
  const segs = [['c', 'SYN', 0], ['s', 'SYN+ACK', 0], ['c', 'ACK', c.d3 || 0]];
  (c.mid || []).forEach(m => segs.push([m.d, 'ACK', m.n]));
  segs.push(['c', 'FIN', 0], ['s', 'ACK', 0]);
  (c.half || []).forEach(n => segs.push(['s', 'ACK', n], ['c', 'ACK', 0]));
  segs.push(['s', 'FIN', 0], ['c', 'ACK', 0]);
  const used = { c: 0, s: 0 }, isn = { c: c.x, s: c.y }, state = { c: 'CLOSED', s: 'LISTEN' };
  const move = (side, ev) => { const k = state[side] + '|' + ev, t = FSM[side][k]; if (t) state[side] = t; else if (!/ACK$/.test(ev) || !['ESTABLISHED', 'FIN_WAIT_2', 'CLOSE_WAIT', 'TIME_WAIT', 'CLOSED'].includes(state[side])) { if (!(ev === 'recv ACK' && state[side] === 'ESTABLISHED') && !(ev === 'send ACK')) throw new Error('FSM 없음 ' + side + ' ' + k); } };
  return segs.map(([d, f, n], i) => {
    const o = d === 'c' ? 's' : 'c', seq = isn[d] + used[d], ack = i === 0 ? null : isn[o] + used[o];
    used[d] += n + CONSUME[f];
    if (f === 'SYN' || f === 'FIN') move(d, 'send ' + f);
    move(o, 'recv ' + f);
    return { d, f, n, seq, ack, cs: state.c, ss: state.s };
  });
}
// ⑤-1 받는 쪽: 받은 바이트 집합, 기다리는 번호 = 비어 있는 가장 작은 번호
function refAck(c) {
  const got = new Set(); let pending = false;
  const exp = () => { let e = c.e0; while (got.has(e)) e++; return e; };
  return c.ev.map(e => {
    if (e.t === 'timer') { const a = pending ? exp() : null; pending = false; return a; }
    const before = exp(), gap = [...got].some(b => b > before);
    for (let k = 0; k < e.n; k++) got.add(e.s + k);
    if (e.s > before) { pending = false; return before; }
    if (gap) { pending = false; return exp(); }
    if (pending) { pending = false; return exp(); }
    pending = true; return null;
  });
}
// ⑤-2 빠른 재전송: 받는 쪽 바이트 집합 + p.81 코드 그대로
function refFast(c) {
  const segs = []; let s = c.base; c.lens.forEach(n => { segs.push([s, n]); s += n; });
  const got = new Set(), exp = () => { let e = c.base; while (got.has(e)) e++; return e; };
  let SendBase = c.base; const cnt = {}, acks = []; let rtxAt = null, rtxSeq = null;
  segs.forEach(([sq, n], i) => {
    if (i === c.lost) return;
    for (let k = 0; k < n; k++) got.add(sq + k);
    const y = exp(); let dup = 0;
    if (y > SendBase) SendBase = y; else { cnt[y] = (cnt[y] || 0) + 1; dup = cnt[y]; if (cnt[y] === 3 && rtxAt === null) { rtxAt = acks.length + 1; rtxSeq = y; } }
    acks.push({ ack: y, dup });
  });
  const [lsq, ln] = segs[c.lost]; for (let k = 0; k < ln; k++) got.add(lsq + k);
  return { acks, rtxAt, rtxSeq, after: exp() };
}

// ───── 1. 기출 · 수업 예제 (정답_대조표 · 슬라이드 숫자 그대로) ─────
const E = P.TF_EXAMPLES;
{
  const r = P.tfRw(E.rw2025);
  eq('2025-3 ① rwnd (정답_대조표 4000 · 2500 · 4500)', r.rows.map(x => x.rwnd), [4000, 2500, 4500]);
  eq('2025-3 ② WindowRange (정답_대조표 6000 ~ 10499)', [r.start, r.end], [6000, 10499]);
  eq('2025-3 ACK 6000', r.ack, 6000);
}
{
  const r = P.tfSend(E.send85).rows;
  eq('p.85 처음 A may send 1400 (1001~2400)', [r[0].end, r[0].usable], [2400, 1400]);
  eq('p.85 세 개 보낸 뒤 창 1601~2400 (A shrinks)', [r[3].next, r[3].end], [1601, 2400]);
  eq('p.85 다섯 개 보낸 뒤 2001~2400', [r[5].next, r[5].end, r[5].usable], [2001, 2400, 400]);
  eq('p.85 AN=1601, W=1000 → 1601 through 2600, 창 2001~2600', [r[6].base, r[6].end, r[6].usable], [1601, 2600, 600]);
  eq('p.86 credit 다 씀 (2600|2601)', [r[9].next, r[9].usable], [2601, 0]);
  eq('p.86 AN=2601, W=1400 → 2601~4000', [r[10].base, r[10].end, r[10].usable], [2601, 4000, 1400]);
}
{
  const r = P.tfSeq(E.seq100).rows;
  eq('p.99~100 Seq', r.map(x => x.seq), [8001, 9001, 15001, 10001]);
  eq('p.99~100 ACK', r.map(x => x.ack), [15001, 15001, 10001, 17001]);
  eq('p.100 바이트 범위 8001-9000 · 9001-10000 · 15001-17000', r.slice(0, 3).map(x => [x.first, x.last]), [[8001, 9000], [9001, 10000], [15001, 17000]]);
  eq('p.60 누적 ACK 1400', P.tfSeq(E.seq60).rows.map(x => x.seq).concat(P.tfSeq(E.seq60).rows[3].ack), [1000, 1100, 1300, 5000, 1400]);
  eq('p.61 telnet', P.tfSeq(E.seq61).rows.map(x => [x.seq, x.ack]), [[42, 79], [79, 43], [43, 80]]);
}
{
  const r = P.tfConn(E.conn99).rows;
  eq('p.99 맺기 seq/ack', r.slice(0, 3).map(x => [x.f, x.seq, x.ack]), [['SYN', 8000, null], ['SYN+ACK', 15000, 8001], ['ACK', 8001, 15001]]);
  eq('p.93 상태', r.slice(0, 3).map(x => [x.cs, x.ss]), [['SYN_SENT', 'SYN_RCVD'], ['ESTABLISHED', 'SYN_RCVD'], ['ESTABLISHED', 'ESTABLISHED']]);
  const x = 10001, y = 17001;
  eq('p.97 · 101 끊기', r.slice(7).map(q => [q.f, q.seq, q.ack]), [['FIN', x, y], ['ACK', y, x + 1], ['FIN', y, x + 1], ['ACK', x + 1, y + 1]]);
  eq('p.97 끊기 상태', r.slice(7).map(q => [q.cs, q.ss]), [['FIN_WAIT_1', 'CLOSE_WAIT'], ['FIN_WAIT_2', 'CLOSE_WAIT'], ['TIME_WAIT', 'LAST_ACK'], ['TIME_WAIT', 'CLOSED']]);
  const h = P.tfConn({ x: 100, y: 500, d3: 0, mid: [], half: [300] }).rows;
  eq('p.101 반만 닫기', h.slice(-2).map(q => [q.f, q.seq, q.ack]), [['FIN', 801, 102], ['ACK', 102, 802]]);
}
{
  const r = P.tfAck(E.ack77).rows;
  eq('p.77~78 예제 프리셋', r.map(x => [x.ack, x.rule]), [[null, 'delay'], [1200, 'pair'], [null, 'delay'], [1300, 'timer'], [1300, 'dup'], [1500, 'fill']]);
  eq('p.77~78 프리셋 = 참조 구현', r.map(x => x.ack), refAck(E.ack77));
}
{
  const r = P.tfFast(E.fast80);
  eq('p.80 ACK=100 네 번 (처음 1 + 중복 3)', r.acks.map(a => [a.ack, a.dup]), [[100, 0], [100, 1], [100, 2], [100, 3]]);
  eq('p.80 네 번째 ACK 에서 Seq=100 재전송', [r.rtxAt, r.rtxSeq], [4, 100]);
  const r0 = P.tfFast({ base: 1000, lens: [100, 100, 100, 100], lost: 0 });
  eq('첫 세그먼트가 사라지면 첫 ACK 부터 중복 (p.81 y ≤ SendBase)', r0.acks.map(a => a.dup).concat(r0.rtxAt), [1, 2, 3, 3]);
}
{
  const r = P.tfAck({ e0: 1000, ev: [{ t: 'seg', s: 1000, n: 100 }, { t: 'seg', s: 1100, n: 100 }, { t: 'seg', s: 1200, n: 100 }, { t: 'timer' }, { t: 'seg', s: 1400, n: 100 }, { t: 'seg', s: 1300, n: 100 }, { t: 'timer' }] }).rows;
  eq('p.77 네 줄 + p.78 타이머 + idle', r.map(x => [x.ack, x.rule]), [[null, 'delay'], [1200, 'pair'], [null, 'delay'], [1300, 'timer'], [1300, 'dup'], [1500, 'fill'], [null, 'idle']]);
}

// ───── 2. 무작위(난이도 쉬움 · 보통 · 어려움): 생성기 조건 · 타당성 · 참조 구현 대조 ─────
const DIFFS = ['easy', 'mid', 'hard'];
const RW_EXPECT_LEN = { easy: 3, mid: 4, hard: 5 };
let cnt = { rw: 0, send: 0, seq: 0, conn: 0, ack: 0, fast: 0 };
for (let t = 0; t < N; t++) {
  const diff = DIFFS[t % 3];
  const c1 = P.tfNewRw(diff), a1 = P.tfRw(c1), r1 = refRw(c1);
  if (ok(`①(${diff}) 생성 문제가 버퍼를 넘거나 모자라지 않음`, !r1.err && P.tfValidRw(c1), r1.err)) {
    eq(`①(${diff}) 단계 수 (쉬움3/보통4/어려움5)`, c1.steps.length, RW_EXPECT_LEN[diff]);
    eq(`①(${diff}) rwnd · 쌓임`, a1.rows.map(x => ({ held: x.held, rwnd: x.rwnd })), r1.out);
    eq(`①(${diff}) ACK · 범위`, [a1.ack, a1.start, a1.end], [r1.ack, r1.start, r1.end]);
    ok(`①(${diff}) 끝 rwnd > 0 · 첫 단계 받기 · 앱 전달 포함`, a1.rwnd > 0 && c1.steps[0].t === 'rcv' && c1.steps.some(s => s.t === 'read'), c1);
    cnt.rw++;
  }
  const c2 = P.tfNewSend(diff), a2 = P.tfSend(c2), r2 = refSend(c2);
  if (ok(`②(${diff}) 생성 문제가 창 밖으로 보내지 않음`, !r2.err && P.tfValidSend(c2), r2.err)) {
    eq(`②(${diff}) 송신 창`, a2.rows.map(x => ({ base: x.base, next: x.next, end: x.end, usable: x.usable })), r2.out);
    cnt.send++;
  }
  const c3 = P.tfNewSeq(diff, t % 4 !== 0), a3 = P.tfSeq(c3), r3 = refSeq(c3);
  ok(`③(${diff}) 생성 타당성`, P.tfValidSeq(c3), c3);
  eq(`③(${diff}) Seq · ACK · 마지막 바이트`, a3.rows.map(x => ({ seq: x.seq, ack: x.ack, last: x.last })), r3);
  cnt.seq++;
  const c4 = P.tfNewConn(diff, t % 5 === 0 ? 'none' : 'mix'), a4 = P.tfConn(c4);
  ok(`④(${diff}) 생성 타당성`, P.tfValidConn(c4), c4);
  try { const r4 = refConn(c4); eq(`④(${diff}) 플래그 · Seq · ACK · 상태`, a4.rows.map(x => ({ d: x.d, f: x.f, n: x.n, seq: x.seq, ack: x.ack, cs: x.cs, ss: x.ss })), r4); cnt.conn++; } catch (e) { ok(`④(${diff}) 참조 상태 기계`, false, e.message); }
  const c5 = P.tfNewAck(diff), a5 = P.tfAck(c5);
  ok(`⑤-1(${diff}) 생성 타당성`, P.tfValidAck(c5), c5);
  eq(`⑤-1(${diff}) 받는 쪽 ACK`, a5.rows.map(x => x.ack), refAck(c5));
  ok(`⑤-1(${diff}) 슬라이드 밖 경우 없음`, !a5.rows.some(x => x.rule === 'dupP' || x.rule === 'old'), c5);
  cnt.ack++;
  const c6 = P.tfNewFast(diff), a6 = P.tfFast(c6), r6 = refFast(c6);
  ok(`⑤-2(${diff}) 생성 타당성`, P.tfValidFast(c6), c6);
  eq(`⑤-2(${diff}) 빠른 재전송`, { acks: a6.acks.map(a => ({ ack: a.ack, dup: a.dup })), rtxAt: a6.rtxAt, rtxSeq: a6.rtxSeq, after: a6.after }, r6);
  ok(`⑤-2(${diff}) 빠른 재전송 꼭 일어남`, a6.rtxAt !== null, c6);
  cnt.fast++;
}

// ───── 3. 채점: 난이도 · 옵션 · 프리셋 모두 정답 인정 · 흔한 실수 틀림 + 안내 ─────
const OPTS = [
  { diff: 'easy' },
  { diff: 'mid', rwCols: 'full', sendCols: 'four', seqRange: 'on', seqLen: 'mix', connStates: 'all', connMid: 'mix' },
  { diff: 'hard', connStates: 'some', connMid: 'mix', ackMode: 'fr' },
  { diff: 'mid', connStates: 'off', connMid: 'none', seqLen: 'round' },
];
let fields = 0, whyHit = 0, whyTry = 0;
for (let t = 0; t < Math.max(400, N / 5); t++) {
  const opt = Object.assign(P.tfLoadOpt(), OPTS[t % OPTS.length]);
  P.TF = { view: 'rw', src: 'rand', opt, st: null };
  for (const m of ['rw', 'send', 'seq', 'conn', 'ackr', 'fr']) {
    const ex = t === 0 ? { rw: 'rw2025', send: 'send85', seq: 'seq100', conn: 'conn99', ackr: 'ack77', fr: 'fast80' }[m] : undefined;
    const st = P.TF_MODES[m].make(ex);
    P.TF.st = Object.assign({ vals: {}, marks: null, revealed: false }, st);
    ok(`${m} 칸이 있음 · 그림 단계가 있음`, st.F.length > 0 && st.steps.length > 0);
    ok(`${m} 칸 key 겹치지 않음`, new Set(st.F.map(f => f.k)).size === st.F.length);
    ok(`${m} 모든 칸의 r 이 그림 단계 안`, st.F.every(f => f.r >= 0 && f.r < st.steps.length), st.F.map(f => [f.k, f.r]));
    for (const f of st.F) {
      fields++;
      const a = P.tfAnsText(f);
      ok(`${m} ${f.lab} 정답 그대로 맞음`, P.tfOkVal(f, a), a);
      if (f.kind === 'num' && f.ans !== null) {
        ok(`${m} ${f.lab} 쉼표 · 공백 · 바이트 붙여도 맞음`, P.tfOkVal(f, ' ' + f.ans.toLocaleString('en-US') + ' 바이트'), f.ans);
        ok(`${m} ${f.lab} +1 은 틀림`, !P.tfOkVal(f, String(f.ans + 1)));
        ok(`${m} ${f.lab} − 는 틀림`, !P.tfOkVal(f, '-'));
        whyTry++; if (f.why && f.why(String(f.ans - 1))) whyHit++;
        if (f.why) for (const junk of ['abc', '', '-', '999999999', String(f.ans + 1)]) { try { f.why(junk); } catch (e) { ok(`${m} ${f.lab} 실수 안내가 오류 없이`, false, e.message); } }
      }
      if (f.kind === 'num' && f.ans === null) { ok(`${m} ${f.lab} 안 보냄 = − · 없음 모두 맞음`, P.tfOkVal(f, '−') && P.tfOkVal(f, '없음') && P.tfOkVal(f, '-')); ok(`${m} ${f.lab} 숫자는 틀림`, !P.tfOkVal(f, '1000')); }
      if (f.kind === 'state') {
        const hy = f.ans.replace(/_/g, '-'), low = f.ans.toLowerCase().replace(/_/g, ' ');
        ok(`${m} 상태 ${f.ans} 하이픈 · 소문자 · 띄어쓰기 표기도 맞음`, P.tfOkVal(f, hy) && P.tfOkVal(f, low));
        if (f.ans === 'ESTABLISHED') ok('ESTAB (p.93) 도 맞음', P.tfOkVal(f, 'ESTAB'));
        if (f.ans === 'TIME_WAIT') ok('TIMED_WAIT (p.97) 도 맞음', P.tfOkVal(f, 'TIMED_WAIT'));
        if (f.ans === 'SYN_SENT') ok('SYNSENT (p.93) 도 맞음', P.tfOkVal(f, 'SYNSENT'));
        if (f.ans === 'SYN_RCVD') ok('SYN RCVD (p.93) 도 맞음', P.tfOkVal(f, 'SYN RCVD'));
        const wrong = f.ans === 'CLOSE_WAIT' ? 'FIN_WAIT_1' : 'CLOSE_WAIT';
        ok(`${m} 상태 ${f.ans} 에 다른 상태는 틀림 + 안내`, !P.tfOkVal(f, wrong) && f.why(wrong) !== undefined);
      }
      if (f.kind === 'flags') {
        const forms = { SYN: ['syn', 'SYN'], 'SYN+ACK': ['SYNACK', 'syn ack', 'SYN, ACK', 'ack+syn'], ACK: ['ack', ' ACK '], FIN: ['fin', 'FIN+ACK', 'fin ack'] }[f.alt[0]];
        forms.forEach(x => ok(`${m} 플래그 ${f.alt[0]} 를 '${x}' 로 적어도 맞음`, P.tfOkVal(f, x)));
        ok(`${m} 플래그 ${f.alt[0]} 에 다른 조합은 틀림`, !P.tfOkVal(f, f.alt[0] === 'ACK' ? 'SYN' : 'ACK') && !P.tfOkVal(f, 'XYZ'));
      }
    }
  }
}

// 실수 안내 핵심 검증
P.TF = { opt: P.tfLoadOpt(), st: null };
{
  const st = P.TF_MODES.rw.make('rw2025'), F = k => st.F.find(f => f.k === k);
  ok('2025-3 끝 10500 → "끝 번호 포함 −1" 안내', /−1/.test(F('en').why('10500')));
  ok('2025-3 시작 5999 → "다음 번호" 안내', /다음 번호/.test(F('st').why('5999')));
  ok('2025-3 단계3 rwnd 2500 → 반영 안 함 안내', F('w2').why('2500') !== '');
  ok('2025-3 단계3 rwnd 500 → 쌓인 데이터 안내', /쌓인/.test(F('w2').why('500')));
  ok('2025-3 단계3 rwnd 500(=2500−2000) 계열 오답 처리', !P.tfOkVal(F('w2'), '500'));
}
{
  const st = P.TF_MODES.seq.make('seq100'), F = k => st.F.find(f => f.k === k);
  ok('p.100 첫 Seq 8000 → SYN 1 소비 안내', /SYN/.test(F('s0').why('8000')));
  ok('p.100 ACK 9999 계열(−1) 안내', /\+ 1|다음/.test(F('a2').why('10000')));
}
{
  const st = P.TF_MODES.fr.make('fast80'), F = k => st.F.find(f => f.k === k);
  ok('p.80 재전송 5번째 → 중복 세는 법 안내', F('rt').why('5') !== '');
  ok('p.80 둘째 ACK 중복 2 → 새 ACK 는 중복 아님 안내', /중복으로 세지/.test(F('d1').why('2')));
  ok('p.80 재전송 Seq 120 → 사라진 세그먼트 안내', F('rs').why('120') !== '');
}

console.log(`\n계산 검사: 통과 ${pass} · 실패 ${fail}`);
console.log(`무작위 문제 (쉬움/보통/어려움): ① ${cnt.rw} · ② ${cnt.send} · ③ ${cnt.seq} · ④ ${cnt.conn} · ⑤ 받는 쪽 ${cnt.ack} · 빠른 재전송 ${cnt.fast}, 채점 칸 ${fields}개, −1 실수 안내 ${whyHit}/${whyTry}`);
process.exit(fail ? 1 : 0);
