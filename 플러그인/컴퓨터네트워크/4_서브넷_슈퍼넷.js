// 4_서브넷_슈퍼넷.js — quiz_launcher 플러그인: 서브넷팅 · VLSM · 수퍼넷팅 연습 (2026-12-21 개편 시안)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다(기출 · 수업 예제는 '그대로' 보조 모드). 최상위 이름은 모두 sn / SN 접두어,
// CSS 는 sn- , 저장소 키 snOpt (다른 컴네 플러그인: gb · dns · rr · rt · tc · tf · fg · ar · enc · nat · cs · crc 와 겹치지 않음).
//
// 근거 (추가3_IP 주소.ppt → PDF 로 직접 확인, 쪽 = 슬라이드 아래 번호)
//   p.14~16 클래스 A·B·C 첫 바이트 · 기본 마스크 · 호스트 수 2^n − 2      p.18 네트워크 주소(Host ID 모두 0) · Directed Broadcast(모두 1)
//   p.20~21 IP 주소 예제(클래스 · 서브넷 마스크 · 네트워크 · 호스트 · 브로드캐스트)
//   p.28~32 Subnet ID · 서브넷 마스크 · 프리픽스(1 의 개수) · Subnet ID 비트 수 ↔ 마스크 값(128 · 192 · 224 …)
//   p.33~41 Subnet ID 비트 수 정하기: 기준 1 2^n ≥ 서브넷 수, 기준 2 2^m − 2 ≥ 호스트 수 · 결과 표(네트워크 · 마스크 · 범위 · 브로드캐스트)
//   p.42~43 모두 0 서브넷 · 모두 1 서브넷 (IP Subnet Zero 로 사용 가능, 필요하면 사용) → 설정으로 '안 씀' 고를 수 있음
//   p.47~57 VLSM: 호스트 수가 많은 서브넷부터 차례로(p.51~52), 결과 표 p.57(네트워크 · 마스크 · 할당 가능 주소 범위 · 브로드캐스트)
//   p.58~61 VLSM 예제 2: WAN(두 라우터 사이) 은 주소 2개 → /30, 결과 p.61 (B /26 · A /27 · C /27 · D /28 · WAN1 · WAN2 /30)
//   p.66~76 수퍼넷팅 = CIDR = 경로 요약 = 경로 집약, 기본 규칙 p.72 ① 2^n 개 ② 연속 ③ 가장 낮은 주소의 마지막 숫자가 개수로 나눠짐,
//           공통 비트 = 수퍼넷 마스크(p.76)        p.77 · p.81 한 블록으로는 불가한 예        p.78~84 예제 3~6
//   p.85~86 예제 7: 통합 주소 · 마스크 · 브로드캐스트 · 주소 범위        p.87~88 예제 8: 두 묶음(/24 4개 → /22, /27 2개 → /26)
// 기출 (기출분석_기말/정답_대조표.md, 선배 손글씨는 근거로 쓰지 않음)
//   2018-2 /27 × 8 → 192.168.64.0/24 · 255.255.255.0          2020-2 = p.87 예제 8 → 192.168.4.0/22 + 192.168.64.128/26
//   2025-4 192.168.4~9.0/24 → 192.168.4.0/22 + 192.168.8.0/23    2024 1④ "6개면 수퍼넷팅 전혀 불가" = X (4 + 2 로 나눠 묶음)
//   2019-2 VLSM 210.92.10.0/24, 호스트 100 – R1 – R2 – 호스트 60, 빈 행 4줄(서브넷은 3개) →
//          A 210.92.10.0/25 .1~.126 .127 · C .128/26 .129~.190 .191 · B(라우터 사이) .192/30 .193~.194 .195
// 여러 블록으로 나누기: p.72 규칙을 묶음마다 적용(p.87~88 처럼 묶음이 둘 이상일 수 있음) — 가장 낮은 주소부터 규칙 ③ 을 만족하는
//   가장 큰 2^n 개를 묶고 남은 것으로 되풀이. 결과(빈틈 없이 · 넘치지 않게 덮는 가장 적은 블록)는 하나뿐이다.
// 최장 프리픽스 일치: 추가3 · 추가5 · 추가6 · Chapter_4 - part 어디에도 없음(Chapter 4 목차의 'match-plus-action' 은 이 part 에 없는 4.4)
//   → 탭은 기본 숨김, 설정 '보충(슬라이드 밖)' 으로만 켠다.
// 넣지 않은 것: OX · 같은 서브넷 고르기(2지선다) · 주소 종류 고르기 · 마스크로 못 쓰는 것 고르기 — 같은 개념을 계산 칸으로만 연습.

// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 주소는 0 ~ 2^32-1 정수. 검사 check/sn-check.js 가 vm 에서 불러 참조 구현과 비교)
// ════════════════════════════════════════════════════════
function snMask(n) { return n <= 0 ? 0 : (0xFFFFFFFF << (32 - n)) >>> 0; }
function snSize(n) { return 2 ** (32 - n); }
function snNet(ip, n) { return (ip & snMask(n)) >>> 0; }
function snBc(ip, n) { return snNet(ip, n) + snSize(n) - 1; }
function snHosts(n) { return n >= 31 ? 0 : snSize(n) - 2; }
function snStr(x) { return [Math.floor(x / 16777216) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.'); }
function snCidr(ip, n) { return snStr(ip) + '/' + n; }
function snNeedPrefix(h) { let e = 2; while (2 ** e < h + 2) e++; return 32 - e; }      // 호스트 h대(h ≥ 1) → 가장 긴 prefix (p.36 2^m − 2 ≥ h)
function snNeedBits(c) { let b = 0; while (2 ** b < c) b++; return b; }                  // 서브넷 c개 → Subnet ID 비트 (p.34 2^n ≥ c)
function snOverlap(a, an, b, bn) { return a <= b + snSize(bn) - 1 && b <= a + snSize(an) - 1; }
function snClass(ip) { const f = ip >>> 24; return f < 128 ? 'A' : f < 192 ? 'B' : f < 224 ? 'C' : f < 240 ? 'D' : 'E'; }
function snClassPrefix(c) { return { A: 8, B: 16, C: 24 }[c] || null; }

// ── 입력 해석 (실패 = null) ──
function snParseIp(s) {
  const m = String(s == null ? '' : s).replace(/\s+/g, '').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some(v => v > 255)) return null;
  return ((o[0] * 256 + o[1]) * 256 + o[2]) * 256 + o[3];
}
function snMaskToPrefix(m) {
  const inv = (~m) >>> 0;
  if (((inv + 1) & inv) !== 0) return null;     // 앞에서부터 1 이 이어져야 마스크
  return 32 - Math.round(Math.log2(inv + 1));
}
// "/26" · "26" · (allowMask 가 false 가 아니면) "255.255.255.192"
function snParsePrefix(s, allowMask) {
  const t = String(s == null ? '' : s).replace(/\s+/g, '');
  const m = t.match(/^\/?(\d{1,2})$/);
  if (m) return +m[1] <= 32 ? +m[1] : null;
  if (allowMask === false) return null;
  const ip = snParseIp(t.replace(/\(.*\)$/, ''));
  if (ip != null) return snMaskToPrefix(ip);
  const mm = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})\(?\/(\d{1,2})\)?$/);      // 255.255.255.0(/24) 같이 둘 다 쓴 경우
  if (mm) { const p = snMaskToPrefix(snParseIp(mm[1]) || 0); return p === +mm[2] ? p : null; }
  return null;
}
function snParseCidr(s) {
  const t = String(s == null ? '' : s).replace(/\s+/g, ''), i = t.indexOf('/');
  if (i < 0) return null;
  const ip = snParseIp(t.slice(0, i)), n = snParsePrefix(t.slice(i + 1), false);
  return ip == null || n == null ? null : { ip, n };
}
// 주소 칸: "a.b.c.d" 또는 "a.b.c.d/n" → { ip, n | null }
function snParseAddr(s) {
  const t = String(s == null ? '' : s).replace(/\s+/g, '');
  if (t.includes('/')) { const c = snParseCidr(t); return c ? c : null; }
  const ip = snParseIp(t); return ip == null ? null : { ip, n: null };
}
function snParseCount(s) { const t = String(s == null ? '' : s).replace(/[\s,개대]/g, ''); return /^\d+$/.test(t) ? Number(t) : null; }
function snParseList(s) {                       // "a/n, b/n" (쉼표 · 공백 · 줄바꿈 · 및 · + 로 구분)
  const parts = String(s == null ? '' : s).split(/[,\n;+]|\s+및\s+|\s{2,}/).map(x => x.trim()).filter(Boolean);
  const out = parts.map(snParseCidr);
  return out.some(x => !x) || !out.length ? null : out;
}
function snBlank(v) { return !String(v == null ? '' : v).trim() || /^(-|−|—|–|없음|x)$/i.test(String(v).trim()); }

// ── 수퍼넷팅: 주어진 블록을 빈틈 없이 · 넘치지 않게 덮는 가장 적은 CIDR 블록 (p.72 규칙을 묶음마다, p.87~88) ──
// → { runs: [{ s, e, unit, idx: [given 번호…] }], out: [{ ip, n, run, start(단위 번호), cnt(단위 개수), alignMax, remain }] }
function snCollapse(blocks) {
  const iv = blocks.map((b, i) => ({ s: snNet(b.ip, b.n), e: snBc(b.ip, b.n), n: b.n, i })).sort((a, b) => a.s - b.s);
  const runs = [];
  iv.forEach(x => {
    const r = runs[runs.length - 1];
    if (r && x.s <= r.e + 1) { r.e = Math.max(r.e, x.e); r.unitN = Math.max(r.unitN, x.n); r.idx.push(x.i); }
    else runs.push({ s: x.s, e: x.e, unitN: x.n, idx: [x.i] });
  });
  const out = [];
  runs.forEach((r, ri) => {
    r.unit = snSize(r.unitN);
    let c = r.s;
    while (c <= r.e) {
      let k = 0;
      while (k < 32 && c % 2 ** (k + 1) === 0 && c + 2 ** (k + 1) - 1 <= r.e) k++;
      let a = 0; while (a < 32 && c % 2 ** (a + 1) === 0) a++;          // 시작 주소가 허락하는 가장 큰 블록 (경계 조건 ③)
      out.push({ ip: c, n: 32 - k, run: ri, start: c / r.unit, cnt: 2 ** k / r.unit, alignMax: Math.min(2 ** a, 2 ** 32) / r.unit, remain: (r.e - c + 1) / r.unit });
      c += 2 ** k;
    }
  });
  return { runs, out };
}

// ── VLSM (p.51~57): 호스트 수가 많은 서브넷부터(같으면 이름 순) 앞에서부터 차례로 ──
// subs: [{ name, h }] → [{ name, h, n, ip }] (할당 순서)
function snVlsmCanon(base, subs) {
  const order = subs.map((s, i) => i).sort((a, b) => subs[b].h - subs[a].h || (subs[a].name < subs[b].name ? -1 : 1));
  let cur = base.ip;
  return order.map(i => { const n = snNeedPrefix(subs[i].h), o = { name: subs[i].name, h: subs[i].h, n, ip: cur, i }; cur += snSize(n); return o; });
}
function snVlsmFits(base, subs) { return subs.reduce((t, s) => t + snSize(snNeedPrefix(s.h)), 0) <= snSize(base.n); }

// ── 최장 프리픽스 일치 (보충): table [{ ip, n, ifc, def }] → 가장 긴 일치 항목 인덱스 ──
function snLpm(table, ip) {
  let best = -1;
  table.forEach((r, i) => { if (snNet(ip, r.n) === snNet(r.ip, r.n) && (best < 0 || r.n > table[best].n)) best = i; });
  return best;
}

// ════════════════════════════════════════════════════════
//  무작위 도우미
// ════════════════════════════════════════════════════════
const SN_FIRST = [10, 59, 112, 130, 150, 165, 172, 192, 200, 201, 202, 203, 210, 211];
function snPick(a) { return a[prRand(0, a.length - 1)]; }
function snShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = prRand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function snDiffNorm(d) { return d === 'easy' || d === 'hard' ? d : 'mid'; }
function snRandIp(firsts) { return ((snPick(firsts || SN_FIRST) * 256 + prRand(0, 255)) * 256 + prRand(0, 255)) * 256 + prRand(0, 255); }
function snRandIn(ip, n) { return snNet(ip, n) + prRand(0, snSize(n) - 1); }
const SN_PLO = { easy: 24, mid: 16, hard: 8 };   // 난이도별 prefix 하한
function snRp(diff, lo, hi) { return prRand(Math.max(lo || 0, SN_PLO[snDiffNorm(diff)]), hi || 30); }

// ── 수퍼넷팅 문제 만들기 ──
// diff easy: /24 한 묶음 · mid: 한두 묶음(둘째는 /25~/28 — 2020-2 꼴) · hard: 두세 묶음, 크기 섞임(/n 과 /n−1 같이), 순서 섞음
function snGenAgg(diff) {
  diff = snDiffNorm(diff);
  for (let t = 0; t < 2000; t++) {
    const nRuns = diff === 'easy' ? 1 : diff === 'mid' ? (prRand(0, 9) < 6 ? 1 : 2) : prRand(2, 3);
    const blocks = [], regions = [];
    let bad = false;
    for (let r = 0; r < nRuns && !bad; r++) {
      const u = diff === 'easy' ? 24 : diff === 'mid' ? (r === 0 ? snPick([24, 24, 24, 23, 25, 26, 27]) : snPick([25, 26, 27, 28])) : snPick([20, 21, 22, 23, 24, 25, 26, 27, 28]);
      const reg = snNet(snRandIp(diff === 'hard' ? null : [192, 200, 210, 203, 172]), Math.max(8, u - 5));
      if (regions.some(g => snOverlap(g.ip, g.n, reg, Math.max(8, u - 5)))) { bad = true; break; }
      regions.push({ ip: reg, n: Math.max(8, u - 5) });
      const span = snSize(Math.max(8, u - 5)) / snSize(u);
      let L, s;
      if (diff === 'easy' && prRand(0, 9) < 3) { L = snPick([2, 4, 8]); s = prRand(0, span / L - 1) * L; }   // 한 블록으로 딱 묶임 (2018-2 꼴)
      else { L = diff === 'easy' ? prRand(2, 8) : diff === 'mid' ? prRand(2, 9) : prRand(3, 12); s = prRand(0, span - L); }
      const idx = Array.from({ length: L }, (_, i) => s + i);
      const sz = snSize(u);
      if (diff === 'hard' && prRand(0, 9) < 5) {                  // 이웃한 두 칸을 한 블록(/u−1)으로 미리 합쳐서 줌 — 크기가 섞인 목록
        let i = 0;
        while (i < idx.length) {
          if (i + 1 < idx.length && idx[i] % 2 === 0 && prRand(0, 2) === 0) { blocks.push({ ip: reg + idx[i] * sz, n: u - 1 }); i += 2; }
          else { blocks.push({ ip: reg + idx[i] * sz, n: u }); i++; }
        }
      } else idx.forEach(i => blocks.push({ ip: reg + i * sz, n: u }));
    }
    if (bad) continue;
    // 중복 · 겹침 제거 확인
    const srt = blocks.slice().sort((a, b) => a.ip - b.ip);
    if (srt.some((b, i) => i && snOverlap(b.ip, b.n, srt[i - 1].ip, srt[i - 1].n))) continue;
    const C = snCollapse(blocks), A = C.out.length;
    const maxA = { easy: 3, mid: 4, hard: 5 }[diff], maxB = { easy: 8, mid: 10, hard: 12 }[diff];
    if (A > maxA || blocks.length > maxB || blocks.length < 2) continue;
    if (C.runs.some(r => (r.e - r.s + 1) / snSize(r.unitN) > 16)) continue;   // 그림 막대 칸 16개 이하
    if (A === blocks.length && prRand(0, 3) > 0) continue;              // 전혀 안 묶이는 문제는 드물게만
    const list = diff === 'hard' && prRand(0, 1) ? snShuffle(blocks) : srt;
    return { blocks: list, ans: C.out };
  }
  return snGenAgg('easy');
}

// ── VLSM 문제 만들기: 사슬 모양 토폴로지 (왼쪽 LAN – R1 – R2 – … – 오른쪽 LAN, 라우터 아래 LAN 덧붙이기) ──
// 서브넷 이름은 그림 왼쪽부터 A, B, C … (같은 x 는 없음 — 라우터 사이 링크는 두 라우터 가운데, 아래 LAN 은 라우터 바로 아래)
function snTopoChain(k, stubs, hosts) {
  const W = 430, x0 = 115, x1 = W - 115, dx = k > 1 ? (x1 - x0) / (k - 1) : 0, yR = 48;
  const routers = Array.from({ length: k }, (_, i) => ({ id: 'R' + (i + 1), x: k > 1 ? x0 + i * dx : W / 2, y: yR }));
  const items = [];
  let hi = 0;
  items.push({ kind: 'lan', x: 40, y: yR, r: 'R1', side: 'L', h: hosts[hi++] });
  routers.forEach((R, i) => {
    if (stubs.includes(i)) items.push({ kind: 'lan', x: R.x, y: yR + 92, r: R.id, side: 'D', h: hosts[hi++] });
    if (i + 1 < k) items.push({ kind: 'link', x: (R.x + routers[i + 1].x) / 2, y: yR, a: R.id, b: routers[i + 1].id, h: 2 });
  });
  items.push({ kind: 'lan', x: W - 40, y: yR, r: routers[k - 1].id, side: 'R', h: hosts[hi++] });
  items.sort((a, b) => a.x - b.x || a.y - b.y);
  items.forEach((it, i) => { it.name = String.fromCharCode(65 + i); });
  return { W, H: stubs.length ? 168 : 76, routers, items, showNames: false };
}
function snGenVlsm(diff) {
  diff = snDiffNorm(diff);
  for (let t = 0; t < 4000; t++) {
    const k = diff === 'easy' ? 2 : diff === 'mid' ? prRand(2, 3) : prRand(3, 4);
    const nStub = diff === 'easy' ? (prRand(0, 4) === 0 ? 1 : 0) : diff === 'mid' ? prRand(0, 1) : prRand(1, 2);
    const stubs = snShuffle(Array.from({ length: k }, (_, i) => i)).slice(0, nStub);
    const n0 = diff === 'easy' ? 24 : diff === 'mid' ? snPick([23, 24, 24]) : snPick([22, 23, 24]);
    const cap = snSize(n0), nLan = 2 + nStub;
    const hosts = Array.from({ length: nLan }, () => {
      const e = prRand(diff === 'easy' ? 4 : 3, Math.min(32 - n0 - 1, diff === 'easy' ? 7 : 9));
      const r = prRand(0, 9);   // 함정: 딱 2^e − 2 (꽉 참) · 2^(e−1) − 1 (−2 를 잊으면 틀림)
      return r < 2 ? 2 ** e - 2 : r < 4 ? 2 ** (e - 1) - 1 : prRand(2 ** (e - 1) - 1, 2 ** e - 2);
    });
    if (hosts.some(h => h < 3)) continue;
    const topo = snTopoChain(k, stubs, hosts);
    const subs = topo.items.map(it => ({ name: it.name, h: it.h, kind: it.kind }));
    const need = subs.reduce((s, x) => s + snSize(snNeedPrefix(x.h)), 0);
    if (need > cap || need < cap * (diff === 'easy' ? 0.5 : 0.4)) continue;
    const base = { ip: snNet(snRandIp(diff === 'easy' ? [192, 200, 210, 202, 203] : null), n0), n: n0 };
    const extra = diff === 'easy' ? 1 : prRand(1, 2);
    return { base, topo, subs, rows: subs.length + extra };
  }
  return snGenVlsm('easy');
}

// ── 고정 길이 서브넷팅 (p.33~41) ──
function snGenFlsm(diff, zero) {
  diff = snDiffNorm(diff);
  for (;;) {
    const n0 = diff === 'easy' ? 24 : diff === 'mid' ? prRand(16, 24) : prRand(8, 24);
    const b = prRand(zero ? 1 : 2, Math.min(6, 30 - n0)), n1 = n0 + b, type = prRand(0, 1) ? 'cnt' : 'host';
    let need;
    if (type === 'cnt') { const lo = Math.max(2, 2 ** (b - 1) - (zero ? 0 : 2) + 1), hi = 2 ** b - (zero ? 0 : 2); if (lo > hi) continue; need = prRand(lo, hi); }
    else { const lo = Math.max(1, snHosts(n1 + 1) + 1), hi = snHosts(n1); if (lo > hi) continue; need = prRand(lo, hi); }
    const first = zero ? 0 : 1, last = 2 ** b - 1 - (zero ? 0 : 1);
    if (last < first) continue;
    const rows = [...new Set([first, first + 1, prRand(first, last), last])].filter(i => i <= last).sort((a, c) => a - c);
    return { base: snNet(snRandIp(), n0), n0, n1, type, need, zero, rows };
  }
}
// 이 조건에서 정답 prefix (검사가 독립 계산과 대조)
function snFlsmPrefix(c) {
  if (c.type === 'cnt') { let b = 0; while (2 ** b - (c.zero ? 0 : 2) < c.need) b++; return c.n0 + b; }
  return snNeedPrefix(c.need);
}
function snFlCount(c) { return 2 ** (c.n1 - c.n0) - (c.zero ? 0 : 2); }

// ── 최장 프리픽스 일치 (보충) — X ⊃ Y (⊃ W), Z 는 X 와 안 겹침, 나머지는 default ──
function snGenLpm(diff) {
  diff = snDiffNorm(diff);
  for (let t = 0; t < 200; t++) {
    const p0 = diff === 'easy' ? 16 : diff === 'mid' ? prRand(12, 16) : prRand(8, 14);
    const R = snNet(snRandIp(), p0);
    const p1 = p0 + prRand(3, 6), X = snNet(snRandIn(R, p0), p1);
    const p2 = p1 + prRand(1, 3), Y = snNet(snRandIn(X, p1), p2);
    const p3 = Math.max(p0 + 1, p1 + prRand(-1, 2));
    let Z = null;
    for (let i = 0; i < 100 && Z == null; i++) { const z = snNet(snRandIn(R, p0), p3); if (!snOverlap(z, p3, X, p1)) Z = z; }
    if (Z == null) continue;
    const p4 = Math.min(30, p2 + prRand(1, 3));
    const W = (diff === 'hard' || prRand(0, 9) < 4) && p4 > p2 ? snNet(snRandIn(Y, p2), p4) : null;
    const ents = [[X, p1], [Y, p2], [Z, p3]].concat(W != null ? [[W, p4]] : []);
    const ifcs = snShuffle(ents.map((e, i) => i));
    const table = snShuffle(ents.map(([ip, n], i) => ({ ip, n, ifc: ifcs[i] })));
    table.push({ ip: 0, n: 0, ifc: ents.length, def: true });
    const hit = (ip, ex) => ex.some(([b, n]) => snNet(ip, n) === b);
    const pickIn = (b, n, ex) => { for (let i = 0; i < 300; i++) { const ip = snRandIn(b, n); if (!hit(ip, ex)) return ip; } return null; };
    const dests = [W != null ? pickIn(W, p4, []) : null, pickIn(Y, p2, W != null ? [[W, p4]] : []), pickIn(X, p1, [[Y, p2]]),
      pickIn(Z, p3, []), pickIn(R, p0, [[X, p1], [Z, p3]])].filter(x => x != null);
    if (dests.length < 4) continue;
    return { table, dests: snShuffle(dests) };
  }
  return snGenLpm('easy');
}

// ════════════════════════════════════════════════════════
//  기출 · 수업 예제 (그대로 모드)
// ════════════════════════════════════════════════════════
function snB(s) { return snParseCidr(s); }
const SN_AGG_EX = {
  y2018: { tag: '기출 2018-2', blocks: ['192.168.64.0/27', '192.168.64.32/27', '192.168.64.64/27', '192.168.64.96/27', '192.168.64.128/27', '192.168.64.160/27', '192.168.64.192/27', '192.168.64.224/27'] },
  y2020: { tag: '기출 2020-2 (= p.87 예제 8)', blocks: ['192.168.4.0/24', '192.168.5.0/24', '192.168.6.0/24', '192.168.7.0/24', '192.168.64.128/27', '192.168.64.160/27'] },
  y2025: { tag: '기출 2025-4', blocks: ['192.168.4.0/24', '192.168.5.0/24', '192.168.6.0/24', '192.168.7.0/24', '192.168.8.0/24', '192.168.9.0/24'] },
  p73: { tag: '수업 p.73 예제 1', blocks: ['200.20.0.0/24', '200.20.1.0/24', '200.20.2.0/24', '200.20.3.0/24'] },
  p78: { tag: '수업 p.78~79 예제 3', blocks: ['192.168.48.0/22', '192.168.52.0/22', '192.168.56.0/22', '192.168.60.0/22'] },
  p83: { tag: '수업 p.83~84 예제 6', blocks: ['192.168.0.0/25', '192.168.0.128/25', '192.168.1.0/25', '192.168.1.128/25'] },
  p85: { tag: '수업 p.85~86 예제 7', blocks: ['192.168.4.0/24', '192.168.5.0/24', '192.168.6.0/24', '192.168.7.0/24'], full: true },
};
// 2019-2: 호스트 100 – Router 1 – Router 2 – 호스트 60, 빈 행 4줄
function snVlsmEx(id) {
  if (id === 'y2019') {
    const topo = snTopoChain(2, [], [100, 60]);
    return { tag: '기출 2019-2', base: snB('210.92.10.0/24'), topo, subs: topo.items.map(it => ({ name: it.name, h: it.h, kind: it.kind })), rows: 4 };
  }
  if (id === 'p51') {     // p.47 · 50 그림: 라우터 하나에 서브넷 A(50) · C(20) 위, B(100) · D(10) 아래 — 이름은 그림에 적혀 있음
    const R = { id: 'Router', x: 215, y: 100 };
    const items = [{ kind: 'lan', name: 'A', h: 50, x: 70, y: 28, r: 'Router', side: 'L' }, { kind: 'lan', name: 'C', h: 20, x: 360, y: 28, r: 'Router', side: 'R' },
      { kind: 'lan', name: 'B', h: 100, x: 70, y: 172, r: 'Router', side: 'L' }, { kind: 'lan', name: 'D', h: 10, x: 360, y: 172, r: 'Router', side: 'R' }];
    const topo = { W: 430, H: 200, routers: [R], items, showNames: true };
    return { tag: '수업 p.51~57 예제 1', base: snB('202.31.175.0/24'), topo, subs: items.map(it => ({ name: it.name, h: it.h, kind: it.kind })).sort((a, b) => a.name < b.name ? -1 : 1), rows: 4 };
  }
  // p58: 예제 2 — Router 1 위, Router 2 · 3 아래, WAN 1 · 2
  const routers = [{ id: 'R1', x: 215, y: 52 }, { id: 'R2', x: 110, y: 132 }, { id: 'R3', x: 320, y: 132 }];
  const items = [{ kind: 'lan', name: 'A', h: 30, x: 60, y: 30, r: 'R1', side: 'L' }, { kind: 'lan', name: 'C', h: 25, x: 370, y: 30, r: 'R1', side: 'R' },
    { kind: 'link', name: 'WAN1', h: 2, x: 162, y: 92, a: 'R1', b: 'R2' }, { kind: 'link', name: 'WAN2', h: 2, x: 268, y: 92, a: 'R1', b: 'R3' },
    { kind: 'lan', name: 'B', h: 58, x: 110, y: 196, r: 'R2', side: 'D' }, { kind: 'lan', name: 'D', h: 7, x: 320, y: 196, r: 'R3', side: 'D' }];
  const topo = { W: 430, H: 222, routers, items, showNames: true };
  return { tag: '수업 p.58~61 예제 2', base: snB('210.92.10.0/24'), topo, subs: ['A', 'B', 'C', 'D', 'WAN1', 'WAN2'].map(nm => { const it = items.find(x => x.name === nm); return { name: nm, h: it.h, kind: it.kind }; }), rows: 6 };
}
const SN_FLSM_EX = {
  p38: { tag: '수업 p.38~39', base: snParseIp('202.31.175.0'), n0: 24, type: 'cnt', need: 4, zero: true, rows: [0, 1, 2, 3] },
  p40: { tag: '수업 p.40~41', base: snParseIp('202.31.175.0'), n0: 24, type: 'host', need: 100, zero: true, rows: [0, 1] },
};
// p.20~21 IP 주소 예제 (클래스 기본 마스크)
const SN_ADDR_EX = [['202.31.201.156', 'p.21 ①'], ['145.96.199.251', 'p.21 ②'], ['113.56.48.72', 'p.21 ③'], ['198.172.231.201', 'p.21 ④'], ['175.210.76.159', 'p.21 ⑤']];

// ════════════════════════════════════════════════════════
//  그림 도구 (SVG — base.css 변수만 사용)
// ════════════════════════════════════════════════════════
function snKnown(k) { const S = SN.st; return !!S && (S.revealed || !!(S.marks && S.marks[k])); }
function snHid(k, text) { return snKnown(k) ? `<tspan class="rv">${text}</tspan>` : '<tspan class="q">?</tspan>'; }
function snOct(x, i) { return (Math.floor(x / 2 ** (24 - 8 * i))) & 255; }
function snBit(x, i) { return Math.floor(x / 2 ** (31 - i)) & 1; }

// 32비트 칸 그림. rows: [{ lab, dec(html), val, show: 'all' | 'net' | 'none' | 'ones', sel, cls }] · n = 네트워크 | 호스트 경계
function snBitsSvg(rows, n, o) {
  o = o || {};
  const L = 106, cw = 9.8, gap = 4, W = 436, rh = 30, top = o.head ? 16 : 4;
  const bx = i => L + i * cw + Math.floor(i / 8) * gap;
  let g = '';
  if (o.head) for (let k = 0; k < 4; k++) g += `<text class="bl" x="${bx(k * 8) + 4 * cw}" y="11" text-anchor="middle">${k + 1}번째 옥텟</text>`;
  rows.forEach((r, ri) => {
    const y = top + ri * rh;
    if (r.sel) g += `<rect class="band" x="0" y="${y - 2}" width="${W}" height="${rh}" rx="6"/>`;
    g += `<text class="hd" x="2" y="${y + 11}">${r.lab}</text><text class="dv" x="2" y="${y + 24}">${r.dec || ''}</text>`;
    for (let i = 0; i < 32; i++) {
      const nn = r.pn != null ? r.pn : n, net = nn != null && i < nn, x = bx(i);
      let ch = r.val == null ? '?' : String(snBit(r.val, i));
      if (r.star && !net) ch = '*';
      if (r.show === 'net' && !net) ch = '?';
      if (r.show === 'none') ch = '?';
      g += `<rect class="${net ? 'cn' : 'ch'}${r.cls ? ' ' + r.cls : ''}" x="${x}" y="${y + 6}" width="${cw - 1}" height="16" rx="2"/>`;
      g += `<text class="bt${ch === '?' ? ' q' : ''}${r.hit && i < r.hit ? ' hit' : ''}" x="${x + (cw - 1) / 2}" y="${y + 18}" text-anchor="middle">${ch}</text>`;
    }
  });
  const H = top + rows.length * rh + (o.hostBr ? 22 : 4);
  if (n != null && n > 0 && n < 32) {
    const xb = bx(n) - (n % 8 === 0 ? gap / 2 : 0.5);
    g += `<line class="divl" x1="${xb}" y1="${top}" x2="${xb}" y2="${top + rows.length * rh}"/>`;
    if (o.nLab && !o.hostBr) g += `<text class="bl" x="${xb}" y="${top + rows.length * rh + 12}" text-anchor="middle">${o.nLab}</text>`;
  }
  if (o.hostBr && n != null && n < 32) {
    const y = top + rows.length * rh + 4, xa = bx(n), xe = bx(31) + cw - 1;
    g += `<path class="br" d="M${xa},${y} v5 H${xe} v-5"/><text class="bl" x="${Math.min(W - 4, Math.max(xa, (xa + xe) / 2))}" y="${y + 16}" text-anchor="${(xa + xe) / 2 > W - 120 ? 'end' : 'middle'}">${o.nLab ? o.nLab + ' · ' : ''}${o.hostBr}</text>`;
  }
  return `<svg class="sn-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escHtml(o.aria || '32비트 주소 그림')}">${g}</svg>`;
}

// 한 옥텟(0~255) 수직선: 블록 경계 눈금 + 이 주소가 든 블록
function snOctLine(o) {
  const W = 436, x0 = 14, x1 = 422, sc = (x1 - x0) / 256, y = 34, step = o.step;
  let g = `<text class="bl" x="${x0}" y="11">${o.title}</text>`;
  g += `<rect class="cbar" x="${x0}" y="${y}" width="${x1 - x0}" height="14" rx="2"/>`;
  if (o.s != null) g += `<rect class="cblk" x="${x0 + o.s * sc}" y="${y}" width="${Math.max(2, step * sc)}" height="14" rx="2"/>`;
  if (256 / step <= 64) for (let v = 0; v <= 256; v += step) g += `<line class="tk" x1="${x0 + v * sc}" y1="${y - 3}" x2="${x0 + v * sc}" y2="${y + 17}"/>`;
  g += `<text class="bn" x="${x0}" y="${y + 29}" text-anchor="start">0</text><text class="bn" x="${x1}" y="${y + 29}" text-anchor="end">256</text>`;
  if (o.s != null) {
    const xs = x0 + o.s * sc, xe = x0 + (o.s + step) * sc;
    g += `<text class="bn" x="${Math.max(x0 + 14, Math.min(x1 - 60, xs))}" y="${y + 29}" text-anchor="middle">${o.sLab}</text>`;
    g += `<text class="bn" x="${Math.min(x1 - 14, Math.max(xs + 40, xe))}" y="${y + 42}" text-anchor="middle">${o.eLab}</text>`;
  }
  if (o.v != null) { const xv = x0 + (o.v + 0.5) * sc; g += `<path class="mk" d="M${xv - 5},${y - 9} L${xv + 5},${y - 9} L${xv},${y - 2} Z"/><text class="bn" x="${Math.max(x0 + 10, Math.min(x1 - 10, xv))}" y="${y - 11}" text-anchor="middle">${o.v}</text>`; }
  return `<svg class="sn-svg" viewBox="0 0 ${W} ${y + 48}" role="img" aria-label="옥텟 수직선">${g}</svg>`;
}

// 주소 막대: segs = [{ s, e, cls, lab, sub, sel }] 를 lo ~ hi 위에 (작은 칸도 보이게 최소 폭)
function snBar(o) {
  const W = 436, x0 = 8, bw = W - 16, y = o.title ? 20 : 6, bh = 24, minW = o.minW || 9;
  const tot = o.hi - o.lo + 1, segs = o.segs.slice().sort((a, b) => a.s - b.s);
  // 빈 곳 채우기
  const all = []; let c = o.lo;
  segs.forEach(sg => { if (sg.s > c) all.push({ s: c, e: sg.s - 1, cls: 'free' }); all.push(sg); c = Math.max(c, sg.e + 1); });
  if (c <= o.hi) all.push({ s: c, e: o.hi, cls: 'free' });
  const raw = all.map(sg => bw * (sg.e - sg.s + 1) / tot), small = raw.filter(w => w < minW).length;
  const bigSum = raw.filter(w => w >= minW).reduce((a, b) => a + b, 0), k = bigSum ? (bw - small * minW) / bigSum : 1;
  let g = o.title ? `<text class="bl" x="${x0}" y="12">${o.title}</text>` : '', x = x0;
  all.forEach((sg, i) => {
    const w = raw[i] < minW ? minW : raw[i] * k;
    g += `<rect class="sg ${sg.cls}${sg.sel ? ' sel' : ''}" x="${x}" y="${y}" width="${Math.max(1, w - 1)}" height="${bh}" rx="2"/>`;
    if (sg.lab && w > 16) g += `<text class="sl" x="${x + w / 2}" y="${y + 16}" text-anchor="middle">${sg.lab}</text>`;
    else if (sg.lab) g += `<text class="sl" x="${x + w / 2}" y="${y + bh + 11}" text-anchor="middle">${sg.lab}</text>`;
    if (sg.sub && w > 34) g += `<text class="bn" x="${x + 2}" y="${y + bh + 22}">${sg.sub}</text>`;
    x += w;
  });
  g += `<text class="bn" x="${x0}" y="${y + bh + 34}">${o.loLab || ''}</text><text class="bn" x="${x0 + bw}" y="${y + bh + 34}" text-anchor="end">${o.hiLab || ''}</text>`;
  return `<svg class="sn-svg" viewBox="0 0 ${W} ${y + bh + 40}" role="img" aria-label="${escHtml(o.aria || '주소 막대')}">${g}</svg>`;
}

// 토폴로지: 라우터 원 · LAN 상자("호스트 N개") · 라우터 사이 링크. names = 서브넷 이름 보이기
function snTopoSvg(topo, o) {
  o = o || {};
  const R = Object.fromEntries(topo.routers.map(r => [r.id, r]));
  let g = '';
  const tag = (it, x, y) => {
    if (!o.names) return '';
    const c = o.cls && o.cls[it.name] ? ' ' + o.cls[it.name] : '';
    const w = it.name.length * 8 + 12;
    return `<rect class="ntag${c}" x="${x - w / 2}" y="${y - 11}" width="${w}" height="15" rx="7"/><text class="nt" x="${x}" y="${y}" text-anchor="middle">${escHtml(it.name)}</text>`;
  };
  topo.items.forEach(it => {
    const hi = o.hi === it.name;
    if (it.kind === 'link') {
      const a = R[it.a], b = R[it.b];
      g += `<line class="lk${hi ? ' hi' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      if (hi) g += `<line class="lkh" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
    } else {
      const r = R[it.r], bw = 74, bh = 34;
      let x1 = it.x, y1 = it.y;
      if (it.side === 'L') x1 = it.x + bw / 2; else if (it.side === 'R') x1 = it.x - bw / 2; else y1 = it.y - bh / 2;
      g += `<line class="lk lan" x1="${x1}" y1="${y1}" x2="${r.x}" y2="${r.y}"/>`;
    }
  });
  topo.routers.forEach(r => { g += `<circle class="rt" cx="${r.x}" cy="${r.y}" r="15"/><text class="rtl" x="${r.x}" y="${r.y + 4}" text-anchor="middle">${escHtml(r.id)}</text>`; });
  topo.items.forEach(it => {
    const hi = o.hi === it.name;
    if (it.kind === 'link') { g += tag(it, it.x, it.y - 9); return; }
    const bw = 74, bh = 34;
    g += `<rect class="lan${hi ? ' hi' : ''}" x="${it.x - bw / 2}" y="${it.y - bh / 2}" width="${bw}" height="${bh}" rx="9"/>`;
    g += `<text class="lt" x="${it.x}" y="${it.y - 2}" text-anchor="middle">호스트</text><text class="lt b" x="${it.x}" y="${it.y + 11}" text-anchor="middle">${it.h}개</text>`;
    g += tag(it, it.x, it.y - bh / 2 - 6);
  });
  return `<svg class="sn-svg" viewBox="0 -14 ${topo.W} ${topo.H + 14}" role="img" aria-label="네트워크 그림">${g}</svg>`;
}

function snLegend(items) { return `<div class="sn-legend">${items.map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`).join('')}</div>`; }

// ════════════════════════════════════════════════════════
//  계산 칸 문항 (🔁 변환 · 계산 / 📝 실전 세트가 함께 씀) — 정답 · 판정 · 그림을 한 묶음으로
//   item = { kind, cat, q, ins: [{ sub, lab, ans, ok, why, hint, ph, cls }], how, data, fig(pre) }
// ════════════════════════════════════════════════════════
const SN_ITEM_CAT = { mask: '마스크 변환', prefix: '마스크 변환', hosts: '호스트 수', need: '필요 prefix', count: '서브넷 수', kth: 'k번째 서브넷',
  addr: '주소 계산', same: '두 주소의 네트워크', bits: 'Subnet ID 비트', agglist: '수퍼넷팅', lpm: '최장 일치(보충)' };
const SN_CONV_KINDS = ['mask', 'prefix', 'hosts', 'need', 'count', 'kth', 'addr', 'same', 'bits'];

function snMaskWhy(v, n) {
  if (snParsePrefix(v, false) != null) return '점-10진(예: 255.255.255.192)으로 적습니다.';
  const ip = snParseIp(v); if (ip == null) return '형식: 255.255.255.0 처럼 점 네 개.';
  const p = snMaskToPrefix(ip);
  if (p == null) return '1 이 앞에서부터 이어져야 마스크가 됩니다.';
  if (p !== n) return `그건 /${p} 의 마스크입니다 — 1 의 개수(${n})를 옥텟별로 8 · 8 · … 로 나눠 다시 세어 보세요.`;
  return '';
}
function snIpWhy(v, ans, o) {
  const x = snParseIp(v); if (x == null) return '형식: 192.168.1.64 처럼 점 네 개.';
  o = o || {};
  if (o.net != null && x === o.net && x !== ans) return '그건 네트워크 주소입니다.';
  if (o.bc != null && x === o.bc && x !== ans) return '그건 브로드캐스트 주소입니다.';
  if (x === ans + 1 || x === ans - 1) return '1 차이 — 네트워크(+1) · 브로드캐스트(−1) 주소를 빼는지 확인하세요.';
  return '';
}

function snItem(kind, diff, zero) {
  diff = snDiffNorm(diff);
  const lo = SN_PLO[diff];
  if (kind === 'mask') {
    const n = snRp(diff, 1), m = snMask(n);
    return { kind, data: { n }, q: `prefix <b class="m">/${n}</b> 의 서브넷 마스크 (점-10진)`, how: `앞 ${n}비트가 1 → ${snStr(m)} (p.30 · 32)`,
      ins: [{ sub: 'a', ans: snStr(m), ok: v => snParsePrefix(v, false) == null && snParseIp(v) === m, why: v => snMaskWhy(v, n), hint: '앞 n비트가 1. 한 옥텟 안에서 1 이 k개면 128 · 192 · 224 · 240 · 248 · 252 · 254 · 255 (p.32)', ph: '255.255.…', cls: 'w' }],
      fig: pre => snBitsSvg([{ lab: '마스크', dec: snHid(pre + 'a', snStr(m)), val: m }], n, { head: true, nLab: '/' + n, aria: '마스크 비트' }) };
  }
  if (kind === 'prefix') {
    const n = snRp(diff, 1), m = snMask(n);
    return { kind, data: { n }, q: `서브넷 마스크 <b class="m">${snStr(m)}</b> 의 prefix (/n)`, how: `1 의 개수 = ${n} → /${n} (p.30)`,
      ins: [{ sub: 'a', ans: '/' + n, ok: v => snParsePrefix(v, false) === n, why: v => { const p = snParsePrefix(v, false); return p == null ? '/26 처럼 적습니다.' : `1 의 개수를 다시 세어 보세요 (옥텟 255 = 8개).`; }, hint: '마스크를 2진수로 바꿔 앞에서부터 이어진 1 의 개수 (p.30)', ph: '/n', cls: 's' }],
      fig: pre => snBitsSvg([{ lab: '마스크', dec: snStr(m), val: m }], snKnown(pre + 'a') ? n : null, { head: true, nLab: snKnown(pre + 'a') ? '/' + n : '', aria: '마스크 비트' }) };
  }
  if (kind === 'hosts') {
    const n = prRand(Math.max(lo, 8), 30), ip = snNet(snRandIp(), n), h = snHosts(n);
    return { kind, data: { n }, q: `<b class="m">${snCidr(ip, n)}</b> 에서 호스트에 줄 수 있는 주소 수`, how: `호스트 비트 32 − ${n} = ${32 - n} → 2<sup>${32 - n}</sup> − 2 = ${h.toLocaleString()} (p.16 · 34)`,
      ins: [{ sub: 'a', ans: String(h), ok: v => snParseCount(v) === h, why: v => { const x = snParseCount(v); if (x === snSize(n)) return '네트워크 주소 · 브로드캐스트 주소 2개를 빼야 합니다 (p.34).'; if (x === 2 ** n - 2) return 'n 은 네트워크 비트입니다. 호스트 비트 = 32 − n.'; return ''; }, hint: '2^(호스트 비트) − 2 (p.16 · 34)', ph: '개', cls: '' }],
      fig: pre => snBitsSvg([{ lab: '주소', dec: snCidr(ip, n), val: ip }], n, { head: true, nLab: '/' + n, hostBr: `호스트 비트 ${32 - n}개 → 2^${32 - n} − 2 = ${snKnown(pre + 'a') ? h.toLocaleString() : '?'}`, aria: '호스트 비트' }) };
  }
  if (kind === 'need') {
    const e = prRand(2, Math.min(32 - lo, 14)), r = prRand(0, 9), h = r < 3 ? 2 ** e - 2 : r < 5 ? Math.max(1, 2 ** (e - 1) - 1) : prRand(Math.max(1, 2 ** (e - 1) - 1), 2 ** e - 2), n = snNeedPrefix(h);
    return { kind, data: { h }, q: `호스트 <b>${h.toLocaleString()}대</b> 가 들어갈 가장 작은 서브넷의 prefix (/n)`, how: `2<sup>m</sup> − 2 ≥ ${h} 인 가장 작은 m = ${32 - n} → /${n} (p.36)`,
      ins: [{ sub: 'a', ans: '/' + n, ok: v => snParsePrefix(v) === n, why: v => { const p = snParsePrefix(v); if (p == null) return '/26 처럼 적습니다.'; if (p === n + 1) return `/${p} 는 호스트 ${snHosts(p)}대뿐 — ${h} + 2(네트워크 · 브로드캐스트) = ${h + 2} 개가 필요합니다.`; if (p < n) return `/${n} 로도 충분합니다 (필요 이상으로 큼).`; return ''; }, hint: '2^m − 2 ≥ 호스트 수 인 가장 작은 m → /(32 − m) (p.36)', ph: '/n', cls: 's' }],
      fig: pre => { const m = 32 - n, ks = [m - 1, m, m + 1].filter(x => x >= 2 && x <= 30);
        return `<table class="sn-ft"><tr><th>호스트 비트 m</th><th>2^m − 2</th><th>${h}대 담기</th></tr>${ks.map(x => `<tr class="${x === m && snKnown(pre + 'a') ? 'hi' : ''}"><td>${x}</td><td>${(2 ** x - 2).toLocaleString()}</td><td>${2 ** x - 2 >= h ? '가능' : '부족'}</td></tr>`).join('')}</table><div class="sn-note">가장 작은 m 을 고르면 prefix = 32 − m</div>`; } };
  }
  if (kind === 'count') {
    const n0 = prRand(Math.max(lo, 8), 28), b = prRand(zero ? 1 : 2, Math.min(6, 30 - n0)), n1 = n0 + b, net = snNet(snRandIp(), n0), c = 2 ** b - (zero ? 0 : 2);
    return { kind, data: { n0, n1, zero }, q: `<b class="m">${snCidr(net, n0)}</b> 을 <b>/${n1}</b> 로 나눌 때 쓸 수 있는 서브넷 수${zero ? '' : ' <small>(모두 0 · 모두 1 서브넷 안 씀)</small>'}`, how: `Subnet ID 비트 ${n1} − ${n0} = ${b} → 2<sup>${b}</sup>${zero ? '' : ' − 2'} = ${c} (p.34${zero ? '' : ' · 42~43'})`,
      ins: [{ sub: 'a', ans: String(c), ok: v => snParseCount(v) === c, why: v => { const x = snParseCount(v); if (!zero && x === 2 ** b) return '이 문제는 모두 0 · 모두 1 서브넷을 빼는 조건입니다 (p.42~43).'; if (zero && x === 2 ** b - 2) return '이 문제는 모두 0 · 모두 1 서브넷도 씁니다(IP Subnet Zero, p.43).'; if (x === snHosts(n1)) return '그건 서브넷 하나의 호스트 수입니다.'; return ''; }, hint: 'Subnet ID 비트 = 새 prefix − 원래 prefix, 서브넷 수 = 2^비트 (p.34)', ph: '개', cls: '' }],
      fig: pre => snStrip(n0, n1, snKnown(pre + 'a')) };
  }
  if (kind === 'kth') {
    const n0 = prRand(Math.max(lo, 8), 27), b = prRand(2, Math.min(6, 30 - n0)), n1 = n0 + b, base = snNet(snRandIp(), n0);
    const k = prRand(1, 2 ** b - (zero ? 0 : 2)), idx = zero ? k - 1 : k, sz = snSize(n1), net = base + idx * sz;
    const W = snPick([['net', '네트워크 주소', net], ['bc', '브로드캐스트 주소', net + sz - 1], ['first', '첫 호스트 주소', net + 1], ['last', '마지막 호스트 주소', net + sz - 2]]);
    return { kind, data: { base, n0, n1, k, zero, what: W[0] }, q: `<b class="m">${snCidr(base, n0)}</b> 을 <b>/${n1}</b> 로 나눌 때 <b>${k}번째</b> 서브넷의 ${W[1]}${zero ? '' : ' <small>(모두 0 서브넷 안 씀)</small>'}`,
      how: `서브넷 크기 2<sup>${32 - n1}</sup> = ${sz.toLocaleString()}, ${k}번째 = 번호 ${idx}${zero ? '(0부터)' : '(0번은 안 씀)'} → 시작 ${snStr(base)} + ${idx} × ${sz.toLocaleString()} = ${snStr(net)}, 끝 ${snStr(net + sz - 1)}`,
      ins: [{ sub: 'a', ans: snStr(W[2]), ok: v => snParseIp(v) === W[2], why: v => { const x = snParseIp(v); if (x == null) return '형식: 점 네 개.'; if (x === W[2] - sz || x === W[2] + sz) return zero ? '서브넷 번호가 하나 어긋났습니다 — 첫 번째 = 0번(모두 0 서브넷).' : '이 문제는 0번(모두 0 서브넷)을 안 쓰므로 첫 번째 = 1번입니다.'; return snIpWhy(v, W[2], { net, bc: net + sz - 1 }); }, hint: '시작 + (번호 × 서브넷 크기), 크기 = 2^(32 − 새 prefix)', ph: '주소', cls: 'w' }],
      fig: pre => snSubBar({ base, n0, n1, zero, rows: [idx], known: snKnown(pre + 'a'), hi: idx }) };
  }
  if (kind === 'addr') {
    const n = snRp(diff, 8), ip = snRandIp(), net = snNet(ip, n), bc = snBc(ip, n);
    const W = snPick([['net', '네트워크 주소', net], ['bc', '브로드캐스트 주소', bc], ['first', '첫 호스트 주소', net + 1], ['last', '마지막 호스트 주소', bc - 1]]);
    const giv = prRand(0, 9) < 6 ? `<b class="m">${snCidr(ip, n)}</b>` : `IP <b class="m">${snStr(ip)}</b> · 마스크 <b class="m">${snStr(snMask(n))}</b>`;
    return { kind, data: { ip, n, what: W[0] }, q: `${giv} 의 ${W[1]}`, how: `네트워크 = IP AND 마스크 = ${snStr(net)}, 브로드캐스트 = 호스트 비트 모두 1 = ${snStr(bc)} (p.18)`,
      ins: [{ sub: 'a', ans: snStr(W[2]), ok: v => snParseIp(v) === W[2], why: v => snIpWhy(v, W[2], { net, bc }), hint: '네트워크 = 호스트 비트 모두 0, 브로드캐스트 = 모두 1, 호스트는 그 사이 (p.18)', ph: '주소', cls: 'w' }],
      fig: pre => snBitsSvg([{ lab: 'IP', dec: snStr(ip), val: ip }, { lab: W[1].replace(' 주소', ''), dec: snHid(pre + 'a', snStr(W[2])), val: W[2], show: snKnown(pre + 'a') ? 'all' : 'net', sel: true }], n, { head: true, nLab: '/' + n, aria: '주소 비트' }) };
  }
  if (kind === 'same') {
    const n = snRp(diff, 8), ip1 = snRandIp(), net = snNet(ip1, n), same = prRand(0, 1) === 1;
    let ip2; do { ip2 = same ? snRandIn(net, n) : snRandIn((net ^ snSize(n)) >>> 0, n); } while (ip2 === ip1);
    const n1 = snNet(ip1, n), n2 = snNet(ip2, n);
    return { kind, data: { ip1, ip2, n }, q: `마스크 <b class="m">/${n}</b> 에서 <b class="m">${snStr(ip1)}</b> 와 <b class="m">${snStr(ip2)}</b> 의 네트워크 주소를 각각 쓰세요 <small>(같으면 같은 서브넷)</small>`,
      how: `${snStr(ip1)} → ${snStr(n1)}, ${snStr(ip2)} → ${snStr(n2)} — 앞 ${n}비트가 ${same ? '같음 → 같은 서브넷' : '다름 → 다른 서브넷'}`,
      ins: [{ sub: 'a', lab: '첫 주소', ans: snStr(n1), ok: v => snParseIp(v) === n1, why: v => snIpWhy(v, n1), hint: 'IP AND 마스크', ph: '첫째', cls: 'w' },
        { sub: 'b', lab: '둘째 주소', ans: snStr(n2), ok: v => snParseIp(v) === n2, why: v => snIpWhy(v, n2), hint: 'IP AND 마스크', ph: '둘째', cls: 'w' }],
      fig: pre => snBitsSvg([{ lab: '주소 1', dec: snStr(ip1), val: ip1 }, { lab: '주소 2', dec: snStr(ip2), val: ip2 }, { lab: '네트워크 1', dec: snHid(pre + 'a', snStr(n1)), val: n1, show: snKnown(pre + 'a') ? 'all' : 'net' }, { lab: '네트워크 2', dec: snHid(pre + 'b', snStr(n2)), val: n2, show: snKnown(pre + 'b') ? 'all' : 'net' }], n, { head: true, nLab: '/' + n, aria: '두 주소 비트' }) };
  }
  if (kind === 'bits') {
    const cls = diff === 'hard' ? snPick(['A', 'B', 'C']) : diff === 'easy' ? 'C' : snPick(['B', 'C']), n0 = snClassPrefix(cls);
    const maxB = Math.min(cls === 'C' ? 6 : 12, 30 - n0), b = prRand(1, maxB), c = prRand(2 ** (b - 1) + 1, 2 ** b), h = 2 ** (32 - n0 - b) - 2;
    return { kind, data: { cls, c }, q: `클래스 <b>${cls}</b> 네트워크를 서브넷 <b>${c}개</b>로 나눌 때 Subnet ID 비트 수와 서브넷당 호스트 수 <small>(p.37 꼴)</small>`,
      how: `2<sup>n</sup> ≥ ${c} 인 가장 작은 n = ${b}, 호스트 비트 32 − ${n0} − ${b} = ${32 - n0 - b} → 2<sup>${32 - n0 - b}</sup> − 2 = ${h.toLocaleString()} (p.34 · 37)`,
      ins: [{ sub: 'a', lab: 'Subnet ID 비트', ans: String(b), ok: v => snParseCount(v) === b, why: v => { const x = snParseCount(v); if (x === b + 1) return `2^${b} = ${2 ** b} ≥ ${c} 이면 충분합니다.`; if (x === b - 1) return `2^${b - 1} = ${2 ** (b - 1)} < ${c} — 모자랍니다.`; return ''; }, hint: '2^n ≥ 서브넷 수 인 가장 작은 n (p.34)', ph: '비트', cls: 's' },
        { sub: 'b', lab: '서브넷당 호스트', ans: String(h), ok: v => snParseCount(v) === h, why: v => { const x = snParseCount(v); if (x === h + 2) return '2개(네트워크 · 브로드캐스트)를 빼야 합니다.'; return `클래스 ${cls} 기본 네트워크 비트 ${n0}, 호스트 비트 = 32 − ${n0} − Subnet ID 비트.`; }, hint: '2^m − 2, m = 32 − 네트워크 비트 − Subnet ID 비트', ph: '대', cls: '' }],
      fig: pre => snStrip(n0, n0 + b, snKnown(pre + 'a'), `클래스 ${cls} 기본 /${n0}`) };
  }
  if (kind === 'agglist') {
    const A = snGenAgg(diff === 'hard' ? 'mid' : 'easy'), ans = A.ans.map(b => snCidr(b.ip, b.n)), key = ans.slice().sort().join(',');
    return { kind, data: { blocks: A.blocks, ans: A.ans }, q: `다음 블록을 수퍼넷팅한 뒤의 <b>모든</b> 네트워크 주소/prefix (쉼표로 구분)<br>${A.blocks.map(b => `<span class="sn-chip">${snCidr(b.ip, b.n)}</span>`).join('')}`,
      how: `가장 낮은 주소부터 규칙 ③ 을 만족하는 가장 큰 2<sup>n</sup> 개씩 → ${ans.join(' + ')} (p.72 · 87~88)`,
      ins: [{ sub: 'a', ans: ans.join(', '), ok: v => { const L = snParseList(v); return !!L && L.map(x => snCidr(snNet(x.ip, x.n) === x.ip ? x.ip : -1, x.n)).sort().join(',') === key; },
        why: v => { const L = snParseList(v); if (!L) return '192.168.4.0/22, 192.168.8.0/23 처럼 a.b.c.d/n 을 쉼표로.'; if (L.length < ans.length) return `블록이 ${ans.length}개 나와야 합니다 — 하나로 묶을 수 없는 부분이 있는지(규칙 ①②③) 확인하세요.`; if (L.length > ans.length) return '더 크게 묶을 수 있는 블록이 있습니다.'; return '블록 경계(규칙 ③: 가장 낮은 주소의 마지막 숫자가 개수로 나눠짐)를 확인하세요.'; },
        hint: '묶음마다 가장 낮은 주소부터 규칙 ①②③ 을 만족하는 가장 큰 2^n 개 (p.72)', ph: 'a.b.c.d/n, …', cls: 'xl' }],
      fig: pre => { const C = snCollapse(A.blocks); return C.runs.map((r, ri) => snAggRunSvg(r, ri, A.blocks, C.out, { show: snKnown(pre + 'a') ? 99 : 0 })).join(''); } };
  }
  if (kind === 'lpm') {
    const C = snGenLpm(diff), ip = snPick(C.dests), best = snLpm(C.table, ip), ans = C.table[best].ifc;
    return { kind, data: { table: C.table, ip }, q: `포워딩 테이블에서 목적지 <b class="m">${snStr(ip)}</b> 가 나갈 인터페이스 <small>(보충 · 슬라이드 밖)</small>${snLpmTableHtml(C.table)}`,
      how: `일치하는 줄 중 prefix 가 가장 긴 줄 → 인터페이스 ${ans}`,
      ins: [{ sub: 'a', ans: String(ans), ok: v => snParseCount(v) === ans, why: () => '일치하는 줄이 여럿이면 prefix 가 가장 긴 줄, 하나도 없으면 default.', hint: '목적지 주소의 앞 n비트가 줄의 prefix 와 같은 줄 중 n 이 가장 큰 줄', ph: '번호', cls: 's' }],
      fig: pre => snLpmSvg(C.table, ip, snKnown(pre + 'a')) };
  }
  return snItem('mask', diff, zero);
}

// Network ID | Subnet ID | Host ID 띠 (p.27 · 28)
function snStrip(n0, n1, known, lab) {
  const W = 436, x0 = 8, bw = W - 16, sc = bw / 32, y = 18;
  const seg = (a, b, cls, t) => b > a ? `<rect class="sg ${cls}" x="${x0 + a * sc}" y="${y}" width="${(b - a) * sc - 1}" height="24" rx="2"/><text class="sl" x="${x0 + (a + b) / 2 * sc}" y="${y + 16}" text-anchor="middle">${(b - a) * sc < t.length * 6.5 ? b - a : t}</text>` : '';
  const g = `<text class="bl" x="${x0}" y="12">${lab || '원래 /' + n0} → 새 prefix ${known ? '/' + n1 : '?'}</text>` + seg(0, n0, 'given', `Network ID ${n0}`) +
    (known ? seg(n0, n1, 'ok', `Subnet ${n1 - n0}`) + seg(n1, 32, 'free', `Host ${32 - n1}`) : seg(n0, 32, 'free', `Subnet ? | Host ?`));
  return `<svg class="sn-svg" viewBox="0 0 ${W} ${y + 32}" role="img" aria-label="Network · Subnet · Host ID 띠">${g}</svg>`;
}
// 서브넷 막대 (고정 길이): rows = 표에 나온 서브넷 번호
function snSubBar(o) {
  const tot = 2 ** (o.n1 - o.n0), sz = snSize(o.n1), segs = [];
  const show = tot <= 16 ? [...Array(tot).keys()] : [...new Set([0, 1, tot - 2, tot - 1].concat(o.rows))].sort((a, b) => a - b);
  show.forEach(i => {
    const off = !o.zero && (i === 0 || i === tot - 1), ask = o.rows.includes(i);
    segs.push({ s: o.base + i * sz, e: o.base + (i + 1) * sz - 1, cls: off ? 'off' : ask ? (o.known ? 'ok' : 'ask') : 'blk', lab: off ? '×' : String(i), sel: o.hi === i });
  });
  return snBar({ lo: o.base, hi: o.base + snSize(o.n0) - 1, segs, title: `${snCidr(o.base, o.n0)} 를 /${o.n1} ${tot}개로 (칸 숫자 = 서브넷 번호, 0부터)${tot > 16 ? ' · 일부만 그림' : ''}`, loLab: snStr(o.base), hiLab: snStr(o.base + snSize(o.n0) - 1), aria: '서브넷 막대' })
    + snLegend([['ask', '묻는 서브넷'], ['blk', '다른 서브넷'], ...(o.zero ? [] : [['off', '안 쓰는 서브넷(p.42~43)']])]);
}
function snLpmTableHtml(table) {
  return `<table class="sn-mini"><tr><th>목적지 주소 범위</th><th>인터페이스</th></tr>${table.map(r => `<tr><td class="m">${r.def ? '그 외 (default)' : snCidr(r.ip, r.n)}</td><td><b>${r.ifc}</b></td></tr>`).join('')}</table>`;
}
function snLpmSvg(table, ip, known) {
  const best = snLpm(table, ip);
  const rows = [{ lab: '목적지', dec: snStr(ip), val: ip }].concat(table.filter(r => !r.def).map(r => {
    const m = snNet(ip, r.n) === snNet(r.ip, r.n), isBest = known && table.indexOf(r) === best;
    return { lab: `→ ${r.ifc}${m ? (isBest ? ' ★' : ' ✓') : ''}`, dec: snCidr(r.ip, r.n), val: r.ip, pn: r.n, star: true, sel: isBest, hit: m ? r.n : 0 };
  }));
  return snBitsSvg(rows, null, { head: true, aria: '최장 일치 비트' }) + `<div class="sn-note">✓ = 앞 n비트가 목적지와 같은 줄, ★ = 그중 가장 긴 줄${known ? '' : ' (풀면 보임)'} · 없으면 default(${table[table.length - 1].ifc})</div>`;
}

// 수퍼넷 묶음 하나를 칸 막대로: 위 = 답 블록(풀이), 가운데 = 주어진 블록, 아래 눈금 = 2 · 4 · 8 … 경계, 맨 아래 = 적은 블록
function snAggRunSvg(r, ri, blocks, out, o) {
  o = o || {};
  const W = 436, x0 = 10, unit = r.unit, cells = (r.e - r.s + 1) / unit, cw = Math.min(90, (W - 20) / cells), base = r.s / unit;
  const oi = Math.min(3, Math.floor((r.unitN - 1) / 8)), cx = j => x0 + j * cw;
  const yA = 30, yG = 54, yT = yG + 26;
  let g = `<text class="bl" x="${x0}" y="11">묶음 ${ri + 1}: ${snStr(r.s)} ~ ${snStr(r.e)} · 한 칸 = /${r.unitN} (${cells}칸, 칸 숫자 = ${oi + 1}번째 옥텟)</text>`;
  blocks.forEach(b => {
    const s = snNet(b.ip, b.n); if (s < r.s || s > r.e) return;
    const j = (s - r.s) / unit, w = snSize(b.n) / unit;
    g += `<rect class="sg given" x="${cx(j)}" y="${yG}" width="${w * cw - 1.5}" height="20" rx="2"/><text class="sl" x="${cx(j) + w * cw / 2}" y="${yG + 14}" text-anchor="middle">${snOct(s, oi)}${b.n !== r.unitN ? '/' + b.n : ''}</text>`;
  });
  for (let j = 0; j <= cells; j++) {
    const a = base + j; let lv = 0; while (lv < 4 && a % 2 ** (lv + 1) === 0) lv++;
    g += `<line class="tk" x1="${cx(j)}" y1="${yT}" x2="${cx(j)}" y2="${yT + 3 + lv * 3.5}"/>`;
  }
  out.filter(b => b.run === ri).forEach((b, k) => {
    const gi = out.indexOf(b); if (o.show == null || gi >= o.show) return;
    const j = b.start - base, xa = cx(j) + 1, xe = cx(j + b.cnt) - 2, cur = o.cur === gi;
    g += `<path class="br${cur ? ' cur' : ' ans'}" d="M${xa},${yA + 16} v-7 H${xe} v7"/><text class="bn${cur ? ' cur' : ''}" x="${(xa + xe) / 2}" y="${yA + 4}" text-anchor="middle">${(xe - xa) > 70 ? snCidr(b.ip, b.n) : '/' + b.n}</text>`;
  });
  (o.user || []).forEach(u => {
    if (u.e < r.s || u.s > r.e) return;
    const j0 = Math.max(0, (u.s - r.s) / unit), j1 = Math.min(cells, (u.e + 1 - r.s) / unit), y = yT + 22;
    g += `<path class="br ${u.ok ? 'uok' : 'ung'}" d="M${cx(j0) + 1},${y - 6} v6 H${cx(j1) - 2} v-6"/><text class="bn ${u.ok ? 'uok' : 'ung'}" x="${(cx(j0) + cx(j1)) / 2}" y="${y + 11}" text-anchor="middle">${u.lab}</text>`;
  });
  const H = yT + (o.user && o.user.length ? 40 : 22);
  return `<svg class="sn-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="수퍼넷 묶음 ${ri + 1} 막대">${g}</svg>`;
}

// ════════════════════════════════════════════════════════
//  탭(모드): { title, figName, presets, make(ex) → { c, F, steps, tag }, given(), table(), fig(), grade?(S), stepAfterReveal? }
//   칸 f = { k, r, lab, ans, ok(v), why(v), hint, how, cls, ph }
// ════════════════════════════════════════════════════════
const SN_MODES = {};

// ── 🔍 주소 분석 (p.18 · 20~21 · 30) ──
SN_MODES.addr = {
  title: '🔍 주소 분석', figName: '32비트 · 마스크 AND',
  presets: SN_ADDR_EX.map(([, nm], i) => ['a' + i, '📘 ' + nm]),
  make(ex) {
    let c;
    if (ex) { const [ip, nm] = SN_ADDR_EX[+ex.slice(1)], x = snParseIp(ip); c = { ip: x, n: snClassPrefix(snClass(x)), giv: 'class', tag: '수업 ' + nm + ' (클래스 기본 마스크)' }; }
    else if (SN.opt.addrGiven === 'class') { let x; do { x = snRandIp(); } while (!'ABC'.includes(snClass(x)) || (x >>> 24) === 127); c = { ip: x, n: snClassPrefix(snClass(x)), giv: 'class' }; }
    else { const n = snRp(SN.opt.diff, 8); c = { ip: snRandIp(), n, giv: prRand(0, 9) < 6 ? 'cidr' : 'mask' }; }
    const { ip, n } = c, m = snMask(n), net = snNet(ip, n), bc = snBc(ip, n), F = [];
    const ipF = (k, r, lab, x, hint, o) => F.push({ k, r, lab, ans: snStr(x), ok: v => snParseIp(v) === x, why: v => snIpWhy(v, x, o), hint, cls: 'w', ph: '주소' });
    if (c.giv === 'class') {
      const cl = snClass(ip), f = ip >>> 24;
      F.push({ k: 'cls', r: 0, lab: '클래스', ans: cl, ok: v => String(v).trim().toUpperCase().replace(/클래스|CLASS/g, '').trim() === cl, why: () => `첫 바이트 ${f} = ${f.toString(2).padStart(8, '0')} — 0 으로 시작 A(0~127), 10 B(128~191), 110 C(192~223) (p.15)`, hint: '첫 바이트 값 범위 (p.14~15)', cls: 's', ph: 'A/B/C' });
      F.push({ k: 'mask', r: 1, lab: '서브넷 마스크(기본)', ans: snStr(m), ok: v => snParsePrefix(v, false) == null && snParseIp(v) === m, why: v => snMaskWhy(v, n), hint: '클래스 A /8 · B /16 · C /24 (p.16)', cls: 'w', ph: '255.…' });
      ipF('net', 2, '네트워크 주소', net, 'Host ID 모두 0 (p.18)', { bc });
      const hp = [1, 2, 3].filter(i => i >= n / 8).map(i => snOct(ip, i)), hans = '.' + hp.join('.');
      F.push({ k: 'hid', r: 3, lab: '호스트 주소(Host ID 부분)', ans: hans, ok: v => { const t = String(v).replace(/\s/g, '').replace(/^\./, '').split('.'); if (t.length === 4) return t.slice(0, n / 8).every(x => x === '0') && t.slice(n / 8).join('.') === hp.join('.'); return t.join('.') === hp.join('.'); },
        why: () => `Network ID 가 앞 ${n / 8}바이트이므로 나머지 ${4 - n / 8}바이트가 호스트 부분 (p.21 표기: .${hp.join('.')})`, hint: 'p.21 처럼 호스트 부분만 .156 / .199.251 꼴로', cls: '', ph: '.x' });
      ipF('bc', 4, '브로드캐스트 주소', bc, 'Host ID 모두 1 (p.18 Directed Broadcast)', { net });
    } else {
      if (c.giv === 'cidr') F.push({ k: 'mask', r: 0, lab: '서브넷 마스크', ans: snStr(m), ok: v => snParsePrefix(v, false) == null && snParseIp(v) === m, why: v => snMaskWhy(v, n), hint: '앞 n비트가 1 (p.30 · 32)', cls: 'w', ph: '255.…' });
      else F.push({ k: 'pre', r: 0, lab: 'prefix', ans: '/' + n, ok: v => snParsePrefix(v, false) === n, why: () => '마스크의 1 개수를 다시 세어 보세요 (p.30).', hint: '마스크 1 의 개수 (p.30)', cls: 's', ph: '/n' });
      ipF('net', 1, '네트워크 주소', net, 'IP AND 마스크 = 호스트 비트 모두 0 (p.18)', { bc });
      ipF('bc', 2, '브로드캐스트 주소', bc, '호스트 비트 모두 1 (p.18)', { net });
      ipF('first', 3, '첫 호스트', net + 1, '네트워크 + 1', { net, bc });
      ipF('last', 4, '마지막 호스트', bc - 1, '브로드캐스트 − 1', { net, bc });
      F.push({ k: 'hosts', r: 5, lab: '호스트 수', ans: String(snHosts(n)), ok: v => snParseCount(v) === snHosts(n), why: v => snParseCount(v) === snSize(n) ? '네트워크 · 브로드캐스트 2개를 빼야 합니다 (p.16 · 34).' : '', hint: '2^(32 − n) − 2 (p.16)', cls: '', ph: '개' });
    }
    const steps = c.giv === 'class'
      ? [{ lab: '첫 바이트 → 클래스', how: `첫 바이트 ${ip >>> 24} → 클래스 ${snClass(ip)} (p.15)` }, { lab: '기본 마스크', how: `클래스 ${snClass(ip)} → /${n} = ${snStr(m)} (p.16)` },
        { lab: '네트워크 주소', how: `Host ID 를 모두 0 → ${snStr(net)}` }, { lab: '호스트 부분', how: `Network ID 다음 바이트들 → ${F[3].ans}` }, { lab: '브로드캐스트', how: `Host ID 를 모두 1 → ${snStr(bc)}` }]
      : [{ lab: '마스크', how: `/${n} = 앞 ${n}비트 1 → ${snStr(m)}` }, { lab: 'AND → 네트워크', how: `IP AND 마스크 → ${snStr(net)}` }, { lab: '호스트 비트 1 → 브로드캐스트', how: `호스트 비트 ${32 - n}개를 모두 1 → ${snStr(bc)}` },
        { lab: '첫 · 마지막 호스트', how: `${snStr(net + 1)} ~ ${snStr(bc - 1)}` }, { lab: '호스트 수', how: `2<sup>${32 - n}</sup> − 2 = ${snHosts(n).toLocaleString()}` }];
    F.forEach(f => { f.how = steps[Math.min(f.r, steps.length - 1)].how; });
    return { c, F, steps, tag: c.tag || '' };
  },
  given() {
    const { c } = SN.st;
    const g = c.giv === 'cidr' ? `<b class="m">${snCidr(c.ip, c.n)}</b>` : c.giv === 'mask' ? `IP <b class="m">${snStr(c.ip)}</b> · 서브넷 마스크 <b class="m">${snStr(snMask(c.n))}</b>` : `IP <b class="m">${snStr(c.ip)}</b> — 클래스 기본 마스크로 (p.20~21 표)`;
    return `<div class="sn-given">${g}<br>주소는 점-10진(예: 192.168.1.64), 개수는 숫자로 적습니다.</div>`;
  },
  table() {
    return `<table class="sn-t two"><tbody>${SN.st.F.map(f => `<tr data-r="${f.r}"><th>${escHtml(f.lab)}</th><td>${snInput(f.k, f.cls)}</td></tr>`).join('')}</tbody></table>`;
  },
  fig() {
    const S = SN.st, { c } = S, { ip, n } = c, m = snMask(n), net = snNet(ip, n), bc = snBc(ip, n), f = S.focus && snField(S.focus);
    const r = f ? f.r : (S.revealed ? S.step - 1 : -1), cls = c.giv === 'class';
    const nKnown = !cls || snKnown('cls') || snKnown('mask');
    const selRow = cls ? { 0: 0, 1: 1, 2: 2, 3: 2, 4: 3 }[r] : { 0: 1, 1: 2, 2: 3, 3: 2, 4: 3 }[r];
    const rows = [{ lab: 'IP', dec: snStr(ip), val: ip, sel: selRow === 0 },
      { lab: '마스크', dec: c.giv === 'mask' ? snStr(m) : snHid('mask', snStr(m)), val: m, show: nKnown ? 'all' : 'none', sel: selRow === 1 },
      { lab: 'AND → 네트워크', dec: snHid('net', snStr(net)), val: net, show: snKnown('net') ? 'all' : nKnown ? 'net' : 'none', sel: selRow === 2 },
      { lab: '브로드캐스트', dec: snHid('bc', snStr(bc)), val: bc, show: snKnown('bc') ? 'all' : nKnown ? 'net' : 'none', sel: selRow === 3 }];
    let h = snBitsSvg(rows, nKnown ? n : null, { head: true, nLab: nKnown ? (c.giv === 'mask' && !snKnown('pre') ? '/?' : '/' + n) : '', hostBr: nKnown && !cls ? `호스트 비트 ${32 - n}개 → 주소 2^${32 - n}개, 호스트 ${snKnown('hosts') ? snHosts(n).toLocaleString() : '?'}대` : '', aria: '주소 분석 비트 그림' });
    if (cls) h += `<div class="sn-note">첫 바이트 <b class="m">${(ip >>> 24).toString(2).padStart(8, '0')}</b> — 0… A · 10… B · 110… C (p.15). ${nKnown ? `→ 클래스 ${snClass(ip)} 기본 /${n}` : ''}</div>`;
    else if (n % 8) {
      const k = Math.floor(n / 8), mo = snOct(m, k), step = 256 - mo, v = snOct(ip, k), s = Math.floor(v / step) * step;
      const stepKnown = c.giv === 'mask' || snKnown('mask') || S.revealed;
      h += snOctLine({ title: `${k + 1}번째 옥텟: 블록 크기 = 256 − 마스크 값${stepKnown ? ` = 256 − ${mo} = ${step}` : ''}`, step, s: stepKnown ? s : null, v, sLab: snKnown('net') ? String(s) : '?', eLab: snKnown('bc') ? String(s + step - 1) : '?' });
    } else h += `<div class="sn-note">/${n} 는 옥텟 경계 — 앞 ${n / 8}옥텟은 그대로, 나머지는 0(네트워크) · 255(브로드캐스트).</div>`;
    return h + snLegend([['cn', '네트워크 비트'], ['ch', '호스트 비트']]);
  },
};

// ── 🔁 변환 · 계산 표 / 📝 실전 세트 (같은 문항 엔진) ──
function snItemsMake(kinds, cnt, opt) {
  const items = [];
  let last = null;
  for (let j = 0; j < cnt; j++) {
    let k; do { k = snPick(kinds); } while (k === last && kinds.length > 1);
    let it, t = 0;
    do { it = snItem(k, opt.diff, opt.zero); } while (items.some(x => x.q === it.q) && ++t < 20);
    last = k; items.push(it);
  }
  const F = [], steps = [];
  items.forEach((it, j) => {
    it.cat = SN_ITEM_CAT[it.kind];
    it.ins.forEach(x => F.push({ k: `i${j}_${x.sub}`, r: j, lab: `${j + 1}번 ${x.lab || it.cat}`, ans: x.ans, ok: x.ok, why: x.why, hint: x.hint, how: it.how, cls: x.cls, ph: x.ph }));
    steps.push({ lab: `${j + 1}번 · ${it.cat}`, how: it.how });
  });
  return { c: { items }, F, steps, tag: '' };
}
function snItemsTable() {
  const { c } = SN.st;
  return `<table class="sn-t items"><thead><tr><th>#</th><th>문제</th><th>답</th></tr></thead><tbody>${c.items.map((it, j) => `<tr data-r="${j}"><td class="g no" data-h="#">${j + 1}</td><td class="ev" data-h="${j + 1}번 · ${it.cat}">${it.q}</td><td class="ans" data-h="답">${it.ins.map(x => (it.ins.length > 1 ? `<span class="sn-sub">${x.lab}</span>` : '') + snInput(`i${j}_${x.sub}`, x.cls)).join('')}</td></tr>`).join('')}</tbody></table>`;
}
function snItemsFig() {
  const S = SN.st, j = Math.max(0, Math.min(S.c.items.length - 1, snSel() != null ? snSel() : S.step - 1)), it = S.c.items[j];
  return `<div class="sn-figcap" aria-hidden="true">${j + 1}번 · ${it.cat}</div>${it.fig(`i${j}_`)}`;
}
SN_MODES.conv = {
  title: '🔁 변환 · 계산 표', figName: '고른 줄의 비트 · 블록', presets: [],
  make() { return snItemsMake(SN_CONV_KINDS, SN.opt.convN, SN.opt); },
  given() { return `<div class="sn-given">마스크 ↔ prefix, 호스트 수, 필요한 prefix, 서브넷 수, k번째 서브넷, 주소 계산을 한 표로. 칸을 누르면 오른쪽에 그 줄의 그림이 나옵니다.</div>`; },
  table: snItemsTable, fig: snItemsFig,
};
SN_MODES.exam = {
  title: '📝 실전 세트', figName: '고른 문제의 그림', presets: [],
  make() { return snItemsMake(SN_CONV_KINDS.concat(['agglist', 'agglist']).concat(SN.opt.lpm ? ['lpm'] : []), SN.opt.examN, SN.opt); },
  given() { return `<div class="sn-given">계산 · 수퍼넷팅${SN.opt.lpm ? ' · 최장 일치(보충)' : ''} 문제 ${SN.opt.examN}개. 다 적고 채점하세요 (Enter = 다음 빈칸).</div>`; },
  table: snItemsTable, fig: snItemsFig,
};

// ── ✂️ 고정 길이 서브넷팅 (p.33~41 · 42~43) ──
SN_MODES.flsm = {
  title: '✂️ 고정 길이 서브넷팅', figName: 'Subnet ID · 서브넷 막대',
  presets: [['p38', '📘 p.38~39 서브넷 4개'], ['p40', '📘 p.40~41 호스트 100']],
  make(ex) {
    const c = ex ? Object.assign({}, SN_FLSM_EX[ex]) : snGenFlsm(SN.opt.diff, SN.opt.zero);
    c.n1 = snFlsmPrefix(c);
    const sz = snSize(c.n1), cnt = snFlCount(c), b = c.n1 - c.n0, F = [];
    const why1 = c.type === 'cnt' ? `서브넷 ${c.need}개 → 2<sup>n</sup>${c.zero ? '' : ' − 2'} ≥ ${c.need} 인 가장 작은 n = ${b} (기준 1, p.34)` : `호스트 ${c.need}대 → 2<sup>m</sup> − 2 ≥ ${c.need} 인 가장 작은 m = ${32 - c.n1} (기준 2, p.36)`;
    const how0 = `${why1} → /${c.n0} + ${b} = /${c.n1}, 마스크 ${snStr(snMask(c.n1))}`;
    F.push({ k: 'n1', r: 0, lab: '새 prefix', ans: '/' + c.n1, ok: v => snParsePrefix(v, false) === c.n1, why: v => { const p = snParsePrefix(v, false); if (p == null) return '/26 처럼.'; if (c.type === 'host' && p === c.n1 + 1) return `/${p} 는 호스트 ${snHosts(p)}대뿐 (−2 를 잊지 않았는지).`; if (c.type === 'cnt' && !c.zero && p === c.n0 + snNeedBits(c.need)) return '모두 0 · 모두 1 서브넷을 빼면 2개가 모자랍니다 (p.42~43).'; return ''; }, hint: c.type === 'cnt' ? '기준 1: 2^n ≥ 서브넷 수 (p.34)' : '기준 2: 2^m − 2 ≥ 호스트 수 (p.36)', how: how0, cls: 's', ph: '/n' });
    F.push({ k: 'mask', r: 0, lab: '서브넷 마스크', ans: snStr(snMask(c.n1)), ok: v => snParsePrefix(v, false) == null && snParseIp(v) === snMask(c.n1), why: v => snMaskWhy(v, c.n1), hint: '새 prefix 만큼 1 (p.32)', how: how0, cls: 'w', ph: '255.…' });
    F.push({ k: 'cnt', r: 1, lab: '쓸 수 있는 서브넷 수', ans: String(cnt), ok: v => snParseCount(v) === cnt, why: v => snParseCount(v) === 2 ** b && !c.zero ? '모두 0 · 모두 1 서브넷을 빼는 조건입니다.' : '', hint: '2^(Subnet ID 비트)', how: `2<sup>${b}</sup>${c.zero ? '' : ' − 2'} = ${cnt}`, cls: '', ph: '개' });
    F.push({ k: 'hosts', r: 1, lab: '서브넷당 호스트 수', ans: String(snHosts(c.n1)), ok: v => snParseCount(v) === snHosts(c.n1), why: v => snParseCount(v) === sz ? '2개(네트워크 · 브로드캐스트)를 뺍니다.' : '', hint: '2^(호스트 비트) − 2', how: `2<sup>${32 - c.n1}</sup> − 2 = ${snHosts(c.n1).toLocaleString()}`, cls: '', ph: '개' });
    const steps = [{ lab: 'Subnet ID 비트 · 새 prefix', how: how0 }, { lab: '서브넷 수 · 호스트 수', how: `서브넷 2<sup>${b}</sup>${c.zero ? '' : ' − 2'} = ${cnt}개, 크기 ${sz.toLocaleString()} → 호스트 ${snHosts(c.n1).toLocaleString()}대` }];
    c.rows.forEach((idx, j) => {
      const net = c.base + idx * sz, ord = c.zero ? idx + 1 : idx, how = `${ord}번째 = 서브넷 번호 ${idx}: ${snStr(c.base)} + ${idx} × ${sz.toLocaleString()} = ${snStr(net)} ~ ${snStr(net + sz - 1)}`;
      [['net', '네트워크', net], ['first', '첫 호스트', net + 1], ['last', '마지막 호스트', net + sz - 2], ['bc', '브로드캐스트', net + sz - 1]].forEach(([k, l, x]) =>
        F.push({ k: `s${idx}_${k}`, r: 2 + j, lab: `${ord}번째 ${l}`, ans: snStr(x), ok: v => snParseIp(v) === x, why: v => { const y = snParseIp(v); if (y != null && (y === x - sz || y === x + sz)) return c.zero ? '번호가 하나 어긋났습니다 — 첫 번째 = 0번 서브넷.' : '0번(모두 0)을 안 쓰므로 첫 번째 = 1번 서브넷.'; return snIpWhy(v, x, { net, bc: net + sz - 1 }); }, hint: `서브넷마다 ${sz.toLocaleString()}씩 증가`, how, cls: 'w', ph: '' }));
      steps.push({ lab: `${ord}번째 서브넷`, how });
    });
    return { c, F, steps, tag: c.tag || '' };
  },
  given() {
    const { c } = SN.st;
    const task = c.type === 'cnt' ? `서브넷이 <b>${c.need}개</b> 필요합니다 (기준 1: 가장 적은 비트만 빌림).` : `서브넷마다 호스트 <b>${c.need.toLocaleString()}대</b> (기준 2: 서브넷 수가 가장 많게).`;
    return `<div class="sn-given">블록 <b class="m">${snCidr(c.base, c.n0)}</b> 을 같은 크기로 나눕니다. ${task}${c.zero ? '' : ' <b>모두 0 · 모두 1 서브넷은 쓰지 않습니다</b>(p.42~43).'}</div>`;
  },
  table() {
    const { c } = SN.st, ord = idx => (c.zero ? idx + 1 : idx) + '번째';
    return `<table class="sn-t two"><tbody>${SN.st.F.slice(0, 4).map(f => `<tr data-r="${f.r}"><th>${escHtml(f.lab)}</th><td>${snInput(f.k, f.cls)}</td></tr>`).join('')}</tbody></table>
      <div class="sn-lbl">서브넷 표 (p.39 · 41 결과 요약 꼴)</div>
      <table class="sn-t"><thead><tr><th></th><th>네트워크 주소</th><th>첫 호스트</th><th>마지막 호스트</th><th>브로드캐스트</th></tr></thead><tbody>
      ${c.rows.map((idx, j) => `<tr data-r="${2 + j}"><td class="g" data-h="서브넷">${ord(idx)}</td>${['net', 'first', 'last', 'bc'].map(k => `<td data-h="${{ net: '네트워크', first: '첫 호스트', last: '마지막 호스트', bc: '브로드캐스트' }[k]}">${snInput(`s${idx}_${k}`, 'w')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  },
  fig() {
    const S = SN.st, { c } = S, f = S.focus && snField(S.focus), r = f ? f.r : snSel() != null ? snSel() : S.step - 1;
    const hiIdx = r >= 2 ? c.rows[r - 2] : null;
    const kn = snKnown('n1') || snKnown('mask');
    return snStrip(c.n0, c.n1, kn)
      + (kn ? snSubBar({ base: c.base, n0: c.n0, n1: c.n1, zero: c.zero, rows: c.rows, known: S.revealed, hi: hiIdx })
        : snBar({ lo: c.base, hi: c.base + snSize(c.n0) - 1, segs: [{ s: c.base, e: c.base + snSize(c.n0) - 1, cls: 'free', lab: '몇 개로 나눌까? — 새 prefix 를 맞히면 서브넷 막대가 나옵니다' }], title: snCidr(c.base, c.n0), loLab: snStr(c.base), hiLab: snStr(c.base + snSize(c.n0) - 1) }));
  },
};

// ── 🧩 VLSM (2019-2 형식 · p.51~61) ──
function snNormName(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toUpperCase().replace(/^서브넷/, ''); }
SN_MODES.vlsm = {
  title: '🧩 VLSM — 그림에서 서브넷 찾기', figName: '토폴로지 · 주소 막대', stepAfterReveal: true,
  presets: [['y2019', '📝 기출 2019-2'], ['p51', '📘 p.51~57 예제 1'], ['p58', '📘 p.58~61 예제 2']],
  make(ex) {
    const c = ex ? snVlsmEx(ex) : snGenVlsm(SN.opt.diff);
    c.canon = snVlsmCanon(c.base, c.subs);
    const full = SN.opt.vlsmCols !== 'short', F = [];
    for (let i = 0; i < c.rows; i++) {
      const a = c.canon[i], cols = [['n', '서브넷 이름', a ? a.name : '', 's'], ['a', '네트워크 주소', a ? snStr(a.ip) : '', 'w'], ['m', '서브넷 마스크', a ? snStr(snMask(a.n)) : '', 'w']];
      if (full) cols.push(['f', '첫 주소', a ? snStr(a.ip + 1) : '', 'w'], ['l', '끝 주소', a ? snStr(a.ip + snSize(a.n) - 2) : '', 'w'], ['b', '브로드캐스트', a ? snStr(a.ip + snSize(a.n) - 1) : '', 'w']);
      cols.forEach(([k, lab, ans, cls]) => F.push({ k: k + i, r: i, col: k, lab: `${i + 1}행 ${lab}`, ans, cls, ph: '', hint: { n: '그림 왼쪽부터 A, B, C … (라우터 사이 링크도 서브넷)', a: '호스트 많은 서브넷부터 앞에서 차례로 (p.51~52)', m: '2^m − 2 ≥ 호스트 수 (링크는 2 → /30, p.59)', f: '네트워크 + 1', l: '브로드캐스트 − 1', b: '네트워크 + 블록 크기 − 1' }[k], how: a ? snVlsmHow(a) : '빈 행 — 서브넷 수보다 행이 많으면 남는 행은 비워 둡니다.' }));
    }
    const nLan = c.subs.filter(s => s.kind === 'lan').length, nLink = c.subs.length - nLan;
    const steps = [{ lab: '서브넷 찾기', how: `LAN ${nLan}개 + 라우터 사이 링크 ${nLink}개 = 서브넷 <b>${c.subs.length}개</b> (표 행 ${c.rows}줄 — 남는 ${c.rows - c.subs.length}줄은 빈칸)` },
      { lab: '호스트 수로 정렬', how: `큰 것부터: ${c.canon.map(a => `${a.name}(${a.h})`).join(' → ')} (p.52)` }]
      .concat(c.canon.map(a => ({ lab: `${a.name} 할당`, how: snVlsmHow(a) })));
    return { c, F, steps, tag: c.tag || '' };
  },
  grade(S) { return snVlsmGrade(S); },
  given() {
    const { c } = SN.st;
    return `<div class="sn-given">오른쪽 그림의 네트워크에 <b class="m">${snCidr(c.base.ip, c.base.n)}</b> 를 서브넷팅해 표를 채우세요. 서브넷 이름은 ${c.topo.showNames ? '그림에 적힌 대로' : `그림 <b>왼쪽부터 A, B, C …</b>${c.topo.items.some(it => it.side === 'D') ? ' (라우터 아래 LAN 은 그 라우터 자리, 라우터 사이 링크는 두 라우터 가운데 자리로 셈)' : ''}`} 입니다.
      표의 행은 <b>서브넷 수보다 많을 수 있습니다</b> — 남는 행은 비워 두세요. 마스크는 255.255.255.192 · /26 둘 다 됩니다.${SN.opt.vlsmStrict === 'canon' ? ' 배치는 p.51~57 순서(호스트 많은 것부터 앞에서 차례로)를 따릅니다.' : ' 겹치지 않고 크기 · 경계가 맞으면 어느 자리든 정답.'}</div>`;
  },
  table() {
    const S = SN.st, full = SN.opt.vlsmCols !== 'short';
    return `<table class="sn-t vl"><thead><tr><th>이름</th><th>네트워크 주소</th><th>서브넷 마스크</th>${full ? '<th colspan="2">할당 가능 주소 범위</th><th>브로드캐스트</th>' : ''}</tr></thead><tbody>
      ${Array.from({ length: S.c.rows }, (_, i) => `<tr data-r="${i}"><td data-h="이름">${snInput('n' + i, 'nm')}</td><td data-h="네트워크">${snInput('a' + i, 'w')}</td><td data-h="마스크">${snInput('m' + i, 'w')}</td>${full ? `<td data-h="첫 주소">${snInput('f' + i, 'w')}</td><td data-h="끝 주소">${snInput('l' + i, 'w')}</td><td data-h="브로드캐스트">${snInput('b' + i, 'w')}</td>` : ''}</tr>`).join('')}
      </tbody></table>`;
  },
  fig() {
    const S = SN.st, { c } = S, f = S.focus && snField(S.focus);
    const names = c.topo.showNames || S.revealed || !!S.marks;
    const clsMap = {};
    if (S.marks && !S.revealed) (S.rowName || []).forEach((nm, i) => { if (nm) clsMap[nm] = S.F.filter(x => x.r === i).every(x => S.marks[x.k]) ? 'ok' : 'ng'; });
    let hiName = null, curStep = null;
    if (S.revealed && !f) { curStep = S.step - 3; if (curStep >= 0) hiName = c.canon[curStep].name; }
    else if (f && names) hiName = (S.rowName || [])[f.r] || (S.revealed && c.canon[f.r] ? c.canon[f.r].name : null);
    let segs;
    if (S.revealed) segs = c.canon.filter((a, i) => S.step >= S.steps.length || f || (curStep != null && i <= curStep)).map(a => ({ s: a.ip, e: a.ip + snSize(a.n) - 1, cls: a.name === hiName ? 'ok' : 'blk', lab: a.name, sel: a.name === hiName }));
    else segs = (S.userBlocks || snVlsmUserBlocks(S)).map(u => ({ s: u.ip, e: u.ip + snSize(u.n) - 1, cls: u.bad ? 'ng' : S.marks ? (u.ok ? 'ok' : 'ng') : 'blk', lab: u.lab, sel: f && f.r === u.row }));
    const total = c.canon.reduce((t, a) => t + snSize(a.n), 0);
    return snTopoSvg(c.topo, { names, hi: hiName, cls: clsMap })
      + (names ? '' : '<div class="sn-note">서브넷 이름은 채점 · 풀이 뒤 그림에 표시됩니다. 라우터와 라우터 사이 선도 서브넷입니다.</div>')
      + snBar({ lo: c.base.ip, hi: c.base.ip + snSize(c.base.n) - 1, segs, title: `${snCidr(c.base.ip, c.base.n)} 안의 ${S.revealed ? '정석 배치' : '적은 블록'}${S.revealed ? ` (쓴 주소 ${total} / ${snSize(c.base.n)})` : ''}`, loLab: snStr(c.base.ip), hiLab: snStr(c.base.ip + snSize(c.base.n) - 1), aria: 'VLSM 주소 막대' })
      + snLegend([['blk', '할당 블록'], ['lok', '맞음 · 지금 단계'], ['lng', '틀림 · 겹침'], ['free', '남는 주소']]);
  },
};
function snVlsmHow(a) {
  const n = a.n, m = 32 - n;
  return `${a.name}: ${a.h === 2 && a.name ? '라우터 사이 링크 → 주소 2개 → ' : ''}2<sup>${m}</sup> − 2 = ${2 ** m - 2} ≥ ${a.h} → /${n} (${snStr(snMask(n))}) → ${snStr(a.ip)} · 범위 ${snStr(a.ip + 1)} ~ ${snStr(a.ip + snSize(n) - 2)} · 브로드캐스트 ${snStr(a.ip + snSize(n) - 1)}`;
}
// 각 행에서 읽은 블록(경계가 맞는 것만) — 그림용
function snVlsmUserBlocks(S) {
  const c = S.c, out = [];
  for (let i = 0; i < c.rows; i++) {
    const nm = snNormName(S.vals['n' + i]), sub = c.subs.find(s => s.name === nm), a = snParseAddr(S.vals['a' + i]);
    let p = snParsePrefix(S.vals['m' + i]); if (p == null && a && a.n != null) p = a.n;
    if (!a || p == null || p < c.base.n || snNet(a.ip, p) !== a.ip) continue;
    if (a.ip < c.base.ip || a.ip + snSize(p) - 1 > c.base.ip + snSize(c.base.n) - 1) continue;
    out.push({ ip: a.ip, n: p, row: i, lab: nm || String(i + 1), ok: !!(S.marks && S.marks['a' + i] && S.marks['m' + i]), sub });
  }
  out.forEach(u => { u.bad = out.some(v => v !== u && snOverlap(u.ip, u.n, v.ip, v.n)); });
  return out;
}
function snVlsmGrade(S) {
  const c = S.c, full = SN.opt.vlsmCols !== 'short', marks = {}, whys = {}, used = new Map(), rowName = [];
  const canonOf = Object.fromEntries(c.canon.map(a => [a.name, a]));
  const pos = {}; c.canon.forEach(a => { (pos[a.n] = pos[a.n] || []).push(a.ip); });
  const cols = full ? ['n', 'a', 'm', 'f', 'l', 'b'] : ['n', 'a', 'm'];
  const R = [];
  for (let i = 0; i < c.rows; i++) {
    const v = k => S.vals[k + i];
    const blank = cols.every(k => snBlank(v(k)));
    const nm = snNormName(v('n')), sub = c.subs.find(s => s.name === nm) || null;
    const a = snParseAddr(v('a')); let p = snParsePrefix(v('m')); if (p == null && snBlank(v('m')) && a && a.n != null) p = a.n;
    R.push({ i, blank, nm, sub, a, p });
  }
  const bLo = c.base.ip, bHi = c.base.ip + snSize(c.base.n) - 1;
  R.forEach(r => {
    if (r.blank) return;
    rowName[r.i] = r.sub ? r.nm : null;
    // 이름
    if (!r.nm) { marks['n' + r.i] = false; whys['n' + r.i] = '서브넷 이름을 적습니다 (그림 왼쪽부터 A, B, C …).'; }
    else if (!r.sub) { marks['n' + r.i] = false; whys['n' + r.i] = `그림에 '${r.nm}' 서브넷은 없습니다 — 서브넷은 ${c.subs.length}개(${c.subs.map(s => s.name).join(' · ')}). 라우터 사이 링크도 서브넷입니다.`; }
    else if (used.has(r.nm)) { marks['n' + r.i] = false; whys['n' + r.i] = `${r.nm} 을 두 번 적었습니다.`; }
    else { marks['n' + r.i] = true; used.set(r.nm, r.i); }
    const need = r.sub ? snNeedPrefix(r.sub.h) : null;
    // 마스크
    if (r.p == null) { marks['m' + r.i] = false; whys['m' + r.i] = '마스크 형식: 255.255.255.192 또는 /26.'; }
    else if (!r.sub) { marks['m' + r.i] = false; whys['m' + r.i] = '이름부터 맞춰야 크기를 정할 수 있습니다.'; }
    else if (r.p === need) marks['m' + r.i] = true;
    else { marks['m' + r.i] = false; whys['m' + r.i] = r.p > need ? `/${r.p} 는 호스트 ${snHosts(r.p)}대뿐 — ${r.sub.name} 은 ${r.sub.h}대 ${r.sub.kind === 'link' ? '(라우터 사이 링크: 주소 2개, p.59)' : ''}+ 2 = ${r.sub.h + 2}개 필요.` : `/${need} (호스트 ${snHosts(need)}대)로 충분합니다 — 필요 이상으로 큼.`; }
    // 이 행이 뜻하는 블록 (경계가 맞고 범위 안이면 적은 주소, 아니면 이 이름의 정석 블록)
    r.okPos = false;
    if (r.a && r.sub) {
      const ip = r.a.ip, inBase = ip >= bLo && ip + snSize(need) - 1 <= bHi, al = snNet(ip, need) === ip;
      r.block = al && inBase ? { ip, n: need } : null;
      if (!inBase) whys['a' + r.i] = `주어진 블록 ${snCidr(c.base.ip, c.base.n)} 밖입니다.`;
      else if (!al) whys['a' + r.i] = `${snStr(ip)} 는 /${need} 블록의 시작이 아닙니다 (/${need} 는 ${snSize(need)}개 단위로 시작).`;
      else if (SN.opt.vlsmStrict === 'canon' && !pos[need].includes(ip)) whys['a' + r.i] = `p.51~57 순서(호스트 많은 것부터 앞에서 차례로)면 /${need} 블록 자리는 ${pos[need].map(snStr).join(' · ')} 입니다.`;
      else r.okPos = true;
    } else if (!r.a) whys['a' + r.i] = '주소 형식: 210.92.10.0 처럼.';
    else whys['a' + r.i] = '이름부터 맞춰야 자리를 정할 수 있습니다.';
    if (!r.block && r.sub && canonOf[r.sub.name]) r.ref = canonOf[r.sub.name]; else r.ref = r.block;
  });
  // 겹침
  R.forEach(r => {
    if (r.blank || !r.okPos) return;
    const o = R.find(q => q !== r && !q.blank && q.block && snOverlap(r.block.ip, r.block.n, q.block.ip, q.block.n));
    if (o) { r.okPos = false; whys['a' + r.i] = `${o.i + 1}행 블록과 주소가 겹칩니다.`; }
  });
  R.forEach(r => {
    if (r.blank) return;
    marks['a' + r.i] = r.okPos && !!marks['n' + r.i];
    if (full) {
      const ref = r.ref, bc = ref ? ref.ip + snSize(ref.n) - 1 : null;
      [['f', ref ? ref.ip + 1 : null, '네트워크 + 1'], ['l', ref ? bc - 1 : null, '브로드캐스트 − 1'], ['b', bc, '호스트 비트 모두 1 = 네트워크 + 크기 − 1']].forEach(([k, x, h]) => {
        const y = snParseIp(S.vals[k + r.i]);
        marks[k + r.i] = x != null && y === x;
        if (!marks[k + r.i]) whys[k + r.i] = x == null ? '이름 · 크기부터 맞춥니다.' : y == null ? '주소 형식.' : `${h} → ${r.block ? '이 행 블록' : r.sub.name + ' 의 블록'} 기준으로 다시 (크기 ${snSize(ref.n)}).`;
      });
    }
  });
  // 빈 행: 빠진 서브넷 수만큼은 틀림, 나머지 빈 행은 정답(비워 둠)
  const missing = c.subs.filter(s => !used.has(s.name)).map(s => s.name);
  let miss = missing.length;
  R.forEach(r => {
    if (!r.blank) return;
    const bad = miss > 0; if (bad) miss--;
    cols.forEach(k => { marks[k + r.i] = !bad; });
    if (bad) whys['n' + r.i] = `서브넷이 빠졌습니다 (${missing.join(' · ')}) — 라우터 사이 링크도 서브넷입니다.`;
  });
  S.rowName = rowName;
  return { marks, whys };
}

// ── 🧲 수퍼넷팅 (여러 블록으로 나누기, p.72 · 87~88 · 2025-4 · 2020-2 · 2018-2) ──
function snAggUncovered(runs, ip, n) {   // [ip, bc] 중 주어진 블록 밖의 첫 주소 (없으면 null)
  let c = ip; const e = ip + snSize(n) - 1;
  for (const r of runs) { if (r.e < c) continue; if (r.s > c) return c; c = r.e + 1; if (c > e) return null; }
  return c <= e ? c : null;
}
SN_MODES.agg = {
  title: '🧲 수퍼넷팅 — 여러 블록으로 나누기', figName: '주소 막대 · 블록 경계', stepAfterReveal: true,
  presets: [['y2025', '📝 2025-4'], ['y2020', '📝 2020-2'], ['y2018', '📝 2018-2'], ['p73', '📘 p.73'], ['p78', '📘 p.78'], ['p83', '📘 p.83'], ['p85', '📘 p.85 (범위까지)']],
  make(ex) {
    let blocks, tag = '';
    if (ex) { const E = SN_AGG_EX[ex]; blocks = E.blocks.map(snB); tag = E.tag; }
    else blocks = snGenAgg(SN.opt.diff).blocks;
    const C = snCollapse(blocks), ans = C.out.slice().sort((a, b) => a.ip - b.ip);
    const full = (ex && SN_AGG_EX[ex].full) || SN.opt.aggCols === 'full';
    const rows = Math.max(ans.length + 1, 3), F = [];
    for (let i = 0; i < rows; i++) {
      const a = ans[i], cols = [['a', '네트워크 주소', a ? snStr(a.ip) : ''], ['m', '서브넷 마스크', a ? snStr(snMask(a.n)) : '']];
      if (full) cols.push(['b', '브로드캐스트', a ? snStr(snBc(a.ip, a.n)) : ''], ['f', '첫 주소', a ? snStr(a.ip + 1) : ''], ['l', '끝 주소', a ? snStr(snBc(a.ip, a.n) - 1) : '']);
      cols.forEach(([k, lab, x]) => F.push({ k: k + i, r: i, lab: `${i + 1}행 ${lab}`, ans: x, cls: 'w', ph: '', hint: { a: '묶음마다 가장 낮은 주소부터, 규칙 ③ 을 만족하는 가장 큰 2^n 개 (p.72)', m: '공통 비트 수 = 수퍼넷 마스크 (p.76)', b: '공통 비트 뒤를 모두 1 (p.86)', f: '네트워크 + 1 (p.86)', l: '브로드캐스트 − 1 (p.86)' }[k], how: a ? snAggHow(a, C) : '빈 행 — 블록 수보다 행이 많으면 비워 둡니다.' }));
    }
    const steps = [{ lab: '정렬 · 연속 묶음', how: `주소 순으로 놓으면 연속 묶음 ${C.runs.length}개: ${C.runs.map(r => `${snStr(r.s)} ~ ${snStr(r.e)}`).join(' / ')} (p.72 ② 연속 — 끊긴 곳은 따로, p.87~88)` }]
      .concat(C.out.map(b => ({ lab: `${snCidr(b.ip, b.n)}`, how: snAggHow(b, C) })))
      .concat([{ lab: '결과', how: `블록 ${blocks.length}개 → <b>${ans.length}개</b>: ${ans.map(b => snCidr(b.ip, b.n)).join(' + ')}${ans.length > 1 ? ' — 개수가 2<sup>n</sup> 이 아니어도 "전혀 불가"가 아니라 나눠서 묶음 (2024 1④ = X)' : ''}` }]);
    return { c: { blocks, C, ans, full, rows }, F, steps, tag };
  },
  grade(S) {
    const { C, ans, full, rows } = S.c, marks = {}, whys = {}, used = new Set();
    const cols = full ? ['a', 'm', 'b', 'f', 'l'] : ['a', 'm'];
    const R = [];
    for (let i = 0; i < rows; i++) {
      const v = k => S.vals[k + i], blank = cols.every(k => snBlank(v(k)));
      const a = snParseAddr(v('a')); let p = snParsePrefix(v('m')); if (p == null && snBlank(v('m')) && a && a.n != null) p = a.n;
      R.push({ i, blank, a, p });
    }
    R.forEach(r => {
      if (r.blank) return;
      if (!r.a) { marks['a' + r.i] = false; whys['a' + r.i] = '주소 형식: 192.168.4.0 처럼.'; }
      const hit = r.a ? ans.findIndex((b, j) => b.ip === r.a.ip && !used.has(j)) : -1;
      if (hit >= 0) { used.add(hit); r.hit = ans[hit]; marks['a' + r.i] = true; }
      else if (r.a) {
        marks['a' + r.i] = false;
        if (r.p != null && snNet(r.a.ip, r.p) !== r.a.ip) whys['a' + r.i] = `${snStr(r.a.ip)} 는 /${r.p} 블록의 시작이 아닙니다 — 규칙 ③: 가장 낮은 주소의 마지막 숫자가 묶는 개수로 나눠져야 (p.72).`;
        else if (r.p != null) { const u = snAggUncovered(C.runs, r.a.ip, r.p); whys['a' + r.i] = u != null ? `${snCidr(r.a.ip, r.p)} 는 주어지지 않은 주소 ${snStr(u)} 까지 포함합니다 — 규칙 ① 2^n 개 · ② 연속을 만족하는 만큼만.` : `${snCidr(r.a.ip, r.p)} 는 더 큰 블록 안에 들어갑니다 — 옆 블록과 합쳐 더 크게 묶을 수 있습니다.`; }
        else whys['a' + r.i] = '답 블록의 시작 주소가 아닙니다.';
      }
      if (r.p == null) { marks['m' + r.i] = false; whys['m' + r.i] = '마스크 형식: 255.255.252.0 또는 /22.'; }
      else if (r.hit) { marks['m' + r.i] = r.p === r.hit.n; if (!marks['m' + r.i]) whys['m' + r.i] = r.p < r.hit.n ? `/${r.p} 면 주어지지 않은 주소까지 포함합니다 (${snStr(snAggUncovered(C.runs, r.a.ip, r.p))} …).` : `/${r.hit.n} 까지 묶을 수 있습니다 — 공통 비트를 다시 세어 보세요 (p.76).`; }
      else { marks['m' + r.i] = false; whys['m' + r.i] = whys['m' + r.i] || '네트워크 주소부터 맞춥니다.'; }
      if (full) {
        const ok = r.hit && marks['m' + r.i], bc = ok ? snBc(r.hit.ip, r.hit.n) : null;
        [['b', bc], ['f', ok ? r.hit.ip + 1 : null], ['l', ok ? bc - 1 : null]].forEach(([k, x]) => {
          const y = snParseIp(S.vals[k + r.i]); marks[k + r.i] = x != null && y === x;
          if (!marks[k + r.i]) whys[k + r.i] = x == null ? '블록(주소 · 마스크)부터 맞춥니다.' : { b: '공통 비트 뒤를 모두 1 (p.86).', f: '네트워크 + 1.', l: '브로드캐스트 − 1.' }[k];
        });
      }
    });
    const missing = ans.filter((b, j) => !used.has(j));
    let miss = missing.length;
    R.forEach(r => {
      if (!r.blank) return;
      const bad = miss > 0; if (bad) miss--;
      cols.forEach(k => { marks[k + r.i] = !bad; });
      if (bad) whys['a' + r.i] = `블록이 빠졌습니다 — 남은 블록 ${missing.length}개. 한 블록으로 안 묶이는 나머지도 따로 적습니다.`;
    });
    return { marks, whys };
  },
  given() {
    const { c } = SN.st;
    return `<div class="sn-given">다음 네트워크 주소에 대해 수퍼넷팅을 수행한 뒤의 <b>모든</b> 네트워크 주소와 서브넷 마스크를 쓰세요${c.full ? ' (브로드캐스트 · 주소 범위까지, p.85~86)' : ''}.<div class="sn-chips">${c.blocks.map(b => `<span class="sn-chip">${snCidr(b.ip, b.n)}</span>`).join('')}</div>
      <small>한 블록으로 안 묶이면 묶을 수 있는 만큼 나눠 묶습니다. 행 순서는 상관없고, 남는 행은 비워 둡니다.</small></div>`;
  },
  table() {
    const S = SN.st, full = S.c.full;
    return `<table class="sn-t vl"><thead><tr><th>#</th><th>네트워크 주소</th><th>서브넷 마스크</th>${full ? '<th>브로드캐스트</th><th colspan="2">주소 범위</th>' : ''}</tr></thead><tbody>
      ${Array.from({ length: S.c.rows }, (_, i) => `<tr data-r="${i}"><td class="g no" data-h="#">${i + 1}</td><td data-h="네트워크 주소">${snInput('a' + i, 'w')}</td><td data-h="서브넷 마스크">${snInput('m' + i, 'w')}</td>${full ? `<td data-h="브로드캐스트">${snInput('b' + i, 'w')}</td><td data-h="첫 주소">${snInput('f' + i, 'w')}</td><td data-h="끝 주소">${snInput('l' + i, 'w')}</td>` : ''}</tr>`).join('')}
      </tbody></table>`;
  },
  fig() {
    const S = SN.st, { C, blocks, rows } = S.c, f = S.focus && snField(S.focus);
    const user = [];
    for (let i = 0; i < rows; i++) {
      const a = snParseAddr(S.vals['a' + i]); let p = snParsePrefix(S.vals['m' + i]); if (p == null && a && a.n != null) p = a.n;
      if (!a || p == null || snNet(a.ip, p) !== a.ip) continue;
      user.push({ s: a.ip, e: snBc(a.ip, p), lab: `${i + 1}행 /${p}`, ok: S.marks ? !!(S.marks['a' + i] && S.marks['m' + i]) : true, sel: f && f.r === i });
    }
    const show = S.revealed ? (S.step >= S.steps.length ? 99 : Math.max(0, S.step - 1)) : 0, cur = S.revealed ? S.step - 2 : null;
    return C.runs.map((r, ri) => snAggRunSvg(r, ri, blocks, C.out, { show, cur, user: S.revealed ? [] : user })).join('')
      + snLegend([['given', '주어진 블록'], ['ans', '묶은 결과(풀이)'], ['uok', '적은 블록(맞음)'], ['ung', '적은 블록(틀림)']])
      + '<div class="sn-note">아래 눈금: 길수록 더 큰 블록(2 · 4 · 8 · 16칸)의 경계 — 묶을 블록은 긴 눈금에서 시작해야 합니다(p.72 ③).</div>';
  },
};
function snAggHow(b, C) {
  const r = C.runs[b.run], lg = Math.log2(b.cnt), oi = Math.min(3, Math.floor((r.unitN - 1) / 8)), us = 2 ** (8 * (oi + 1) - r.unitN), lv = snOct(b.ip, oi);
  const al = b.alignMax >= 64 || b.alignMax >= b.remain * 2 ? '경계 제한 없음' : `${b.alignMax}칸 경계까지`;
  return `시작 ${snStr(b.ip)} — 칸 숫자 ${lv}${us > 1 ? ` (= ${us} × ${lv / us})` : ''} → ${al}(규칙 ③), 남은 연속 ${b.remain}칸 → 둘 다 만족하는 가장 큰 2<sup>${lg}</sup> = ${b.cnt}칸 → <b>${snCidr(b.ip, b.n)}</b> (${snStr(snMask(b.n))})`;
}

// ── 🧭 최장 프리픽스 일치 (보충 · 슬라이드 밖) ──
SN_MODES.lpm = {
  title: '🧭 최장 프리픽스 일치 (보충)', figName: '목적지 비트 · 일치 줄',
  presets: [],
  make() {
    const c = snGenLpm(SN.opt.diff), F = [], steps = [];
    c.dests.forEach((ip, i) => {
      const best = snLpm(c.table, ip), ans = c.table[best].ifc, m = c.table.filter(r => !r.def && snNet(ip, r.n) === snNet(r.ip, r.n));
      const how = `${snStr(ip)}: ${m.length ? `일치 ${m.map(r => '/' + r.n).join(' · ')} → 가장 긴 /${c.table[best].n}` : '일치 없음 → default'} → 인터페이스 ${ans}`;
      F.push({ k: 'd' + i, r: i, lab: `목적지 ${i + 1}`, ans: String(ans), ok: v => snParseCount(v) === ans, why: v => { const x = snParseCount(v); const t = c.table.find(r => r.ifc === x); if (t && !t.def && snNet(ip, t.n) === snNet(t.ip, t.n)) return `그 줄(/${t.n})도 일치하지만 더 긴 /${c.table[best].n} 줄이 있습니다.`; if (t && t.def && m.length) return '일치하는 줄이 있으면 default 는 쓰지 않습니다.'; if (t && !t.def) return `/${t.n} 줄은 앞 ${t.n}비트가 다릅니다.`; return ''; }, hint: '일치하는 줄 중 prefix 가 가장 긴 줄', how, cls: 's', ph: '번호' });
      steps.push({ lab: `목적지 ${i + 1}`, how });
    });
    return { c, F, steps, tag: '보충' };
  },
  given() { return `<div class="sn-given"><b>보충(슬라이드 밖)</b> — 추가3 · 5 · 6 · Chapter 4 part 에 최장 일치 규칙이 없어 기본으로 숨긴 탭입니다. 라우터의 포워딩 테이블이 다음과 같을 때 목적지마다 나갈 인터페이스 번호를 쓰세요.${snLpmTableHtml(SN.st.c.table)}</div>`; },
  table() { return `<table class="sn-t"><thead><tr><th>목적지 주소</th><th>인터페이스</th></tr></thead><tbody>${SN.st.c.dests.map((ip, i) => `<tr data-r="${i}"><td class="m" data-h="목적지">${snStr(ip)}</td><td data-h="인터페이스">${snInput('d' + i, 's')}</td></tr>`).join('')}</tbody></table>`; },
  fig() { const S = SN.st, r = snSel() != null ? snSel() : Math.max(0, S.step - 1), ip = S.c.dests[Math.min(r, S.c.dests.length - 1)]; return `<div class="sn-figcap">목적지 ${r + 1}: ${snStr(ip)}</div>` + snLpmSvg(S.c.table, ip, snKnown('d' + r)); },
};

// ════════════════════════════════════════════════════════
//  화면 · 스타일 (base.css 변수만 사용, 다크 테마 없음) — 13_TCP_흐름_연결 · 5_라우팅_테이블과 같은 틀
// ════════════════════════════════════════════════════════
let SN = null;
const SN_VIEWS_ALL = [['addr', '🔍 주소 분석'], ['conv', '🔁 변환 · 계산'], ['flsm', '✂️ 서브넷팅'], ['vlsm', '🧩 VLSM'], ['agg', '🧲 수퍼넷팅'], ['lpm', '🧭 최장 일치 (보충)'], ['exam', '📝 실전 세트']];
function snViews() { return SN_VIEWS_ALL.filter(v => v[0] !== 'lpm' || (SN && SN.opt.lpm)); }
const SN_DIFFS = [['easy', '쉬움'], ['mid', '보통'], ['hard', '어려움']];
const SN_CSS = `
  @media (min-width: 961px) {
    .legacy-practice.has-ask:has(.sn-shell) { padding-bottom: 0; }
    .legacy-practice:has(.sn-shell) .pr-body { padding-top: 8px; padding-bottom: 8px; }
  }
  .sn-shell { --sn-pane-h: calc(100vh - 210px); }
  .sn-bar { padding: 8px 14px 9px !important; margin-bottom: 8px !important; }
  .sn-bar-top { display: flex; align-items: center; gap: 10px; border-bottom: 1px solid var(--line); }
  .sn-bar-top .sn-tabs { flex: 1; min-width: 0; border-bottom: 0; gap: 0 14px; }
  .sn-bar-top .sn-tabs button { min-height: 36px; font-size: 13.5px; white-space: nowrap; }
  .sn-bar-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding-top: 7px; }
  .sn-ctrl-grp { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .sn-ctrl-grp .k { font-size: 11.5px; font-weight: 700; color: var(--sub); margin-right: 2px; }
  .sn-pills { display: inline-flex; background: var(--wait-bg); border-radius: 999px; padding: 2px; gap: 2px; }
  .sn-pills button { border: 0; background: transparent; border-radius: 999px; padding: 3px 10px; min-height: 26px; font: 700 12px var(--sans); color: var(--sub); cursor: pointer; white-space: nowrap; }
  .sn-pills button:hover { color: var(--ink); }
  .sn-pills button.on { background: var(--card); color: var(--ink); box-shadow: var(--shadow), 0 0 0 1px var(--line); }
  .sn-ex { display: inline-flex; gap: 5px; flex-wrap: wrap; align-items: center; }
  .sn-ex button { border: 1px solid var(--off-line); background: var(--card); border-radius: 999px; padding: 3px 10px; min-height: 28px; font: 700 12px var(--sans); cursor: pointer; color: var(--ink); white-space: nowrap; }
  .sn-ex button:hover { border-color: var(--sub); }
  .sn-ex button.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
  .sn-div { width: 1px; height: 18px; background: var(--line); flex: none; }
  .sn-sup { margin-left: auto; border: 1px dashed var(--off-line); background: transparent; border-radius: 999px; padding: 3px 10px; min-height: 26px; font: 700 11.5px var(--sans); color: var(--sub); cursor: pointer; white-space: nowrap; }
  .sn-sup.on { border-style: solid; color: var(--ink); background: var(--wait-bg); }

  .sn-card { padding: 12px 14px !important; margin-bottom: 0 !important; }
  .sn-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 448px); gap: 14px; align-items: stretch; }
  .sn-left { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: var(--sn-pane-h); }
  .sn-left-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }
  .sn-qhead { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 5px; }
  .sn-qhead .pr-h { margin: 0; font-size: 14.5px; }
  .sn-qhead .pr-chip { margin: 0; }
  .sn-given { font-size: 13px; line-height: 1.65; margin: 0 0 8px; }
  .sn-given small { color: var(--sub); }
  .m, .sn-given .m, .sn-mono { font-family: var(--mono); font-weight: 600; }
  .sn-chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 5px 0 3px; }
  .sn-chip { display: inline-block; font-family: var(--mono); font-size: 12px; font-weight: 600; background: var(--wait-bg); border-radius: 7px; padding: 2px 7px; margin: 2px 3px 0 0; }
  .sn-actbar { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 9px; margin-top: 8px; border-top: 1px solid var(--line2); background: var(--card); }
  .sn-actbar .pr-btn { min-height: 38px; padding: 0 14px; font-size: 13.5px; border-radius: 11px; }
  .sn-actbar .sn-khint { margin-left: auto; font-size: 11.5px; color: var(--faint); white-space: nowrap; }
  .sn-lbl { font-size: 12px; font-weight: 700; color: var(--sub); margin: 10px 0 3px; }

  .sn-fig { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: var(--sn-pane-h); overflow-y: auto; overscroll-behavior: contain;
    border: 1px solid var(--line); border-radius: 14px; padding: 9px 10px 10px; background: var(--card); }
  .sn-fig-hd { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
  .sn-fig-hd h4 { font-size: 12px; color: var(--sub); font-weight: 700; margin: 0; display: flex; gap: 6px; align-items: center; }
  .sn-fig-hd .sn-fignm { font-weight: 500; }
  .sn-fig-toggle { display: none; border: 1px solid var(--off-line); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 3px 9px; font: 700 12px var(--sans); cursor: pointer; }
  .sn-fig svg { width: 100%; height: auto; display: block; margin: 2px 0; }
  .sn-figcap { font-size: 12px; font-weight: 700; margin: 2px 0 4px; }
  .sn-svg text { font-family: var(--mono); font-size: 11px; fill: var(--ink); }
  .sn-svg .hd { font-family: var(--sans); font-weight: 700; font-size: 11px; }
  .sn-svg .dv { font-size: 10.5px; fill: var(--sub); }
  .sn-svg .bl { font-family: var(--sans); font-size: 10.5px; fill: var(--sub); }
  .sn-svg .bn { font-size: 10.5px; }
  .sn-svg .bt { font-size: 10px; } .sn-svg .bt.hit { font-weight: 700; fill: var(--ok-ink); }
  .sn-svg .cn { fill: var(--hl); } .sn-svg .ch { fill: var(--wait-bg); }
  .sn-svg .band { fill: var(--sage-bg); }
  .sn-svg .divl { stroke: var(--bad); stroke-width: 1.6; stroke-dasharray: 3 2; }
  .sn-svg .br { fill: none; stroke: var(--sub); stroke-width: 1.4; }
  .sn-svg .br.ans { stroke: var(--ok); stroke-width: 2; } .sn-svg .br.cur { stroke: var(--ok-ink); stroke-width: 3; }
  .sn-svg .br.uok { stroke: var(--ok); stroke-width: 2; } .sn-svg .br.ung { stroke: var(--bad); stroke-width: 2; }
  .sn-svg .uok { fill: var(--ok-ink); } .sn-svg .ung { fill: var(--bad); } .sn-svg text.cur { font-weight: 700; fill: var(--ok-ink); }
  .sn-svg .q { fill: var(--bad-tag); font-weight: 700; }
  .sn-svg .rv { fill: var(--ok-ink); font-weight: 700; }
  .sn-svg .cbar { fill: var(--wait-bg); } .sn-svg .cblk { fill: var(--hl); stroke: var(--ok); stroke-width: 1.2; }
  .sn-svg .tk { stroke: var(--faint); stroke-width: 1; } .sn-svg .mk { fill: var(--bad); }
  .sn-svg .sg { stroke: var(--card); stroke-width: 1; }
  .sn-svg .sg.free { fill: var(--bg); stroke: var(--off-line); } .sn-svg .sg.blk { fill: var(--wait-bg); stroke: var(--off-line); }
  .sn-svg .sg.ask { fill: var(--peek-bg); stroke: var(--peek-line); } .sn-svg .sg.off { fill: var(--line2); stroke: var(--off-line); stroke-dasharray: 3 2; }
  .sn-svg .sg.ok { fill: var(--hl); stroke: var(--ok); } .sn-svg .sg.ng { fill: var(--bad-bg); stroke: var(--bad); }
  .sn-svg .sg.given { fill: var(--wait-ink); } .sn-svg .sg.given + .sl { fill: var(--card); }
  .sn-svg .sg.sel { stroke: var(--ink); stroke-width: 2.2; }
  .sn-svg .sl { font-size: 10.5px; font-weight: 600; }
  .sn-svg .lk { stroke: var(--ink); stroke-width: 2; } .sn-svg .lk.lan { stroke: var(--sub); stroke-width: 1.5; }
  .sn-svg .lkh { stroke: var(--ok); stroke-width: 6; opacity: .45; }
  .sn-svg .rt { fill: var(--band); } .sn-svg .rtl { fill: var(--band-ink); font-family: var(--sans); font-size: 9.5px; font-weight: 700; }
  .sn-svg .lan { fill: var(--card); stroke: var(--off-line); stroke-width: 1.5; } .sn-svg .lan.hi { fill: var(--hl); stroke: var(--ok); stroke-width: 2.4; }
  .sn-svg .lt { font-family: var(--sans); font-size: 10px; fill: var(--sub); } .sn-svg .lt.b { font-size: 11.5px; font-weight: 700; fill: var(--ink); }
  .sn-svg .ntag { fill: var(--band); } .sn-svg .ntag.ok { fill: var(--ok); } .sn-svg .ntag.ng { fill: var(--bad); }
  .sn-svg .nt { fill: var(--band-ink); font-family: var(--sans); font-size: 10.5px; font-weight: 700; }
  .sn-legend { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11px; color: var(--sub); margin-top: 3px; }
  .sn-legend i { display: inline-block; width: 11px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; border: 1px solid var(--line); }
  .sn-legend i.cn, .sn-legend i.lok, .sn-legend i.ans, .sn-legend i.uok { background: var(--hl); } .sn-legend i.ch, .sn-legend i.blk { background: var(--wait-bg); }
  .sn-legend i.lng, .sn-legend i.ung { background: var(--bad-bg); border-color: var(--bad); } .sn-legend i.free { background: var(--bg); }
  .sn-legend i.ask { background: var(--peek-bg); } .sn-legend i.off { background: var(--line2); } .sn-legend i.given { background: var(--wait-ink); }
  .sn-note { font-size: 11.5px; color: var(--sub); line-height: 1.55; margin: 3px 0; }
  .sn-ft { border-collapse: collapse; font-size: 12px; width: 100%; margin: 4px 0; } .sn-ft td, .sn-ft th { border-bottom: 1px solid var(--line2); padding: 3px 6px; text-align: center; } .sn-ft tr.hi td { background: var(--hl); font-weight: 700; }
  .sn-mini { border-collapse: collapse; font-size: 12px; margin: 5px 0 2px; } .sn-mini td, .sn-mini th { border: 1px solid var(--line); padding: 2px 8px; text-align: left; } .sn-mini th { color: var(--sub); font-weight: 600; }
  .sn-stepper { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; margin: 2px 0 4px; font-size: 12px; color: var(--sub); }
  .sn-stepper button { border: 1px solid var(--off-line); background: var(--card); border-radius: 8px; min-width: 32px; min-height: 28px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; line-height: 1; text-align: center; font: inherit; font-weight: 700; line-height: 1; cursor: pointer; color: var(--ink); }
  .sn-stepper button:hover { background: var(--bg); }
  .sn-stepper .lab { flex: 1 1 150px; min-width: 0; color: var(--ink); font-weight: 600; }
  .sn-why { border-radius: 10px; padding: 8px 10px; font-size: 12px; line-height: 1.6; margin-top: 6px; background: var(--bg); min-height: 18px; }
  .sn-why.ng { background: var(--bad-bg); color: var(--bad-tag); } .sn-why.ok { background: var(--ok-bg); color: var(--ok-ink); }
  .sn-fig .pr-answer { margin-top: 8px; padding: 10px 12px; font-size: 12.5px; line-height: 1.65; }

  .sn-t { border-collapse: collapse; font-size: 12.5px; width: 100%; }
  .sn-t th, .sn-t td { border-bottom: 1px solid var(--line2); padding: 4px 4px; text-align: center; vertical-align: middle; }
  .sn-t th { color: var(--sub); font-weight: 600; font-size: 11.5px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  .sn-t.two th { text-align: left; color: var(--ink); font-size: 12.5px; width: 44%; }
  .sn-t.two td { text-align: left; }
  .sn-t td.ev { text-align: left; font-size: 12.5px; line-height: 1.5; }
  .sn-t td.ans { text-align: left; white-space: nowrap; }
  .sn-t td.g { font-family: var(--mono); color: var(--sub); }
  .sn-t tr.sel td, .sn-t tr.sel th { background: var(--sage-bg); }
  .sn-t.vl td { padding: 3px 2px; }
  .sn-sub { font-size: 10.5px; color: var(--sub); margin: 0 3px 0 4px; }
  .sn-in { width: 70px; height: 30px !important; font-size: 13px !important; font-family: var(--mono) !important; text-align: center; padding: 0 4px !important; }
  .sn-in.w { width: 128px; font-size: 12.5px !important; } .sn-in.s { width: 56px; } .sn-in.nm { width: 44px; } .sn-in.xl { width: 100%; min-width: 200px; text-align: left; }
  .sn-t.vl .sn-in.w { width: 112px; font-size: 11.5px !important; padding: 0 2px !important; }
  .sn-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .sn-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .sn-res-list { margin: 5px 0 0; padding-left: 18px; } .sn-res-list li { margin: 2px 0; cursor: pointer; }
  .sn-sol { margin: 4px 0 0; padding-left: 18px; } .sn-sol li { margin: 2px 0; }
  .sn-left .pr-result { margin-top: 8px; padding: 9px 12px; font-size: 12.5px; line-height: 1.6; }


  @media (max-width: 960.98px) {
    .sn-bar-top { flex-wrap: wrap; gap: 6px; padding-bottom: 4px; }
    .sn-bar-top .sn-tabs { gap: 0 12px; }
    .sn-bar-top .sn-tabs button { min-height: 34px; font-size: 13px; }
    .sn-div { display: none; }
    .sn-sup { margin-left: 0; }
    .sn-split { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .sn-left, .sn-fig { max-height: none; overflow: visible; }
    .sn-left-scroll { overflow: visible; padding-right: 0; }
    .sn-fig { order: -1; }
    .sn-fig-toggle { display: inline-flex; align-items: center; }
    .sn-actbar .sn-khint { display: none; }
  }
  @media (min-width: 961px) { .sn-fig-body[hidden] { display: block !important; } }
  @media (max-width: 560px) {
    .sn-bar { padding: 8px 10px !important; }
    .sn-card { padding: 10px 10px !important; }
    .sn-t thead { display: none; }
    .sn-t, .sn-t tbody { display: block; }
    .sn-t tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 10px; padding: 7px 2px; border-bottom: 1px solid var(--line); }
    .sn-t td, .sn-t th { border: 0; padding: 2px 0; text-align: left; display: flex; flex-direction: column; gap: 1px; }
    .sn-t td::before { content: attr(data-h); font-size: 10.5px; font-weight: 700; color: var(--sub); font-family: var(--sans); }
    .sn-t.two tr { grid-template-columns: 1fr; } .sn-t.two td::before { content: none; } .sn-t.two th { width: auto; }
    .sn-t td.ev, .sn-t td.ans { grid-column: 1 / -1; white-space: normal; }
    .sn-t td.no { display: none; }
    .sn-in, .sn-in.w, .sn-in.s, .sn-in.nm, .sn-t.vl .sn-in.w { width: 100%; max-width: 180px; text-align: left; height: 36px !important; font-size: 14.5px !important; }
    .sn-fig { padding: 8px 6px 8px; }
    .sn-svg text { font-size: 12px; } .sn-svg .bt { font-size: 10px; }
  }
`;

function snLoadOpt() {
  const d = { diff: 'mid', zero: true, addrGiven: 'mix', convN: 6, examN: 10, vlsmCols: 'full', vlsmStrict: 'canon', aggCols: 'basic', lpm: false };
  try {
    const o = JSON.parse(localStorage.getItem('snOpt') || 'null');
    if (o) {
      ['diff', 'addrGiven', 'vlsmCols', 'vlsmStrict', 'aggCols'].forEach(k => { if (typeof o[k] === 'string') d[k] = o[k]; });
      ['zero', 'lpm'].forEach(k => { if (typeof o[k] === 'boolean') d[k] = o[k]; });
      ['convN', 'examN'].forEach(k => { if (typeof o[k] === 'number') d[k] = o[k]; });
    }
  } catch (e) { /* 저장소 없음 */ }
  return d;
}
function snSaveOpt() { try { localStorage.setItem('snOpt', JSON.stringify(SN.opt)); } catch (e) { /* 무시 */ } }

function snMount(root) {
  if (SN && SN._clean) SN._clean();
  SN = { view: 'addr', src: 'rand', opt: snLoadOpt(), st: null, last: null, figOpen: true, _clean: null };
  root.innerHTML = `<style>${SN_CSS}</style>
    <div class="sn-shell">
      <div class="pr-card sn-bar">
        <div class="sn-bar-top">
          <div class="pr-seg sn-tabs" id="sn-views"></div>
        </div>
        <div class="sn-bar-sub" id="sn-ctrl"></div>
      </div>
      <div id="sn-main"></div>
    </div>`;
  const onResize = () => { snFitLayout(); };
  window.addEventListener('resize', onResize);
  SN._clean = () => { window.removeEventListener('resize', onResize); };
  snSetView('addr');
}
function snFitLayout() {
  const shell = document.querySelector('.sn-shell'), split = document.querySelector('.sn-split');
  if (!shell || !split) return;
  if (window.innerWidth < 961) { shell.style.removeProperty('--sn-pane-h'); return; }
  const top = split.getBoundingClientRect().top + window.scrollY;
  shell.style.setProperty('--sn-pane-h', Math.max(320, Math.floor(window.innerHeight - top - 24)) + 'px');
}
function snMode() { return SN_MODES[SN.view]; }
function snMain() { return document.getElementById('sn-main'); }
function snSetSrc(src) { const M = snMode(); if (src === 'ex' && M.presets.length) snNext(M.presets[0][0]); else snNext(); }
// '다음 문제' — 기출·예제 모드면 다음 기출·예제로(끝나면 처음부터), 무작위면 새 무작위 문제
function snGoNext() {
  const M = snMode();
  if (SN.src === 'ex' && M.presets.length) {
    const i = M.presets.findIndex(p => p[0] === (SN.st && SN.st.ex));
    snNext(M.presets[(i + 1) % M.presets.length][0]);
  } else snNext();
}
function snSetDiff(d) { SN.opt.diff = snDiffNorm(d); snSaveOpt(); snNext(); }
function snSetOpt(k, v) {
  if (k === 'zero' || k === 'lpm') v = v === true || v === 'true';
  if (k === 'convN' || k === 'examN') v = +v;
  SN.opt[k] = v; snSaveOpt();
  if (k === 'lpm') { snRenderTabs(); if (!v && SN.view === 'lpm') { snSetView('agg'); return; } if (v) { snSetView('lpm'); return; } snRenderCtrl(); return; }
  snNext(SN.src === 'ex' && SN.st && SN.st.ex && k !== 'vlsmStrict' ? SN.st.ex : null);
}
function snPill(k, pairs) { return `<div class="sn-pills">${pairs.map(([v, nm]) => `<button type="button" class="${String(SN.opt[k]) === String(v) ? 'on' : ''}" onclick="snSetOpt('${k}','${v}')">${nm}</button>`).join('')}</div>`; }
function snRenderCtrl() {
  const v = SN.view, M = snMode(), isEx = SN.src === 'ex';
  let h = '';
  if (M.presets.length) h += `<div class="sn-ctrl-grp"><div class="sn-pills"><button type="button" class="${!isEx ? 'on' : ''}" onclick="snSetSrc('rand')">🎲 무작위 연습</button><button type="button" class="${isEx ? 'on' : ''}" onclick="snSetSrc('ex')">📘 기출·예제 그대로</button></div></div>`;
  if (!isEx) h += `<div class="sn-ctrl-grp"><span class="k">난이도</span><div class="sn-pills">${SN_DIFFS.map(([id, nm]) => `<button type="button" class="${SN.opt.diff === id ? 'on' : ''}" onclick="snSetDiff('${id}')">${nm}</button>`).join('')}</div></div>`;
  else h += `<div class="sn-ex">${M.presets.map(([id, nm]) => `<button type="button" class="${SN.st && SN.st.ex === id ? 'on' : ''}" onclick="snNext('${id}')">${nm}</button>`).join('')}</div>`;
  h += '<span class="sn-div" aria-hidden="true"></span>';
  if (v === 'addr' && !isEx) h += `<div class="sn-ctrl-grp"><span class="k">주어진 것</span>${snPill('addrGiven', [['mix', 'CIDR · 마스크'], ['class', '클래스 기본(p.20~21)']])}</div>`;
  if (v === 'conv') h += `<div class="sn-ctrl-grp"><span class="k">줄</span>${snPill('convN', [[6, '6'], [8, '8']])}</div>`;
  if (v === 'exam') h += `<div class="sn-ctrl-grp"><span class="k">문제</span>${snPill('examN', [[10, '10'], [15, '15'], [20, '20']])}</div>`;
  if (['conv', 'flsm', 'exam'].includes(v) && !(v === 'flsm' && isEx)) h += `<div class="sn-ctrl-grp"><span class="k">모두 0 · 1 서브넷</span>${snPill('zero', [[true, '사용'], [false, '안 씀(p.42)']])}</div>`;
  if (v === 'vlsm') h += `<div class="sn-ctrl-grp"><span class="k">칸</span>${snPill('vlsmCols', [['full', '기출(범위 · 브로드캐스트)'], ['short', '주소 · 마스크만']])}</div><div class="sn-ctrl-grp"><span class="k">배치</span>${snPill('vlsmStrict', [['canon', '정석 순서'], ['free', '겹치지만 않으면']])}</div>`;
  if (v === 'agg' && !isEx) h += `<div class="sn-ctrl-grp"><span class="k">칸</span>${snPill('aggCols', [['basic', '주소 · 마스크'], ['full', '범위까지(p.85)']])}</div>`;
  h += `<button type="button" class="sn-sup${SN.opt.lpm ? ' on' : ''}" title="슬라이드에 없는 최장 프리픽스 일치 탭" onclick="snSetOpt('lpm', ${!SN.opt.lpm})">${SN.opt.lpm ? '보충 탭 켜짐 · 끄기' : '＋ 보충: 최장 일치'}</button>`;
  const el = document.getElementById('sn-ctrl'); if (el) el.innerHTML = h;
}
function snRenderTabs() {
  const el = document.getElementById('sn-views');
  if (el) el.innerHTML = snViews().map(([id, nm]) => `<button type="button" class="${SN.view === id ? 'active' : ''}" onclick="snSetView('${id}')">${nm}</button>`).join('');
}
function snSetView(v) {
  if (v === 'lpm' && !SN.opt.lpm) v = 'agg';
  SN.view = v; SN.src = 'rand';
  snRenderTabs(); snNext();
}
function snNext(ex) {
  SN.src = ex ? 'ex' : 'rand';
  const M = snMode(), prev = !ex && SN.st && !SN.st.ex ? JSON.stringify(SN.st.c) : null;
  let st = M.make(ex);
  for (let i = 0; prev && i < 6 && JSON.stringify(st.c) === prev; i++) st = M.make();
  SN.st = Object.assign({ vals: {}, marks: null, whys: {}, revealed: false, focus: null, selRow: null, ex: ex || null }, st);
  SN.st.step = M.stepAfterReveal ? 1 : SN.st.steps.length;
  snRenderCtrl(); snRender();
}
function snField(k) { return SN.st.F.find(x => x.k === k); }
function snSel() { const S = SN.st, f = S.focus && snField(S.focus); return f ? f.r : S.selRow != null ? S.selRow : null; }
function snInput(k, cls) {
  const S = SN.st, f = snField(k); if (!f) return '';
  const mk = S.marks && k in S.marks ? (S.marks[k] ? ' ok' : ' ng') : '';
  return `<input class="pr-num sn-in${cls ? ' ' + cls : ''}${mk}" data-k="${k}" value="${escHtml(S.vals[k] || '')}" placeholder="${escHtml(f.ph || '')}" spellcheck="false" autocomplete="off" autocapitalize="characters" inputmode="text"
    aria-label="${escHtml(f.lab)}" oninput="snIn(this)" onfocus="snFocus(this.dataset.k)" onkeydown="snKey(event)">`;
}
function snIn(el) { SN.st.vals[el.dataset.k] = el.value; SN.last = el.dataset.k; snRenderFig(); }
function snFocus(k) {
  const S = SN.st, f = snField(k); if (!f) return;
  SN.last = k; S.focus = k; S.selRow = f.r;
  snRenderFig(); snMarkRow();
}
function snMarkRow() { const r = snSel(); snMain().querySelectorAll('tr[data-r]').forEach(tr => tr.classList.toggle('sel', r != null && +tr.dataset.r === r)); }
function snStep(d) {
  const S = SN.st, N = S.steps.length;
  S.step = d === 0 ? N : Math.max(1, Math.min(N, S.step + d));
  S.focus = null; S.selRow = snMode().stepAfterReveal ? null : S.step - 1; snRenderFig(); snMarkRow();
}
function snToggleFig() { SN.figOpen = !SN.figOpen; snRenderFig(); }
function snAllOk() { const S = SN.st; return !!S && !!S.marks && S.F.every(f => S.marks[f.k]); }
function snGradeNow() {
  const S = SN.st, M = snMode();
  if (M.grade) { const g = M.grade(S); S.marks = g.marks; S.whys = g.whys || {}; S.F.forEach(f => { if (!(f.k in S.marks)) S.marks[f.k] = false; }); }
  else { S.marks = {}; S.whys = {}; S.F.forEach(f => { const v = S.vals[f.k]; S.marks[f.k] = !snBlank(v) && !!f.ok(String(v).trim()); }); }
}
function snCheck() {
  snGradeNow();
  const S = SN.st; S.focus = null; if (!snMode().stepAfterReveal) S.step = S.steps.length;
  snRender();
  const bad = snMain().querySelector('input.sn-in.ng'), res = snMain().querySelector('.pr-result'), box = snMain().querySelector('.sn-left-scroll');
  if (window.innerWidth >= 961 && box && res) box.scrollTop = Math.max(0, res.offsetTop - box.offsetTop - box.clientHeight + res.offsetHeight + 12);
  else if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function snReveal() {
  const S = SN.st; S.revealed = true; S.marks = null; S.whys = {};
  S.F.forEach(f => { S.vals[f.k] = f.ans; });
  S.step = 1; S.focus = null; S.selRow = snMode().stepAfterReveal ? null : 0; SN.figOpen = true;
  snRender();
}
function snKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (snAllOk() || SN.st.revealed) { snGoNext(); snFocusFirst(); return; }
  const ins = [...snMain().querySelectorAll('input.sn-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    // 행이 남는 표(VLSM · 수퍼넷팅): 이미 다 적은 행 다음의 빈 행으로는 건너뛰지 않고 채점
    const M = snMode();
    if (nx && !(M.grade && snRowsBlankRest(nx))) { nx.focus(); return; }
  }
  snCheck();
}
// 다음 빈칸이 '완전히 빈 행'에 있으면 true (빈 행을 비워 두는 것이 정답일 수 있음)
function snRowsBlankRest(inp) { const tr = inp.closest('tr'); return !!tr && [...tr.querySelectorAll('input.sn-in')].every(x => !x.value.trim()) && [...snMain().querySelectorAll('input.sn-in')].some(x => x.value.trim()); }
function snFocusFirst() { const x = snMain().querySelector('input.sn-in'); if (x) x.focus(); }
function snGoField(k) { const el = snMain().querySelector(`input[data-k="${k}"]`); if (el) el.focus(); }
function snActions() {
  return `<button type="button" class="pr-btn indigo" onclick="snCheck()">✅ 채점하기</button>
    <button type="button" class="pr-btn ghost" onclick="snReveal()">👀 풀이 보기</button>
    <button type="button" class="pr-btn" onclick="snGoNext()">${SN.src === 'ex' ? '다음 기출·예제' : '다음 문제'} →</button>
    <span class="sn-khint">Enter: 다음 칸/채점 · Ctrl+Enter: 바로 채점</span>`;
}
function snWhyOf(f) {
  const S = SN.st, v = String(S.vals[f.k] || '').trim();
  if (S.whys && S.whys[f.k]) return S.whys[f.k];
  if (!v) return '빈칸 — ' + escHtml(f.hint || '');
  return (f.why && f.why(v)) || escHtml(f.hint || '');
}
function snResult() {
  const S = SN.st; if (!S.marks) return '';
  const ok = S.F.filter(f => S.marks[f.k]).length, all = S.F.length;
  if (ok === all) return `<div class="pr-result good">⭕ ${all}칸 모두 맞았습니다. Enter = 다음 문제</div>`;
  const bad = S.F.filter(f => !S.marks[f.k]);
  const li = bad.slice(0, 7).map(f => `<li onclick="snGoField('${f.k}')"><b>${escHtml(f.lab)}</b> — ${snWhyOf(f)}</li>`).join('');
  return `<div class="pr-result bad">${ok} / ${all}칸 맞음. 줄을 누르면 그 칸으로 가고 오른쪽 그림이 짚어 줍니다.<ul class="sn-res-list">${li}</ul>${bad.length > 7 ? `<div>… 외 ${bad.length - 7}칸</div>` : ''}</div>`;
}
function snSolution() {
  const S = SN.st; if (!S.revealed) return '';
  return `<div class="pr-answer"><b>풀이</b> — 그림 위 ◀ ▶ 로 한 단계씩 넘겨 보세요.<ol class="sn-sol">${S.steps.map(s => `<li>${s.how}</li>`).join('')}</ol></div>`;
}
function snWhyBox() {
  const S = SN.st, f = S.focus && snField(S.focus);
  if (f) {
    const v = String(S.vals[f.k] || '').trim();
    if (S.revealed) return `<div class="sn-why ok">${escHtml(f.lab)}: ${f.how}</div>`;
    if (S.marks && f.k in S.marks) {
      if (S.marks[f.k]) return `<div class="sn-why ok">⭕ ${escHtml(f.lab)} — ${f.how}</div>`;
      return `<div class="sn-why ng">❌ ${escHtml(f.lab)}${v ? ` (적은 값 <b class="m">${escHtml(v)}</b>)` : ''} — ${snWhyOf(f)}</div>`;
    }
    return `<div class="sn-why">💡 ${escHtml(f.lab)} — ${escHtml(f.hint || '')}</div>`;
  }
  const s = S.steps[S.step - 1];
  if (S.revealed && s) return `<div class="sn-why ok">${S.step}. ${s.how}</div>`;
  return `<div class="sn-why">칸을 누르면 그 칸이 그림 어디인지, 어떤 규칙을 쓰는지 알려 줍니다.</div>`;
}
function snRenderFig() {
  const el = document.getElementById('sn-fig'); if (!el) return;
  const S = SN.st, M = snMode(), N = S.steps.length, cur = S.steps[S.step - 1], stepOn = !M.stepAfterReveal || S.revealed;
  el.innerHTML = `<div class="sn-fig-hd"><h4>🖼️ 그림 <span class="sn-fignm">— ${escHtml(M.figName)}</span></h4>
      <button type="button" class="sn-fig-toggle" aria-expanded="${SN.figOpen ? 'true' : 'false'}" onclick="snToggleFig()">${SN.figOpen ? '그림 접기 ▲' : '그림 보기 ▼'}</button></div>
    <div class="sn-fig-body"${SN.figOpen ? '' : ' hidden'}>
      ${stepOn ? `<div class="sn-stepper"><button type="button" onclick="snStep(-1)" aria-label="이전 단계">◀</button><button type="button" onclick="snStep(1)" aria-label="다음 단계">▶</button><button type="button" onclick="snStep(0)">전체</button>
        <span class="lab">${S.step} / ${N} · ${escHtml(String(cur ? cur.lab : '').replace(/<[^>]+>/g, ''))}</span></div>` : '<div class="sn-stepper"><span class="lab" style="color:var(--sub);font-weight:500">단계별 풀이는 👀 풀이 보기 뒤에 ◀ ▶ 로 넘겨 봅니다.</span></div>'}
      ${M.fig()}
      ${snWhyBox()}
      ${snSolution()}
    </div>`;
}
function snRender() {
  const S = SN.st, M = snMode();
  const chip = S.tag ? `<span class="pr-chip">${escHtml(S.tag)}</span>` : `<span class="pr-chip">무작위 · ${{ easy: '쉬움', mid: '보통', hard: '어려움' }[SN.opt.diff]}</span>`;
  snMain().innerHTML = `<div class="pr-card sn-card"><div class="sn-split">
      <div class="sn-left"><div class="sn-left-scroll">
          <div class="sn-qhead"><h3 class="pr-h">${M.title}</h3>${chip}</div>
          ${M.given()}
          <div class="sn-qa">${M.table()}</div>
          ${snResult()}
        </div>
        <div class="sn-actbar">${snActions()}</div></div>
      <div class="sn-fig" id="sn-fig"></div>
    </div></div>`;
  snRenderFig(); snMarkRow(); snFitLayout();
}

registerPractice({
  id: 'subnet', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🧮', title: '서브넷팅 · VLSM · 수퍼넷팅 연습',
  desc: '주소 분석, 마스크 변환, 고정 길이 서브넷팅, 그림에서 서브넷을 찾는 VLSM 표(2019 기출형), 여러 블록으로 나누는 수퍼넷팅(2020 · 2025 기출형)을 무작위 문제로 풉니다. 왼쪽에 답, 오른쪽에 비트 · 주소 막대 그림',
  mount: snMount,
  onEnter(e) {
    if (!SN || !SN.st) return;
    if (snAllOk() || SN.st.revealed) { e.preventDefault(); snGoNext(); snFocusFirst(); }
  },
});
