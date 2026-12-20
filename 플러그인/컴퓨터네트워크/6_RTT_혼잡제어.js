// 6_RTT_혼잡제어.js — quiz_launcher 플러그인: TCP RTT 추정 · 재전송 타임아웃(RTO) · 혼잡 윈도우(cwnd) 계산 연습
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 tc / TC 접두어 (rt / RT 는 5_라우팅_테이블.js 가 쓴다).
//
// 수업 기준 (Chapter_3.ppt, 쪽 번호는 원천 md 와 같은 기준)
//   RTT  p.64 Karn: 재전송한 세그먼트의 ACK 로는 RTT 를 갱신하지 않는다
//        p.65~67 EstimatedRTT = (1−α)·Est + α·Sample (α = 0.125), DevRTT = (1−β)·Dev + β·|Sample − Est| (β = 0.25),
//                TimeoutInterval(RTO) = Est + 4·Dev
//        p.67 처음(RFC 2988): Est = 첫 Sample, Dev = Sample / 2, RTO = Est + 4·Dev
//        p.68~69 예제: 처음 RTO = 6.00 → 1.50 s → RTO 4.50 → 2.50 s → Est 1.625, Dev 0.78, RTO 4.74
//                (|Sample − Est| 에 "새로 구한" Est 1.625 를 쓴다 → 기본값. RFC 6298 순서(이전 Est)는 설정으로 고른다)
//        타임아웃 때 RTO 를 두 배로 늘리는 규칙(지수 백오프)은 수업 자료에 없어 넣지 않았다.
//   cwnd p.121~122 느린 시작: 처음 1 MSS, ACK 마다 +1 MSS → RTT 마다 2배
//        p.124 그래프(라운드 1~15, ssthresh 8, 8번째 라운드 3중복 ACK): Tahoe 1 2 4 8 9 10 11 12 | 1 2 4 6 7 8 9,
//               Reno … 12 | 6 7 8 … 12  → 느린 시작은 ssthresh 에서 멈춘다(4 → 6), Reno 3중복 다음 cwnd = ssthresh(+3 없음)
//        p.125~126 혼잡 회피: cwnd ≥ ssthresh, RTT 마다 +1 MSS
//        p.127~129 3중복 ACK: ssthresh = cwnd/2, cwnd = ssthresh (Reno) · 타임아웃: ssthresh = cwnd/2, cwnd = 1 MSS
//        p.123 Tahoe 는 타임아웃 · 3중복 ACK 모두 cwnd = 1 · p.131 FSM 은 cwnd = ssthresh + 3 (설정으로 고른다)
//        p.132 평균 처리율 ≈ (3/4)·W / RTT
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — tools/cn-calc.js 가 vm 에서 불러 참조 구현과 비교한다)
//   tcQ(x, mode)              소수 둘째 자리 처리. mode = 'class'(버림) | 'round'(반올림) | 'none'(그대로)
//   tcRtt(samples, o)         samples = [{ v, re }] (re = 재전송 → Karn 으로 제외)
//                             o = { alpha, beta, init: 'rfc' | 'given', rto0, est0, dev0, round, devOld }
//                             → { rto0, rows: [{ i, s, re, skip, first, estPrev, devPrev, rtoPrev, estRaw, diff, diffRef, devRaw, rtoRaw, est, dev, rto }], final }
//     반올림 규칙 — 'class'(수업 방식, 기본): EstimatedRTT 는 그대로 두고, DevRTT 와 RTO 만 소수 둘째 자리 아래를 버린다.
//       예제 p.69 의 1.625(Est 그대로) · 0.78(0.78125) · 4.74(1.625 + 4×0.78 = 4.745) 를 모두 맞추는 규칙은 이것뿐이다.
//       (둘째 자리 "반올림"이면 4.745 → 4.75, 반올림 없이 계산해도 1.625 + 4×0.78125 = 4.75)
//       'round': Est · Dev · RTO 모두 둘째 자리 반올림, 'none': 반올림 없음. 버림 · 반올림한 값을 다음 단계에 그대로 쓴다.
//   tcCwnd(o)                 o = { rounds, cwnd0, ssth0, variant: 'reno' | 'tahoe', events: [[라운드, 'dup3' | 'timeout']], plus3, cap, half }
//                             → { rows: [{ r, cwnd, ssth, phase: 'SS' | 'CA', ev, next, ssthNext }] }
//     사건은 그 라운드(cwnd 로 보낸 묶음)에서 손실을 알아챈 것으로 보고, 다음 라운드부터 반영한다.
//     cwnd = 1 에서 손실이 나도 ssthresh · cwnd 는 1 아래로 내리지 않는다(p.129 "CongWin will not drop below 1 MSS").
//     cap(기본 켬) = 느린 시작에서 2배가 ssthresh 를 넘으면 ssthresh 에서 멈춤. half = 'floor'(홀수면 내림, 기본) | 'exact'
//   tcTput(W, mss, rttMs)     평균 처리율 (3/4)·W·MSS / RTT → { Bps, bps }
//   tcParseSamples / tcParseEvents / tcParseNum / tcParseRounds   입력 해석 (실패 = null)
//   TC_EXAMPLES               수업 예제
// ════════════════════════════════════════════════════════
const TC_K = 4;
function tcSnap(x) { return Math.round(x * 1e9) / 1e9; }      // 부동소수 오차 정리 (4.745*100 = 474.4999… → 474.5)
function tcQ(x, mode) {
  if (mode === 'none') return tcSnap(x);
  const v = tcSnap(x * 100);
  return (mode === 'round' ? Math.round(v) : Math.floor(v)) / 100;
}
function tcEstQ(x, mode) { return mode === 'round' ? tcQ(x, 'round') : tcSnap(x); }

function tcRtt(samples, o) {
  const a = o.alpha, b = o.beta, m = o.round || 'class', rows = [];
  let est = null, dev = null, rto;
  if (o.init === 'given') { est = tcEstQ(o.est0, m); dev = tcQ(o.dev0, m); rto = tcQ(est + TC_K * dev, m); }
  else rto = o.rto0;
  const rto0 = rto;
  samples.forEach((x, i) => {
    const s = x.v, row = { i: i + 1, s, re: !!x.re, skip: false, first: false, estPrev: est, devPrev: dev, rtoPrev: rto };
    if (x.re) { Object.assign(row, { skip: true, est, dev, rto }); rows.push(row); return; }
    if (est === null) {
      row.first = true; row.devRaw = tcSnap(s / 2);
      est = tcEstQ(s, m); dev = tcQ(s / 2, m);
    } else {
      const e1 = tcSnap((1 - a) * est + a * s), eNew = tcEstQ(e1, m);
      const ref = o.devOld ? est : eNew, diff = tcSnap(Math.abs(s - ref)), d1 = tcSnap((1 - b) * dev + b * diff);
      Object.assign(row, { estRaw: e1, diff, diffRef: ref, devRaw: d1 });
      est = eNew; dev = tcQ(d1, m);
    }
    row.rtoRaw = tcSnap(est + TC_K * dev); rto = tcQ(row.rtoRaw, m);
    Object.assign(row, { est, dev, rto });
    rows.push(row);
  });
  return { rto0, rows, final: { est, dev, rto } };
}

function tcHalf(c, half) { return half === 'exact' ? c / 2 : Math.floor(c / 2); }
function tcCwnd(o) {
  const ev = {};
  (o.events || []).forEach(([r, t]) => { ev[r] = t; });
  let cwnd = o.cwnd0 || 1, ssth = o.ssth0;
  const rows = [];
  for (let r = 1; r <= o.rounds; r++) {
    const phase = cwnd < ssth ? 'SS' : 'CA', e = ev[r] || null;
    let next, ssthNext = ssth;
    if (e) {
      ssthNext = Math.max(1, tcHalf(cwnd, o.half));       // cwnd 는 1 MSS 아래로 내려가지 않는다(p.129) — ssthresh 도 1 이상으로 둔다
      next = e === 'timeout' || o.variant === 'tahoe' ? 1 : ssthNext + (o.plus3 ? 3 : 0);
    } else if (phase === 'SS') next = o.cap === false ? cwnd * 2 : Math.min(cwnd * 2, ssth);
    else next = cwnd + 1;
    rows.push({ r, cwnd, ssth, phase, ev: e, next, ssthNext });
    cwnd = next; ssth = ssthNext;
  }
  return { rows };
}
function tcTput(W, mss, rttMs) { const Bps = 0.75 * W * mss / (rttMs / 1000); return { Bps: tcSnap(Bps), bps: tcSnap(Bps * 8) }; }

// 입력 해석
function tcParseNum(s) {
  const t = String(s == null ? '' : s).trim().replace(/,/g, '').replace(/\s*(초|sec|s)$/i, '');
  return /^\d+(\.\d+)?$|^\.\d+$/.test(t) ? Number(t) : null;
}
// "1.5, 2.5, 2.0*" — 뒤에 * · r · 재 · (재전송) 을 붙이면 재전송 세그먼트
function tcParseSamples(s) {
  const toks = String(s == null ? '' : s).split(/[,\s]+/).filter(Boolean);
  if (!toks.length) return null;
  const out = [];
  for (const t of toks) {
    const m = t.match(/^(\d+(?:\.\d+)?|\.\d+)(\*|r|R|재|\(재\)|\(재전송\)|재전송)?$/);
    if (!m || Number(m[1]) <= 0) return null;
    out.push({ v: Number(m[1]), re: !!m[2] });
  }
  return out;
}
// "8:3중복, 14:타임아웃" · "8 dup 14 t" · "8d 14t"
function tcParseEvents(s) {
  const t = String(s == null ? '' : s).trim();
  if (!t) return [];
  const out = [], re = /(\d+)\s*[:=]?\s*(3\s*중복|3\s*dup(?:\s*ack)?|중복|dup(?:\s*ack)?|d|타임아웃|timeout|to|t)/gi;
  let m;
  while ((m = re.exec(t))) out.push([Number(m[1]), /^(t|to|timeout|타임아웃)$/i.test(m[2]) ? 'timeout' : 'dup3']);
  if (!out.length) return null;
  const leftover = t.replace(re, '').replace(/[\s,;·]/g, '');
  if (leftover) return null;
  const seen = new Set();
  for (const [r] of out) { if (r < 1 || seen.has(r)) return null; seen.add(r); }
  return out.sort((x, y) => x[0] - y[0]);
}
// "1-4, 9-11" · "1,2,3,4" · "1~4" → 정렬된 라운드 번호 배열
function tcParseRounds(s) {
  const t = String(s == null ? '' : s).trim();
  if (!t) return [];
  if (/^(없음|x|-)$/i.test(t)) return [];
  const out = new Set();
  for (const part of t.split(/[,\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:[-~](\d+))?$/);
    if (!m) return null;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (b < a) return null;
    for (let i = a; i <= b; i++) out.add(i);
  }
  return [...out].sort((x, y) => x - y);
}

const TC_EXAMPLES = {
  rtt: { samples: [{ v: 1.5, re: false }, { v: 2.5, re: false }], alpha: 0.125, beta: 0.25, init: 'rfc', rto0: 6 },
  cwnd: { rounds: 15, cwnd0: 1, ssth0: 8, events: [[8, 'dup3']] },
};

// ════════════════════════════════════════════════════════
//  표시 도우미
// ════════════════════════════════════════════════════════
function tcFmt(x) {
  if (x == null) return '—';
  let s = String(Number(Number(x).toFixed(6)));
  const d = s.includes('.') ? s.split('.')[1].length : 0;
  if (d < 2) s = Number(x).toFixed(2);
  return s;
}
function tcFmtPlain(x) { return x == null ? '—' : String(Number(Number(x).toFixed(6))); }
function tcRangeStr(list) {
  if (!list.length) return '없음';
  const out = []; let a = list[0], b = list[0];
  for (let i = 1; i <= list.length; i++) {
    if (list[i] === b + 1) { b = list[i]; continue; }
    out.push(a === b ? String(a) : `${a}~${b}`); a = b = list[i];
  }
  return out.join(', ');
}
const TC_ROUND_NAME = { class: '수업 방식 (Est 그대로, Dev · RTO 둘째 자리 버림)', round: '모두 둘째 자리 반올림', none: '반올림 없음' };
const TC_ROUND_WORD = { class: '버림', round: '반올림', none: '' };
const TC_EV_NAME = { dup3: '3중복 ACK', timeout: '타임아웃' };
const TC_VAR_NAME = { reno: 'TCP Reno', tahoe: 'TCP Tahoe' };
function tcQNote(raw, val, mode) { return mode === 'none' || Math.abs(raw - val) < 1e-9 ? '' : ` → <b>${tcFmt(val)}</b> <small>(${TC_ROUND_WORD[mode]})</small>`; }

// RTT 한 줄 풀이 (HTML)
function tcRttRowExplain(row, o) {
  const m = o.round || 'class', a = o.alpha, b = o.beta;
  if (row.skip) return `재전송한 세그먼트 → <b>Karn 알고리즘</b>으로 측정에서 뺍니다. Est · Dev · RTO 그대로`;
  if (row.first) {
    const e = m === 'round' ? tcQNote(row.s, row.est, m) : '';
    return `첫 측정(RFC 2988): EstimatedRTT = ${tcFmt(row.s)}${e} · DevRTT = ${tcFmt(row.s)} / 2 = ${tcFmtPlain(row.devRaw)}${tcQNote(row.devRaw, row.dev, m)}<br>`
      + `RTO = ${tcFmt(row.est)} + 4 × ${tcFmt(row.dev)} = ${tcFmtPlain(row.rtoRaw)}${tcQNote(row.rtoRaw, row.rto, m)}`;
  }
  return `EstimatedRTT = ${tcFmtPlain(1 - a)} × ${tcFmt(row.estPrev)} + ${tcFmtPlain(a)} × ${tcFmt(row.s)} = ${tcFmtPlain(row.estRaw)}${m === 'round' ? tcQNote(row.estRaw, row.est, m) : ''}<br>`
    + `DevRTT = ${tcFmtPlain(1 - b)} × ${tcFmt(row.devPrev)} + ${tcFmtPlain(b)} × |${tcFmt(row.s)} − ${tcFmt(row.diffRef)}| = ${tcFmtPlain(row.devRaw)}${tcQNote(row.devRaw, row.dev, m)}`
    + ` <small>(${o.devOld ? '이전' : '새로 구한'} EstimatedRTT 사용)</small><br>`
    + `RTO = ${tcFmt(row.est)} + 4 × ${tcFmt(row.dev)} = ${tcFmtPlain(row.rtoRaw)}${tcQNote(row.rtoRaw, row.rto, m)}`;
}
function tcCwndRowExplain(row, o) {
  if (row.ev) {
    const h = `${tcFmtPlain(row.cwnd)} / 2${o.half === 'exact' || row.cwnd % 2 === 0 ? '' : ' (내림)'} = ${tcFmtPlain(row.ssthNext)}`;
    if (row.ev === 'timeout') return `<b>타임아웃</b> → ssthresh = ${h}, cwnd = 1 (느린 시작)`;
    if (o.variant === 'tahoe') return `<b>3중복 ACK (Tahoe)</b> → ssthresh = ${h}, cwnd = 1 (느린 시작)`;
    return `<b>3중복 ACK (Reno)</b> → ssthresh = ${h}, cwnd = ssthresh${o.plus3 ? ' + 3' : ''} = ${tcFmtPlain(row.next)} (혼잡 회피)`;
  }
  if (row.phase === 'SS') {
    if (o.cap !== false && row.cwnd * 2 > row.ssth) return `느린 시작: ${tcFmtPlain(row.cwnd)} × 2 = ${tcFmtPlain(row.cwnd * 2)} &gt; ssthresh → <b>${tcFmtPlain(row.next)}</b>에서 멈춤`;
    return `느린 시작: ${tcFmtPlain(row.cwnd)} × 2 = ${tcFmtPlain(row.next)}`;
  }
  return `혼잡 회피: ${tcFmtPlain(row.cwnd)} + 1 = ${tcFmtPlain(row.next)}`;
}

// cwnd 그래프 (SVG). series = [{ name, res: tcCwnd 결과, color, dash }]
function tcChart(series, rounds) {
  const W = 680, H = 280, L = 40, R = 16, T = 16, B = 34;
  let ymax = 4;
  series.forEach(s => s.res.rows.forEach(r => { ymax = Math.max(ymax, r.cwnd, r.ssth < 1e6 ? r.ssth : 0); }));
  ymax = Math.ceil((ymax + 1) / 2) * 2;
  const x = r => L + (W - L - R) * r / (rounds + 1), y = v => T + (H - T - B) * (1 - v / ymax);
  const step = ymax <= 16 ? 2 : ymax <= 40 ? 4 : 8;
  let g = '';
  for (let v = 0; v <= ymax; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="tc-grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="tc-ax">${v}</text>`;
  for (let r = 1; r <= rounds; r++) g += `<text x="${x(r)}" y="${H - B + 16}" text-anchor="middle" class="tc-ax">${r}</text>`;
  g += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle" class="tc-ax">전송 라운드</text>`;
  series.forEach((s, k) => {
    // ssthresh 계단선 (첫 계열만, 계열마다 다르면 각자)
    if (k === 0 || series.some(t => t !== s && t.res.rows.some((r, i) => r.ssth !== s.res.rows[i].ssth))) {
      let d = '';
      s.res.rows.forEach((r, i) => { if (r.ssth > ymax) return; d += `${d ? 'L' : 'M'}${x(r.r) - (i ? (x(1) - x(0)) / 2 : 0)} ${y(r.ssth)} L${x(r.r) + (x(1) - x(0)) / 2} ${y(r.ssth)} `; });
      if (d) g += `<path d="${d}" class="tc-ssth" style="stroke:${s.color}"/>`;
    }
    g += `<polyline points="${s.res.rows.map(r => `${x(r.r)},${y(r.cwnd)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.5" ${s.dash ? 'stroke-dasharray="6 4"' : ''}/>`;
    s.res.rows.forEach(r => {
      g += `<circle cx="${x(r.r)}" cy="${y(r.cwnd)}" r="${r.ev ? 5.5 : 4}" fill="${r.phase === 'SS' ? 'var(--card)' : s.color}" stroke="${r.ev ? 'var(--bad)' : s.color}" stroke-width="${r.ev ? 3 : 2}"><title>${s.name} ${r.r}라운드: cwnd ${tcFmtPlain(r.cwnd)}, ssthresh ${tcFmtPlain(r.ssth)}${r.ev ? ' · ' + TC_EV_NAME[r.ev] : ''}</title></circle>`;
      if (r.ev && k === 0) g += `<text x="${x(r.r)}" y="${y(r.cwnd) - 10}" text-anchor="middle" class="tc-evl">${TC_EV_NAME[r.ev]}</text>`;
    });
  });
  const legend = series.map(s => `<span><i style="background:${s.color}${s.dash ? ';opacity:.6' : ''}"></i>${escHtml(s.name)}</span>`).join('')
    + '<span><i class="o"></i>느린 시작</span><span><i></i>혼잡 회피</span><span><i class="d"></i>ssthresh</span>';
  return `<div class="tc-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="라운드별 cwnd 그래프">${g}</svg><div class="tc-legend">${legend}</div></div>`;
}

// ════════════════════════════════════════════════════════
//  무작위 문제
// ════════════════════════════════════════════════════════
function tcPick(a) { return a[prRand(0, a.length - 1)]; }
function tcRandSample() { return tcPick([0.25, 0.1, 0.5]) === 0.1 ? prRand(5, 35) / 10 : prRand(2, 14) / 4; }
// RTT 문제 하나: 측정 3~4개, 가끔 재전송 하나, 가끔 초깃값을 줌
function tcNewRttCase() {
  const given = Math.random() < 0.3, n = prRand(3, 4), samples = [];
  for (let i = 0; i < n; i++) samples.push({ v: tcRandSample(), re: false });
  if (Math.random() < 0.4) samples[prRand(given ? 0 : 1, n - 1)].re = true;
  const o = { alpha: 0.125, beta: 0.25, init: given ? 'given' : 'rfc', rto0: tcPick([6, 3, 1]) };
  if (given) { o.est0 = prRand(4, 12) / 4; o.dev0 = prRand(2, 10) / 20; }
  return { samples, o };
}
// cwnd 문제 하나: 라운드 12~18, ssthresh 처음 값, 사건 1~2개 (cwnd ≥ 4 인 라운드)
function tcNewCwndCase(variant) {
  for (let tries = 0; tries < 50; tries++) {
    const rounds = prRand(12, 18), ssth0 = tcPick([4, 6, 8, 8, 10, 12, 16]), v = variant || tcPick(['reno', 'tahoe']);
    const nEv = prRand(1, 2), events = [];
    let r = prRand(4, 9);
    for (let k = 0; k < nEv && r <= rounds - 3; k++) {
      events.push([r, Math.random() < 0.6 ? 'dup3' : 'timeout']);
      r += prRand(3, 6);
    }
    const o = { rounds, cwnd0: 1, ssth0, variant: v, events, plus3: TC ? TC.opt.plus3 : false, cap: TC ? TC.opt.cap : true, half: TC ? TC.opt.half : 'floor' };
    const res = tcCwnd(o);
    if (events.some(([er]) => res.rows[er - 1].cwnd < 4)) continue;
    return { o, res };
  }
  const o = Object.assign({}, TC_EXAMPLES.cwnd, { variant: variant || 'reno', plus3: false, cap: true, half: 'floor' });
  return { o, res: tcCwnd(o) };
}
function tcCwndSetup(o) {
  const ev = o.events.map(([r, t]) => `${r}번째 라운드에 <b>${TC_EV_NAME[t]}</b>`).join(', ');
  return `<b>${TC_VAR_NAME[o.variant]}</b>, 처음 cwnd = ${o.cwnd0} MSS, 처음 ssthresh = ${o.ssth0} MSS. ${ev || '손실 없음'}.`;
}
function tcRttSetup(c) {
  const s = c.samples.map((x, i) => `${i + 1}번 ${tcFmt(x.v)}s${x.re ? ' <b>(재전송)</b>' : ''}`).join(', ');
  const init = c.o.init === 'given' ? `처음 EstimatedRTT = ${tcFmt(c.o.est0)}s, DevRTT = ${tcFmt(c.o.dev0)}s` : `처음 RTO = ${tcFmt(c.o.rto0)}s, 첫 측정으로 RFC 2988 초기화`;
  return `${init}. α = ${c.o.alpha}, β = ${c.o.beta}. SampleRTT: ${s}`;
}
// 채점: 2자리 기준 ±0.005, 끝자리 하나 차이(±0.01)는 맞음으로 치되 표시
function tcNumMark(v, ans) {
  const x = tcParseNum(v);
  if (x == null) return 0;
  const d = Math.abs(x - ans);
  return d <= 0.005 + 1e-9 ? 2 : d <= 0.01 + 1e-9 ? 1 : 0;
}
function tcExactCheck(ans) { return v => { const x = tcParseNum(v); return x != null && Math.abs(x - ans) < 1e-9; }; }
function tcRelCheck(ans, rel) { return v => { const x = tcParseNum(v); return x != null && Math.abs(x - ans) <= Math.abs(ans) * rel + 1e-9; }; }
function tcDecCheck(ans) { return v => tcNumMark(v, ans) > 0; }

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let TC = null;
const TC_VIEWS = [['rtt', '⏱️ RTT · RTO 단계별 계산'], ['cwnd', '📈 cwnd 단계별 계산'], ['rttp', '✏️ RTT 연습'], ['cwndp', '✏️ cwnd 연습'], ['exam', '📝 실전 세트']];
const TC_CSS = `
  .tc-in { width: 92px; font-family: var(--mono); }
  .tc-in.wide { width: 100%; max-width: 420px; text-align: left; }
  .tc-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .tc-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .tc-given { font-size: 15px; line-height: 1.8; margin: 0 0 12px; }
  .tc-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .tc-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .tc-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .tc-tbl td.l, .tc-tbl th.l, .tc-tbl td.fx { text-align: left; }
  .tc-tbl th { white-space: nowrap; }
  .tc-tag { white-space: nowrap; }
  .tc-tbl td.fx { font-family: var(--sans); font-size: 12.5px; color: var(--sub); line-height: 1.7; min-width: 300px; }
  .tc-tbl td.fx b { color: var(--ink); }
  .tc-tbl tr.skip td { color: var(--faint); }
  .tc-tbl tr.ev td { background: var(--bad-bg); }
  .tc-tbl td.v { font-weight: 600; }
  .tc-tag { display: inline-block; font-family: var(--sans); font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 6px; background: var(--wait-bg); color: var(--wait-ink); }
  .tc-tag.ss { background: var(--card); border: 1px solid var(--off-line); }
  .tc-tag.ca { background: var(--ink); color: var(--band-ink); }
  .tc-tag.ev { background: var(--bad); color: #fff; }
  .tc-tag.re { background: var(--wait-bg); color: var(--bad-tag); }
  .tc-chart { margin: 8px 0 4px; max-width: 720px; }
  .tc-chart svg { width: 100%; height: auto; display: block; }
  .tc-grid { stroke: var(--line); stroke-width: 1; }
  .tc-ax { font-family: var(--mono); font-size: 11px; fill: var(--sub); }
  .tc-evl { font-size: 11px; font-weight: 700; fill: var(--bad); }
  .tc-ssth { fill: none; stroke-width: 1.5; stroke-dasharray: 5 4; opacity: .55; }
  .tc-legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 12px; color: var(--sub); margin-top: 4px; }
  .tc-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px; vertical-align: -1px; background: var(--ink); }
  .tc-legend i.o { background: var(--card); border: 2px solid var(--ink); box-sizing: border-box; }
  .tc-legend i.d { width: 16px; height: 0; border-radius: 0; border-top: 2px dashed var(--sub); background: none; vertical-align: 3px; }
  .tc-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  .tc-near { color: var(--wait-ink); font-size: 11px; }
  .tc-q { border-top: 1px solid var(--line); padding: 14px 0 6px; font-size: 14px; line-height: 1.75; }
  .tc-q:first-of-type { border-top: none; padding-top: 0; }
  .tc-qn { font-family: var(--mono); font-weight: 600; color: var(--sub); margin-right: 6px; }
  .tc-mark { font-weight: 800; margin-left: 6px; }
  .tc-exp { background: var(--bg); border-radius: 12px; padding: 8px 12px; margin-top: 8px; font-size: 13px; line-height: 1.7; }
  .tc-ch { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
  .tc-ch button { border: 1px solid var(--off-line); background: var(--card); border-radius: 10px; padding: 7px 12px; font: inherit; font-size: 13px; cursor: pointer; }
  .tc-ch button.sel { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  .tc-ch button.ok { border-color: var(--hl); background: var(--hl); }
  .tc-ch button.ng { border-color: var(--bad-bg); background: var(--bad-bg); }
  .tc-ch button:disabled { cursor: default; }
`;
function tcLoadOpt() {
  const def = { round: 'class', devOld: false, plus3: false, cap: true, half: 'floor' };
  try {
    const o = JSON.parse(localStorage.getItem('tcOpt') || 'null');
    if (o && TC_ROUND_NAME[o.round]) return { round: o.round, devOld: !!o.devOld, plus3: !!o.plus3, cap: o.cap !== false, half: o.half === 'exact' ? 'exact' : 'floor' };
  } catch (e) { /* 저장소 없음 */ }
  return def;
}
function tcMount(root) {
  TC = {
    view: 'rtt', opt: tcLoadOpt(), st: null,
    cin: {
      rtt: { text: '1.5, 2.5', alpha: '0.125', beta: '0.25', init: 'rfc', rto0: '6', est0: '1', dev0: '0.5' },
      cwnd: { rounds: '15', cwnd0: '1', ssth0: '8', variant: 'both', events: '8:3중복', W: '20', mss: '1500', rtt: '100' },
    },
  };
  root.innerHTML = `<style>${TC_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="tc-views"></div>
      <div class="tc-opts" id="tc-opts"></div>
      <div class="pr-sub" style="margin-top:10px">시간은 초 단위, cwnd · ssthresh 는 MSS(세그먼트) 단위입니다. 입력칸에서 Enter = 채점(실전 세트는 다음 칸).
        설정은 브라우저에 기억합니다. 기본값은 모두 수업 슬라이드(Chapter 3 p.64~69, p.121~132)를 따릅니다.</div>
    </div>
    <div id="tc-main"></div>`;
  tcSetView('rtt');
}
function tcSaveOpt() { try { localStorage.setItem('tcOpt', JSON.stringify(TC.opt)); } catch (e) { /* 무시 */ } }
function tcSetOpt(k, v) { TC.opt[k] = v; tcSaveOpt(); tcRenderOpts(); if (TC.view === 'rtt' || TC.view === 'cwnd') tcRender(); else tcNext(); }
function tcSeg(k, pairs) {
  return `<div class="pr-seg">${pairs.map(([v, nm]) => `<button class="${TC.opt[k] === v ? 'active' : ''}" onclick='tcSetOpt(${JSON.stringify(k)}, ${JSON.stringify(v)})'>${nm}</button>`).join('')}</div>`;
}
function tcRenderOpts() {
  const v = TC.view, rtt = v === 'rtt' || v === 'rttp' || v === 'exam', cw = v === 'cwnd' || v === 'cwndp' || v === 'exam';
  let h = '';
  if (rtt) {
    h += `<span class="k">자릿수</span>${tcSeg('round', [['class', '수업 방식 (Dev · RTO 버림)'], ['round', '모두 반올림'], ['none', '반올림 없음']])}`;
    h += `<span class="k">DevRTT 의 |Sample − Est|</span>${tcSeg('devOld', [[false, '새 EstimatedRTT (수업 예제 p.69)'], [true, '이전 EstimatedRTT (RFC 6298 순서)']])}`;
  }
  if (cw) {
    h += `<span class="k">Reno 3중복 뒤 cwnd</span>${tcSeg('plus3', [[false, 'ssthresh (그래프 p.124 · 표 p.129)'], [true, 'ssthresh + 3 (FSM p.131)']])}`;
    h += `<span class="k">느린 시작이 ssthresh 를 넘으면</span>${tcSeg('cap', [[true, 'ssthresh 에서 멈춤 (그래프 p.124)'], [false, '그대로 2배']])}`;
    h += `<span class="k">ssthresh = cwnd / 2 가 홀수면</span>${tcSeg('half', [['floor', '내림'], ['exact', '소수 그대로 (예: 4.5)']])}`;
  }
  document.getElementById('tc-opts').innerHTML = h;
}
function tcSetView(v) {
  TC.view = v;
  document.getElementById('tc-views').innerHTML = TC_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="tcSetView('${id}')">${nm}</button>`).join('');
  tcRenderOpts();
  tcNext();
}
function tcMain() { return document.getElementById('tc-main'); }
function tcMode() { return TC_MODES[TC.view]; }
function tcNext() { tcMode().make(); tcRender(); }
function tcExample() { tcMode().make(true); tcRender(); }
function tcRender() { tcMode().render(); }
function tcCheck() { tcMode().check(); tcRender(); }
function tcReveal() { tcMode().reveal(); tcRender(); }
function tcKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  if (TC.view !== 'exam') { tcCheck(); return; }
  const ins = [...tcMain().querySelectorAll('input.tc-in')], k = ins.indexOf(e.target);
  if (k >= 0 && k + 1 < ins.length) ins[k + 1].focus();
}
function tcRttOpt(o) { return Object.assign({}, o, { round: TC.opt.round, devOld: TC.opt.devOld }); }
function tcCwOpt(o) { return Object.assign({}, o, { plus3: TC.opt.plus3, cap: TC.opt.cap, half: TC.opt.half }); }

// 입력칸 (값은 TC.st.vals[key], 채점 표시는 TC.st.marks[key] = 0 틀림 · 1 끝자리 차이 · 2 맞음)
function tcInput(key, cls, ph) {
  const S = TC.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num tc-in${cls ? ' ' + cls : ''}${mk}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" inputmode="decimal"
    oninput="TC.st.vals['${key}'] = this.value" onkeydown="tcKey(event)">${S.marks && S.marks[key] === 1 ? '<span class="tc-near"> ≈ 끝자리 차이</span>' : ''}`;
}
function tcActions() {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="tcCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="tcReveal()">👀 정답 보기</button>
    <button class="pr-btn" onclick="tcNext()">다음 문제 →</button>
    <button class="pr-btn ghost" onclick="tcExample()">📄 수업 예제</button></div>`;
}
function tcSummary(ok, all) {
  return `<div class="pr-result ${ok === all ? 'good' : 'bad'}"><b>${ok === all ? '🎉 모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${all} 정답${ok === all ? '' : ' · 빨간 칸을 다시 확인하세요.'}</div>`;
}
// 칸 목록 [key, 정답 표시, mark(v) → 0|1|2]
function tcFormCheck(F) { const S = TC.st; S.marks = {}; F.forEach(([k, , c]) => { S.marks[k] = c(S.vals[k]); }); }
function tcFormReveal(F) { const S = TC.st; S.revealed = true; S.marks = null; F.forEach(([k, a]) => { S.vals[k] = a; }); }
function tcFormSummary(F) { const S = TC.st; return S.marks ? tcSummary(F.filter(f => S.marks[f[0]]).length, F.length) : ''; }

// ── 1. RTT 단계별 계산 ──
function tcCalcSet(grp, k, v, full) { TC.cin[grp][k] = v; if (full) tcRender(); else (grp === 'rtt' ? tcRenderRttOut : tcRenderCwndOut)(); }
function tcCalcIn(grp, k, cls, ph) {
  return `<input class="pr-num tc-in${cls ? ' ' + cls : ''}" value="${escHtml(TC.cin[grp][k])}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" oninput="tcCalcSet('${grp}', '${k}', this.value)">`;
}
function tcRttExampleLoad() { Object.assign(TC.cin.rtt, { text: '1.5, 2.5', alpha: '0.125', beta: '0.25', init: 'rfc', rto0: '6' }); tcRender(); }
function tcRttRandomLoad() {
  const c = tcNewRttCase();
  Object.assign(TC.cin.rtt, { text: c.samples.map(x => tcFmtPlain(x.v) + (x.re ? '*' : '')).join(', '), init: c.o.init, rto0: String(c.o.rto0), est0: String(c.o.est0 || 1), dev0: String(c.o.dev0 || 0.5) });
  tcRender();
}
function tcRenderRtt() {
  const C = TC.cin.rtt;
  tcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">⏱️ RTT · RTO 단계별 계산</h3>
    <div class="pr-row">
      <label class="pr-f" style="flex:1;min-width:240px">SampleRTT (초, 쉼표로 구분 · 재전송은 뒤에 *)${tcCalcIn('rtt', 'text', 'wide', '예: 1.5, 2.5, 2.0*')}</label>
      <label class="pr-f">α${tcCalcIn('rtt', 'alpha')}</label>
      <label class="pr-f">β${tcCalcIn('rtt', 'beta')}</label>
    </div>
    <div class="pr-row" style="align-items:center">
      <div class="pr-seg">${[['rfc', '첫 측정으로 초기화 (RFC 2988, p.67)'], ['given', '초깃값 직접 입력']].map(([v, nm]) => `<button class="${C.init === v ? 'active' : ''}" onclick="tcCalcSet('rtt', 'init', '${v}', true)">${nm}</button>`).join('')}</div>
    </div>
    <div class="pr-row">
      ${C.init === 'rfc' ? `<label class="pr-f">처음 RTO (측정 전)${tcCalcIn('rtt', 'rto0')}</label>` : `<label class="pr-f">처음 EstimatedRTT${tcCalcIn('rtt', 'est0')}</label><label class="pr-f">처음 DevRTT${tcCalcIn('rtt', 'dev0')}</label>`}
    </div>
    <div class="pr-actions" style="margin-top:4px">
      <button class="pr-btn ghost" onclick="tcRttExampleLoad()">📄 수업 예제 (p.68~69)</button>
      <button class="pr-btn ghost" onclick="tcRttRandomLoad()">🎲 무작위 값</button></div>
    <div id="tc-out"></div></div>`;
  tcRenderRttOut();
}
function tcRttCalcInput() {
  const C = TC.cin.rtt, samples = tcParseSamples(C.text), alpha = tcParseNum(C.alpha), beta = tcParseNum(C.beta);
  if (!samples) return 'SampleRTT 를 숫자로 적어 주세요 (예: 1.5, 2.5, 2.0*).';
  if (alpha == null || alpha <= 0 || alpha >= 1 || beta == null || beta <= 0 || beta >= 1) return 'α · β 는 0 과 1 사이 수여야 합니다.';
  const o = tcRttOpt({ alpha, beta, init: C.init });
  if (C.init === 'rfc') { o.rto0 = tcParseNum(C.rto0); if (o.rto0 == null) return '처음 RTO 를 적어 주세요.'; }
  else { o.est0 = tcParseNum(C.est0); o.dev0 = tcParseNum(C.dev0); if (o.est0 == null || o.dev0 == null) return '처음 EstimatedRTT · DevRTT 를 적어 주세요.'; }
  return { samples, o };
}
function tcRttTable(res, o, inputs) {
  const head = `<tr><th>#</th><th>SampleRTT</th><th>EstimatedRTT</th><th>DevRTT</th><th>RTO</th>${inputs ? '' : '<th class="l">계산</th>'}</tr>`;
  const first = `<tr><td>처음</td><td>—</td><td>${o.init === 'given' ? tcFmt(res.rows.length ? (res.rows[0].estPrev) : o.est0) : '—'}</td><td>${o.init === 'given' ? tcFmt(res.rows.length ? res.rows[0].devPrev : o.dev0) : '—'}</td><td class="v">${tcFmt(res.rto0)}</td>${inputs ? '' : `<td class="fx">${o.init === 'given' ? `RTO = ${tcFmt(res.rows[0] ? res.rows[0].estPrev : o.est0)} + 4 × ${tcFmt(res.rows[0] ? res.rows[0].devPrev : o.dev0)}` : '측정 전 처음 RTO (수업 예제 6.00)'}</td>`}</tr>`;
  const body = res.rows.map((r, k) => {
    const lab = `${r.i}${r.re ? ' <span class="tc-tag re">재전송</span>' : ''}`;
    if (inputs) {
      if (r.skip) return `<tr class="skip"><td>${lab}</td><td>${tcFmt(r.s)}</td><td colspan="3">Karn 알고리즘 — 측정에서 뺌 (그대로)</td></tr>`;
      return `<tr><td>${lab}</td><td>${tcFmt(r.s)}</td><td>${tcInput('e' + k)}</td><td>${tcInput('d' + k)}</td><td>${tcInput('o' + k)}</td></tr>`;
    }
    return `<tr class="${r.skip ? 'skip' : ''}"><td>${lab}</td><td>${tcFmt(r.s)}</td><td class="v">${tcFmt(r.est)}</td><td class="v">${tcFmt(r.dev)}</td><td class="v">${tcFmt(r.rto)}</td><td class="fx">${tcRttRowExplain(r, o)}</td></tr>`;
  }).join('');
  return `<div class="pr-tablewrap"><table class="pr-table tc-tbl">${head}${first}${body}</table></div>`;
}
function tcRenderRttOut() {
  const el = document.getElementById('tc-out');
  if (!el) return;
  const inp = tcRttCalcInput();
  if (typeof inp === 'string') { el.innerHTML = `<div class="pr-result bad">${escHtml(inp)}</div>`; return; }
  const res = tcRtt(inp.samples, inp.o);
  const alt = ['class', 'round', 'none'].filter(m => m !== inp.o.round).map(m => `${TC_ROUND_NAME[m]}: ${tcFmt(tcRtt(inp.samples, Object.assign({}, inp.o, { round: m })).final.rto)}`).join(' · ');
  el.innerHTML = `${tcRttTable(res, inp.o, false)}
    <div class="pr-answer"><b>마지막 RTO = ${tcFmt(res.final.rto)}s</b> <small>(${TC_ROUND_NAME[inp.o.round]})</small>
      <div class="tc-note">다른 자릿수 규칙이면 ${alt}.<br>
      수업 예제(p.69)는 EstimatedRTT 1.625 를 그대로 두고 DevRTT 0.78125 → 0.78, RTO 1.625 + 4 × 0.78 = 4.745 → <b>4.74</b> 로 적었습니다(둘째 자리 아래 버림).
      ${inp.samples.some(x => x.re) ? '<br>재전송 표시(*)가 붙은 측정은 Karn 알고리즘(p.64)으로 빼고 값을 그대로 둡니다.' : ''}</div></div>`;
}

// ── 2. cwnd 단계별 계산 ──
function tcCwExampleLoad() { Object.assign(TC.cin.cwnd, { rounds: '15', cwnd0: '1', ssth0: '8', variant: 'both', events: '8:3중복' }); tcRender(); }
function tcCwRandomLoad() {
  const c = tcNewCwndCase();
  Object.assign(TC.cin.cwnd, { rounds: String(c.o.rounds), cwnd0: '1', ssth0: String(c.o.ssth0), variant: c.o.variant, events: c.o.events.map(([r, t]) => `${r}:${t === 'dup3' ? '3중복' : '타임아웃'}`).join(', ') });
  tcRender();
}
function tcRenderCwnd() {
  const C = TC.cin.cwnd;
  tcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">📈 혼잡 윈도우 단계별 계산</h3>
    <div class="pr-row">
      <label class="pr-f">라운드 수${tcCalcIn('cwnd', 'rounds')}</label>
      <label class="pr-f">처음 cwnd${tcCalcIn('cwnd', 'cwnd0')}</label>
      <label class="pr-f">처음 ssthresh${tcCalcIn('cwnd', 'ssth0')}</label>
      <label class="pr-f" style="flex:1;min-width:240px">손실 사건 (라운드:종류)${tcCalcIn('cwnd', 'events', 'wide', '예: 8:3중복, 14:타임아웃')}</label>
    </div>
    <div class="pr-row" style="align-items:center">
      <div class="pr-seg">${[['reno', 'TCP Reno'], ['tahoe', 'TCP Tahoe'], ['both', '둘 다 비교']].map(([v, nm]) => `<button class="${C.variant === v ? 'active' : ''}" onclick="tcCalcSet('cwnd', 'variant', '${v}', true)">${nm}</button>`).join('')}</div>
    </div>
    <div class="pr-actions" style="margin-top:4px">
      <button class="pr-btn ghost" onclick="tcCwExampleLoad()">📄 수업 예제 (p.124 그래프)</button>
      <button class="pr-btn ghost" onclick="tcCwRandomLoad()">🎲 무작위 값</button></div>
    <div id="tc-out"></div></div>
    <div class="pr-card">
      <h3 class="pr-h">📊 평균 처리율 (p.132)</h3>
      <div class="pr-row">
        <label class="pr-f">W (손실 때 윈도우, MSS 수)${tcCalcIn('cwnd', 'W')}</label>
        <label class="pr-f">MSS (바이트)${tcCalcIn('cwnd', 'mss')}</label>
        <label class="pr-f">RTT (ms)${tcCalcIn('cwnd', 'rtt')}</label>
      </div>
      <div id="tc-tput"></div></div>`;
  tcRenderCwndOut();
}
function tcCwCalcInput() {
  const C = TC.cin.cwnd, rounds = tcParseNum(C.rounds), cwnd0 = tcParseNum(C.cwnd0), ssth0 = tcParseNum(C.ssth0), events = tcParseEvents(C.events);
  if (rounds == null || !Number.isInteger(rounds) || rounds < 1 || rounds > 60) return '라운드 수는 1 ~ 60 정수입니다.';
  if (cwnd0 == null || cwnd0 <= 0 || ssth0 == null || ssth0 <= 0) return '처음 cwnd · ssthresh 를 적어 주세요.';
  if (!events) return '손실 사건은 "8:3중복, 14:타임아웃" 처럼 적어 주세요 (라운드는 겹치지 않게).';
  if (events.some(([r]) => r > rounds)) return '사건 라운드가 라운드 수보다 큽니다.';
  return { rounds, cwnd0, ssth0, events };
}
function tcCwTable(list, o) {
  const two = list.length > 1;
  const head = `<tr><th>라운드</th>${list.map(s => `<th>${two ? s.name + ' ' : ''}cwnd</th><th>ssthresh</th><th>단계</th>`).join('')}<th class="l">다음 라운드 계산</th></tr>`;
  const body = list[0].res.rows.map((r0, i) => {
    const cells = list.map(s => { const r = s.res.rows[i]; return `<td class="v">${tcFmtPlain(r.cwnd)}</td><td>${tcFmtPlain(r.ssth)}</td><td>${r.ev ? `<span class="tc-tag ev">${TC_EV_NAME[r.ev]}</span>` : `<span class="tc-tag ${r.phase === 'SS' ? 'ss' : 'ca'}">${r.phase === 'SS' ? '느린 시작' : '혼잡 회피'}</span>`}</td>`; }).join('');
    const fx = list.map(s => (two ? `<b>${s.name}</b> ` : '') + tcCwndRowExplain(s.res.rows[i], s.o)).join('<br>');
    return `<tr class="${r0.ev ? 'ev' : ''}"><td>${r0.r}</td>${cells}<td class="fx">${fx}</td></tr>`;
  }).join('');
  return `<div class="pr-tablewrap"><table class="pr-table tc-tbl">${head}${body}</table></div>`;
}
function tcRenderCwndOut() {
  const el = document.getElementById('tc-out'), tp = document.getElementById('tc-tput');
  if (!el) return;
  const inp = tcCwCalcInput(), C = TC.cin.cwnd;
  if (typeof inp === 'string') el.innerHTML = `<div class="pr-result bad">${escHtml(inp)}</div>`;
  else {
    const vs = C.variant === 'both' ? ['tahoe', 'reno'] : [C.variant];
    const list = vs.map((v, k) => { const o = tcCwOpt(Object.assign({}, inp, { variant: v })); return { name: TC_VAR_NAME[v], o, res: tcCwnd(o), color: v === 'reno' ? 'var(--ink)' : '#5F84AD', dash: false }; });
    const ssList = list.map(s => `${s.name}: ${tcRangeStr(s.res.rows.filter(r => r.phase === 'SS').map(r => r.r))}`).join(' · ');
    el.innerHTML = tcChart(list, inp.rounds) + tcCwTable(list, list[0].o)
      + `<div class="pr-answer"><b>느린 시작 라운드</b> ${ssList}
        <div class="tc-note">사건은 "그 라운드에 보낸 묶음에서 손실을 알아챔"으로 보고 다음 라운드 cwnd 에 반영합니다. 느린 시작 = cwnd &lt; ssthresh, 혼잡 회피 = cwnd ≥ ssthresh (p.128).
        수업 그래프(p.124): Tahoe 1 2 4 8 9 10 11 12 → 1 2 4 6 7 8 9, Reno 12 → 6 7 8 9 10 11 12.</div></div>`;
  }
  if (tp) {
    const W = tcParseNum(C.W), mss = tcParseNum(C.mss), rtt = tcParseNum(C.rtt);
    if (W == null || mss == null || rtt == null || rtt <= 0) { tp.innerHTML = '<div class="pr-sub">W · MSS · RTT 를 모두 적으면 계산합니다.</div>'; return; }
    const t = tcTput(W, mss, rtt);
    tp.innerHTML = `<div class="pr-answer">평균 처리율 ≈ 3/4 × W × MSS / RTT = 0.75 × ${tcFmtPlain(W)} × ${tcFmtPlain(mss)}B / ${tcFmtPlain(rtt / 1000)}s
      = <b>${t.Bps.toLocaleString('ko-KR')} B/s</b> = ${t.bps.toLocaleString('ko-KR')} bps (${tcFmtPlain(t.bps / 1e6)} Mbps)
      <div class="tc-note">손실 직전 윈도우 W 에서 절반(W/2)으로 줄었다가 다시 W 까지 늘어나므로 평균 윈도우는 3/4 W (느린 시작은 무시).</div></div>`;
  }
}

// ── 3. RTT 연습 ──
function tcNewRttPrac(ex) {
  const c = ex ? { samples: TC_EXAMPLES.rtt.samples.map(x => Object.assign({}, x)), o: Object.assign({}, TC_EXAMPLES.rtt) } : tcNewRttCase();
  c.o = tcRttOpt(c.o); delete c.o.samples;
  TC.st = { c, res: tcRtt(c.samples, c.o), vals: {}, marks: null, revealed: false };
}
function tcRttFields(S) {
  const F = [];
  S.res.rows.forEach((r, k) => {
    if (r.skip) return;
    F.push(['e' + k, tcFmt(r.est), v => tcNumMark(v, r.est)], ['d' + k, tcFmt(r.dev), v => tcNumMark(v, r.dev)], ['o' + k, tcFmt(r.rto), v => tcNumMark(v, r.rto)]);
  });
  return F;
}
function tcRenderRttPrac() {
  const S = TC.st, F = tcRttFields(S);
  tcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">✏️ RTT 연습 <small style="font-weight:500;color:var(--sub)">· ${TC_ROUND_NAME[TC.opt.round]}</small></h3>
    <div class="tc-given">${tcRttSetup(S.c)}</div>
    ${tcRttTable(S.res, S.c.o, true)}
    ${tcFormSummary(F)}
    ${S.marks || S.revealed ? `<div class="pr-answer"><b>풀이</b>${tcRttTable(S.res, S.c.o, false)}</div>` : ''}
    ${tcActions()}</div>`;
}

// ── 4. cwnd 연습 ──
function tcNewCwndPrac(ex) {
  let c;
  if (ex) { const o = tcCwOpt(Object.assign({}, TC_EXAMPLES.cwnd, { variant: Math.random() < 0.5 ? 'reno' : 'tahoe' })); c = { o, res: tcCwnd(o) }; }
  else c = tcNewCwndCase();
  TC.st = { c, vals: {}, marks: null, revealed: false };
}
function tcCwFields(S) {
  const rows = S.c.res.rows, F = rows.map((r, i) => ['c' + i, tcFmtPlain(r.cwnd), tcExactCheck(r.cwnd)]);
  rows.forEach((r, i) => { if (r.ev) F.push(['s' + i, tcFmtPlain(r.ssthNext), tcExactCheck(r.ssthNext)]); });
  const ss = rows.filter(r => r.phase === 'SS').map(r => r.r);
  F.push(['ss', tcRangeStr(ss), v => { const l = tcParseRounds(v); return !!l && l.join() === ss.join(); }]);
  return F;
}
function tcRenderCwndPrac() {
  const S = TC.st, F = tcCwFields(S), rows = S.c.res.rows;
  const body = rows.map((r, i) => `<tr class="${r.ev ? 'ev' : ''}"><td>${r.r}</td><td>${tcInput('c' + i, '', 'cwnd')}</td><td class="l">${r.ev ? `<span class="tc-tag ev">${TC_EV_NAME[r.ev]}</span> → 새 ssthresh ${tcInput('s' + i)}` : ''}</td></tr>`).join('');
  tcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">✏️ cwnd 연습</h3>
    <div class="tc-given">${tcCwndSetup(S.c.o)}<br><small style="color:var(--sub)">라운드마다 보낸 cwnd(MSS) 를 채우세요. 사건이 있는 라운드는 손실을 알아챈 라운드이고, 바뀐 값은 다음 라운드부터입니다.</small></div>
    <div class="pr-tablewrap"><table class="pr-table tc-tbl"><tr><th>라운드</th><th>cwnd</th><th class="l">손실 사건</th></tr>${body}</table></div>
    <label class="pr-f" style="margin-top:12px">느린 시작인 라운드 (예: 1-4, 9-11)${tcInput('ss', 'wide', '1-4, 9-11')}</label>
    ${S.marks ? tcSummary(F.filter(f => S.marks[f[0]]).length, F.length) : ''}
    ${S.marks || S.revealed ? `<div class="pr-answer"><b>풀이</b>${tcChart([{ name: TC_VAR_NAME[S.c.o.variant], o: S.c.o, res: S.c.res, color: 'var(--ink)' }], S.c.o.rounds)}${tcCwTable([{ name: TC_VAR_NAME[S.c.o.variant], o: S.c.o, res: S.c.res }], S.c.o)}</div>` : ''}
    ${tcActions()}</div>`;
}

// ── 5. 실전 세트 ──
function tcTI(cat, q, ans, check, exp) { return { cat, kind: 'text', q, ans, check, exp }; }
function tcCI(cat, q, opts, ansIdx, exp) { return { cat, kind: 'choice', q, opts, ansIdx, ans: opts[ansIdx], exp }; }
const TC_GEN = {
  est() {
    const e = prRand(4, 12) / 4, s = tcRandSample(), o = tcRttOpt({ alpha: 0.125 }), v = tcEstQ((1 - 0.125) * e + 0.125 * s, o.round);
    return tcTI('EstimatedRTT', `EstimatedRTT = ${tcFmt(e)}s 에서 새 SampleRTT = ${tcFmt(s)}s 를 받았다. α = 0.125 일 때 새 EstimatedRTT 는?`, tcFmt(v), tcDecCheck(v),
      `0.875 × ${tcFmt(e)} + 0.125 × ${tcFmt(s)} = <b>${tcFmtPlain(tcSnap(0.875 * e + 0.125 * s))}</b>`);
  },
  dev() {
    const e = prRand(4, 12) / 4, d = prRand(2, 10) / 20, s = tcRandSample();
    const c = { samples: [{ v: s, re: false }], o: tcRttOpt({ alpha: 0.125, beta: 0.25, init: 'given', est0: e, dev0: d }) }, r = tcRtt(c.samples, c.o).rows[0];
    return tcTI('DevRTT', `EstimatedRTT = ${tcFmt(e)}s, DevRTT = ${tcFmt(d)}s 에서 SampleRTT = ${tcFmt(s)}s 를 받았다(α = 0.125, β = 0.25). 새 DevRTT 는? <small>(${TC_ROUND_NAME[c.o.round]})</small>`,
      tcFmt(r.dev), tcDecCheck(r.dev), tcRttRowExplain(r, c.o));
  },
  rto() {
    const c = tcNewRttCase(); c.samples = c.samples.slice(0, 2).map(x => ({ v: x.v, re: false })); c.o.init = 'rfc'; c.o = tcRttOpt(c.o);
    const res = tcRtt(c.samples, c.o);
    return tcTI('RTO 계산', `처음 RTO = ${tcFmt(c.o.rto0)}s. SampleRTT 가 ${tcFmt(c.samples[0].v)}s, ${tcFmt(c.samples[1].v)}s 순서로 측정되었다(첫 측정은 RFC 2988 초기화, α = 0.125, β = 0.25). 두 번째 측정 뒤 RTO 는? <small>(${TC_ROUND_NAME[c.o.round]})</small>`,
      tcFmt(res.final.rto), tcDecCheck(res.final.rto), res.rows.map(r => tcRttRowExplain(r, c.o)).join('<hr style="border:0;border-top:1px solid var(--line);margin:6px 0">'));
  },
  first() {
    const s = tcRandSample(), o = tcRttOpt({ init: 'rfc', rto0: 6, alpha: 0.125, beta: 0.25 }), r = tcRtt([{ v: s, re: false }], o).rows[0];
    return tcTI('RTO 초기화', `연결의 첫 SampleRTT 가 ${tcFmt(s)}s 이다. RFC 2988 초기화를 쓰면 RTO 는?`, tcFmt(r.rto), tcDecCheck(r.rto), tcRttRowExplain(r, o));
  },
  karn() {
    const n = 4, k = prRand(1, n - 1), xs = [...Array(n)].map(() => tcRandSample());
    // 재전송 여부는 본문 상황으로만 알려 주고 보기에는 표시하지 않는다(보기만 보고 고르지 못하게) + '모두 쓴다' 보기
    const opts = xs.map((v, i) => `세그먼트 ${i + 1}의 SampleRTT ${tcFmt(v)}s`).concat(['모두 갱신에 쓴다']);
    const q = `세그먼트 1~${n}를 차례로 보냈다. 세그먼트 ${k + 1}${'은은는은는는은은은는'[(k + 1) % 10]} 첫 전송의 ACK 가 오지 않아 타임아웃 뒤 다시 보냈고, `
      + `그 뒤 도착한 ACK 로 SampleRTT 를 쟀다. 나머지 세그먼트는 한 번에 ACK 를 받았다. EstimatedRTT · DevRTT 갱신에 쓰지 않는 측정은?`;
    return tcCI('Karn 알고리즘', q, opts, k,
      `세그먼트 ${k + 1}${'은은는은는는은은은는'[(k + 1) % 10]} 재전송했으므로, 그 ACK 가 원래 전송의 ACK 인지 재전송의 ACK 인지 구분할 수 없어 RTT 측정에서 뺍니다(Karn 알고리즘, p.64). 나머지는 그대로 씁니다.`);
  },
  cwndAt() {
    const c = tcNewCwndCase(), rows = c.res.rows, r = rows[prRand(Math.min(4, rows.length - 1), rows.length - 1)];
    return tcTI('cwnd', `${tcCwndSetup(c.o)} <b>${r.r}번째 라운드</b>의 cwnd 는 몇 MSS 인가?`, tcFmtPlain(r.cwnd), tcExactCheck(r.cwnd),
      `라운드별 cwnd: ${rows.map(x => (x.r === r.r ? `<b>${tcFmtPlain(x.cwnd)}</b>` : tcFmtPlain(x.cwnd)) + (x.ev ? `(${TC_EV_NAME[x.ev]})` : '')).join(' → ')}`);
  },
  ssthAt() {
    const c = tcNewCwndCase(), rows = c.res.rows, ev = rows.find(x => x.ev), r = rows[prRand(ev ? ev.r : 2, rows.length - 1)];
    return tcTI('ssthresh', `${tcCwndSetup(c.o)} <b>${r.r}번째 라운드</b>의 ssthresh 는 몇 MSS 인가?`, tcFmtPlain(r.ssth), tcExactCheck(r.ssth),
      rows.filter(x => x.ev).map(x => `${x.r}라운드 ${TC_EV_NAME[x.ev]}: ssthresh = ${tcFmtPlain(x.cwnd)} / 2 = ${tcFmtPlain(x.ssthNext)}`).join('<br>') + `<br>→ ${r.r}라운드의 ssthresh = <b>${tcFmtPlain(r.ssth)}</b>`);
  },
  phase() {
    const c = tcNewCwndCase(), rows = c.res.rows.filter(x => !x.ev), r = rows[prRand(0, rows.length - 1)];
    return tcCI('단계', `${tcCwndSetup(c.o)} <b>${r.r}번째 라운드</b>는 어느 단계인가?`, ['느린 시작 (Slow Start)', '혼잡 회피 (Congestion Avoidance)'], r.phase === 'SS' ? 0 : 1,
      `${r.r}라운드 cwnd = ${tcFmtPlain(r.cwnd)}, ssthresh = ${tcFmtPlain(r.ssth)} → cwnd ${r.phase === 'SS' ? '&lt;' : '≥'} ssthresh 이므로 <b>${r.phase === 'SS' ? '느린 시작' : '혼잡 회피'}</b>`);
  },
  event() {
    const cw = prRand(4, 24), type = tcPick(['dup3', 'dup3', 'timeout']), v = tcPick(['reno', 'tahoe']), what = tcPick(['cwnd', 'ssth']);
    const o = tcCwOpt({ rounds: 2, cwnd0: cw, ssth0: 1, variant: v, events: [[1, type]] }), r = tcCwnd(o).rows[0];
    const a = what === 'cwnd' ? r.next : r.ssthNext;
    return tcTI('손실 대응', `${TC_VAR_NAME[v]} 송신자의 cwnd 가 ${cw} MSS 일 때 <b>${TC_EV_NAME[type]}</b>가 일어났다. 바로 다음의 ${what === 'cwnd' ? 'cwnd' : 'ssthresh'} 는 몇 MSS 인가?`,
      tcFmtPlain(a), tcExactCheck(a), tcCwndRowExplain(r, o));
  },
  tput() {
    const W = prRand(8, 40), mss = tcPick([1000, 1460, 1500]), rtt = tcPick([50, 100, 200]), t = tcTput(W, mss, rtt);
    return tcTI('평균 처리율', `손실이 일어날 때의 윈도우 W = ${W} MSS, MSS = ${mss}바이트, RTT = ${rtt}ms 이다. 평균 처리율은 몇 바이트/초인가? (3/4·W/RTT)`,
      t.Bps.toLocaleString('ko-KR'), tcRelCheck(t.Bps, 0.005), `0.75 × ${W} × ${mss} / ${rtt / 1000} = <b>${t.Bps.toLocaleString('ko-KR')}</b> B/s`);
  },
};
// 실전 세트 비중 (2026-12-21 사용자 결정): 기출에 RTT · RTO 계산은 0회, cwnd 쪽만 나옴. 범위에는 'RTT와 타임아웃'이 있어 0 은 아님
//   → 10문항 묶음마다 RTT 계열(est · dev · rto · first · karn)은 1문항만(그중 하나를 무작위로), 나머지 9문항은 cwnd 쪽.
//   (예전: 13칸 중 RTT 6칸 ≈ 46%) · RTT 를 많이 풀고 싶으면 'RTT · RTO 단계별 계산' · 'RTT 연습' 탭을 쓴다.
const TC_EXAM_RTT = ['est', 'dev', 'rto', 'first', 'karn'];
const TC_EXAM_KINDS = ['rtt', 'cwndAt', 'cwndAt', 'ssthAt', 'ssthAt', 'phase', 'event', 'event', 'event', 'tput'];
function tcNewExam(cnt) {
  const n = cnt || (TC.st && TC.st.exam ? TC.st.cnt : 10);
  let kinds = [];
  while (kinds.length < n) kinds = kinds.concat(TC_EXAM_KINDS.slice().sort(() => Math.random() - 0.5));
  kinds = kinds.slice(0, n).map(k => (k === 'rtt' ? tcPick(TC_EXAM_RTT) : k));
  TC.st = { exam: true, cnt: n, items: kinds.map(k => TC_GEN[k]()), vals: {}, picks: {}, graded: false };
}
function tcExamPick(i, j) { if (TC.st.graded) return; TC.st.picks[i] = j; tcRender(); }
function tcRenderExam() {
  const S = TC.st, g = S.graded;
  let score = 0;
  const qs = S.items.map((it, i) => {
    const ok = it.kind === 'text' ? !!it.check(S.vals['q' + i]) : S.picks[i] === it.ansIdx;
    if (g && ok) score++;
    const body = it.kind === 'text'
      ? `<div style="margin-top:6px"><input class="pr-num tc-in wide${g ? (ok ? ' ok' : ' ng') : ''}" value="${escHtml(S.vals['q' + i] || '')}" ${g ? 'disabled' : ''} oninput="TC.st.vals['q${i}'] = this.value" onkeydown="tcKey(event)" autocomplete="off" inputmode="decimal"></div>`
      : `<div class="tc-ch">${it.opts.map((o, j) => `<button class="${g ? (j === it.ansIdx ? 'ok' : S.picks[i] === j ? 'ng' : '') : S.picks[i] === j ? 'sel' : ''}" ${g ? 'disabled' : ''} onclick="tcExamPick(${i}, ${j})">${j + 1}. ${o}</button>`).join('')}</div>`;
    return `<div class="tc-q"><span class="tc-qn">${i + 1}.</span><span class="pr-chip">${escHtml(it.cat)}</span>${g ? `<span class="tc-mark" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? '⭕' : '❌'}</span>` : ''}
      <div>${it.q}</div>${body}
      ${g ? `<div class="tc-exp">${ok ? '' : `정답: <b class="m">${escHtml(it.ans)}</b><br>`}${it.exp}</div>` : ''}</div>`;
  }).join('');
  tcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">📝 실전 세트</h3>
    <div class="pr-row" style="align-items:center;margin-bottom:0"><span class="pr-sub">문제 수</span>
      <div class="pr-seg">${[10, 15, 20].map(c => `<button class="${S.cnt === c ? 'active' : ''}" onclick="tcNewExam(${c}); tcRender()">${c}문제</button>`).join('')}</div></div>
    ${g ? `<div class="pr-result ${score === S.cnt ? 'good' : 'bad'}" style="font-size:15px"><b>${score} / ${S.cnt}</b> (${Math.round(score / S.cnt * 100)}점)</div>` : ''}
  </div>
  <div class="pr-card">${qs}
    ${g ? '' : '<div class="pr-actions"><button class="pr-btn indigo" onclick="tcCheck()">✅ 한꺼번에 채점</button></div>'}
    <div class="pr-actions"><button class="pr-btn" onclick="tcNext(); window.scrollTo(0, 0)">🔁 새 시험지</button></div></div>`;
}

const TC_MODES = {
  rtt: { make(ex) { if (ex) tcRttExampleLoad(); }, render: tcRenderRtt, check() {}, reveal() {} },
  cwnd: { make(ex) { if (ex) tcCwExampleLoad(); }, render: tcRenderCwnd, check() {}, reveal() {} },
  rttp: { make: tcNewRttPrac, render: tcRenderRttPrac, check() { tcFormCheck(tcRttFields(TC.st)); }, reveal() { tcFormReveal(tcRttFields(TC.st)); } },
  cwndp: {
    make: tcNewCwndPrac, render: tcRenderCwndPrac,
    check() { const F = tcCwFields(TC.st); tcFormCheck(F.map(x => [x[0], x[1], v => (x[2](v) ? 2 : 0)])); },
    reveal() { tcFormReveal(tcCwFields(TC.st)); },
  },
  exam: { make() { tcNewExam(); }, render: tcRenderExam, check() { TC.st.graded = true; }, reveal() {} },
};

registerPractice({
  id: 'rttcwnd', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '⏱️', title: 'TCP RTT · 혼잡 제어 계산',
  desc: 'SampleRTT 로 EstimatedRTT · DevRTT · RTO 를 회차별로 계산하고(Karn 알고리즘, 수업 예제 4.74), 느린 시작 · 혼잡 회피 · 3중복 ACK · 타임아웃에 따른 cwnd · ssthresh 를 라운드별로 따라가 보세요',
  mount: tcMount,
  onKey(act, e) {
    if (!TC || act[0] !== 'c' || TC.view !== 'exam') return;
    // 실전 세트: 아직 고르지 않은 첫 객관식 문항에 번호 선택
    const S = TC.st, i = +act.slice(1) - 1, q = S.items.findIndex((it, k) => it.kind === 'choice' && S.picks[k] == null);
    if (!S.graded && q >= 0 && i < S.items[q].opts.length) { e.preventDefault(); tcExamPick(q, i); }
  },
  onEnter(e) {
    if (!TC) return;
    const S = TC.st, v = TC.view;
    if ((v === 'rttp' || v === 'cwndp') && (S.marks || S.revealed)) { e.preventDefault(); tcNext(); }
  },
});
