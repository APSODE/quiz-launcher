// 13_TCP_흐름_연결.js — quiz_launcher 플러그인: TCP 흐름 제어(수신 버퍼 · rwnd · 송신 창) · 순서 번호/ACK 추적 · 연결 맺기/끊기 · ACK 만들기 · 빠른 재전송 연습
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 tf / TF 접두어, CSS 는 tf-, 저장소 키 tfOpt
//   (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg · ar · enc · nat · cs · crc 와 겹치지 않음).
// 연습 메뉴에는 OX · 빈칸 · 용어 문항을 넣지 않는다(2026-12-19 사용자 확정) — 계산 · 표 채우기 · 단계 추적만.
//
// 수업 기준 (Chapter_3.ppt, 쪽 번호는 슬라이드 아래 "Transport Layer 3-N" — PDF 쪽과 같음, 범위 3.5 TCP 만)
//   p.56   세그먼트 구조: 순서 번호 · ACK 번호는 바이트 단위(not segments!), 플래그 A · S · F, receive window
//   p.58   Seq = 세그먼트 데이터 첫 바이트의 번호, ACK = 상대에게서 다음에 받을 바이트 번호 · 누적 ACK
//          송신 번호 공간 4구역: sent ACKed / sent not-yet ACKed(in-flight) / usable but not yet sent / not usable (창 크기 N)
//          순서 어긋난 세그먼트 처리는 "TCP spec doesn't say — up to implementer" → ⑤ 에서는 "버퍼에 둔다"를 문제 가정으로 밝힌다
//   p.59   200 · 150 · 100 바이트를 보내면 seq 300 · 500 · 650 (첫 번호는 무작위, 0 · 1 부터가 아님)
//   p.60   누적 ACK: seq 1000(100B) · 1100(200B) · 1300(100B) → ACK 1400 ("다음에 받을 바이트 번호")
//   p.61   telnet: Seq=42, ACK=79 'C' → Seq=79, ACK=43 → Seq=43, ACK=80
//   p.73~74 NextSeqNum = NextSeqNum + length(data), ACK y > SendBase 이면 SendBase = y
//   p.77   ACK 만들기 4줄: ① 순서대로 + 밀린 ACK 없음 → 지연 ACK(최대 500ms 기다림, 다음 세그먼트 없으면 보냄)
//          ② 순서대로 + ACK 하나 밀림 → 바로 누적 ACK 하나 ③ 순서 어긋남(빈틈) → 바로 중복 ACK(다음 기다리는 번호)
//          ④ 빈틈을 (아래 끝부터) 메우는 세그먼트 → 바로 ACK
//   p.78   지연 ACK: n 번째마다 ACK, 대부분 n = 2 (No ACK, ACK, …), 하나 받고 타이머(표준 500ms) 지나면 ACK
//   p.79~81 빠른 재전송: 같은 데이터에 대한 ACK 3개 더(3중복 ACK) → 가장 작은 Seq 의 미확인 세그먼트 다시 보냄.
//          p.81 코드: y > SendBase → SendBase = y / 아니면 y 의 중복 횟수 +1, 횟수 = 3 이면 Seq y 세그먼트 재전송
//          p.80 그림: ACK=100 이 네 번(처음 1 + 중복 3) 온 뒤 Seq=100 재전송
//   p.84   rwnd = 빈 버퍼 공간(free buffer space) = RcvBuffer − 버퍼에 쌓인 데이터(buffered data), 받는 쪽이 헤더에 실어 알림,
//          보내는 쪽은 아직 ACK 못 받은(in-flight) 데이터를 rwnd 이하로
//   p.85~86 흐름 제어 예제: AN = 1601, W = 1000 → "1601 through 2600" 받음 → 창 끝 = AN + W − 1, A 의 창은 보낼 때마다 줄고 credit 로 늘어남
//   p.87   Sender Window = min(RWND, CWND), SendBase · NextSeqNum · WindowRange
//   p.92~94 3단계 연결 맺기: SYN(Seq=x) → SYNACK(Seq=y, ACKnum=x+1) → ACK(ACKnum=y+1, 데이터 실을 수 있음),
//          상태 LISTEN · SYNSENT · SYN RCVD · ESTAB (p.94 FSM: SYN 받고 SYNACK 보내며 SYN rcvd, SYNACK 받고 ACK 보내며 ESTAB)
//   p.95~97 끊기: FIN(seq=x) → ACK(x+1) → FIN(seq=y) → ACK(y+1), 상태 FIN_WAIT_1 · CLOSE_WAIT · FIN_WAIT_2 · LAST_ACK · TIMED_WAIT · CLOSED
//   p.98   SYN · SYN+ACK 는 데이터 없이 번호 1 소비, 데이터 없는 ACK 는 소비 안 함, 데이터 없는 FIN · FIN+ACK 는 1 소비
//   p.99~101 숫자 예: SYN seq 8000 → SYN+ACK seq 15000 ack 8001 → ACK seq 8001 ack 15001, 데이터 8001–9000 · 9001–10000,
//          서버 데이터 15001–17000(ack 10001), 클라이언트 ACK seq 10001 ack 17001 · 반만 닫기(half close): FIN seq x ack y → ACK seq y ack x+1
//          → 서버 데이터 → FIN seq z ack x+1 → ACK seq x+1 ack z+1
//   p.102~103 상태 이름 ESTABLISHED · FIN-WAIT-1 · FIN-WAIT-2 · TIME-WAIT · CLOSE-WAIT · LAST-ACK · CLOSED · SYN-SENT · SYN-RCVD · LISTEN
//          (클라이언트는 CLOSED 에서 active open, 서버는 passive open 으로 LISTEN)
// 기출: 2025-3 (10점) 버퍼 5000, 저장 데이터 없음, 1000 받음 → 1500 받음 → 앱에 2000 전달, 첫 수신 데이터 순서 번호 3500
//       → rwnd 4000 · 2500 · 4500, ACK 6000, WindowRange 6000 ~ 10499 (정답_대조표.md, 끝 = AN + W − 1, p.85~86)
//   (2025-1 ①②③④ OX · 2025-2① 지연 ACK 빈칸은 이 메뉴에 넣지 않음 — 같은 개념을 계산 · 추적으로만 연습)
// 넣지 않은 것: LastByteRcvd · LastByteRead 변수 이름(슬라이드에 없음, p.84 는 buffered data 그림뿐), 타임아웃 · RTT(6_RTT_혼잡제어),
//   cwnd(6_), 동시 FIN(p.96 "with small modification" 만 있음), RST(p.104 그림만), 서버가 먼저 끊기(슬라이드 예가 모두 클라이언트 먼저)
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 검사 check/tf-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   tfRw(c)     ① 수신 버퍼. c = { buf, init(처음 버퍼에 있던 안 읽은 바이트), seq0(첫 수신 데이터 순서 번호), steps: [{ t: 'rcv' | 'read', n }] }
//               → { rows: [{ t, n, seq(rcv 만), last(rcv 만), held(단계 뒤 쌓인 데이터), rwnd, read(앱이 읽은 마지막 바이트 번호), ack }], ack, rwnd, start, end }
//   tfSend(c)   ② 송신 창. c = { an0, w0, ev: [{ t: 'send', n } | { t: 'ack', an, w }] }
//               → { rows: [{ t, seq, n, an, w, base, next, end, usable }] }  rows[0] = 처음 상태
//   tfSeq(c)    ③ 순서 번호 · ACK. c = { isn: { c, s } | null, next: { c, s } | null, rows: [{ d: 'c' | 's', n }] }
//               → { start: { c, s }, rows: [{ d, n, seq, ack, first, last }] }
//   tfConn(c)   ④ 연결 맺기 · 끊기. c = { x, y, d3(셋째 ACK 데이터), mid: [{ d, n }], half: [n…](반만 닫힌 동안 서버 데이터) }
//               → { rows: [{ d, f(플래그), seq, ack(SYN 은 null), n, cs, ss(이 세그먼트를 받는 쪽이 처리한 뒤 두 쪽 상태), ph }] }
//   tfAck(c)    ⑤-1 받는 쪽 ACK 만들기. c = { e0, ev: [{ t: 'seg', s, n } | { t: 'timer' }] }
//               → { rows: [{ t, s, n, ack(null = 안 보냄), rule, exp, held }] }  rule = 'delay' | 'pair' | 'dup' | 'fill' | 'timer' | 'idle'
//   tfFast(c)   ⑤-2 빠른 재전송. c = { base, lens: [n…], lost }  → { segs, acks: [{ seg, ack, dup }], rtxAt(1부터), rtxSeq, after }
//   tfNum · tfNone · tfFlags · tfState   입력 해석
// ════════════════════════════════════════════════════════
function tfRw(c) {
  let held = c.init, recv = c.seq0, read = c.seq0 - c.init - 1;   // recv = 다음에 받을 바이트 번호, read = 앱이 읽어 간 마지막 바이트
  const rows = c.steps.map(s => {
    const r = { t: s.t, n: s.n };
    if (s.t === 'rcv') { r.seq = recv; r.last = recv + s.n - 1; recv += s.n; held += s.n; }
    else { held -= s.n; read += s.n; }
    r.held = held; r.rwnd = c.buf - held; r.read = read; r.ack = recv;
    return r;
  });
  const rwnd = c.buf - held;
  return { rows, ack: recv, rwnd, start: recv, end: recv + rwnd - 1 };
}
function tfSend(c) {
  let base = c.an0, next = c.an0, end = c.an0 + c.w0 - 1;
  const rows = [{ t: 'start', an: c.an0, w: c.w0, base, next, end, usable: Math.max(0, end - next + 1) }];
  c.ev.forEach(e => {
    const r = { t: e.t };
    if (e.t === 'send') { r.seq = next; r.n = e.n; next += e.n; }
    else { r.an = e.an; r.w = e.w; if (e.an > base) base = e.an; end = e.an + e.w - 1; }
    Object.assign(r, { base, next, end, usable: Math.max(0, end - next + 1) });
    rows.push(r);
  });
  return { rows };
}
function tfSeq(c) {
  const next = c.isn ? { c: c.isn.c + 1, s: c.isn.s + 1 } : { c: c.next.c, s: c.next.s }, start = { c: next.c, s: next.s };
  const rows = c.rows.map(x => {
    const o = x.d === 'c' ? 's' : 'c', r = { d: x.d, n: x.n, seq: next[x.d], ack: next[o] };
    if (x.n > 0) { r.first = r.seq; r.last = r.seq + x.n - 1; }
    next[x.d] += x.n;
    return r;
  });
  return { start, rows };
}
function tfConn(c) {
  const rows = [], nx = { c: c.x, s: c.y };
  const add = (d, f, n, cs, ss, ph, noAck) => {
    const o = d === 'c' ? 's' : 'c';
    rows.push({ d, f, n, seq: nx[d], ack: noAck ? null : nx[o], cs, ss, ph });
    nx[d] += n + (f === 'SYN' || f === 'SYN+ACK' || f === 'FIN' ? 1 : 0);
  };
  add('c', 'SYN', 0, 'SYN_SENT', 'SYN_RCVD', 'open', true);
  add('s', 'SYN+ACK', 0, 'ESTABLISHED', 'SYN_RCVD', 'open');
  add('c', 'ACK', c.d3 || 0, 'ESTABLISHED', 'ESTABLISHED', 'open');
  (c.mid || []).forEach(m => add(m.d, 'ACK', m.n, 'ESTABLISHED', 'ESTABLISHED', 'data'));
  add('c', 'FIN', 0, 'FIN_WAIT_1', 'CLOSE_WAIT', 'close');
  add('s', 'ACK', 0, 'FIN_WAIT_2', 'CLOSE_WAIT', 'close');
  (c.half || []).forEach(n => { add('s', 'ACK', n, 'FIN_WAIT_2', 'CLOSE_WAIT', 'half'); add('c', 'ACK', 0, 'FIN_WAIT_2', 'CLOSE_WAIT', 'half'); });
  add('s', 'FIN', 0, 'TIME_WAIT', 'LAST_ACK', 'close');
  add('c', 'ACK', 0, 'TIME_WAIT', 'CLOSED', 'close');
  return { rows };
}
// 받는 쪽: exp = 다음에 기다리는 바이트, held = 순서 어긋나 버퍼에 둔 구간들 [s, e) (문제 가정), pending = 지연 중인 ACK
function tfAck(c) {
  let exp = c.e0, pending = false, held = [];
  const merge = () => { let moved = true; while (moved) { moved = false; for (let i = 0; i < held.length; i++) if (held[i][0] <= exp) { exp = Math.max(exp, held[i][1]); held.splice(i, 1); moved = true; break; } } };
  const rows = c.ev.map(e => {
    const r = { t: e.t, s: e.s, n: e.n };
    if (e.t === 'timer') {
      if (pending) { r.ack = exp; r.rule = 'timer'; pending = false; } else { r.ack = null; r.rule = 'idle'; }
    } else if (e.s === exp) {
      const gap = held.length > 0;
      exp += e.n;
      if (gap) { merge(); r.ack = exp; r.rule = 'fill'; pending = false; }
      else if (pending) { r.ack = exp; r.rule = 'pair'; pending = false; }
      else { r.ack = null; r.rule = 'delay'; pending = true; }
    } else if (e.s > exp) {
      held.push([e.s, e.s + e.n]); held.sort((a, b) => a[0] - b[0]);
      r.ack = exp; r.rule = pending ? 'dupP' : 'dup'; pending = false;
    } else { r.ack = exp; r.rule = 'old'; pending = false; }
    r.exp = exp; r.held = held.map(h => h.slice());
    return r;
  });
  return { rows };
}
function tfFast(c) {
  const segs = []; let s = c.base;
  c.lens.forEach(n => { segs.push({ seq: s, n }); s += n; });
  const got = segs.map(() => false), dup = {}, acks = [];
  let exp = c.base, base = c.base, rtxAt = null, rtxSeq = null;
  const advance = () => { segs.forEach((g, i) => { if (got[i] && g.seq === exp) exp += g.n; }); };
  segs.forEach((g, i) => {
    if (i === c.lost) return;
    got[i] = true; advance();
    const y = exp, a = { seg: i, ack: y, dup: 0 };
    if (y > base) base = y;
    else { dup[y] = (dup[y] || 0) + 1; a.dup = dup[y]; if (dup[y] === 3 && rtxAt === null) { rtxAt = acks.length + 1; rtxSeq = y; } }
    acks.push(a);
  });
  got[c.lost] = true; advance();
  return { segs, acks, rtxAt, rtxSeq, after: exp };
}
function tfNum(s) {
  const t = String(s == null ? '' : s).replace(/[\s,]/g, '').replace(/(바이트|byte|bytes|B)$/i, '');
  return /^-?\d+$/.test(t) ? parseInt(t, 10) : null;
}
function tfNone(s) { return /^(-|−|—|–|없음|없다|안보냄|안보낸다|보내지않음|x|none|no)$/i.test(String(s == null ? '' : s).replace(/\s/g, '')); }
const TF_FLAG_ORDER = ['SYN', 'FIN', 'ACK'];
function tfFlags(s) {
  let t = String(s == null ? '' : s).toUpperCase().replace(/SYNACK/g, 'SYN ACK').replace(/FINACK/g, 'FIN ACK');
  const tok = t.split(/[^A-Z]+/).filter(Boolean);
  if (!tok.length || tok.some(x => !TF_FLAG_ORDER.includes(x))) return null;
  return TF_FLAG_ORDER.filter(f => tok.includes(f)).join('+');
}
// 슬라이드에 나온 이름만 받는다 (p.93 SYNSENT · SYN RCVD · ESTAB, p.97 TIMED_WAIT, p.102~103 하이픈 표기)
const TF_STATES = ['CLOSED', 'LISTEN', 'SYN_SENT', 'SYN_RCVD', 'ESTABLISHED', 'FIN_WAIT_1', 'FIN_WAIT_2', 'CLOSE_WAIT', 'LAST_ACK', 'TIME_WAIT'];
function tfState(s) {
  const t = String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const alias = { ESTAB: 'ESTABLISHED', TIMEDWAIT: 'TIME_WAIT' };
  if (alias[t]) return alias[t];
  return TF_STATES.find(x => x.replace(/_/g, '') === t) || null;
}
const TF_EXAMPLES = {
  rw2025: { buf: 5000, init: 0, seq0: 3500, steps: [{ t: 'rcv', n: 1000 }, { t: 'rcv', n: 1500 }, { t: 'read', n: 2000 }] },
  send85: { an0: 1001, w0: 1400, ev: [{ t: 'send', n: 200 }, { t: 'send', n: 200 }, { t: 'send', n: 200 }, { t: 'send', n: 200 }, { t: 'send', n: 200 },
    { t: 'ack', an: 1601, w: 1000 }, { t: 'send', n: 200 }, { t: 'send', n: 200 }, { t: 'send', n: 200 }, { t: 'ack', an: 2601, w: 1400 }] },
  seq100: { isn: { c: 8000, s: 15000 }, rows: [{ d: 'c', n: 1000 }, { d: 'c', n: 1000 }, { d: 's', n: 2000 }, { d: 'c', n: 0 }] },
  seq60: { isn: null, next: { c: 1000, s: 5000 }, rows: [{ d: 'c', n: 100 }, { d: 'c', n: 200 }, { d: 'c', n: 100 }, { d: 's', n: 0 }] },
  seq61: { isn: null, next: { c: 42, s: 79 }, rows: [{ d: 'c', n: 1 }, { d: 's', n: 1 }, { d: 'c', n: 0 }] },
  conn99: { x: 8000, y: 15000, d3: 0, mid: [{ d: 'c', n: 1000 }, { d: 'c', n: 1000 }, { d: 's', n: 2000 }, { d: 'c', n: 0 }], half: [] },
  ack77: { e0: 1000, ev: [{ t: 'seg', s: 1000, n: 100 }, { t: 'seg', s: 1100, n: 100 }, { t: 'seg', s: 1200, n: 100 }, { t: 'timer' }, { t: 'seg', s: 1400, n: 100 }, { t: 'seg', s: 1300, n: 100 }] },
  fast80: { base: 92, lens: [8, 20, 20, 20, 20], lost: 1 },
};

// ════════════════════════════════════════════════════════
//  무작위 문제 생성 + 타당성 · 정답 유일성 자동 검증
// ════════════════════════════════════════════════════════
function tfPick(a) { return a[prRand(0, a.length - 1)]; }
function tfShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = prRand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function tfDiffNorm(d) { return d === 'easy' || d === 'hard' ? d : 'mid'; }

// ① 수신 버퍼 · rwnd: 쉬움 3단계 / 보통 4단계 / 어려움 5단계, 버퍼 크기 · 초기 상태 · 수신/읽기 순서 · 시작 번호 무작위
function tfValidRw(c) {
  if (!c || !c.steps || !c.steps.length || c.steps[0].t !== 'rcv') return false;
  if (c.init < 0 || c.init >= c.buf) return false;
  let held = c.init, rcvs = 0, reads = 0;
  for (const s of c.steps) {
    if (s.n <= 0) return false;
    if (s.t === 'rcv') { held += s.n; rcvs++; if (held > c.buf) return false; }
    else if (s.t === 'read') { held -= s.n; reads++; if (held < 0) return false; }
    else return false;
  }
  const r = tfRw(c);
  return rcvs >= 1 && reads >= 1 && r.rwnd > 0 && r.start <= r.end;
}
function tfNewRw(diffOrLen) {
  const n = typeof diffOrLen === 'number' && diffOrLen >= 3 ? diffOrLen : ({ easy: 3, mid: 4, hard: 5 }[tfDiffNorm(diffOrLen)]);
  const diff = typeof diffOrLen === 'string' ? tfDiffNorm(diffOrLen) : (n <= 3 ? 'easy' : n >= 5 ? 'hard' : 'mid');
  for (let tries = 0; tries < 300; tries++) {
    const buf = diff === 'easy' ? tfPick([4000, 5000, 6000]) : diff === 'mid' ? tfPick([4000, 5000, 6000, 8000]) : tfPick([5000, 6000, 8000, 10000]);
    const units = diff === 'easy' ? [500] : diff === 'mid' ? (buf <= 5000 ? [250, 500] : [500, 1000]) : [200, 250, 500, 1000].filter(x => buf % x === 0);
    const u = tfPick(units);
    const init = diff === 'easy' ? (prRand(0, 9) < 8 ? 0 : u) : diff === 'mid' ? (prRand(0, 9) < 5 ? 0 : u * prRand(1, 2)) : (prRand(0, 9) < 3 ? 0 : u * prRand(1, 3));
    const seq0 = diff === 'easy' ? prRand(2, 30) * 500 : diff === 'mid' ? prRand(2, 60) * 500 + (prRand(0, 2) === 0 ? 1 : 0) : prRand(10, 95) * 100 + tfPick([0, 1, 50]);
    const steps = []; let held = init, reads = 0;
    for (let i = 0; i < n; i++) {
      const canRead = held >= u && i > 0;
      const wantRead = canRead && (prRand(0, 9) < (diff === 'hard' ? 4 : 4) || (i === n - 1 && reads === 0));
      if (wantRead) {
        const m = u * prRand(1, Math.floor(held / u));
        steps.push({ t: 'read', n: m }); held -= m; reads++;
      } else {
        const free = buf - held;
        if (free < u) {
          if (!canRead) break;
          const m = u * prRand(1, Math.floor(held / u));
          steps.push({ t: 'read', n: m }); held -= m; reads++; continue;
        }
        const maxU = Math.max(1, Math.min(Math.floor(free / u), Math.floor(buf / u / 2)));
        const m = u * prRand(1, maxU);
        steps.push({ t: 'rcv', n: m }); held += m;
      }
    }
    const rcvs = steps.filter(s => s.t === 'rcv');
    if (steps.length !== n || new Set(rcvs.map(s => s.n)).size < Math.min(2, rcvs.length)) continue;
    const cand = { buf, init, seq0, steps };
    if (tfValidRw(cand)) return cand;
  }
  const fb = { buf: 6000, init: 0, seq0: 4000, steps: [{ t: 'rcv', n: 1000 }, { t: 'rcv', n: 1500 }, { t: 'read', n: 1000 }, { t: 'rcv', n: 500 }, { t: 'read', n: 1000 }].slice(0, n) };
  if (!fb.steps.some(s => s.t === 'read')) fb.steps[n - 1] = { t: 'read', n: 1000 };
  return fb;
}

// ② 송신 창: 난이도별 사건 수 · 크기 변동 · credit 소진, 창 밖 전송 · 미송신 ACK · 창 역행 금지
function tfValidSend(c) {
  if (!c || c.w0 <= 0 || !c.ev || !c.ev.length) return false;
  let base = c.an0, next = c.an0, end = c.an0 + c.w0 - 1, acks = 0;
  for (const e of c.ev) {
    if (e.t === 'send') {
      if (e.n <= 0 || next + e.n - 1 > end) return false;
      next += e.n;
    } else if (e.t === 'ack') {
      if (e.w <= 0 || e.an <= base || e.an > next) return false;
      base = e.an; end = e.an + e.w - 1;
      if (end < next - 1) return false;
      acks++;
    } else return false;
  }
  return acks >= 1;
}
function tfNewSend(diffIn) {
  const diff = tfDiffNorm(diffIn);
  const minN = diff === 'easy' ? 5 : diff === 'mid' ? 7 : 8;
  const maxN = diff === 'easy' ? 6 : diff === 'mid' ? 8 : 10;
  for (let tries = 0; tries < 300; tries++) {
    const S = diff === 'easy' ? tfPick([200, 500, 1000]) : diff === 'mid' ? tfPick([100, 200, 250, 500, 1000]) : tfPick([100, 200, 250, 500]);
    const an0 = diff === 'easy' ? prRand(1, 20) * 1000 + 1 : diff === 'mid' ? tfPick([prRand(1, 30) * 1000 + 1, prRand(1, 60) * S]) : prRand(10, 90) * 100 + tfPick([0, 1]);
    const w0 = S * prRand(diff === 'easy' ? 3 : 3, diff === 'easy' ? 5 : 7);
    let base = an0, next = an0, end = an0 + w0 - 1;
    const ev = [], sentEnds = [], n = prRand(minN, maxN);
    let acks = 0;
    while (ev.length < n) {
      const usable = end - next + 1;
      const ackable = sentEnds.filter(x => x > base);
      const mustAck = usable < S;
      const wantSend = usable >= S && (prRand(0, 9) < 6 || !ackable.length);
      if (wantSend && !mustAck) {
        const mult = (diff === 'hard' && usable >= S * 2 && prRand(0, 2) === 0) || (diff === 'mid' && usable >= S * 2 && prRand(0, 4) === 0) ? 2 : 1;
        const sz = S * mult;
        ev.push({ t: 'send', n: sz }); next += sz; sentEnds.push(next); continue;
      }
      if (!ackable.length) break;
      const an = ackable[prRand(0, ackable.length - 1)];
      const minW = Math.max(1, Math.ceil((next - an) / S));
      const w = S * prRand(minW, minW + (diff === 'easy' ? 3 : 4));
      ev.push({ t: 'ack', an, w }); base = an; end = an + w - 1; acks++;
    }
    if (ev.length < n) continue;
    const minA = diff === 'hard' ? 2 : 1, maxA = diff === 'easy' ? 2 : 3;
    if (acks < minA || acks > maxA) continue;
    const cand = { an0, w0, ev };
    if (!tfValidSend(cand)) continue;
    const res = tfSend(cand);
    if (diff === 'hard' && !res.rows.some(r => r.usable === 0) && tries < 120) continue;
    if (diff === 'mid' && !res.rows.some(r => r.usable === 0) && prRand(0, 1)) continue;
    return cand;
  }
  return Object.assign({}, TF_EXAMPLES.send85);
}

// ③ Seq · ACK 추적: 시작 번호 · 방향 · 길이(1 · 536 · 1460 등) · 데이터 없는 ACK 무작위
function tfLen(mix, diff) {
  if (!mix) return tfPick([100, 200, 500, 1000]);
  if (diff === 'easy') return tfPick([1, 100, 200, 500, 536, 1000]);
  if (diff === 'hard') return tfPick([1, 20, 64, 128, 250, 536, 1000, 1460]);
  return tfPick([1, 20, 100, 200, 300, 500, 536, 1000, 1460]);
}
function tfNewSeqRows(cnt, mix, diff) {
  const rows = []; let d = prRand(0, 3) ? 'c' : 's';
  while (rows.length < cnt) {
    const run = Math.min(prRand(1, diff === 'easy' ? 2 : 3), cnt - rows.length);
    for (let i = 0; i < run; i++) rows.push({ d, n: tfLen(mix, diff) });
    if (rows.length >= cnt) break;
    d = d === 'c' ? 's' : 'c';
    if (prRand(0, 1)) { rows.push({ d, n: 0 }); d = d === 'c' ? 's' : 'c'; }
  }
  if (rows[rows.length - 1].n > 0 && rows.length < cnt + 1 && prRand(0, 2)) rows.push({ d: rows[rows.length - 1].d === 'c' ? 's' : 'c', n: 0 });
  return rows;
}
function tfIsn(clean) { return clean || prRand(0, 2) === 0 ? prRand(1, 60) * 1000 : prRand(100, 64000); }
function tfValidSeq(c) {
  if (!c || !c.rows || c.rows.length < 3) return false;
  const dirs = new Set(c.rows.map(r => r.d));
  if (dirs.size < 2 || !c.rows.some(r => r.n > 0)) return false;
  const st = c.isn || c.next;
  if (!st || st.c < 1 || st.s < 1 || Math.abs(st.c - st.s) < 200) return false;
  return true;
}
function tfNewSeq(diffOrMix, mixArg) {
  const diff = typeof diffOrMix === 'string' ? tfDiffNorm(diffOrMix) : 'mid';
  const mix = typeof diffOrMix === 'boolean' ? diffOrMix : (mixArg == null ? true : !!mixArg);
  const cnt = diff === 'easy' ? 4 : diff === 'mid' ? 5 : prRand(6, 7);
  for (let tries = 0; tries < 200; tries++) {
    const rows = tfNewSeqRows(cnt, mix, diff);
    if (diff !== 'easy' && !rows.some(r => r.n === 0)) continue;
    const c0 = tfIsn(diff === 'easy'), s0 = tfIsn(diff === 'easy');
    const cand = prRand(0, 9) < 6 ? { isn: { c: c0, s: s0 }, rows } : { isn: null, next: { c: c0, s: s0 }, rows };
    if (tfValidSeq(cand)) return cand;
  }
  return { isn: { c: 4000, s: 12000 }, rows: [{ d: 'c', n: 536 }, { d: 'c', n: 1000 }, { d: 's', n: 1460 }, { d: 'c', n: 0 }] };
}

// ④ 연결 맺기 · 끊기: 초기 ISN · 중간 데이터 · 반만 닫기(half-close) · 묻는 줄 구성이 난이도별로 무작위
function tfValidConn(c) {
  if (!c || c.x < 1 || c.y < 1 || Math.abs(c.x - c.y) < 300) return false;
  if (c.d3 < 0) return false;
  const r = tfConn(c).rows;
  return r.length >= 7 && r[0].f === 'SYN' && r[1].f === 'SYN+ACK' && r[r.length - 1].ss === 'CLOSED';
}
function tfNewConn(diffOrMid, midArg) {
  const isLegacy = diffOrMid === 'none' || diffOrMid === 'short' || diffOrMid === 'mix';
  const diff = isLegacy ? 'mid' : tfDiffNorm(diffOrMid);
  const midOpt = isLegacy ? diffOrMid : (midArg || 'mix');
  for (let tries = 0; tries < 200; tries++) {
    const x = tfIsn(diff === 'easy'), y = tfIsn(diff === 'easy');
    if (Math.abs(x - y) < 500) continue;
    const d3 = midOpt === 'none' || diff === 'easy' ? 0 : (prRand(0, 9) < (diff === 'hard' ? 4 : 2) ? tfLen(false, diff) : 0);
    let m = [];
    if (midOpt !== 'none') {
      if (diff === 'easy') {
        if (prRand(0, 1)) m = [{ d: 'c', n: tfLen(false, 'easy') }, { d: 's', n: 0 }];
      } else if (diff === 'mid') {
        m = tfNewSeqRows(prRand(1, 2), false, 'mid');
        if (m[m.length - 1].d === 'c' && m[m.length - 1].n > 0) m.push({ d: 's', n: 0 });
      } else {
        m = tfNewSeqRows(prRand(2, 3), true, 'hard').slice(0, 4);
        if (m[m.length - 1].d === 'c' && m[m.length - 1].n > 0) m.push({ d: 's', n: 0 });
      }
    }
    const half = midOpt === 'none' || diff === 'easy' ? [] : diff === 'mid' ? (prRand(0, 9) < 5 ? [tfLen(false, 'mid')] : []) : (prRand(0, 9) < 8 ? (prRand(0, 3) === 0 ? [tfLen(false, 'hard'), tfLen(false, 'hard')] : [tfLen(false, 'hard')]) : []);
    const cand = { x, y, d3, mid: m, half };
    if (tfValidConn(cand)) return cand;
  }
  return { x: 5000, y: 12000, d3: 0, mid: [{ d: 'c', n: 500 }, { d: 's', n: 0 }], half: [] };
}

// ⑤-1 받는 쪽 ACK 만들기: 지연 · 누적 · 중복 · 빈틈 메움 · 500ms 타이머, 슬라이드 밖 모호한 경우(dupP · old) 배제
function tfValidAck(c) {
  if (!c || !c.ev || c.ev.length < 4) return false;
  const res = tfAck(c);
  if (res.rows.some(r => r.rule === 'dupP' || r.rule === 'old')) return false;
  if (!res.rows.some(r => r.rule === 'delay')) return false;
  return res.rows.some(r => r.rule === 'dup') && res.rows.some(r => r.rule === 'fill');
}
function tfNewAck(diffIn) {
  const diff = tfDiffNorm(diffIn);
  const mMin = diff === 'easy' ? 4 : diff === 'mid' ? 5 : 6;
  const mMax = diff === 'easy' ? 5 : diff === 'mid' ? 6 : 7;
  const maxEv = diff === 'easy' ? 6 : diff === 'mid' ? 8 : 10;
  for (let tries = 0; tries < 400; tries++) {
    const S = tfPick([100, 200, 500, 1000]), e0 = tfIsn(diff === 'easy'), m = prRand(mMin, mMax);
    const varied = diff === 'hard' ? true : diff === 'easy' ? false : prRand(0, 2) === 0;
    const segs = []; let s = e0;
    for (let i = 0; i < m; i++) { const n = varied ? tfPick([100, 200, 300, 500]) : S; segs.push({ s, n }); s += n; }
    const g = prRand(1, Math.max(1, m - 3));
    const late = diff === 'easy' ? 1 : prRand(1, Math.min(2, m - g - 1));
    const order = [];
    for (let i = 0; i < g; i++) order.push(i);
    for (let i = g + 1; i <= g + late; i++) order.push(i);
    order.push(g);
    for (let i = g + late + 1; i < m; i++) order.push(i);
    const ev = []; let pend = false, exp = e0;
    order.forEach(i => {
      const sg = segs[i];
      if (sg.s > exp && pend) { ev.push({ t: 'timer' }); pend = false; }
      else if (sg.s === exp && pend && prRand(0, 2) === 0) { ev.push({ t: 'timer' }); pend = false; }
      else if (diff === 'hard' && sg.s === exp && !pend && prRand(0, 4) === 0 && ev.length && ev[ev.length - 1].t !== 'timer') ev.push({ t: 'timer' });
      ev.push({ t: 'seg', s: sg.s, n: sg.n });
      const r = tfAck({ e0, ev }).rows, last = r[r.length - 1];
      pend = last.rule === 'delay'; exp = last.exp;
    });
    if (pend || (diff !== 'easy' && prRand(0, 2) === 0)) ev.push({ t: 'timer' });
    if (ev.length > maxEv) continue;
    const cand = { e0, ev };
    if (!tfValidAck(cand)) continue;
    const res = tfAck(cand);
    if (diff !== 'easy' && !res.rows.some(r => r.rule === 'pair') && prRand(0, 1)) continue;
    return cand;
  }
  return Object.assign({}, TF_EXAMPLES.ack77);
}

// ⑤-2 보내는 쪽 빠른 재전송: 손실 위치 · 크기 · 시점 무작위 + 빠른 재전송 반드시 발생 보장
function tfValidFast(c) {
  if (!c || !c.lens || c.lens.length < 4 || c.lost < 0 || c.lost > c.lens.length - 4) return false;
  const res = tfFast(c);
  return res.rtxAt !== null && res.rtxSeq === res.segs[c.lost].seq && res.after > res.rtxSeq;
}
function tfNewFast(diffIn) {
  const diff = tfDiffNorm(diffIn);
  const nMin = diff === 'easy' ? 5 : diff === 'mid' ? 5 : 6;
  const nMax = diff === 'easy' ? 5 : diff === 'mid' ? 6 : 7;
  for (let tries = 0; tries < 200; tries++) {
    const n = prRand(nMin, nMax), lost = prRand(0, n - 4);
    const S = diff === 'easy' ? tfPick([100, 200, 500]) : tfPick([8, 20, 100, 200, 500, 1000]);
    const varied = diff === 'hard' ? true : diff === 'easy' ? false : prRand(0, 2) === 0;
    const lens = [];
    for (let i = 0; i < n; i++) lens.push(varied ? tfPick(diff === 'hard' ? [20, 100, 250, 536, 1000] : [100, 200, 300, 500]) : S);
    const cand = { base: tfIsn(diff === 'easy'), lens, lost };
    if (tfValidFast(cand)) return cand;
  }
  return Object.assign({}, TF_EXAMPLES.fast80);
}

// ════════════════════════════════════════════════════════
//  화면 · 스타일 (base.css 변수만 사용, 다크 테마 없음)
// ════════════════════════════════════════════════════════
let TF = null;
const TF_VIEWS = [['rw', '① 수신 버퍼 · rwnd'], ['send', '② 송신 창'], ['seq', '③ Seq · ACK 추적'], ['conn', '④ 연결 맺기 · 끊기'], ['ack', '⑤ ACK · 빠른 재전송']];
const TF_DIFFS = [['easy', '쉬움'], ['mid', '보통'], ['hard', '어려움']];
const TF_CSS = `
  /* 1366×768 데스크탑 2열 무스크롤을 위해 이 플러그인이 열린 동안만 하단 여백 정리 */
  @media (min-width: 961px) {
    .legacy-practice.has-ask:has(.tf-shell) { padding-bottom: 0; }
    .legacy-practice:has(.tf-shell) .pr-body { padding-top: 8px; padding-bottom: 8px; }
  }
  .tf-shell { --tf-pane-h: calc(100vh - 210px); }
  .tf-bar { padding: 8px 14px 9px !important; margin-bottom: 8px !important; }
  .tf-bar-top { display: flex; align-items: center; gap: 10px; border-bottom: 1px solid var(--line); }
  .tf-bar-top .tf-tabs { flex: 1; min-width: 0; border-bottom: 0; gap: 0 16px; }
  .tf-bar-top .tf-tabs button { min-height: 36px; font-size: 13.5px; white-space: nowrap; }
  .tf-cbtn { flex: none; display: inline-flex; align-items: center; gap: 5px; min-height: 32px; padding: 0 11px; margin-bottom: 3px;
    border: 1px solid var(--off-line); border-radius: 10px; background: var(--card); color: var(--ink); font: 700 12.5px var(--sans); cursor: pointer; white-space: nowrap; }
  .tf-cbtn:hover { background: var(--bg); border-color: var(--sub); }
  .tf-cbtn.on { background: var(--hl); border-color: var(--ok); color: var(--ok-ink); }
  .tf-bar-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding-top: 7px; }
  .tf-ctrl-grp { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .tf-ctrl-grp .k { font-size: 11.5px; font-weight: 700; color: var(--sub); margin-right: 2px; }
  .tf-pills { display: inline-flex; background: var(--wait-bg); border-radius: 999px; padding: 2px; gap: 2px; }
  .tf-pills button { border: 0; background: transparent; border-radius: 999px; padding: 3px 10px; min-height: 26px; font: 700 12px var(--sans); color: var(--sub); cursor: pointer; white-space: nowrap; }
  .tf-pills button:hover { color: var(--ink); }
  .tf-pills button.on { background: var(--card); color: var(--ink); box-shadow: var(--shadow), 0 0 0 1px var(--line); }
  .tf-ex { display: inline-flex; gap: 5px; flex-wrap: wrap; align-items: center; }
  .tf-ex button { border: 1px solid var(--off-line); background: var(--card); border-radius: 999px; padding: 3px 10px; min-height: 28px; font: 700 12px var(--sans); cursor: pointer; color: var(--ink); white-space: nowrap; }
  .tf-ex button:hover { border-color: var(--sub); }
  .tf-ex button.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
  .tf-div { width: 1px; height: 18px; background: var(--line); flex: none; }

  .tf-card { padding: 12px 14px !important; margin-bottom: 0 !important; }
  .tf-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 456px); gap: 14px; align-items: stretch; }
  .tf-left { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: var(--tf-pane-h); }
  .tf-left-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }
  .tf-qhead { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 5px; }
  .tf-qhead .pr-h { margin: 0; font-size: 14.5px; }
  .tf-qhead .pr-chip { margin: 0; }
  .tf-given { font-size: 13.5px; line-height: 1.65; margin: 0 0 8px; }
  .tf-given .m, .tf-mono { font-family: var(--mono); font-weight: 600; }
  .tf-given ol { margin: 3px 0 0; padding-left: 20px; }
  .tf-actbar { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 9px; margin-top: 8px; border-top: 1px solid var(--line2); background: var(--card); }
  .tf-actbar .pr-btn { min-height: 38px; padding: 0 14px; font-size: 13.5px; border-radius: 11px; }
  .tf-actbar .tf-khint { margin-left: auto; font-size: 11.5px; color: var(--faint); white-space: nowrap; }

  .tf-fig { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: var(--tf-pane-h); overflow-y: auto; overscroll-behavior: contain;
    border: 1px solid var(--line); border-radius: 14px; padding: 9px 10px 10px; background: var(--card); }
  .tf-fig-hd { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
  .tf-fig-hd h4 { font-size: 12px; color: var(--sub); font-weight: 700; margin: 0; display: flex; gap: 6px; align-items: center; }
  .tf-fig-hd .tf-fignm { font-weight: 500; }
  .tf-fig-toggle { display: none; border: 1px solid var(--off-line); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 3px 9px; font: 700 12px var(--sans); cursor: pointer; }
  .tf-fig svg { width: 100%; height: auto; display: block; }
  .tf-svg text { font-family: var(--mono); font-size: 11.5px; fill: var(--ink); }
  .tf-svg .lane { stroke: var(--ink); stroke-width: 2; }
  .tf-svg .hd { font-family: var(--sans); font-weight: 700; font-size: 12.5px; }
  .tf-svg .arr { stroke: var(--ink); stroke-width: 1.5; fill: none; }
  .tf-svg .arr.ack { stroke: var(--sub); } .tf-svg .arr.dash { stroke-dasharray: 5 4; }
  .tf-svg .arr.ng { stroke: var(--bad); stroke-width: 2.4; }
  .tf-svg .arr.sel { stroke: var(--ink); stroke-width: 2.6; }
  .tf-svg .lbg { fill: var(--card); opacity: .94; }
  .tf-svg .band { fill: var(--hl); opacity: .55; }
  .tf-svg .band.ng { fill: var(--bad-bg); opacity: .9; }
  .tf-svg .q { fill: var(--bad-tag); font-weight: 700; }
  .tf-svg .u { fill: var(--ink); font-weight: 700; }
  .tf-svg .ok { fill: var(--ok); font-weight: 700; }
  .tf-svg .ng { fill: var(--bad); font-weight: 700; }
  .tf-svg .rv { fill: var(--ok-ink); font-weight: 700; }
  .tf-svg .note { font-family: var(--sans); font-size: 11px; fill: var(--sub); }
  .tf-svg .st { font-size: 10px; font-weight: 600; }
  .tf-svg .x { stroke: var(--bad); stroke-width: 2.4; }
  .tf-svg .row { cursor: pointer; }
  .tf-svg .seg-ink { fill: var(--wait-ink); } .tf-svg .seg-read { fill: var(--off-line); } .tf-svg .seg-free { fill: var(--hl); } .tf-svg .seg-fly { fill: var(--bad-bg); stroke: var(--bad-band); stroke-width: 1; } .tf-svg .seg-no { fill: var(--bg); stroke: var(--off-line); }
  .tf-svg .bl { font-family: var(--sans); font-size: 10.5px; fill: var(--sub); }
  .tf-svg .bn { font-size: 10.5px; }
  .tf-svg .sbox { fill: var(--card); stroke: var(--off-line); stroke-width: 1.5; }
  .tf-svg .sbox.cur { fill: var(--hl); stroke: var(--ok); stroke-width: 2.2; }
  .tf-svg .sname { font-size: 11px; font-weight: 600; }
  .tf-svg .sev { font-family: var(--sans); font-size: 9.5px; fill: var(--sub); }
  .tf-stepper { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; margin: 2px 0 4px; font-size: 12px; color: var(--sub); }
  .tf-stepper button { border: 1px solid var(--off-line); background: var(--card); border-radius: 8px; min-width: 32px; min-height: 28px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; line-height: 1; text-align: center; font: inherit; font-weight: 700; line-height: 1; cursor: pointer; color: var(--ink); }
  .tf-stepper button:hover { background: var(--bg); }
  .tf-stepper .lab { flex: 1 1 150px; min-width: 0; color: var(--ink); font-weight: 600; }
  .tf-legend { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11px; color: var(--sub); margin-top: 3px; }
  .tf-legend i { display: inline-block; width: 11px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; border: 1px solid var(--line); }
  .tf-why { border-radius: 10px; padding: 8px 10px; font-size: 12px; line-height: 1.6; margin-top: 6px; background: var(--bg); min-height: 18px; }
  .tf-why.ng { background: var(--bad-bg); color: var(--bad-tag); } .tf-why.ok { background: var(--ok-bg); color: var(--ok-ink); }
  .tf-why b { font-family: var(--mono); }
  .tf-fig .pr-answer { margin-top: 8px; padding: 10px 12px; font-size: 12.5px; line-height: 1.65; }

  .tf-t { border-collapse: collapse; font-size: 12.5px; width: 100%; }
  .tf-t th, .tf-t td { border-bottom: 1px solid var(--line2); padding: 4px 5px; text-align: center; vertical-align: middle; }
  .tf-t th { color: var(--sub); font-weight: 600; font-size: 11.5px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  .tf-t td.ev { text-align: left; font-size: 12.5px; line-height: 1.45; }
  .tf-t td.g { font-family: var(--mono); color: var(--sub); }
  .tf-t tr.sel td { background: var(--sage-bg); }
  .tf-in { width: 76px; height: 32px !important; font-size: 13.5px !important; font-family: var(--mono) !important; text-align: center; }
  .tf-in.w { width: 106px; } .tf-in.fl { width: 72px; } .tf-in.s { width: 52px; }
  .tf-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .tf-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .tf-final { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; margin-top: 10px; font-size: 13.5px; }
  .tf-final .lbl { font-weight: 700; }
  .tf-pal { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; align-items: center; }
  .tf-pal .k { font-size: 11.5px; font-weight: 700; color: var(--sub); margin-right: 2px; }
  .tf-pal button { border: 1px solid var(--off-line); background: var(--card); border-radius: 7px; padding: 3px 7px; font-family: var(--mono); font-size: 11.5px; font-weight: 600; cursor: pointer; color: var(--ink); }
  .tf-pal button:hover { background: var(--bg); border-color: var(--sub); }
  .tf-res-list { margin: 5px 0 0; padding-left: 18px; } .tf-res-list li { margin: 2px 0; }
  .tf-sol { margin: 4px 0 0; padding-left: 18px; } .tf-sol li { margin: 2px 0; }
  .tf-left .pr-result { margin-top: 8px; padding: 9px 12px; font-size: 12.5px; line-height: 1.6; }

  /* ───── 떠 있는 개념 한 장 창 (.cnt-win 과 통일 규격) ───── */
  .tf-cbackdrop[hidden], .tf-cwin[hidden] { display: none !important; }
  .tf-cbackdrop { display: none; }
  .tf-cwin { position: fixed; z-index: 68; background: var(--card); color: var(--ink); border-radius: 18px;
    box-shadow: 0 12px 40px rgba(0,0,0,.25); padding: 10px 14px 14px; display: flex; flex-direction: column;
    width: 440px; height: 500px; min-width: 300px; min-height: 260px; max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); outline: none; }
  .tf-cwin.dragging .tf-chd { cursor: grabbing; }
  .tf-cgrab { display: none; }
  .tf-chd { flex: none; display: flex; align-items: center; gap: 6px; min-height: 32px; cursor: grab; touch-action: none; user-select: none; }
  .tf-chd b { font-size: 15px; }
  .tf-chd .m { font-size: 12px; color: var(--sub); font-family: var(--sans); }
  .tf-chd .tf-cx { margin-left: auto; }
  .tf-cico { display: inline-flex; font-size: 15px; }
  .tf-cchips { flex: none; display: flex; flex-wrap: wrap; gap: 4px; padding: 5px 0 7px; border-bottom: 1px solid var(--line2); }
  .tf-cchips button { border: 1px solid var(--line); background: var(--card); color: var(--sub); border-radius: 999px;
    padding: 2px 7px; min-height: 26px; font: 700 11.5px var(--sans); cursor: pointer; white-space: nowrap; }
  .tf-cchips button:hover { color: var(--ink); border-color: var(--sub); }
  .tf-cchips button.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
  .tf-cbody { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-top: 8px; padding-right: 2px;
    display: flex; flex-direction: column; gap: 10px; font-size: 12.5px; line-height: 1.65; }
  .tf-csec-h { font-size: 12px; font-weight: 700; color: var(--sub); display: flex; align-items: center; gap: 6px; margin-top: 2px; }
  .tf-csec-h .now { background: var(--hl); color: var(--ok-ink); border-radius: 6px; padding: 1px 6px; font-size: 11px; }
  .tf-ccard { border: 1px solid var(--line); border-radius: 12px; padding: 9px 11px; background: var(--card); }
  .tf-ccard.now { border-color: var(--sage); box-shadow: inset 3px 0 0 var(--sage); }
  .tf-ccard h5 { margin: 0 0 5px; font-size: 13px; color: var(--ink); }
  .tf-ccard .src { font-size: 11px; color: var(--faint); margin-top: 4px; }
  .tf-ccard table { border-collapse: collapse; font-size: 12px; width: 100%; margin: 4px 0; }
  .tf-ccard td, .tf-ccard th { border-bottom: 1px solid var(--line2); padding: 4px 5px; text-align: left; vertical-align: top; }
  .tf-ccard .f { font-family: var(--mono); background: var(--bg); border-radius: 8px; padding: 6px 8px; margin: 4px 0; font-size: 12px; line-height: 1.55; }
  .tf-ccard svg { width: 100%; height: auto; display: block; margin: 4px 0; }
  .tf-cresize { position: absolute; right: 4px; bottom: 4px; width: 18px; height: 18px; cursor: nwse-resize; touch-action: none; border-radius: 4px; }
  .tf-cresize::after { content: ''; position: absolute; right: 3px; bottom: 3px; width: 9px; height: 9px;
    border-right: 2px solid var(--off-line); border-bottom: 2px solid var(--off-line); }
  .tf-cresize:hover::after { border-color: var(--sub); }

  /* ───── 휴대폰 · 좁은 화면 (<= 960.98px) ───── */
  @media (max-width: 960.98px) {
    .tf-bar-top { flex-wrap: wrap; gap: 6px; padding-bottom: 4px; }
    .tf-bar-top .tf-tabs { gap: 0 12px; }
    .tf-bar-top .tf-tabs button { min-height: 34px; font-size: 13px; }
    .tf-div { display: none; }
    .tf-split { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .tf-left, .tf-fig { max-height: none; overflow: visible; }
    .tf-left-scroll { overflow: visible; padding-right: 0; }
    .tf-fig { order: -1; }
    .tf-fig-toggle { display: inline-flex; align-items: center; }
    .tf-actbar .tf-khint { display: none; }
    .tf-cbackdrop { display: block; position: fixed; inset: 0; z-index: 67; background: rgba(0,0,0,.38); }
    .tf-cwin, .tf-cwin.moved { left: 0 !important; right: 0 !important; top: auto !important; bottom: 0 !important;
      width: 100% !important; height: auto !important; min-width: 0; min-height: 0; max-width: 100%; max-height: 82dvh;
      border-radius: 22px 22px 0 0; padding: 8px 16px calc(16px + env(safe-area-inset-bottom)); z-index: 72; }
    .tf-chd { cursor: default; }
    .tf-chd .m, .tf-cresize { display: none; }
    .tf-cgrab { display: block; flex: none; width: 40px; height: 4px; border-radius: 2px; background: var(--line); margin: 2px auto 6px; }
  }
  @media (min-width: 961px) {
    .tf-fig-body[hidden] { display: block !important; }
  }
  @media (max-width: 560px) {
    .tf-bar { padding: 8px 10px !important; }
    .tf-card { padding: 10px 10px !important; }
    .tf-t thead { display: none; }
    .tf-t, .tf-t tbody { display: block; }
    .tf-t tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 10px; padding: 7px 2px; border-bottom: 1px solid var(--line); }
    .tf-t td { border: 0; padding: 2px 0; text-align: left; display: flex; flex-direction: column; gap: 1px; }
    .tf-t td::before { content: attr(data-h); font-size: 10.5px; font-weight: 700; color: var(--sub); font-family: var(--sans); }
    .tf-t td.ev, .tf-t td.wide { grid-column: 1 / -1; }
    .tf-t td.no { display: none; }
    .tf-in, .tf-in.w, .tf-in.s, .tf-in.fl { width: 100%; max-width: 160px; text-align: left; height: 36px !important; font-size: 14.5px !important; }
    .tf-fig { padding: 8px 6px 8px; }
    .tf-svg text { font-size: 13.5px; } .tf-svg .st { font-size: 11.5px; } .tf-svg .note, .tf-svg .bl { font-size: 12.5px; } .tf-svg .sev { font-size: 11px; } .tf-svg .sname { font-size: 12.5px; } .tf-svg .hd { font-size: 14px; }
    .tf-final .tf-in { width: 42%; max-width: none; }
    .tf-stepper button { min-width: 34px; min-height: 32px; }
  }
`;

function tfLoadOpt() {
  const d = { diff: 'mid', rwCols: 'exam', sendCols: 'two', seqRange: 'off', seqLen: 'mix', connStates: 'some', connMid: 'mix', ackMode: 'rcv', cwin: null };
  try {
    const o = JSON.parse(localStorage.getItem('tfOpt') || 'null');
    if (o) {
      ['diff', 'rwCols', 'sendCols', 'seqRange', 'seqLen', 'connStates', 'connMid', 'ackMode'].forEach(k => { if (typeof o[k] === 'string') d[k] = o[k]; });
      if (o.cwin && typeof o.cwin === 'object' && isFinite(o.cwin.x) && isFinite(o.cwin.y)) d.cwin = o.cwin;
    }
  } catch (e) { /* 저장소 없음 */ }
  return d;
}
function tfSaveOpt() { try { localStorage.setItem('tfOpt', JSON.stringify(TF.opt)); } catch (e) { /* 무시 */ } }

function tfMount(root) {
  if (TF && TF._clean) TF._clean();
  TF = { view: 'rw', src: 'rand', opt: tfLoadOpt(), st: null, last: null, cOpen: false, cTab: 'cur', figOpen: true, _clean: null };
  root.innerHTML = `<style>${TF_CSS}</style>
    <div class="tf-shell">
      <div class="pr-card tf-bar">
        <div class="tf-bar-top">
          <div class="pr-seg tf-tabs" id="tf-views"></div>
          <button type="button" class="tf-cbtn" id="tf-cbtn" aria-expanded="false" onclick="tfToggleConcept()">📘 개념 한 장</button>
        </div>
        <div class="tf-bar-sub" id="tf-ctrl"></div>
      </div>
      <div id="tf-main"></div>
      <div class="tf-cbackdrop" id="tf-cbackdrop" hidden onclick="tfToggleConcept(false)"></div>
      <div class="tf-cwin" id="tf-cwin" role="dialog" aria-label="개념 한 장" tabindex="-1" hidden>
        <div class="tf-cgrab" aria-hidden="true"></div>
        <div class="tf-chd" id="tf-chd">
          <span class="tf-cico" aria-hidden="true">📘</span>
          <b>개념 한 장</b>
          <span class="m">끌어서 옮기기</span>
          <button type="button" class="linkbtn tf-cx" onclick="tfToggleConcept(false)">닫기</button>
        </div>
        <div class="tf-cchips" id="tf-cchips" role="tablist" aria-label="개념 탭 고르기"></div>
        <div class="tf-cbody" id="tf-cbody"></div>
        <div class="tf-cresize" id="tf-cresize" aria-hidden="true" title="끌어서 크기 조절"></div>
      </div>
    </div>`;
  tfBindConceptWin();
  const onResize = () => { tfFitLayout(); if (TF && TF.cOpen) tfPlaceConceptWin(); };
  const onDocKey = (e) => {
    if (!TF || !TF.cOpen || e.defaultPrevented || e.isComposing) return;
    if (e.key === 'Escape') {
      if (e.target && e.target.closest && e.target.closest('.cnt-win')) return;
      e.preventDefault(); e.stopPropagation(); tfToggleConcept(false);
    }
  };
  window.addEventListener('resize', onResize);
  document.addEventListener('keydown', onDocKey);
  TF._clean = () => { window.removeEventListener('resize', onResize); document.removeEventListener('keydown', onDocKey); };
  tfSetView('rw');
}

function tfFitLayout() {
  const shell = document.querySelector('.tf-shell'), split = document.querySelector('.tf-split');
  if (!shell || !split) return;
  if (window.innerWidth < 961) { shell.style.removeProperty('--tf-pane-h'); return; }
  const top = split.getBoundingClientRect().top + window.scrollY;
  const h = Math.max(320, Math.floor(window.innerHeight - top - 24));
  shell.style.setProperty('--tf-pane-h', h + 'px');
}

function tfPrimaryEx() {
  const m = tfMode();
  return m && m.presets && m.presets.length ? m.presets[0][0] : null;
}
function tfSetSrc(src) {
  TF.src = src === 'ex' ? 'ex' : 'rand';
  if (TF.src === 'ex') tfNext(tfPrimaryEx());
  else tfNext();
}
// '다음 문제' — 기출·예제 모드면 다음 기출·예제로(끝나면 처음부터), 무작위면 새 무작위 문제
function tfGoNext() {
  const M = tfMode(), P = (M && M.presets) || [];
  if (TF.src === 'ex' && P.length) {
    const i = P.findIndex(p => p[0] === (TF.st && TF.st.ex));
    tfNext(P[(i + 1) % P.length][0]);
  } else tfNext();
}
function tfSetDiff(d) {
  TF.opt.diff = tfDiffNorm(d); tfSaveOpt();
  TF.src = 'rand'; tfNext();
}
function tfSetOpt(k, v) {
  TF.opt[k] = v; tfSaveOpt();
  if (TF.src === 'ex' && k === 'ackMode') tfNext(tfPrimaryEx());
  else if (TF.src === 'ex') tfNext(TF.st && TF.st.ex ? TF.st.ex : tfPrimaryEx());
  else tfNext();
}
function tfPill(k, pairs) {
  return `<div class="tf-pills">${pairs.map(([v, nm]) => `<button type="button" class="${TF.opt[k] === v ? 'on' : ''}" onclick="tfSetOpt('${k}','${v}')">${nm}</button>`).join('')}</div>`;
}
function tfRenderCtrl() {
  const v = TF.view, M = tfMode(), isEx = TF.src === 'ex';
  let h = `<div class="tf-ctrl-grp"><div class="tf-pills">
    <button type="button" class="${!isEx ? 'on' : ''}" onclick="tfSetSrc('rand')">🎲 무작위 연습</button>
    <button type="button" class="${isEx ? 'on' : ''}" onclick="tfSetSrc('ex')">📘 기출·예제 그대로</button>
  </div></div>`;
  if (!isEx) {
    h += `<div class="tf-ctrl-grp"><span class="k">난이도</span><div class="tf-pills">${TF_DIFFS.map(([id, nm]) => `<button type="button" class="${TF.opt.diff === id ? 'on' : ''}" onclick="tfSetDiff('${id}')">${nm}</button>`).join('')}</div></div>`;
  } else if (M.presets && M.presets.length) {
    const curEx = TF.st && TF.st.ex;
    h += `<div class="tf-ex">${M.presets.map(([id, nm]) => `<button type="button" class="${curEx === id ? 'on' : ''}" onclick="tfNext('${id}')">${nm}</button>`).join('')}</div>`;
  }
  h += '<span class="tf-div" aria-hidden="true"></span>';
  if (v === 'rw') h += `<div class="tf-ctrl-grp"><span class="k">칸</span>${tfPill('rwCols', [['exam', 'rwnd · 범위'], ['full', '쌓임 포함']])}</div>`;
  if (v === 'send') h += `<div class="tf-ctrl-grp"><span class="k">칸</span>${tfPill('sendCols', [['two', '창 끝 · 보낼 양'], ['four', 'Base·Next 포함 4칸']])}</div>`;
  if (v === 'seq') h += `<div class="tf-ctrl-grp"><span class="k">칸</span>${tfPill('seqRange', [['off', 'Seq · ACK'], ['on', '마지막 바이트 포함']])}</div><div class="tf-ctrl-grp"><span class="k">길이</span>${tfPill('seqLen', [['mix', '섞기 (1·536·1460)'], ['round', '딱 떨어지는 수']])}</div>`;
  if (v === 'conn') h += `<div class="tf-ctrl-grp"><span class="k">상태</span>${tfPill('connStates', [['some', '일부 줄'], ['all', '모든 줄'], ['off', '숫자·플래그만']])}</div><div class="tf-ctrl-grp"><span class="k">가운데</span>${tfPill('connMid', [['mix', '데이터·반닫기'], ['none', '맺기·끊기만']])}</div>`;
  if (v === 'ack') h += `<div class="tf-ctrl-grp"><span class="k">종류</span>${tfPill('ackMode', [['rcv', '받는 쪽 ACK (지연)'], ['fr', '보내는 쪽 빠른 재전송']])}</div>`;
  const ctrl = document.getElementById('tf-ctrl');
  if (ctrl) ctrl.innerHTML = h;
}
function tfSetView(v) {
  TF.view = v;
  TF.src = 'rand';   // 탭을 열면 항상 무작위 연습이 기본
  const el = document.getElementById('tf-views');
  if (el) el.innerHTML = TF_VIEWS.map(([id, nm]) => `<button type="button" class="${v === id ? 'active' : ''}" onclick="tfSetView('${id}')">${nm}</button>`).join('');
  tfNext();
  if (TF.cOpen) tfRenderConcept();
}
function tfMain() { return document.getElementById('tf-main'); }
function tfMode() { return TF_MODES[TF.view === 'ack' ? (TF.opt.ackMode === 'fr' ? 'fr' : 'ackr') : TF.view]; }

function tfNext(ex) {
  TF.src = ex ? 'ex' : 'rand';
  const prevSig = !ex && TF.st && !TF.st.ex ? JSON.stringify(TF.st.c) : null;
  let st = tfMode().make(ex);
  if (prevSig) {
    for (let i = 0; i < 6 && JSON.stringify(st.c) === prevSig; i++) st = tfMode().make();
  }
  TF.st = Object.assign({ vals: {}, marks: null, revealed: false, focus: null, ex: ex || null }, st);
  TF.st.step = TF.st.steps.length;
  tfRenderCtrl();
  tfRender();
}
function tfField(f) { return TF.st.F.find(x => x.k === f); }
function tfOkVal(f, raw) {
  const v = String(raw == null ? '' : raw).trim();
  if (!v) return false;
  if (f.kind === 'flags') return f.alt.includes(tfFlags(v));
  if (f.kind === 'state') return tfState(v) === f.ans;
  if (f.ans === null) return tfNone(v);
  return tfNum(v) === f.ans;
}
function tfAnsText(f) { return f.kind === 'flags' ? f.alt[0] : f.ans === null ? '—' : String(f.ans); }
// 그림 글자: 묻는 칸이면 (풀이 → 답 / 적은 값 / ?) 아니면 실제 값
function tfShow(k, real) {
  const S = TF.st, f = tfField(k);
  if (!f) return `<tspan>${escHtml(real)}</tspan>`;
  if (S.revealed) return `<tspan class="rv">${escHtml(tfAnsText(f))}</tspan>`;
  const v = (S.vals[k] || '').trim();
  if (!v) return `<tspan class="q">?</tspan>`;
  const c = S.marks && k in S.marks ? (S.marks[k] ? 'ok' : 'ng') : 'u';
  const shown = f.kind === 'state' ? (tfState(v) || v) : f.kind === 'flags' ? (tfFlags(v) || v) : v;
  return `<tspan class="${c}">${escHtml(shown)}</tspan>`;
}
function tfShowPlain(k, real) { const S = TF.st, f = tfField(k); if (!f) return String(real); if (S.revealed) return tfAnsText(f); return (S.vals[k] || '').trim(); }
function tfRowState(r) {
  const S = TF.st; if (!S.marks) return '';
  return S.F.some(f => f.r === r && f.k in S.marks && !S.marks[f.k]) ? 'ng' : '';
}
function tfInput(k, cls) {
  const S = TF.st, f = tfField(k), mk = S.marks && k in S.marks ? (S.marks[k] ? ' ok' : ' ng') : '';
  const mode = f.kind === 'num' ? 'numeric' : 'text';
  return `<input class="pr-num tf-in${cls ? ' ' + cls : ''}${mk}" data-k="${k}" value="${escHtml(S.vals[k] || '')}" placeholder="${f.ph || ''}" spellcheck="false" autocomplete="off" autocapitalize="characters" inputmode="${mode}"
    aria-label="${escHtml(f.lab)}" oninput="tfIn(this)" onfocus="tfFocus(this.dataset.k)" onkeydown="tfKey(event)">`;
}
function tfCell(k, real, cls, h) { return tfField(k) ? `<td data-h="${h || ''}">${tfInput(k, cls)}</td>` : `<td class="g" data-h="${h || ''}">${escHtml(real)}</td>`; }
function tfIn(el) { TF.st.vals[el.dataset.k] = el.value; TF.last = el.dataset.k; tfRenderFig(); }
function tfFocus(k) {
  const S = TF.st, f = tfField(k); if (!f) return;
  TF.last = k; S.focus = k;
  if (f.r != null) S.step = Math.min(S.steps.length, f.r + 1);
  tfRenderFig(); tfMarkRow();
}
function tfMarkRow() {
  const S = TF.st, f = S.focus && tfField(S.focus);
  tfMain().querySelectorAll('tr[data-r]').forEach(tr => tr.classList.toggle('sel', !!f && +tr.dataset.r === f.r));
}
function tfPickRow(r) {
  const S = TF.st, f = S.F.find(x => x.r === r);
  if (f) { const el = tfMain().querySelector(`input[data-k="${f.k}"]`); if (el) { el.focus(); return; } }
  S.focus = null; S.step = Math.min(S.steps.length, r + 1); S.selRow = r; tfRenderFig();
}
function tfStep(d) {
  const S = TF.st, N = S.steps.length;
  S.step = d === 0 ? N : Math.max(1, Math.min(N, S.step + d));
  S.focus = null; S.selRow = S.step - 1; tfRenderFig(); tfMarkRow();
}
function tfToggleFig() {
  TF.figOpen = !TF.figOpen;
  tfRenderFig();
}
function tfAllOk() { const S = TF.st; return !!S && !!S.marks && S.F.every(f => S.marks[f.k]); }
function tfCheck() {
  const S = TF.st; S.marks = {}; S.F.forEach(f => { S.marks[f.k] = tfOkVal(f, S.vals[f.k]); });
  S.focus = null; S.step = S.steps.length; tfRender();
  const bad = tfMain().querySelector('input.tf-in.ng'), res = tfMain().querySelector('.pr-result'), box = tfMain().querySelector('.tf-left-scroll');
  if (window.innerWidth >= 961 && box) { box.scrollTop = box.scrollHeight; }
  else if (res && res.scrollIntoView) { res.scrollIntoView({ block: 'nearest' }); }
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function tfReveal() {
  const S = TF.st; S.revealed = true;
  S.F.forEach(f => { if (!(S.vals[f.k] || '').trim()) S.vals[f.k] = tfAnsText(f); });
  S.step = 1; S.focus = null; S.selRow = 0; TF.figOpen = true;
  tfRender();
}
function tfKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (tfAllOk() || TF.st.revealed) { tfGoNext(); tfFocusFirst(); return; }
  const ins = [...tfMain().querySelectorAll('input.tf-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    if (nx) { nx.focus(); return; }
  }
  tfCheck();
}
function tfFocusFirst() { const x = tfMain().querySelector('input.tf-in'); if (x) x.focus(); }
function tfInsert(t) {
  const k = TF.last, el = k && tfMain().querySelector(`input[data-k="${k}"]`);
  if (!el) return;
  el.value = t; TF.st.vals[k] = t; tfRenderFig();
  const ins = [...tfMain().querySelectorAll('input.tf-in')], nx = ins.slice(ins.indexOf(el) + 1).find(x => !x.value.trim());
  (nx || el).focus();
}
function tfActions() {
  return `<button type="button" class="pr-btn indigo" onclick="tfCheck()">✅ 채점하기</button>
    <button type="button" class="pr-btn ghost" onclick="tfReveal()">👀 풀이 보기</button>
    <button type="button" class="pr-btn" onclick="tfGoNext()">${TF.src === 'ex' ? '다음 기출·예제' : '다음 문제'} →</button>
    <span class="tf-khint">Enter: 다음 칸/채점 · Ctrl+Enter: 바로 채점</span>`;
}
function tfResult() {
  const S = TF.st; if (!S.marks) return '';
  const ok = S.F.filter(f => S.marks[f.k]).length, all = S.F.length;
  if (ok === all) return `<div class="pr-result good">⭕ ${all}칸 모두 맞았습니다. Enter = 다음 문제</div>`;
  const bad = S.F.filter(f => !S.marks[f.k]);
  const li = bad.slice(0, 6).map(f => { const w = (S.vals[f.k] || '').trim() ? (f.why ? f.why(S.vals[f.k]) : '') : '빈칸'; return `<li><b>${escHtml(f.lab)}</b> — ${w || escHtml(f.hint)}</li>`; }).join('');
  return `<div class="pr-result bad">${ok} / ${all}칸 맞음. 빨간 칸을 누르면 오른쪽 그림에서 짚어 줍니다.<ul class="tf-res-list">${li}</ul>${bad.length > 6 ? `<div>… 외 ${bad.length - 6}칸</div>` : ''}</div>`;
}
function tfSolution() {
  const S = TF.st; if (!S.revealed) return '';
  return `<div class="pr-answer"><b>풀이</b> — 그림 위 ◀ ▶ 로 한 단계씩 넘겨 보세요.<ol class="tf-sol">${S.steps.map(s => `<li>${s.how}</li>`).join('')}</ol></div>`;
}
function tfWhyBox() {
  const S = TF.st, f = S.focus && tfField(S.focus);
  if (f) {
    const v = (S.vals[f.k] || '').trim();
    if (S.revealed) return `<div class="tf-why why ok">${escHtml(f.lab)}: ${f.how}</div>`;
    if (S.marks && f.k in S.marks) {
      if (S.marks[f.k]) return `<div class="tf-why why ok">⭕ ${escHtml(f.lab)} — ${f.how}</div>`;
      return `<div class="tf-why why ng">❌ ${escHtml(f.lab)}${v ? ` (적은 값 <b>${escHtml(v)}</b>)` : ''} — ${(v && f.why && f.why(v)) || escHtml(f.hint)}</div>`;
    }
    return `<div class="tf-why why">💡 ${escHtml(f.lab)} — ${escHtml(f.hint)}</div>`;
  }
  const s = S.steps[S.step - 1];
  if (S.revealed && s) return `<div class="tf-why why ok">${S.step}. ${s.how}</div>`;
  return `<div class="tf-why why">칸을 누르면 그 칸이 그림 어디인지, 어떤 규칙을 쓰는지 알려 줍니다.</div>`;
}
function tfRenderFig() {
  const el = document.getElementById('tf-fig'); if (!el) return;
  const S = TF.st, N = S.steps.length, cur = S.steps[S.step - 1];
  el.innerHTML = `<div class="tf-fig-hd">
      <h4>🖼️ 그림 <span class="tf-fignm">— ${escHtml(tfMode().figName)}</span></h4>
      <button type="button" class="tf-fig-toggle" aria-expanded="${TF.figOpen ? 'true' : 'false'}" onclick="tfToggleFig()">${TF.figOpen ? '그림 접기 ▲' : '그림 보기 ▼'}</button>
    </div>
    <div class="tf-fig-body"${TF.figOpen ? '' : ' hidden'}>
      <div class="tf-stepper"><button type="button" onclick="tfStep(-1)" aria-label="이전 단계">◀</button><button type="button" onclick="tfStep(1)" aria-label="다음 단계">▶</button><button type="button" onclick="tfStep(0)">전체</button>
        <span class="lab">${S.step} / ${N} · ${escHtml(cur ? cur.lab : '')}</span></div>
      ${tfMode().fig()}
      ${tfWhyBox()}
      ${tfSolution()}
    </div>`;
}
function tfRender() {
  const S = TF.st, M = tfMode();
  const diffLabel = !S.ex ? ({ easy: '쉬움', mid: '보통', hard: '어려움' }[TF.opt.diff] || '보통') : '';
  tfMain().innerHTML = `<div class="pr-card tf-card">
    <div class="tf-split">
      <div class="tf-left">
        <div class="tf-left-scroll">
          <div class="tf-qhead">
            <h3 class="pr-h">${M.title}</h3>
            ${S.tag ? `<span class="pr-chip">${escHtml(S.tag)}</span>` : `<span class="pr-chip">무작위 · ${diffLabel}</span>`}
          </div>
          ${M.given()}
          <div class="tf-qa">${M.table()}</div>
          ${tfResult()}
        </div>
        <div class="tf-actbar">${tfActions()}</div>
      </div>
      <div class="tf-fig" id="tf-fig"></div>
    </div></div>`;
  tfRenderFig(); tfMarkRow(); tfFitLayout();
}

// ── 그림 도구 ──
function tfLadder(o) {
  const W = 400, xl = o.states ? 96 : 70, xr = W - xl, top = o.states ? 34 : 24, h = o.h || 32, rows = o.rows.filter(r => o.upto == null || r.st == null || r.st < o.upto);
  const H = top + rows.length * h + 8;
  let g = `<line class="lane" x1="${xl}" y1="20" x2="${xl}" y2="${H - 4}"/><line class="lane" x1="${xr}" y1="20" x2="${xr}" y2="${H - 4}"/>
    <text class="hd" x="${xl}" y="13" text-anchor="middle">${escHtml(o.L)}</text><text class="hd" x="${xr}" y="13" text-anchor="middle">${escHtml(o.R)}</text>`;
  rows.forEach((r, i) => {
    const y0 = top + i * h + 3, y1 = y0 + h - 13, ym = (y0 + y1) / 2, sel = o.sel != null && r.st === o.sel, bad = r.st != null && !o.still && tfRowState(r.st);
    let a = '';
    if (sel || bad) a += `<rect class="band${bad && !sel ? ' ng' : ''}" x="0" y="${y0 - 3}" width="${W}" height="${h}" rx="6"/>`;
    if (r.dir) {
      const x0 = r.dir === 'LR' ? xl : xr, x1 = r.dir === 'LR' ? xr : xl;
      const xe = r.lost ? x0 + (x1 - x0) * 0.86 : x1, ye = r.lost ? y0 + (y1 - y0) * 0.86 : y1;
      const ang = Math.atan2(ye - y0, xe - x0), hx = xe - 8 * Math.cos(ang - 0.4), hy = ye - 8 * Math.sin(ang - 0.4), hx2 = xe - 8 * Math.cos(ang + 0.4), hy2 = ye - 8 * Math.sin(ang + 0.4);
      const c = `arr ${r.cls || ''}${bad ? ' ng' : sel ? ' sel' : ''}`;
      a += `<line class="${c}" x1="${x0}" y1="${y0}" x2="${xe}" y2="${ye}"/>`;
      if (r.lost) a += `<line class="x" x1="${xe - 6}" y1="${ye - 6}" x2="${xe + 6}" y2="${ye + 6}"/><line class="x" x1="${xe - 6}" y1="${ye + 6}" x2="${xe + 6}" y2="${ye - 6}"/>`;
      else a += `<path class="${c}" d="M${hx},${hy} L${xe},${ye} L${hx2},${hy2}"/>`;
      const len = (r.w || 18) * 7.6 + 12;
      a += `<rect class="lbg" x="${W / 2 - len / 2}" y="${ym - 12}" width="${len}" height="15" rx="4"/><text x="${W / 2}" y="${ym - 1}" text-anchor="middle">${r.lab}</text>`;
    } else {
      const x = r.side === 'L' ? xl : xr;
      a += `<circle cx="${x}" cy="${ym}" r="3.5" fill="var(--bad-tag)"/><text class="note" x="${W / 2}" y="${ym + 4}" text-anchor="middle">${r.lab}</text>`;
    }
    if (r.ls) a += `<text class="st" x="${xl - 5}" y="${y1 + 3}" text-anchor="end">${r.ls}</text>`;
    if (r.rs) a += `<text class="st" x="${xr + 5}" y="${y1 + 3}" text-anchor="start">${r.rs}</text>`;
    g += r.st != null && !o.still ? `<g class="row" onclick="tfPickRow(${r.st})">${a}</g>` : `<g>${a}</g>`;
  });
  return `<svg class="tf-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escHtml(o.L)}와 ${escHtml(o.R)} 사이 세그먼트 시간축 그림">${o.pre || ''}${g}</svg>`;
}
function tfSel() { const S = TF.st, f = S.focus && tfField(S.focus); return f ? f.r : S.selRow != null ? S.selRow : null; }
function tfBar(parts, marks, title) {
  const W = 400, x0 = 8, bw = W - 16, y = 16, bh = 20;
  let x = x0, g = title ? `<text class="bl" x="${x0}" y="10">${title}</text>` : '';
  const tot = parts.reduce((s, p) => s + p.w, 0) || 1;
  parts.forEach(p => {
    const w = bw * p.w / tot; if (w <= 0) return;
    g += `<rect class="${p.cls}" x="${x}" y="${y}" width="${w}" height="${bh}" rx="2"/>`;
    if (p.lab && w > 34) g += `<text class="bl" x="${x + w / 2}" y="${y + 14}" text-anchor="middle" style="fill:${p.cls === 'seg-ink' ? 'var(--card)' : 'var(--ink)'}">${p.lab}</text>`;
    x += w;
  });
  g += `<rect x="${x0}" y="${y}" width="${bw}" height="${bh}" fill="none" stroke="var(--faint)" stroke-width="1" rx="2"/>`;
  (marks || []).forEach(m => {
    const mx = x0 + bw * m.at, yy = m.up ? y - 3 : y + bh + 12 + (m.row || 0) * 11;
    g += `<line x1="${mx}" y1="${y - 2}" x2="${mx}" y2="${y + bh + 2}" stroke="var(--ink)" stroke-width="1.4"/>`;
    g += `<text class="bn" x="${Math.max(16, Math.min(W - 16, mx))}" y="${yy}" text-anchor="${mx < 40 ? 'start' : mx > W - 40 ? 'end' : 'middle'}">${m.t}</text>`;
  });
  const H = y + bh + 15 + Math.max(0, ...(marks || []).map(m => (m.row || 0))) * 11 + 3;
  return `<svg class="tf-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escHtml(String(title || '막대 그림').replace(/<[^>]+>/g, ''))}">${g}</svg>`;
}
function tfLegend(items) { return `<div class="tf-legend">${items.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`; }
function tfDir(d) { return d === 'c' ? '클라이언트 → 서버' : '서버 → 클라이언트'; }

// ════════════════════════════════════════════════════════
//  탭(모드)
// ════════════════════════════════════════════════════════
const TF_MODES = {};
function tfHid(v) { return TF.st.revealed ? `<tspan class="rv">${v}</tspan>` : '<tspan class="q">?</tspan>'; }

// ① 수신 버퍼 · rwnd · WindowRange
TF_MODES.rw = {
  title: '① 수신 버퍼 · rwnd · WindowRange',
  figName: '시간축 + 수신 버퍼',
  presets: [['rw2025', '📝 기출 2025-3']],
  make(ex) {
    const c = ex === 'rw2025' ? TF_EXAMPLES.rw2025 : tfNewRw(TF.opt.diff), res = tfRw(c), F = [], steps = [], n = c.steps.length;
    let rt = 0;
    res.rows.forEach((r, i) => {
      const prevHeld = i ? res.rows[i - 1].held : c.init, prevRw = c.buf - prevHeld;
      if (r.t === 'rcv') rt += r.n;
      const tot = rt;
      const how = `단계 ${i + 1} (${r.t === 'rcv' ? `${r.n}B 받음` : `앱에 ${r.n}B 전달`}): 쌓인 데이터 ${prevHeld} ${r.t === 'rcv' ? '+' : '−'} ${r.n} = <b>${r.held}</b> → rwnd = ${c.buf} − ${r.held} = <b>${r.rwnd}</b>`;
      if (TF.opt.rwCols === 'full') F.push({ k: 'h' + i, r: i, kind: 'num', ans: r.held, lab: `단계 ${i + 1} 쌓인 데이터`, hint: '받으면 쌓이고(+), 앱에 전달하면 빠집니다(−). 앞 단계 값에 이어서 셉니다.', how,
        why: v => { v = tfNum(v); if (v === c.init + tot && v !== r.held) return '앱에 전달한(읽어 간) 바이트는 버퍼에서 빠집니다 (p.84 그림: to application process).'; if (v === r.rwnd) return '그건 빈 공간(rwnd)입니다. 쌓인 데이터는 받았지만 앱이 아직 안 읽은 양입니다.'; return ''; } });
      F.push({ k: 'w' + i, r: i, kind: 'num', ans: r.rwnd, lab: `단계 ${i + 1} rwnd`, hint: 'rwnd = RcvBuffer − 지금 버퍼에 쌓인(아직 안 읽은) 데이터 (p.84). 받으면 줄고, 앱이 읽어 가면 다시 늘어납니다.', how,
        why: v => {
          v = tfNum(v); if (v === null) return '숫자로 적습니다.';
          if (v === r.held && v !== r.rwnd) return '그건 버퍼에 쌓인 데이터입니다. rwnd 는 빈 공간 = RcvBuffer − 쌓인 데이터 (p.84).';
          if (v === c.buf - c.init - tot && v !== r.rwnd) return '앱이 읽어 간 바이트는 버퍼에서 빠지므로 그만큼 rwnd 가 다시 늘어납니다 (p.84).';
          if (r.t === 'read' && v === prevRw - r.n) return '앱에 전달하면 버퍼가 비므로 rwnd 는 줄지 않고 늘어납니다.';
          if (i > 0 && v === c.buf - r.n) return '이번 단계만 보면 안 됩니다 — 앞 단계에서 쌓인 데이터도 그대로 남아 있습니다(누적).';
          if (i > 0 && v === prevRw) return '이번 단계의 변화(받음 또는 앱 전달)를 반영하지 않았습니다.';
          return '';
        } });
      steps.push({ lab: r.t === 'rcv' ? `단계 ${i + 1}: ${r.n}B 받음 → ACK` : `단계 ${i + 1}: 앱이 ${r.n}B 읽음 → rwnd 알림`, how });
    });
    const last = res.rows.filter(r => r.t === 'rcv').pop();
    const howS = `시작 = ACK = 다음에 받을 바이트 = 첫 순서 번호 ${c.seq0} + 받은 바이트 합 ${rt} = <b>${res.ack}</b> (p.58 · 60)`;
    const howE = `끝 = ACK + rwnd − 1 = ${res.ack} + ${res.rwnd} − 1 = <b>${res.end}</b> → WindowRange <b>${res.start} ~ ${res.end}</b> (p.85: AN 1601, W 1000 → 1601 through 2600)`;
    F.push({ k: 'st', r: n, kind: 'num', ans: res.start, lab: 'WindowRange 시작', hint: '시작 = 송신자가 받은 마지막 ACK 번호 = 수신자가 다음에 받을 바이트 번호 (p.58 · 60).', how: howS,
      why: v => { v = tfNum(v); if (v === res.ack - 1) return 'ACK 는 받은 마지막 바이트가 아니라 그다음 번호입니다 (p.60: 1300 + 100B 받고 ACK=1400).'; if (last && v === last.seq && v !== res.ack) return '마지막 세그먼트의 시작 번호가 아니라 그 세그먼트까지 받은 다음 번호입니다.'; if (v === c.seq0 && v !== res.ack) return '첫 순서 번호가 아니라 지금까지 받은 데이터 다음 번호입니다.'; if (v === res.rwnd) return '시작은 크기(rwnd)가 아니라 바이트 번호(ACK)입니다.'; return ''; } });
    F.push({ k: 'en', r: n, kind: 'num', ans: res.end, lab: 'WindowRange 끝', hint: '끝 = ACK + rwnd − 1 (끝 번호 포함, p.85~86).', how: howE,
      why: v => { v = tfNum(v); if (v === res.ack + res.rwnd) return '끝 번호는 포함이라 −1 합니다 (p.85: 1601 + 1000 − 1 = 2600).'; if (v === res.ack + c.buf - 1) return 'rwnd 가 아니라 버퍼 전체 크기를 더했습니다.'; if (v === c.seq0 + res.rwnd - 1 && v !== res.end) return '시작은 첫 순서 번호가 아니라 마지막 ACK 번호입니다.'; if (v === res.rwnd) return '끝은 크기가 아니라 바이트 번호입니다.'; return ''; } });
    steps.push({ lab: '모두 끝난 뒤: 송신자의 WindowRange', how: howS + '<br>' + howE });
    return { c, res, F, steps, tag: ex === 'rw2025' ? '기출 2025-3' : '' };
  },
  given() {
    const { c } = TF.st;
    return `<div class="tf-given">수신자 버퍼 크기(RcvBuffer) <span class="m">${c.buf}</span>바이트, ${c.init ? `처음에 앱이 아직 안 읽은 데이터 <span class="m">${c.init}</span>바이트가 버퍼에 있습니다` : '현재 저장된 데이터는 없습니다'}.
      흐름 제어만 고려하며 ACK 는 데이터를 받는 즉시 보냅니다. 단계 1 수신 데이터 순서 번호는 <span class="m">${c.seq0}</span> 입니다.
      아래 표의 단계가 차례로 일어날 때 ① 각 단계 뒤 rwnd, ② 모두 끝난 뒤(ACK 수신 포함) 송신자의 WindowRange 를 구하세요.</div>`;
  },
  table() {
    const { res } = TF.st, full = TF.opt.rwCols === 'full';
    return `<table class="tf-t"><thead><tr><th>단계</th><th>일</th>${full ? '<th>쌓인 데이터</th>' : ''}<th>rwnd</th></tr></thead><tbody>
      ${res.rows.map((r, i) => `<tr data-r="${i}"><td class="g no" data-h="단계">${i + 1}</td><td class="ev" data-h="단계 ${i + 1}">${r.t === 'rcv' ? `${r.n}B 수신` : `앱에 ${r.n}B 전달`}</td>${full ? tfCell('h' + i, '', '', '쌓인 데이터') : ''}${tfCell('w' + i, '', '', 'rwnd')}</tr>`).join('')}
      </tbody></table>
      <div class="tf-final"><span class="lbl">② WindowRange</span>${tfInput('st', 'w')} ~ ${tfInput('en', 'w')}<span class="pr-sub">(끝 번호 포함)</span></div>`;
  },
  fig() {
    const S = TF.st, { c, res } = S, n = c.steps.length, rows = [];
    res.rows.forEach((r, i) => {
      if (r.t === 'rcv') rows.push({ st: i, dir: 'LR', lab: `Seq=${r.seq} · ${r.n}B`, w: 16 });
      else rows.push({ st: i, dir: null, side: 'R', lab: `앱이 ${r.n}B 읽어 감 (버퍼에서 빠짐)` });
      const lastRow = i === n - 1;
      rows.push({ st: lastRow ? n : i, dir: 'RL', cls: 'ack' + (r.t === 'read' ? ' dash' : ''), lab: `${lastRow ? `ACK=${tfShow('st')} · ` : 'ACK · '}rwnd=${tfShow('w' + i)}`, w: lastRow ? 22 : 13 });
    });
    const k = Math.min(S.step, n) - 1, r = k >= 0 ? res.rows[k] : null, held = r ? r.held : c.init, rw = c.buf - held, readTot = r ? r.read - (c.seq0 - c.init - 1) : 0;
    const fin = S.step > n, readW = readTot > 0 ? Math.min(readTot, c.buf * 0.3) : 0;
    const heldLab = !r ? `쌓임 ${held}` : tfField('h' + k) ? `쌓임 ${tfShowPlain('h' + k) || '?'}` : `쌓임 ${S.revealed ? held : '?'}`, rwLab = r ? `rwnd ${tfShowPlain('w' + k) || '?'}` : `rwnd ${rw}`;
    const tot = readW + c.buf, firstUnread = r ? r.read + 1 : c.seq0 - c.init, ackNo = r ? r.ack : c.seq0;
    const marks = [{ at: readW / tot, t: `${firstUnread === c.seq0 ? c.seq0 : tfHid(firstUnread)}`, row: 0 }];
    if (fin) marks.push({ at: (readW + held) / tot, t: `ACK=${tfShow('st')}`, row: 1 }, { at: 1, t: `끝 ${tfShow('en')}`, row: 2 });
    else if (r) marks.push({ at: (readW + held) / tot, t: `다음 받을 번호 ${tfHid(ackNo)}`, row: 1 });
    const bar = tfBar([{ w: readW, cls: 'seg-read', lab: '읽어 감' }, { w: held, cls: 'seg-ink', lab: heldLab }, { w: rw, cls: 'seg-free', lab: rwLab }], marks,
      `수신 버퍼 ${c.buf}B · ${fin ? '끝난 뒤: 빈 공간 = WindowRange' : r ? `단계 ${k + 1} 뒤` : '처음'} (바이트 번호 →)`);
    return tfLadder({ L: '송신자', R: '수신자', rows, upto: S.step, sel: tfSel(), h: n >= 5 ? 24 : n === 4 ? 26 : 29 }) + bar +
      tfLegend([['var(--off-line)', '앱이 읽어 감'], ['var(--wait-ink)', '쌓임 (buffered data)'], ['var(--hl)', '빈 공간 = rwnd']]);
  },
};

// ② 송신 창
TF_MODES.send = {
  title: '② 송신 창 따라가기 (p.85~87)',
  figName: '시간축 + 송신 번호 공간',
  presets: [['send85', '📘 수업 예제 p.85~86']],
  make(ex) {
    const c = ex === 'send85' ? TF_EXAMPLES.send85 : tfNewSend(TF.opt.diff), res = tfSend(c), four = TF.opt.sendCols === 'four', F = [], steps = [];
    res.rows.forEach((r, i) => {
      const p = i ? res.rows[i - 1] : null, nm = i === 0 ? '처음' : i + '번 뒤';
      const ev = i === 0 ? `처음: B 가 AN=${r.an}, W=${r.w} 알림` : r.t === 'send' ? `A 가 SN=${r.seq} (${r.n}B) 보냄` : `B → A: AN=${r.an}, W=${r.w}`;
      const howE = r.t === 'send' ? `보내기만 했으니 창 끝은 그대로 <b>${r.end}</b>` : `창 끝 = AN + W − 1 = ${r.an} + ${r.w} − 1 = <b>${r.end}</b>`;
      const howU = `더 보낼 수 있는 양 = 창 끝 − NextSeqNum + 1 = ${r.end} − ${r.next} + 1 = <b>${r.usable}</b>${r.usable === 0 ? ' (credit 를 다 씀 — p.86 "A exhausts its credit")' : ''}`;
      const howB = `SendBase = <b>${r.base}</b>, NextSeqNum = <b>${r.next}</b> (p.73: 보내면 NextSeqNum += 길이, ACK y > SendBase 면 SendBase = y)`;
      if (four && i > 0) {
        F.push({ k: 'b' + i, r: i, kind: 'num', ans: r.base, lab: `${nm} SendBase`, hint: 'SendBase = 아직 ACK 못 받은 첫 바이트 = 지금까지 받은 가장 큰 AN (p.73 · 87).', how: howB,
          why: v => { v = tfNum(v); if (r.t === 'send' && v === r.seq && v !== r.base) return '보내기만 해서는 SendBase 가 움직이지 않습니다 — ACK 를 받아야 움직입니다 (p.73).'; if (v === r.next && v !== r.base) return '그건 NextSeqNum(다음에 보낼 번호)입니다.'; return ''; } });
        F.push({ k: 'n' + i, r: i, kind: 'num', ans: r.next, lab: `${nm} NextSeqNum`, hint: 'NextSeqNum = 다음에 보낼 바이트 번호 = 이전 값 + 보낸 길이 (p.73). ACK 를 받아도 변하지 않습니다.', how: howB,
          why: v => { v = tfNum(v); if (r.t === 'send' && v === r.next - 1) return '보낸 마지막 바이트가 아니라 그다음 번호입니다.'; if (r.t === 'ack' && v === r.an && v !== r.next) return 'ACK 를 받아도 NextSeqNum 은 그대로입니다 — AN 은 SendBase 를 옮깁니다.'; return ''; } });
      }
      F.push({ k: 'e' + i, r: i, kind: 'num', ans: r.end, lab: `${nm} 창 끝`, hint: '창 끝 = 마지막으로 받은 AN + W − 1 (p.85: AN=1601, W=1000 → 2600). 데이터를 보내도 끝은 그대로입니다.', how: howE,
        why: v => {
          v = tfNum(v);
          if (v === r.end + 1) return '끝 번호는 포함이라 AN + W − 1 입니다 (p.85: 1601 ~ 2600).';
          if (p && r.t === 'send' && v === p.end + r.n) return '보내기만 하면 창 끝은 움직이지 않습니다 — 창 안의 "보낼 수 있는" 칸만 줄어듭니다 (p.85 그림).';
          if (r.t === 'ack' && v === r.next + r.w - 1 && v !== r.end) return '창은 다음 보낼 번호가 아니라 AN 부터 W 바이트입니다.';
          if (r.t === 'ack' && p && v === p.end && v !== r.end) return '새 AN · W 를 받았으니 창 끝을 다시 구합니다.';
          return '';
        } });
      F.push({ k: 'u' + i, r: i, kind: 'num', ans: r.usable, lab: `${nm} 더 보낼 수 있는 양`, hint: '더 보낼 수 있는 양 = 창 끝 − 다음 보낼 번호 + 1. 보냈지만 ACK 못 받은(in-flight) 바이트는 빼고 셉니다 (p.84 · 58).', how: howU,
        why: v => {
          v = tfNum(v);
          if (r.t === 'ack' && v === r.w && v !== r.usable) return '이미 보냈지만 ACK 못 받은 바이트(in-flight)는 빼야 합니다 (p.84: unacked data ≤ rwnd).';
          if (r.t === 'send' && v === c.w0 && v !== r.usable) return '보낸 만큼 줄어듭니다 (p.85: A shrinks its transmit window with each transmission).';
          if (v === r.usable - 1 || v === r.usable + 1) return '끝 번호까지 포함해 셉니다: 끝 − NextSeqNum + 1.';
          if (v === r.end - r.base + 1 && v !== r.usable) return 'SendBase 가 아니라 다음 보낼 번호(NextSeqNum)부터 셉니다.';
          return '';
        } });
      steps.push({ lab: ev, how: `${ev} → ${howE}, ${howU}` });
    });
    return { c, res, F, steps, tag: ex === 'send85' ? '수업 예제 p.85~86' : '' };
  },
  given() { const { c } = TF.st; return `<div class="tf-given">A(송신) → B(수신). 처음에 B 가 <span class="m">AN=${c.an0}, W=${c.w0}</span> 을 알렸습니다 (= ${c.an0} 부터 ${c.w0}바이트 받을 수 있음). 흐름 제어만 고려합니다(CWND 제외). 사건이 차례로 일어날 때마다 A 의 창을 구하세요.</div>`; },
  table() {
    const { res } = TF.st, four = TF.opt.sendCols === 'four';
    return `<div class="pr-tablewrap"><table class="tf-t"><thead><tr><th>#</th><th>사건</th>${four ? '<th>SendBase</th><th>NextSeqNum</th>' : ''}<th>창 끝</th><th>더 보낼 양</th></tr></thead><tbody>
      ${res.rows.map((r, i) => `<tr data-r="${i}"><td class="g no" data-h="#">${i}</td><td class="ev" data-h="${i}번 사건">${i === 0 ? `처음 (AN=${r.an}, W=${r.w})` : r.t === 'send' ? `A → B: SN=${r.seq} (${r.n}B)` : `B → A: AN=${r.an}, W=${r.w}`}</td>${four ? (i === 0 ? `<td class="g" data-h="SendBase">${r.base}</td><td class="g" data-h="NextSeqNum">${r.next}</td>` : tfCell('b' + i, '', '', 'SendBase') + tfCell('n' + i, '', '', 'NextSeqNum')) : ''}${tfCell('e' + i, '', '', '창 끝')}${tfCell('u' + i, '', 's', '더 보낼 수 있는 양')}</tr>`).join('')}
      </tbody></table></div>`;
  },
  fig() {
    const S = TF.st, { c, res } = S;
    const rows = res.rows.map((r, i) => i === 0 ? { st: 0, dir: 'RL', cls: 'ack', lab: `AN=${r.an}, W=${r.w} (처음)`, w: 20 }
      : r.t === 'send' ? { st: i, dir: 'LR', lab: `SN=${r.seq} · ${r.n}B`, w: 15 } : { st: i, dir: 'RL', cls: 'ack', lab: `AN=${r.an}, W=${r.w}`, w: 15 });
    const k = Math.max(0, Math.min(S.step, rows.length) - 1), r = res.rows[k], unit = (res.rows.find(x => x.n) || {}).n || 200;
    const lo = Math.min(r.base, c.an0) - unit * 2, hi = Math.max(r.end + 1, r.next) + unit * 2;
    const at = x => (x - lo) / (hi - lo), sh = (key, real) => tfField(key) ? tfShow(key) : `<tspan>${real}</tspan>`;
    const bar = tfBar([{ w: r.base - lo, cls: 'seg-read', lab: 'ACK 받음' }, { w: r.next - r.base, cls: 'seg-fly', lab: 'ACK 대기' }, { w: Math.max(0, r.end + 1 - r.next), cls: 'seg-free', lab: '보낼 수 있음' }, { w: hi - Math.max(r.end + 1, r.next), cls: 'seg-no', lab: '못 보냄' }],
      [{ at: at(r.base), t: `Base ${sh('b' + k, r.base)}`, row: 0 }, { at: at(r.next), t: `Next ${sh('n' + k, r.next)}`, row: 1 }, { at: at(r.end + 1), t: `끝 ${tfShow('e' + k)}`, row: 2 }],
      `${k === 0 ? '처음' : k + '번 사건 뒤'} A 의 번호 공간 · 더 보낼 수 있는 양 ${tfShowPlain('u' + k) || '?'}`);
    return tfLadder({ L: 'A (송신)', R: 'B (수신)', rows, upto: S.step, sel: tfSel(), h: 28 }) + bar +
      tfLegend([['var(--off-line)', 'sent ACKed'], ['var(--bad-bg)', 'in-flight (ACK 대기)'], ['var(--hl)', 'usable'], ['var(--bg)', 'not usable']]);
  },
};

// ③ Seq · ACK 추적
TF_MODES.seq = {
  title: '③ 순서 번호(Seq) · 확인 응답 번호(ACK) 추적',
  figName: '시간축 (Seq · ACK · 길이)',
  presets: [['seq100', '📘 p.99~100'], ['seq60', '📘 p.60 누적 ACK'], ['seq61', '📘 p.61 telnet']],
  make(ex) {
    const c = ex ? TF_EXAMPLES[ex] : tfNewSeq(TF.opt.diff, TF.opt.seqLen === 'mix'), res = tfSeq(c), F = [], steps = [], rg = TF.opt.seqRange === 'on';
    res.rows.forEach((r, i) => {
      const who = r.d === 'c' ? '클라이언트' : '서버', oth = r.d === 'c' ? '서버' : '클라이언트', od = r.d === 'c' ? 's' : 'c';
      const before = res.rows.slice(0, i).reverse(), prevSame = before.find(x => x.d === r.d), prevOther = before.find(x => x.d !== r.d && x.n > 0);
      const howS = prevSame ? `${who} 앞 세그먼트 Seq ${prevSame.seq} + 길이 ${prevSame.n} = <b>${r.seq}</b>${prevSame.n === 0 ? ' (데이터 없는 ACK 는 번호를 쓰지 않음, p.98)' : ''}`
        : c.isn ? `${who} SYN seq ${c.isn[r.d]} + 1 = <b>${r.seq}</b> (SYN 이 번호 1개를 씀, p.98)` : `${who}가 보낼 다음 번호 = <b>${r.seq}</b>`;
      const howA = prevOther ? `${oth}가 보낸 마지막 데이터 ${prevOther.first}–${prevOther.last} 의 다음 번호 = <b>${r.ack}</b> (누적 ACK, p.60)`
        : c.isn ? `${oth} SYN seq ${c.isn[od]} + 1 = <b>${r.ack}</b> (${oth} 데이터는 아직 없음)` : `${oth}에게서 받은 데이터가 아직 없어 처음 번호 그대로 <b>${r.ack}</b>`;
      F.push({ k: 's' + i, r: i, kind: 'num', ans: r.seq, lab: `${i + 1}번 Seq`, hint: 'Seq = 이 세그먼트 데이터 첫 바이트 번호 = 이 쪽 앞 세그먼트 Seq + 그 길이 (p.58 · 59). 데이터 없는 ACK 는 번호를 쓰지 않습니다 (p.98).', how: howS,
        why: v => {
          v = tfNum(v);
          if (c.isn && !prevSame && v === c.isn[r.d]) return 'SYN 은 데이터가 없어도 번호 1개를 씁니다 → 첫 데이터 = SYN seq + 1 (p.98, p.99~100: 8000 → 8001).';
          if (prevSame && prevSame.n > 0 && v === prevSame.seq + prevSame.n - 1) return '다음 Seq = 앞 Seq + 길이 (−1 하지 않음) — p.59: 300 + 200 = 500.';
          if (prevSame && prevSame.n === 0 && v === r.seq + 1) return '데이터 없는 ACK 는 번호를 쓰지 않습니다 (p.98).';
          if (v === r.ack && v !== r.seq) return 'Seq 와 ACK 가 바뀌었습니다 — Seq 는 보내는 쪽 자기 번호, ACK 는 상대 번호입니다 (p.58).';
          if (prevSame && v === prevSame.seq && prevSame.n > 0) return '앞 세그먼트가 쓴 바이트 수만큼 다음 번호가 늘어납니다.';
          return '';
        } });
      F.push({ k: 'a' + i, r: i, kind: 'num', ans: r.ack, lab: `${i + 1}번 ACK`, hint: 'ACK = 상대에게서 다음에 받을 바이트 번호, 누적 (p.58 · 60).', how: howA,
        why: v => {
          v = tfNum(v);
          if (v === r.ack - 1) return 'ACK 는 받은 마지막 바이트 + 1 = 다음에 받을 번호입니다 (p.60: 1300 + 100B → ACK 1400).';
          if (v === r.seq && v !== r.ack) return 'ACK 는 자기 번호가 아니라 상대에게서 다음에 받을 번호입니다.';
          if (prevOther && v === prevOther.seq && v !== r.ack) return '상대의 마지막 세그먼트 시작 번호가 아니라 그 세그먼트까지 받은 다음 번호입니다(누적).';
          if (prevOther && v === prevOther.seq + 1 && prevOther.n > 1) return 'ACK 는 바이트 단위입니다 — 세그먼트 하나 = 번호 1개가 아닙니다 (p.56 "by bytes, not segments!").';
          return '';
        } });
      if (rg && r.n > 0) F.push({ k: 'l' + i, r: i, kind: 'num', ans: r.last, lab: `${i + 1}번 마지막 바이트`, hint: '마지막 바이트 = Seq + 길이 − 1 (p.100: seq 8001, 1000B → 8001–9000).', how: `${r.seq} + ${r.n} − 1 = <b>${r.last}</b>`,
        why: v => tfNum(v) === r.seq + r.n ? '마지막 바이트는 Seq + 길이 − 1 입니다 (8001 + 1000 − 1 = 9000).' : '' });
      steps.push({ lab: `${i + 1}. ${tfDir(r.d)} ${r.n ? r.n + 'B' : '데이터 없는 ACK'}`, how: `${i + 1}번 (${tfDir(r.d)}, ${r.n ? r.n + '바이트' : '데이터 없음'}) — Seq: ${howS} · ACK: ${howA}` });
    });
    return { c, res, F, steps, tag: { seq100: '수업 예제 p.99~100', seq60: '수업 예제 p.60', seq61: '수업 예제 p.61' }[ex] || '' };
  },
  given() {
    const { c } = TF.st;
    const head = c.isn ? `3단계 연결 맺기가 끝났습니다 — 클라이언트 SYN 의 seq = <span class="m">${c.isn.c}</span>, 서버 SYN+ACK 의 seq = <span class="m">${c.isn.s}</span> (셋째 ACK 에는 데이터가 없음).`
      : `클라이언트가 다음에 보낼 바이트 번호는 <span class="m">${c.next.c}</span>, 서버는 <span class="m">${c.next.s}</span> 입니다 (그 앞 데이터는 서로 모두 확인됨).`;
    return `<div class="tf-given">${head} 세그먼트는 표 순서대로 오가며 사라지지 않습니다(앞 세그먼트가 도착한 뒤 다음을 보냄). 각 세그먼트의 Seq 와 ACK 를 적으세요.</div>`;
  },
  table() {
    const { res } = TF.st, rg = TF.opt.seqRange === 'on';
    return `<table class="tf-t"><thead><tr><th>#</th><th>방향 · 데이터</th><th>Seq</th><th>ACK</th>${rg ? '<th>마지막 바이트</th>' : ''}</tr></thead><tbody>
      ${res.rows.map((r, i) => `<tr data-r="${i}"><td class="g no" data-h="#">${i + 1}</td><td class="ev" data-h="${i + 1}번">${tfDir(r.d)} · ${r.n ? `<b>${r.n}</b>B` : '데이터 없는 ACK'}</td>${tfCell('s' + i, '', '', 'Seq')}${tfCell('a' + i, '', '', 'ACK')}${rg ? (r.n ? tfCell('l' + i, '', '', '마지막 바이트') : '<td class="g" data-h="마지막 바이트">—</td>') : ''}</tr>`).join('')}
      </tbody></table>`;
  },
  fig() {
    const S = TF.st, { c, res } = S, rows = [];
    if (c.isn) rows.push({ dir: 'LR', cls: 'dash', lab: `SYN seq=${c.isn.c}`, w: 14 }, { dir: 'RL', cls: 'dash ack', lab: `SYN+ACK seq=${c.isn.s} ack=${c.isn.c + 1}`, w: 26 }, { dir: 'LR', cls: 'dash', lab: `ACK seq=${c.isn.c + 1} (데이터 없음)`, w: 24 });
    res.rows.forEach((r, i) => rows.push({ st: i, dir: r.d === 'c' ? 'LR' : 'RL', cls: r.n ? '' : 'ack', lab: `Seq=${tfShow('s' + i)} ACK=${tfShow('a' + i)}${r.n ? ` · ${r.n}B` : ''}`, w: 28 }));
    return tfLadder({ L: '클라이언트', R: '서버', rows, upto: S.step, sel: tfSel(), h: 32 }) +
      (c.isn ? '<div class="pr-sub">점선 = 이미 끝난 3단계 연결 맺기 (SYN · SYN+ACK 는 번호 1개씩 사용, p.98)</div>' : '') +
      tfLegend([['var(--ink)', '데이터 세그먼트'], ['var(--sub)', '데이터 없는 ACK']]);
  },
};

// ④ 연결 맺기 · 끊기
const TF_C_CHAIN = ['CLOSED', 'SYN_SENT', 'ESTABLISHED', 'FIN_WAIT_1', 'FIN_WAIT_2', 'TIME_WAIT', 'CLOSED'];
const TF_C_EV = ['SYN 보냄', 'SYN+ACK 받음 · ACK', 'FIN 보냄', 'ACK 받음', 'FIN 받음 · ACK', '2·MSL 기다림'];
const TF_S_CHAIN = ['CLOSED', 'LISTEN', 'SYN_RCVD', 'ESTABLISHED', 'CLOSE_WAIT', 'LAST_ACK', 'CLOSED'];
const TF_S_EV = ['passive open', 'SYN 받음 · SYN+ACK', 'ACK 받음', 'FIN 받음 · ACK', 'FIN 보냄', 'ACK 받음'];
const TF_ROLE = {
  syn: ['SYN', '연결을 여는 첫 세그먼트 = SYN (p.93 SYNbit=1, 데이터 없음)', '클라이언트는 SYN 을 보내고 SYN_SENT, 서버는 SYN 을 받고 SYN+ACK 를 보내며 SYN_RCVD (p.93 · 94)'],
  synack: ['SYN+ACK', 'SYN 을 받은 서버가 자기 SYN 과 ACK 를 함께 = SYN+ACK (p.93 SYNbit=1, ACKbit=1)', '클라이언트는 SYN+ACK 를 받고 ACK 를 보내며 ESTABLISHED, 서버는 아직 SYN_RCVD (p.93)'],
  ack3: ['ACK', 'SYN+ACK 를 받은 클라이언트가 ACK (데이터를 실을 수 있음, p.93)', '서버도 ACK 를 받아 ESTABLISHED (p.93 "received ACK(y) indicates client is live")'],
  data: ['ACK', '연결 중 데이터 · ACK', '연결 중 — 두 쪽 모두 ESTABLISHED'],
  fin1: ['FIN', '먼저 끊는 쪽이 FIN (p.95 FIN bit = 1)', '클라이언트는 FIN 을 보내고 FIN_WAIT_1, 서버는 FIN 을 받고 ACK 를 보내며 CLOSE_WAIT (p.97 · 102)'],
  ackf1: ['ACK', 'FIN 을 받으면 ACK 로 답함 (p.95 · 97)', '클라이언트는 ACK 를 받아 FIN_WAIT_2 (서버 FIN 을 기다림), 서버는 CLOSE_WAIT — 아직 데이터를 보낼 수 있음 (p.97)'],
  half: ['ACK', '반만 닫힌 동안의 데이터 · ACK (p.101 half close)', '반만 닫힘 — 서버 → 클라이언트 데이터는 계속, 상태는 그대로 (p.101)'],
  fin2: ['FIN', '서버도 끊음 = FIN (p.97)', '서버는 FIN 을 보내고 LAST_ACK, 클라이언트는 FIN 을 받고 ACK 를 보내며 TIME_WAIT (p.97)'],
  ackf2: ['ACK', '서버 FIN 에 대한 마지막 ACK (p.97)', '서버는 ACK 를 받아 CLOSED, 클라이언트는 2·MSL 동안 TIME_WAIT 뒤 CLOSED (p.97 "timed wait for 2*max segment lifetime")'],
};
function tfRoles(rows) {
  let fins = 0;
  return rows.map((r, i) => {
    if (i === 0) return 'syn'; if (i === 1) return 'synack'; if (i === 2) return 'ack3';
    if (r.f === 'FIN') return ++fins === 1 ? 'fin1' : 'fin2';
    if (r.ph === 'data') return 'data'; if (r.ph === 'half') return 'half';
    return fins === 1 ? 'ackf1' : 'ackf2';
  });
}
function tfStateWhy(side, v, ans) {
  const t = tfState(v);
  if (!t) return '슬라이드에 나온 상태 이름으로 적습니다 — 표 아래 단추로 넣을 수 있습니다 (p.97 · 102~103).';
  const cOnly = ['SYN_SENT', 'FIN_WAIT_1', 'FIN_WAIT_2', 'TIME_WAIT'], sOnly = ['LISTEN', 'SYN_RCVD', 'CLOSE_WAIT', 'LAST_ACK'];
  if (side === 'c' && sOnly.includes(t)) return `${t} 는 서버(받는 쪽) 상태입니다 — 클라이언트는 CLOSED → SYN_SENT → ESTABLISHED → FIN_WAIT_1 → FIN_WAIT_2 → TIME_WAIT (p.103 왼쪽).`;
  if (side === 's' && cOnly.includes(t)) return `${t} 는 클라이언트(먼저 연결 · 끊기를 시작한 쪽) 상태입니다 — 서버는 LISTEN → SYN_RCVD → ESTABLISHED → CLOSE_WAIT → LAST_ACK → CLOSED (p.103 오른쪽).`;
  const pair = t + '>' + ans, tips = {
    'ESTABLISHED>SYN_SENT': 'SYN+ACK 를 받기 전까지는 SYN_SENT 입니다 (p.93).',
    'LISTEN>SYN_RCVD': 'SYN 을 받고 SYN+ACK 를 보내면 SYN_RCVD 로 갑니다 (p.94).',
    'ESTABLISHED>SYN_RCVD': '서버는 셋째 ACK 를 받아야 ESTABLISHED 입니다 (p.93).',
    'SYN_RCVD>ESTABLISHED': '셋째 ACK 를 받았으니 서버도 ESTABLISHED 입니다 (p.93).',
    'FIN_WAIT_1>FIN_WAIT_2': '내 FIN 에 대한 ACK 를 받으면 FIN_WAIT_2 로 갑니다 (p.97).',
    'FIN_WAIT_2>TIME_WAIT': '서버 FIN 을 받고 ACK 를 보내면 TIME_WAIT 입니다 (p.97).',
    'CLOSED>TIME_WAIT': '마지막 ACK 를 보낸 클라이언트는 바로 닫지 않고 2·MSL 동안 TIME_WAIT 로 기다립니다 (p.97 · 103).',
    'ESTABLISHED>FIN_WAIT_1': 'FIN 을 보낸 순간 FIN_WAIT_1 입니다 (p.97).',
    'ESTABLISHED>CLOSE_WAIT': 'FIN 을 받고 ACK 를 보낸 서버는 CLOSE_WAIT 입니다 (p.97).',
    'LAST_ACK>CLOSE_WAIT': 'LAST_ACK 는 서버가 자기 FIN 을 보낸 뒤입니다 (p.97).',
    'CLOSED>LAST_ACK': '서버는 마지막 ACK 를 받아야 CLOSED 입니다 (p.97).',
    'CLOSE_WAIT>LAST_ACK': '서버가 FIN 을 보냈으니 LAST_ACK 입니다 (p.97).',
    'LAST_ACK>CLOSED': '마지막 ACK 를 받았으니 CLOSED 입니다 (p.97).',
    'CLOSED>SYN_RCVD': 'SYN 을 받은 서버는 SYN+ACK 를 보내며 SYN_RCVD 입니다 (p.94).',
  };
  return tips[pair] || '';
}
TF_MODES.conn = {
  title: '④ 연결 맺기(3단계) · 끊기(4단계)',
  figName: '시간축 + 상태 그림',
  presets: [['conn99', '📘 p.99~101 (8000 · 15000)']],
  make(ex) {
    const c = ex === 'conn99' ? TF_EXAMPLES.conn99 : tfNewConn(TF.opt.diff, TF.opt.connMid), res = tfConn(c), rows = res.rows, F = [], steps = [], mode = TF.opt.connStates, roles = tfRoles(rows);
    let ask = [];
    if (mode === 'all') ask = rows.map((_, i) => i);
    else if (mode === 'some') {
      const op = [0, 1, 2], cl = rows.map((r, i) => r.ph === 'close' ? i : -1).filter(i => i >= 0);
      const mid = rows.map((r, i) => (r.ph === 'data' || r.ph === 'half') ? i : -1).filter(i => i >= 0);
      if (!ex && TF.opt.diff === 'easy') ask = [tfPick(op), tfPick(cl)].sort((a, b) => a - b);
      else if (!ex && TF.opt.diff === 'hard') ask = [tfPick(op)].concat(mid.length ? [tfPick(mid)] : [tfShuffle(op).find(i => i !== 0)]).concat(tfShuffle(cl).slice(0, 2)).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
      else ask = [tfPick(op)].concat(tfShuffle(cl).slice(0, 2)).sort((a, b) => a - b);
    }
    const used = x => x.n + (['SYN', 'SYN+ACK', 'FIN'].includes(x.f) ? 1 : 0);
    rows.forEach((r, i) => {
      const role = roles[i], R = TF_ROLE[role], who = r.d === 'c' ? '클라이언트' : '서버', oth = r.d === 'c' ? '서버' : '클라이언트';
      const before = rows.slice(0, i).reverse(), prevSame = before.find(x => x.d === r.d), prevO = before.find(x => x.d !== r.d && used(x) > 0);
      if (role !== 'data' && role !== 'half') F.push({ k: 'f' + i, r: i, kind: 'flags', alt: r.f === 'FIN' ? ['FIN', 'FIN+ACK'] : [r.f], ph: '플래그', lab: `${i + 1}번 플래그`,
        hint: '맺기 SYN → SYN+ACK → ACK, 끊기 FIN → ACK → FIN → ACK (p.93 · 97). 데이터를 실은 세그먼트는 ACK.', how: `${R[1]} → <b>${r.f}</b>${r.f === 'FIN' ? ' (FIN+ACK 로 적어도 정답, p.98 · 101)' : ''}`,
        why: v => tfFlags(v) === null ? 'SYN · ACK · FIN 으로 적습니다 (예: SYN+ACK). 표 아래 단추로 넣을 수 있습니다.' : '' });
      if (i >= 2) {
        const howS = `${who} 앞 세그먼트 seq ${prevSame.seq} + ${used(prevSame)} (${prevSame.f}${prevSame.n ? ` 데이터 ${prevSame.n}B` : ''}${prevSame.f === 'SYN' || prevSame.f === 'SYN+ACK' || prevSame.f === 'FIN' ? ' — 번호 1개 사용' : prevSame.n ? '' : ' — 데이터 없는 ACK 는 0'}) = <b>${r.seq}</b> (p.98)`;
        F.push({ k: 's' + i, r: i, kind: 'num', ans: r.seq, lab: `${i + 1}번 Seq`, hint: 'SYN · FIN 은 데이터가 없어도 번호 1개 사용, 데이터 없는 ACK 는 사용 안 함, 데이터는 길이만큼 (p.98).', how: howS,
          why: v => {
            v = tfNum(v);
            if (['SYN', 'SYN+ACK', 'FIN'].includes(prevSame.f) && v === prevSame.seq + prevSame.n) return `${prevSame.f} 는 데이터가 없어도 번호 1개를 씁니다 (p.98) — ${prevSame.f === 'SYN' ? 'p.99: SYN seq 8000 → 다음 8001' : 'p.101: FIN seq x → 다음 x+1'}.`;
            if (prevSame.f === 'ACK' && !prevSame.n && v === prevSame.seq + 1) return '데이터 없는 ACK 는 번호를 쓰지 않습니다 (p.98: consumes no sequence number).';
            if (v === r.ack && v !== r.seq) return 'Seq 와 ACK 가 바뀌었습니다 — Seq 는 자기 번호입니다.';
            return '';
          } });
      }
      if (i >= 1) {
        const howA = `${oth}의 마지막 ${prevO.f}${prevO.n ? ` (데이터 ${prevO.n}B)` : ''} seq ${prevO.seq} + ${used(prevO)} = <b>${r.ack}</b>${prevO.f !== 'ACK' && !prevO.n ? ` (${prevO.f} 도 번호 1개로 셈 — p.93 ACKnum = x+1)` : ''}`;
        F.push({ k: 'a' + i, r: i, kind: 'num', ans: r.ack, lab: `${i + 1}번 ACK`, hint: 'ACK = 상대에게서 다음에 받을 번호. 상대의 SYN · FIN 도 번호 1개로 셉니다 (p.93: ACKnum = x+1, p.97: y+1).', how: howA,
          why: v => {
            v = tfNum(v);
            if (v === r.ack - 1 && ['SYN', 'SYN+ACK', 'FIN'].includes(prevO.f)) return `상대의 ${prevO.f} 도 번호 1개를 쓰므로 seq + 1 을 ACK 합니다 (p.93 ACKnum = x+1, p.97 ACKnum = y+1).`;
            if (v === r.ack - 1) return 'ACK 는 받은 마지막 바이트 + 1 입니다.';
            if (v === r.seq && v !== r.ack) return 'ACK 는 자기 번호가 아니라 상대에게서 다음에 받을 번호입니다.';
            return '';
          } });
      }
      if (ask.includes(i)) {
        const how = `클라이언트 <b>${r.cs}</b> · 서버 <b>${r.ss}</b> — ${R[2]}`;
        F.push({ k: 'cs' + i, r: i, kind: 'state', ans: r.cs, ph: '상태', lab: `${i + 1}번 뒤 클라이언트 상태`, hint: '이 줄 세그먼트를 받는 쪽이 처리(바로 보내는 응답 포함)한 직후입니다. 왼쪽 열 = 클라이언트 (p.97 · 103).', how, why: v => tfStateWhy('c', v, r.cs) });
        F.push({ k: 'ss' + i, r: i, kind: 'state', ans: r.ss, ph: '상태', lab: `${i + 1}번 뒤 서버 상태`, hint: '이 줄 세그먼트를 받는 쪽이 처리(바로 보내는 응답 포함)한 직후입니다. 오른쪽 열 = 서버 (p.97 · 103).', how, why: v => tfStateWhy('s', v, r.ss) });
      }
      steps.push({ lab: `${i + 1}. ${tfDir(r.d)}${r.n ? ` · ${r.n}B` : ''}`, how: `${i + 1}번 ${tfDir(r.d)} <b>${r.f}</b> seq <b>${r.seq}</b>${r.ack === null ? '' : ` ack <b>${r.ack}</b>`}${r.n ? ` · 데이터 ${r.n}B` : ''} — ${R[1]}. 상태: ${R[2]}.` });
    });
    return { c, res, F, steps, roles, ask, tag: ex === 'conn99' ? '수업 예제 p.99~101' : '' };
  },
  given() {
    const { c } = TF.st;
    return `<div class="tf-given">클라이언트가 연결을 엽니다(active open), 서버는 미리 기다립니다(LISTEN). 처음 순서 번호 클라이언트 x = <span class="m">${c.x}</span>, 서버 y = <span class="m">${c.y}</span>.
      끊기는 클라이언트가 먼저 시작합니다 (p.97 · 101).
      <div class="pr-sub">상태 칸 = 그 줄 세그먼트를 받는 쪽이 처리한 직후(바로 보내는 응답 포함, p.94). 처음: 클라 CLOSED · 서버 LISTEN.</div></div>`;
  },
  table() {
    const S = TF.st, rows = S.res.rows;
    const pal = (k, items) => `<div class="tf-pal"><span class="k">${k}</span>${items.map(t => `<button type="button" onmousedown="event.preventDefault()" onclick="tfInsert('${t}')">${t}</button>`).join('')}</div>`;
    return `<div class="pr-tablewrap"><table class="tf-t"><thead><tr><th>#</th><th>방향 · 데이터</th><th>플래그</th><th>Seq</th><th>ACK</th><th>클라 상태</th><th>서버 상태</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr data-r="${i}"><td class="g no" data-h="#">${i + 1}</td><td class="ev" data-h="${i + 1}번">${r.d === 'c' ? '클라→서버' : '서버→클라'}${r.n ? ` · <b>${r.n}</b>B` : ''}</td>
        ${tfCell('f' + i, r.f, 'fl', '플래그')}${i < 2 ? `<td class="g" data-h="Seq">${r.seq}</td>` : tfCell('s' + i, r.seq, 'fl', 'Seq')}${i < 1 ? '<td class="g" data-h="ACK">—</td>' : tfCell('a' + i, r.ack, 'fl', 'ACK')}
        ${tfStCell(i, 'cs', r.cs, '클라이언트 상태')}${tfStCell(i, 'ss', r.ss, '서버 상태')}</tr>`).join('')}
      </tbody></table></div>
      ${pal('플래그 넣기', ['SYN', 'SYN+ACK', 'ACK', 'FIN'])}${S.ask.length ? pal('상태 넣기', ['LISTEN', 'SYN_SENT', 'SYN_RCVD', 'ESTABLISHED', 'FIN_WAIT_1', 'FIN_WAIT_2', 'CLOSE_WAIT', 'LAST_ACK', 'TIME_WAIT', 'CLOSED']) : ''}`;
  },
  fig() {
    const S = TF.st, rows = S.res.rows, lad = [];
    rows.forEach((r, i) => {
      const fl = tfField('f' + i) ? tfShow('f' + i) : r.f, sq = tfField('s' + i) ? tfShow('s' + i) : r.seq, ak = r.ack === null ? '' : ` ACK=${tfField('a' + i) ? tfShow('a' + i) : r.ack}`;
      const p = rows[i - 1], open = S.revealed || TF.opt.connStates === 'off';
      const ls = tfField('cs' + i) ? tfShow('cs' + i) : open && (!p || p.cs !== r.cs) ? r.cs : '', rs = tfField('ss' + i) ? tfShow('ss' + i) : open && (!p || p.ss !== r.ss) ? r.ss : '';
      lad.push({ st: i, dir: r.d === 'c' ? 'LR' : 'RL', cls: r.f === 'ACK' && !r.n ? 'ack' : '', lab: `${fl} Seq=${sq}${ak}${r.n ? ` · ${r.n}B` : ''}`, w: 30, ls, rs });
    });
    const k = Math.max(1, Math.min(S.step, rows.length)) - 1, r = rows[k];
    const known = S.revealed || TF.opt.connStates === 'off' || tfAllOk() || (S.ask.includes(k) && S.marks && S.marks['cs' + k] && S.marks['ss' + k]);
    return tfLadder({ L: '클라이언트', R: '서버', rows: lad, upto: S.step, sel: tfSel(), h: 30, states: true,
      pre: `<text class="st" x="91" y="28" text-anchor="end">CLOSED</text><text class="st" x="309" y="28" text-anchor="start">LISTEN</text>` }) +
      tfStateDiag(known ? r.cs : null, known ? r.ss : null, k) +
      `<div class="pr-sub">${known ? `${k + 1}번 뒤 상태를 초록으로 표시했습니다.` : `${k + 1}번 뒤 상태는 채점 · 풀이 뒤 표시됩니다.`} ESTAB · TIMED_WAIT 도 인정.</div>`;
  },
};
function tfStCell(i, side, real, h) {
  if (tfField(side + i)) return `<td data-h="${h}">${tfInput(side + i, 'w')}</td>`;
  const show = TF.st.revealed || TF.opt.connStates === 'off';
  return `<td class="g" data-h="${h}">${show ? real : '·'}</td>`;
}
function tfStateDiag(cs, ss, k) {
  const W = 460, bw = 116, bh = 20, gap = 22, top = 22, cx = [90, 300];
  let g = `<text class="hd" x="${cx[0]}" y="13" text-anchor="middle">클라이언트</text><text class="hd" x="${cx[1]}" y="13" text-anchor="middle">서버</text>`;
  [[TF_C_CHAIN, TF_C_EV, cs], [TF_S_CHAIN, TF_S_EV, ss]].forEach(([chain, ev, cur], col) => {
    const ci = cur == null ? -1 : cur === 'CLOSED' ? (col === 0 ? (k == null ? 0 : -1) : chain.lastIndexOf('CLOSED')) : chain.indexOf(cur);
    chain.forEach((nm, i) => {
      const y = top + i * (bh + gap), x = cx[col] - bw / 2;
      g += `<rect class="sbox${i === ci ? ' cur' : ''}" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6"/><text class="sname" x="${cx[col]}" y="${y + 14}" text-anchor="middle">${nm}</text>`;
      if (i < chain.length - 1) {
        const y1 = y + bh, y2 = y + bh + gap;
        g += `<line x1="${cx[col]}" y1="${y1}" x2="${cx[col]}" y2="${y2 - 2}" stroke="var(--sub)" stroke-width="1.4"/><path d="M${cx[col] - 4},${y2 - 7} L${cx[col]},${y2 - 1} L${cx[col] + 4},${y2 - 7}" fill="none" stroke="var(--sub)" stroke-width="1.4"/>`;
        g += `<text class="sev" x="${cx[col] + 6}" y="${y1 + gap / 2 + 3}">${ev[i]}</text>`;
      }
    });
  });
  const H = top + 7 * (bh + gap) - gap + 6;
  return `<svg class="tf-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="TCP 연결 상태 그림">${g}</svg>`;
}

// ⑤-1 받는 쪽 ACK 만들기
TF_MODES.ackr = {
  title: '⑤ 받는 쪽 ACK 만들기 (지연 · 누적 · 중복 ACK)',
  figName: '시간축 + 받는 쪽 바이트',
  presets: [['ack77', '📘 p.77~78 규칙 예제']],
  make(ex) {
    const c = ex === 'ack77' ? TF_EXAMPLES.ack77 : tfNewAck(TF.opt.diff), res = tfAck(c), F = [], steps = [];
    res.rows.forEach((r, i) => {
      const prevExp = i ? res.rows[i - 1].exp : c.e0, ev = r.t === 'timer' ? '500ms 지남 (다음 세그먼트 없음)' : `Seq=${r.s}, ${r.n}B 도착`;
      const how = {
        delay: '순서대로 왔고 밀린 ACK 가 없음 → 지연 ACK: 최대 500ms 기다림 → <b>안 보냄 (—)</b> (p.77 첫 줄, p.78 No ACK)',
        pair: `순서대로 왔고 앞의 ACK 하나가 밀려 있음 → 바로 누적 ACK 하나 <b>${r.ack}</b> (p.77 둘째 줄, p.78 두 번째마다 ACK)`,
        dup: `기다리는 번호 ${prevExp} 보다 큰 Seq ${r.s} → 빈틈 → 바로 중복 ACK <b>${r.ack}</b> (p.77 셋째 줄)`,
        fill: `빈틈의 아래 끝 ${r.s} 을 메움 → 바로 ACK, 버퍼에 있던 뒤 데이터까지 이어져 <b>${r.ack}</b> (p.77 넷째 줄, 누적)`,
        timer: `하나 받고 500ms 지남 → 밀린 ACK <b>${r.ack}</b> 보냄 (p.77 첫 줄 "If no next segment, send ACK", p.78)`,
        idle: '밀린 ACK 가 없음 → 보낼 것 없음 <b>—</b>',
      }[r.rule];
      F.push({ k: 'a' + i, r: i, kind: 'num', ans: r.ack, ph: '번호 또는 −', lab: `${i + 1}번 뒤 보내는 ACK`, hint: 'p.77 표에서 어느 줄인지 먼저: 순서대로인가? 밀린 ACK 가 있는가? 빈틈이 생기거나 메워지는가? 안 보내면 − 를 적습니다.', how,
        why: v => {
          const none = tfNone(v), x = tfNum(v);
          if (r.ack === null && x !== null) return r.rule === 'delay' ? '순서대로 온 세그먼트 하나뿐이고 밀린 ACK 가 없으면 바로 보내지 않고 최대 500ms 기다립니다 (지연 ACK, p.77 첫 줄).' : '밀린 ACK 가 없어 보낼 것이 없습니다.';
          if (r.ack !== null && none) return { pair: '이미 ACK 하나가 밀려 있어 이번엔 바로 누적 ACK 를 보냅니다 (p.77 둘째 줄 · p.78 두 번째마다).', dup: '빈틈이 생기면(순서 어긋남) 기다리지 않고 바로 중복 ACK 를 보냅니다 (p.77 셋째 줄).', fill: '빈틈을 메우는 세그먼트는 바로 ACK 합니다 (p.77 넷째 줄).', timer: '하나 받고 500ms 가 지나면 밀린 ACK 를 보냅니다 (p.78).' }[r.rule] || '';
          if (r.rule === 'dup' && x === r.s + r.n) return '중복 ACK 는 받은 세그먼트 다음 번호가 아니라 아직 기다리는 번호입니다 (p.77 "indicating seq. # of next expected byte").';
          if (r.rule === 'fill' && x === r.s + r.n && x !== r.ack) return '버퍼에 있던 뒤쪽 세그먼트까지 이어졌으니 그 끝 다음 번호까지 누적 ACK 합니다.';
          if (x !== null && x === r.ack - 1) return 'ACK 는 받은 마지막 바이트 + 1 입니다.';
          if (r.rule === 'pair' && x === r.s) return '이번 세그먼트까지 받았으니 그 다음 번호입니다 (누적).';
          return '';
        } });
      steps.push({ lab: `${i + 1}. ${ev}`, how: `${i + 1}번 ${ev}: ${how}` });
    });
    return { c, res, F, steps, tag: ex === 'ack77' ? '수업 예제 p.77~78' : '' };
  },
  given() {
    const { c } = TF.st;
    return `<div class="tf-given">받는 쪽이 지금 기다리는 바이트 번호는 <span class="m">${c.e0}</span> 이고, 그 앞은 모두 ACK 했습니다. <b>지연 ACK</b> 를 씁니다 (p.77 · 78: 두 번째마다 ACK, 하나만 받고 500ms 지나면 ACK).
      순서가 어긋난 세그먼트는 버퍼에 둔다고 가정합니다 (p.58). 사건마다 보내는 ACK 번호를 적으세요(안 보내면 <span class="m">−</span>).</div>`;
  },
  table() {
    const { res } = TF.st;
    return `<table class="tf-t"><thead><tr><th>#</th><th>받는 쪽에 일어난 일</th><th>보내는 ACK</th></tr></thead><tbody>
      ${res.rows.map((r, i) => `<tr data-r="${i}"><td class="g no" data-h="#">${i + 1}</td><td class="ev" data-h="${i + 1}번">${r.t === 'timer' ? '⏱ 500ms 지남 (다음 세그먼트 없음)' : `Seq=<b>${r.s}</b>, ${r.n}B 도착`}</td>${tfCell('a' + i, '', 'w', '보내는 ACK')}</tr>`).join('')}
      </tbody></table>
      <div class="tf-pal"><span class="k">넣기</span><button type="button" onmousedown="event.preventDefault()" onclick="tfInsert('−')">− (안 보냄)</button></div>`;
  },
  fig() {
    const S = TF.st, { res } = S, lad = [];
    res.rows.forEach((r, i) => {
      if (r.t === 'timer') lad.push({ st: i, dir: null, side: 'R', lab: '⏱ 500ms 지남' });
      else lad.push({ st: i, dir: 'LR', lab: `Seq=${r.s} · ${r.n}B`, w: 15 });
      const v = tfShowPlain('a' + i), has = S.revealed ? r.ack !== null : !(v && tfNone(v));
      if (has) lad.push({ st: i, dir: 'RL', cls: 'ack' + (S.revealed || v ? '' : ' dash'), lab: `ACK=${tfShow('a' + i)}`, w: 11 });
      else lad.push({ st: i, dir: null, side: 'R', lab: '(ACK 안 보냄)' });
    });
    const segs = []; res.rows.forEach(r => { if (r.t === 'seg' && !segs.some(s => s.s === r.s)) segs.push({ s: r.s, n: r.n }); }); segs.sort((a, b) => a.s - b.s);
    const k = Math.max(1, Math.min(S.step, res.rows.length)) - 1, rk = res.rows[k], arrived = new Set(res.rows.slice(0, k + 1).filter(r => r.t === 'seg').map(r => r.s));
    const tot = segs.reduce((a, s) => a + s.n, 0), first = segs[0].s;
    const parts = segs.map(s => ({ w: s.n, cls: !arrived.has(s.s) ? 'seg-no' : s.s < rk.exp ? 'seg-ink' : 'seg-fly', lab: String(s.s) }));
    const bar = tfBar(parts, [{ at: (rk.exp - first) / tot, t: `기다리는 번호 ${tfHid(rk.exp)}`, row: 0 }], `${k + 1}번 뒤 받는 쪽 바이트 (칸 = 세그먼트, 숫자 = Seq)`);
    return tfLadder({ L: '보내는 쪽', R: '받는 쪽', rows: lad, upto: S.step, sel: tfSel(), h: 26 }) + bar +
      tfLegend([['var(--wait-ink)', '순서대로 받음'], ['var(--bad-bg)', '순서 어긋나 버퍼에 둠'], ['var(--bg)', '아직 안 옴']]);
  },
};

// ⑤-2 보내는 쪽 빠른 재전송
TF_MODES.fr = {
  title: '⑤ 보내는 쪽 빠른 재전송 (3중복 ACK, p.79~81)',
  figName: '시간축 (p.80 그림 꼴)',
  presets: [['fast80', '📘 p.80 예제']],
  make(ex) {
    const c = ex === 'fast80' ? TF_EXAMPLES.fast80 : tfNewFast(TF.opt.diff), res = tfFast(c), F = [], steps = [];
    res.segs.forEach((g, i) => steps.push({ lab: `A → B: Seq=${g.seq} (${g.n}B)${i === c.lost ? ' ✕ 사라짐' : ''}`, how: `A 가 Seq=${g.seq}, ${g.n}B 를 보냄${i === c.lost ? ' — 가는 길에 사라짐 ✕' : ''} (파이프라인, p.71)` }));
    const lostSeg = res.segs[c.lost];
    res.acks.forEach((a, j) => {
      const g = res.segs[a.seg], r = steps.length, gap = a.ack < g.seq;
      const howA = gap ? `Seq=${g.seq} 는 빈틈(${lostSeg.seq}) 뒤 → 기다리는 번호 그대로 <b>${a.ack}</b> (중복 ACK, p.77 셋째 줄)` : `Seq=${g.seq} 까지 순서대로 받음 → <b>${a.ack}</b>`;
      const howD = a.dup === 0 ? `ACK ${a.ack} > SendBase → 새 ACK, SendBase = ${a.ack} → 중복 <b>0</b> (p.81)` : `ACK ${a.ack} ≤ SendBase → 중복 <b>${a.dup}</b>번째 (p.81)${a.dup === 3 ? ` → 3 이 되었으니 Seq ${a.ack} 재전송` : ''}`;
      F.push({ k: 'a' + j, r, kind: 'num', ans: a.ack, lab: `${j + 1}번째 ACK 번호`, hint: 'B 의 ACK = 빈틈 앞까지 순서대로 받은 다음 번호 (누적, p.58 · 77).', how: howA,
        why: v => { v = tfNum(v); if (gap && v === g.seq + g.n) return '빈틈이 있으면 받은 세그먼트 다음이 아니라 아직 기다리는 번호를 다시 보냅니다 (p.77 셋째 줄, p.80 ACK=100 반복).'; if (v === a.ack - 1) return 'ACK 는 받은 마지막 바이트 + 1 입니다.'; return ''; } });
      F.push({ k: 'd' + j, r, kind: 'num', ans: a.dup, lab: `${j + 1}번째 ACK 중복 횟수`, hint: 'p.81: y > SendBase 면 새 ACK(중복 0, SendBase = y), 아니면 그 y 의 중복 횟수 +1.', how: howD,
        why: v => { v = tfNum(v); if (v === a.dup + 1) return '처음 받은 새 ACK(y > SendBase)는 중복으로 세지 않습니다 (p.81).'; if (a.dup === 1 && v === 0 && c.lost === 0) return '처음부터 SendBase 와 같은 ACK 이므로 바로 중복입니다 (p.81: y ≤ SendBase).'; return ''; } });
      steps.push({ lab: `B → A: ${j + 1}번째 ACK`, how: `${j + 1}번째 ACK — ${howA} · ${howD}` });
    });
    const rr = steps.length;
    F.push({ k: 'rt', r: rr, kind: 'num', ans: res.rtxAt, lab: '몇 번째 ACK 가 왔을 때 재전송', hint: '같은 ACK 의 중복 횟수가 3 이 되는 순간 (p.79 triple duplicate ACKs, p.81 count = 3).', how: `중복 횟수가 3 이 되는 <b>${res.rtxAt}</b>번째 ACK 에서 바로 재전송 (타임아웃을 기다리지 않음, p.79)`,
      why: v => { v = tfNum(v); if (v === res.rtxAt + 1) return '처음 받은 새 ACK 는 중복이 아닙니다 — 중복이 3 이 되는 바로 그 ACK 에서 보냅니다 (p.80: ACK=100 이 1 + 3 = 4번).'; if (v === res.rtxAt - 1) return '중복 3개가 모여야 합니다 (p.79 "3 ACKs for same data").'; return ''; } });
    F.push({ k: 'rs', r: rr, kind: 'num', ans: res.rtxSeq, lab: '재전송하는 Seq', hint: '중복 ACK 의 번호 y 가 곧 다시 보낼 세그먼트의 Seq (p.81 "resend segment with sequence number y").', how: `ACK 번호 y = <b>${res.rtxSeq}</b> 인 세그먼트를 다시 보냄 (p.81)`,
      why: v => { v = tfNum(v); const nx = res.segs[c.lost + 1]; if (nx && v === nx.seq) return '사라진 세그먼트(ACK 번호 y)를 다시 보냅니다 — 그 뒤 세그먼트가 아닙니다.'; return ''; } });
    F.push({ k: 'af', r: rr + 1, kind: 'num', ans: res.after, lab: '재전송이 도착한 뒤 B 의 ACK', hint: '빈틈이 메워지면 버퍼에 있던 뒤 세그먼트까지 이어서 누적 ACK (p.77 넷째 줄 + 문제 가정).', how: `${res.rtxSeq} 부터 버퍼에 있던 마지막 세그먼트 끝까지 이어져 <b>${res.after}</b>`,
      why: v => { v = tfNum(v); if (v === lostSeg.seq + lostSeg.n && v !== res.after) return 'B 버퍼에 이미 있던 뒤 세그먼트까지 이어지므로 한 번에 그 끝 다음 번호를 ACK 합니다 (누적).'; return ''; } });
    steps.push({ lab: `A → B: Seq=${res.rtxSeq} 재전송`, how: `중복 ACK 3개 → Seq=<b>${res.rtxSeq}</b> 빠른 재전송 (${res.rtxAt}번째 ACK 뒤, p.80)` });
    steps.push({ lab: 'B → A: 재전송 받은 뒤 ACK', how: `빈틈이 메워져 누적 ACK <b>${res.after}</b>` });
    return { c, res, F, steps, tag: ex === 'fast80' ? '수업 예제 p.80' : '' };
  },
  given() {
    const { c, res } = TF.st;
    return `<div class="tf-given">A 가 세그먼트 ${res.segs.length}개를 잇달아 보냈고(SendBase = <span class="m">${c.base}</span>), ${c.lost + 1}번째가 가는 길에 사라졌습니다.
      B 는 세그먼트를 받을 때마다 바로 ACK 하고(p.80 그림처럼), 순서 어긋난 세그먼트는 버퍼에 둔다고 가정합니다.
      <div class="tf-mono" style="margin-top:4px">${res.segs.map((g, i) => `${i + 1}) Seq=${g.seq}, ${g.n}B${i === c.lost ? ' ✕' : ''}`).join(' &nbsp; ')}</div>
      ${TF.st.ex === 'fast80' ? '<div class="pr-sub">p.80 그림은 첫 두 세그먼트(92 · 8B, 100 · 20B)만 길이가 적혀 있어 나머지는 20B 로 두었습니다.</div>' : ''}</div>`;
  },
  table() {
    const { res } = TF.st, b = res.segs.length;
    return `<table class="tf-t"><thead><tr><th>#</th><th>A 가 받은 ACK (무엇 때문에)</th><th>ACK 번호</th><th>중복 횟수</th></tr></thead><tbody>
      ${res.acks.map((a, j) => `<tr data-r="${b + j}"><td class="g no" data-h="#">${j + 1}</td><td class="ev" data-h="${j + 1}번째 ACK">Seq=${res.segs[a.seg].seq} 이 B 에 도착해서</td>${tfCell('a' + j, '', '', 'ACK 번호')}${tfCell('d' + j, '', 's', '중복 횟수 (새 ACK = 0)')}</tr>`).join('')}
      </tbody></table>
      <div class="tf-final"><span class="lbl">재전송</span> ${tfInput('rt', 's')}번째 ACK 에서, Seq ${tfInput('rs')} 를 다시 보냄</div>
      <div class="tf-final"><span class="lbl">재전송 도착 뒤 B 의 ACK</span> ${tfInput('af')}</div>`;
  },
  fig() {
    const S = TF.st, { c, res } = S, lad = [], b = res.segs.length;
    res.segs.forEach((g, i) => lad.push({ st: i, dir: 'LR', lost: i === c.lost, lab: `Seq=${g.seq} · ${g.n}B`, w: 15 }));
    res.acks.forEach((a, j) => lad.push({ st: b + j, dir: 'RL', cls: 'ack', lab: `ACK=${tfShow('a' + j)} · 중복 ${tfShow('d' + j)}`, w: 20 }));
    lad.push({ st: b + res.acks.length, dir: 'LR', lab: `Seq=${tfShow('rs')} 재전송 (${tfShow('rt')}번째 ACK 뒤)`, w: 28 });
    lad.push({ st: b + res.acks.length + 1, dir: 'RL', cls: 'ack', lab: `ACK=${tfShow('af')}`, w: 11 });
    return tfLadder({ L: 'A (보냄)', R: 'B (받음)', rows: lad, upto: S.step, sel: tfSel(), h: 27 }) +
      '<div class="pr-sub">p.80 그림처럼 파이프라인으로 보내며, 사라진 세그먼트 뒤로는 같은 번호의 ACK 가 되풀이됩니다.</div>';
  },
};

// ════════════════════════════════════════════════════════
//  떠 있는 "개념 한 장" 창 (.cnt-win 통일 규격 — 끌기 · 크기 조절 · Esc 닫기 · 휴대폰 시트)
// ════════════════════════════════════════════════════════
function tfMini(L, R, rows, h) { return tfLadder({ L, R, rows: rows.map(r => Object.assign({ w: 22 }, r)), still: true, h: h || 30 }); }
const TF_CONCEPT_TABS = [['cur', '지금 탭'], ['rw', '① 버퍼'], ['send', '② 송신창'], ['seq', '③ Seq·ACK'], ['conn', '④ 연결'], ['ack', '⑤ ACK'], ['all', '전체']];
const TF_CONCEPT_TITLES = { rw: '① 수신 버퍼 · rwnd · WindowRange', send: '② 송신 창 — 네 구역', seq: '③ 순서 번호 · ACK 번호', conn: '④ 3단계 맺기 · 4단계 끊기 · 상태', ack: '⑤ ACK 만들기 · 빠른 재전송' };

function tfConceptCards(v, isNow) {
  const card = (h, body, src) => `<div class="tf-ccard${isNow ? ' now' : ''}"><h5>${h}</h5>${body}${src ? `<div class="src">근거: ${src}</div>` : ''}</div>`;
  if (v === 'rw') {
    return card('rwnd = 빈 버퍼 공간', `<div class="f">rwnd = RcvBuffer − 버퍼에 쌓인 데이터</div>
        ${tfBar([{ w: 800, cls: 'seg-read', lab: '읽어 감' }, { w: 1500, cls: 'seg-ink', lab: '쌓임' }, { w: 3500, cls: 'seg-free', lab: 'rwnd' }], [], '앱 ← [ 받았지만 안 읽음 | 빈 공간 ] ← TCP')}
        받으면 쌓여서 rwnd 가 줄고, 앱이 읽어 가면 비워져서 rwnd 가 다시 늘어납니다. 받는 쪽은 rwnd 를 헤더에 실어 알립니다.`, 'p.83~84')
      + card('WindowRange = 보내도 되는 번호 구간', `<div class="f">시작 = ACK 번호 (다음에 받을 바이트)<br>끝 = ACK + rwnd − 1 (끝 포함)</div>
        ${tfMini('A', 'B', [{ dir: 'RL', cls: 'ack', lab: 'AN=1601, W=1000' }])}B 는 1601 부터 2600 까지 받을 준비 (p.85 "accept octets 1601 through 2600").`, 'p.85~86')
      + card('2025-3 을 그림으로', `<table><tr><th>단계</th><th>쌓임</th><th>rwnd</th></tr><tr><td>1000 받음</td><td>1000</td><td>4000</td></tr><tr><td>1500 받음</td><td>2500</td><td>2500</td></tr><tr><td>앱에 2000</td><td>500</td><td>4500</td></tr></table>
        <div class="f">ACK = 3500 + 1000 + 1500 = 6000 → 6000 ~ 6000 + 4500 − 1 = 10499</div>`, '정답_대조표 2025-3');
  }
  if (v === 'send') {
    return card('보내는 쪽 번호 공간 (4구역)', `${tfBar([{ w: 3, cls: 'seg-read', lab: 'ACK 받음' }, { w: 3, cls: 'seg-fly', lab: 'ACK 대기' }, { w: 3, cls: 'seg-free', lab: '보낼 수 있음' }, { w: 2, cls: 'seg-no', lab: '못 보냄' }], [{ at: 3 / 11, t: 'SendBase', row: 0 }, { at: 6 / 11, t: 'NextSeqNum', row: 1 }, { at: 9 / 11, t: 'AN + W', row: 0 }], '창(window) = ACK 대기 + 보낼 수 있음')}
        sent ACKed / sent, not-yet ACKed (in-flight) / usable but not yet sent / not usable`, 'p.58')
      + card('창이 움직이는 규칙', `<table><tr><th>사건</th><th>바뀌는 것</th></tr><tr><td>데이터 보냄</td><td>NextSeqNum += 길이 → 보낼 수 있는 양 줄어듦, 창 끝 그대로</td></tr><tr><td>AN · W 받음</td><td>SendBase = AN, 창 끝 = AN + W − 1</td></tr></table>
        <div class="f">더 보낼 수 있는 양 = 창 끝 − NextSeqNum + 1</div>`, 'p.73 · 85~86')
      + card('수업 예제 흐름 (p.85~86)', `1001 부터 1400 바이트 → 200B 씩 5개(1001~2000) 보냄 → AN=1601, W=1000 → 끝 2600, 남은 600 → 3개 더 보내 다 씀(2600|2601) → AN=2601, W=1400 → 끝 4000.
        <div class="f">Sender Window = min(RWND, CWND) — 이 탭은 흐름 제어만 (CWND 는 6_RTT_혼잡제어)</div>`, 'p.85~87');
  }
  if (v === 'seq') {
    return card('Seq 와 ACK 는 바이트 번호', `<div class="f">Seq = 이 세그먼트 데이터 첫 바이트 번호<br>ACK = 상대에게서 다음에 받을 바이트 번호 (누적)</div>
        ${tfMini('보냄', '받음', [{ dir: 'LR', lab: 'seq=300 · 200B' }, { dir: 'LR', lab: 'seq=500 · 150B' }, { dir: 'LR', lab: 'seq=650 · 100B' }])}첫 번호는 무작위(0 · 1 부터가 아님).`, 'p.58 · 59')
      + card('누적 ACK 하나로 여러 개 확인', `${tfMini('보냄', '받음', [{ dir: 'LR', lab: 'seq=1000 · 100B' }, { dir: 'LR', lab: 'seq=1100 · 200B' }, { dir: 'LR', lab: 'seq=1300 · 100B' }, { dir: 'RL', cls: 'ack', lab: 'ACK=1400' }])}1300 + 100 = 1400 = 다음에 받을 번호.`, 'p.60')
      + card('번호를 쓰는 세그먼트 · 안 쓰는 세그먼트', `<table><tr><th>세그먼트</th><th>번호 사용</th></tr><tr><td>SYN · SYN+ACK</td><td>데이터 없어도 1</td></tr><tr><td>FIN · FIN+ACK (데이터 없음)</td><td>1</td></tr><tr><td>데이터 없는 ACK</td><td>0</td></tr><tr><td>데이터 실은 세그먼트</td><td>길이만큼</td></tr></table>`, 'p.98');
  }
  if (v === 'conn') {
    return card('3단계 연결 맺기', tfMini('클라이언트', '서버', [{ dir: 'LR', lab: 'SYN seq=8000' }, { dir: 'RL', cls: 'ack', lab: 'SYN+ACK seq=15000 ack=8001', w: 27 }, { dir: 'LR', cls: 'ack', lab: 'ACK seq=8001 ack=15001', w: 24 }]) + 'SYN · SYN+ACK 가 번호 1개씩 써서 ack 가 +1.', 'p.93 · 99')
      + card('4단계 끊기 (반만 닫기 포함)', tfMini('클라이언트', '서버', [{ dir: 'LR', lab: 'FIN seq=x ack=y' }, { dir: 'RL', cls: 'ack', lab: 'ACK seq=y ack=x+1' }, { dir: null, side: 'R', lab: '서버 → 클라이언트 데이터는 계속 가능' }, { dir: 'RL', lab: 'FIN seq=z ack=x+1' }, { dir: 'LR', cls: 'ack', lab: 'ACK seq=x+1 ack=z+1' }]), 'p.97 · 101')
      + card('상태 사슬', tfStateDiag(null, null, null) + '<div class="src">이름은 p.102~103 표기. p.93 ESTAB = ESTABLISHED, p.97 TIMED_WAIT = TIME_WAIT.</div>', 'p.93 · 94 · 97 · 102 · 103');
  }
  return card('받는 쪽이 ACK 를 만드는 4가지 경우', `<table><tr><th>받는 쪽에 일어난 일</th><th>하는 일</th></tr>
      <tr><td>순서대로 도착, 밀린 ACK 없음</td><td>지연 ACK — 최대 500ms 기다림, 다음 세그먼트 없으면 보냄</td></tr>
      <tr><td>순서대로 도착, ACK 하나 밀림</td><td>바로 누적 ACK 하나 (둘 다 확인)</td></tr>
      <tr><td>기다리는 번호보다 큰 Seq (빈틈)</td><td>바로 중복 ACK (다음 기다리는 번호)</td></tr>
      <tr><td>빈틈을 아래 끝부터 메움</td><td>바로 ACK</td></tr></table>`, 'p.77')
    + card('지연 ACK', '두 번째 세그먼트마다 ACK (대부분 OS 기본 n = 2): No ACK, ACK, No ACK, ACK … 하나만 받고 500ms(표준 · 윈도우 200ms) 지나면 ACK.', 'p.78')
    + card('빠른 재전송', tfMini('A', 'B', [{ dir: 'LR', lab: 'Seq=92 · 8B' }, { dir: 'LR', lost: true, lab: 'Seq=100 · 20B' }, { dir: 'RL', cls: 'ack', lab: 'ACK=100' }, { dir: 'RL', cls: 'ack', lab: 'ACK=100 (중복 1)' }, { dir: 'RL', cls: 'ack', lab: 'ACK=100 (중복 2)' }, { dir: 'RL', cls: 'ack', lab: 'ACK=100 (중복 3)' }, { dir: 'LR', lab: 'Seq=100 재전송' }], 26)
      + '<div class="f">y > SendBase → SendBase = y<br>아니면 y 의 중복 +1, 3 이 되면 Seq y 재전송</div>', 'p.79~81');
}

function tfRenderConcept() {
  const chips = document.getElementById('tf-cchips'), body = document.getElementById('tf-cbody');
  if (!chips || !body) return;
  chips.innerHTML = TF_CONCEPT_TABS.map(([id, nm]) => `<button type="button" role="tab" aria-selected="${TF.cTab === id}" class="${TF.cTab === id ? 'on' : ''}" onclick="tfSetConceptTab('${id}')">${nm}</button>`).join('');
  let h = '';
  if (TF.cTab === 'cur') {
    h = `<div class="tf-csec-h"><span class="now">지금 탭</span>${TF_CONCEPT_TITLES[TF.view]}</div>${tfConceptCards(TF.view, true)}`;
  } else if (TF.cTab === 'all') {
    const order = [TF.view].concat(TF_VIEWS.map(v => v[0]).filter(id => id !== TF.view));
    h = order.map(id => `<div class="tf-csec-h">${id === TF.view ? '<span class="now">지금 탭</span>' : ''}${TF_CONCEPT_TITLES[id]}</div>${tfConceptCards(id, id === TF.view)}`).join('');
  } else {
    h = `<div class="tf-csec-h">${TF.cTab === TF.view ? '<span class="now">지금 탭</span>' : ''}${TF_CONCEPT_TITLES[TF.cTab]}</div>${tfConceptCards(TF.cTab, TF.cTab === TF.view)}`;
  }
  body.innerHTML = h;
  body.scrollTop = 0;
}
function tfSetConceptTab(t) { TF.cTab = t; tfRenderConcept(); }

function tfPlaceConceptWin() {
  const win = document.getElementById('tf-cwin'); if (!win) return;
  if (window.innerWidth <= 960.98) {
    win.style.left = ''; win.style.top = ''; win.style.width = ''; win.style.height = '';
    return;
  }
  const s = TF.opt.cwin;
  const maxW = Math.max(300, window.innerWidth - 24), maxH = Math.max(260, window.innerHeight - 24);
  const w = Math.max(300, Math.min(maxW, (s && isFinite(s.w) ? s.w : 440)));
  const h = Math.max(260, Math.min(maxH, (s && isFinite(s.h) ? s.h : 500)));
  const defX = Math.max(12, window.innerWidth - w - 24), defY = 64;
  const x = Math.max(0, Math.min(window.innerWidth - 100, (s && isFinite(s.x) ? s.x : defX)));
  const y = Math.max(0, Math.min(window.innerHeight - 48, (s && isFinite(s.y) ? s.y : defY)));
  win.style.width = w + 'px'; win.style.height = h + 'px';
  win.style.left = x + 'px'; win.style.top = y + 'px';
  if (s) win.classList.add('moved');
}
function tfSaveConceptRect(win) {
  const r = win.getBoundingClientRect();
  TF.opt.cwin = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
  tfSaveOpt();
}
function tfToggleConcept(force) {
  const next = typeof force === 'boolean' ? force : !TF.cOpen;
  TF.cOpen = next;
  const win = document.getElementById('tf-cwin'), bg = document.getElementById('tf-cbackdrop'), btn = document.getElementById('tf-cbtn');
  if (btn) { btn.classList.toggle('on', next); btn.setAttribute('aria-expanded', next ? 'true' : 'false'); }
  if (!win) return;
  win.hidden = !next;
  if (bg) bg.hidden = !next;
  if (next) {
    tfRenderConcept();
    tfPlaceConceptWin();
    if (window.innerWidth > 960.98) win.focus({ preventScroll: true });
  } else if (btn && window.innerWidth > 960.98) {
    btn.focus({ preventScroll: true });
  }
}
function tfBindConceptWin() {
  const win = document.getElementById('tf-cwin'), hd = document.getElementById('tf-chd'), rz = document.getElementById('tf-cresize');
  if (!win || !hd || !rz) return;
  // 키 격리: 도구 상자(` · Alt+1~6)는 통과시키고 나머지는 문제 화면으로 새지 않게 막음, Esc 로 닫기
  const isoKey = (e) => {
    if (e.isComposing) return;
    if (e.code === 'Backquote' && !e.ctrlKey && !e.altKey && !e.metaKey) return;
    if (/^Digit[1-6]$/.test(e.code) && e.altKey && !e.ctrlKey && !e.metaKey) return;
    if (e.type === 'keydown' && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tfToggleConcept(false); return; }
    e.stopPropagation();
  };
  win.addEventListener('keydown', isoKey);
  win.addEventListener('keyup', isoKey);
  win.addEventListener('keypress', isoKey);

  // 헤더 드래그 이동 (pointer capture)
  let drag = null;
  hd.addEventListener('pointerdown', (e) => {
    if (window.innerWidth <= 960.98 || e.button !== 0 || (e.target && e.target.closest && e.target.closest('button, input, a'))) return;
    const r = win.getBoundingClientRect();
    drag = { sx: e.clientX, sy: e.clientY, x: r.left, y: r.top };
    hd.setPointerCapture(e.pointerId);
    win.classList.add('dragging');
  });
  hd.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const x = Math.max(0, Math.min(window.innerWidth - 100, drag.x + e.clientX - drag.sx));
    const y = Math.max(0, Math.min(window.innerHeight - 48, drag.y + e.clientY - drag.sy));
    win.style.left = x + 'px'; win.style.top = y + 'px';
    win.classList.add('moved');
  });
  const endDrag = () => { if (!drag) return; drag = null; win.classList.remove('dragging'); tfSaveConceptRect(win); };
  hd.addEventListener('pointerup', endDrag);
  hd.addEventListener('pointercancel', endDrag);

  // 우측 하단 리사이즈 핸들 (pointer capture)
  let resz = null;
  rz.addEventListener('pointerdown', (e) => {
    if (window.innerWidth <= 960.98 || e.button !== 0) return;
    e.stopPropagation();
    const r = win.getBoundingClientRect();
    resz = { sx: e.clientX, sy: e.clientY, w: r.width, h: r.height, x: r.left, y: r.top };
    rz.setPointerCapture(e.pointerId);
  });
  rz.addEventListener('pointermove', (e) => {
    if (!resz) return;
    const nw = Math.max(300, Math.min(window.innerWidth - resz.x - 12, resz.w + e.clientX - resz.sx));
    const nh = Math.max(260, Math.min(window.innerHeight - resz.y - 12, resz.h + e.clientY - resz.sy));
    win.style.width = Math.round(nw) + 'px'; win.style.height = Math.round(nh) + 'px';
    win.classList.add('moved');
  });
  const endResz = () => { if (!resz) return; resz = null; tfSaveConceptRect(win); };
  rz.addEventListener('pointerup', endResz);
  rz.addEventListener('pointercancel', endResz);
}

registerPractice({
  id: 'tcpflow', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🔁', title: 'TCP 흐름 제어 · 연결 추적',
  desc: '수신 버퍼의 rwnd 와 WindowRange(2025 기출형), 송신 창, 순서 번호 · ACK, 3단계 맺기 · 4단계 끊기의 플래그와 상태, 지연 ACK · 빠른 재전송을 표로 채우며 연습합니다. 무작위 문제가 기본이며 난이도 조절 · 떠 있는 개념 창 · 2열 화면으로 한눈에 풀 수 있습니다',
  mount: tfMount,
  onEnter(e) {
    if (!TF || !TF.st || TF.cOpen) return;
    if (tfAllOk() || TF.st.revealed) { e.preventDefault(); tfGoNext(); tfFocusFirst(); }
  },
});
