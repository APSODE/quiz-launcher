// 9_신호_인코딩.js — quiz_launcher 플러그인: 신호 인코딩 연습 (PCM 부호화 · 맨체스터 · FM/PM 그래프 · 디지털 변조와 멀티레벨 계산 · 함정 OX)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 enc / ENC 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg).
//
// 수업 기준 (14장 추가10_신호 인코딩.ppt, 쪽 번호는 슬라이드 아래 "- N -")
//   p.15~16 DC Component: 1 · 0 전압 평균이 0 이 아니면 문제 (0V/10V 예 → 문제, +5V/−5V → 없음) · p.17 자기 동기화
//   p.19    맨체스터 = 클락 XOR 데이터 · p.20 그림(데이터 101001): 비트 0 = 중간 하향(High→Low), 비트 1 = 중간 상향(Low→High)
//   p.21    매 비트 중앙 전이, 동기화 쉬움, IEEE 802.3, DC 문제 없음, 자기 동기화 제공
//   p.24~25 반송파 진폭 A · 주파수 f · 위상 θ, ASK · FSK · PSK · QAM
//   p.26 ASK(진폭, 그림은 1 = 큰 진폭) · p.27 멀티레벨: 신호 종류 수↑ → 신호 하나의 비트 수↑ → 전송 속도↑ · p.28 L = log₂(S)
//   p.29~30 FSK(두 주파수, 그림은 1 = 높은 주파수) · p.31~32 PSK(위상, 진폭 · 주파수 그대로) · p.33 같은 거리 · 균일 각도 2π/n
//   p.34 QAM = ASK + PSK, 주파수 그대로 · p.35 8-QAM: 진폭 2 × 위상 4, 3 bits, Bit rate 24 · Baud rate 8 · p.36 M = 4 ~ 256
//   p.39 PCM 표본화 → 양자화 → 부호화 · p.40 PAM · p.41 최고 주파수의 2배 이상 표본화(4000Hz → 초당 8000번)
//   p.44 n(양자화 비트 수), D(가장 작은 값 ~ 가장 큰 값 범위), L = 2ⁿ, δ = D / L = D / 2ⁿ
//   p.45~50 예제 1: n = 3, D = 10, δ = 1.25, 레벨 0.00(000) ~ 8.75(111) — 표본은 바로 아래 레벨로(그림 ≈4.3 → 3.75 = 011)
//           부호 011 110 111 110 011 001 000 001 010
//   p.51~52 예제 2: n = 2, δ = 2.5, 부호 01 11 11 11 01 00 00 00 01 — ≈4.3 → 2.50 = 01 (반올림이면 5.00 = 10) → '아래 레벨로 내림' 근거
//   ※ p.42(양자화 정의)는 "가장 가까운 값으로 근사", 그림도 정수 반올림(2.7 → 3). 예제 p.49 · 52 와 기출 정답은 내림 → 내림으로 채점, 반올림 답엔 안내(12-18 사용자 확인: 추천안).
//   p.53 비트 수가 클수록 오차 작음 · p.54 비트 심도 표(8bit 256 · 16bit 65,536)
//   p.57~61 AM · p.62 각도 변조 · p.63 각도 → 주파수(5초 동안 5400° → 15주기 → 3Hz)
//   p.64 PM 식에 (1/2π)·dm/dt, FM 식에 m(t) — "주파수의 변화량으로 신호 인코딩" · p.65 그림: FM 은 m(t) 큰 곳, PM 은 dm/dt 큰 곳이 촘촘
//   음수 범위(기출 −5 ~ +5): 레벨은 가장 작은 값부터 δ 간격, 가장 작은 레벨 = 0…0 (p.44 D 정의 + p.46 0.00 = 000 을 그대로 옮김)
// 전송매체(13장 추가9_전송매체.ppt) p.19 저주파 = 감쇄 작음 · 회절 큼, p.24 파장이 길수록 회절 — OX 2개에만 씀.
//
// 기출: 2018-7 (−5 ~ +5, 3비트, −3.72 → 001 · 4.76 → 111), 2020-6 (−16 ~ +16, 4비트, −13.72 → 0001 · 4.76 → 1010),
//       2024-6 (FM · PM 가장 고 · 저주파 시간, m(t): 0→0.5 오르다 1초에 −0.5 로 뚝, 2초까지 0 으로),
//       OX 2019⑩ · 2020⑩ · 2024⑮ · 2021⑩ · 2024⑭. 서술 2019-7 · 2025-5 와 OX 2021⑨("신호 수↑ → 에러↑")는 슬라이드에 문장이 없어
//       OX 2021⑨ 는 '보충 · 슬라이드 밖(기출 전제)' 칩을 달고 켬(ENC_EXTRA = true, 12-18 사용자 확인: 추천안). 서술 2019-7 · 2025-5 는 넣지 않음.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 검사 tools/cn-encoding-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   encParseNum(s)                  '−3.75' · '+4' · '1,000' → 수 (실패 null)
//   encPcm(min, max, n)             → { D, L, delta, levels: [{ k, v, code }] }   (1/1000 단위 정수로 계산)
//   encPcmSample(v, min, max, n)    → { k, level, code, nearK, ceilK, rawK, top }   k = ⌊(v − min) ÷ δ⌋ (아래 레벨)
//   encPcmCheck(field, raw, c)      field 'delta' | 'level' | 'code' → { ok, why }   c = { min, max, n, v }
//   encManHalves(bits)              '10' → [0,1, 1,0]  (1 = High)   0 → High·Low, 1 → Low·High
//   encParseHalves(s)               'LH HL' · '01 10' · 'ㅣㅗ' → [0,1,1,0] (빈자리 '_' · '?' → null, 모르는 글자 있으면 bad: true)
//   encManDecode(halves)            [0,1,1,0] → '10'  (전이 없는 HH · LL 은 '?')
//   encManCheckDraw(bits, halves)   → { ok, bitOk: [..], why }     encManCheckRead(bits, raw) → { ok, bitOk, why }
//   encAngleOptions(segs)           꺾은선 m(t) segs = [{ t0, t1, a, b }] → 보기 [{ id, label }]   id: p0 · p1- · p1+ · p1 · s0 …
//   encAngleAnswer(segs)            → { fmHi, fmLo, pmHi, pmLo } (보기 id 배열)
//   encAngleCheck(row, picked, ans) → { ok, why }    row = 'fmHi' | 'fmLo' | 'pmHi' | 'pmLo'
//   encCalcMake(kind, p)            계산 문제 → { q, fields: [{ k, label, ans }] }   encCalcCheck(kind, k, raw, p) → { ok, why }
//   ENC_EXAMPLES                    수업 예제 · 기출
// ════════════════════════════════════════════════════════
const ENC_S = 1000;
const ENC_EXTRA = true;    // 슬라이드 밖(기출 전제) 문항 — '보충 · 슬라이드 밖(기출 전제)' 칩을 달고 냄
function encMilli(x) { return Math.round(x * ENC_S); }
function encFmt(x) {
  const m = encMilli(x), neg = m < 0, a = Math.abs(m), ip = Math.floor(a / ENC_S), fp = a % ENC_S;
  const f = fp % 10 === 0 ? String(fp / 10).padStart(2, '0') : String(fp).padStart(3, '0');
  return (neg ? '−' : '') + ip + '.' + f;
}
function encNum(x) { const m = encMilli(x); return (m < 0 ? '−' : '') + String(Math.abs(m) / ENC_S); }
function encParseNum(s) {
  const t = String(s == null ? '' : s).trim().replace(/[−–—]/g, '-').replace(/[,\s]/g, '').replace(/(Hz|bps|도|°|번|개|비트|bit|bits)$/i, '');
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t) ? Number(t) : null;
}
function encBin(k, n) { return k < 0 ? '' : k.toString(2).padStart(n, '0'); }
function encPcm(min, max, n) {
  const L = 2 ** n, dm = (encMilli(max) - encMilli(min)) / L, mn = encMilli(min);
  const levels = [];
  for (let k = 0; k < L; k++) levels.push({ k, v: (mn + k * dm) / ENC_S, code: encBin(k, n) });
  return { D: (encMilli(max) - mn) / ENC_S, L, delta: dm / ENC_S, levels };
}
function encPcmSample(v, min, max, n) {
  const L = 2 ** n, mn = encMilli(min), dm = (encMilli(max) - mn) / L, vm = encMilli(v), q = (vm - mn) / dm;
  const top = vm >= encMilli(max);
  const k = Math.min(L - 1, Math.max(0, Math.floor(q)));
  const nearK = Math.min(L - 1, Math.max(0, Math.round(q))), ceilK = Math.min(L - 1, Math.max(0, Math.ceil(q)));
  const rawK = Math.floor(vm / dm);
  return { k, level: (mn + k * dm) / ENC_S, code: encBin(k, n), nearK, ceilK, rawK, top, delta: dm / ENC_S };
}
const ENC_NO = { ok: false, why: '' };
function encPcmCheck(field, raw, c) {
  const P = encPcm(c.min, c.max, c.n), s = c.v == null ? null : encPcmSample(c.v, c.min, c.max, c.n);
  const t = String(raw == null ? '' : raw).trim();
  if (t === '') return { ok: false, why: '빈칸이에요.' };
  const same = (x, y) => encMilli(x) === encMilli(y), near = (x, y) => Math.abs(x - y) < 0.006;   // 실수 안내는 반올림해 적은 값(1.43)도 잡는다
  if (field === 'delta') {
    const x = encParseNum(t);
    if (x == null) return { ok: false, why: '숫자로 적어 주세요 (예: 1.25).' };
    if (same(x, P.delta)) return { ok: true, why: '' };
    if (near(x, P.D / (P.L - 1))) return { ok: false, why: `레벨 수는 2ⁿ = ${P.L} 이에요 — δ = D / 2ⁿ = ${encNum(P.D)} / ${P.L} = ${encNum(P.delta)} (p.44, 2ⁿ − 1 로 나누지 않아요).` };
    if (c.min < 0 && near(x, c.max / P.L)) return { ok: false, why: `D 는 가장 작은 값부터 가장 큰 값까지 전체 범위예요 — ${encNum(c.min)} ~ ${encNum(c.max)} → D = ${encNum(P.D)}, δ = ${encNum(P.D)} / ${P.L} = ${encNum(P.delta)} (p.44).` };
    if (near(x, P.L / P.D)) return { ok: false, why: `거꾸로 나눴어요 — δ = D / 2ⁿ = ${encNum(P.D)} / ${P.L} (p.44).` };
    if (near(x, P.D / c.n) || near(x, P.D / (2 * c.n))) return { ok: false, why: `비트 수 n 이 아니라 레벨 수 2ⁿ = ${P.L} 으로 나눠요 (p.44).` };
    return ENC_NO;
  }
  if (field === 'code') {
    const b = t.replace(/\s/g, '');
    if (!/^[01]+$/.test(b)) {
      if (/^\d+$/.test(b) && +b === s.k) return { ok: false, why: `레벨 번호 ${s.k} 를 10진수로 적었어요 — ${c.n}비트 2진수로: ${s.code}.` };
      return { ok: false, why: `0 과 1 로 ${c.n}자리를 적어요 (예: ${encBin(0, c.n)}).` };
    }
    const k = parseInt(b, 2);
    if (b.length !== c.n) {
      if (k === s.k) return { ok: false, why: `${c.n}비트라 앞에 0 을 채워 ${c.n}자리로 적어요 — ${s.code} (p.49: 001).` };
      return { ok: false, why: `${c.n}비트 부호는 ${c.n}자리예요.` };
    }
    if (k === s.k) return { ok: true, why: '' };
    return encPcmWrongK(k, s, c, P);
  }
  if (field === 'level') {
    const x = encParseNum(t);
    if (x == null) return { ok: false, why: '레벨 값을 숫자로 적어 주세요 (예: −3.75).' };
    if (same(x, s.level)) return { ok: true, why: '' };
    if (/^[01]+$/.test(t) && t.length === c.n && parseInt(t, 2) === s.k) return { ok: false, why: '부호(2진수)가 아니라 레벨 값(진폭)을 적는 칸이에요.' };
    if (same(x, c.v)) return { ok: false, why: `표본 값 그대로예요 — 바로 아래 레벨로 내려요: ${encFmt(s.level)}.` };
    if (Number.isInteger(x) && x === s.k && !same(s.level, s.k)) return { ok: false, why: `레벨 번호가 아니라 값이에요 — 가장 작은 값 + 번호 × δ = ${encNum(c.min)} + ${s.k} × ${encNum(P.delta)} = ${encFmt(s.level)}.` };
    const kk = P.levels.findIndex(l => same(l.v, x));
    if (kk >= 0) return encPcmWrongK(kk, s, c, P);
    return ENC_NO;
  }
  return ENC_NO;
}
function encPcmWrongK(k, s, c, P) {
  if (k === s.nearK && k !== s.k) return { ok: false, why: `가장 가까운 레벨(반올림)로 골랐어요 — 수업 예제(p.49 · 52)와 기출은 표본 바로 아래 레벨로 내려요: ${encFmt(s.level)} = ${s.code}.` };
  if (k === s.k + 1) return { ok: false, why: `한 칸 위 레벨이에요 — 표본보다 크지 않은 레벨 중 가장 큰 것: ${encFmt(s.level)} = ${s.code}.` };
  if (c.min !== 0 && k === s.rawK) return { ok: false, why: `가장 작은 값(${encNum(c.min)})부터 세요 — (${encNum(c.v)} − (${encNum(c.min)})) ÷ ${encNum(P.delta)} 를 내린 ${s.k} 번째 = ${s.code} (p.46: 가장 아래 레벨 = ${encBin(0, c.n)}).` };
  if (k === s.k - 1) return { ok: false, why: `한 칸 아래예요 — 0 번째부터 세요: ⌊(${encNum(c.v)} − (${encNum(c.min)})) ÷ ${encNum(P.delta)}⌋ = ${s.k}.` };
  return ENC_NO;
}

// ── 맨체스터 ──
function encManHalves(bits) { const h = []; for (const b of String(bits)) { if (b === '0') h.push(1, 0); else if (b === '1') h.push(0, 1); } return h; }
function encParseHalves(s) {
  const out = []; let bad = false;
  for (const ch of String(s == null ? '' : s)) {
    if (/[\s|,/·-]/.test(ch)) continue;
    if (ch === 'ㅚ') out.push(1, 0);          // 한글 자판에서 H(ㅗ) 다음 L(ㅣ) 이 ㅚ 로 합쳐짐
    else if (/[Hh1ㅗ↑]/.test(ch)) out.push(1);
    else if (/[Ll0ㅣ↓]/.test(ch)) out.push(0);
    else if (/[_?]/.test(ch)) out.push(null);
    else bad = true;
  }
  return { h: out, bad };
}
function encHalvesStr(h, n) {
  const a = [];
  for (let i = 0; i < n; i++) { const x = h[2 * i], y = h[2 * i + 1]; if (x == null && y == null && 2 * i >= h.length) break; a.push((x == null ? '_' : x ? 'H' : 'L') + (y == null ? '_' : y ? 'H' : 'L')); }
  return a.join(' ').replace(/[ _]+$/, '');
}
function encManDecode(h) { let s = ''; for (let i = 0; i + 1 < h.length; i += 2) s += h[i] === 1 && h[i + 1] === 0 ? '0' : h[i] === 0 && h[i + 1] === 1 ? '1' : '?'; return s; }
function encManCheckDraw(bits, h) {
  const n = bits.length, want = encManHalves(bits), bitOk = [];
  let flip = 0, flat = 0, miss = 0;
  for (let i = 0; i < n; i++) {
    const x = h[2 * i], y = h[2 * i + 1];
    if (x == null || y == null) { bitOk.push(false); miss++; continue; }
    const ok = x === want[2 * i] && y === want[2 * i + 1]; bitOk.push(ok);
    if (!ok) { if (x === y) flat++; else flip++; }
  }
  const ok = bitOk.every(Boolean) && h.length <= 2 * n;
  let why = '';
  if (!ok) {
    if (flip === n) why = '전부 반대로 그렸어요 — 비트 0 = 중간에서 하향(High → Low), 비트 1 = 중간에서 상향(Low → High) (p.20).';
    else if (flat) why = '반 비트 둘이 같은 칸(HH · LL)이 있어요 — 맨체스터는 매 비트 중간에 반드시 전이가 있어요 (p.21).';
    else if (flip) why = '0 = High → Low, 1 = Low → High — 빨간 비트를 고쳐 보세요 (p.20, 클락 XOR 데이터 p.19).';
    else if (miss) why = `비트마다 반 비트 두 칸, 모두 ${2 * n}칸을 채워요.`;
    else why = `비트는 ${n}개라 ${2 * n}칸만 그려요.`;
  }
  return { ok, bitOk, why };
}
function encManCheckRead(bits, raw) {
  const t = String(raw == null ? '' : raw).replace(/[\s,|]/g, ''), n = bits.length;
  if (t === '') return { ok: false, bitOk: Array(n).fill(false), why: '빈칸이에요.' };
  if (!/^[01]+$/.test(t)) return { ok: false, bitOk: Array(n).fill(false), why: '0 과 1 로 적어요.' };
  const bitOk = [...bits].map((b, i) => t[i] === b), ok = t.length === n && bitOk.every(Boolean);
  let why = '';
  if (!ok) {
    const inv = [...bits].map(b => (b === '0' ? '1' : '0')).join('');
    if (t === inv) why = '전부 반대로 읽었어요 — 비트 중간이 하향(High → Low)이면 0, 상향이면 1 (p.20).';
    else if (t.length !== n) why = `비트는 ${n}개예요 — 점선 칸 하나가 한 비트, 칸 가운데의 전이만 봐요.`;
    else why = '칸 경계의 전이는 무시하고 칸 가운데 전이만 봐요 — 하향 0, 상향 1 (p.20).';
  }
  return { ok, bitOk, why };
}

// ── FM · PM (꺾은선 m(t)) ──
function encKnots(segs) { return [segs[0].t0].concat(segs.map(s => s.t1)); }
function encAngleValues(segs) {
  const out = [{ id: 'p' + segs[0].t0, t: segs[0].t0, v: segs[0].a }];
  for (let j = 1; j < segs.length; j++) {
    const t = segs[j].t0, l = segs[j - 1].b, r = segs[j].a;
    if (encMilli(l) === encMilli(r)) out.push({ id: 'p' + t, t, v: l });
    else out.push({ id: `p${t}-`, t, v: l }, { id: `p${t}+`, t, v: r });
  }
  const e = segs[segs.length - 1];
  out.push({ id: 'p' + e.t1, t: e.t1, v: e.b });
  return out;
}
function encJumps(segs) { const j = []; for (let i = 1; i < segs.length; i++) { const d = encMilli(segs[i].a) - encMilli(segs[i - 1].b); if (d) j.push({ id: 'p' + segs[i].t0, t: segs[i].t0, d }); } return j; }
function encAngleOptions(segs) {
  const opts = [], jumps = encJumps(segs), jt = new Set(jumps.map(x => x.t));
  segs.forEach((s, i) => {
    if (i === 0) opts.push({ id: 'p' + s.t0, label: `t = ${s.t0}` });
    else if (jt.has(s.t0)) opts.push({ id: `p${s.t0}-`, label: `t = ${s.t0} 직전` }, { id: 'p' + s.t0, label: `t = ${s.t0} (점프 순간)` }, { id: `p${s.t0}+`, label: `t = ${s.t0} 직후` });
    else opts.push({ id: 'p' + s.t0, label: `t = ${s.t0}` });
    opts.push({ id: 's' + i, label: `${s.t0} ~ ${s.t1} 구간 전체` });
  });
  const e = segs[segs.length - 1];
  opts.push({ id: 'p' + e.t1, label: `t = ${e.t1}` });
  return opts;
}
function encSlope(s) { return (encMilli(s.b) - encMilli(s.a)) / (s.t1 - s.t0); }
function encAngleAnswer(segs) {
  const vals = encAngleValues(segs), mv = vals.map(x => encMilli(x.v)), hi = Math.max(...mv), lo = Math.min(...mv);
  const jumps = encJumps(segs), sl = segs.map(encSlope), shi = Math.max(...sl), slo = Math.min(...sl);
  const up = jumps.filter(x => x.d > 0).map(x => x.id), down = jumps.filter(x => x.d < 0).map(x => x.id);
  return {
    fmHi: vals.filter((x, i) => mv[i] === hi).map(x => x.id),
    fmLo: vals.filter((x, i) => mv[i] === lo).map(x => x.id),
    pmHi: up.length ? up : segs.map((s, i) => i).filter(i => sl[i] === shi).map(i => 's' + i),
    pmLo: down.length ? down : segs.map((s, i) => i).filter(i => sl[i] === slo).map(i => 's' + i),
  };
}
function encSetEq(a, b) { const A = new Set(a), B = new Set(b); return A.size === B.size && [...A].every(x => B.has(x)); }
const ENC_ROWS = [['fmHi', 'FM · 가장 고주파'], ['fmLo', 'FM · 가장 저주파'], ['pmHi', 'PM · 가장 고주파'], ['pmLo', 'PM · 가장 저주파']];
function encAngleCheck(row, picked, ans) {
  const p = [...new Set(picked || [])], want = ans[row], fm = row.startsWith('fm'), hiRow = row.endsWith('Hi');
  if (!p.length) return { ok: false, why: '하나 이상 골라요.' };
  if (encSetEq(p, want)) return { ok: true, why: '' };
  const other = (fm ? 'pm' : 'fm') + (hiRow ? 'Hi' : 'Lo'), flip = row.slice(0, 2) + (hiRow ? 'Lo' : 'Hi');
  if (encSetEq(p, ans[other])) return { ok: false, why: fm ? 'FM 은 기울기가 아니라 m(t) 값(진폭)을 따라가요 — 값이 클수록 촘촘(고주파) (p.65).' : 'PM 은 m(t) 값이 아니라 기울기(dm/dt)를 따라가요 — 기울기가 클수록 촘촘 (p.64 · 65).' };
  if (encSetEq(p, ans[flip])) return { ok: false, why: `고 · 저가 바뀌었어요 — ${fm ? '값' : '기울기'}이 가장 클 때가 가장 고주파, 가장 작을 때가 가장 저주파.` };
  if (p.every(x => want.includes(x))) return { ok: false, why: '답이 여러 개예요 — 모두 골라요 (기출 지시문: "답이 여러 개일 경우 모두").' };
  if (fm && p.some(x => /^p[\d.]+$/.test(x) && want.some(w => w.startsWith(x) && w !== x))) return { ok: false, why: 'FM 은 값을 봐요 — 점프 순간이 아니라 값이 가장 큰(작은) 쪽, 직전 또는 직후를 골라요.' };
  if (!fm && want.some(w => w.startsWith('p')) && p.some(x => x.startsWith('s'))) return { ok: false, why: `세로로 ${hiRow ? '솟는' : '뚝 떨어지는'} 순간의 기울기가 어떤 구간보다 ${hiRow ? '커요' : '작아요'} — 그 순간을 골라요.` };
  if (!fm && want.every(w => w.startsWith('s')) && p.some(x => x.startsWith('p'))) return { ok: false, why: 'PM 은 기울기 — 기울기는 구간마다 정해져요. 기울기가 가장 큰(작은) 구간을 골라요.' };
  return ENC_NO;
}
// m(t) 값 (점프 지점에서는 오른쪽 값)
function encMAt(segs, t) {
  for (const s of segs) if (t >= s.t0 && t < s.t1) return s.a + (s.b - s.a) * (t - s.t0) / (s.t1 - s.t0);
  return segs[segs.length - 1].b;
}

// ── 계산 문제 ──
const ENC_CALC_KINDS = ['log', 'pow', 'qam', 'rate', 'rev', 'angle', 'nyq', 'psk', 'pcmL'];
function encLog2(x) { return Math.round(Math.log2(x)); }
function encCalcMake(kind, p) {
  const S = p.S, L = p.S ? encLog2(p.S) : 0;
  switch (kind) {
    case 'log': return { q: `신호 종류가 <b>${S}</b>가지인 멀티레벨 변조에서 신호 하나에 담기는 데이터 비트 수 L 은?`, src: 'p.28', fields: [{ k: 'a', label: 'L (비트)', ans: L }] };
    case 'pow': return { q: `신호 하나에 <b>${p.L}</b>비트를 담으려면 신호 종류가 몇 가지 필요한가?`, src: 'p.27 · 28', fields: [{ k: 'a', label: 'S (가지)', ans: 2 ** p.L }] };
    case 'qam': return { q: `진폭 <b>${p.a}</b>가지와 위상 <b>${p.ph}</b>가지를 섞은 QAM 의 신호 종류 수 S 와 신호 하나의 비트 수 L 은?`, src: 'p.35', fields: [{ k: 'a', label: 'S (가지)', ans: p.a * p.ph }, { k: 'b', label: 'L (비트)', ans: encLog2(p.a * p.ph) }] };
    case 'rate': return { q: `${S}-QAM 으로 1초에 신호를 <b>${p.B}</b>개 보낸다(Baud rate ${p.B}). Bit rate(bps)는?`, src: 'p.28 · 35', fields: [{ k: 'a', label: 'Bit rate (bps)', ans: p.B * L }] };
    case 'rev': return { q: `Baud rate 가 <b>${p.B}</b>, Bit rate 가 <b>${p.B * L}</b> bps 이다. 신호 하나의 비트 수 L 과 신호 종류 수 S 는?`, src: 'p.28 · 35', fields: [{ k: 'a', label: 'L (비트)', ans: L }, { k: 'b', label: 'S (가지)', ans: S }] };
    case 'angle': return { q: `<b>${p.sec}</b>초 동안 각도가 <b>${p.deg}°</b> 변했다. 주기 신호 수와 주파수(Hz)는?`, src: 'p.63', fields: [{ k: 'a', label: '주기 신호 수', ans: p.deg / 360 }, { k: 'b', label: '주파수 (Hz)', ans: p.deg / 360 / p.sec }] };
    case 'nyq': return { q: `주파수가 <b>${p.lo}Hz ~ ${p.hi}Hz</b> 인 아날로그 데이터를 원래대로 표현하려면 1초에 적어도 몇 번 표본화해야 하는가?`, src: 'p.41', fields: [{ k: 'a', label: '초당 표본 수', ans: 2 * p.hi }] };
    case 'psk': return { q: `위상 <b>${p.n}</b>가지를 쓰는 PSK 에서 신호점 사이 균일 각도는 몇 도인가?`, src: 'p.33', fields: [{ k: 'a', label: '각도 (°)', ans: 360 / p.n }] };
    case 'pcmL': return { q: `PCM 에서 양자화 비트 수가 <b>${p.n}</b>이면 양자화 레벨 수 L 은?`, src: 'p.44 · 54', fields: [{ k: 'a', label: 'L (개)', ans: 2 ** p.n }] };
  }
  return null;
}
function encCalcCheck(kind, k, raw, p) {
  const t = String(raw == null ? '' : raw).trim();
  if (t === '') return { ok: false, why: '빈칸이에요.' };
  const x = encParseNum(t);
  if (x == null) return { ok: false, why: '숫자로 적어 주세요.' };
  const f = encCalcMake(kind, p).fields.find(z => z.k === k), eq = y => encMilli(x) === encMilli(y);
  if (eq(f.ans)) return { ok: true, why: '' };
  const S = p.S, L = S ? encLog2(S) : 0;
  if (kind === 'log') {
    if (eq(S / 2)) return { ok: false, why: `S ÷ 2 가 아니라 L = log₂S — 2^L = ${S} 인 L = ${L} (p.28).` };
    if (eq(Math.sqrt(S))) return { ok: false, why: `제곱근이 아니라 log₂S = ${L} (p.28).` };
  }
  if (kind === 'pow') {
    if (eq(2 * p.L)) return { ok: false, why: `2 × L 이 아니라 2^L = ${2 ** p.L} (L = log₂S 를 거꾸로, p.28).` };
    if (eq(p.L * p.L)) return { ok: false, why: `L² 이 아니라 2^L = ${2 ** p.L}.` };
  }
  if (kind === 'qam') {
    if (k === 'a' && eq(p.a + p.ph)) return { ok: false, why: `진폭과 위상을 섞으니 곱해요 — ${p.a} × ${p.ph} = ${p.a * p.ph} (8-QAM = 진폭 2 × 위상 4, p.35).` };
    if (k === 'b' && eq(p.a * p.ph)) return { ok: false, why: `그건 신호 종류 수예요 — 비트 수는 log₂${p.a * p.ph} = ${encLog2(p.a * p.ph)}.` };
  }
  if (kind === 'rate') {
    if (eq(p.B * S)) return { ok: false, why: `신호 종류 수(${S})가 아니라 신호 하나의 비트 수 log₂${S} = ${L} 를 곱해요 — ${p.B} × ${L} = ${p.B * L} (p.35: 8-QAM, Baud 8 → 24).` };
    if (eq(p.B / L)) return { ok: false, why: `나누지 말고 곱해요 — Bit rate = Baud × L = ${p.B * L}.` };
  }
  if (kind === 'rev') {
    if (k === 'b' && eq(L)) return { ok: false, why: `그건 L 이에요 — S = 2^L = ${S}.` };
    if (k === 'b' && eq(2 * L)) return { ok: false, why: `2 × L 이 아니라 2^L = ${S}.` };
    if (k === 'a' && eq(p.B * L * p.B)) return { ok: false, why: `L = Bit rate ÷ Baud = ${p.B * L} ÷ ${p.B} = ${L}.` };
  }
  if (kind === 'angle') {
    if (k === 'b' && eq(p.deg / 360)) return { ok: false, why: `그건 주기 신호 수예요 — 주파수는 1초당이라 ÷ ${p.sec}초 = ${p.deg / 360 / p.sec} (p.63).` };
    if (k === 'b' && eq(p.deg / p.sec)) return { ok: false, why: `÷ 360° 를 빠뜨렸어요 — ${p.deg} / ${p.sec} / 360 = ${p.deg / 360 / p.sec} (p.63).` };
    if (k === 'a' && eq(p.deg / 360 / p.sec)) return { ok: false, why: `그건 주파수예요 — 주기 신호 수 = 각도 ÷ 360° = ${p.deg / 360}.` };
  }
  if (kind === 'nyq') {
    if (eq(p.hi)) return { ok: false, why: `최고 주파수의 두 배 이상이에요 — 2 × ${p.hi} = ${2 * p.hi} (p.41: 4000Hz → 8000번).` };
    if (eq(2 * (p.hi - p.lo))) return { ok: false, why: `범위 폭이 아니라 최고 주파수의 두 배 — 2 × ${p.hi} = ${2 * p.hi} (p.41).` };
    if (eq(p.hi / 2)) return { ok: false, why: `나누지 말고 두 배 — ${2 * p.hi} (p.41).` };
  }
  if (kind === 'psk') {
    if (eq(180 / p.n)) return { ok: false, why: `한 바퀴 360°(2π)를 ${p.n} 등분 — 360 / ${p.n} = ${360 / p.n} (p.33: 2π / n).` };
    if (eq(360 * p.n)) return { ok: false, why: `곱하지 말고 나눠요 — 360 / ${p.n} = ${360 / p.n}.` };
  }
  if (kind === 'pcmL') {
    if (eq(2 * p.n)) return { ok: false, why: `2n 이 아니라 2ⁿ = ${2 ** p.n} (p.44, 8비트 → 256 p.54).` };
    if (eq(p.n * p.n)) return { ok: false, why: `n² 이 아니라 2ⁿ = ${2 ** p.n}.` };
  }
  return ENC_NO;
}

const ENC_EXAMPLES = {
  pcmExams: [
    { tag: '2018 기말 7번', min: -5, max: 5, n: 3, vs: [-3.72, 4.76] },
    { tag: '2020 기말 6번', min: -16, max: 16, n: 4, vs: [-13.72, 4.76] },
  ],
  // 표본 값은 그림에서 어림(노트 예제와 같음) — 부호 칸만 낸다
  pcmLecture: [
    { tag: '수업 예제 1 · p.45~50', min: 0, max: 10, n: 3, vs: [4.3, 8.0, 9.5, 7.7, 4.3, 1.4, 0.5, 1.3, 2.8], codeOnly: true, approx: true },
    { tag: '수업 예제 2 · p.51~52', min: 0, max: 10, n: 2, vs: [4.3, 8.0, 9.5, 7.7, 4.3, 1.4, 0.5, 1.3, 2.8], codeOnly: true, approx: true },
  ],
  manLecture: { tag: '수업 예제 · p.20', bits: '101001' },
  angleExam: { tag: '2024 기말 6번', segs: [{ t0: 0, t1: 1, a: 0, b: 0.5 }, { t0: 1, t1: 2, a: -0.5, b: 0 }] },
  qamLecture: { tag: '수업 예제 · p.35', kind: 'rate', p: { S: 8, B: 8 } },
};

// ════════════════════════════════════════════════════════
//  무작위 문제
// ════════════════════════════════════════════════════════
function encPick(a) { return a[prRand(0, a.length - 1)]; }
const ENC_DELTAS = [0.5, 1, 1.25, 2, 2.5, 4, 5];
function encNewPcm(opt) {
  for (let tries = 0; tries < 500; tries++) {
    const n = opt.bits === 'mix' ? prRand(2, 4) : encPick([3, 4]);
    const delta = encPick(ENC_DELTAS), D = delta * 2 ** n;
    if (D > 64 || D < 4) continue;
    const signed = opt.range !== 'zero';
    if (signed && encMilli(D / 2) % 1) continue;
    const min = signed ? -D / 2 : 0, max = signed ? D / 2 : D;
    const cnt = prRand(2, 3), vs = [], dm = encMilli(delta);
    for (let i = 0; i < cnt; i++) {
      let v;
      for (let t = 0; t < 50; t++) {
        const k = prRand(0, 2 ** n - 1), frac = (i === 0 || Math.random() < 0.5) ? 0.55 + Math.random() * 0.4 : 0.03 + Math.random() * 0.9;
        v = Math.round((encMilli(min) + k * dm + frac * dm) / 10) / 100;   // 소수 둘째 자리
        if (encMilli(v) < encMilli(max) && encMilli(v) > encMilli(min) && (encMilli(v) - encMilli(min)) % dm !== 0 && !vs.includes(v)) break;
        v = null;
      }
      if (v != null) vs.push(v);
    }
    if (vs.length < 2) continue;
    return { min, max, n, vs };
  }
  return Object.assign({}, ENC_EXAMPLES.pcmExams[0]);
}
function encNewBits() { for (;;) { const n = prRand(6, 8); let b = ''; for (let i = 0; i < n; i++) b += Math.random() < 0.5 ? '0' : '1'; if (/0/.test(b) && /1/.test(b)) return b; } }
const ENC_MV = [-1, -0.5, 0, 0.5, 1];
function encNewAngle() {
  for (let tries = 0; tries < 2000; tries++) {
    const T = encPick([2, 3, 3, 4]), segs = [];
    let jumps = 0;
    for (let i = 0; i < T; i++) {
      let a;
      if (i === 0) a = encPick(ENC_MV);
      else if (jumps < 2 && Math.random() < 0.35) { a = encPick(ENC_MV); if (a !== segs[i - 1].b) jumps++; }
      else a = segs[i - 1].b;
      segs.push({ t0: i, t1: i + 1, a, b: encPick(ENC_MV) });
    }
    // 같은 기울기로 이어지는 구간은 합친다(보기를 줄이려고)
    const m = [segs[0]];
    for (let i = 1; i < segs.length; i++) {
      const p = m[m.length - 1], s = segs[i];
      if (p.b === s.a && encSlope(p) === encSlope(s) && Math.random() < 0.7) m[m.length - 1] = { t0: p.t0, t1: s.t1, a: p.a, b: s.b };
      else m.push(s);
    }
    const ans = encAngleAnswer(m), vals = encAngleValues(m), mv = vals.map(x => encMilli(x.v));
    const hi = Math.max(...mv), lo = Math.min(...mv);
    if (hi === lo) continue;
    if (m.some(s => s.a === s.b && (encMilli(s.a) === hi || encMilli(s.a) === lo))) continue;   // 평평한 구간이 최대 · 최소면 뺌
    if (ans.fmHi.length > 2 || ans.fmLo.length > 2 || ans.pmHi.length > 3 || ans.pmLo.length > 3) continue;
    if (m.every(s => s.a === s.b)) continue;
    const jj = encJumps(m);   // 같은 쪽 점프가 둘이면 '어느 쪽이 더 가파른가'가 애매해서 뺌 (둘 다 세로선)
    if (jj.filter(x => x.d > 0).length > 1 || jj.filter(x => x.d < 0).length > 1) continue;
    return { segs: m, T };
  }
  return { segs: ENC_EXAMPLES.angleExam.segs, T: 2 };
}
function encNewCalc() {
  const kind = encPick(ENC_CALC_KINDS);
  const p = {};
  if (kind === 'log' || kind === 'rate' || kind === 'rev') p.S = encPick([4, 8, 16, 32, 64, 128, 256]);
  if (kind === 'rate' || kind === 'rev') p.B = encPick([8, 100, 1000, 2400, 4000]);
  if (kind === 'pow') p.L = prRand(2, 8);
  if (kind === 'qam') { p.a = encPick([2, 4]); p.ph = encPick([4, 8]); }
  if (kind === 'angle') { p.sec = encPick([2, 4, 5, 10]); p.deg = 360 * p.sec * prRand(2, 9); }
  if (kind === 'nyq') { p.lo = encPick([20, 50, 100, 300]); p.hi = encPick([3400, 4000, 8000, 10000, 20000, 22050]); }
  if (kind === 'psk') p.n = encPick([2, 4, 8, 16]);
  if (kind === 'pcmL') p.n = encPick([3, 4, 8, 10, 16]);
  return { kind, p };
}

// ════════════════════════════════════════════════════════
//  SVG 그리기
// ════════════════════════════════════════════════════════
function encSvg(w, h, inner, label, cls) { return `<svg class="enc-svg ${cls || ''}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escHtml(label || '')}">${inner}</svg>`; }
function encN(x) { return Math.round(x * 10) / 10; }
// PCM 그림: 표본 막대(초록 점), lv = 레벨 선 보이기, sol = 내린 레벨(노랑 점) · 부호
function encPcmSvg(c, lv, sol) {
  const P = encPcm(c.min, c.max, c.n), W = 640, H = c.n >= 4 ? 300 : 250, L0 = 60, R0 = 52, T0 = 16, B0 = 40, pw = W - L0 - R0, ph = H - T0 - B0;
  const y = v => T0 + (c.max - v) / (c.max - c.min) * ph, n = c.vs.length, x = i => L0 + (i + 0.6) * pw / (n + 0.2);
  let g = '';
  if (lv || sol) {
    P.levels.forEach(l => {
      g += `<line class="lv" x1="${L0}" x2="${W - R0 + 6}" y1="${encN(y(l.v))}" y2="${encN(y(l.v))}"/><text class="tl" x="${L0 - 6}" y="${encN(y(l.v) + 4)}" text-anchor="end">${encFmt(l.v)}</text>`;
      if (P.L <= 16) g += `<text class="tc" x="${W - R0 + 10}" y="${encN(y(l.v + P.delta / 2) + 4)}">${l.code}</text>`;
    });
  }
  g += `<line class="lv top" x1="${L0}" x2="${W - R0 + 6}" y1="${encN(y(c.max))}" y2="${encN(y(c.max))}"/><text class="tl" x="${L0 - 6}" y="${encN(y(c.max) + 4)}" text-anchor="end">${encFmt(c.max)}</text>`;
  if (!(lv || sol)) g += `<line class="lv top" x1="${L0}" x2="${W - R0 + 6}" y1="${encN(y(c.min))}" y2="${encN(y(c.min))}"/><text class="tl" x="${L0 - 6}" y="${encN(y(c.min) + 4)}" text-anchor="end">${encFmt(c.min)}</text>`;
  const base = c.min < 0 && c.max > 0 ? 0 : c.min;
  g += `<line class="ax" x1="${L0}" x2="${W - R0 + 6}" y1="${encN(y(base))}" y2="${encN(y(base))}"/><line class="ax" x1="${L0}" x2="${L0}" y1="${T0 - 6}" y2="${H - B0 + 4}"/>`;
  g += `<text class="tl b" x="${L0 + 4}" y="${T0 - 4}">진폭</text>`;
  c.vs.forEach((v, i) => {
    const s = encPcmSample(v, c.min, c.max, c.n), xi = encN(x(i));
    g += `<line class="stem" x1="${xi}" x2="${xi}" y1="${encN(y(base))}" y2="${encN(y(v))}"/><circle class="dot" cx="${xi}" cy="${encN(y(v))}" r="5"/>`;
    g += `<text class="tv" x="${xi + 8}" y="${encN(y(v) + (v >= base ? -6 : 14))}">${c.approx ? '≈' : ''}${encNum(v)}</text>`;
    g += `<text class="tn" x="${xi}" y="${H - B0 + 18}" text-anchor="middle">${i + 1}</text>`;
    if (sol) g += `<circle class="dot2" cx="${xi}" cy="${encN(y(s.level))}" r="4.5"/><text class="tcode" x="${xi}" y="${H - 6}" text-anchor="middle">${s.code}</text>`;
  });
  return encSvg(W, H, g, 'PCM 표본 그림', 'enc-pcm');
}
// 맨체스터 그림: rows = [['클락', halves], ['데이터', halves(비트 높이)], ['맨체스터', halves]], bad = 틀린 비트 번호, click = 맨체스터 줄을 눌러 바꾸기
function encManSvg(bits, man, o) {
  const n = bits.length, bw = 64, L0 = 84, W = L0 + n * bw + 16, rows = [];
  if (o.clock) rows.push(['클락', Array.from({ length: 2 * n }, (_, i) => (i % 2 ? 0 : 1))]);
  if (o.data) rows.push(['데이터', [...bits].flatMap(b => [+b, +b])]);
  rows.push(['맨체스터', man]);
  const rh = 58, T0 = o.data ? 22 : 10, H = T0 + rows.length * rh + 6;
  let g = '';
  for (let i = 0; i <= n; i++) g += `<line class="grid" x1="${L0 + i * bw}" x2="${L0 + i * bw}" y1="${T0 - 4}" y2="${H - 4}"/>`;
  (o.bad || []).forEach(i => { g += `<rect class="badbg" x="${L0 + i * bw + 1}" y="${T0 + (rows.length - 1) * rh}" width="${bw - 2}" height="${rh - 6}"/>`; });
  if (o.data) [...bits].forEach((b, i) => { g += `<text class="tbit" x="${L0 + i * bw + bw / 2}" y="${T0 - 7}" text-anchor="middle">${b}</text>`; });
  rows.forEach(([nm, hv], r) => {
    const top = T0 + r * rh + 8, bot = top + rh - 22, mid = (top + bot) / 2, yy = v => (v ? top : bot);
    g += `<text class="tl b" x="${L0 - 10}" y="${mid + 4}" text-anchor="end">${nm}</text><line class="base" x1="${L0}" x2="${W - 8}" y1="${mid}" y2="${mid}"/>`;
    let d = '', prev = null;
    for (let i = 0; i < 2 * n; i++) {
      const v = hv[i], x0 = L0 + i * bw / 2, x1 = x0 + bw / 2;
      if (v == null) { prev = null; continue; }
      if (prev == null) d += `M${x0} ${yy(v)}`; else if (prev !== v) d += `L${x0} ${yy(v)}`;
      d += `L${x1} ${yy(v)}`; prev = v;
    }
    if (d) g += `<path class="${nm === '맨체스터' ? 'sig' : 'sig2'}" d="${d}"/>`;
    if (o.click && nm === '맨체스터') for (let i = 0; i < 2 * n; i++) g += `<rect class="hit" data-h="${i}" x="${L0 + i * bw / 2}" y="${top - 6}" width="${bw / 2}" height="${bot - top + 12}" onclick="encManClick(${i}, event)"><title>${Math.floor(i / 2) + 1}번째 비트 ${i % 2 ? '뒤' : '앞'} 반 — 위쪽을 누르면 High, 아래쪽은 Low</title></rect>`;
  });
  return encSvg(W, H, g, '맨체스터 파형', 'enc-man');
}
// m(t) 꺾은선 그림 (기출 2024-6 꼴)
function encMSvg(segs, T, lbl) {
  const W = 640, H = 170, L0 = 56, R0 = 20, T0 = 14, B0 = 30, pw = W - L0 - R0, ph = H - T0 - B0;
  const ym = Math.max(0.5, ...segs.flatMap(s => [Math.abs(s.a), Math.abs(s.b)]));
  const x = t => encN(L0 + t / T * pw), y = v => encN(T0 + (ym - v) / (2 * ym) * ph);
  let g = '';
  for (let t = 0; t <= T; t++) g += `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${T0}" y2="${H - B0}"/><text class="tl" x="${x(t)}" y="${H - B0 + 18}" text-anchor="middle">${t}</text>`;
  for (let v = -ym; v <= ym + 1e-9; v += 0.5) g += `<text class="tl" x="${L0 - 8}" y="${encN(y(v) + 4)}" text-anchor="end">${encNum(v)}</text><line class="${v === 0 ? 'ax' : 'lv'}" x1="${L0}" x2="${W - R0}" y1="${y(v)}" y2="${y(v)}"/>`;
  g += `<text class="tl" x="${L0 - 8}" y="${H - B0 + 18}" text-anchor="end">t(초)</text>`;
  segs.forEach((s, i) => {
    g += `<line class="mline" x1="${x(s.t0)}" y1="${y(s.a)}" x2="${x(s.t1)}" y2="${y(s.b)}"/>`;
    if (i && segs[i - 1].b !== s.a) g += `<line class="mline" x1="${x(s.t0)}" y1="${y(segs[i - 1].b)}" x2="${x(s.t0)}" y2="${y(s.a)}"/>`;
  });
  return encSvg(W, H, g, lbl || '아날로그 데이터 m(t)', 'enc-m');
}
// 변조 파형: mode 'carrier' | 'fm' | 'pm' | 'fmInv' | 'pmInv', sig = { T, m(t), dm(t) }
function encModPath(sig, mode, W, H, L0) {
  const T = sig.T, N = Math.round(500 * T), fc = 5, dt = T / N, pw = W - L0 - 20, mid = H / 2, amp = H / 2 - 4;
  let mAbs = 1e-9, dAbs = 1e-9;
  for (let i = 0; i <= N; i++) { const t = i * dt; mAbs = Math.max(mAbs, Math.abs(sig.m(t))); dAbs = Math.max(dAbs, Math.abs(sig.slope(t))); }
  let ph = 0, d = '';
  for (let i = 0; i <= N; i++) {
    const t = i * dt;
    let f = fc;
    if (mode === 'fm' || mode === 'fmInv') f = fc * (1 + 0.6 * (mode === 'fmInv' ? -1 : 1) * sig.m(t) / mAbs);
    if (mode === 'pm' || mode === 'pmInv') f = fc * (1 + 0.6 * (mode === 'pmInv' ? -1 : 1) * sig.d(t) / dAbs);
    f = Math.min(fc * 2.2, Math.max(fc * 0.18, f));
    const yv = mid - amp * Math.sin(ph);
    d += `${i ? 'L' : 'M'}${encN(L0 + t / T * pw)} ${encN(yv)}`;
    ph += 2 * Math.PI * f * dt;
  }
  return d;
}
// 꺾은선 → 그리기용 신호 (점프는 0.12초 동안 가파른 기울기로 바꿔 '아주 높은 · 낮은 주파수'로 보이게)
function encSigFromSegs(segs, T) {
  const w = 0.12, J = encJumps(segs);
  const slope = t => { for (const s of segs) if (t >= s.t0 && t < s.t1) return (s.b - s.a) / (s.t1 - s.t0); return 0; };
  return {
    T, m: t => encMAt(segs, t), slope,
    d: t => { for (const j of J) if (Math.abs(t - j.t) < w / 2) return (j.d / ENC_S) / w; return slope(t); },
  };
}
function encSigSine(T) { const k = 2 * Math.PI / 2; return { T, m: t => Math.sin(k * t), slope: t => k * Math.cos(k * t), d: t => k * Math.cos(k * t) }; }
function encModSvg(sig, mode, label, knots) {
  const W = 640, H = 64, L0 = 56;
  let g = `<text class="tl b" x="${L0 - 8}" y="${H / 2 + 4}" text-anchor="end">${escHtml(label)}</text>`;
  (knots || []).forEach(t => { const xx = encN(L0 + t / sig.T * (W - L0 - 20)); g += `<line class="grid" x1="${xx}" x2="${xx}" y1="0" y2="${H}"/>`; });
  g += `<path class="${mode === 'carrier' ? 'sig2' : 'sig'}" d="${encModPath(sig, mode, W, H, L0)}"/>`;
  return encSvg(W, H, g, label + ' 파형', 'enc-mod');
}
function encMSineSvg(T) {
  const W = 640, H = 120, L0 = 56, sig = encSigSine(T), pw = W - L0 - 20;
  let d = '';
  for (let i = 0; i <= 400; i++) { const t = i / 400 * T; d += `${i ? 'L' : 'M'}${encN(L0 + t / T * pw)} ${encN(H / 2 - (H / 2 - 10) * sig.m(t))}`; }
  let g = `<line class="ax" x1="${L0}" x2="${W - 20}" y1="${H / 2}" y2="${H / 2}"/><text class="tl b" x="${L0 - 8}" y="${H / 2 + 4}" text-anchor="end">m(t)</text><path class="mline" fill="none" d="${d}"/>`;
  for (let t = 0; t <= T; t++) g += `<line class="grid" x1="${encN(L0 + t / T * pw)}" x2="${encN(L0 + t / T * pw)}" y1="4" y2="${H - 16}"/><text class="tl" x="${encN(L0 + t / T * pw)}" y="${H - 3}" text-anchor="middle">${t}</text>`;
  return encSvg(W, H, g, '아날로그 데이터 m(t) (사인)', 'enc-m');
}
// 디지털 변조 파형: syms = [{ a(진폭 0~1), f(한 칸 주기 수), p(위상 도) }]
function encDigSvg(syms, labels) {
  const sw = 92, L0 = 12, W = L0 + syms.length * sw + 12, H = 120, mid = 66, amp = 44;
  let g = `<line class="base" x1="${L0}" x2="${W - 8}" y1="${mid}" y2="${mid}"/>`;
  syms.forEach((s, i) => {
    const x0 = L0 + i * sw;
    g += `<line class="grid" x1="${x0}" x2="${x0}" y1="10" y2="${H - 6}"/>`;
    if (labels) g += `<text class="tbit" x="${x0 + sw / 2}" y="14" text-anchor="middle">${labels[i]}</text>`;
    let d = '';
    for (let k = 0; k <= 120; k++) { const u = k / 120; d += `${k ? 'L' : 'M'}${encN(x0 + u * sw)} ${encN(mid - amp * s.a * Math.sin(2 * Math.PI * s.f * u + s.p * Math.PI / 180))}`; }
    g += `<path class="sig" d="${d}"/>`;
  });
  g += `<line class="grid" x1="${L0 + syms.length * sw}" x2="${L0 + syms.length * sw}" y1="10" y2="${H - 6}"/>`;
  return encSvg(W, H, g, '변조된 신호', 'enc-dig');
}
const ENC_DIG = {
  ASK: { name: 'ASK', sym: b => ({ a: b === '1' ? 1 : 0.4, f: 2, p: 0 }), legend: '1 = 큰 진폭 · 0 = 작은 진폭', src: 'p.26', what: '진폭만 바뀌고 주파수 · 위상은 그대로' },
  FSK: { name: 'FSK', sym: b => ({ a: 1, f: b === '1' ? 3 : 1.5, p: 0 }), legend: '1 = 높은 주파수(촘촘) · 0 = 낮은 주파수', src: 'p.29 · 30', what: '주파수만 바뀌고 진폭 · 위상은 그대로' },
  PSK: { name: 'PSK', sym: b => ({ a: 1, f: 2, p: b === '1' ? 0 : 180 }), legend: '이 문제에서는 1 = 위상 0° (위로 출발) · 0 = 위상 180° (아래로 출발)', src: 'p.31 · 32', what: '위상만 바뀌고 진폭 · 주파수는 그대로' },
  QAM: { name: 'QAM', what: '진폭과 위상이 함께 바뀌고 주파수는 그대로 (ASK + PSK)', src: 'p.34 · 35' },
};
const ENC_DIG_KEYS = ['ASK', 'FSK', 'PSK', 'QAM'];
// 8-QAM (p.35 성좌도: 오른쪽 000(안) 001(밖) · 위 010 011 · 왼쪽 100 101 · 아래 110 111)
function encQamSym(b3) { const k = parseInt(b3, 2); return { a: k % 2 ? 1 : 0.5, f: 2, p: [0, 90, 180, 270][k >> 1] }; }

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let ENC = null;
const ENC_VIEWS = [['pcm', '① PCM 부호화'], ['man', '② 맨체스터'], ['angle', '③ FM · PM 그래프'], ['digital', '④ 디지털 변조 · 계산'], ['trap', '⑤ 함정 OX']];
const ENC_CSS = `
  .enc-in { width: 92px; font-family: var(--mono); }
  .enc-in.wide { width: min(100%, 360px); letter-spacing: .06em; }
  .enc-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .enc-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .enc-given { font-size: 15px; line-height: 1.8; margin: 0 0 8px; }
  .enc-given .m { font-family: var(--mono); font-weight: 600; }
  .enc-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .enc-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .enc-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .enc-svg { display: block; width: 100%; max-width: 680px; height: auto; margin: 6px 0 10px; font-family: var(--mono); }
  .enc-svg .ax { stroke: var(--sub); stroke-width: 1.4; }
  .enc-svg .lv { stroke: #e7b4a8; stroke-width: 1; }
  .enc-svg .lv.top { stroke: var(--off-line); stroke-dasharray: 4 3; }
  .enc-svg .grid { stroke: var(--off-line); stroke-dasharray: 3 3; }
  .enc-svg .base { stroke: var(--line); }
  .enc-svg .stem { stroke: #d2462f; stroke-width: 4; }
  .enc-svg .dot { fill: #3E8A60; } .enc-svg .dot2 { fill: #e8b923; stroke: #8a6a00; stroke-width: 1; }
  .enc-svg text { font-size: 11px; fill: var(--sub); } .enc-svg .tl.b { font-family: var(--sans); font-weight: 700; fill: var(--ink); font-size: 12px; }
  .enc-svg .tv { fill: var(--ink); font-weight: 600; } .enc-svg .tc { fill: var(--ink); font-size: 10.5px; } .enc-svg .tcode { fill: #c23a1e; font-weight: 600; font-size: 12px; }
  .enc-svg .tn { fill: var(--faint); } .enc-svg .tbit { fill: var(--ink); font-weight: 700; font-size: 14px; }
  .enc-svg .sig { fill: none; stroke: #c23a1e; stroke-width: 2; } .enc-svg .sig2 { fill: none; stroke: var(--ink); stroke-width: 1.4; }
  .enc-svg .mline { stroke: var(--ink); stroke-width: 2.6; fill: none; }
  .enc-svg .hit { fill: transparent; cursor: pointer; } .enc-svg .hit:hover { fill: rgba(143, 209, 168, .25); }
  .enc-svg .badbg { fill: var(--bad-bg); }
  .enc-tbl td.k, .enc-tbl th.k { font-family: var(--sans); font-weight: 700; white-space: nowrap; }
  .enc-why { list-style: none; padding: 0; margin: 6px 0 0; } .enc-why li { padding: 3px 0; } .enc-why li b { font-family: var(--sans); }
  .enc-steps { margin: 6px 0 8px; padding-left: 20px; } .enc-steps li { margin: 2px 0; }
  .enc-qs { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px 14px; align-items: center; max-width: 640px; }
  .enc-qs label { font-size: 14px; line-height: 1.5; }
  .enc-rows { display: grid; gap: 10px; margin: 6px 0 4px; }
  .enc-row { display: grid; grid-template-columns: 140px 1fr; gap: 8px; align-items: start; }
  .enc-row .h { font-size: 13px; font-weight: 700; padding-top: 7px; } .enc-row .h.ok { color: var(--ok); } .enc-row .h.ng { color: var(--bad); }
  .enc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .enc-chip { min-height: 34px; padding: 4px 10px; border: 1px solid var(--off-line); border-radius: 999px; background: var(--card); font: inherit; font-size: 13px; cursor: pointer; }
  .enc-chip[aria-pressed="true"] { background: var(--ink); color: var(--band-ink); border-color: var(--ink); }
  .enc-chip.ans { outline: 2px solid var(--ok); outline-offset: 1px; }
  .enc-picks { display: grid; gap: 8px; margin: 6px 0; }
  .enc-pickb { display: grid; grid-template-columns: 36px 1fr; align-items: center; gap: 6px; border: 1px solid var(--off-line); border-radius: 12px; background: var(--card); padding: 4px 8px; cursor: pointer; text-align: left; font: inherit; }
  .enc-pickb b { font-size: 18px; text-align: center; } .enc-pickb .enc-svg { margin: 0; }
  .enc-pickb.ok { background: var(--hl); border-color: var(--hl); } .enc-pickb.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .enc-pickb:disabled { cursor: default; }
  .enc-pickm { cursor: default; border-color: transparent; }
  .enc-pickb:not(.enc-pickm) { min-height: 56px; }
  .enc-btns { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 10px; }
  .enc-btns button { min-width: 74px; min-height: 44px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 15px; font-weight: 800; cursor: pointer; }
  .enc-btns button.on { background: var(--ink); color: var(--band-ink); border-color: var(--ink); }
  .enc-btns button.ok { background: var(--hl); border-color: var(--hl); color: var(--ink); } .enc-btns button.ng { background: var(--bad-bg); border-color: var(--bad-bg); color: var(--ink); }
  .enc-btns kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .enc-ox { font-size: 16px; line-height: 1.75; margin: 4px 0 12px; }
  .enc-oxb { display: flex; gap: 10px; }
  .enc-oxb button { min-width: 86px; min-height: 48px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
  .enc-oxb button.ok { background: var(--hl); border-color: var(--hl); } .enc-oxb button.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .enc-oxb button:disabled { cursor: default; } .enc-oxb kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .enc-prog { font-size: 12px; color: var(--sub); margin-bottom: 8px; font-family: var(--mono); }
  .enc-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  .enc-scroll { overflow-x: auto; }
  @media (max-width: 560px) {
    .enc-tbl { width: 100%; table-layout: fixed; }
    .enc-tbl th, .enc-tbl td { padding: 6px 3px; font-size: 12px; }
    .enc-tbl .enc-in { width: 100%; min-width: 0; box-sizing: border-box; font-size: 15px; }
    .enc-tbl .w { display: none; }
    .enc-row { grid-template-columns: 1fr; gap: 4px; } .enc-row .h { padding-top: 0; }
    .enc-qs { grid-template-columns: 1fr; gap: 4px 0; } .enc-qs .enc-in { width: 120px; }
    .enc-qs .enc-in.wide { width: 100%; box-sizing: border-box; }
  }
`;
const ENC_OPT0 = { range: 'signed', bits: 'exam', lv: 'off', manDir: 'mix', clock: 'show', angleKind: 'mix', digKind: 'mix' };
function encLoadOpt() {
  try { const o = JSON.parse(localStorage.getItem('encOpt') || 'null'); if (o && typeof o === 'object') return Object.assign({}, ENC_OPT0, o); } catch (e) { /* 저장소 없음 */ }
  return Object.assign({}, ENC_OPT0);
}
function encSaveOpt() { try { localStorage.setItem('encOpt', JSON.stringify(ENC.opt)); } catch (e) { /* 무시 */ } }
function encMount(root) {
  ENC = { view: 'pcm', opt: encLoadOpt(), st: null, ex: { pcm: 0, lec: 0 } };
  root.innerHTML = `<style>${ENC_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="enc-views"></div>
      <div class="enc-opts" id="enc-opts"></div>
      <div class="pr-sub" style="margin-top:10px">칸에서 Enter = 다음 빈칸, 다 채우면 채점 · 모두 맞으면 Enter = 다음 문제. 고르는 문제는 숫자 키(1~4)로도 고릅니다. 설정은 브라우저에 기억합니다.</div>
    </div>
    <div id="enc-main"></div>`;
  encSetView('pcm');
}
function encSeg(k, pairs) { return `<div class="pr-seg">${pairs.map(([v, nm]) => `<button class="${ENC.opt[k] === v ? 'active' : ''}" onclick="encSetOpt('${k}', '${v}')">${nm}</button>`).join('')}</div>`; }
function encRenderOpts() {
  const v = ENC.view;
  let h = '';
  if (v === 'pcm') h = `<span class="k">범위</span>${encSeg('range', [['signed', '−A ~ +A (기출형)'], ['zero', '0 ~ D (수업 예제형)']])}
    <span class="k">비트 수</span>${encSeg('bits', [['exam', '3 · 4비트 (기출)'], ['mix', '2 ~ 4비트 섞기']])}
    <span class="k">레벨 선</span>${encSeg('lv', [['off', '풀이에서만'], ['on', '문제 그림에 미리 보이기']])}`;
  if (v === 'man') h = `<span class="k">문제</span>${encSeg('manDir', [['mix', '섞기'], ['draw', '비트 → 파형 그리기'], ['read', '파형 → 비트 읽기']])}
    <span class="k">클락 줄</span>${encSeg('clock', [['show', '보이기 (p.20 처럼)'], ['hide', '숨기기']])}`;
  if (v === 'angle') h = `<span class="k">문제</span>${encSeg('angleKind', [['mix', '섞기'], ['time', '고 · 저주파 시간 (기출형)'], ['wave', '파형 고르기']])}`;
  if (v === 'digital') h = `<span class="k">문제</span>${encSeg('digKind', [['mix', '섞기'], ['wave', '파형 → 방식'], ['calc', '멀티레벨 · 주파수 계산']])}`;
  document.getElementById('enc-opts').innerHTML = h;
}
function encSetOpt(k, v) { ENC.opt[k] = v; encSaveOpt(); encRenderOpts(); if (k === 'lv') encRender(); else encNext(); }
function encSetView(v) {
  ENC.view = v;
  document.getElementById('enc-views').innerHTML = ENC_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="encSetView('${id}')">${nm}</button>`).join('');
  encRenderOpts();
  encNext();
}
function encMain() { return document.getElementById('enc-main'); }
function encMode() { return ENC_MODES[ENC.view]; }
function encNext() { encMode().make(); encRender(); }
function encRender() { encMode().render(); }
function encCheck() {
  encMode().check(); encRender();
  const bad = encMain().querySelector('input.enc-in.ng'), res = encMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function encReveal() { ENC.st.revealed = true; encRender(); }
function encAllOk() { const S = ENC.st; return !!S && !!S.marks && Object.keys(S.marks).length > 0 && Object.values(S.marks).every(Boolean); }
function encKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (encAllOk()) { encNext(); encFocusFirst(); return; }
  const ins = [...encMain().querySelectorAll('input.enc-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    if (nx) { nx.focus(); return; }
  }
  encCheck();
}
function encFocusFirst() { const x = encMain().querySelector('input.enc-in'); if (x) x.focus(); }
function encInput(key, ph, mode, cls) {
  const S = ENC.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num enc-in${cls ? ' ' + cls : ''}${mk}" data-k="${key}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" inputmode="${mode || 'decimal'}"
    aria-label="${escHtml(S.labels && S.labels[key] || key)}" oninput="encOnInput('${key}', this.value)" onkeydown="encKey(event)">`;
}
function encOnInput(k, v) { ENC.st.vals[k] = v; if (ENC.view === 'man' && k === 'man') encManLive(); }
function encActions(extra) {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="encCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="encReveal()">👀 풀이 보기</button>
    <button class="pr-btn" onclick="encNext()">다음 문제 →</button>${extra || ''}</div>`;
}
function encResult() {
  const S = ENC.st;
  if (!S.marks) return '';
  const keys = Object.keys(S.marks), ok = keys.filter(k => S.marks[k]).length;
  if (ok === keys.length) return `<div class="pr-result good"><b>🎉 모두 정답입니다!</b> ${ok} / ${keys.length} · Enter = 다음 문제</div>`;
  const list = keys.filter(k => !S.marks[k]).map(k => `<li><b>${escHtml(S.labels[k])}</b> — ${S.whys[k] ? escHtml(S.whys[k]) : '다시 계산해 보세요.'}</li>`).join('');
  return `<div class="pr-result bad"><b>채점 결과</b> ${ok} / ${keys.length} 정답 · 빨간 칸을 고쳐 Enter 로 다시 채점하세요.<ul class="enc-why">${list}</ul></div>`;
}
function encTag(c) { return c && c.tag ? `<span class="pr-chip">${escHtml(c.tag)}</span> ` : ''; }

// ── ① PCM ──
function encMakePcm(c) {
  const cs = c || encNewPcm(ENC.opt);
  const labels = { delta: '양자화 간격 δ' };
  cs.vs.forEach((v, i) => { labels['lv' + i] = `표본 ${i + 1} (${encNum(v)}) · 레벨 값`; labels['cd' + i] = `표본 ${i + 1} (${encNum(v)}) · 부호`; });
  ENC.st = { c: cs, vals: {}, marks: null, whys: null, revealed: false, labels };
}
function encPcmExam() { const e = ENC_EXAMPLES.pcmExams[ENC.ex.pcm++ % 2]; encMakePcm(Object.assign({}, e)); encRender(); encFocusFirst(); }
function encPcmLecture() { const e = ENC_EXAMPLES.pcmLecture[ENC.ex.lec++ % 2]; encMakePcm(Object.assign({}, e)); encRender(); encFocusFirst(); }
function encRenderPcm() {
  const S = ENC.st, c = S.c, P = encPcm(c.min, c.max, c.n), done = !!(S.marks || S.revealed);
  const rows = c.vs.map((v, i) => `<tr><td class="k">${i + 1}</td><td class="w">${c.approx ? '≈' : ''}${encNum(v)}</td>${c.codeOnly ? '' : `<td>${encInput('lv' + i, '레벨')}</td>`}<td>${encInput('cd' + i, encBin(0, c.n), 'numeric')}</td></tr>`).join('');
  const sol = !done ? '' : `<div class="pr-answer"><b>풀이</b>
    <ol class="enc-steps">
      <li>D = ${encNum(c.max)} − (${encNum(c.min)}) = <b>${encNum(P.D)}</b>, 레벨 수 L = 2<sup>${c.n}</sup> = <b>${P.L}</b> (p.44)</li>
      <li>δ = D / 2ⁿ = ${encNum(P.D)} / ${P.L} = <b>${encNum(P.delta)}</b></li>
      <li>레벨은 가장 작은 값 ${encFmt(c.min)} 부터 δ 간격: ${P.levels.length <= 8 ? P.levels.map(l => `${encFmt(l.v)}(${l.code})`).join(' · ') : `${encFmt(P.levels[0].v)}(${P.levels[0].code}) · ${encFmt(P.levels[1].v)}(${P.levels[1].code}) · … · ${encFmt(P.levels[P.L - 1].v)}(${P.levels[P.L - 1].code})`}</li>
      <li>표본은 <b>바로 아래 레벨로 내려</b> 그 번호를 ${c.n}비트로 (p.49 · 52 예제)</li>
    </ol>
    <div class="pr-tablewrap"><table class="pr-table enc-tbl"><tr><th class="k">표본</th><th>값</th><th class="w">(값 − 최솟값) ÷ δ</th><th>내림</th><th>레벨</th><th>부호</th></tr>
    ${c.vs.map((v, i) => { const s = encPcmSample(v, c.min, c.max, c.n); return `<tr><td class="k">${i + 1}</td><td>${encNum(v)}</td><td class="w">${encNum((encMilli(v) - encMilli(c.min)) / ENC_S)} ÷ ${encNum(P.delta)} = ${(Math.round((encMilli(v) - encMilli(c.min)) / encMilli(P.delta) * 1000) / 1000)}</td><td>${s.k}</td><td><b>${encFmt(s.level)}</b></td><td><b>${s.code}</b></td></tr>`; }).join('')}</table></div>
    ${c.approx ? '<div class="enc-note">수업 예제의 표본 값은 그림에서 어림한 값입니다(슬라이드에 숫자 없음). 부호는 슬라이드 그대로입니다.</div>' : ''}</div>`;
  encMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">① PCM 부호화</h3>
    <div class="enc-given">${encTag(c)}진폭이 <span class="m">${encNum(c.min)} ~ ${encNum(c.max)}</span> 인 아날로그 데이터를 PCM 으로 바꾼다. 표본은 <span class="m">${c.n}</span>비트 데이터로 변환된다.
      ${c.codeOnly ? '표본마다 부호를 쓰시오.' : '양자화 간격 δ 와, 표본마다 양자화 레벨 값 · 부호를 쓰시오.'}</div>
    ${encPcmSvg(c, ENC.opt.lv === 'on', done)}
    <div class="enc-qs" style="margin-bottom:8px"><label for="enc-delta">양자화 간격 <b>δ</b></label><div>${encInput('delta', '').replace('<input ', '<input id="enc-delta" ')}</div></div>
    <div class="pr-tablewrap"><table class="pr-table enc-tbl"><tr><th class="k">표본</th><th class="w">값</th>${c.codeOnly ? '' : '<th>레벨 값</th>'}<th>부호 (${c.n}비트)</th></tr>${rows}</table></div>
    ${encResult()}${sol}
    ${encActions(`<button class="pr-btn ghost" onclick="encPcmExam()">📝 기출 (2018-7 · 2020-6)</button><button class="pr-btn ghost" onclick="encPcmLecture()">📘 수업 예제 (p.49 · p.52)</button>`)}</div>`;
}
function encCheckPcm() {
  const S = ENC.st, c = S.c; S.marks = {}; S.whys = {};
  const put = (k, r) => { S.marks[k] = r.ok; S.whys[k] = r.why; };
  put('delta', encPcmCheck('delta', S.vals.delta, c));
  c.vs.forEach((v, i) => {
    const cc = Object.assign({}, c, { v });
    if (!c.codeOnly) put('lv' + i, encPcmCheck('level', S.vals['lv' + i], cc));
    put('cd' + i, encPcmCheck('code', S.vals['cd' + i], cc));
  });
}

// ── ② 맨체스터 ──
function encMakeMan(c) {
  const dir = c && c.dir || (ENC.opt.manDir === 'mix' ? (Math.random() < 0.5 ? 'draw' : 'read') : ENC.opt.manDir);
  const cs = Object.assign({ bits: encNewBits() }, c || {}, { dir });
  ENC.st = { c: cs, vals: {}, marks: null, whys: null, revealed: false, bad: [], labels: { man: '맨체스터 파형 (H/L)', bits: '비트열' } };
}
function encManLecture() { encMakeMan(Object.assign({}, ENC_EXAMPLES.manLecture, { dir: ENC.st && ENC.st.c.dir || 'draw' })); encRender(); encFocusFirst(); }
function encManHalvesNow() { const S = ENC.st, n = S.c.bits.length, h = encParseHalves(S.vals.man || '').h.slice(0, 2 * n); return h; }
// 그림 칸 누르기: 칸의 위쪽 반을 누르면 High, 아래쪽 반은 Low (위치를 모르면 High ↔ Low 바꾸기)
function encManClick(i, e) {
  const S = ENC.st, n = S.c.bits.length, h = encManHalvesNow();
  while (h.length < 2 * n) h.push(null);
  const r = e && e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget.getBoundingClientRect() : null;
  h[i] = r && r.height && e.clientY ? (e.clientY < r.top + r.height / 2 ? 1 : 0) : h[i] === 1 ? 0 : 1;
  S.vals.man = encHalvesStr(h, n);
  S.marks = null; S.whys = null; S.bad = [];
  encRender();
}
function encManLive() {
  const S = ENC.st, box = document.getElementById('enc-man-draw');
  if (!box) return;
  if (S.marks) { S.marks = null; S.whys = null; S.bad = []; const r = encMain().querySelector('.pr-result'); if (r) r.remove(); const i = encMain().querySelector('input.enc-in'); if (i) i.classList.remove('ok', 'ng'); }
  box.innerHTML = encManSvg(S.c.bits, encManHalvesNow(), { clock: ENC.opt.clock === 'show', data: true, click: true }).replace('class="enc-svg ', 'class="enc-svg enc-man-svg ');
}
function encRenderMan() {
  const S = ENC.st, c = S.c, n = c.bits.length, want = encManHalves(c.bits), done = !!(S.marks || S.revealed), clock = ENC.opt.clock === 'show';
  const sol = !done ? '' : `<div class="pr-answer"><b>풀이</b> — 비트 0 = 중간 하향(High → Low), 비트 1 = 중간 상향(Low → High) (p.20). 클락(앞 반 High)과 데이터를 XOR 한 것과 같아요 (p.19).
    <div class="enc-scroll">${encManSvg(c.bits, want, { clock: true, data: true }).replace('class="enc-svg ', 'class="enc-svg enc-man-svg ')}</div>
    <div class="enc-note">정답: 비트 ${c.bits} → ${encHalvesStr(want, n)}</div></div>`;
  let body;
  if (c.dir === 'draw') {
    body = `<div class="enc-given">${encTag(c)}데이터 <span class="m">${c.bits}</span> 를 맨체스터로 인코딩한 파형을 그리시오.</div>
      <div class="enc-note" style="margin-top:0">반 비트마다 <b>H</b>(High) · <b>L</b>(Low) 를 치세요 (1 · 0 도 됨, 띄어쓰기는 상관없음) — 치는 대로 그림에 그려집니다. 그림의 칸 위쪽을 누르면 H, 아래쪽은 L 입니다.</div>
      <div class="enc-scroll" id="enc-man-draw">${encManSvg(c.bits, encManHalvesNow(), { clock, data: true, click: true, bad: S.bad }).replace('class="enc-svg ', 'class="enc-svg enc-man-svg ')}</div>
      <div class="enc-qs"><label for="enc-man">맨체스터 <small>(${n}비트 × 2 = ${2 * n}칸)</small></label><div>${encInput('man', 'LH HL …', 'text', 'wide').replace('<input ', '<input id="enc-man" ')}</div></div>`;
  } else {
    body = `<div class="enc-given">${encTag(c)}아래 맨체스터 파형이 나타내는 비트열을 쓰시오. (점선 칸 하나 = 1비트)</div>
      <div class="enc-scroll">${encManSvg(c.bits, want, { clock, data: false, bad: S.bad }).replace('class="enc-svg ', 'class="enc-svg enc-man-svg ')}</div>
      <div class="enc-qs"><label for="enc-bits">비트열 <small>(${n}비트)</small></label><div>${encInput('bits', '', 'numeric', 'wide').replace('<input ', '<input id="enc-bits" ')}</div></div>`;
  }
  encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">② 맨체스터 ${c.dir === 'draw' ? '— 비트 → 파형' : '— 파형 → 비트'}</h3>
    ${body}${encResult()}${sol}
    ${encActions(`<button class="pr-btn ghost" onclick="encManLecture()">📘 수업 예제 (p.20 · 101001)</button>`)}</div>`;
}
function encCheckMan() {
  const S = ENC.st, c = S.c; S.marks = {}; S.whys = {};
  const r = c.dir === 'draw' ? encManCheckDraw(c.bits, encManHalvesNow()) : encManCheckRead(c.bits, S.vals.bits);
  const key = c.dir === 'draw' ? 'man' : 'bits';
  if (c.dir === 'draw' && String(S.vals.man || '').trim() === '') { r.why = '빈칸이에요.'; }
  if (c.dir === 'draw' && encParseHalves(S.vals.man || '').bad) { r.ok = false; r.why = 'H · L (또는 1 · 0) 만 쳐요.'; }
  S.marks[key] = r.ok; S.whys[key] = r.why;
  S.bad = r.bitOk.map((x, i) => (x ? -1 : i)).filter(i => i >= 0);
  if (!r.ok && S.bad.length) S.whys[key] = `${r.why} (틀린 비트: ${S.bad.map(i => i + 1).join(', ')}번째)`;
}

// ── ③ FM · PM ──
function encMakeAngle(c) {
  const kind = c && c.kind || (ENC.opt.angleKind === 'mix' ? (Math.random() < 0.6 ? 'time' : 'wave') : ENC.opt.angleKind);
  if (kind === 'time') {
    const cs = c && c.segs ? c : encNewAngle();
    ENC.st = { kind, c: Object.assign({ T: cs.segs[cs.segs.length - 1].t1 }, cs), pick: { fmHi: [], fmLo: [], pmHi: [], pmLo: [] }, marks: null, whys: null, revealed: false, vals: {},
      labels: Object.fromEntries(ENC_ROWS), ans: encAngleAnswer(cs.segs), opts: encAngleOptions(cs.segs) };
  } else {
    const sine = c && c.sine != null ? c.sine : Math.random() < 0.4, ask = c && c.ask || (Math.random() < 0.5 ? 'fm' : 'pm');
    const g = sine ? null : encNewAngle(), T = sine ? 4 : g.T;
    const decoy = encPick([ask === 'fm' ? 'fmInv' : 'pmInv', ask === 'fm' ? 'pmInv' : 'fmInv']);
    const order = [ask, ask === 'fm' ? 'pm' : 'fm', decoy].sort(() => Math.random() - 0.5);
    ENC.st = { kind, c: { sine, segs: g && g.segs, T, ask, order, tag: c && c.tag }, chosen: null, marks: null, whys: null, revealed: false, vals: {}, labels: { wave: '파형 고르기' } };
  }
}
function encAngleExam() { encMakeAngle(Object.assign({ kind: 'time' }, ENC_EXAMPLES.angleExam)); encRender(); }
function encAngleLecture() { encMakeAngle({ kind: 'wave', sine: true, tag: '수업 그림 p.65 꼴' }); encRender(); }
function encChip(row, id) {
  const S = ENC.st, on = S.pick[row].includes(id), done = !!(S.marks || S.revealed), ans = done && S.ans[row].includes(id);
  return `<button class="enc-chip${ans ? ' ans' : ''}" aria-pressed="${on}" data-row="${row}" data-id="${id}" onclick="encTogglePick('${row}', '${id}')" onkeydown="encChipKey(event)">${escHtml(S.opts.find(o => o.id === id).label)}</button>`;
}
function encTogglePick(row, id) {
  const S = ENC.st, a = S.pick[row], i = a.indexOf(id);
  if (i >= 0) a.splice(i, 1); else a.push(id);
  if (S.marks) { S.marks = null; S.whys = null; }
  encRender();
  const b = encMain().querySelector(`.enc-chip[data-row="${row}"][data-id="${id}"]`); if (b) b.focus();
}
function encChipKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (encAllOk() || ENC.st.revealed) { encNext(); return; }
  encCheck();
}
function encAngleIdText(id, S) { const o = S.opts.find(x => x.id === id); return o ? o.label : id; }
function encRenderAngle() {
  const S = ENC.st, c = S.c, done = !!(S.marks || S.revealed);
  if (S.kind === 'wave') return encRenderWave();
  const sig = encSigFromSegs(c.segs, c.T), knots = encKnots(c.segs);
  const rows = ENC_ROWS.map(([row, nm]) => `<div class="enc-row"><div class="h${S.marks ? (S.marks[row] ? ' ok' : ' ng') : ''}">${nm}</div><div class="enc-chips" role="group" aria-label="${nm}">${S.opts.map(o => encChip(row, o.id)).join('')}</div></div>`).join('');
  const slopes = c.segs.map(s => `${s.t0}~${s.t1}: ${encNum((s.b - s.a) / (s.t1 - s.t0))}`).join(' · '), J = encJumps(c.segs);
  const sol = !done ? '' : `<div class="pr-answer"><b>풀이</b> — FM 은 m(t) <b>값</b>이 클수록, PM 은 m(t) <b>기울기</b>(dm/dt)가 클수록 주파수가 높아요 (p.64 · 65).
    <ol class="enc-steps">
      <li>값: 가장 큼 → ${S.ans.fmHi.map(x => encAngleIdText(x, S)).join(', ')} · 가장 작음 → ${S.ans.fmLo.map(x => encAngleIdText(x, S)).join(', ')}</li>
      <li>기울기(초당): ${slopes}${J.length ? ` · 점프 ${J.map(j => `t = ${j.t} 에서 ${j.d > 0 ? '위로 솟음(+∞)' : '뚝 떨어짐(−∞)'}`).join(', ')}` : ''}</li>
      <li>PM 가장 고주파 → ${S.ans.pmHi.map(x => encAngleIdText(x, S)).join(', ')} · 가장 저주파 → ${S.ans.pmLo.map(x => encAngleIdText(x, S)).join(', ')}</li>
    </ol>
    ${encModSvg(sig, 'carrier', 'Carrier', knots)}${encModSvg(sig, 'fm', 'FM', knots)}${encModSvg(sig, 'pm', 'PM', knots)}
    <div class="enc-note">파형은 모양을 보이려고 주파수 변화 폭을 줄여 그렸습니다(점프는 아주 짧은 가파른 변화로).</div></div>`;
  encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">③ FM · PM — 가장 고주파 · 저주파 시간</h3>
    <div class="enc-given">${encTag(c)}FM 과 PM 은 주파수의 변화량으로 신호 인코딩을 한다. 아날로그 데이터가 아래와 같을 때, FM · PM 으로 변조된 신호가 가장 고주파 · 가장 저주파인 시간을 고르시오 (답이 여러 개면 모두).</div>
    ${encModSvg(sig, 'carrier', 'Carrier', knots)}
    ${encMSvg(c.segs, c.T)}
    <div class="enc-rows">${rows}</div>
    <div class="enc-note" style="margin-top:2px">보기를 눌러 고르고(Tab 으로 옮겨 Space 로도), Enter = 채점.</div>
    ${encResult()}${sol}
    ${encActions(`<button class="pr-btn ghost" onclick="encAngleExam()">📝 기출 (2024-6)</button><button class="pr-btn ghost" onclick="encAngleLecture()">📘 파형 고르기 (p.65)</button>`)}</div>`;
}
function encCheckAngle() {
  const S = ENC.st;
  if (S.kind === 'wave') return;
  S.marks = {}; S.whys = {};
  ENC_ROWS.forEach(([row]) => { const r = encAngleCheck(row, S.pick[row], S.ans); S.marks[row] = r.ok; S.whys[row] = r.why; });
}
const ENC_WAVE_NAME = { fm: 'FM', pm: 'PM', fmInv: '−m(t) 의 FM (값이 작을 때 촘촘)', pmInv: '−m(t) 의 PM (기울기가 작을 때 촘촘)' };
function encWavePick(i) {
  const S = ENC.st;
  if (S.kind !== 'wave' || S.chosen != null) return;
  S.chosen = i; S.marks = { wave: S.c.order[i] === S.c.ask };
  const ch = S.c.order[i];
  S.whys = { wave: S.marks.wave ? '' : ch === (S.c.ask === 'fm' ? 'pm' : 'fm') ? (S.c.ask === 'fm' ? '그건 PM — 기울기가 클 때 촘촘해요. FM 은 m(t) 값이 클 때 촘촘 (p.65).' : '그건 FM — 값이 클 때 촘촘해요. PM 은 기울기가 클 때 촘촘 (p.65).') : '반대로 골랐어요 — 값(또는 기울기)이 클 때 촘촘해야 해요.' };
  encRender();
}
function encRenderWave() {
  const S = ENC.st, c = S.c, sig = c.sine ? encSigSine(c.T) : encSigFromSegs(c.segs, c.T), knots = c.sine ? [] : encKnots(c.segs), a = S.chosen != null;
  const opts = c.order.map((m, i) => `<button class="enc-pickb${a ? (m === c.ask ? ' ok' : i === S.chosen ? ' ng' : '') : ''}" ${a ? 'disabled' : ''} onclick="encWavePick(${i})"><b>${i + 1}</b>${encModSvg(sig, m, '', knots)}</button>`).join('');
  const res = !a ? '' : S.marks.wave ? `<div class="pr-result good"><b>⭕ 맞았습니다.</b> Enter = 다음 문제</div>` : `<div class="pr-result bad"><b>❌ 틀렸습니다.</b> ${escHtml(S.whys.wave)}</div>`;
  const sol = !a ? '' : `<div class="pr-answer">보기: ${c.order.map((m, i) => `${i + 1} = ${ENC_WAVE_NAME[m]}`).join(' · ')}. FM = m(t) 값을 따라, PM = 기울기 dm/dt 를 따라 촘촘해져요 (p.64 · 65).</div>`;
  encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">③ FM · PM — 파형 고르기</h3>
    <div class="enc-given">${encTag(c)}아날로그 데이터 m(t) 를 변조했다. <b>${c.ask.toUpperCase()}</b> 로 변조한 파형은? <small>(숫자 키 1 ~ 3)</small></div>
    <div class="enc-picks enc-choices"><div class="enc-pickb enc-pickm"><b></b>${c.sine ? encMSineSvg(c.T) : encMSvg(c.segs, c.T)}</div>${opts}</div>
    ${res}${sol}
    <div class="pr-actions"><button class="pr-btn" onclick="encNext()">다음 문제 → (Enter)</button><button class="pr-btn ghost" onclick="encAngleExam()">📝 기출 (2024-6)</button><button class="pr-btn ghost" onclick="encAngleLecture()">📘 파형 고르기 (p.65)</button></div></div>`;
}

// ── ④ 디지털 변조 · 계산 ──
function encMakeDigital(c) {
  const kind = c && c.kind === 'calc' || (c && ENC_CALC_KINDS.includes(c.kind)) ? 'calc' : c && c.kind === 'wave' ? 'wave' : (ENC.opt.digKind === 'mix' ? (Math.random() < 0.5 ? 'wave' : 'calc') : ENC.opt.digKind);
  if (kind === 'wave') {
    const m = encPick(ENC_DIG_KEYS);
    let bits = '', syms;
    if (m === 'QAM') { const k = prRand(3, 4); for (let i = 0; i < 3 * k; i++) bits += Math.random() < 0.5 ? '0' : '1'; syms = bits.match(/.{3}/g).map(encQamSym); }
    else { do { bits = ''; const k = prRand(4, 6); for (let i = 0; i < k; i++) bits += Math.random() < 0.5 ? '0' : '1'; } while (!/0/.test(bits) || !/1/.test(bits)); syms = [...bits].map(ENC_DIG[m].sym); }
    ENC.st = { kind, c: { m, bits, syms }, chosen: null, vals: {}, marks: null, whys: null, revealed: false, labels: { method: '변조 방식', bits: '비트열' } };
  } else {
    const q = c && c.p ? { kind: c.kind, p: c.p, tag: c.tag } : encNewCalc(), made = encCalcMake(q.kind, q.p);
    ENC.st = { kind, c: Object.assign(q, made), vals: {}, marks: null, whys: null, revealed: false, labels: Object.fromEntries(made.fields.map(f => [f.k, f.label])) };
  }
}
function encQamExample() { encMakeDigital(Object.assign({}, ENC_EXAMPLES.qamLecture)); encRender(); encFocusFirst(); }
function encDigPick(i) {
  const S = ENC.st;
  if (S.kind !== 'wave') return;
  S.chosen = i; if (S.marks) { S.marks = null; S.whys = null; }
  encRender();
  const b = encMain().querySelector('input.enc-in');
  if (b && !b.value.trim()) b.focus(); else if (!b) encCheck();
}
function encRenderDigital() {
  const S = ENC.st, c = S.c, done = !!(S.marks || S.revealed);
  if (S.kind === 'calc') {
    const qs = c.fields.map(f => `<label for="enc-c-${f.k}">${escHtml(f.label)}</label><div>${encInput(f.k, '').replace('<input ', `<input id="enc-c-${f.k}" `)}</div>`).join('');
    const sol = !done ? '' : `<div class="pr-answer"><b>정답</b> ${c.fields.map(f => `${escHtml(f.label)} = <b>${f.ans}</b>`).join(' · ')} <span class="pr-chip">${c.src}</span>
      <div class="enc-note">${{ log: 'L = log₂S (p.28)', pow: 'S = 2^L — L = log₂S 를 거꾸로 (p.28)', qam: 'S = 진폭 수 × 위상 수, L = log₂S (8-QAM = 2 × 4, 3비트 p.35)', rate: 'Bit rate = Baud rate × L (p.35: 8-QAM, Baud 8 → 24)', rev: 'L = Bit rate ÷ Baud, S = 2^L (p.35)', angle: '주기 신호 수 = 각도 ÷ 360°, 주파수 = 주기 수 ÷ 초 (p.63: 5400° / 5초 → 3Hz)', nyq: '최고 주파수의 두 배 이상 (p.41: 4000Hz → 초당 8000번)', psk: '균일 각도 = 2π / n = 360° / n (p.33)', pcmL: 'L = 2ⁿ (p.44 · 54)' }[c.kind]}</div></div>`;
    encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">④ 멀티레벨 · 주파수 계산</h3>
      <div class="enc-given">${encTag(c)}${c.q}</div>
      <div class="enc-qs">${qs}</div>
      ${encResult()}${sol}
      ${encActions(`<button class="pr-btn ghost" onclick="encQamExample()">📘 수업 예제 (p.35 8-QAM)</button>`)}</div>`;
    return;
  }
  const D = ENC_DIG[c.m], needBits = c.m !== 'QAM';
  const btns = ENC_DIG_KEYS.map((k, i) => `<button class="${S.marks ? (k === c.m ? 'ok' : i === S.chosen ? 'ng' : '') : S.chosen === i ? 'on' : ''}" onclick="encDigPick(${i})" aria-pressed="${S.chosen === i}">${k}<kbd>${i + 1}</kbd></button>`).join('');
  const sol = !done ? '' : `<div class="pr-answer"><b>풀이</b> — <b>${D.name}</b>: ${D.what} <span class="pr-chip">${D.src}</span>
    ${encDigSvg(c.syms, c.m === 'QAM' ? c.bits.match(/.{3}/g) : [...c.bits])}
    <div class="enc-note">ASK = 진폭 (p.26) · FSK = 주파수 (p.29) · PSK = 위상 (p.31) · QAM = 진폭 + 위상 (p.34)${c.m === 'QAM' ? ' · 8-QAM: 진폭 2 × 위상 4 = 8가지, 신호 하나에 3비트 (p.35)' : ''}</div></div>`;
  encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">④ 디지털 변조 — 파형 보고 고르기</h3>
    <div class="enc-given">아래 신호는 디지털 데이터를 어떤 방식으로 변조한 것인가? <small>(숫자 키 1 ~ 4)</small>${needBits ? ` 그리고 비트열을 읽으시오 <small>(범례 — ASK: ${ENC_DIG.ASK.legend} · FSK: ${ENC_DIG.FSK.legend} · PSK: 1 = 0° 로 위로 출발 · 0 = 180° 로 아래로 출발)</small>` : ''}</div>
    <div class="enc-scroll">${encDigSvg(c.syms)}</div>
    <div class="enc-btns" role="group" aria-label="변조 방식">${btns}</div>
    ${needBits ? `<div class="enc-qs"><label for="enc-dbits">비트열 <small>(${c.bits.length}비트)</small></label><div>${encInput('bits', '', 'numeric', 'wide').replace('<input ', '<input id="enc-dbits" ')}</div></div>` : ''}
    ${encResult()}${sol}
    ${encActions('')}</div>`;
}
function encCheckDigital() {
  const S = ENC.st, c = S.c; S.marks = {}; S.whys = {};
  if (S.kind === 'calc') { c.fields.forEach(f => { const r = encCalcCheck(c.kind, f.k, S.vals[f.k], c.p); S.marks[f.k] = r.ok; S.whys[f.k] = r.why; }); return; }
  const ch = S.chosen == null ? null : ENC_DIG_KEYS[S.chosen];
  S.marks.method = ch === c.m;
  const conf = { ASK: { QAM: '진폭만 두 가지이고 위상은 그대로예요 — QAM 은 진폭과 위상이 함께 바뀌어요.' }, QAM: { ASK: '진폭뿐 아니라 위상(출발 방향)도 바뀌어요 — ASK + PSK = QAM (p.34).', PSK: '위상뿐 아니라 진폭도 바뀌어요 — QAM (p.34).' }, FSK: { PSK: '칸마다 촘촘한 정도(주파수)가 달라요 — FSK. PSK 는 주파수는 그대로 출발 위치만 달라요.' }, PSK: { FSK: '주파수(촘촘한 정도)는 그대로이고 출발 방향(위상)만 달라요 — PSK (p.31).', ASK: '진폭은 그대로예요 — 위상이 바뀐 PSK.' } };
  S.whys.method = ch == null ? '방식을 고르세요 (1 ~ 4).' : S.marks.method ? '' : (conf[c.m] && conf[c.m][ch]) || `${ENC_DIG[c.m].what} — ${c.m} (${ENC_DIG[c.m].src}).`;
  if (c.m !== 'QAM') {
    const t = String(S.vals.bits || '').replace(/[\s,|]/g, ''), inv = [...c.bits].map(b => (b === '0' ? '1' : '0')).join('');
    S.marks.bits = t === c.bits;
    S.whys.bits = S.marks.bits ? '' : t === '' ? '빈칸이에요.' : !/^[01]+$/.test(t) ? '0 과 1 로 적어요.' : t === inv ? `0 · 1 을 반대로 읽었어요 — 범례: ${ENC_DIG[c.m].legend}.`
      : t.length !== c.bits.length ? `비트는 ${c.bits.length}개예요 — 점선 칸 하나가 한 비트.` : `범례대로 칸마다 읽어요 — ${ENC_DIG[c.m].legend}.`;
  }
}

// ── ⑤ 함정 OX — 강의 슬라이드에 있는 내용만, 문항마다 쪽 번호 ──
const ENC_OX = [
  { q: '비트 0 을 맨체스터 인코딩하면 비트 중간에서 하향 천이(High → Low)가 생긴다.', a: true, p: 'p.20', src: '2024 기출 ⑮', why: '비트 0: 중간 하향, 비트 1: 중간 상향.' },
  { q: '맨체스터에서 비트 1 은 비트 중간에서 하향 천이가 생긴다.', a: false, p: 'p.20', why: '비트 1 은 상향(Low → High).' },
  { q: '맨체스터 신호는 클락 신호와 데이터를 XOR 해서 만든다.', a: true, p: 'p.19', why: '두 값이 같으면 0, 다르면 1.' },
  { q: '맨체스터 인코딩은 DC Component 문제가 없고 자기 동기화를 제공한다.', a: true, p: 'p.21', why: '매 비트 중앙에 전이 → 동기화 쉬움, DC 문제 없음.' },
  { q: '맨체스터 인코딩은 IEEE 802.3(이더넷)에서 쓰인다.', a: true, p: 'p.21', why: 'IEEE 802.3 사용.' },
  { q: '비트 1 을 10V, 0 을 0V 로 나타내면 DC Component 문제가 없다.', a: false, p: 'p.15 · 16', why: '평균이 0 이 아니라 DC Component 문제가 있는 예입니다(+5V / −5V 면 없음).' },
  { q: '비트 1 과 0 을 나타내는 전압의 평균이 0 이면 DC Component 문제가 없다.', a: true, p: 'p.15', why: '"평균이 0 이면 DC Component 문제 없음".' },
  { q: 'PCM 은 표본화 → 양자화 → 부호화 순서로 진행된다.', a: true, p: 'p.39', why: '1단계 표본화, 2단계 양자화, 3단계 부호화.' },
  { q: 'PCM 에서 양자화 비트 수가 클수록 데이터 품질은 좋아진다.', a: true, p: 'p.44 · 53', src: '2019 기출 ⑩', why: '비트 수가 클수록 세밀하게 표현, 오차가 작아집니다.' },
  { q: '양자화 비트 수가 n 이면 양자화 레벨 수는 2n 개다.', a: false, p: 'p.44', why: 'L = 2ⁿ (n = 3 → 8).' },
  { q: '양자화 단위 δ 는 D / 2ⁿ 이다 (D = 최대 입력 범위).', a: true, p: 'p.44', why: 'δ = D / L = D / 2ⁿ.' },
  { q: '범위 0 ~ 10, 양자화 비트 수 3 이면 양자화 단위는 1.25 이다.', a: true, p: 'p.45', why: '10 / 2³ = 1.25.' },
  { q: '최고 주파수가 4000Hz 인 음성은 초당 4000번 표본화하면 원래 데이터를 표현할 수 있다.', a: false, p: 'p.41', why: '최고 주파수의 두 배 이상 — 초당 8000번.' },
  { q: '표본화로 얻은 펄스열을 PAM(펄스 진폭 변조)이라 한다.', a: true, p: 'p.40', why: '"추출된 펄스열을 PAM 이라고 함".' },
  { q: 'FM 은 아날로그 데이터의 값(진폭)이 클수록 변조된 신호의 주파수가 높다.', a: true, p: 'p.65', why: 'FM 은 m(t) 가 클 때 촘촘합니다.' },
  { q: 'PM 은 아날로그 데이터의 값이 가장 클 때 주파수가 가장 높다.', a: false, p: 'p.64 · 65', why: 'PM 은 값이 아니라 기울기(dm/dt)가 클 때 주파수가 높습니다.' },
  { q: 'PM 은 아날로그 데이터에 대해 미분 계산 과정을 포함한다.', a: true, p: 'p.64', src: '2020 기출 ⑩', why: 'PM 식에 dm(t)/dt 가 들어갑니다.' },
  { q: 'FM 과 PM 은 모두 주파수의 변화량으로 신호를 인코딩한다.', a: true, p: 'p.64', why: '"주파수의 변화량으로 신호 인코딩".' },
  { q: '5초 동안 각도가 5400° 변하면 주파수는 3Hz 이다.', a: true, p: 'p.63', why: '5400 / 360 = 15주기, 15 / 5 = 3Hz.' },
  { q: 'ASK 는 진폭 차이로 비트를 나타내며 주파수와 위상은 변하지 않는다.', a: true, p: 'p.26', why: 'ASK = 진폭만.' },
  { q: 'FSK 는 두 개의 주파수로 비트를 나타내며 진폭도 함께 바뀐다.', a: false, p: 'p.29', why: 'FSK 는 진폭과 위상은 변하지 않습니다.' },
  { q: 'PSK 는 진폭과 주파수는 그대로 두고 위상 차이로 비트를 나타낸다.', a: true, p: 'p.31', why: 'PSK = 위상만.' },
  { q: 'QAM 은 ASK 와 PSK 를 섞은 방식으로, 주파수는 변하지 않는다.', a: true, p: 'p.34', why: '진폭과 위상을 이용, 주파수는 그대로.' },
  { q: '8-QAM 은 진폭 2가지와 위상 4가지를 써서 신호 하나에 3비트를 싣는다.', a: true, p: 'p.35', why: 'ASK with 2 levels, PSK with 4 levels → 8가지, 3 bits.' },
  { q: '8-QAM 에서 Baud rate 가 8 이면 Bit rate 는 24 이다.', a: true, p: 'p.35', why: '신호 하나에 3비트 × 8 = 24.' },
  { q: '멀티레벨 변조에서 신호 종류 수가 늘면 신호 하나에 담는 비트 수가 늘어 전송 속도가 빨라진다.', a: true, p: 'p.27', why: '신호 종류 수 증가 → 비트 수 증가 → 전송 속도 향상.' },
  { q: '신호 종류가 16가지이면 신호 하나에 16비트를 담는다.', a: false, p: 'p.28', why: 'L = log₂16 = 4비트.' },
  { q: 'PSK 의 신호점은 원점에서 같은 거리에, 균일한 각도(2π / n)로 놓인다.', a: true, p: 'p.33', why: '동일 진폭, 균일 각도 2π / n.' },
  { q: 'AM 에서 m(t) 가 음수인 구간 문제는 직류 Ac 를 더해 양수로 바꿔 해결한다.', a: true, p: 'p.59', why: 'Ac + m(t) 를 반송파에 곱합니다.' },
  { q: '저주파수는 고주파수보다 감쇄가 더 작다.', a: true, p: '추가9 전송매체 p.19', src: '2024 기출 ⑭', why: '저주파: 감쇄 작음, 고주파: 감쇄 큼.' },
  { q: '저주파수가 고주파수보다 회절이 잘 발생한다.', a: true, p: '추가9 전송매체 p.19 · 24', src: '2021 기출 ⑩', why: '파장이 길수록(저주파) 회절이 잘 발생.' },
];
// 슬라이드에 직접 문장이 없는 기출 전제 — ENC_EXTRA = true 일 때만, 문제 위에 '보충 · 슬라이드 밖(기출 전제)' 칩
const ENC_OX_EXTRA = [
  { q: '멀티 레벨 시그널 인코딩 방법을 사용할 경우, 에러가 증가할 수 있다.', a: true, p: '보충 · 슬라이드 밖 (p.27 은 장점만)', src: '2021 기출 ⑨', extra: true, why: '신호 종류가 많아지면 신호 사이 차이가 작아져 잡음에 잘못 판별되기 쉽습니다(시험지 전제, 강의 슬라이드엔 문장 없음).' },
];
function encOxList() { return ENC_EXTRA ? ENC_OX.concat(ENC_OX_EXTRA) : ENC_OX; }
function encMakeTrap() { const L = encOxList(); ENC.st = { order: L.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 10), i: 0, pick: null, score: 0, done: false }; }
function encTrapPick(b) { const S = ENC.st; if (S.done || S.pick != null) return; S.pick = b; if (b === encOxList()[S.order[S.i]].a) S.score++; encRender(); }
function encTrapNext() { const S = ENC.st; if (S.pick == null) return; if (S.i + 1 >= S.order.length) S.done = true; else { S.i++; S.pick = null; } encRender(); }
function encRenderTrap() {
  const S = ENC.st;
  if (S.done) {
    encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">⑤ 함정 OX</h3>
      <div class="pr-result ${S.score === S.order.length ? 'good' : 'bad'}" style="font-size:15px"><b>${S.score} / ${S.order.length}</b> 맞았습니다.</div>
      <div class="pr-actions"><button class="pr-btn" onclick="encNext()">🔁 새 세트 (Enter)</button></div></div>`;
    return;
  }
  const it = encOxList()[S.order[S.i]], p = S.pick, a = p != null, cls = b => (!a ? '' : b === it.a ? 'ok' : b === p ? 'ng' : '');
  encMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">⑤ 함정 OX</h3>
    <div class="enc-prog">${S.i + 1} / ${S.order.length} · 맞음 ${S.score}</div>
    <div class="enc-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}${it.extra ? '<span class="pr-chip">보충 · 슬라이드 밖(기출 전제)</span> ' : ''}${escHtml(it.q)}</div>
    <div class="enc-oxb enc-choices"><button class="${cls(true)}" ${a ? 'disabled' : ''} onclick="encTrapPick(true)">O<kbd>O</kbd></button><button class="${cls(false)}" ${a ? 'disabled' : ''} onclick="encTrapPick(false)">X<kbd>X</kbd></button></div>
    ${a ? `<div class="pr-answer">${p === it.a ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${it.a ? 'O' : 'X'}</b> — ${escHtml(it.why)} <span class="pr-chip">${escHtml(it.p)}</span></div>
      <div class="pr-actions"><button class="pr-btn" onclick="encTrapNext()">다음 → (Enter)</button></div>` : ''}</div>`;
}

const ENC_MODES = {
  pcm: { make() { encMakePcm(); }, render: encRenderPcm, check: encCheckPcm },
  man: { make() { encMakeMan(); }, render: encRenderMan, check: encCheckMan },
  angle: { make() { encMakeAngle(); }, render: encRenderAngle, check: encCheckAngle },
  digital: { make() { encMakeDigital(); }, render: encRenderDigital, check: encCheckDigital },
  trap: { make: encMakeTrap, render: encRenderTrap, check() {} },
};

registerPractice({
  id: 'encoding', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '〰️', title: '신호 인코딩 연습',
  desc: 'PCM 양자화 부호(δ = D / 2ⁿ, 아래 레벨로 내림 — 기출형), 맨체스터 파형 그리기 · 읽기, FM · PM 가장 고 · 저주파 시간(2024 기출형), ASK · FSK · PSK · QAM 파형과 멀티레벨 계산, 함정 OX. 틀린 칸에는 흔한 실수(반올림, 2ⁿ − 1, FM · PM 바꿔치기 등)를 알려 줍니다',
  mount: encMount,
  onKey(act, e) {
    if (!ENC) return;
    if (ENC.view === 'trap' && (act === 'o' || act === 'x')) { e.preventDefault(); encTrapPick(act === 'o'); return; }
    const m = /^c([1-4])$/.exec(act);
    if (!m) return;
    const i = +m[1] - 1;
    if (ENC.view === 'angle' && ENC.st.kind === 'wave' && i < 3) { e.preventDefault(); encWavePick(i); }
    else if (ENC.view === 'digital' && ENC.st.kind === 'wave') { e.preventDefault(); encDigPick(i); }
  },
  onEnter(e) {
    if (!ENC) return;
    const S = ENC.st;
    if (ENC.view === 'trap') { e.preventDefault(); if (S.done) encNext(); else encTrapNext(); return; }
    if (ENC.view === 'angle' && S.kind === 'wave') { if (S.chosen != null) { e.preventDefault(); encNext(); } return; }
    if (encAllOk() || S.revealed) { e.preventDefault(); encNext(); encFocusFirst(); return; }
    if (ENC.view === 'digital' && S.kind === 'wave' && S.chosen != null && !S.marks) { e.preventDefault(); encCheck(); }
  },
});
