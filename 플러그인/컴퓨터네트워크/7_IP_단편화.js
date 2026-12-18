// 7_IP_단편화.js — quiz_launcher 플러그인: IPv4 단편화(Fragmentation) 조각 표 · 다시 쪼개기 · 거꾸로 읽기 · 함정 OX 연습
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 fg / FG 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc).
//
// 수업 기준 (Chapter_4 - part.ppt, 쪽 번호는 슬라이드 아래 "4-N")
//   p.4-4   IPv4 헤더: Total Length = 데이터그램 전체 길이(바이트), Identification · Flgs · Fragment Offset, 헤더 20바이트(옵션 없을 때)
//   p.4-6   이더넷 MTU 1500, MSS = MTU − (IP 20 + TCP 20) = 1460
//   p.4-7   UDP 큰 데이터그램 → IP 단편화. 조각 하나라도 손실되면 전체 폐기 · 재조합 비용 · 방화벽 차단 → 비추천
//   p.4-8   링크마다 MTU 가 다르다. 큰 데이터그램은 망 안에서 나뉘고(fragmented) 재조합은 최종 목적지에서만
//   p.4-9   Identification 16비트(같은 원본의 조각 식별) · Flags 3비트 (X 예약 = 0, DF: 1 이면 단편화 금지 → 단편화가 필요하면 폐기,
//           MF: 1 = 뒤에 조각 더 있음, 0 = 마지막 조각) · Fragment Offset 13비트, 단위 8바이트
//   p.4-10  예제: 4000B 데이터그램(헤더 20 + 데이터 3980), MTU 1500 → 데이터 1480 · 1480 · 1020,
//           length 1500 · 1500 · 1040, fragflag 1 · 1 · 0, offset 0 · 185(= 1480/8) · 370
//   p.4-11  예제(그림): 4020B (Bytes 0000–3999, ID 14,567) → 1420/1 /000 · 1420/1/175 · 1220/0/350,
//           Fragment 2 (Bytes 1400–2799) 를 다시 → 820/1/175 (1400–2199) · 620/1/275 (2200–2799)
//           ※ 그림에 MTU 숫자는 없다. 조각 길이로 보아 MTU 1420 → 820 으로 둔다(데이터 1400 · 800).
//           ※ 그림의 Flags 칸은 3칸이고 MF 자리에 1/0 → 설정 '3비트(0 DF MF)' 의 근거.
//   p.4-13  IPv6: no fragmentation allowed · p.4-14 No hop-by-hop segmentation
//
//   8의 배수 내림: 슬라이드에는 "Offset 단위 8바이트"(p.4-9) 와 1480 이 8의 배수인 예제만 있고,
//     "MTU − 20 이 8의 배수가 아니면 8의 배수로 내린다" 는 문장은 없다(2026-12-18 슬라이드 글 · 그림 확인).
//     → 문제는 MTU − 20 이 8의 배수인 링크(1500 · 1420 · 1220 · 1020 · 820 · 620 · 420)만 낸다. '어려움(내림 섞기)' 단계는 넣지 않았다.
//     계산 함수 fgMaxData 는 일반 규칙(8의 배수로 내림)대로 두었다 — 지금 나오는 문제에서는 내림이 일어나지 않는다.
//
// 기출: 2018-3 (4000B · ID 422 · MTU 1500), 2021-3 (4000B · ID 123), 2024-2 (2520B · ID 422) — 모두 Length · ID · Flag · Offset 을 쓰는 형식.
//   2021 선배 오답: Length 1480 · 1480 · 1020 (헤더 20 빠짐), Offset 185 · 185 · 127.5 (조각 크기 ÷ 8) → 실수 안내에 넣었다.
//   OX: 2018 ⑦ IPv6 라우터 단편화 지원 안 함(O) · 2024 ③ 데이터그램 최대 크기 = MTU (X) · 2025 ⑧ 단편화는 MTU 때문(O)
// 설정 '조각 개수'(2026-12-18 사용자 결정): 기본은 조각 표의 행 수(조각 개수)를 미리 보여 준다(기출은 표 틀이 주어짐).
//   '직접 정하기'를 켜면 1행에서 시작해 ＋ · － 로 행을 맞추고, 개수 자체도 채점한다(모자람 · 많음 · MTU 로 나눈 실수 안내).
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — tools/cn-frag-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   fgMaxData(mtu, hdr)        조각 하나의 데이터 최대 = (MTU − 헤더) 를 8의 배수로 내림
//   fgSplit(o)                 o = { start(원본 데이터 기준 첫 바이트), data(데이터 바이트 수), mtu, hdr, id, mfIn(나눌 데이터그램의 MF), df }
//                              → { maxData, fit, drop, frags: [{ k, start, end, data, len, id, mf, off }] }
//                              fit = 안 나눠도 됨(그대로 한 조각), drop = DF = 1 인데 나눠야 함(폐기)
//   fgFragment(total, mtu, id, hdr)   원본 데이터그램(Total Length = total) 단편화
//   fgRefrag(frag, mtu, hdr)          조각 하나를 더 작은 MTU 로 다시 단편화 (Offset 은 원본 데이터 기준, MF 는 원래 조각이 1 이면 모두 1)
//   fgFromHeader(h, hdr)       h = { len, mf, off } → { data, start, end, last, origTotal(마지막 조각일 때만), nextOff(아닐 때만) }
//   fgFlagStr(mf, mode, df)    mode 'mf' → '1' · '0', 'bits' → '001' · '000' (0 · DF · MF)
//   fgParseNum(s)              '1,500' · ' 185 ' → 수 (실패 null)
//   fgCellCheck(field, raw, c) 표 칸 채점 + 실수 안내 → { ok, why }   field = 'len' | 'id' | 'flag' | 'off'
//                              c = { f(정답 조각), frags(같은 표의 조각 전부), hdr, id, mode, parent(다시 쪼개기의 원래 조각), total }
//   fgCountCheck(n, rows, c)   조각 개수 채점(설정 '직접 정하기') → { ok, why }   c = { hdr, mtu }
//   fgGradeTable(rows, vals, n, pre, c)  조각 표 전체 채점 → { marks, whys, quiet }   n = 학생이 만든 행 수(null = 행 수 고정)
//                              n 이 있으면 marks[pre + 'n'] = 개수 채점, 정답보다 많은 행의 칸은 틀림(안내는 개수 줄 하나 — quiet)
//   fgReadCheck(field, raw, c) 거꾸로 읽기 칸 채점 + 실수 안내 → { ok, why }   field = 'data' | 'start' | 'end' | 'last' | 'orig' | 'next'
//   FG_EXAMPLES                수업 예제 · 기출
// ════════════════════════════════════════════════════════
const FG_HDR = 20;
function fgMaxData(mtu, hdr) { return Math.floor((mtu - (hdr == null ? FG_HDR : hdr)) / 8) * 8; }
function fgSplit(o) {
  const hdr = o.hdr == null ? FG_HDR : o.hdr, maxData = fgMaxData(o.mtu, hdr), mfIn = o.mfIn ? 1 : 0;
  const one = (k, start, data, mf) => ({ k, start, end: start + data - 1, data, len: data + hdr, id: o.id, mf, off: start / 8 });
  if (o.data + hdr <= o.mtu) return { maxData, fit: true, drop: false, frags: [one(1, o.start, o.data, mfIn)] };
  if (o.df) return { maxData, fit: false, drop: true, frags: [] };
  if (maxData <= 0) return { maxData, fit: false, drop: true, frags: [] };
  const frags = [];
  let at = 0;
  while (at < o.data) {
    const d = Math.min(maxData, o.data - at), last = at + d >= o.data;
    frags.push(one(frags.length + 1, o.start + at, d, last ? mfIn : 1));
    at += d;
  }
  return { maxData, fit: false, drop: false, frags };
}
function fgFragment(total, mtu, id, hdr) { const h = hdr == null ? FG_HDR : hdr; return fgSplit({ start: 0, data: total - h, mtu, hdr: h, id, mfIn: 0 }); }
function fgRefrag(frag, mtu, hdr) { const h = hdr == null ? FG_HDR : hdr; return fgSplit({ start: frag.off * 8, data: frag.len - h, mtu, hdr: h, id: frag.id, mfIn: frag.mf }); }
function fgFromHeader(hd, hdr) {
  const h = hdr == null ? FG_HDR : hdr, start = hd.off * 8, data = hd.len - h, last = !hd.mf;
  return { data, start, end: start + data - 1, last, origTotal: last ? start + data + h : null, nextOff: last ? null : (start + data) / 8 };
}
function fgFlagStr(mf, mode, df) { return mode === 'bits' ? `0${df ? 1 : 0}${mf ? 1 : 0}` : String(mf ? 1 : 0); }
function fgParseNum(s) {
  const t = String(s == null ? '' : s).trim().replace(/[,\s]/g, '').replace(/(바이트|byte|bytes|B)$/i, '');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
// Flag 칸 해석 → { mf, df, x, bits: 3비트로 적었나 } (실패 null). 'MF=1' · 'mf 1' 도 받는다
function fgParseFlag(s) {
  const t = String(s == null ? '' : s).trim().replace(/\s/g, '').toLowerCase();
  let m = t.match(/^(?:mf=?)?([01])$/);
  if (m) return { mf: +m[1], df: 0, x: 0, bits: false };
  m = t.match(/^([01])([01])([01])$/);
  if (m) return { x: +m[1], df: +m[2], mf: +m[3], bits: true };
  return null;
}
const FG_NO = { ok: false, why: '' };
function fgCellCheck(field, raw, c) {
  const f = c.f, hdr = c.hdr == null ? FG_HDR : c.hdr, frags = c.frags || [f], n = frags.length, isLast = f.k === n;
  const blank = String(raw == null ? '' : raw).trim() === '';
  if (blank) return { ok: false, why: '빈칸이에요.' };
  if (field === 'flag') {
    const p = fgParseFlag(raw), mode = c.mode || 'mf';
    if (!p) return { ok: false, why: mode === 'bits' ? 'Flag 는 3비트(0 · DF · MF)로 적어요 — 예: 001' : 'Flag 는 MF 값 한 자리(1 또는 0)로 적어요.' };
    if (mode === 'bits' && !p.bits) return { ok: false, why: '설정이 3비트 표기예요 — 0 · DF · MF 순서로 세 자리 (예: 001).' };
    if (p.bits && p.x) return { ok: false, why: '첫 비트는 예약 비트라 항상 0 이에요 (p.4-9).' };
    if (p.bits && p.df) return { ok: false, why: 'DF 자리(가운데)에 1 을 넣었어요 — 단편화된 조각은 DF = 0, 순서는 0 · DF · MF (p.4-9).' };
    if (p.mf === f.mf) return { ok: true, why: '' };
    if (f.mf === 0) return { ok: false, why: '원본의 마지막 데이터를 담은 조각이라 MF = 0 이에요 (뒤에 조각 없음).' };
    if (c.parent && isLast) return { ok: false, why: '원래 조각이 원본의 마지막이 아니라(MF = 1) 다시 쪼갠 조각은 끝 것까지 모두 MF = 1 이에요 (p.4-11 Fragment 2.2).' };
    return { ok: false, why: '뒤에 조각이 더 있으면 MF = 1 이에요 — 마지막 조각만 0.' };
  }
  if (field === 'id' && typeof f.id === 'string') {
    if (String(raw).trim().toLowerCase() === f.id.toLowerCase()) return { ok: true, why: '' };
    return { ok: false, why: `ID 는 원본 데이터그램과 같아요 — 조각마다 새로 붙이지 않아요 (${f.id}, p.4-9).` };
  }
  const v = fgParseNum(raw);
  if (v == null) return { ok: false, why: '숫자로 적어 주세요.' };
  if (field === 'id') {
    if (v === f.id) return { ok: true, why: '' };
    return { ok: false, why: `ID 는 원본 데이터그램과 같아요 — 조각마다 새로 붙이지 않아요 (${f.id}, p.4-9).` };
  }
  if (field === 'len') {
    if (v === f.len) return { ok: true, why: '' };
    if (v === f.data) return { ok: false, why: `헤더 ${hdr} 을 더하지 않았어요 — Length = 데이터 ${f.data} + 헤더 ${hdr} = ${f.len} (p.4-10: 1480 + 20 = 1500).` };
    if (v === f.data + 2 * hdr) return { ok: false, why: `헤더를 두 번 더했어요 — 조각마다 헤더는 하나(${hdr}바이트).` };
    if (isLast && v === c.mtu) return { ok: false, why: '마지막 조각은 남은 데이터 + 헤더 20 이에요 — MTU 를 다 채우지 않아요.' };
    const whole = c.parent ? c.parent.len : c.total;
    if (isLast && whole != null && v === whole - frags.slice(0, -1).reduce((a, x) => a + x.len, 0))
      return { ok: false, why: `${c.parent ? '원래 조각' : '원본'} 크기에서 앞 조각들의 Length(헤더 포함)를 뺐어요 — 데이터끼리 빼고(남은 데이터 ${f.data}) 헤더 ${hdr} 을 다시 더해요.` };
    if (v === f.data - hdr) return { ok: false, why: `헤더를 뺐어요 — Length 는 데이터 + 헤더(${f.data} + ${hdr}).` };
    return FG_NO;
  }
  if (field === 'off') {
    if (v === f.off) return { ok: true, why: '' };
    const prevLens = frags.slice(0, f.k - 1).reduce((a, x) => a + x.len, 0);
    if (f.start && v === f.start) return { ok: false, why: `시작 바이트(${f.start})를 그대로 적었어요 — Offset 은 8바이트 단위라 ÷ 8 = ${f.off} (p.4-9).` };
    if (v === f.data / 8) return { ok: false, why: `조각 크기가 아니라 시작 바이트를 8로 나눠요 — ${f.start} ÷ 8 = ${f.off} (조각 크기 ${f.data} ÷ 8 이 아님).` };
    if (v === f.len / 8) return { ok: false, why: `Length 를 8로 나눴어요 — Offset = 이 조각 데이터의 시작 바이트 ÷ 8 = ${f.start} ÷ 8 = ${f.off}.` };
    if (c.parent && v === (f.start - c.parent.start) / 8) return { ok: false, why: `다시 쪼갠 조각의 Offset 도 원본 데이터 기준이에요 — 원래 조각 안 위치가 아니라 ${f.start} ÷ 8 = ${f.off} (p.4-11: 175 · 275).` };
    if (f.k > 1 && !c.parent && v === prevLens / 8) return { ok: false, why: `앞 조각들의 Length(헤더 포함)로 셌어요 — 데이터 바이트만 세요: ${f.start} ÷ 8 = ${f.off}.` };
    if (v === (f.end + 1) / 8 || v === f.end / 8) return { ok: false, why: `끝이 아니라 시작 바이트를 8로 나눠요 — ${f.start} ÷ 8 = ${f.off}.` };
    if (!Number.isInteger(v)) return { ok: false, why: 'Offset 은 정수예요 — 마지막이 아닌 조각의 데이터는 8의 배수라 시작 바이트 ÷ 8 이 딱 떨어져요.' };
    return FG_NO;
  }
  return FG_NO;
}
// 조각 개수 (설정 '조각 개수도 직접 정하기')
function fgCountCheck(n, rows, c) {
  const hdr = c.hdr == null ? FG_HDR : c.hdr, len = rows.length, D = rows.reduce((a, f) => a + f.data, 0), md = fgMaxData(c.mtu, hdr);
  if (n === len) return { ok: true, why: '' };
  if (n < len) {
    if (n === Math.ceil(D / c.mtu)) return { ok: false, why: `조각이 모자라요 — MTU ${c.mtu} 로 나눴어요. 조각마다 헤더 ${hdr} 이 붙어 데이터는 최대 ${c.mtu} − ${hdr} = ${md}바이트씩 담겨요 (데이터 ${D}바이트).` };
    return { ok: false, why: `조각이 모자라요 — 데이터 ${D}바이트를 조각 하나에 최대 ${md}바이트(MTU ${c.mtu} − ${hdr})씩 담으면 몇 조각인지 다시 세어 보세요.` };
  }
  return { ok: false, why: `조각이 너무 많아요 — 데이터 ${D}바이트를 최대 ${md}바이트씩 담으면 남는 행이 생겨요 (빈 조각은 없어요).` };
}
function fgGradeTable(rows, vals, n, pre, c) {
  const marks = {}, whys = {}, quiet = [], N = n == null ? rows.length : n;
  if (n != null) { const r = fgCountCheck(n, rows, c); marks[pre + 'n'] = r.ok; whys[pre + 'n'] = r.why; }
  for (let i = 0; i < N; i++) FG_COLS.forEach(([col]) => {
    const k = pre + i + col;
    if (i >= rows.length) { marks[k] = false; whys[k] = '이 행은 필요 없어요.'; quiet.push(k); return; }
    const r = fgCellCheck(col, vals[k], Object.assign({}, c, { f: rows[i], frags: rows }));
    marks[k] = r.ok; whys[k] = r.why;
  });
  return { marks, whys, quiet };
}
function fgParseOX(s) {
  const t = String(s == null ? '' : s).trim().toLowerCase();
  if (/^(o|ㅇ|예|네|y|yes|맞음|마지막|1)$/.test(t)) return true;
  if (/^(x|ㅌ|아니오|아니요|아니|n|no|아님|0)$/.test(t)) return false;
  return null;
}
function fgReadCheck(field, raw, c) {
  const r = c.r, h = c.h, hdr = c.hdr == null ? FG_HDR : c.hdr;
  if (String(raw == null ? '' : raw).trim() === '') return { ok: false, why: '빈칸이에요.' };
  if (field === 'last') {
    const b = fgParseOX(raw);
    if (b == null) return { ok: false, why: 'O 또는 X 로 적어요.' };
    if (b === r.last) return { ok: true, why: '' };
    return { ok: false, why: r.last ? 'MF = 0 이면 원본의 마지막 조각이에요 (p.4-9).' : 'MF = 1 이면 뒤에 조각이 더 있어요 — 마지막 조각이 아니에요 (Offset 이 커도 상관없음).' };
  }
  const v = fgParseNum(raw);
  if (v == null) return { ok: false, why: '숫자로 적어 주세요.' };
  const want = { data: r.data, start: r.start, end: r.end, orig: r.origTotal, next: r.nextOff }[field];
  if (v === want) return { ok: true, why: '' };
  if (field === 'data') {
    if (v === h.len) return { ok: false, why: `Length 는 헤더 포함이에요 — 데이터 = ${h.len} − ${hdr} = ${r.data}.` };
    if (v === h.len + hdr) return { ok: false, why: `헤더는 빼야 해요 — 데이터 = ${h.len} − ${hdr} = ${r.data}.` };
  }
  if (field === 'start') {
    if (v === h.off) return { ok: false, why: `Offset 은 8바이트 단위예요 — 시작 바이트 = ${h.off} × 8 = ${r.start}.` };
    if (v === h.off * 8 + 1) return { ok: false, why: `바이트 번호는 0 부터 세요 — 시작 = Offset × 8 = ${r.start}.` };
  }
  if (field === 'end') {
    if (v === r.start + r.data) return { ok: false, why: `끝 바이트는 시작 + 크기 − 1 이에요 — ${r.start} + ${r.data} − 1 = ${r.end}.` };
    if (v === r.start + h.len - 1 || v === r.start + h.len) return { ok: false, why: `Length 에는 헤더 ${hdr} 이 들어 있어요 — 데이터 ${r.data} 로 세요: ${r.start} + ${r.data} − 1 = ${r.end}.` };
    if (v === h.off + r.data - 1) return { ok: false, why: `시작 바이트는 Offset × 8 (${r.start}) 이에요 — ${r.start} + ${r.data} − 1 = ${r.end}.` };
  }
  if (field === 'orig') {
    if (v === r.end + 1) return { ok: false, why: `그건 원본 데이터 크기예요 — 원본 데이터그램(Total Length)은 헤더 ${hdr} 을 더해 ${r.origTotal}.` };
    if (v === r.end) return { ok: false, why: `마지막 바이트 번호는 0 부터 센 것 — 데이터 크기는 ${r.end} + 1 = ${r.end + 1}, 헤더 더해 ${r.origTotal}.` };
    if (v === h.off * 8 + h.len + hdr) return { ok: false, why: `헤더를 두 번 더했어요 — 원본 = 데이터 ${r.end + 1} + 헤더 ${hdr} = ${r.origTotal}.` };
  }
  if (field === 'next') {
    if (v === (r.start + h.len) / 8) return { ok: false, why: `Length(헤더 포함)를 더했어요 — 다음 시작 = ${r.start} + 데이터 ${r.data} = ${r.start + r.data}, ÷ 8 = ${r.nextOff}.` };
    if (v === r.start + r.data) return { ok: false, why: `바이트 번호 그대로예요 — ÷ 8 해서 ${r.nextOff}.` };
  }
  return FG_NO;
}

const FG_EXAMPLES = {
  // p.4-10
  lec: { total: 4000, mtu: 1500, id: 'x', idShow: 'x' },
  // p.4-11 (MTU 는 그림의 조각 길이로 정함)
  lec2: { total: 4020, mtu: 1420, id: 14567, pick: 2, mtu2: 820 },
  exams: [
    { tag: '2018 기말 3번', total: 4000, mtu: 1500, id: 422 },
    { tag: '2021 기말 3번', total: 4000, mtu: 1500, id: 123 },
    { tag: '2024 기말 2번', total: 2520, mtu: 1500, id: 422 },
  ],
};

// ════════════════════════════════════════════════════════
//  무작위 문제 — MTU − 20 이 8의 배수인 링크만 (위 '8의 배수 내림' 참고)
// ════════════════════════════════════════════════════════
const FG_MTU_MIX = [1500, 1500, 1420, 1220, 1020, 820, 620];
const FG_MTU2 = [1220, 1020, 820, 620, 420];
function fgPick(a) { return a[prRand(0, a.length - 1)]; }
function fgRandId() { return Math.random() < 0.7 ? prRand(100, 999) : prRand(1000, 65535); }
// 원본 크기: 조각 n 개, 마지막 조각 데이터는 10 단위(기출처럼 4000 · 2520 같은 수)
function fgNewCase(mtuMode, nMin, nMax) {
  const mtu = mtuMode === 'mix' ? fgPick(FG_MTU_MIX) : 1500, md = fgMaxData(mtu), n = prRand(nMin || 2, nMax || 3);
  const last = 10 * prRand(Math.max(2, Math.ceil(md / 40)), md / 10 | 0);
  const total = (n - 1) * md + last + FG_HDR;
  return { total, mtu, id: fgRandId() };
}
function fgNewRefragCase(mtuMode) {
  for (let t = 0; t < 200; t++) {
    const base = fgNewCase(mtuMode, 2, 3), res = fgFragment(base.total, base.mtu, base.id);
    const j = Math.random() < 0.7 ? prRand(1, res.frags.length - 1) : res.frags.length, parent = res.frags[j - 1];
    const cand = FG_MTU2.filter(m => m < parent.len && parent.data <= 3 * fgMaxData(m) && parent.data > fgMaxData(m));
    if (!cand.length) continue;
    return Object.assign(base, { pick: j, mtu2: fgPick(cand) });
  }
  return Object.assign({}, FG_EXAMPLES.lec2);
}

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let FG = null;
const FG_VIEWS = [['basic', '① 기출형 조각 표'], ['refrag', '② 다시 쪼개기'], ['reverse', '③ 거꾸로 읽기'], ['trap', '④ 함정 OX']];
const FG_CSS = `
  .fg-in { width: 74px; font-family: var(--mono); }
  .fg-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .fg-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .fg-given { font-size: 15px; line-height: 1.8; margin: 0 0 10px; }
  .fg-given .m { font-family: var(--mono); font-weight: 600; }
  .fg-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .fg-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .fg-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .fg-tbl th { white-space: nowrap; }
  .fg-tbl td.k, .fg-tbl th.k { font-family: var(--sans); font-weight: 700; white-space: nowrap; }
  .fg-tbl tr.pick td { background: var(--hl); }
  .fg-tbl td.l, .fg-tbl th.l { text-align: left; }
  .fg-why { list-style: none; padding: 0; margin: 6px 0 0; }
  .fg-why li { padding: 3px 0; }
  .fg-why li b { font-family: var(--sans); }
  .fg-steps { margin: 6px 0 8px; padding-left: 20px; }
  .fg-steps li { margin: 2px 0; }
  .fg-bar { display: flex; height: 26px; border-radius: 8px; overflow: hidden; margin: 6px 0 2px; max-width: 680px; font-size: 11px; font-family: var(--mono); }
  .fg-bar span { display: flex; align-items: center; justify-content: center; color: var(--ink); border-right: 2px solid var(--card); white-space: nowrap; overflow: hidden; }
  .fg-bar span:nth-child(odd) { background: var(--wait-bg); } .fg-bar span:nth-child(even) { background: var(--sage-bg); }
  .fg-bar span.h { background: var(--ink); color: var(--band-ink); flex: 0 0 34px; }
  .fg-hd { display: inline-grid; grid-template-columns: repeat(4, auto); gap: 0; border: 1.5px solid var(--ink); border-radius: 8px; overflow: hidden; margin: 4px 0 10px; font-family: var(--mono); }
  .fg-hd div { padding: 6px 14px; border-right: 1px solid var(--line); text-align: center; }
  .fg-hd div:last-child { border-right: 0; }
  .fg-hd small { display: block; font-family: var(--sans); font-size: 11px; color: var(--sub); font-weight: 700; }
  .fg-hd b { font-size: 16px; }
  .fg-qs { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px 14px; align-items: center; max-width: 620px; }
  .fg-qs label { font-size: 14px; line-height: 1.5; }
  .fg-qs label small { color: var(--sub); }
  .fg-ox { font-size: 16px; line-height: 1.75; margin: 4px 0 12px; }
  .fg-oxb { display: flex; gap: 10px; }
  .fg-oxb button { min-width: 86px; min-height: 48px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
  .fg-oxb button.ok { background: var(--hl); border-color: var(--hl); }
  .fg-oxb button.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .fg-oxb button:disabled { cursor: default; }
  .fg-oxb kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .fg-prog { font-size: 12px; color: var(--sub); margin-bottom: 8px; font-family: var(--mono); }
  .fg-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  .fg-rows { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0 4px; }
  .fg-rows .fg-cnt { font-size: 14px; padding: 4px 10px; border-radius: 8px; border-bottom: 2px solid var(--line); }
  .fg-rows .fg-cnt.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .fg-rows .fg-cnt.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .fg-rows .pr-btn { min-height: 36px; }
  @media (max-width: 560px) {
    .fg-tbl { width: 100%; table-layout: fixed; }
    .fg-tbl th, .fg-tbl td { padding: 6px 3px; font-size: 12px; }
    .fg-tbl th small { display: none; }
    .fg-tbl th.k, .fg-tbl td.k { width: 34px; }
    .fg-tbl .fg-in { width: 100%; min-width: 0; box-sizing: border-box; padding-left: 2px; padding-right: 2px; font-size: 15px; }
    .fg-tbl .w { display: none; }
    .fg-hd div { padding: 5px 8px; }
    .fg-qs .fg-in { width: 84px; }
  }
`;
function fgLoadOpt() {
  try {
    const o = JSON.parse(localStorage.getItem('fgOpt') || 'null');
    if (o) return { flag: o.flag === 'bits' ? 'bits' : 'mf', mtu: o.mtu === 'mix' ? 'mix' : 'exam', count: o.count === 'self' ? 'self' : 'given' };
  } catch (e) { /* 저장소 없음 */ }
  return { flag: 'mf', mtu: 'exam', count: 'given' };
}
function fgSaveOpt() { try { localStorage.setItem('fgOpt', JSON.stringify(FG.opt)); } catch (e) { /* 무시 */ } }
function fgMount(root) {
  FG = { view: 'basic', opt: fgLoadOpt(), st: null, exam: 0 };
  root.innerHTML = `<style>${FG_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="fg-views"></div>
      <div class="fg-opts" id="fg-opts"></div>
      <div class="pr-sub" style="margin-top:10px">IP 헤더는 20바이트(옵션 없음)로 봅니다. 칸에서 Enter = 다음 빈칸, 다 채우면 채점 · 채점 뒤 모두 맞으면 Enter = 다음 문제.
        MTU − 20 이 8의 배수인 링크만 나옵니다(강의 예제와 같음). 설정은 브라우저에 기억합니다.</div>
    </div>
    <div id="fg-main"></div>`;
  fgSetView('basic');
}
function fgSetOpt(k, v) { FG.opt[k] = v; fgSaveOpt(); fgRenderOpts(); if (k === 'mtu' || k === 'count') fgNext(); else { if (FG.st) { FG.st.marks = null; FG.st.whys = null; } fgRender(); } }
function fgSeg(k, pairs) {
  return `<div class="pr-seg">${pairs.map(([v, nm]) => `<button class="${FG.opt[k] === v ? 'active' : ''}" onclick="fgSetOpt('${k}', '${v}')">${nm}</button>`).join('')}</div>`;
}
function fgRenderOpts() {
  const v = FG.view;
  let h = '';
  if (v !== 'trap') h += `<span class="k">Flag 칸</span>${fgSeg('flag', [['mf', 'MF 한 자리 (기출 형식, 예 1)'], ['bits', '3비트 0 · DF · MF (예 001)']])}`;
  if (v !== 'trap') h += `<span class="k">MTU</span>${fgSeg('mtu', [['exam', '1500 만 (기출)'], ['mix', '여러 MTU (1420 · 1220 · 1020 · 820 · 620)']])}`;
  if (v === 'basic' || v === 'refrag') h += `<span class="k">조각 개수</span>${fgSeg('count', [['given', '미리 보여 주기 (행 수 고정)'], ['self', '직접 정하기 (행 더하기 · 빼기, 개수도 채점)']])}`;
  document.getElementById('fg-opts').innerHTML = h;
}
function fgSetView(v) {
  FG.view = v;
  document.getElementById('fg-views').innerHTML = FG_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="fgSetView('${id}')">${nm}</button>`).join('');
  fgRenderOpts();
  fgNext();
}
function fgMain() { return document.getElementById('fg-main'); }
function fgMode() { return FG_MODES[FG.view]; }
function fgNext() { fgMode().make(); fgRender(); }
function fgRender() { fgMode().render(); }
function fgCheck() {
  fgMode().check(); fgRender();
  const bad = fgMain().querySelector('input.fg-in.ng'), res = fgMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });     // 틀린 칸 안내가 화면 아래로 숨지 않게
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function fgReveal() { FG.st.revealed = true; fgRender(); }
function fgAllOk() { const S = FG.st; return !!S && !!S.marks && Object.keys(S.marks).length > 0 && Object.values(S.marks).every(Boolean); }
// 칸 안 Enter: 뒤쪽 빈칸으로 → 없으면 채점 → 채점 뒤 모두 맞으면 다음 문제 (Ctrl+Enter = 바로 채점)
function fgKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (fgAllOk()) { fgNext(); fgFocusFirst(); return; }
  const ins = [...fgMain().querySelectorAll('input.fg-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    if (nx) { nx.focus(); return; }
  }
  fgCheck();
}
function fgFocusFirst() { const x = fgMain().querySelector('input.fg-in'); if (x) x.focus(); }

// 입력칸 (값 FG.st.vals[key], 채점 FG.st.marks[key] = true/false)
function fgInput(key, ph, mode) {
  const S = FG.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num fg-in${mk}" data-k="${key}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" inputmode="${mode || 'numeric'}"
    aria-label="${escHtml(S.labels && S.labels[key] || key)}" oninput="FG.st.vals['${key}'] = this.value" onkeydown="fgKey(event)">`;
}
function fgActions(exampleBtns) {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="fgCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="fgReveal()">👀 풀이 보기</button>
    <button class="pr-btn" onclick="fgNext()">다음 문제 →</button>${exampleBtns || ''}</div>`;
}
// 채점 결과 + 틀린 칸 안내 (.pr-result 라 채점 전에는 AI 질문 글에서 빠진다)
function fgResult() {
  const S = FG.st;
  if (!S.marks) return '';
  const keys = Object.keys(S.marks), ok = keys.filter(k => S.marks[k]).length;
  if (ok === keys.length) return `<div class="pr-result good"><b>🎉 모두 정답입니다!</b> ${ok} / ${keys.length} · Enter = 다음 문제</div>`;
  const quiet = S.quiet || [];
  const list = keys.filter(k => !S.marks[k] && !quiet.includes(k)).map(k => `<li><b>${escHtml(S.labels[k])}</b> — ${S.whys[k] ? escHtml(S.whys[k]) : '다시 계산해 보세요.'}</li>`).join('');
  return `<div class="pr-result bad"><b>채점 결과</b> ${ok} / ${keys.length} 정답 · 빨간 칸을 고쳐 Enter 로 다시 채점하세요.<ul class="fg-why">${list}</ul></div>`;
}
const FG_COLS = [['len', 'Length'], ['id', 'ID'], ['flag', 'Flag'], ['off', 'Offset']];
function fgFlagHead() { return FG.opt.flag === 'bits' ? 'Flag <small>(0 DF MF)</small>' : 'Flag <small>(MF)</small>'; }
function fgFlagPh() { return FG.opt.flag === 'bits' ? '001' : '1/0'; }
// 조각 표 입력 (rows = 정답 조각, nameOf(i) = 행 이름). 설정 '직접 정하기'면 행 수는 FG.st.nrows (학생이 더하고 뺀다)
const FG_MAX_ROWS = 8;
function fgEntryTable(rows, nameOf, pre) {
  const S = FG.st, self = S.nrows != null, n = self ? S.nrows : rows.length, idText = typeof rows[0].id === 'string';
  S.labels = S.labels || {};
  S.labels[pre + 'n'] = '조각 개수';
  let body = '';
  for (let i = 0; i < n; i++) {
    FG_COLS.forEach(([c, nm]) => { S.labels[`${pre}${i}${c}`] = `${nameOf(i)} · ${nm}`; });
    body += `<tr><td class="k">${nameOf(i)}</td>${FG_COLS.map(([c]) => `<td>${fgInput(pre + i + c, c === 'flag' ? fgFlagPh() : '', c === 'id' && idText ? 'text' : 'numeric')}</td>`).join('')}</tr>`;
  }
  const mk = S.marks && (pre + 'n') in S.marks ? (S.marks[pre + 'n'] ? ' ok' : ' ng') : '';
  const ctl = !self ? '' : `<div class="fg-rows"><span class="fg-cnt${mk}">조각 <b>${n}</b>개</span>
    <button class="pr-btn ghost" onclick="fgRows(1, '${pre}')" ${n >= FG_MAX_ROWS ? 'disabled' : ''}>＋ 조각 추가</button>
    <button class="pr-btn ghost" onclick="fgRows(-1, '${pre}')" ${n <= 1 ? 'disabled' : ''}>－ 마지막 조각 빼기</button></div>`;
  return `<div class="pr-tablewrap"><table class="pr-table fg-tbl"><tr><th class="k">단편</th><th>Length</th><th>ID</th><th>${fgFlagHead()}</th><th>Offset</th></tr>${body}</table></div>${ctl}`;
}
// 행 더하기(+1) · 빼기(−1) — 채점 표시는 지우고, 더하면 새 행 첫 칸으로
function fgRows(d, pre) {
  const S = FG.st;
  if (!S || S.nrows == null) return;
  const n = Math.max(1, Math.min(FG_MAX_ROWS, S.nrows + d));
  if (n === S.nrows) return;
  if (n < S.nrows) FG_COLS.forEach(([c]) => { delete S.vals[pre + n + c]; });
  S.nrows = n; S.marks = null; S.whys = null; S.quiet = null;
  fgRender();
  if (d > 0) { const x = fgMain().querySelector(`input[data-k="${pre}${n - 1}len"]`); if (x) x.focus(); }
}
function fgEntryCheck(rows, pre, ctx) {
  const S = FG.st, g = fgGradeTable(rows, S.vals, S.nrows, pre, Object.assign({}, ctx, { mode: FG.opt.flag }));
  Object.assign(S.marks, g.marks); Object.assign(S.whys, g.whys); S.quiet = g.quiet;
}
function fgStartRows() { return FG.opt.count === 'self' ? 1 : null; }
function fgIdShow(id) { return String(id); }
// 데이터 범위 막대
function fgBar(frags, total) {
  const D = total - FG_HDR;
  return `<div class="fg-bar" aria-hidden="true">${frags.map(f => `<span style="flex:${f.data / D}">${f.start}~${f.end}</span>`).join('')}</div>`;
}
// 풀이 표 (데이터 범위 · 크기 · Length · Offset · Flag)
function fgSolTable(frags, names, highlight) {
  const body = frags.map((f, i) => `<tr class="${highlight === i ? 'pick' : ''}"><td class="k">${names[i]}</td><td>${f.start} ~ ${f.end}</td><td>${f.data}</td><td><b>${f.len}</b></td><td class="w">${fgIdShow(f.id)}</td><td><b>${fgFlagStr(f.mf, FG.opt.flag)}</b></td><td><b>${f.off}</b></td><td class="l w">${f.start} ÷ 8 = ${f.off}</td></tr>`).join('');
  return `<div class="pr-tablewrap"><table class="pr-table fg-tbl"><tr><th class="k">단편</th><th>데이터 범위</th><th>크기</th><th>Length</th><th class="w">ID</th><th>${fgFlagHead()}</th><th>Offset</th><th class="l w">Offset 계산</th></tr>${body}</table></div>`;
}

// ── ① 기출형 ──
function fgMakeBasic(c) {
  const cs = c || fgNewCase(FG.opt.mtu, 2, Math.random() < 0.25 ? 4 : 3);
  const id = cs.id;
  FG.st = { c: cs, res: fgSplit({ start: 0, data: cs.total - FG_HDR, mtu: cs.mtu, id, mfIn: 0 }), vals: {}, marks: null, whys: null, revealed: false, labels: {}, nrows: fgStartRows() };
}
function fgExampleBasic() { fgMakeBasic(Object.assign({}, FG_EXAMPLES.lec)); fgRender(); fgFocusFirst(); }
function fgExamBasic() { const e = FG_EXAMPLES.exams[FG.exam++ % FG_EXAMPLES.exams.length]; fgMakeBasic(Object.assign({}, e)); fgRender(); fgFocusFirst(); }
function fgRenderBasic() {
  const S = FG.st, c = S.c, fr = S.res.frags, names = fr.map(f => `${f.k}`);
  const tag = c.tag ? `<span class="pr-chip">${escHtml(c.tag)}</span> ` : c.idShow ? '<span class="pr-chip">수업 예제 p.4-10</span> ' : '';
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b>
    <ol class="fg-steps">
      <li>원본 데이터 = ${c.total} − 헤더 20 = <b>${c.total - FG_HDR}</b>바이트 (바이트 0 ~ ${c.total - FG_HDR - 1})</li>
      <li>조각 하나의 데이터 최대 = MTU ${c.mtu} − 20 = <b>${S.res.maxData}</b> (8의 배수 ✓ — Offset 이 8바이트 단위)</li>
      <li>${S.res.maxData} 씩 자르면 ${fr.length}조각: ${fr.map(f => f.data).join(' + ')} = ${c.total - FG_HDR}</li>
      <li>Length = 데이터 + 20 · Offset = 그 조각 첫 바이트 ÷ 8 · MF = 마지막만 0 · ID 는 모두 ${fgIdShow(c.id)}</li>
    </ol>${fgBar(fr, c.total)}${fgSolTable(fr, names)}</div>`;
  fgMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">① 기출형 조각 표</h3>
    <div class="fg-given">${tag}라우터가 수신한 데이터그램을 <b class="m">MTU ${c.mtu}바이트</b> 링크로 보낸다. 수신한 데이터그램은 <b class="m">${c.total}바이트</b>, 식별번호(ID)는 <b class="m">${fgIdShow(c.id)}</b>, IP 헤더는 <b class="m">20바이트</b>이다.
      각 단편의 길이(Length) · ID · 플래그(Flag) · 오프셋(Offset)을 쓰시오.${S.nrows != null ? ' <b>조각 개수도 직접 정하세요</b> (＋ · － 로 행을 맞춤).' : ''}</div>
    ${fgEntryTable(fr, i => `${i + 1}`, 'b')}
    ${fgResult()}${sol}
    ${fgActions('<button class="pr-btn ghost" onclick="fgExampleBasic()">📄 수업 예제 (p.4-10, 4000B)</button><button class="pr-btn ghost" onclick="fgExamBasic()">📝 기출 (2018 · 2021 · 2024)</button>')}</div>`;
}
function fgCheckBasic() { const S = FG.st; S.marks = {}; S.whys = {}; fgEntryCheck(S.res.frags, 'b', { hdr: FG_HDR, total: S.c.total, mtu: S.c.mtu }); }

// ── ② 다시 쪼개기 ──
function fgMakeRefrag(c) {
  const cs = c || fgNewRefragCase(FG.opt.mtu);
  const first = fgFragment(cs.total, cs.mtu, cs.id), parent = first.frags[cs.pick - 1], sub = fgRefrag(parent, cs.mtu2);
  FG.st = { c: cs, first, parent, sub, vals: {}, marks: null, whys: null, revealed: false, labels: {}, nrows: fgStartRows() };
}
function fgExampleRefrag() { fgMakeRefrag(Object.assign({}, FG_EXAMPLES.lec2)); fgRender(); fgFocusFirst(); }
function fgRenderRefrag() {
  const S = FG.st, c = S.c, j = c.pick, fr = S.first.frags, sub = S.sub.frags, names = sub.map(f => `${j}.${f.k}`);
  const given = fr.map((f, i) => `<tr class="${i === j - 1 ? 'pick' : ''}"><td class="k">${f.k}${i === j - 1 ? ' ✂️' : ''}</td><td>${f.len}</td><td>${fgIdShow(f.id)}</td><td>${fgFlagStr(f.mf, FG.opt.flag)}</td><td>${f.off}</td></tr>`).join('');
  const isEx = c.pick === 2 && c.total === 4020 && c.mtu2 === 820, ex = isEx ? '<span class="pr-chip">수업 예제 p.4-11</span> ' : '';
  const isLastParent = S.parent.mf === 0;
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b>
    <ol class="fg-steps">
      <li>단편 ${j} 의 데이터 = Length ${S.parent.len} − 20 = <b>${S.parent.data}</b>바이트, 원본 기준 바이트 <b>${S.parent.start} ~ ${S.parent.end}</b> (= Offset ${S.parent.off} × 8 부터)</li>
      <li>새 링크 데이터 최대 = MTU ${c.mtu2} − 20 = <b>${S.sub.maxData}</b> → ${sub.map(f => f.data).join(' + ')} = ${S.parent.data}</li>
      <li>Offset 은 <b>원본 데이터 기준</b>: ${sub.map(f => `${f.start} ÷ 8 = ${f.off}`).join(' · ')}</li>
      <li>${isLastParent ? `단편 ${j} 는 원본의 마지막(MF = 0)이라 끝 조각만 MF = 0, 나머지 MF = 1` : `단편 ${j} 는 원본의 마지막이 아니라(MF = 1) 쪼갠 조각은 <b>모두 MF = 1</b> (p.4-11 Fragment 2.2 = 1)`}</li>
    </ol>${fgSolTable(sub, names)}
    <div class="fg-note">재조합은 중간 라우터가 아니라 최종 목적지에서만 합니다(p.4-8) — 그래서 이미 나뉜 조각이 또 나뉠 수 있습니다.${isEx ? '<br>p.4-11 그림에는 MTU 숫자가 없어 조각 길이(1420 · 820)로 MTU 를 정했습니다.' : ''}</div></div>`;
  fgMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">② 다시 쪼개기</h3>
    <div class="fg-given">${ex}원본 데이터그램 <b class="m">${c.total}바이트</b> (ID ${fgIdShow(c.id)}, 헤더 20바이트)가 <b class="m">MTU ${c.mtu}</b> 링크에서 아래처럼 나뉘었다.
      그중 <b>단편 ${j}</b> 이 다음 링크 <b class="m">MTU ${c.mtu2}</b> 에서 다시 나뉜다. 다시 나뉜 조각들의 Length · ID · Flag · Offset 을 쓰시오.${S.nrows != null ? ' <b>조각 개수도 직접 정하세요</b> (＋ · － 로 행을 맞춤).' : ''}</div>
    <div class="pr-tablewrap"><table class="pr-table fg-tbl"><tr><th class="k">1차</th><th>Length</th><th>ID</th><th>${fgFlagHead()}</th><th>Offset</th></tr>${given}</table></div>
    <div class="pr-sub" style="margin:10px 0 2px">✂️ 단편 ${j} 을 MTU ${c.mtu2} 로 다시 나눈 조각</div>
    ${fgEntryTable(sub, i => `${j}.${i + 1}`, 'r')}
    ${fgResult()}${sol}
    ${fgActions('<button class="pr-btn ghost" onclick="fgExampleRefrag()">📄 수업 예제 (p.4-11, 4020B)</button>')}</div>`;
}
function fgCheckRefrag() { const S = FG.st; S.marks = {}; S.whys = {}; fgEntryCheck(S.sub.frags, 'r', { hdr: FG_HDR, parent: S.parent, mtu: S.c.mtu2 }); }

// ── ③ 거꾸로 읽기 ──
function fgMakeReverse() {
  // 70% 는 원본에서 바로 나뉜 조각, 30% 는 다시 나뉜 조각(②와 같은 꼴)
  let f, from;
  if (Math.random() < 0.3) { const c = fgNewRefragCase(FG.opt.mtu), p = fgFragment(c.total, c.mtu, c.id).frags[c.pick - 1], s = fgRefrag(p, c.mtu2).frags; f = fgPick(s); from = c; }
  else { const c = fgNewCase(FG.opt.mtu, 2, 4), fr = fgFragment(c.total, c.mtu, c.id).frags; f = fgPick(fr); from = c; }
  const h = { len: f.len, mf: f.mf, off: f.off, id: f.id }, r = fgFromHeader(h);
  const Q = [['data', '이 조각에 담긴 <b>데이터 크기</b> <small>(바이트)</small>'], ['start', '데이터의 <b>첫 바이트 번호</b> <small>(원본 데이터 기준, 0 부터)</small>'],
    ['end', '데이터의 <b>마지막 바이트 번호</b>'], ['last', '원본의 <b>마지막 조각</b>인가? <small>(O / X)</small>'],
    r.last ? ['orig', '원본 데이터그램의 <b>전체 크기</b> <small>(Total Length, 헤더 포함)</small>'] : ['next', '바로 뒤 조각의 <b>Offset</b>']];
  FG.st = { h, r, from, Q, vals: {}, marks: null, whys: null, revealed: false, labels: Object.fromEntries(Q.map(([k, l]) => [k, l.replace(/<[^>]+>/g, '')])) };
}
function fgRenderReverse() {
  const S = FG.st, h = S.h, r = S.r;
  const qs = S.Q.map(([k, l]) => `<label for="fgq-${k}">${l}</label><div>${fgInput(k, k === 'last' ? 'O/X' : '', k === 'last' ? 'text' : 'numeric').replace('<input ', `<input id="fgq-${k}" `)}</div>`).join('');
  const ans = { data: r.data, start: r.start, end: r.end, last: r.last ? 'O' : 'X', orig: r.origTotal, next: r.nextOff };
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b>
    <ol class="fg-steps">
      <li>데이터 크기 = Length − 헤더 = ${h.len} − 20 = <b>${r.data}</b></li>
      <li>첫 바이트 = Offset × 8 = ${h.off} × 8 = <b>${r.start}</b></li>
      <li>마지막 바이트 = 첫 바이트 + 크기 − 1 = ${r.start} + ${r.data} − 1 = <b>${r.end}</b></li>
      <li>MF = ${h.mf} → ${r.last ? '<b>마지막 조각</b>(O)' : '뒤에 조각이 더 있음(<b>X</b>)'}</li>
      <li>${r.last ? `원본 데이터 = 0 ~ ${r.end} → ${r.end + 1}바이트, 헤더 20 을 더해 Total Length = <b>${r.origTotal}</b>` : `다음 조각은 ${r.start + r.data} 번 바이트부터 → Offset = ${r.start + r.data} ÷ 8 = <b>${r.nextOff}</b>`}</li>
    </ol>
    <div class="fg-note">정답: ${S.Q.map(([k]) => `${escHtml(S.labels[k])} ${ans[k]}`).join(' · ')}</div></div>`;
  fgMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">③ 거꾸로 읽기</h3>
    <div class="fg-given">목적지에 아래 헤더를 가진 조각이 도착했다 (IP 헤더 20바이트).</div>
    <div class="fg-hd"><div><small>Length</small><b>${h.len}</b></div><div><small>ID</small><b>${fgIdShow(h.id)}</b></div><div><small>${FG.opt.flag === 'bits' ? 'Flag (0 DF MF)' : 'Flag (MF)'}</small><b>${fgFlagStr(h.mf, FG.opt.flag)}</b></div><div><small>Offset</small><b>${h.off}</b></div></div>
    <div class="fg-qs">${qs}</div>
    ${fgResult()}${sol}
    ${fgActions('')}</div>`;
}
function fgCheckReverse() {
  const S = FG.st; S.marks = {}; S.whys = {};
  S.Q.forEach(([k]) => { const x = fgReadCheck(k, S.vals[k], { r: S.r, h: S.h }); S.marks[k] = x.ok; S.whys[k] = x.why; });
}

// ── ④ 함정 OX — 강의 슬라이드에 있는 내용만, 문항마다 쪽 번호 ──
const FG_OX = [
  { q: 'DF 비트가 1 인 데이터그램이 MTU 보다 커서 단편화가 필요하면, 라우터는 그 데이터그램을 버린다.', a: true, p: 'p.4-9', why: 'DF = 1 은 단편화 금지 — 단편화가 필요하면 패킷을 버립니다.' },
  { q: 'DF 비트가 1 이어도 MTU 보다 크면 라우터가 어쩔 수 없이 단편화한다.', a: false, p: 'p.4-9', why: 'DF = 1 이면 단편화하지 않고 버립니다.' },
  { q: '나뉜 조각의 재조합은 다음 라우터에서 이루어진다.', a: false, p: 'p.4-8', why: '재조합은 최종 목적지(final destination)에서만 합니다.' },
  { q: 'IP 단편화된 조각들은 최종 목적지에서만 재조합된다.', a: true, p: 'p.4-8', why: '"reassembled only at final destination".' },
  { q: 'IPv6 라우터는 IP 데이터그램의 단편화를 지원하지 않는다.', a: true, p: 'p.4-13 · 4-14', src: '2018 기출 ⑦', why: 'IPv6 는 no fragmentation allowed, No hop-by-hop segmentation.' },
  { q: 'IPv6 에서도 IPv4 처럼 중간 라우터가 큰 데이터그램을 나눈다.', a: false, p: 'p.4-13 · 4-14', why: 'IPv6 는 라우터 단편화를 허용하지 않습니다.' },
  { q: 'IP 데이터그램의 최대 크기는 프레임의 MTU 와 같다.', a: false, p: 'p.4-7 · 4-8', src: '2024 기출 ③', why: 'MTU 보다 큰 데이터그램은 단편화로 나뉘어 지나갑니다(4000B 예제). IP 데이터그램은 Total Length 16비트까지(UDP 최대 65,535 − 8, p.4-7).' },
  { q: 'IP 단편화는 링크의 MTU 제한 때문에 일어날 수 있다.', a: true, p: 'p.4-8', src: '2025 기출 ⑧', why: '링크마다 MTU(가장 큰 링크 계층 프레임)가 달라 큰 데이터그램을 나눕니다.' },
  { q: 'Fragment Offset 은 8바이트 단위로 적는다.', a: true, p: 'p.4-9', why: 'Fragment Offset (13 bits, unit: 8 bytes).' },
  { q: 'Fragment Offset 은 조각 데이터의 시작 위치를 바이트 단위 그대로 적는다.', a: false, p: 'p.4-9 · 4-10', why: '8바이트 단위 — 1480 바이트부터면 1480 / 8 = 185.' },
  { q: 'Offset 은 그 조각의 데이터 크기를 8 로 나눈 값이다.', a: false, p: 'p.4-10', why: '조각 크기가 아니라 시작 바이트 ÷ 8 (2021 선배 오답: 185 · 185 · 127.5 → 정답 0 · 185 · 370).' },
  { q: 'MF 비트가 0 인 조각은 원본 데이터그램의 마지막 조각이다.', a: true, p: 'p.4-9', why: 'MF = 0: This is the last fragment.' },
  { q: 'MF 비트가 1 이면 이 조각이 마지막 조각이라는 뜻이다.', a: false, p: 'p.4-9', why: 'MF = 1 은 뒤에 조각이 더 있다는 뜻입니다.' },
  { q: '같은 원본 데이터그램에서 나온 조각들은 Identification 값이 같다.', a: true, p: 'p.4-9 · 4-10', why: '원본 데이터그램의 조각을 식별하는 값이라 모두 같습니다(예제 ID = x).' },
  { q: '단편화하면 조각마다 새 Identification 값을 붙인다.', a: false, p: 'p.4-9 · 4-10', why: 'ID 는 원본과 같습니다.' },
  { q: '조각의 Length(Total Length)는 헤더를 뺀 데이터 크기만 적는다.', a: false, p: 'p.4-4 · 4-10', why: 'Total Length 는 데이터그램 전체(헤더 포함) — 1480 + 20 = 1500.' },
  { q: '4000바이트 데이터그램(헤더 20)이 MTU 1500 링크를 지나면 세 번째 조각의 Length 는 1040 이다.', a: true, p: 'p.4-10', why: '데이터 3980 = 1480 + 1480 + 1020 → 1020 + 20 = 1040.' },
  { q: '4000바이트 데이터그램(헤더 20)이 MTU 1500 링크를 지나면 두 번째 조각의 Offset 은 185 이다.', a: true, p: 'p.4-10', why: '두 번째 조각은 1480 바이트부터 → 1480 / 8 = 185.' },
  { q: 'Flags 3비트 중 첫 비트는 예약 비트로 항상 0 이다.', a: true, p: 'p.4-9', why: 'X: Reserved Bit (unused, must be 0).' },
  { q: 'Identification 은 16비트, Fragment Offset 은 13비트이다.', a: true, p: 'p.4-9', why: 'Identification (16 bits), Fragment Offset (13 bits).' },
  { q: '원본의 마지막이 아닌 조각을 다시 나누면, 그 끝 조각은 MF = 0 이 된다.', a: false, p: 'p.4-11', why: '원래 조각이 MF = 1 이면 다시 나눈 조각도 모두 MF = 1 (Fragment 2.2 = 1).' },
  { q: '이미 나뉜 조각을 다시 나눌 때도 Offset 은 원본 데이터 기준으로 적는다.', a: true, p: 'p.4-11', why: 'Fragment 2.1 · 2.2 의 Offset 은 175 · 275 (원본 바이트 1400 · 2200 ÷ 8).' },
  { q: 'UDP 데이터그램이 단편화되면 조각 하나만 잃어도 UDP 데이터그램 전체가 버려진다.', a: true, p: 'p.4-7', why: '손실 취약성 — 그래서 UDP 는 1472 바이트 이하가 권장됩니다.' },
  { q: '이더넷(MTU 1500)에서 TCP MSS 는 1460 바이트이다.', a: true, p: 'p.4-6', why: 'MSS = MTU − (IP 20 + TCP 20) = 1460.' },
  { q: 'IP 단편화는 큰 데이터그램을 망 안(라우터)에서 여러 개의 작은 데이터그램으로 나누는 것이다.', a: true, p: 'p.4-8', why: '"large IP datagram divided (fragmented) within net".' },
];
function fgMakeTrap() {
  const order = FG_OX.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 10);
  FG.st = { order, i: 0, pick: null, score: 0, done: false };
}
function fgTrapPick(b) {
  const S = FG.st;
  if (S.done || S.pick != null) return;
  S.pick = b; if (b === FG_OX[S.order[S.i]].a) S.score++;
  fgRender();
}
function fgTrapNext() {
  const S = FG.st;
  if (S.pick == null) return;
  if (S.i + 1 >= S.order.length) S.done = true; else { S.i++; S.pick = null; }
  fgRender();
}
function fgRenderTrap() {
  const S = FG.st;
  if (S.done) {
    fgMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">④ 함정 OX</h3>
      <div class="pr-result ${S.score === S.order.length ? 'good' : 'bad'}" style="font-size:15px"><b>${S.score} / ${S.order.length}</b> 맞았습니다.</div>
      <div class="pr-actions"><button class="pr-btn" onclick="fgNext()">🔁 새 세트 (Enter)</button></div></div>`;
    return;
  }
  const it = FG_OX[S.order[S.i]], p = S.pick, a = p != null;
  const cls = b => (!a ? '' : b === it.a ? 'ok' : b === p ? 'ng' : '');
  fgMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">④ 함정 OX</h3>
    <div class="fg-prog">${S.i + 1} / ${S.order.length} · 맞음 ${S.score}</div>
    <div class="fg-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}${escHtml(it.q)}</div>
    <div class="fg-oxb fg-choices"><button class="${cls(true)}" ${a ? 'disabled' : ''} onclick="fgTrapPick(true)">O<kbd>O</kbd></button><button class="${cls(false)}" ${a ? 'disabled' : ''} onclick="fgTrapPick(false)">X<kbd>X</kbd></button></div>
    ${a ? `<div class="pr-answer">${p === it.a ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${it.a ? 'O' : 'X'}</b> — ${escHtml(it.why)} <span class="pr-chip">${it.p}</span></div>
      <div class="pr-actions"><button class="pr-btn" onclick="fgTrapNext()">다음 → (Enter)</button></div>` : ''}</div>`;
}

const FG_MODES = {
  basic: { make() { fgMakeBasic(); }, render: fgRenderBasic, check: fgCheckBasic },
  refrag: { make() { fgMakeRefrag(); }, render: fgRenderRefrag, check: fgCheckRefrag },
  reverse: { make: fgMakeReverse, render: fgRenderReverse, check: fgCheckReverse },
  trap: { make: fgMakeTrap, render: fgRenderTrap, check() {} },
};

registerPractice({
  id: 'frag', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '✂️', title: 'IP 단편화 계산',
  desc: '데이터그램 크기 · MTU 로 조각마다 Length · ID · Flag · Offset 을 채우고(기출형), 조각을 다시 쪼개거나 조각 헤더를 거꾸로 읽어 보세요. 틀린 칸에는 흔한 실수(헤더 20 빠짐, 조각 크기 ÷ 8 등)를 알려 줍니다',
  mount: fgMount,
  onKey(act, e) {
    if (!FG || FG.view !== 'trap' || (act !== 'o' && act !== 'x')) return;
    e.preventDefault(); fgTrapPick(act === 'o');
  },
  onEnter(e) {
    if (!FG) return;
    if (FG.view === 'trap') { e.preventDefault(); if (FG.st.done) fgNext(); else fgTrapNext(); return; }
    if (fgAllOk() || FG.st.revealed) { e.preventDefault(); fgNext(); fgFocusFirst(); }
  },
});
