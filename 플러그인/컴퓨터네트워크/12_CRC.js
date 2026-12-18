// 12_CRC.js — quiz_launcher 플러그인: CRC(순환 중복 검사) 보내는 비트열 · 긴 나눗셈 한 줄씩 · 받는 쪽 검사 · 용어 / 함정 OX 연습
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 crc / CRC 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg).
//
// 수업 기준 (Chapter_6 - part.pptx, 쪽 번호는 슬라이드 아래 "6-N")
//   p.6-8   단일 비트 패리티 = 단일 비트 오류 검출, 2차원 비트 패리티 = 단일 비트 오류 검출 + 정정
//   p.6-9   인터넷 체크섬: 16비트 정수의 1의 보수 합, "used at transport layer only"
//   p.6-10  D 를 이진수로 보고 r+1 비트 생성자 G 를 골라 r 비트 CRC R 을 만든다. <D,R> 은 G 로 (모듈로 2) 나누어떨어진다.
//           받는 쪽은 <D,R> 을 G 로 나눠 나머지가 0 이 아니면 오류. r+1 비트 미만의 버스트 오류는 모두 검출. 이더넷 · 802.11 · ATM
//   p.6-11  이더넷 CRC 적용 범위: MAC 헤더 14B(목적지 6 · 출발지 6 · Type 2) + Payload 46~1500B, CRC 4바이트
//   p.6-12  D·2^r XOR R = nG → R = remainder[D·2^r / G]
//   p.6-13  보내는 쪽 예제: D 100100, G 1101 → 100100 000 ÷ 1101, 몫 111101, 나머지 001.
//           "덧붙이는 0 의 개수는 나누는 수의 비트 수보다 하나 적다", "나머지 맨 앞 비트가 0 이면 G 대신 0000 을 쓴다"
//   p.6-14  받는 쪽 예제: 100100001 ÷ 1101 → 나머지 000 (받은 비트열을 그대로 나눈다 — 0 을 더 붙이지 않는다)
//   p.6-15  D 101110, G 1001 → 몫 101011, R 011 (그림은 맨 앞 0 을 뺀 "101 / 000" 꼴로 적음 → 그 꼴도 정답으로 받는다), "Receiver ???"
//   p.6-16  생성 다항식 CRC-12 · CRC-16 · CRC-ITU-T · CRC-32 (다항식만 있고 비트열로 바꾸는 규칙은 없다 → 다항식 문제는 내지 않음)
//   p.6-68  이더넷: 받는 쪽에서 CRC 오류가 나면 프레임을 버린다(dropped)
//
// 기출: 2018-5 (10점) 생성자 "1001", 데이터 "10100011" → 보내는 비트열 10100011101 (나머지 101, 정답_대조표 코드 확인)
//   OX: 2019 ⑥ CRC 는 모든 에러 검출(X) · 2020 ② 이더넷은 체크섬(X) · 2021 ④ 33비트 생성자 → CRC 32비트(O)
//   빈칸: 2025 ②⑤ "Ethernet 프레임에서 오류 검출을 위해 사용하는 필드" → FCS · CRC 둘 다 정답 (2026-12-18 사용자 "추천대로" 결정,
//         강의 그림의 필드 이름은 CRC, 시험 용어는 FCS 로 보임)
// 문제 고르기: G 는 맨 앞 · 맨 끝 비트가 1(예제 1101 · 1001, p.16 다항식이 모두 +1 로 끝남 — 채점 규칙이 아니라 문제 고르는 기준),
//   D 도 맨 앞 1. 몫이 0 인 단계(0000 으로 XOR)가 있는 문제를 85% 로 낸다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 검사 tools/cn-crc-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   crcBits(s)               '1 0 0 1' → '1001' (0 · 1 이 아닌 글자가 있으면 null)
//   crcXor(a, b)             같은 길이 비트열의 자리별 XOR
//   crcDivide(dividend, g)   모듈로 2 긴 나눗셈 → { steps: [{ win(지금 값 r+1), q(몫 비트), sub(아래 값 = G 또는 0…0), res(XOR 뒤 맨 앞 뗀 r 비트), down(내려오는 비트 | null) }],
//                            quotient, rem }   단계 수 = dividend 길이 − r
//   crcEncode(d, g)          보내는 쪽 → { r, padded(D 뒤 0 r개), quotient, rem, sent(D 뒤에 R), steps }
//   crcReceive(recv, g)      받는 쪽 → { r, quotient, rem, ok(나머지 모두 0), steps }
//   crcArithRem(x, g)        보통 나눗셈(빌림 있는 정수 나눗셈)의 나머지를 r 자리로 — 실수 안내용
//   crcCellCheck(field, raw, c)  칸 채점 + 실수 안내 → { ok, why }
//                            field = 'r' | 'padded' | 'rem' | 'sent' | 'quot' | 'win' | 'sub' | 'judge'
//                            c = { g, d(보내는 쪽) | recv(받는 쪽), res(crcEncode / crcReceive 결과), i(단계 번호, 0 부터), vals(같은 문제의 다른 칸 값) }
//   CRC_EXAMPLES             수업 예제 · 기출
// ════════════════════════════════════════════════════════
function crcBits(s) {
  const t = String(s == null ? '' : s).replace(/[\s,_]/g, '');
  return /^[01]+$/.test(t) ? t : null;
}
function crcXor(a, b) { let o = ''; for (let i = 0; i < a.length; i++) o += a[i] === b[i] ? '0' : '1'; return o; }
function crcZeros(n) { return '0'.repeat(Math.max(0, n)); }
function crcDivide(dividend, g) {
  const r = g.length - 1, n = dividend.length, steps = [];
  let win = dividend.slice(0, r + 1), quotient = '';
  for (let i = 0; i + r < n; i++) {
    const q = win[0], sub = q === '1' ? g : crcZeros(r + 1), res = crcXor(win, sub).slice(1), down = i + r + 1 < n ? dividend[i + r + 1] : null;
    steps.push({ win, q, sub, res, down });
    quotient += q;
    win = down == null ? null : res + down;
  }
  return { steps, quotient, rem: steps.length ? steps[steps.length - 1].res : dividend.slice(-r) };
}
function crcEncode(d, g) {
  const r = g.length - 1, padded = d + crcZeros(r), dv = crcDivide(padded, g);
  return { r, padded, quotient: dv.quotient, rem: dv.rem, sent: d + dv.rem, steps: dv.steps };
}
function crcReceive(recv, g) {
  const r = g.length - 1, dv = crcDivide(recv, g);
  return { r, quotient: dv.quotient, rem: dv.rem, ok: !/1/.test(dv.rem), steps: dv.steps };
}
function crcArithRem(x, g) {
  // 정수 나눗셈 (BigInt 가 없는 환경은 수가 작아 Number 로 충분 — 최대 14비트)
  const v = parseInt(x, 2) % parseInt(g, 2), r = g.length - 1;
  const s = v.toString(2);
  return s.length > r ? s : crcZeros(r - s.length) + s;
}
function crcStrip0(s) { return s.replace(/^0+(?=.)/, ''); }
// 받는 쪽 판정 칸: O(받아들임) / X(오류 → 버림) / null
function crcParseJudge(s) {
  const t = String(s == null ? '' : s).trim().toLowerCase().replace(/\s/g, '');
  if (!t) return null;
  if (/^(o|ㅇ|정상|받음|수락|받아들임|받아들인다|accept|ok|오류없음|에러없음|이상없음|통과)$/.test(t)) return 'O';
  if (/^(x|ㅌ|오류|에러|오류있음|에러있음|버림|폐기|거부|reject|drop|error|버린다|오류검출)$/.test(t)) return 'X';
  return null;
}
const CRC_NO = { ok: false, why: '' };
function crcCellCheck(field, raw, c) {
  const g = c.g, res = c.res, r = g.length - 1, vals = c.vals || {};
  const blank = String(raw == null ? '' : raw).trim() === '';
  if (blank) return { ok: false, why: '빈칸이에요.' };
  if (field === 'judge') {
    const j = crcParseJudge(raw), want = res.ok ? 'O' : 'X';
    if (!j) return { ok: false, why: 'O(오류 없음 → 받아들임) 또는 X(오류 → 프레임 버림)로 적어요.' };
    if (j === want) return { ok: true, why: '' };
    const mine = crcBits(vals.rem);
    if (mine && mine.length === r && (/1/.test(mine) ? 'X' : 'O') !== j)
      return { ok: false, why: `직접 구한 나머지(${mine})와 판정이 어긋나요 — 나머지가 0 이 아니면 오류, 모두 0 이면 받아들여요 (p.10).` };
    return want === 'X'
      ? { ok: false, why: `나머지 ${res.rem} 이 0 이 아니라 오류예요 — 받는 쪽은 그 프레임을 버려요 (p.10, p.68).` }
      : { ok: false, why: `나머지가 ${res.rem} (모두 0) 이라 오류가 없다고 보고 받아들여요 (p.14 결과 000).` };
  }
  if (field === 'r') {
    const t = String(raw).trim().replace(/(비트|bit|bits|개)$/i, '');
    if (!/^\d+$/.test(t)) return { ok: false, why: '숫자로 적어 주세요.' };
    const v = +t;
    if (v === r) return { ok: true, why: '' };
    if (v === g.length) return { ok: false, why: `생성자 G 가 r+1 = ${g.length} 비트라 CRC 는 r = ${r} 비트예요 (p.10 — 33비트 생성자면 CRC 32비트).` };
    return { ok: false, why: `CRC 비트 수 r = G 의 비트 수 − 1 = ${g.length} − 1 = ${r} (p.10).` };
  }
  const v = crcBits(raw);
  if (v == null) return { ok: false, why: '0 과 1 로만 적어요 (띄어쓰기는 괜찮아요).' };
  if (field === 'padded') {
    if (v === res.padded) return { ok: true, why: '' };
    if (v === c.d) return { ok: false, why: `D 뒤에 0 을 r = ${r} 개 붙여야 해요 → ${c.d} ${crcZeros(r)} (p.13).` };
    if (v.startsWith(c.d) && !/1/.test(v.slice(c.d.length))) {
      const z = v.length - c.d.length;
      return { ok: false, why: z === g.length ? `0 을 G 비트 수(${g.length})만큼 붙였어요 — 0 의 개수는 나누는 수 비트 수보다 하나 적은 ${r} 개예요 (p.13).` : `0 은 r = ${r} 개 붙여요 (지금 ${z} 개, p.13).` };
    }
    return { ok: false, why: `나눌 값 = D 그대로 + 0 ${r} 개 = ${res.padded.length} 비트예요 (p.12 D·2^r).` };
  }
  if (field === 'rem') {
    if (v === res.rem) return { ok: true, why: '' };
    if (v.length < r && crcZeros(r - v.length) + v === res.rem) return { ok: false, why: `나머지는 앞의 0 까지 r = ${r} 자리를 다 적어요 → ${res.rem} (p.13 나머지 001).` };
    if (v.length === r + 1 && v[0] === '0' && v.slice(1) === res.rem) return { ok: false, why: `나머지는 r = ${r} 비트예요 — 맨 앞 0 은 떼어요 → ${res.rem}.` };
    if (c.recv != null) {
      if (v === crcEncode(c.recv, g).rem && v !== res.rem) return { ok: false, why: '받는 쪽은 받은 비트열 뒤에 0 을 또 붙이지 않고 그대로 G 로 나눠요 (p.14: 100100001 ÷ 1101).' };
    } else if (c.d.length >= g.length && v === crcDivide(c.d, g).rem) {
      return { ok: false, why: `D 뒤에 0 을 ${r} 개 붙이지 않고 나눴어요 — ${res.padded} 을 나눠요 (p.13).` };
    }
    const dvd = c.recv != null ? c.recv : res.padded;
    if (v === crcArithRem(dvd, g) && v !== res.rem) return { ok: false, why: '보통 나눗셈(빌려 오는 뺄셈)으로 계산했어요 — CRC 는 모듈로 2, 빼기 대신 자리마다 XOR(같으면 0, 다르면 1) 해요 (p.12~13).' };
    if (v === res.quotient) return { ok: false, why: '몫을 적었어요 — 필요한 건 맨 아래 남는 나머지예요.' };
    if (v.length !== r) return { ok: false, why: `나머지는 r = ${r} 비트예요 (지금 ${v.length} 비트).` };
    return { ok: false, why: '한 단계씩 다시 따라가 보세요 — 맨 앞이 1 이면 G, 0 이면 0…0 과 XOR, 그다음 비트를 하나 내려요 (② 긴 나눗셈 탭).' };
  }
  if (field === 'sent') {
    const want = res.sent, d = c.d;
    if (v === want) return { ok: true, why: '' };
    if (v === res.padded) return { ok: false, why: `덧붙인 0 자리에 나머지 R(${res.rem})을 넣어야 해요 — 보내는 것은 <D, R> (p.10).` };
    if (v === res.rem + d) return { ok: false, why: 'R 은 D 앞이 아니라 뒤에 붙여요 — <D, R>.' };
    if (v === d + res.quotient) return { ok: false, why: '몫이 아니라 나머지 R 을 D 뒤에 붙여요.' };
    if (v.length === d.length + r && v.startsWith(d)) {
      const mine = crcBits(vals.rem);
      if (mine && mine !== res.rem && v === d + mine) return { ok: false, why: '나머지 칸이 틀려서 같이 틀렸어요 — 나머지부터 고쳐 보세요.' };
      return { ok: false, why: `D 뒤 ${r} 비트(나머지)가 달라요 — R = remainder[D·2^r / G] 를 다시 구해 보세요 (p.12).` };
    }
    if (v.startsWith(d) && crcZeros(r - (v.length - d.length)) + v.slice(d.length) === res.rem) return { ok: false, why: `나머지의 앞 0 도 그대로 붙여요 — 보내는 비트열은 D ${d.length} + R ${r} = ${d.length + r} 비트.` };
    if (v.length !== d.length + r) return { ok: false, why: `보내는 비트열은 D ${d.length} 비트 + R ${r} 비트 = ${d.length + r} 비트예요 (지금 ${v.length} 비트).` };
    return { ok: false, why: '앞 부분은 D 를 그대로 옮겨 적어요.' };
  }
  const st = res.steps[c.i];
  if (field === 'sub') {
    if (v === st.sub) return { ok: true, why: '' };
    if (st.q === '0' && v === crcZeros(r)) return { ok: true, why: '' };        // p.15 그림처럼 000 으로 적음
    if (st.q === '0' && v === g) return { ok: false, why: `이 단계 지금 값(${st.win})의 맨 앞이 0 이라 G 대신 ${crcZeros(r + 1)} 으로 XOR 해요 (p.13 말풍선) — 몫도 0.` };
    if (st.q === '1' && !/1/.test(v)) return { ok: false, why: `지금 값(${st.win})의 맨 앞이 1 이라 G(${g})로 XOR 해요 — 몫 1.` };
    return { ok: false, why: `아래에 쓰는 값은 G(${g}) 아니면 ${crcZeros(r + 1)} 둘 중 하나 — 지금 값 맨 앞 비트로 정해요 (p.13).` };
  }
  if (field === 'win') {
    if (v === st.win) return { ok: true, why: '' };
    if (st.win[0] === '0' && v === st.win.slice(1)) return { ok: true, why: '' };    // p.15 그림처럼 맨 앞 0 을 뺀 꼴
    const prev = res.steps[c.i - 1];
    if (prev && v === prev.res) return { ok: false, why: `XOR 결과(${prev.res}) 뒤에 다음 비트 ${prev.down} 을 하나 내려 붙여요 (p.13 빨간 화살표).` };
    if (prev && v === crcXor(prev.win, prev.sub)) return { ok: false, why: `XOR 결과의 맨 앞 0 을 떼고 다음 비트 ${prev.down} 을 내려요 → ${st.win}.` };
    if (prev && v.length === r + 1 && v.slice(0, r) === prev.res) return { ok: false, why: `내려오는 비트는 나눌 값의 다음 자리 ${prev.down} 이에요.` };
    if (prev && v.length === r + 1 && v[r] === prev.down) return { ok: false, why: `윗줄 두 값(${prev.win} · ${prev.sub})을 자리마다 XOR — 같으면 0, 다르면 1 (빌려 오지 않아요). 맨 앞을 떼면 ${prev.res}.` };
    return { ok: false, why: `지금 값 = 윗줄 XOR 결과 ${r} 비트 + 다음 비트 하나 = ${r + 1} 비트.` };
  }
  if (field === 'quot') {
    if (v === res.quotient) return { ok: true, why: '' };
    const k = res.steps.length;
    if (v.length !== k) return { ok: false, why: `몫은 단계 수만큼 ${k} 자리예요 (단계마다 한 자리, p.13 몫 111101).` };
    const bad = [...v].map((b, i) => b === res.quotient[i] ? 0 : i + 1).filter(Boolean);
    return { ok: false, why: `${bad.join(' · ')}번째 자리가 달라요 — G 로 XOR 한 단계는 1, 0…0 으로 XOR 한 단계는 0.` };
  }
  return CRC_NO;
}

const CRC_EXAMPLES = {
  lec: { d: '100100', g: '1101', tag: '수업 예제 p.6-13' },
  lec2: { d: '101110', g: '1001', tag: '수업 예제 p.6-15' },
  exams: [{ d: '10100011', g: '1001', tag: '2018 기말 5번' }],
  recv: [
    { recv: '100100001', g: '1101', tag: '수업 예제 p.6-14' },
    { recv: '101110011', g: '1001', tag: '수업 예제 p.6-15 Receiver' },
  ],
};

// ════════════════════════════════════════════════════════
//  무작위 문제
// ════════════════════════════════════════════════════════
function crcPick(a) { return a[prRand(0, a.length - 1)]; }
function crcRandBits(n) { let s = ''; for (let i = 0; i < n; i++) s += Math.random() < 0.5 ? '0' : '1'; return s; }
function crcRandG(len) { return len <= 2 ? '11' : '1' + crcRandBits(len - 2) + '1'; }
let CRC_LAST = '';
function crcNewCase(size) {
  const mix = size === 'mix';
  let best = null;
  for (let t = 0; t < 60; t++) {
    const g = crcRandG(mix ? prRand(3, 5) : 4), d = '1' + crcRandBits((mix ? prRand(5, 10) : prRand(6, 8)) - 1);
    const e = crcEncode(d, g), sig = g + '/' + d;
    if (sig === CRC_LAST) continue;
    best = { d, g };
    if (Math.random() < 0.15 || /0/.test(e.quotient)) break;
  }
  CRC_LAST = best.g + '/' + best.d;
  return best;
}
// 받는 쪽: kind 'clean' | 'bit'(1비트 뒤집기) | 'burst'(길이 2~r) | 'hidden'(G 의 배수만큼 바뀜 → 나머지 0 인데 실제로는 오류)
function crcFlip(s, at, pat) { const a = s.split(''); for (let i = 0; i < pat.length; i++) if (pat[i] === '1') a[at + i] = a[at + i] === '1' ? '0' : '1'; return a.join(''); }
function crcNewRecvCase(size, hidden) {
  const b = crcNewCase(size), e = crcEncode(b.d, b.g), r = e.r, n = e.sent.length;
  let kind = Math.random() < 0.5 ? 'clean' : (r >= 2 && Math.random() < 0.4 ? 'burst' : 'bit');
  if (kind !== 'clean' && hidden && Math.random() < 0.2) kind = 'hidden';
  let recv = e.sent, pat = '', at = 0;
  if (kind === 'bit') { pat = '1'; at = prRand(0, n - 1); }
  else if (kind === 'burst') { const L = prRand(2, r); pat = '1' + crcRandBits(L - 2) + '1'; at = prRand(0, n - L); }
  else if (kind === 'hidden') { pat = b.g; at = prRand(0, n - b.g.length); }
  if (pat) recv = crcFlip(e.sent, at, pat);
  return { recv, g: b.g, sent: e.sent, d: b.d, kind, at, pat };
}

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let CRC = null;
const CRC_VIEWS = [['send', '① 기출형 보내는 비트열'], ['long', '② 긴 나눗셈 한 줄씩'], ['recv', '③ 받는 쪽 검사'], ['trap', '④ 용어 · 함정 OX']];
const CRC_CSS = `
  .crc-in { font-family: var(--mono); letter-spacing: 1px; }
  .crc-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .crc-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .crc-given { font-size: 15px; line-height: 1.8; margin: 0 0 10px; }
  .crc-given .m { font-family: var(--mono); font-weight: 600; }
  .crc-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .crc-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .crc-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .crc-qs { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px 14px; align-items: center; max-width: 640px; }
  .crc-qs label { font-size: 14px; line-height: 1.5; }
  .crc-qs label small { color: var(--sub); }
  .crc-qs .crc-in { width: 170px; }
  .crc-qs .crc-in.short { width: 70px; }
  .crc-why { list-style: none; padding: 0; margin: 6px 0 0; }
  .crc-why li { padding: 3px 0; }
  .crc-why li b { font-family: var(--sans); }
  .crc-steps { margin: 6px 0 8px; padding-left: 20px; }
  .crc-steps li { margin: 2px 0; }
  .crc-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  /* 긴 나눗셈: 글자 한 칸 = --cw, 입력칸 글자도 같은 간격으로 (Plex Mono 글자 폭 0.6em) */
  .crc-div { --cw: 28px; display: grid; grid-template-columns: max-content repeat(var(--n), var(--cw)); align-items: end; row-gap: 2px; margin: 6px 0 4px; font-family: var(--mono); font-size: 16px; overflow-x: auto; padding-bottom: 4px; }
  .crc-div .crc-g { grid-column: 1; padding-right: 6px; font-weight: 600; white-space: nowrap; text-align: right; }
  .crc-div .crc-g .gn { display: none; }
  .crc-div .crc-g small { display: block; font-family: var(--sans); font-size: 10px; color: var(--sub); font-weight: 700; }
  .crc-div .crc-b { text-align: center; border-top: 1.5px solid var(--ink); padding-top: 2px; font-weight: 600; }
  .crc-div .crc-b.z { color: var(--sub); }
  .crc-div .crc-b.w { background: var(--hl); }
  .crc-div .crc-t { text-align: center; color: var(--ink); }
  .crc-div .crc-lab { grid-column: 1; font-family: var(--sans); font-size: 11px; color: var(--sub); text-align: right; padding-right: 8px; white-space: nowrap; align-self: center; }
  .crc-div input.crc-in { width: 100%; min-width: 0; box-sizing: border-box; height: 32px; padding: 0 0 0 calc((var(--cw) - 0.6em) / 2); text-align: left; font-size: 16px;
    letter-spacing: calc(var(--cw) - 0.6em); }
  .crc-div input.crc-in.sub { border-bottom: 1.5px solid var(--ink); }
  .crc-div .crc-a { text-align: center; font-weight: 600; }
  .crc-div .crc-a.sub { border-bottom: 1.5px solid var(--ink); }
  .crc-div .crc-a.rem { background: var(--hl); }
  .crc-div .crc-a.qo { color: var(--sub); }
  .crc-ox { font-size: 16px; line-height: 1.75; margin: 4px 0 12px; }
  .crc-choices { display: flex; gap: 10px; }
  .crc-choices button { min-width: 86px; min-height: 48px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
  .crc-choices button.ok { background: var(--hl); border-color: var(--hl); }
  .crc-choices button.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .crc-choices button:disabled { cursor: default; }
  .crc-choices kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .crc-blank { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .crc-blank .crc-in { width: 200px; font-family: var(--sans); letter-spacing: 0; }
  .crc-prog { font-size: 12px; color: var(--sub); margin-bottom: 8px; font-family: var(--mono); }
  .crc-recv { display: inline-block; font-family: var(--mono); font-size: 18px; font-weight: 600; letter-spacing: 2px; padding: 4px 10px; border: 1.5px solid var(--ink); border-radius: 8px; margin: 2px 0 10px; }
  .crc-recv .fl { background: var(--bad-bg); color: var(--bad-tag); border-radius: 3px; }
  @media (max-width: 560px) {
    .crc-div { --cw: min(26px, calc((100vw - 134px) / var(--n))); font-size: 15px; }
    .crc-div .crc-g { font-size: 12px; } .crc-div .crc-g .gs, .crc-div .crc-g small { display: none; } .crc-div .crc-g .gn { display: inline; }
    .crc-div .crc-lab { font-size: 10px; padding-right: 4px; }
    .pr-answer .crc-div { --cw: min(26px, calc((100vw - 166px) / var(--n))); }
    .crc-div input.crc-in { font-size: 15px; height: 34px; }
    .crc-div .crc-g { padding-right: 4px; }
    .crc-qs { grid-template-columns: minmax(0, 1fr); gap: 4px 0; }
    .crc-qs .crc-in { width: 100%; max-width: 260px; margin-bottom: 6px; }
    .crc-recv { font-size: 16px; letter-spacing: 1px; }
  }
`;
function crcLoadOpt() {
  const d = { size: 'exam', send: 'steps', table: 'off', hidden: 'off' };
  try {
    const o = JSON.parse(localStorage.getItem('crcOpt') || 'null');
    if (o) return { size: o.size === 'mix' ? 'mix' : 'exam', send: o.send === 'answer' ? 'answer' : 'steps', table: o.table === 'on' ? 'on' : 'off', hidden: o.hidden === 'on' ? 'on' : 'off' };
  } catch (e) { /* 저장소 없음 */ }
  return d;
}
function crcSaveOpt() { try { localStorage.setItem('crcOpt', JSON.stringify(CRC.opt)); } catch (e) { /* 무시 */ } }
function crcMount(root) {
  CRC = { view: 'send', opt: crcLoadOpt(), st: null, exam: 0, lec: 0, rex: 0 };
  root.innerHTML = `<style>${CRC_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="crc-views"></div>
      <div class="crc-opts" id="crc-opts"></div>
      <div class="pr-sub" style="margin-top:10px">비트열은 0 · 1 로 적고 띄어쓰기는 무시합니다. 칸에서 Enter = 다음 빈칸, 다 채우면 채점 · 채점 뒤 모두 맞으면 Enter = 다음 문제 (Ctrl+Enter = 바로 채점).
        나눗셈은 모듈로 2 — 빼기 대신 자리마다 XOR 입니다. 설정은 브라우저에 기억합니다.</div>
    </div>
    <div id="crc-main"></div>`;
  crcSetView('send');
}
function crcSetOpt(k, v) { CRC.opt[k] = v; crcSaveOpt(); crcRenderOpts(); if (k === 'size' || k === 'hidden') crcNext(); else { if (CRC.st) { CRC.st.marks = null; CRC.st.whys = null; } crcRender(); } }
function crcSeg(k, pairs) {
  return `<div class="pr-seg">${pairs.map(([v, nm]) => `<button class="${CRC.opt[k] === v ? 'active' : ''}" onclick="crcSetOpt('${k}', '${v}')">${nm}</button>`).join('')}</div>`;
}
function crcRenderOpts() {
  const v = CRC.view;
  let h = '';
  if (v !== 'trap') h += `<span class="k">크기</span>${crcSeg('size', [['exam', '기출 크기 (G 4비트 · D 6~8비트)'], ['mix', '섞기 (G 3~5비트 · D 5~10비트)']])}`;
  if (v === 'send') h += `<span class="k">칸</span>${crcSeg('send', [['steps', '단계별 4칸 (r · 나눌 값 · 나머지 · 보내는 비트열)'], ['answer', '기출처럼 답만 (보내는 비트열)']])}`;
  if (v === 'recv') h += `<span class="k">나눗셈 표</span>${crcSeg('table', [['off', '답만 (나머지 · 판정)'], ['on', '표도 쓰기 (② 와 같은 계단 표)']])}`;
  if (v === 'recv') h += `<span class="k">오류</span>${crcSeg('hidden', [['off', '찾을 수 있는 오류만'], ['on', '못 찾는 오류도 가끔 (p.10)']])}`;
  document.getElementById('crc-opts').innerHTML = h;
}
function crcSetView(v) {
  CRC.view = v;
  document.getElementById('crc-views').innerHTML = CRC_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="crcSetView('${id}')">${nm}</button>`).join('');
  crcRenderOpts();
  crcNext();
}
function crcMain() { return document.getElementById('crc-main'); }
function crcMode() { return CRC_MODES[CRC.view]; }
function crcNext() { crcMode().make(); crcRender(); }
function crcRender() { crcMode().render(); }
function crcCheck() {
  crcMode().check(); crcRender();
  const bad = crcMain().querySelector('input.crc-in.ng'), res = crcMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function crcReveal() { CRC.st.revealed = true; crcRender(); }
function crcAllOk() { const S = CRC.st; return !!S && !!S.marks && Object.keys(S.marks).length > 0 && Object.values(S.marks).every(Boolean); }
// 칸 안 Enter: 뒤쪽 빈칸으로 → 없으면 채점 → 채점 뒤 모두 맞으면 다음 문제 (Ctrl+Enter = 바로 채점)
function crcKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (CRC.view === 'trap') { crcTrapEnter(); return; }
  if (crcAllOk()) { crcNext(); crcFocusFirst(); return; }
  const ins = [...crcMain().querySelectorAll('input.crc-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    if (nx) { nx.focus(); return; }
  }
  crcCheck();
}
function crcFocusFirst() { const x = crcMain().querySelector('input.crc-in'); if (x) x.focus(); }
function crcInput(key, ph, mode, cls, style) {
  const S = CRC.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num crc-in${cls ? ' ' + cls : ''}${mk}" data-k="${key}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" inputmode="${mode || 'numeric'}"
    ${style ? `style="${style}"` : ''} aria-label="${escHtml(S.labels && S.labels[key] || key)}" oninput="CRC.st.vals['${key}'] = this.value" onkeydown="crcKey(event)">`;
}
function crcActions(extra) {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="crcCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="crcReveal()">👀 풀이 보기</button>
    <button class="pr-btn" onclick="crcNext()">다음 문제 →</button>${extra || ''}</div>`;
}
// 채점 결과 + 틀린 칸 안내 (.pr-result 라 채점 전에는 AI 질문 글에서 빠진다)
function crcResult() {
  const S = CRC.st;
  if (!S.marks) return '';
  const keys = Object.keys(S.marks), ok = keys.filter(k => S.marks[k]).length;
  if (ok === keys.length) return `<div class="pr-result good"><b>🎉 모두 정답입니다!</b> ${ok} / ${keys.length} · Enter = 다음 문제</div>`;
  const list = keys.filter(k => !S.marks[k]).map(k => `<li><b>${escHtml(S.labels[k])}</b> — ${S.whys[k] ? escHtml(S.whys[k]) : '다시 계산해 보세요.'}</li>`).join('');
  return `<div class="pr-result bad"><b>채점 결과</b> ${ok} / ${keys.length} 정답 · 빨간 칸을 고쳐 Enter 로 다시 채점하세요.<ul class="crc-why">${list}</ul></div>`;
}
function crcGradeKeys(keys, ctx) {
  const S = CRC.st;
  keys.forEach(([key, field, i]) => { const x = crcCellCheck(field, S.vals[key], Object.assign({ vals: S.vals, i }, ctx)); S.marks[key] = x.ok; S.whys[key] = x.why; });
}
function crcSp(s) { return String(s).split('').join(' '); }
function crcTag(c) { return c.tag ? `<span class="pr-chip">${escHtml(c.tag)}</span> ` : ''; }

// ── 긴 나눗셈 계단 표 (②, ③ 표 쓰기) ──
// dividend 를 G 로 나누는 표. 입력: 단계 2~k 의 지금 값(w), 단계 1~k 의 아래 값(s), 나머지(rem), 몫(quot) — DOM 순서 = Enter 순서(몫은 맨 뒤, 화면에선 맨 위)
// show = true 면 입력 대신 정답(풀이)
function crcDivTable(dividend, g, res, pre, show, padFrom) {
  const S = CRC.st, r = g.length - 1, n = dividend.length, k = res.steps.length;
  S.labels = S.labels || {};
  const col = (c0, span) => `grid-column: ${c0 + 2} / span ${span}`;
  let h = `<div class="crc-div" style="--n:${n}">`;
  // 1행: 몫 (맨 위, DOM 은 맨 뒤)
  // 2행: G ) 나눌 값
  h += `<div class="crc-g" style="grid-row:2"><span class="gs">${crcSp(g)} )</span><span class="gn">${g})</span><small>G (나누는 수)</small></div>`;
  for (let j = 0; j < n; j++) h += `<div class="crc-b${padFrom != null && j >= padFrom ? ' z' : ''}${j <= r ? ' w' : ''}" style="grid-row:2; grid-column:${j + 2}">${dividend[j]}</div>`;
  let row = 3;
  res.steps.forEach((st, i) => {
    if (i > 0) {
      const key = `${pre}w${i}`; S.labels[key] = `${i + 1}단계 지금 값`;
      h += `<div class="crc-lab" style="grid-row:${row}">${i + 1}단계</div>`;
      h += show ? st.win.split('').map((b, j) => `<div class="crc-a" style="grid-row:${row}; grid-column:${i + j + 2}">${b}</div>`).join('')
        : `<div style="grid-row:${row}; ${col(i, r + 1)}">${crcInput(key, '', 'numeric', '')}</div>`;
      row++;
    }
    const key = `${pre}s${i}`; S.labels[key] = `${i + 1}단계 아래 값 (G 또는 0…0)`;
    if (i === 0) h += `<div class="crc-lab" style="grid-row:${row}">1단계</div>`;
    h += show ? st.sub.split('').map((b, j) => `<div class="crc-a sub${st.q === '0' ? ' qo' : ''}" style="grid-row:${row}; grid-column:${i + j + 2}">${b}</div>`).join('')
      : `<div style="grid-row:${row}; ${col(i, r + 1)}">${crcInput(key, '', 'numeric', 'sub')}</div>`;
    row++;
  });
  S.labels[pre + 'rem'] = '나머지';
  h += `<div class="crc-lab" style="grid-row:${row}">나머지</div>`;
  h += show ? res.rem.split('').map((b, j) => `<div class="crc-a rem" style="grid-row:${row}; grid-column:${n - r + j + 2}">${b}</div>`).join('')
    : `<div style="grid-row:${row}; ${col(n - r, r)}">${crcInput(pre + 'rem', '', 'numeric', '')}</div>`;
  S.labels[pre + 'quot'] = '몫';
  h += `<div class="crc-lab" style="grid-row:1">몫</div>`;
  h += show ? res.quotient.split('').map((b, j) => `<div class="crc-t" style="grid-row:1; grid-column:${r + j + 2}">${b}</div>`).join('')
    : `<div style="grid-row:1; ${col(r, k)}">${crcInput(pre + 'quot', '', 'numeric', '')}</div>`;
  return h + '</div>';
}
function crcDivKeys(res, pre) {
  const keys = [];
  res.steps.forEach((_, i) => { if (i > 0) keys.push([`${pre}w${i}`, 'win', i]); keys.push([`${pre}s${i}`, 'sub', i]); });
  keys.push([pre + 'rem', 'rem'], [pre + 'quot', 'quot']);
  return keys;
}
// 풀이 줄글 (단계마다 한 줄)
function crcStepList(res, g) {
  const r = g.length - 1;
  return `<ol class="crc-steps">${res.steps.map((st, i) => `<li><span class="m">${st.win}</span> 맨 앞 ${st.q} → ${st.q === '1' ? `G <span class="m">${g}</span>` : `<span class="m">${crcZeros(r + 1)}</span> (p.13)`} 와 XOR = <span class="m">${crcXor(st.win, st.sub)}</span> → 맨 앞 떼고 <span class="m">${st.res}</span>${st.down != null ? ` + 내린 비트 ${st.down}` : ' = <b>나머지</b>'}</li>`).join('')}</ol>`;
}

// ── ① 기출형 보내는 비트열 ──
function crcMakeSend(c) {
  const cs = c || crcNewCase(CRC.opt.size);
  CRC.st = { c: cs, res: crcEncode(cs.d, cs.g), vals: {}, marks: null, whys: null, revealed: false, labels: {} };
}
function crcExSend(which) {
  const e = which === 'exam' ? CRC_EXAMPLES.exams[CRC.exam++ % CRC_EXAMPLES.exams.length] : [CRC_EXAMPLES.lec, CRC_EXAMPLES.lec2][CRC.lec++ % 2];
  CRC_MODES[CRC.view].make(Object.assign({}, e)); crcRender(); crcFocusFirst();
}
const CRC_SEND_Q = [['r', 'CRC 비트 수 <b>r</b> <small>(나머지 자리 수)</small>', 'short'], ['padded', '나눌 값 <small>(D 뒤에 0 을 r 개)</small>', ''], ['rem', '나머지 <b>R</b> <small>(r 자리 — 앞 0 포함)</small>', ''], ['sent', '<b>보내는 비트열</b> <small>(데이터 비트 + 추가 비트)</small>', '']];
function crcRenderSend() {
  const S = CRC.st, c = S.c, res = S.res, only = CRC.opt.send === 'answer';
  const Q = only ? CRC_SEND_Q.filter(q => q[0] === 'sent') : CRC_SEND_Q;
  Q.forEach(([k, l]) => { S.labels[k] = l.replace(/<[^>]+>/g, ''); });
  const qs = Q.map(([k, l, cls]) => `<label for="crcq-${k}">${l}</label><div>${crcInput(k, k === 'r' ? '' : '0 · 1', k === 'r' ? 'numeric' : 'numeric', cls).replace('<input ', `<input id="crcq-${k}" `)}</div>`).join('');
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b>
    <ol class="crc-steps">
      <li>G = ${c.g} 는 ${c.g.length} 비트 = r + 1 → <b>r = ${res.r}</b> (p.10)</li>
      <li>D 뒤에 0 을 ${res.r} 개 → 나눌 값 <b>${res.padded}</b> (0 개수는 G 비트 수보다 하나 적게, p.13)</li>
      <li>${res.padded} 를 ${c.g} 로 모듈로 2 나눗셈(빼기 대신 XOR) → 몫 ${res.quotient}, 나머지 <b>${res.rem}</b> (R = remainder[D·2^r / G], p.12)</li>
      <li>보내는 비트열 = D 뒤에 R = ${c.d} + ${res.rem} = <b>${res.sent}</b></li>
    </ol>${crcDivTable(res.padded, c.g, res, 'x', true, c.d.length)}${crcStepList(res, c.g)}</div>`;
  crcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">① 기출형 보내는 비트열</h3>
    <div class="crc-given">${crcTag(c)}순환중복검사(CRC)를 이용하여 전송되는 비트열(데이터 비트 + 추가 비트)을 구하시오. 생성자는 <b class="m">"${c.g}"</b> 이고 데이터는 <b class="m">"${c.d}"</b> 이다.</div>
    <div class="crc-qs">${qs}</div>
    ${crcResult()}${sol}
    ${crcActions('<button class="pr-btn ghost" onclick="crcExSend(\'lec\')">📄 수업 예제 (p.13 · p.15)</button><button class="pr-btn ghost" onclick="crcExSend(\'exam\')">📝 기출 (2018-5)</button>')}</div>`;
}
function crcCheckSend() {
  const S = CRC.st; S.marks = {}; S.whys = {};
  const keys = CRC.opt.send === 'answer' ? [['sent', 'sent']] : CRC_SEND_Q.map(([k]) => [k, k]);
  crcGradeKeys(keys, { g: S.c.g, d: S.c.d, res: S.res });
}

// ── ② 긴 나눗셈 한 줄씩 ──
function crcRenderLong() {
  const S = CRC.st, c = S.c, res = S.res, r = res.r;
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b> — 나머지 <b>${res.rem}</b> · 몫 ${res.quotient} · 보내는 비트열 <b>${res.sent}</b>
    ${crcDivTable(res.padded, c.g, res, 'x', true, c.d.length)}${crcStepList(res, c.g)}
    <div class="crc-note">회색 글자 단계(몫 0)는 지금 값 맨 앞이 0 이라 G 대신 ${crcZeros(r + 1)} 을 쓴 곳입니다 (p.13 말풍선). p.15 그림처럼 맨 앞 0 을 뺀 ${r} 자리로 적어도 정답으로 받습니다.</div></div>`;
  crcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">② 긴 나눗셈 한 줄씩</h3>
    <div class="crc-given">${crcTag(c)}생성자 G = <b class="m">${c.g}</b> (r = ${r}), 데이터 D = <b class="m">${c.d}</b>. D 뒤에 0 을 ${r} 개 붙인 <b class="m">${res.padded}</b> 를 G 로 나눈다.
      단계마다 <b>지금 값</b>(${r + 1} 비트)과 그 <b>아래에 쓸 값</b>(G 또는 ${crcZeros(r + 1)})을 적고, 마지막에 <b>나머지</b>(${r} 비트)와 맨 위 <b>몫</b>을 적으시오. 1단계 지금 값은 나눌 값 맨 앞 ${r + 1} 비트(초록)입니다.</div>
    ${crcDivTable(res.padded, c.g, res, 'l', false, c.d.length)}
    ${crcResult()}${sol}
    ${crcActions('<button class="pr-btn ghost" onclick="crcExSend(\'lec\')">📄 수업 예제 (p.13 · p.15)</button><button class="pr-btn ghost" onclick="crcExSend(\'exam\')">📝 기출 (2018-5)</button>')}</div>`;
}
function crcCheckLong() { const S = CRC.st; S.marks = {}; S.whys = {}; crcGradeKeys(crcDivKeys(S.res, 'l'), { g: S.c.g, d: S.c.d, res: S.res }); }

// ── ③ 받는 쪽 검사 ──
function crcMakeRecv(c) {
  const cs = c || crcNewRecvCase(CRC.opt.size, CRC.opt.hidden === 'on');
  CRC.st = { c: cs, res: crcReceive(cs.recv, cs.g), vals: {}, marks: null, whys: null, revealed: false, labels: { rem: '나머지', judge: '판정' } };
}
function crcExRecv() { const e = CRC_EXAMPLES.recv[CRC.rex++ % CRC_EXAMPLES.recv.length]; crcMakeRecv(Object.assign({ kind: 'clean' }, e)); crcRender(); crcFocusFirst(); }
function crcRenderRecv() {
  const S = CRC.st, c = S.c, res = S.res, r = res.r, table = CRC.opt.table === 'on';
  if (table) { S.labels.trem = '나머지'; }
  const recvShow = !(S.marks || S.revealed) || !c.pat ? escHtml(c.recv)
    : c.recv.split('').map((b, i) => i >= c.at && i < c.at + c.pat.length && c.pat[i - c.at] === '1' ? `<span class="fl">${b}</span>` : b).join('');
  const what = { clean: '오류 없이 그대로 도착했습니다.', bit: `${c.at + 1}번째 비트 하나가 바뀌었습니다(빨강).`, burst: `길이 ${c.pat && c.pat.length} 의 버스트 오류(빨강)가 났습니다 — r + 1 = ${r + 1} 비트 미만이라 반드시 찾습니다 (p.10).`,
    hidden: `실제로는 오류가 났지만(빨강, G 만큼 바뀜) 나머지가 0 이라 받는 쪽은 모릅니다 — CRC 는 모든 오류를 찾지는 못하고 r + 1 비트 미만 버스트만 보장합니다 (p.10, 2019 기출 ⑥).` }[c.kind || 'clean'];
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b> — 받은 비트열을 <b>그대로</b>(0 을 더 붙이지 않고) G 로 나눔 (p.14)
    ${crcDivTable(c.recv, c.g, res, 'x', true, null)}${crcStepList(res, c.g)}
    <div>나머지 <b>${res.rem}</b> → ${res.ok ? '모두 0 → <b>O</b> 오류 없다고 보고 받아들임' : '0 이 아님 → <b>X</b> 오류 검출, 프레임을 버림 (p.68)'}</div>
    ${c.sent ? `<div class="crc-note">보낸 비트열은 ${c.sent} · ${what}</div>` : ''}</div>`;
  const ans = table ? crcDivTable(c.recv, c.g, res, 't', false, null) + `<div class="crc-qs"><label for="crcq-judge">판정 <small>(O = 오류 없음 → 받아들임 · X = 오류 → 프레임 버림)</small></label><div>${crcInput('judge', 'O / X', 'text', 'short').replace('<input ', '<input id="crcq-judge" ')}</div></div>`
    : `<div class="crc-qs"><label for="crcq-rem">받은 비트열을 G 로 나눈 <b>나머지</b> <small>(${r} 자리)</small></label><div>${crcInput('rem', '0 · 1', 'numeric', '').replace('<input ', '<input id="crcq-rem" ')}</div>
      <label for="crcq-judge"><b>판정</b> <small>(O = 오류 없음 → 받아들임 · X = 오류 → 프레임 버림)</small></label><div>${crcInput('judge', 'O / X', 'text', 'short').replace('<input ', '<input id="crcq-judge" ')}</div></div>`;
  crcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">③ 받는 쪽 검사</h3>
    <div class="crc-given">${crcTag(c)}생성자 G = <b class="m">${c.g}</b> (r = ${r}) 를 쓰는 링크에서 아래 비트열(데이터 + CRC)을 받았다. 받는 쪽이 오류를 검출하는지 판정하시오.</div>
    <div class="crc-recv">${recvShow}</div>
    ${ans}
    ${crcResult()}${sol}
    ${crcActions('<button class="pr-btn ghost" onclick="crcExRecv()">📄 수업 예제 (p.14 · p.15)</button>')}</div>`;
}
function crcCheckRecv() {
  const S = CRC.st; S.marks = {}; S.whys = {};
  const ctx = { g: S.c.g, recv: S.c.recv, res: S.res };
  if (CRC.opt.table === 'on') {
    crcGradeKeys(crcDivKeys(S.res, 't'), ctx);
    const v = Object.assign({}, S.vals, { rem: S.vals.trem }), x = crcCellCheck('judge', S.vals.judge, Object.assign({}, ctx, { vals: v }));
    S.marks.judge = x.ok; S.whys.judge = x.why;
  } else crcGradeKeys([['rem', 'rem'], ['judge', 'judge']], ctx);
}

// ── ④ 용어 · 함정 OX — 강의 슬라이드에 있는 내용만, 문항마다 쪽 번호. b = 빈칸(정답 낱말 목록) ──
const CRC_OX = [
  { q: 'CRC 는 모든 비트 오류를 검출할 수 있다.', a: false, p: 'p.6-10', src: '2019 기출 ⑥', why: 'r 비트 CRC 가 모두 검출한다고 보장하는 건 r+1 비트 미만의 버스트 오류입니다(can detect all burst errors less than r+1 bits).' },
  { q: 'r 비트 CRC 는 길이가 r+1 비트 미만인 버스트 오류를 모두 검출한다.', a: true, p: 'p.6-10', why: '"can detect all burst errors less than r+1 bits".' },
  { q: 'CRC 계산에서 생성자(Generator)가 33비트이면 CRC 길이는 32비트이다.', a: true, p: 'p.6-10', src: '2021 기출 ④', why: '생성자 r+1 비트 → CRC r 비트, 33 − 1 = 32.' },
  { q: '생성자 G 가 r 비트이면 CRC(R)도 r 비트이다.', a: false, p: 'p.6-10', why: '생성자는 r+1 비트, CRC 는 r 비트 — 하나 적습니다.' },
  { q: '이더넷에서는 오류 검출을 위해 체크섬을 이용한다.', a: false, p: 'p.6-9 · 6-11', src: '2020 기출 ②', why: '이더넷 프레임 끝에는 CRC(4바이트)가 붙습니다. 인터넷 체크섬은 전송 계층에서만 씁니다.' },
  { q: '인터넷 체크섬은 (강의 기준) 전송 계층에서만 쓰인다.', a: true, p: 'p.6-9', why: '"used at transport layer only".' },
  { q: '받는 쪽은 받은 <D, R> 을 G 로 나눈 나머지가 0 이 아니면 오류로 판단한다.', a: true, p: 'p.6-10', why: '"If non-zero remainder: error detected!"' },
  { q: '받는 쪽은 받은 <D, R> 뒤에 0 을 r 개 더 붙인 다음 G 로 나눈다.', a: false, p: 'p.6-14', why: '받는 쪽은 받은 비트열 그대로 나눕니다(100100001 ÷ 1101 → 000).' },
  { q: '송신자는 D 뒤에 생성자의 비트 수와 같은 개수의 0 을 붙여 나눈다.', a: false, p: 'p.6-13', why: '"The number of zeros is one less than the number of bits in the divisor" — G 가 4비트면 0 은 3개.' },
  { q: 'CRC 나눗셈 중 나머지의 맨 앞 비트가 0 이면 생성자 대신 모두 0(예: 0000)을 써서 XOR 한다.', a: true, p: 'p.6-13', why: '"When the leftmost bit of the remainder is zero, we must use 0000 instead of the original divisor."' },
  { q: 'CRC 계산의 나눗셈은 모듈로 2 로, 빼기 대신 XOR 을 쓴다.', a: true, p: 'p.6-10 · 6-12', why: '<D,R> 이 G 로 modulo 2 나누어떨어지게, D·2^r XOR R = nG.' },
  { q: 'D = 100100, G = 1101 이면 CRC(나머지)는 001 이다.', a: true, p: 'p.6-13', why: '100100000 ÷ 1101 → 몫 111101, 나머지 001.' },
  { q: 'D = 101110, G = 1001 이면 보내는 비트열은 101110011 이다.', a: true, p: 'p.6-15', why: '나머지 R = 011 → D 뒤에 붙여 101110011.' },
  { q: '생성자가 1001, 데이터가 10100011 이면 전송되는 비트열은 10100011101 이다.', a: true, p: 'p.6-13 방식', src: '2018 기출 5번', why: '10100011000 ÷ 1001 → 나머지 101 → 10100011 + 101.' },
  { q: '이더넷 프레임의 CRC 필드는 4바이트이다.', a: true, p: 'p.6-11', why: 'CRC (4 bytes).' },
  { q: '이더넷 CRC 는 Payload 에만 계산하고 MAC 헤더는 계산에서 뺀다.', a: false, p: 'p.6-11', why: 'CRC 적용 범위는 MAC 헤더 14바이트 + Payload 46~1500바이트입니다.' },
  { q: '이더넷 수신 어댑터가 CRC 로 오류를 발견하면 그 프레임을 버린다.', a: true, p: 'p.6-68', why: '"error detected: frame is dropped".' },
  { q: '단일 비트 패리티로 단일 비트 오류를 검출하고 정정까지 할 수 있다.', a: false, p: 'p.6-8', why: '단일 비트 패리티는 검출만, 2차원 비트 패리티가 검출 + 정정.' },
  { q: '2차원 비트 패리티는 단일 비트 오류를 검출하고 정정할 수 있다.', a: true, p: 'p.6-8', why: '"detect and correct single bit errors".' },
  { q: 'CRC 는 이더넷 · 802.11 WiFi · ATM 에서 널리 쓰인다.', a: true, p: 'p.6-10', why: '"widely used in practice (Ethernet, 802.11 WiFi, ATM)".' },
  { q: 'CRC 는 틀린 비트의 위치를 찾아 고쳐 주는 오류 정정 방식이다.', a: false, p: 'p.6-10', why: 'CRC 는 "error-detection coding" — 오류가 있는지만 알아냅니다(이더넷은 버림).' },
  { q: 'CRC-32 생성 다항식의 최고차항은 x^32 이다.', a: true, p: 'p.6-16', why: 'CRC-32: x^32 + x^26 + … + x + 1.' },
  // 빈칸
  { b: ['crc', 'fcs', '순환중복검사', 'cyclicredundancycheck', 'framechecksequence'], q: 'Ethernet 프레임에서 오류 검출을 위해 사용하는 필드는 (   ) 이다.', a: 'CRC 또는 FCS', p: 'p.6-11 · 6-67', src: '2025 기출 ②⑤', why: '강의 그림의 필드 이름은 CRC(4바이트), 시험 용어는 FCS — 둘 다 정답으로 받습니다(12-18 결정).' },
  { b: ['3', '3개', '세개'], q: '생성자가 1101 이면 송신자는 데이터 D 뒤에 0 을 (   ) 개 붙여 나눈다.', a: '3', p: 'p.6-13', why: '0 의 개수는 나누는 수의 비트 수(4)보다 하나 적습니다.' },
  { b: ['오류', '에러', 'error', '비트오류', '오류있음'], q: '받는 쪽이 <D, R> 을 G 로 나눈 나머지가 0 이 아니면 (   ) 가 있다고 판단한다.', a: '오류', p: 'p.6-10', why: '"If non-zero remainder: error detected!"' },
  { b: ['2차원', '2차원비트', '2차원패리티', '2차원비트패리티', '이차원', 'two-dimensional', 'twodimensional', '2d'], q: '단일 비트 오류를 검출하고 정정까지 할 수 있는 패리티는 (   ) 패리티이다.', a: '2차원 (비트)', p: 'p.6-8', why: 'two-dimensional bit parity: detect and correct single bit errors.' },
  { b: ['16', '16비트'], q: '생성자가 17비트이면 CRC 는 (   ) 비트이다.', a: '16', p: 'p.6-10', why: 'r+1 = 17 → r = 16.' },
  { b: ['4', '4바이트', '4byte', '4bytes'], q: '이더넷 프레임의 CRC 필드 크기는 (   ) 바이트이다.', a: '4', p: 'p.6-11', why: 'CRC (4 bytes).' },
];
function crcBlankNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[\s()·.\-_]/g, '').replace(/^\((.*)\)$/, '$1'); }
function crcBlankOk(it, raw) { const t = crcBlankNorm(raw); return !!t && it.b.some(x => crcBlankNorm(x) === t); }
function crcMakeTrap() {
  // 10문항: 빈칸 2~3 + OX
  const ox = CRC_OX.map((x, i) => i).filter(i => !CRC_OX[i].b).sort(() => Math.random() - 0.5);
  const bl = CRC_OX.map((x, i) => i).filter(i => CRC_OX[i].b).sort(() => Math.random() - 0.5);
  const nb = prRand(2, 3), order = ox.slice(0, 10 - nb).concat(bl.slice(0, nb)).sort(() => Math.random() - 0.5);
  CRC.st = { order, i: 0, pick: null, score: 0, done: false, vals: {}, labels: {} };
}
function crcTrapPick(b) {
  const S = CRC.st, it = CRC_OX[S.order[S.i]];
  if (S.done || S.pick != null || it.b) return;
  S.pick = b; if (b === it.a) S.score++;
  crcRender();
}
function crcTrapBlank() {
  const S = CRC.st, it = CRC_OX[S.order[S.i]];
  if (S.done || S.pick != null || !it.b) return;
  const v = S.vals.blank || '';
  if (!v.trim()) return;
  S.pick = crcBlankOk(it, v); if (S.pick) S.score++;
  crcRender();
}
function crcTrapNext() {
  const S = CRC.st;
  if (S.pick == null) return;
  if (S.i + 1 >= S.order.length) S.done = true; else { S.i++; S.pick = null; S.vals = {}; }
  crcRender();
  const x = crcMain().querySelector('input.crc-in'); if (x) x.focus();
}
function crcTrapEnter() {
  const S = CRC.st;
  if (S.done) { crcNext(); return; }
  if (S.pick == null) { crcTrapBlank(); return; }
  crcTrapNext();
}
function crcRenderTrap() {
  const S = CRC.st;
  if (S.done) {
    crcMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">④ 용어 · 함정 OX</h3>
      <div class="pr-result ${S.score === S.order.length ? 'good' : 'bad'}" style="font-size:15px"><b>${S.score} / ${S.order.length}</b> 맞았습니다.</div>
      <div class="pr-actions"><button class="pr-btn" onclick="crcNext()">🔁 새 세트 (Enter)</button></div></div>`;
    return;
  }
  const it = CRC_OX[S.order[S.i]], p = S.pick, a = p != null;
  let body;
  if (it.b) {
    S.labels.blank = '빈칸';
    const mk = !a ? '' : p ? ' ok' : ' ng';
    body = `<div class="crc-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}<span class="pr-chip">빈칸</span> ${escHtml(it.q)}</div>
      <div class="crc-blank"><input class="pr-num crc-in${mk}" data-k="blank" value="${escHtml(S.vals.blank || '')}" placeholder="낱말" spellcheck="false" autocomplete="off" ${a ? 'readonly' : ''}
        aria-label="빈칸" oninput="CRC.st.vals.blank = this.value" onkeydown="crcKey(event)">${a ? '' : '<button class="pr-btn indigo" onclick="crcTrapBlank()">✅ 확인 (Enter)</button>'}</div>
      ${a ? `<div class="pr-answer">${p ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${escHtml(it.a)}</b> — ${escHtml(it.why)} <span class="pr-chip">${it.p}</span></div>
        <div class="pr-actions"><button class="pr-btn" onclick="crcTrapNext()">다음 → (Enter)</button></div>` : ''}`;
  } else {
    const cls = b => (!a ? '' : b === it.a ? 'ok' : b === p ? 'ng' : '');
    body = `<div class="crc-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}${escHtml(it.q)}</div>
      <div class="crc-choices"><button class="${cls(true)}" ${a ? 'disabled' : ''} onclick="crcTrapPick(true)">O<kbd>O</kbd></button><button class="${cls(false)}" ${a ? 'disabled' : ''} onclick="crcTrapPick(false)">X<kbd>X</kbd></button></div>
      ${a ? `<div class="pr-answer">${p === it.a ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${it.a ? 'O' : 'X'}</b> — ${escHtml(it.why)} <span class="pr-chip">${it.p}</span></div>
        <div class="pr-actions"><button class="pr-btn" onclick="crcTrapNext()">다음 → (Enter)</button></div>` : ''}`;
  }
  crcMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">④ 용어 · 함정 OX</h3>
    <div class="crc-prog">${S.i + 1} / ${S.order.length} · 맞음 ${S.score}</div>
    ${body}</div>`;
}

const CRC_MODES = {
  send: { make(c) { crcMakeSend(c); }, render: crcRenderSend, check: crcCheckSend },
  long: { make(c) { crcMakeSend(c); }, render: crcRenderLong, check: crcCheckLong },
  recv: { make(c) { crcMakeRecv(c); }, render: crcRenderRecv, check: crcCheckRecv },
  trap: { make: crcMakeTrap, render: crcRenderTrap, check() {} },
};

registerPractice({
  id: 'crc', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🧮', title: 'CRC 오류 검출 계산',
  desc: '생성자 G 와 데이터 D 로 보내는 비트열을 구하고(2018 기출형), 모듈로 2 긴 나눗셈을 한 줄씩 따라 쓰고, 받은 비트열의 오류를 판정해 보세요. 틀린 칸에는 흔한 실수(0 개수, 0000 단계, 받는 쪽에서 0 또 붙이기 등)를 알려 줍니다',
  mount: crcMount,
  onKey(act, e) {
    if (!CRC || CRC.view !== 'trap' || (act !== 'o' && act !== 'x')) return;
    const it = CRC_OX[CRC.st.order[CRC.st.i]];
    if (!it || it.b) return;
    e.preventDefault(); crcTrapPick(act === 'o');
  },
  onEnter(e) {
    if (!CRC) return;
    if (CRC.view === 'trap') { e.preventDefault(); crcTrapEnter(); return; }
    if (crcAllOk() || CRC.st.revealed) { e.preventDefault(); crcNext(); crcFocusFirst(); }
  },
});
