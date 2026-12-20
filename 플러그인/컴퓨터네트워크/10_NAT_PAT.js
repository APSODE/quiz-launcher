// 10_NAT_PAT.js — quiz_launcher 플러그인: NAT · PAT(주소 · 포트 변환) — 패킷 주소 따라가기 / 변환표 만들기 / 주소 이름 붙이기
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. ④ 탭은 DHCP(p.24 ~ 42) 메시지 흐름. 최상위 이름은 모두 nat / NAT 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg).
//
// 수업 기준 (lecture/컴퓨터네트워크/7장/추가4_NAT DHCP.ppt, 쪽 번호는 슬라이드 아래 "- N -")
//   p.6   공인주소: 중복 안 됨 · 허가 · 비용 / 사설주소: 사설망 안에서만, 사설망이 다르면 같은 주소 가능, 무료, 인터넷 불가
//   p.7   사설 대역: 10.0.0.0/8 · 172.16.0.0/12 (172.16 ~ 172.31) · 192.168.0.0/16
//   p.8   NAT = 사설 IP → 공인 IP 변환(나갈 때), 공인 IP → 사설 IP 변환(들어올 때). NAT Table 사설 IP | 공인 IP
//   p.9   장점: 공인 IP 절감, 내부 IP 를 숨겨 보안 향상 / 단점: 처리 지연, 패킷 추적 어려움, 외부에서 내부 접근 어려움
//   p.10~11 Inside Local(내부 실제 · 사설, 출발지 NAT 변환 전) · Inside Global(나갈 때 변환할 공인, 변환 후)
//           Outside Global(목적지가 쓰는 공인, 목적지 NAT 외부) · Outside Local(목적지 실제 · 사설, 목적지 NAT 내부)
//           목적지가 공인 IP 를 쓰면 Outside Global = Outside Local
//   p.12  정적 1:1 (내부 수만큼 공인 필요, 외부에서 내부 접속할 때) · 동적 1:1 풀 (공인 수만큼만 동시 할당)
//         · NAT 오버로딩 = PAT: IP 주소와 TCP/UDP 포트 번호로 변환, 공인 IP 하나를 여러 컴퓨터가 공유(1:n)
//   p.13  정적 NAT: 미리 1:1 매핑, 외부에서 먼저 접속해야 할 때(DNS · 이메일 서버)
//   p.14  정적 예: 54.4.5.9:7772 → 73.8.2.33:80 이 NAT 를 지나 DST 10.2.2.33:80 / 응답 SRC 10.2.2.33:80 → 73.8.2.33:80 (포트 그대로)
//   p.15  동적 NAT: 풀 관리, 인터넷 통신할 때 동적 할당, 공인 IP 수만큼만 동시 할당
//   p.16  동적 예: 풀 54.5.4.1 ~ 54.5.4.3, A .71:1111 → 54.5.4.1:1111, B → .2, C → .3, D(.74:4444) → no IP available (포트 그대로)
//   p.17  PAT: 컴퓨터마다 포트 번호를 다르게, 포트 번호로 컴퓨터 구분(같은 공인 IP · 다른 포트), 약 64000 개
//   p.18  PAT 표: 사설 IP | 포트 | 공인 IP | 포트 — 192.168.0.2:111 → 212.31.126.65:1111, .2:222 → :1222, .3:333 → :1333 (넷째 줄 444 → 1444)
//   p.19  PAT 나가는 예: A 10.6.6.61:2222 → 82.6.4.2:443 ⇒ SRC 32.8.2.66:7777 / B 10.6.6.62:3333 → 28.2.4.6:80 ⇒ 32.8.2.66:8888
//         / C 10.6.6.63:3333 → 28.2.4.6:80 ⇒ 32.8.2.66:9999 (B · C 사설 포트가 같아도 공인 포트가 다름). 목적지는 그대로
//   p.20  PAT 응답 예: 82.6.4.2:443 → 32.8.2.66:7777 ⇒ DST 10.6.6.61:2222 (같은 표로 되돌림, 출발지는 그대로)
//   p.21~22 서버 트래픽 분산: 공인 212.31.126.65 로 온 요청을 192.168.0.2 또는 .3 으로 (랜덤 · 순차 등)
//
//   슬라이드에 없는 것(만들지 않음 — 문제에서 값을 준다):
//     · PAT 가 공인 포트를 어떻게 고르는지 → 규칙 없음(7777 · 8888 · 9999, 1111 · 1222 · 1333). 공인 포트는 늘 문제에서 준다.
//     · 동적 NAT 풀에서 어느 주소를 먼저 주는지 → p.16 예는 앞 주소부터지만 규칙 문장은 없음 → ② 탭은 '앞 주소부터 차례로'를 문제 조건으로 적는다.
//     · 표에 없는 바깥 패킷이 들어오면 버리는지 → 문장 없음(p.9 '외부에서 내부 접근 어려움' 뿐) → 문제로 내지 않는다.
//     · 같은 사설 IP:포트가 다시 나갈 때 줄을 다시 쓰는지 → 문장 없음 → 같은 출발지를 두 번 내보내는 문제는 내지 않는다.
//
// 기출 (2026-12-18 정답_대조표): 표를 채우는 계산 문항은 없고 모두 OX · 빈칸이다(PAT 문장이 다섯 해 반복).
// 연습 메뉴에는 OX · 빈칸 · 용어 문항을 넣지 않는다(2026-12-19 · 21 사용자 확정) — 계산 · 표 채우기 · 단계 추적만.
//   예전 '① 기출 OX · 빈칸' 탭(OX 25 + 빈칸 6, 기출 2018 ⑨ · 2020 ④ · 2021 ② · 2024 ⑫ · 2025 ⑦ · 2025 빈칸 2-③ 포함)은 지웠다
//   → ~/.local/share/quiz-tools/mockups/cn-ox-removed-2026-12-21/REMOVED.md   같은 개념은 아래 ① ~ ③ 탭에서 계산 · 추적으로 연습한다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 검사 tools/cn-nat-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   natParseIp(s)          '10.6.6.61' → '10.6.6.61' (앞 0 · 공백 정리, 실패 null)
//   natParsePort(s)        '7,777' · ' 80 ' → 수 (0~65535, 실패 null)
//   natIsPrivate(ip)       p.7 사설 대역인가
//   natSwap(p)             응답 패킷: 출발지 ↔ 목적지
//   natFindRow(cfg, dir, ip, port)   변환표에서 줄 찾기 (dir 'out' = 사설 쪽으로 찾기, 'in' = 공인 쪽으로 찾기; PAT 는 IP 와 포트 둘 다)
//   natTranslate(cfg, p, dir)        NAT 를 지날 때: 'out' 은 출발지를, 'in' 은 목적지를 표대로 바꾼다 → { p, row } (줄 없음 → { p: null, row: null })
//                                    cfg = { kind: 'pat' | 'dyn' | 'static', rows: [{ li, lp, gi, gp }] }  (dyn · static 은 lp · gp 없음 = 포트 그대로)
//   natLegs(cfg, start, dir)          ① 탭: 처음 패킷 → [ⓐ NAT 를 지난 뒤, ⓑ 상대의 응답(같은 쪽), ⓒ 응답이 NAT 를 지난 뒤]
//   natSimulate(setup, events)        ② 탭: 사건을 차례로 돌려 줄이 언제 생기는지 → { steps: [{ isNew, fail, row }], rows }
//                                     setup = { kind: 'pat' | 'dyn', pub, ports: [...] (PAT 공인 포트, 문제에서 줌), pool: [...] (동적 풀, 앞부터 차례로 — 문제 조건) }
//                                     events: { t: 'out', sip, sp, dip, dp } · { t: 'resp', ref: 앞 사건 번호 }
//   natPktCheck(field, raw, c)        ① 칸 채점 + 실수 안내 → { ok, why }  field = 'sip' | 'sp' | 'dip' | 'dp'
//   natSimCheck(field, raw, c)        ② 칸 채점 + 실수 안내  field = 'new' | 'gi' | 'gp'
//   natRoleParse(s) · natRoleCheck(raw, c)   ③ 주소 이름 (IL · IG · OG · OL)
// ════════════════════════════════════════════════════════
function natParseIp(s) {
  const t = String(s == null ? '' : s).trim();
  const m = t.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const a = m.slice(1).map(Number);
  return a.every(x => x <= 255) ? a.join('.') : null;
}
function natParsePort(s) {
  const t = String(s == null ? '' : s).trim().replace(/^:/, '').replace(/,/g, '');
  if (!/^\d{1,5}$/.test(t)) return null;
  const v = Number(t);
  return v <= 65535 ? v : null;
}
function natIsPrivate(ip) {
  const a = String(ip).split('.').map(Number);
  return a[0] === 10 || (a[0] === 172 && a[1] >= 16 && a[1] <= 31) || (a[0] === 192 && a[1] === 168);
}
function natEp(ip, port) { return port == null ? ip : `${ip}:${port}`; }
function natSwap(p) { return { sip: p.dip, sp: p.dp, dip: p.sip, dp: p.sp }; }
function natFindRow(cfg, dir, ip, port) {
  const pat = cfg.kind === 'pat';
  return cfg.rows.find(r => dir === 'out' ? r.li === ip && (!pat || r.lp === port) : r.gi === ip && (!pat || r.gp === port)) || null;
}
function natTranslate(cfg, p, dir) {
  const pat = cfg.kind === 'pat';
  const row = dir === 'out' ? natFindRow(cfg, 'out', p.sip, p.sp) : natFindRow(cfg, 'in', p.dip, p.dp);
  if (!row) return { p: null, row: null };
  const q = Object.assign({}, p);
  if (dir === 'out') { q.sip = row.gi; if (pat) q.sp = row.gp; }
  else { q.dip = row.li; if (pat) q.dp = row.lp; }
  return { p: q, row };
}
function natLegs(cfg, start, dir) {
  const back = dir === 'out' ? 'in' : 'out';
  const a = natTranslate(cfg, start, dir);
  if (!a.p) return null;
  const b = natSwap(a.p), c = natTranslate(cfg, b, back);
  return { legs: [a.p, b, c.p], row: a.row };
}
function natSimulate(setup, events) {
  const rows = [], steps = [];
  let used = 0;                                   // PAT: 쓴 공인 포트 수 · 동적: 쓴 풀 주소 수
  events.forEach((e, i) => {
    if (e.t === 'resp') { const k = steps[e.ref]; steps.push({ isNew: false, fail: false, row: k ? k.row : null }); return; }
    if (setup.kind === 'pat') {
      const row = { li: e.sip, lp: e.sp, gi: setup.pub, gp: setup.ports[used++] };
      rows.push(row); steps.push({ isNew: true, fail: false, row });
    } else if (used < setup.pool.length) {
      const row = { li: e.sip, gi: setup.pool[used++] };
      rows.push(row); steps.push({ isNew: true, fail: false, row });
    } else steps.push({ isNew: false, fail: true, row: null });
  });
  return { steps, rows };
}

const NAT_FIELD = { sip: '출발지 IP', sp: '출발지 포트', dip: '목적지 IP', dp: '목적지 포트' };
const NAT_NO = { ok: false, why: '' };
// ① 칸 채점. c = { ans(정답 패킷), prev(이 단계 바로 앞 패킷), op: 'out' | 'in' | 'swap', kind, rows, row(이 대화의 줄), hosts(이름표: ip → 'A') }
function natPktCheck(field, raw, c) {
  const blank = String(raw == null ? '' : raw).trim() === '';
  if (blank) return { ok: false, why: '빈칸이에요.' };
  const isIp = field === 'sip' || field === 'dip', pat = c.kind === 'pat';
  if (isIp && /:/.test(String(raw))) return { ok: false, why: 'IP 칸에는 주소만 적어요 — 포트는 옆 칸.' };
  const v = isIp ? natParseIp(raw) : natParsePort(raw);
  if (v == null) return { ok: false, why: isIp ? 'IP 주소 형식(예: 32.8.2.66)으로 적어 주세요.' : '포트 번호(0 ~ 65535 숫자)로 적어 주세요.' };
  const want = c.ans[field], prev = c.prev, row = c.row || {}, others = (c.rows || []).filter(r => r !== c.row);
  if (v === want) return { ok: true, why: '' };
  const nm = ip => (c.hosts && c.hosts[ip]) ? `${c.hosts[ip]}(${ip})` : ip;
  const sw = natSwap(c.ans);
  if (c.op === 'swap') {
    if (v === prev[field]) return { ok: false, why: '응답은 출발지와 목적지가 뒤바뀌어요 — 받은 패킷의 출발지가 응답의 목적지 (p.20 · p.14).' };
    if (c.side === 'net' && (field === 'dip' || field === 'dp') && v === (field === 'dip' ? row.li : (pat ? row.lp : null)))
      return { ok: false, why: `인터넷 쪽 응답은 아직 공인 주소로 가요 — 사설 ${field === 'dip' ? '주소' : '포트'}로 바꾸는 건 NAT 를 지난 뒤예요 (p.20: DST 32.8.2.66:7777).` };
    if (c.side === 'in' && (field === 'sip' || field === 'sp') && v === (field === 'sip' ? row.gi : null))
      return { ok: false, why: '내부 서버가 보내는 응답의 출발지는 자기 사설 주소예요 — 공인으로 바꾸는 건 NAT (p.14: SRC 10.2.2.33:80).' };
    return NAT_NO;
  }
  if (v === sw[field]) return { ok: false, why: '출발지와 목적지를 바꿔 적었어요 — 이 단계 패킷을 보내는 쪽이 출발지(SRC)예요.' };
  const changes = c.op === 'out' ? ['sip', 'sp'] : ['dip', 'dp'];
  if (!changes.includes(field)) {
    return { ok: false, why: c.op === 'out'
      ? '나가는 패킷은 출발지만 바뀌어요 — 목적지(바깥 상대)는 NAT 가 건드리지 않아요 (p.19 · p.14).'
      : '들어오는 패킷은 목적지만 바뀌어요 — 출발지(바깥 상대)는 그대로예요 (p.20 · p.14).' };
  }
  const isPort = field === 'sp' || field === 'dp';
  if (isPort && !pat) {
    return { ok: false, why: `${c.kind === 'dyn' ? '동적' : '정적'} NAT 는 IP 만 바꾸고 포트는 그대로예요 (${c.kind === 'dyn' ? 'p.16: .71:1111 → 54.5.4.1:1111' : 'p.14: :80 · :7772 그대로'}).` };
  }
  if (v === prev[field]) {
    if (c.op === 'out') return { ok: false, why: isPort ? `PAT 는 포트도 바꿔요 — 표의 공인 포트 ${want} (p.19: 2222 → 7777).` : `출발지 사설 IP 를 표의 공인 IP 로 바꿔야 해요 — ${want} (p.19: 10.6.6.61 → 32.8.2.66).` };
    return { ok: false, why: isPort ? `PAT 는 목적지 포트도 표의 사설 포트로 되돌려요 — ${want} (p.20: 7777 → 2222).` : `NAT 가 목적지 공인 IP 를 사설 IP 로 되돌려요 — ${want} (p.20 · p.14).` };
  }
  if (isPort) {
    // 사설 포트만 보고 줄을 고른 실수 (p.19 B · C 모두 3333)
    if (c.op === 'out') {
      const same = others.find(r => r.lp === prev.sp && r.gp === v);
      if (same) return { ok: false, why: `사설 포트만 보고 줄을 골랐어요 — ${nm(same.li)} 도 같은 포트 ${same.lp} 를 써요. 사설 IP 와 포트가 둘 다 맞는 줄이 ${want} (p.19 B · C 모두 3333).` };
      if (others.some(r => r.gp === v)) return { ok: false, why: `다른 줄의 공인 포트예요 — ${nm(prev.sip)}:${prev.sp} 의 줄은 ${want}.` };
    } else {
      if (others.some(r => r.lp === v)) return { ok: false, why: `다른 줄의 사설 포트예요 — 공인 ${prev.dip}:${prev.dp} 로 찾은 줄은 ${nm(row.li)}:${want}.` };
    }
    return NAT_NO;
  }
  if (c.op === 'out' && others.some(r => r.gi === v)) return { ok: false, why: `다른 컴퓨터의 줄을 봤어요 — 사설 ${nm(prev.sip)} 의 줄은 ${want}.` };
  if (c.op === 'in') {
    const o = others.find(r => r.li === v);
    if (o) return { ok: false, why: pat ? `공인 IP 만 보고 줄을 골랐어요 — PAT 는 공인 IP 가 하나라 목적지 포트 ${prev.dp} 로 줄을 찾아요 → ${nm(want)} (p.20).` : `다른 컴퓨터의 줄이에요 — 공인 ${prev.dip} 의 줄은 ${nm(want)}.` };
  }
  return NAT_NO;
}

function natParseOX(s) {
  const t = String(s == null ? '' : s).trim().toLowerCase();
  if (/^(o|ㅇ|예|네|y|yes|생김|생긴다|1)$/.test(t)) return true;
  if (/^(x|ㅌ|아니오|아니요|아니|n|no|안생김|0)$/.test(t)) return false;
  return null;
}
function natIsNone(s) { return /^(없음|없다|x|-|—|no ?ip( ?available)?|할당 ?못 ?함|할당 ?안 ?됨|불가|실패)$/i.test(String(s == null ? '' : s).trim()); }
// ② 칸 채점. c = { kind, step(정답 단계), ev(사건), sim, setup, k(사건 번호), rowIndex(새 줄 순번) }
function natSimCheck(field, raw, c) {
  const t = String(raw == null ? '' : raw).trim();
  if (!t) return { ok: false, why: '빈칸이에요.' };
  const st = c.step, ev = c.ev, pat = c.kind === 'pat';
  if (field === 'new') {
    const b = natParseOX(t);
    if (b == null) return { ok: false, why: 'O(새 줄 생김) 또는 X 로 적어요.' };
    if (b === st.isNew) return { ok: true, why: '' };
    if (ev.t === 'resp') return { ok: false, why: '응답 패킷은 있던 줄로 목적지를 되돌릴 뿐 새 줄을 만들지 않아요 (p.20 은 p.19 와 같은 표).' };
    if (st.fail) return { ok: false, why: `풀의 공인 IP ${c.setup.pool.length}개를 이미 다 줘서 할당하지 못해요 — no IP available (p.16 D).` };
    return { ok: false, why: '내부 컴퓨터가 인터넷과 통신을 시작할 때(처음 나가는 패킷) 줄이 생겨요 (p.15 · p.19).' };
  }
  if (st.fail) {
    if (natIsNone(t)) return { ok: true, why: '' };
    return { ok: false, why: `풀 ${c.setup.pool[0]} ~ ${c.setup.pool[c.setup.pool.length - 1]} 을 앞 컴퓨터들이 다 써서 할당받지 못해요 — '없음' (p.16 no IP available).` };
  }
  if (field === 'gi') {
    if (/:/.test(t)) return { ok: false, why: 'IP 칸에는 주소만 적어요 — 포트는 옆 칸.' };
    const v = natParseIp(t);
    if (natIsNone(t)) return { ok: false, why: pat ? 'PAT 는 공인 IP 하나를 모두 함께 써요 — 줄이 생겨요 (p.17).' : '아직 풀에 남은 주소가 있어요 — 할당돼요.' };
    if (v == null) return { ok: false, why: 'IP 주소 형식으로 적어 주세요.' };
    if (v === st.row.gi) return { ok: true, why: '' };
    if (v === st.row.li) return { ok: false, why: '공인 칸에 사설 IP 를 적었어요 — 나갈 때 바뀌는 공인 주소를 적어요.' };
    if (pat) return { ok: false, why: `PAT 는 공인 IP 하나(${c.setup.pub})를 모든 컴퓨터가 함께 써요 (p.17 · p.19).` };
    if (c.setup.pool.includes(v)) return { ok: false, why: `풀 주소는 새 줄이 생길 때마다 앞에서부터 차례로 줘요(문제 조건) — 이 줄은 ${c.rowIndex + 1}번째 새 줄이라 ${st.row.gi}. 응답은 주소를 쓰지 않아요.` };
    return NAT_NO;
  }
  if (field === 'gp') {
    const v = natParsePort(t);
    if (v == null) return { ok: false, why: '포트 번호(숫자)로 적어 주세요.' };
    if (v === st.row.gp) return { ok: true, why: '' };
    if (v === st.row.lp) return { ok: false, why: `PAT 는 사설 포트를 그대로 쓰지 않아요 — 문제에서 준 공인 포트를 새 줄마다 차례로 (${st.row.gp}).` };
    if (c.setup.ports.includes(v)) return { ok: false, why: `공인 포트는 새 줄이 생길 때만 다음 것을 써요 — 이 줄은 ${c.rowIndex + 1}번째 새 줄이라 ${st.row.gp} (응답 · 실패한 사건은 세지 않아요).` };
    return NAT_NO;
  }
  return NAT_NO;
}

// ③ 주소 이름 (p.10 ~ 11)
const NAT_ROLE_NAME = { IL: 'Inside Local', IG: 'Inside Global', OG: 'Outside Global', OL: 'Outside Local' };
function natRoleParse(s) {
  const t = String(s == null ? '' : s).trim().toLowerCase().replace(/[\s_\-·.]/g, '');
  const map = { il: 'IL', insidelocal: 'IL', 인사이드로컬: 'IL', 내부로컬: 'IL', ig: 'IG', insideglobal: 'IG', 인사이드글로벌: 'IG', 내부글로벌: 'IG',
    og: 'OG', outsideglobal: 'OG', 아웃사이드글로벌: 'OG', 외부글로벌: 'OG', ol: 'OL', outsidelocal: 'OL', 아웃사이드로컬: 'OL', 외부로컬: 'OL' };
  return map[t] || null;
}
// c = { want: ['OG'] 또는 ['OG', 'OL'](목적지가 공인 IP 를 쓸 때 둘이 같음), side: 'in' | 'out', priv: 사설 주소인가 }
function natRoleCheck(raw, c) {
  if (!String(raw == null ? '' : raw).trim()) return { ok: false, why: '빈칸이에요.' };
  const r = natRoleParse(raw);
  if (!r) return { ok: false, why: 'IL · IG · OG · OL (또는 Inside Local 처럼 전체 이름)으로 적어요.' };
  if (c.want.includes(r)) return { ok: true, why: '' };
  const w = c.want[0];
  if (r[0] !== w[0]) return { ok: false, why: `${w[0] === 'I' ? '출발지 쪽(보내는 컴퓨터 쪽)이라 Inside' : '목적지 쪽이라 Outside'} 예요 — Inside / Outside 는 출발지 · 목적지 쪽 구분 (p.10 ~ 11 그림).` };
  return { ok: false, why: w[1] === 'L' ? '실제 컴퓨터가 쓰는 사설 주소(NAT 안쪽)라 Local 이에요 (p.10).' : 'NAT 바깥(인터넷 쪽)에서 쓰는 공인 주소라 Global 이에요 (p.10).' };
}

// ════════════════════════════════════════════════════════
//  수업 예제 (슬라이드 숫자 그대로)
// ════════════════════════════════════════════════════════
const NAT_EXAMPLES = {
  // p.19 ~ 20 (Dynamic PAT 10.6.6.0/24 → 32.8.2.66)
  pat: { kind: 'pat', tag: '수업 예제 p.19 ~ 20', net: '10.6.6.0/24', pub: '32.8.2.66',
    hosts: [{ n: 'A', ip: '10.6.6.61' }, { n: 'B', ip: '10.6.6.62' }, { n: 'C', ip: '10.6.6.63' }],
    servers: ['82.6.4.2', '28.2.4.6'],
    rows: [{ li: '10.6.6.61', lp: 2222, gi: '32.8.2.66', gp: 7777 }, { li: '10.6.6.62', lp: 3333, gi: '32.8.2.66', gp: 8888 }, { li: '10.6.6.63', lp: 3333, gi: '32.8.2.66', gp: 9999 }],
    dir: 'out', start: { sip: '10.6.6.62', sp: 3333, dip: '28.2.4.6', dp: 80 } },
  // p.16 (Dynamic NAT 10.7.7.0/24, 풀 54.5.4.1 ~ 54.5.4.3)
  dyn: { kind: 'dyn', tag: '수업 예제 p.16', net: '10.7.7.0/24', pool: ['54.5.4.1', '54.5.4.2', '54.5.4.3'],
    hosts: [{ n: 'A', ip: '10.7.7.71' }, { n: 'B', ip: '10.7.7.72' }, { n: 'C', ip: '10.7.7.73' }],
    servers: ['86.8.6.6', '86.8.6.7', '86.8.6.8'],
    rows: [{ li: '10.7.7.71', gi: '54.5.4.1' }, { li: '10.7.7.72', gi: '54.5.4.2' }, { li: '10.7.7.73', gi: '54.5.4.3' }],
    dir: 'out', start: { sip: '10.7.7.73', sp: 3333, dip: '86.8.6.8', dp: 443 } },
  // p.14 (Static NAT 10.2.2.33 ↔ 73.8.2.33, 바깥 54.4.5.9 가 먼저 접속)
  static: { kind: 'static', tag: '수업 예제 p.14', net: '10.2.2.0/24',
    hosts: [{ n: '서버', ip: '10.2.2.33' }], servers: ['54.4.5.9'],
    rows: [{ li: '10.2.2.33', gi: '73.8.2.33' }],
    dir: 'in', start: { sip: '54.4.5.9', sp: 7772, dip: '73.8.2.33', dp: 80 } },
  // ② 수업 예제: p.16 사건 순서(A · B · C · D) / p.19 사건 순서(A · B · C)에 응답 하나
  simDyn: { tag: '수업 예제 p.16', setup: { kind: 'dyn', pool: ['54.5.4.1', '54.5.4.2', '54.5.4.3'] }, net: '10.7.7.0/24',
    hosts: [{ n: 'A', ip: '10.7.7.71' }, { n: 'B', ip: '10.7.7.72' }, { n: 'C', ip: '10.7.7.73' }, { n: 'D', ip: '10.7.7.74' }],
    events: [{ t: 'out', sip: '10.7.7.71', sp: 1111, dip: '86.8.6.6', dp: 443 }, { t: 'out', sip: '10.7.7.72', sp: 2222, dip: '86.8.6.7', dp: 443 },
      { t: 'out', sip: '10.7.7.73', sp: 3333, dip: '86.8.6.8', dp: 443 }, { t: 'out', sip: '10.7.7.74', sp: 4444, dip: '86.8.6.9', dp: 443 }] },
  simPat: { tag: '수업 예제 p.19 ~ 20', setup: { kind: 'pat', pub: '32.8.2.66', ports: [7777, 8888, 9999] }, net: '10.6.6.0/24',
    hosts: [{ n: 'A', ip: '10.6.6.61' }, { n: 'B', ip: '10.6.6.62' }, { n: 'C', ip: '10.6.6.63' }],
    events: [{ t: 'out', sip: '10.6.6.61', sp: 2222, dip: '82.6.4.2', dp: 443 }, { t: 'resp', ref: 0 }, { t: 'out', sip: '10.6.6.62', sp: 3333, dip: '28.2.4.6', dp: 80 },
      { t: 'out', sip: '10.6.6.63', sp: 3333, dip: '28.2.4.6', dp: 80 }] },
};

// ════════════════════════════════════════════════════════
//  무작위 문제
// ════════════════════════════════════════════════════════
const NAT_PUB1 = [28, 32, 54, 58, 61, 73, 82, 86, 110, 118, 121, 125, 175, 203, 210, 211, 212, 220];
const NAT_DPORTS = [80, 443];          // p.14 ~ 20 예제의 목적지 포트
function natPick(a) { return a[prRand(0, a.length - 1)]; }
function natShuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = prRand(0, i); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
function natNetPre() {
  const k = prRand(0, 2);
  if (k === 0) return `10.${prRand(0, 255)}.${prRand(0, 255)}.`;
  if (k === 1) return `172.${prRand(16, 31)}.${prRand(0, 255)}.`;
  return `192.168.${prRand(0, 255)}.`;
}
function natPub(used) {
  for (;;) { const ip = `${natPick(NAT_PUB1)}.${prRand(1, 254)}.${prRand(0, 254)}.${prRand(1, 254)}`; if (!used.has(ip)) { used.add(ip); return ip; } }
}
function natPort(used) {
  for (;;) {
    const p = Math.random() < 0.35 ? prRand(1, 9) * 1111 : prRand(1025, 65000);
    if (!used.has(p)) { used.add(p); return p; }
  }
}
function natHosts(n, pre) {
  const last = new Set(), out = [];
  while (out.length < n) { const x = prRand(2, 254); if (!last.has(x)) { last.add(x); out.push({ n: 'ABCDEF'[out.length], ip: pre + x }); } }
  return out;
}
// ① 패킷 따라가기 문제
function natNewPktCase(kind) {
  const pre = natNetPre(), usedIp = new Set(), usedPort = new Set(NAT_DPORTS);
  if (kind === 'static') {
    const n = prRand(1, 2), hosts = natHosts(n, pre).map((h, i) => ({ n: n === 1 ? '서버' : `서버${i + 1}`, ip: h.ip }));
    const rows = hosts.map(h => ({ li: h.ip, gi: natPub(usedIp) }));
    const servers = [natPub(usedIp)], pick = natPick(rows);
    if (Math.random() < 0.6) return { kind, net: pre + '0/24', hosts, servers, rows, dir: 'in', start: { sip: servers[0], sp: natPort(usedPort), dip: pick.gi, dp: natPick(NAT_DPORTS) } };
    return { kind, net: pre + '0/24', hosts, servers, rows, dir: 'out', start: { sip: pick.li, sp: natPort(usedPort), dip: servers[0], dp: natPick(NAT_DPORTS) } };
  }
  const n = 3, hosts = natHosts(n, pre), servers = [natPub(usedIp), natPub(usedIp)];
  if (kind === 'dyn') {
    const base = natPub(usedIp).split('.'), s = prRand(1, 240);
    const rows = hosts.map((h, i) => ({ li: h.ip, gi: `${base[0]}.${base[1]}.${base[2]}.${s + i}` }));
    const pick = natPick(rows);
    return { kind, net: pre + '0/24', pool: rows.map(r => r.gi), hosts, servers, rows, dir: 'out', start: { sip: pick.li, sp: natPort(usedPort), dip: natPick(servers), dp: natPick(NAT_DPORTS) } };
  }
  // PAT: 사설 포트가 겹치는 두 컴퓨터(p.19 B · C)를 자주 넣는다
  const pub = natPub(usedIp), lps = hosts.map(() => natPort(usedPort));
  const dup = Math.random() < 0.65;
  if (dup) lps[2] = lps[1];
  const rows = hosts.map((h, i) => ({ li: h.ip, lp: lps[i], gi: pub, gp: natPort(usedPort) }));
  if (Math.random() < 0.3) { const h = hosts[0]; rows.push({ li: h.ip, lp: natPort(usedPort), gi: pub, gp: natPort(usedPort) }); }   // p.18 처럼 한 컴퓨터 두 줄
  const order = natShuffle(rows), pick = dup && Math.random() < 0.7 ? rows[prRand(1, 2)] : natPick(rows);
  return { kind, net: pre + '0/24', pub, hosts, servers, rows: order, dir: 'out', start: { sip: pick.li, sp: pick.lp, dip: natPick(servers), dp: natPick(NAT_DPORTS) } };
}
// ② 변환표 만들기 문제
function natNewSimCase(kind) {
  const pre = natNetPre(), usedIp = new Set(), usedPort = new Set(NAT_DPORTS);
  if (kind === 'dyn') {
    const poolN = prRand(2, 3), hostN = poolN + (Math.random() < 0.7 ? 1 : 0), hosts = natHosts(hostN, pre);
    const base = natPub(usedIp).split('.'), s = prRand(1, 240), pool = Array.from({ length: poolN }, (_, i) => `${base[0]}.${base[1]}.${base[2]}.${s + i}`);
    const servers = [natPub(usedIp), natPub(usedIp), natPub(usedIp)];
    const events = natShuffle(hosts).map(h => ({ t: 'out', sip: h.ip, sp: natPort(usedPort), dip: natPick(servers), dp: natPick(NAT_DPORTS) }));
    natAddResp(events, prRand(1, 2));
    return { setup: { kind, pool }, net: pre + '0/24', hosts, events };
  }
  const hosts = natHosts(3, pre), pub = natPub(usedIp), servers = [natPub(usedIp), natPub(usedIp)];
  const outs = hosts.map(h => ({ t: 'out', sip: h.ip, sp: natPort(usedPort), dip: natPick(servers), dp: natPick(NAT_DPORTS) }));
  if (Math.random() < 0.6) outs[2].sp = outs[1].sp;                         // p.19 B · C 같은 사설 포트
  if (Math.random() < 0.35) outs.push({ t: 'out', sip: hosts[0].ip, sp: natPort(usedPort), dip: natPick(servers), dp: natPick(NAT_DPORTS) });   // p.18 한 컴퓨터 두 포트
  const events = natShuffle(outs);
  natAddResp(events, prRand(1, 2));
  const nOut = events.filter(e => e.t === 'out').length;
  return { setup: { kind: 'pat', pub, ports: Array.from({ length: nOut }, () => natPort(usedPort)) }, net: pre + '0/24', hosts, events };
}
// 응답 사건 끼워 넣기 (앞의 나가는 사건에 대한 응답, 바로 뒤가 아니어도 됨)
function natAddResp(events, k) {
  for (let j = 0; j < k; j++) {
    const outs = events.map((e, i) => [e, i]).filter(([e]) => e.t === 'out');
    const [, ref] = natPick(outs.slice(0, Math.max(1, outs.length - 1)));
    const at = prRand(ref + 1, events.length);
    events.splice(at, 0, { t: 'resp', ref: -1, _ref: events[ref] });
  }
  events.forEach(e => { if (e.t === 'resp') e.ref = events.indexOf(e._ref); });
  events.forEach(e => { delete e._ref; });
}
// ③ 주소 이름 문제 (p.11 그림: 출발지 — NAT — 인터넷 — NAT — 목적지)
function natNewRoleCase() {
  const usedIp = new Set(), destNat = Math.random() < 0.65;
  const a = natNetPre() + prRand(2, 254), ig = natPub(usedIp), og = natPub(usedIp);
  let ol = og;
  if (destNat) { for (;;) { ol = natNetPre() + prRand(2, 254); if (ol !== a) break; } }
  const items = [{ ip: a, want: ['IL'], d: 'A' }, { ip: ig, want: ['IG'], d: 'NAT1' }, { ip: og, want: destNat ? ['OG'] : ['OG', 'OL'], d: destNat ? 'NAT2' : 'S' }];
  if (destNat) items.push({ ip: ol, want: ['OL'], d: 'S' });
  return { destNat, a, ig, og, ol, items: natShuffle(items) };
}

// ════════════════════════════════════════════════════════
//  ④ DHCP 메시지 흐름 추적 (순수 함수 — 검사 tools/cn-nat-check.js)
//   수업 기준 (같은 ppt, 쪽 번호는 슬라이드 아래 "- N -")
//   p.24      DHCP = 동적 IP 할당 · 임대(Lease) · UDP 포트 67(서버) · 68(클라이언트)
//   p.27 ~ 29 Discover: 단말 → 서버 찾기 · 브로드캐스트 (Dst MAC FF:FF:FF:FF:FF:FF) · 출발지 0.0.0.0:68 → 255.255.255.255:67 · 페이로드 Client MAC
//             Offer: 서버 → 단말 · 서버 IP:67 → 255.255.255.255:68 · 페이로드 Your IP · Server Identifier (서버가 둘 이상일 수 있어 각자 자기 IP 를 넣음)
//   p.30 ~ 31 Request: 단말이 서버 하나를 골라 요청 · 브로드캐스트(이유: 다른 서버에게 제안한 주소 할당을 유보) · 0.0.0.0:68 → 255.255.255.255:67
//             페이로드 Requested IP Address(= Offer 의 Your IP) · DHCP Server Identifier(= 고른 서버 IP)
//   p.32 ~ 33 ACK: 서버 → 단말 · Offer 와 같은 정보 · 서버 IP:67 → 255.255.255.255:68 (예제 표는 브로드캐스트)
//   p.34      교환 예: Discover → Offer → Request → ACK, IP 1.1.1.10 할당 뒤 인터넷
//   p.35 ~ 42 Relay Agent: 서버가 다른 서브넷이면 단말의 브로드캐스트를 받아 서버로 유니캐스트 중계. 요약 p.38 (SIP=Relay · DIP=서버 / SIP=서버 · DIP=Relay 후 단말에게 브로드캐스트)
//             예(p.39 ~ 42): PC m1 · Relay 단말 쪽 1.1.1.254(m2) · 서버 쪽 100.1.1.254(m3) · 서버 100.1.1.1(m5)
//             서버 쪽 Discover/Request: SMAC m3 · DMAC m5 · SIP 100.1.1.254 · DIP 100.1.1.1 · 68 → 67, giaddr = Relay 단말 쪽 IP
//             서버 쪽 Offer/ACK: SMAC m5 · DMAC m3 · SIP 100.1.1.1 · DIP 1.1.1.254(Relay 단말 쪽) · 67 → 68
//             단말 쪽 Offer/ACK: SMAC m2 · DMAC FF:FF:FF:FF:FF:FF · SIP 1.1.1.254 · DIP 255.255.255.255 · 67 → 68
//   슬라이드에 없는 것(만들지 않음): Broadcast Flag=0 일 때의 유니캐스트 주소(p.28 · 32 에 "또는 유니캐스트" 한 줄뿐) → 문제에서 Flag=1(브로드캐스트)로 고정 ·
//     트랜잭션 ID · 임대 시간 재요청(갱신) · Decline/Release/NAK · 풀에서 어느 주소를 고르는지(문제에서 줌) · Proxy 의 주소 값 · 서버 선택 기준(문제에서 줌)
//   dhParseMac(s)        'm3' · 'FF:FF:FF:FF:FF:FF' · 'ff-ff-ff-ff-ff-ff' → 정리된 글자 (실패 null)
//   dhBuild(c)           사례 → { rows: [{ msg, leg, from, to, sip, dip, smac, dmac, sp, dp, page }], extras: [{ k, ans }] }
//                        c = { mode: 'basic' | 'multi' | 'relay', pc: { mac }, servers: [{ ip, mac }], pick, yi, relay: { dIp, dMac, uIp, uMac } | null }
//   dhCheck(f, raw, row, c) · dhCheckExtra(k, raw, ans, c)    칸 채점 + 실수 안내 → { ok, why }
// ════════════════════════════════════════════════════════
const DH_BC_IP = '255.255.255.255', DH_BC_MAC = 'FF:FF:FF:FF:FF:FF';
function dhParseMac(s) {
  const t = String(s == null ? '' : s).trim().toLowerCase();
  if (/^m\d{1,2}$/.test(t)) return t;
  const h = t.replace(/[:\-\s]/g, '');
  return /^[0-9a-f]{12}$/.test(h) ? h.match(/../g).join(':') : null;
}
function dhMacCanon(m) { return String(m).toLowerCase(); }
function dhBuild(c) {
  const S = c.servers[c.pick], R = c.relay, rows = [], A = DH_BC_IP, B = DH_BC_MAC, m1 = c.pc.mac, multi = c.servers.length > 1;
  const add = (msg, leg, from, to, sip, dip, smac, dmac, sp, dp, page) => rows.push({ msg, leg, from, to, sip, dip, smac, dmac, sp, dp, page });
  if (!R) {
    add('Discover', '', 'pc', multi ? 'all' : 's0', '0.0.0.0', A, m1, B, 68, 67, 27);
    c.servers.forEach((s, i) => add('Offer', '', 's' + i, 'pc', s.ip, A, s.mac, B, 67, 68, 28));
    add('Request', '', 'pc', multi ? 'all' : 's0', '0.0.0.0', A, m1, B, 68, 67, 30);
    add('ACK', '', 's' + c.pick, 'pc', S.ip, A, S.mac, B, 67, 68, 32);
  } else {
    add('Discover', 'A', 'pc', 'relay', '0.0.0.0', A, m1, B, 68, 67, 39);
    add('Discover', 'B', 'relay', 's0', R.uIp, S.ip, R.uMac, S.mac, 68, 67, 39);
    add('Offer', 'B', 's0', 'relay', S.ip, R.dIp, S.mac, R.uMac, 67, 68, 40);
    add('Offer', 'A', 'relay', 'pc', R.dIp, A, R.dMac, B, 67, 68, 40);
    add('Request', 'A', 'pc', 'relay', '0.0.0.0', A, m1, B, 68, 67, 41);
    add('Request', 'B', 'relay', 's0', R.uIp, S.ip, R.uMac, S.mac, 68, 67, 41);
    add('ACK', 'B', 's0', 'relay', S.ip, R.dIp, S.mac, R.uMac, 67, 68, 42);
    add('ACK', 'A', 'relay', 'pc', R.dIp, A, R.dMac, B, 67, 68, 42);
  }
  const extras = [{ k: 'reqip', ans: c.yi }, { k: 'srvid', ans: S.ip }];
  if (R) extras.push({ k: 'giaddr', ans: R.dIp });
  return { rows, extras };
}
const DH_FIELD = { sip: '출발지 IP', dip: '목적지 IP', smac: '출발지 MAC', dmac: '목적지 MAC', sp: '출발지 포트', dp: '목적지 포트' };
const DH_EXTRA = { reqip: 'Request 의 Requested IP Address', srvid: 'Request 의 DHCP Server Identifier', giaddr: '서버에 도착한 Discover 의 Gateway IP (giaddr)' };
function dhCheck(f, raw, row, c) {
  const isIp = f === 'sip' || f === 'dip', isMac = f === 'smac' || f === 'dmac', ans = row[f];
  const v = isIp ? natParseIp(raw) : isMac ? dhParseMac(raw) : natParsePort(raw);
  if (v == null) return { ok: false, why: isIp ? 'IP 형식이 아니에요 (예 1.1.1.254)' : isMac ? 'MAC 은 m1 같은 이름이나 FF:FF:FF:FF:FF:FF 로 쓰세요' : '포트는 숫자로 쓰세요' };
  if (isMac ? v === dhMacCanon(ans) : v === ans) return { ok: true, why: '' };
  return { ok: false, why: dhWhy(f, v, row, c) };
}
function dhWhy(f, v, row, c) {
  const R = c.relay, A = DH_BC_IP, B = dhMacCanon(DH_BC_MAC), toSrv = row.msg === 'Discover' || row.msg === 'Request';
  const fromPc = row.from === 'pc', fromRelay = row.from === 'relay', pg = ` (p.${row.page})`;
  const srvIps = c.servers.map(s => s.ip), srvMacs = c.servers.map(s => dhMacCanon(s.mac)), pcMac = dhMacCanon(c.pc.mac);
  const fb = `슬라이드 p.${row.page} 예제 표를 다시 확인해 보세요.`;
  if (f === 'sp' || f === 'dp') {
    return `UDP 포트는 서버 67 · 클라이언트 68 (p.24). ${toSrv ? '단말 → 서버 방향이라 출발지 68 · 목적지 67' : '서버 쪽에서 단말로 가는 방향이라 출발지 67 · 목적지 68'}${pg}`;
  }
  if (f === 'sip') {
    if (fromPc) {
      if (v === c.yi) return `단말은 ACK 를 받기 전이라 아직 IP 가 없어요 → 출발지 IP 0.0.0.0${pg}`;
      if (v === A) return `255.255.255.255 는 목적지 쪽 값이에요. 단말은 아직 IP 가 없어 출발지는 0.0.0.0${pg}`;
      return `단말은 아직 IP 를 받기 전이라 출발지 IP 는 0.0.0.0${pg}`;
    }
    if (fromRelay) {
      if (v === '0.0.0.0') return `Relay 는 단말의 브로드캐스트를 받아 새 패킷으로 보내요 → 출발지는 Relay 자신의 주소 (p.38)`;
      if (R && row.leg === 'B' && v === R.dIp) return `서버 쪽으로 내보내는 패킷이니 Relay 의 서버 쪽(Uplink) 주소 ${R.uIp}${pg}`;
      if (R && row.leg === 'A' && v === R.uIp) return `단말 쪽으로 내보내는 패킷이니 Relay 의 단말 쪽(Downlink) 주소 ${R.dIp}${pg}`;
      return `출발지는 이 패킷을 내보내는 Relay 인터페이스의 IP${pg}`;
    }
    if (v === c.yi) return `Your IP(할당할 주소)는 페이로드에 들어가요. 출발지 IP 는 이 메시지를 보내는 서버 자신의 주소 ${row.sip}${pg}`;
    if (v === '0.0.0.0' || v === A) return `서버는 자기 IP 가 있어요 → 출발지 IP 는 서버 주소${pg}`;
    return `출발지 IP 는 이 메시지를 보낸 서버 자신의 주소${pg}`;
  }
  if (f === 'dip') {
    if (row.dip === A) {
      if (srvIps.includes(v) || (R && (v === R.uIp || v === R.dIp))) return toSrv ? `단말은 서버 주소를 아직 몰라 브로드캐스트 255.255.255.255 로 보내요${pg}` : `슬라이드 예제는 Broadcast Flag=1 이라 255.255.255.255 로 보내요${pg}`;
      if (v === c.yi) return `Your IP 로 바로 보내지 않고 브로드캐스트 255.255.255.255 (슬라이드 예제, ${row.msg === 'Offer' ? 'p.29' : row.msg === 'ACK' ? 'p.33' : 'p.' + row.page})`;
      return `브로드캐스트 목적지는 255.255.255.255${pg}`;
    }
    if (row.to === 'relay' && R) {
      if (v === A) return `서버는 Relay 에게 유니캐스트로 보내요 (SIP=서버, DIP=Relay Agent, p.38)`;
      if (v === R.uIp) return `서버가 응답을 보낼 곳은 Relay 의 단말 쪽(Downlink) 주소 ${R.dIp} — 슬라이드 그림 기준${pg}`;
      return `목적지는 Relay Agent 의 단말 쪽 주소${pg}`;
    }
    if (v === A) return `Relay 가 브로드캐스트를 유니캐스트로 바꿔 서버로 보내요 → 목적지는 DHCP 서버 주소 (p.38)`;
    return `Relay 는 DHCP 서버로 직접(유니캐스트) 전달해요 → 목적지는 서버 주소${pg}`;
  }
  if (f === 'dmac') {
    if (row.dmac === DH_BC_MAC) {
      if (srvMacs.includes(v) || pcMac === v || (R && (v === dhMacCanon(R.uMac) || v === dhMacCanon(R.dMac)))) {
        if (row.msg === 'Discover') return `Discover 는 브로드캐스트 → 목적지 MAC FF:FF:FF:FF:FF:FF (p.27)`;
        if (row.msg === 'Request') return `Request 도 브로드캐스트 → FF:FF:FF:FF:FF:FF (다른 서버에게 제안한 주소 할당을 유보시키려고, p.30)`;
        return `슬라이드 예제는 Broadcast Flag=1 → 브로드캐스트 FF:FF:FF:FF:FF:FF${pg}`;
      }
      return `브로드캐스트 목적지 MAC 은 FF:FF:FF:FF:FF:FF${pg}`;
    }
    if (v === B) return `Relay 가 유니캐스트로 바꿔 보내므로 목적지 MAC 은 받는 쪽 MAC${pg}`;
    if (R && row.to === 'relay' && v === dhMacCanon(R.dMac)) return `서버 쪽에서 오는 패킷이라 Relay 의 서버 쪽(Uplink) MAC 으로 가요${pg}`;
    return `목적지 MAC 은 이 패킷을 바로 받는 장치(한 칸 옆)의 MAC${pg}`;
  }
  // smac
  if (v === B) return `FF:FF:FF:FF:FF:FF 는 목적지 쪽 값이에요. 출발지 MAC 은 보내는 장치 자신의 MAC${pg}`;
  if (fromPc) return `출발지 MAC 은 단말(클라이언트) 자신의 MAC${pg}`;
  if (fromRelay && R) {
    if (row.leg === 'B' && v === dhMacCanon(R.dMac)) return `서버 쪽으로 내보내니 Relay 의 서버 쪽(Uplink) MAC${pg}`;
    if (row.leg === 'A' && v === dhMacCanon(R.uMac)) return `단말 쪽으로 내보내니 Relay 의 단말 쪽(Downlink) MAC${pg}`;
    return `출발지 MAC 은 패킷을 내보내는 Relay 인터페이스의 MAC${pg}`;
  }
  return fb;
}
function dhCheckExtra(k, raw, ans, c) {
  const v = natParseIp(raw);
  if (v == null) return { ok: false, why: 'IP 형식이 아니에요' };
  if (v === ans) return { ok: true, why: '' };
  if (k === 'reqip') return { ok: false, why: 'Requested IP 는 Offer 의 Your IP(할당해 주겠다고 한 주소)를 그대로 써요 (p.30)' };
  if (k === 'srvid') return { ok: false, why: c.servers.length > 1 ? 'Offer 를 보낸 여러 서버 중 단말이 고른 서버의 IP — 그 서버의 Server Identifier (p.28 · 30)' : 'Request 에는 고른 서버의 IP(Offer 의 Server Identifier)를 써요 (p.30)' };
  return { ok: false, why: v === '0.0.0.0' ? 'PC 가 보낸 Discover 의 giaddr 은 0.0.0.0, Relay 가 서버로 전달하며 자기 단말 쪽(Downlink) IP 를 채워요 (p.39)' : 'giaddr 에는 Relay 의 단말 쪽(Downlink) IP 가 들어가요 (p.39 그림)' };
}
// 풀이 단계 설명 (슬라이드 근거)
function dhExplain(row, c) {
  const R = c.relay, S = c.servers[c.pick], m = row.msg, A = DH_BC_IP;
  const hdr = `SIP <b>${row.sip}</b> · DIP <b>${row.dip}</b> · SMAC <b>${row.smac}</b> · DMAC <b>${row.dmac}</b> · 포트 <b>${row.sp} → ${row.dp}</b>`;
  let why;
  if (!R) {
    if (m === 'Discover') why = `단말은 아직 IP 가 없어 출발지 0.0.0.0, 서버 주소를 몰라 목적지 255.255.255.255 · 브로드캐스트라 DMAC 은 FF:FF:FF:FF:FF:FF. 단말 포트 68 → 서버 포트 67 (p.24 · 27). 페이로드: Client MAC ${c.pc.mac}`;
    else if (m === 'Offer') why = `서버가 보내요: SIP·SMAC 은 서버 자신. Broadcast Flag=1 이라 브로드캐스트(255.255.255.255 · FF:FF:FF:FF:FF:FF), 포트 67 → 68 (p.28 · 29). 페이로드: Your IP ${c.yi} · Server Identifier ${row.sip}`;
    else if (m === 'Request') why = `ACK 를 받기 전이라 아직 0.0.0.0, 브로드캐스트${c.servers.length > 1 ? ' — 고르지 않은 서버에게도 알려 제안한 주소 할당을 유보시키려고' : ''} (p.30 · 31). 페이로드: Requested IP ${c.yi} · Server Identifier ${S.ip}`;
    else why = `선택된 서버가 Offer 와 같은 정보로 보내요. 예제 표는 브로드캐스트, 포트 67 → 68 (p.32 · 33). 페이로드: Your IP ${c.yi}`;
  } else if (m === 'Discover' || m === 'Request') {
    why = row.leg === 'A'
      ? `단말 → Relay: ${m === 'Discover' ? 'Discover 와 같게(0.0.0.0 · 브로드캐스트)' : 'Request 도 브로드캐스트'}. Relay 가 받아 서버로 중계 (p.35 · 38 · ${row.page})`
      : `Relay → 서버: 브로드캐스트를 유니캐스트로 바꿔요 — SIP = Relay 의 서버 쪽(Uplink) IP ${R.uIp}, DIP = 서버, MAC 도 Relay 서버 쪽 ↔ 서버 (p.38 · ${row.page}). giaddr = ${R.dIp}`;
  } else {
    why = row.leg === 'B'
      ? `서버 → Relay: 유니캐스트 — SIP = 서버, DIP = Relay 의 단말 쪽(Downlink) IP ${R.dIp}, DMAC = Relay 서버 쪽 MAC ${R.uMac} (p.38 · ${row.page}, 슬라이드 그림 기준)`
      : `Relay → 단말: 유니캐스트를 브로드캐스트로 바꿔 단말에게 — SIP·SMAC 은 Relay 단말 쪽(Downlink), DIP ${A} · DMAC FF:FF:FF:FF:FF:FF (p.38 · ${row.page})`;
  }
  return { hdr, why };
}
function dhNewCase(lv) {
  const mode = lv === 3 ? 'relay' : lv === 2 ? 'multi' : 'basic';
  const macs = natShuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).map(n => 'm' + n);
  const pre = natNetPre(), yh = prRand(10, 200), yi = pre + yh;
  const hosts = [1, 2, 100, 250, 253, 254].filter(h => h !== yh);
  const c = { mode, lv, pc: { mac: macs[0] }, yi, net: pre + '0/24', relay: null, servers: [], pick: 0 };
  if (mode === 'multi') {
    const hs = natShuffle(hosts).slice(0, 2);
    c.servers = hs.map((h, i) => ({ ip: pre + h, mac: macs[1 + i] }));
    c.pick = prRand(0, 1);
  } else if (mode === 'basic') {
    c.servers = [{ ip: pre + natPick(hosts), mac: macs[1] }];
  } else {
    let pre2 = natNetPre();
    while (pre2 === pre) pre2 = natNetPre();
    const dh = natPick([1, 254]), uh = natPick([1, 254]), sh = natPick([2, 3, 10, 100, 253]);
    c.relay = { dIp: pre + dh, dMac: macs[1], uIp: pre2 + uh, uMac: macs[2] };
    c.servers = [{ ip: pre2 + sh, mac: macs[3] }];
    c.net2 = pre2 + '0/24';
    if (c.relay.dIp === yi) c.relay.dIp = pre + (dh === 1 ? 254 : 1);
  }
  return c;
}
const DH_EXAMPLES = {
  basic: { tag: '수업 예제 p.27 ~ 34', mode: 'basic', lv: 1, pc: { mac: 'm1' }, yi: '1.1.1.10', net: '1.1.1.0/24', relay: null, servers: [{ ip: '1.1.1.254', mac: 'm2' }], pick: 0 },
  relay: { tag: '수업 예제 p.39 ~ 42 (Relay)', mode: 'relay', lv: 3, pc: { mac: 'm1' }, yi: '1.1.1.10', net: '1.1.1.0/24', net2: '100.1.1.0/24', relay: { dIp: '1.1.1.254', dMac: 'm2', uIp: '100.1.1.254', uMac: 'm3' }, servers: [{ ip: '100.1.1.1', mac: 'm5' }], pick: 0 },
};

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let NAT = null;
const NAT_VIEWS = [['pkt', '① 패킷 주소 따라가기'], ['table', '② 변환표 만들기'], ['role', '③ 주소 이름'], ['dhcp', '④ DHCP 메시지 흐름']];
const NAT_KIND_NAME = { pat: 'PAT (NAT 오버로딩)', dyn: '동적 NAT', static: '정적 NAT' };
const NAT_CSS = `
  .nat-in { width: 74px; font-family: var(--mono); }
  .nat-in.ip { width: 132px; }
  .nat-in.ox { width: 52px; text-align: center; }
  .nat-in.role { width: 140px; }
  .nat-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .nat-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .nat-given { font-size: 15px; line-height: 1.8; margin: 0 0 10px; }
  .nat-given .m, .nat-m { font-family: var(--mono); font-weight: 600; }
  .nat-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .nat-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .nat-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .nat-net { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) minmax(0, 1fr); gap: 10px; align-items: stretch; margin: 6px 0 14px; }
  .nat-box { border: 1.5px solid var(--line); border-radius: 12px; padding: 8px 10px; font-size: 13px; line-height: 1.7; }
  .nat-box h4 { margin: 0 0 4px; font-size: 12px; color: var(--sub); }
  .nat-box.in { background: var(--wait-bg); }
  .nat-box.nat { border-color: var(--ink); }
  .nat-box .h { font-family: var(--mono); }
  .nat-tbl { font-size: 13px; }
  .nat-tbl th { white-space: nowrap; }
  .nat-tbl td { font-family: var(--mono); white-space: nowrap; }
  .nat-tbl td.k, .nat-tbl th.k { font-family: var(--sans); font-weight: 700; }
  .nat-tbl td.l { text-align: left; font-family: var(--sans); white-space: normal; }
  .nat-tbl tr.pick td { background: var(--hl); }
  .nat-legs { display: grid; gap: 10px; }
  .nat-leg { border: 1px solid var(--line); border-radius: 12px; padding: 8px 12px; }
  .nat-leg h4 { margin: 0 0 6px; font-size: 14px; }
  .nat-leg h4 small { color: var(--sub); font-weight: 500; }
  .nat-env { display: grid; grid-template-columns: 38px auto 10px auto; gap: 6px 4px; align-items: center; justify-content: start; }
  .nat-env .t { font-size: 12px; font-weight: 700; color: var(--sub); font-family: var(--mono); }
  .nat-env .c { font-family: var(--mono); color: var(--sub); text-align: center; }
  .nat-start { display: inline-grid; grid-template-columns: 38px auto; gap: 2px 6px; font-family: var(--mono); border: 1.5px solid var(--ink); border-radius: 10px; padding: 6px 12px; margin: 2px 0 10px; }
  .nat-start .t { font-size: 12px; font-weight: 700; color: var(--sub); }
  .nat-why { list-style: none; padding: 0; margin: 6px 0 0; }
  .nat-why li { padding: 3px 0; }
  .nat-why li b { font-family: var(--sans); }
  .nat-steps { margin: 6px 0 8px; padding-left: 20px; }
  .nat-steps li { margin: 2px 0; }
  .nat-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  .nat-diag { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; margin: 4px 0 12px; }
  .nat-diag span { border: 1.5px solid var(--line); border-radius: 10px; padding: 4px 10px; font-family: var(--mono); }
  .nat-diag span.cloud { border-style: dashed; font-family: var(--sans); }
  .nat-diag i { font-style: normal; color: var(--sub); }
  /* ④ DHCP — 1366×768 데스크탑 2열 무스크롤 (왼쪽 문제 · 답안표 / 오른쪽 그림) */
  @media (min-width: 961px) {
    .legacy-practice.has-ask:has(.dh-split) { padding-bottom: 0; }
    .legacy-practice:has(.dh-split) .pr-body { padding-top: 8px; padding-bottom: 8px; }
  }
  .legacy-practice:has(.dh-split) .nat-top { padding: 8px 14px 9px; margin-bottom: 8px; }
  .legacy-practice:has(.dh-split) .nat-top .pr-h, .legacy-practice:has(.dh-split) .nat-top .pr-sub { display: none; }
  .nat-opts.dh { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin-top: 6px; }
  .nat-opts.dh .pr-seg button { min-height: 30px; font-size: 12.5px; }
  .dh-card { --dh-pane-h: calc(100vh - 230px); padding: 12px 14px !important; margin-bottom: 0 !important; }
  .dh-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 360px); gap: 14px; align-items: stretch; }
  .dh-left { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: var(--dh-pane-h); }
  .dh-left-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }
  .dh-qhead { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 5px; }
  .dh-qhead .pr-h { margin: 0; font-size: 14.5px; }
  .dh-qhead .pr-chip { margin: 0; }
  .dh-given { font-size: 13px; line-height: 1.6; margin: 0 0 7px; }
  .dh-given .m { font-family: var(--mono); font-weight: 600; }
  .dh-t { font-size: 12px; width: 100%; }
  .nat-tbl.dh-t th { white-space: nowrap; padding: 3px 3px; font-size: 11.5px; }
  .nat-tbl.dh-t td { padding: 1px 3px; }
  .dh-t td.no { font-family: var(--sans); text-align: left; white-space: nowrap; font-size: 12px; padding-right: 2px; }
  .dh-t td.no small { display: block; color: var(--sub); font-size: 10.5px; }
  .dh-t tr { cursor: pointer; }
  .dh-t tr.pick td { background: var(--hl); }
  .dh-t .nat-in { font-size: 12px !important; padding: 1px 4px !important; height: 27px !important; min-height: 0 !important; }
  .dh-t .nat-in.ip { width: 118px; }
  .dh-t .nat-in.mac { width: 130px; }
  .dh-t .nat-in.pt { width: 40px; text-align: center; padding: 1px 2px !important; }
  .dh-t .nat-in[readonly] { background: var(--hl); }
  .dh-xs { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 8px 0 4px; font-size: 12.5px; }
  .dh-x { display: inline-flex; align-items: center; gap: 6px; }
  .dh-x .nat-in.ip { width: 110px; height: 27px !important; min-height: 0 !important; padding: 1px 4px !important; font-size: 12.5px !important; }
  .dh-actbar { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 9px; margin-top: 8px; border-top: 1px solid var(--line2); background: var(--card); }
  .dh-actbar .pr-btn { min-height: 38px; padding: 0 14px; font-size: 13.5px; border-radius: 11px; }
  .dh-actbar .dh-khint { margin-left: auto; font-size: 11.5px; color: var(--faint); white-space: nowrap; }
  .dh-left .pr-result { margin-top: 8px; padding: 8px 12px; font-size: 12.5px; }
  .dh-fig { display: flex; flex-direction: column; min-width: 0; min-height: 0; max-height: var(--dh-pane-h); overflow-y: auto; overscroll-behavior: contain;
    border: 1px solid var(--line); border-radius: 14px; padding: 9px 10px 10px; background: var(--card); }
  .dh-fig-hd { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
  .dh-fig-hd h4 { font-size: 12px; color: var(--sub); font-weight: 700; margin: 0; }
  .dh-fig-hd .dh-fignm { font-weight: 500; }
  .dh-fig-toggle { display: none; border: 1px solid var(--off-line); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 3px 9px; font: 700 12px var(--sans); cursor: pointer; }
  .dh-stepper { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; margin: 2px 0 4px; font-size: 12px; color: var(--sub); }
  .dh-stepper button { border: 1px solid var(--off-line); background: var(--card); border-radius: 8px; min-width: 32px; min-height: 28px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; line-height: 1; text-align: center; font: inherit; font-weight: 700; cursor: pointer; color: var(--ink); }
  .dh-stepper button:hover { background: var(--bg); }
  .dh-stepper .lab { flex: 1 1 120px; min-width: 0; color: var(--ink); font-weight: 600; }
  .dh-svg { width: 100%; height: auto; display: block; }
  .dh-svg text { font-family: var(--mono); font-size: 10.5px; fill: var(--ink); }
  .dh-svg .nd { fill: var(--wait-bg); stroke: var(--line); }
  .dh-svg .hd { font-family: var(--sans); font-weight: 700; font-size: 12px; }
  .dh-svg .sm { font-size: 9.5px; fill: var(--sub); }
  .dh-svg .lane { stroke: var(--ink); stroke-width: 1.6; }
  .dh-svg .arr { stroke: var(--ink); stroke-width: 1.6; }
  .dh-svg .ah { fill: var(--ink); }
  .dh-svg .arr.alt, .dh-svg .ah.alt { opacity: .55; }
  .dh-svg .arr.sel, .dh-svg .ah.sel { stroke: var(--ok); stroke-width: 2.4; } .dh-svg .ah.sel { fill: var(--ok); }
  .dh-svg .arr.ng, .dh-svg .ah.ng { stroke: var(--bad); } .dh-svg .ah.ng { fill: var(--bad); }
  .dh-svg .band { fill: var(--hl); } .dh-svg .band.ng { fill: var(--bad-bg); }
  .dh-svg .bc { fill: none; stroke: var(--sub); stroke-width: 1.4; }
  .dh-svg .lb { font-family: var(--sans); font-weight: 700; font-size: 11px; } .dh-svg .lb.sel { fill: var(--ok-ink); }
  .dh-svg .sb { font-size: 9.5px; fill: var(--sub); }
  .dh-why { font-size: 12px; line-height: 1.6; color: var(--sub); margin: 2px 0 6px; padding: 8px 10px; border-radius: 10px; background: var(--wait-bg); }
  .dh-why.on { color: var(--ink); }
  .dh-why .v { font-family: var(--mono); font-size: 11px; margin: 3px 0 4px; word-break: break-all; }
  @media (max-width: 960.98px) {
    .dh-split { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .dh-left, .dh-fig { max-height: none; overflow: visible; }
    .dh-left-scroll { overflow: visible; padding-right: 0; }
    .dh-fig { order: -1; }
    .dh-fig-toggle { display: inline-flex; align-items: center; }
    .dh-actbar .dh-khint { display: none; }
  }
  @media (min-width: 961px) { .dh-fig-body[hidden] { display: block !important; } }
  @media (max-width: 560px) {
    .dh-card { padding: 10px 10px !important; }
    .dh-t tr:first-child { display: none; }
    .dh-t, .dh-t tbody { display: block; }
    .dh-t tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 10px; padding: 7px 2px; border-bottom: 1px solid var(--line); }
    .dh-t td { border: 0; padding: 2px 0; text-align: left; display: flex; flex-direction: column; gap: 1px; }
    .dh-t td[data-h]::before { content: attr(data-h); font-size: 10.5px; font-weight: 700; color: var(--sub); font-family: var(--sans); }
    .dh-t td.no { grid-column: 1 / -1; }
    .dh-t td.no small { display: inline; margin-left: 6px; }
    .dh-t .nat-in.ip, .dh-t .nat-in.mac, .dh-t .nat-in.pt { width: 100%; max-width: none; text-align: left; height: 36px !important; font-size: 13px !important; padding: 2px 5px !important; }
    .dh-x { flex-direction: column; align-items: flex-start; gap: 2px; width: 100%; }
    .dh-stepper button { min-width: 34px; min-height: 32px; }
  }
  @media (max-width: 760px) {
    .nat-net { grid-template-columns: 1fr; }
  }
  @media (max-width: 560px) {
    #nat-main .nat-tbl th, #nat-main .nat-tbl td { padding: 5px 4px; font-size: 12px; }
    .nat-in.ip { width: 128px; }
    .nat-in { font-size: 15px; }
    .nat-tbl .w { display: none; }
    .nat-tbl .nat-in.ip { width: 118px; }
    .nat-tbl td.brk { white-space: normal; }
    .nat-tbl .nat-in:not(.ip):not(.ox) { width: 62px; }
  }
`;
function natLoadOpt() {
  try {
    const o = JSON.parse(localStorage.getItem('natOpt') || 'null');
    if (o && ['pat', 'dyn', 'static', 'mix'].includes(o.kind)) return { kind: o.kind, lv: [1, 2, 3].includes(o.lv) ? o.lv : 1 };
  } catch (e) { /* 저장소 없음 */ }
  return { kind: 'pat', lv: 1 };
}
function natSaveOpt() { try { localStorage.setItem('natOpt', JSON.stringify(NAT.opt)); } catch (e) { /* 무시 */ } }
function natMount(root) {
  if (NAT && NAT._clean) NAT._clean();
  NAT = { view: 'pkt', opt: natLoadOpt(), st: null, figOpen: true, _clean: null };
  window.addEventListener('resize', dhResize);
  NAT._clean = () => window.removeEventListener('resize', dhResize);
  root.innerHTML = `<style>${NAT_CSS}</style>
    <div class="pr-card nat-top">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="nat-views"></div>
      <div class="nat-opts" id="nat-opts"></div>
      <div class="pr-sub" style="margin-top:10px">① ~ ③ 은 강의 예제(p.14 · 16 · 19 · 20), ④ 는 DHCP(p.24 ~ 42) 형식입니다.
        칸에서 Enter = 다음 빈칸, 다 채우면 채점 · 모두 맞으면 Enter = 다음 문제. PAT 의 공인 포트는 고르는 규칙이 수업에 없어 늘 문제에서 줍니다.</div>
    </div>
    <div id="nat-main"></div>`;
  natSetView('pkt');
}
function natSetOpt(k, v) { NAT.opt[k] = v; natSaveOpt(); natRenderOpts(); natNext(); }
function natRenderOpts() {
  const v = NAT.view, el = document.getElementById('nat-opts');
  el.classList.toggle('dh', v === 'dhcp');
  if (v === 'dhcp') {
    const tagged = NAT.st && NAT.st.c && NAT.st.c.tag;
    el.innerHTML = `<span class="k">난이도</span><div class="pr-seg">${DH_LV.map(([n, nm]) => `<button class="${!tagged && (+NAT.opt.lv || 1) === n ? 'active' : ''}" onclick="natSetOpt('lv', ${n})">${nm}</button>`).join('')}</div>
      <span class="k">수업 예제</span><div class="pr-seg"><button onclick="dhExample('basic')">기본 (p.27 ~ 34)</button><button onclick="dhExample('relay')">Relay (p.39 ~ 42)</button></div>`;
    return;
  }
  if (v !== 'pkt' && v !== 'table') { el.innerHTML = ''; return; }
  const kinds = v === 'table' ? [['pat', 'PAT (기출 단골)'], ['dyn', '동적 NAT'], ['mix', '섞기']] : [['pat', 'PAT (기출 단골)'], ['dyn', '동적 NAT'], ['static', '정적 NAT'], ['mix', '섞기']];
  el.innerHTML = `<span class="k">NAT 종류</span><div class="pr-seg">${kinds.map(([id, nm]) => `<button class="${natOptKind(v) === id ? 'active' : ''}" onclick="natSetOpt('kind', '${id}')">${nm}</button>`).join('')}</div>`;
}
function natOptKind(v) { return v === 'table' && NAT.opt.kind === 'static' ? 'mix' : NAT.opt.kind; }
function natKindNow(v) {
  const k = natOptKind(v);
  if (k !== 'mix') return k;
  return v === 'table' ? natPick(['pat', 'pat', 'dyn']) : natPick(['pat', 'pat', 'dyn', 'static']);
}
function natSetView(v) {
  NAT.view = v;
  document.getElementById('nat-views').innerHTML = NAT_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="natSetView('${id}')">${nm}</button>`).join('');
  natRenderOpts();
  natNext();
}
function natMain() { return document.getElementById('nat-main'); }
function natMode() { return NAT_MODES[NAT.view]; }
function natNext() { natMode().make(); if (NAT.view === 'dhcp') natRenderOpts(); natRender(); }
function natRender() { natMode().render(); }
function natCheck() {
  natMode().check(); natRender();
  const bad = natMain().querySelector('input.nat-in.ng'), res = natMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function natReveal() { NAT.st.revealed = true; natRender(); }
function natAllOk() { const S = NAT.st; return !!S && !!S.marks && Object.keys(S.marks).length > 0 && Object.values(S.marks).every(Boolean); }
// 칸 안 Enter: 뒤쪽 빈칸으로 → 없으면 채점 → 채점 뒤 모두 맞으면 다음 문제 (Ctrl+Enter = 바로 채점)
function natKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (natAllOk()) { natNext(); natFocusFirst(); return; }
  const ins = [...natMain().querySelectorAll('input.nat-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    if (nx) { nx.focus(); return; }
  }
  natCheck();
}
function natFocusFirst() { const x = natMain().querySelector('input.nat-in'); if (x) x.focus(); }
function natInput(key, ph, cls, mode) {
  const S = NAT.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num nat-in ${cls || ''}${mk}" data-k="${key}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" autocapitalize="off" inputmode="${mode || 'decimal'}"
    aria-label="${escHtml(S.labels && S.labels[key] || key)}" oninput="NAT.st.vals['${key}'] = this.value" onkeydown="natKey(event)">`;
}
function natActions(extra) {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="natCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="natReveal()">👀 풀이 보기</button>
    <button class="pr-btn" onclick="natNext()">다음 문제 →</button>${extra || ''}</div>`;
}
function natResult() {
  const S = NAT.st;
  if (!S.marks) return '';
  const keys = Object.keys(S.marks), ok = keys.filter(k => S.marks[k]).length;
  if (ok === keys.length) return `<div class="pr-result good"><b>🎉 모두 정답입니다!</b> ${ok} / ${keys.length} · Enter = 다음 문제</div>`;
  const list = keys.filter(k => !S.marks[k]).map(k => `<li><b>${escHtml(S.labels[k])}</b> — ${S.whys[k] ? escHtml(S.whys[k]) : '다시 확인해 보세요.'}</li>`).join('');
  return `<div class="pr-result bad"><b>채점 결과</b> ${ok} / ${keys.length} 정답 · 빨간 칸을 고쳐 Enter 로 다시 채점하세요.<ul class="nat-why">${list}</ul></div>`;
}
function natHostName(c) { const m = {}; (c.hosts || []).forEach(h => { m[h.ip] = h.n; }); return m; }
function natTag(c) { return c.tag ? `<span class="pr-chip">${escHtml(c.tag)}</span> ` : ''; }

// ── ① 패킷 주소 따라가기 ──
const NAT_LEG_FIELDS = [['sip', 'dip'], ['sp', 'dp']];
function natMakePkt(c) {
  const cs = c || natNewPktCase(natKindNow('pkt'));
  const cfg = { kind: cs.kind, rows: cs.rows }, L = natLegs(cfg, cs.start, cs.dir);
  NAT.st = { c: cs, cfg, legs: L.legs, row: L.row, vals: {}, marks: null, whys: null, revealed: false, labels: {} };
}
function natExamplePkt(k) { natMakePkt(JSON.parse(JSON.stringify(NAT_EXAMPLES[k]))); natRender(); natFocusFirst(); }
function natLegInfo(c) {
  const hn = natHostName(c), who = hn[c.dir === 'out' ? c.start.sip : (c.rows.find(r => r.gi === c.start.dip) || {}).li] || '내부 컴퓨터';
  if (c.dir === 'out') return [
    ['ⓐ 나가는 패킷이 NAT 를 지난 뒤', '인터넷 쪽', 'out'],
    ['ⓑ 상대의 응답 패킷 (NAT 에 닿기 전)', '인터넷 쪽', 'swap', 'net'],
    [`ⓒ 응답이 NAT 를 지나 ${who} 에게 갈 때`, '내부 쪽', 'in']];
  return [
    ['ⓐ 들어오는 패킷이 NAT 를 지난 뒤', `내부 쪽 → ${who}`, 'in'],
    [`ⓑ ${who} 의 응답 패킷 (NAT 에 닿기 전)`, '내부 쪽', 'swap', 'in'],
    ['ⓒ 응답이 NAT 를 지나 인터넷으로 나갈 때', '인터넷 쪽', 'out']];
}
function natNetHtml(c, pickRow) {
  const pat = c.kind === 'pat', hn = natHostName(c);
  const hosts = c.hosts.map(h => `<div>${escHtml(h.n)} <span class="h">${h.ip}</span></div>`).join('');
  const head = pat ? '<tr><th>사설 IP</th><th>포트</th><th>공인 IP</th><th>포트</th></tr>' : '<tr><th>사설 IP</th><th>공인 IP</th></tr>';
  const body = c.rows.map(r => `<tr class="${pickRow === r ? 'pick' : ''}"><td>${r.li}${hn[r.li] ? ` <small>(${escHtml(hn[r.li])})</small>` : ''}</td>${pat ? `<td>${r.lp}</td>` : ''}<td>${r.gi}</td>${pat ? `<td>${r.gp}</td>` : ''}</tr>`).join('');
  const what = c.kind === 'pat' ? `PAT: ${c.net} → ${c.pub}` : c.kind === 'dyn' ? `동적 NAT 풀: ${c.pool[0]} ~ ${c.pool[c.pool.length - 1]}` : '정적 NAT (미리 1:1 매핑)';
  return `<div class="nat-net">
    <div class="nat-box in"><h4>내부 (Inside ${c.net})</h4>${hosts}</div>
    <div class="nat-box nat"><h4>NAT · ${escHtml(what)}</h4><div class="pr-tablewrap"><table class="pr-table nat-tbl">${head}${body}</table></div></div>
    <div class="nat-box"><h4>인터넷 쪽 상대</h4>${c.servers.map(s => `<div class="h">${s}</div>`).join('')}</div></div>`;
}
function natStartHtml(p) {
  return `<div class="nat-start"><span class="t">SRC</span><span>${natEp(p.sip, p.sp)}</span><span class="t">DST</span><span>${natEp(p.dip, p.dp)}</span></div>`;
}
function natRenderPkt() {
  const S = NAT.st, c = S.c, info = natLegInfo(c), hn = natHostName(c);
  const who = c.dir === 'out' ? `${hn[c.start.sip] || '내부 컴퓨터'}(${c.start.sip}) 가 ${c.start.dip}:${c.start.dp} 로 패킷을 보낸다` : `인터넷의 ${c.start.sip} 가 ${c.start.dip}:${c.start.dp} 로 먼저 접속한다`;
  const legs = info.map(([t, side], i) => {
    NAT_LEG_FIELDS.forEach(pair => pair.forEach(f => { S.labels[`l${i}${f}`] = `${t.slice(0, 1)} ${NAT_FIELD[f]}`; }));
    return `<div class="nat-leg"><h4>${t} <small>· ${side}</small></h4>
      <div class="nat-env"><span class="t">SRC</span>${natInput(`l${i}sip`, 'IP', 'ip')}<span class="c">:</span>${natInput(`l${i}sp`, '포트', '', 'numeric')}
        <span class="t">DST</span>${natInput(`l${i}dip`, 'IP', 'ip')}<span class="c">:</span>${natInput(`l${i}dp`, '포트', '', 'numeric')}</div></div>`;
  }).join('');
  let sol = '';
  if (S.marks || S.revealed) {
    const pat = c.kind === 'pat', r = S.row;
    const rowTxt = pat ? `${r.li}:${r.lp} ↔ ${r.gi}:${r.gp}` : `${r.li} ↔ ${r.gi}`;
    const steps = c.dir === 'out' ? [
      `나가는 패킷: 출발지를 표대로 바꿈 — 쓰는 줄 <span class="nat-m">${rowTxt}</span>${pat ? ' (사설 IP 와 포트가 둘 다 맞는 줄, p.19)' : ' (포트는 그대로, p.14 · 16)'} · 목적지는 그대로`,
      '응답: 출발지 ↔ 목적지를 뒤바꿈 — 아직 공인 주소 (p.20)',
      `응답이 NAT 를 지남: 목적지를 같은 줄로 되돌림 → <span class="nat-m">${natEp(S.legs[2].dip, S.legs[2].dp)}</span> · 출발지는 그대로 (p.20)`]
      : [`들어오는 패킷: 목적지 공인 ${c.start.dip} 를 미리 만든 줄로 사설 <span class="nat-m">${r.li}</span> 로 바꿈 · 포트와 출발지는 그대로 (p.14)`,
        '응답: 출발지 ↔ 목적지를 뒤바꿈 — 서버는 자기 사설 주소로 보냄',
        `응답이 NAT 를 지남: 출발지를 공인 <span class="nat-m">${r.gi}</span> 로 바꿈 (p.14)`];
    sol = `<div class="pr-answer"><b>풀이</b><ol class="nat-steps">${steps.map(x => `<li>${x}</li>`).join('')}</ol>
      <div class="pr-tablewrap"><table class="pr-table nat-tbl"><tr><th class="k">단계</th><th>SRC</th><th>DST</th></tr>
      <tr><td class="k">처음</td><td>${natEp(c.start.sip, c.start.sp)}</td><td>${natEp(c.start.dip, c.start.dp)}</td></tr>
      ${S.legs.map((p, i) => `<tr><td class="k">${info[i][0].slice(0, 1)}</td><td>${natEp(p.sip, p.sp)}</td><td>${natEp(p.dip, p.dp)}</td></tr>`).join('')}</table></div></div>`;
  }
  natMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">① 패킷 주소 따라가기 <span class="pr-chip">${NAT_KIND_NAME[c.kind]}</span></h3>
    ${natNetHtml(c, (S.marks || S.revealed) ? S.row : null)}
    <div class="nat-given">${natTag(c)}${escHtml(who)}. 처음 패킷:</div>
    ${natStartHtml(c.start)}
    <div class="nat-given">아래 세 때의 출발지(SRC) · 목적지(DST) IP 와 포트를 쓰시오.</div>
    <div class="nat-legs">${legs}</div>
    ${natResult()}${sol}
    ${natActions('<button class="pr-btn ghost" onclick="natExamplePkt(\'pat\')">📄 수업 예제 PAT (p.19 ~ 20)</button><button class="pr-btn ghost" onclick="natExamplePkt(\'dyn\')">📄 동적 (p.16)</button><button class="pr-btn ghost" onclick="natExamplePkt(\'static\')">📄 정적 (p.14)</button>')}</div>`;
}
function natCheckPkt() {
  const S = NAT.st, c = S.c, info = natLegInfo(c), prevs = [c.start, S.legs[0], S.legs[1]];
  S.marks = {}; S.whys = {};
  info.forEach((li, i) => ['sip', 'sp', 'dip', 'dp'].forEach(f => {
    const r = natPktCheck(f, S.vals[`l${i}${f}`], { ans: S.legs[i], prev: prevs[i], op: li[2], side: li[3], kind: c.kind, rows: c.rows, row: S.row, hosts: natHostName(c) });
    S.marks[`l${i}${f}`] = r.ok; S.whys[`l${i}${f}`] = r.why;
  }));
}

// ── ② 변환표 만들기 ──
function natMakeTable(c) {
  const cs = c || natNewSimCase(natKindNow('table'));
  const sim = natSimulate(cs.setup, cs.events);
  NAT.st = { c: cs, sim, vals: {}, marks: null, whys: null, revealed: false, labels: {} };
}
function natExampleTable(k) { natMakeTable(JSON.parse(JSON.stringify(NAT_EXAMPLES[k]))); natRender(); natFocusFirst(); }
function natEvText(c, e, k) {
  const hn = natHostName(c);
  if (e.t === 'resp') {
    const o = c.events[e.ref];
    return `${o.dip}:${o.dp} 가 ${e.ref + 1}단계 패킷에 <b>응답</b>을 보냄 (인터넷 → NAT)`;
  }
  return `${escHtml(hn[e.sip] || '')} <span class="nat-m">${e.sip}:${e.sp}</span> → <span class="nat-m">${e.dip}:${e.dp}</span> 로 <b>처음</b> 보냄`;
}
function natRenderTable() {
  const S = NAT.st, c = S.c, set = c.setup, pat = set.kind === 'pat', hn = natHostName(c);
  const cond = pat
    ? `PAT · 공인 IP <b class="m">${set.pub}</b> 하나. 새 줄이 생길 때마다 NAT 가 공인 포트를 <b class="m">${set.ports.join(' → ')}</b> 순서로 쓴다고 하자 (문제 조건 — 수업에 고르는 규칙 없음).`
    : `동적 NAT · 풀 <b class="m">${set.pool[0]} ~ ${set.pool[set.pool.length - 1]}</b> (${set.pool.length}개). 새 줄이 생길 때마다 풀의 앞 주소부터 차례로 준다고 하자 (문제 조건 — p.16 예와 같은 순서). 처음에 표는 비어 있다.`;
  const evRows = c.events.map((e, k) => {
    S.labels[`e${k}new`] = `${k + 1}단계 · 새 줄?`;
    return `<tr><td class="k">${k + 1}</td><td class="l">${natEvText(c, e, k)}</td><td>${natInput(`e${k}new`, 'O/X', 'ox', 'text')}</td></tr>`;
  }).join('');
  let n = 0;
  const outs = c.events.map((e, k) => [e, k]).filter(([e]) => e.t === 'out');
  const tRows = outs.map(([e, k]) => {
    S.labels[`t${k}gi`] = `${k + 1}단계 줄 · 공인 IP`; S.labels[`t${k}gp`] = `${k + 1}단계 줄 · 공인 포트`;
    return `<tr><td class="k w">${k + 1}</td><td class="brk">${e.sip}${pat ? '<wbr>:' + e.sp : ''} <small class="w">${escHtml(hn[e.sip] || '')}</small></td><td>${natInput(`t${k}gi`, pat ? 'IP' : 'IP 또는 없음', 'ip', 'text')}</td>${pat ? `<td>${natInput(`t${k}gp`, '포트', '', 'numeric')}</td>` : ''}</tr>`;
  }).join('');
  let sol = '';
  if (S.marks || S.revealed) {
    const lines = c.events.map((e, k) => {
      const st = S.sim.steps[k];
      if (e.t === 'resp') return `<li>${k + 1}단계 응답 — 있던 줄(${e.ref + 1}단계)로 목적지를 되돌림 · <b>새 줄 X</b> (p.20)</li>`;
      if (st.fail) return `<li>${k + 1}단계 — 풀 ${set.pool.length}개를 다 써서 <b>할당 못 함 (no IP available)</b> · 새 줄 X (p.16)</li>`;
      n++;
      return `<li>${k + 1}단계 — 처음 나가는 패킷 → <b>새 줄 O</b> (${n}번째): <span class="nat-m">${natEp(st.row.li, pat ? st.row.lp : null)} ↔ ${natEp(st.row.gi, pat ? st.row.gp : null)}</span></li>`;
    }).join('');
    sol = `<div class="pr-answer"><b>풀이</b><ol class="nat-steps" style="list-style:none;padding-left:0">${lines}</ol>
      <div class="nat-note">${pat ? 'PAT 는 사설 IP 와 포트를 함께 보고 줄을 만들어요 — 사설 포트가 같아도 다른 컴퓨터면 다른 줄(p.19 B · C).' : '동적 NAT 는 IP 만 바꾸고 포트는 그대로 둬요(p.16).'} 응답은 새 줄을 만들지 않아요.</div></div>`;
  }
  natMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">② 변환표 만들기 <span class="pr-chip">${NAT_KIND_NAME[set.kind]}</span></h3>
    <div class="nat-given">${natTag(c)}내부망 <b class="m">${c.net}</b>. ${cond}</div>
    <div class="nat-given">아래 순서로 일이 일어났다. 단계마다 변환표에 <b>새 줄이 생기는지</b>(O/X) 쓰고, 마지막 변환표의 공인 쪽을 채우시오.${pat ? '' : ' 할당받지 못한 컴퓨터는 <b>없음</b>.'}</div>
    <div class="pr-tablewrap"><table class="pr-table nat-tbl"><tr><th class="k">단계</th><th class="l">일어난 일</th><th>새 줄?</th></tr>${evRows}</table></div>
    <h4 style="margin:14px 0 6px">마지막 변환표</h4>
    <div class="pr-tablewrap"><table class="pr-table nat-tbl"><tr><th class="k w">단계</th><th>사설 IP${pat ? ' : 포트' : ''}</th><th>공인 IP</th>${pat ? '<th>공인 포트</th>' : ''}</tr>${tRows}</table></div>
    ${natResult()}${sol}
    ${natActions('<button class="pr-btn ghost" onclick="natExampleTable(\'simPat\')">📄 수업 예제 PAT (p.19 ~ 20)</button><button class="pr-btn ghost" onclick="natExampleTable(\'simDyn\')">📄 동적 (p.16)</button>')}</div>`;
}
function natCheckTable() {
  const S = NAT.st, c = S.c, pat = c.setup.kind === 'pat';
  S.marks = {}; S.whys = {};
  let n = 0;
  const idx = {};
  c.events.forEach((e, k) => { if (e.t === 'out' && !S.sim.steps[k].fail) idx[k] = n++; });
  c.events.forEach((e, k) => {
    const ctx = { kind: c.setup.kind, step: S.sim.steps[k], ev: e, setup: c.setup, k, rowIndex: idx[k] };
    const r = natSimCheck('new', S.vals[`e${k}new`], ctx); S.marks[`e${k}new`] = r.ok; S.whys[`e${k}new`] = r.why;
  });
  c.events.forEach((e, k) => {
    if (e.t !== 'out') return;
    const ctx = { kind: c.setup.kind, step: S.sim.steps[k], ev: e, setup: c.setup, k, rowIndex: idx[k] };
    let r = natSimCheck('gi', S.vals[`t${k}gi`], ctx); S.marks[`t${k}gi`] = r.ok; S.whys[`t${k}gi`] = r.why;
    if (pat) { r = natSimCheck('gp', S.vals[`t${k}gp`], ctx); S.marks[`t${k}gp`] = r.ok; S.whys[`t${k}gp`] = r.why; }
  });
}

// ── ③ 주소 이름 ──
function natMakeRole() { NAT.st = { c: natNewRoleCase(), vals: {}, marks: null, whys: null, revealed: false, labels: {} }; }
function natRenderRole() {
  const S = NAT.st, c = S.c;
  const diag = `<div class="nat-diag"><span>A ${c.a}</span><i>—</i><span>NAT1 바깥 ${c.ig}</span><i>—</i><span class="cloud">인터넷</span><i>—</i>${c.destNat ? `<span>NAT2 바깥 ${c.og}</span><i>—</i><span>S ${c.ol}</span>` : `<span>S ${c.og}</span>`}</div>`;
  const rows = c.items.map((it, i) => {
    S.labels[`r${i}`] = `${it.ip}`;
    return `<tr><td>${it.ip}</td><td>${natInput(`r${i}`, 'IL · IG · OG · OL', 'role', 'text')}</td></tr>`;
  }).join('');
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b> (출발지 A 에서 본 이름, p.10 ~ 11)
    <ul class="nat-steps"><li><span class="nat-m">${c.a}</span> — A 가 실제로 쓰는 사설 주소 · 출발지 NAT 변환 전 → <b>Inside Local</b></li>
    <li><span class="nat-m">${c.ig}</span> — A 가 나갈 때 바뀐 공인 주소 · 변환 후 → <b>Inside Global</b></li>
    <li><span class="nat-m">${c.og}</span> — 목적지가 쓰는 공인 주소 · 목적지 NAT 바깥 → <b>Outside Global</b>${c.destNat ? '' : ' (S 가 공인 IP 를 써서 <b>Outside Local 과 같음</b>, 둘 다 정답)'}</li>
    ${c.destNat ? `<li><span class="nat-m">${c.ol}</span> — S 의 실제 사설 주소 · 목적지 NAT 안쪽 → <b>Outside Local</b></li>` : ''}</ul></div>`;
  natMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">③ 주소 이름 붙이기</h3>
    <div class="nat-given">A 가 S 와 통신한다. ${c.destNat ? 'S 쪽에도 NAT2 가 있다.' : 'S 는 공인 IP 를 직접 쓴다(NAT 없음).'} 출발지 A 쪽에서 볼 때 각 주소의 이름을 쓰시오.</div>
    ${diag}
    <div class="pr-tablewrap"><table class="pr-table nat-tbl"><tr><th>주소</th><th>이름</th></tr>${rows}</table></div>
    <div class="nat-note">IL = Inside Local · IG = Inside Global · OG = Outside Global · OL = Outside Local (전체 이름도 됩니다)</div>
    ${natResult()}${sol}
    ${natActions('')}</div>`;
}
function natCheckRole() {
  const S = NAT.st; S.marks = {}; S.whys = {};
  S.c.items.forEach((it, i) => { const r = natRoleCheck(S.vals[`r${i}`], { want: it.want }); S.marks[`r${i}`] = r.ok; S.whys[`r${i}`] = r.why; });
}

// ── ④ DHCP 메시지 흐름 추적 ──
const DH_COLS = [['sip', 'IP'], ['dip', 'IP'], ['smac', 'MAC'], ['dmac', 'MAC'], ['sp', '포트'], ['dp', '포트']];
const DH_LV = [[1, '쉬움 · 서버 1대'], [2, '보통 · 서버 2대'], [3, '어려움 · Relay']];
function dhMake(c) {
  const cs = c || dhNewCase(+NAT.opt.lv || 1), B = dhBuild(cs);
  NAT.st = { c: cs, rows: B.rows, extras: B.extras, vals: {}, marks: null, whys: null, revealed: false, labels: {}, step: 0, sel: null };
}
function dhExample(k) { dhMake(JSON.parse(JSON.stringify(DH_EXAMPLES[k]))); natRenderOpts(); natRender(); natFocusFirst(); }
function dhIn(key, ph, cls, i) {
  const S = NAT.st, h = natInput(key, ph, cls, cls === 'pt' ? 'numeric' : 'text');
  return (S.revealed ? h.replace('<input ', '<input readonly ') : h).replace('<input ', i == null ? '<input ' : `<input onfocus="dhSel(${i})" `);
}
function dhGiven(c) {
  const S = c.servers[c.pick], b = t => `<b class="m">${t}</b>`;
  if (c.mode === 'relay') {
    const R = c.relay;
    return `단말(MAC ${b(c.pc.mac)})은 서브넷 ${b(c.net)} 에 있고, DHCP 서버(IP ${b(S.ip)}, MAC ${b(S.mac)})는 다른 서브넷 ${b(c.net2)} 에 있다. 가운데 <b>Relay Agent</b> 의 단말 쪽(Downlink) IP ${b(R.dIp)} · MAC ${b(R.dMac)}, 서버 쪽(Uplink) IP ${b(R.uIp)} · MAC ${b(R.uMac)}. 서버는 단말에게 IP ${b(c.yi)} 를 임대하려 한다. Offer · ACK 는 단말 쪽에서 브로드캐스트(Broadcast Flag=1)로 나간다. <b>두 구간(ⓐ 단말–Relay, ⓑ Relay–서버)</b>의 헤더를 시간 순서로 채우시오.`;
  }
  if (c.mode === 'multi') {
    return `단말(MAC ${b(c.pc.mac)})과 같은 서브넷 ${b(c.net)} 에 DHCP 서버가 두 대 있다 — 서버 A(IP ${b(c.servers[0].ip)}, MAC ${b(c.servers[0].mac)}), 서버 B(IP ${b(c.servers[1].ip)}, MAC ${b(c.servers[1].mac)}). 둘 다 Offer(할당 IP ${b(c.yi)})를 보냈고 단말은 <b>서버 ${'AB'[c.pick]}</b> 를 골라 Request 를 보낸다. Offer · ACK 는 브로드캐스트(Broadcast Flag=1). 다섯 메시지의 헤더를 채우시오.`;
  }
  return `단말(MAC ${b(c.pc.mac)})이 같은 서브넷 ${b(c.net)} 의 DHCP 서버(IP ${b(S.ip)}, MAC ${b(S.mac)})에게서 IP ${b(c.yi)} 를 임대받는다. Offer · ACK 는 브로드캐스트(Broadcast Flag=1)로 나간다. 네 메시지의 헤더를 채우시오.`;
}
function dhRowName(row, i, c) {
  const n = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'][i];
  let leg = '';
  if (row.leg) leg = row.leg === 'A' ? '단말 쪽' : '서버 쪽';
  else if (c.servers.length > 1 && row.msg === 'Offer') leg = '서버 ' + row.from.slice(1).replace('0', 'A').replace('1', 'B');
  return `<b>${n} ${row.msg}</b>${leg ? `<small>${leg}</small>` : ''}`;
}
function dhRender() {
  const S = NAT.st, c = S.c;
  if (S.revealed) {
    S.rows.forEach((row, i) => DH_COLS.forEach(([f]) => { S.vals[`r${i}${f}`] = String(row[f]); }));
    S.extras.forEach(x => { S.vals['x_' + x.k] = x.ans; });
  }
  const head = DH_COLS.map(([f, t]) => `<th>${DH_FIELD[f]}</th>`).join('');
  const body = S.rows.map((row, i) => {
    const cells = DH_COLS.map(([f, t]) => {
      const k = `r${i}${f}`; S.labels[k] = `${['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'][i]} ${row.msg}${row.leg ? ' ' + (row.leg === 'A' ? '단말 쪽' : '서버 쪽') : ''} · ${DH_FIELD[f]}`;
      return `<td data-h="${DH_FIELD[f]}">${dhIn(k, t, t === 'IP' ? 'ip' : t === 'MAC' ? 'mac' : 'pt', i)}</td>`;
    }).join('');
    return `<tr class="${S.sel === i ? 'pick' : ''}" onclick="dhSel(${i}, true)"><td class="no">${dhRowName(row, i, c)}</td>${cells}</tr>`;
  }).join('');
  const ex = S.extras.map(x => {
    const k = 'x_' + x.k; S.labels[k] = DH_EXTRA[x.k];
    return `<span class="dh-x"><span>${DH_EXTRA[x.k]}</span>${dhIn(k, 'IP', 'ip')}</span>`;
  }).join('');
  natMain().innerHTML = `<div class="pr-card dh-card"><div class="dh-split">
    <div class="dh-left"><div class="dh-left-scroll">
      <div class="dh-qhead"><h3 class="pr-h">④ DHCP 메시지 흐름 추적</h3><span class="pr-chip">${S.c.tag ? escHtml(S.c.tag) : '무작위 · ' + DH_LV.find(l => l[0] === c.lv)[1]}</span></div>
      <div class="dh-given">${dhGiven(c)}</div>
      <div class="dh-qa"><table class="pr-table nat-tbl dh-t"><tr><th class="no">메시지</th>${head}</tr>${body}</table>
        <div class="dh-xs">${ex}</div></div>
      ${natResult()}
    </div>
    <div class="dh-actbar"><button class="pr-btn indigo" onclick="natCheck()">✅ 채점하기</button><button class="pr-btn ghost" onclick="natReveal()">👀 풀이 보기</button><button class="pr-btn" onclick="natNext()">다음 문제 →</button><span class="dh-khint">Enter = 다음 빈칸 · 다 채우면 채점</span></div></div>
    <div class="dh-fig" id="dh-fig"></div></div></div>`;
  dhRenderFig(); dhFit();
}
function dhCheckAll() {
  const S = NAT.st; S.marks = {}; S.whys = {};
  S.rows.forEach((row, i) => DH_COLS.forEach(([f]) => { const k = `r${i}${f}`, r = dhCheck(f, S.vals[k], row, S.c); S.marks[k] = r.ok; S.whys[k] = r.why; }));
  S.extras.forEach(x => { const k = 'x_' + x.k, r = dhCheckExtra(x.k, S.vals[k], x.ans, S.c); S.marks[k] = r.ok; S.whys[k] = r.why; });
  const bad = S.rows.findIndex((_, i) => DH_COLS.some(([f]) => !S.marks[`r${i}${f}`]));
  S.sel = bad >= 0 ? bad : null;
}
function dhSel(i, fromRow) {
  const S = NAT.st; if (!S || S.sel === i) return;
  S.sel = i; dhRenderFig();
  document.querySelectorAll('.dh-t tr.pick').forEach(r => r.classList.remove('pick'));
  const tr = document.querySelectorAll('.dh-t tr')[i + 1]; if (tr) tr.classList.add('pick');
}
function dhStep(d) {
  const S = NAT.st, N = S.rows.length;
  S.step = d === 0 ? 0 : S.step === 0 ? (d > 0 ? 1 : N) : Math.min(N, Math.max(1, S.step + d));
  S.sel = S.step ? S.step - 1 : null;
  dhRenderFig();
  document.querySelectorAll('.dh-t tr.pick').forEach(r => r.classList.remove('pick'));
  const tr = S.sel != null && document.querySelectorAll('.dh-t tr')[S.sel + 1]; if (tr) tr.classList.add('pick');
}
function dhToggleFig() { NAT.figOpen = !NAT.figOpen; dhRenderFig(); }
function dhFit() {
  const card = document.querySelector('.dh-card'), split = document.querySelector('.dh-split');
  if (!card || !split) return;
  if (window.innerWidth < 961) { card.style.removeProperty('--dh-pane-h'); return; }
  const top = split.getBoundingClientRect().top + window.scrollY;
  card.style.setProperty('--dh-pane-h', Math.max(320, Math.floor(window.innerHeight - top - 24)) + 'px');
}
function dhSvg(S) {
  const c = S.c, rows = S.rows, N = rows.length, show = S.step > 0 ? S.step : N, shown = !!(S.marks || S.revealed);
  const W = 420, relay = !!c.relay, multi = c.servers.length > 1;
  const X = relay ? { pc: 62, relay: 210, s0: 358 } : multi ? { pc: 62, s0: 210, s1: 358 } : { pc: 80, s0: 340 };
  const rowH = N > 6 ? 40 : N > 4 ? 46 : 52, top = relay ? 78 : 66, H = top + N * rowH + 8, B = DH_BC_IP;
  const node = (x, t1, t2, t3) => `<rect class="nd" x="${x - 68}" y="2" width="136" height="${top - 16}" rx="9"/><text class="hd" x="${x}" y="17" text-anchor="middle">${escHtml(t1)}</text>`
    + [t2, t3].filter(Boolean).map((t, j) => `<text class="sm" x="${x}" y="${30 + j * 12}" text-anchor="middle">${escHtml(t)}</text>`).join('');
  let g = '';
  const ids = Object.keys(X);
  const sName = i => multi ? '서버 ' + 'AB'[i] : 'DHCP 서버';
  if (relay) {
    g += node(X.pc, '단말 PC', 'MAC ' + c.pc.mac);
    g += node(X.relay, 'Relay Agent', `↓ ${c.relay.dIp} · ${c.relay.dMac}`, `↑ ${c.relay.uIp} · ${c.relay.uMac}`);
    g += node(X.s0, 'DHCP 서버', c.servers[0].ip, 'MAC ' + c.servers[0].mac);
  } else {
    g += node(X.pc, '단말 PC', 'MAC ' + c.pc.mac);
    c.servers.forEach((s, i) => { g += node(X['s' + i], sName(i), s.ip, 'MAC ' + s.mac); });
  }
  ids.forEach(id => { g += `<line class="lane" x1="${X[id]}" y1="${top - 14}" x2="${X[id]}" y2="${H - 2}"/>`; });
  const arrow = (x0, x1, y, cls) => {
    const d = x1 > x0 ? 1 : -1;
    return `<line class="arr ${cls}" x1="${x0}" y1="${y}" x2="${x1 - d * 3}" y2="${y}"/><polygon class="ah ${cls}" points="${x1},${y} ${x1 - d * 9},${y - 4.5} ${x1 - d * 9},${y + 4.5}"/>`;
  };
  rows.forEach((row, i) => {
    if (i >= show) return;
    const y = top + i * rowH + rowH * 0.62, sel = S.sel === i;
    const bad = S.marks && DH_COLS.some(([f]) => !S.marks[`r${i}${f}`]);
    const cls = (sel ? 'sel' : '') + (bad ? ' ng' : '');
    const x0 = X[row.from], tos = row.to === 'all' ? [X.s0, X.s1] : [X[row.to]];
    if (sel || bad) g += `<rect class="band${bad && !sel ? ' ng' : ''}" x="0" y="${y - rowH * 0.62 + 2}" width="${W}" height="${rowH - 2}" rx="6"/>`;
    tos.forEach((x1, j) => { g += arrow(x0, x1, y, cls + (j ? ' alt' : '')); });
    const dir = tos[0] > x0 ? 1 : -1, mid = (x0 + tos[0]) / 2;
    if (shown && row.dip === B) {
      g += [10, 17].map(r => `<path class="bc" d="M${x0 + dir * (r - 2)},${y - r * 0.55} Q${x0 + dir * (r + 6)},${y} ${x0 + dir * (r - 2)},${y + r * 0.55}"/>`).join('');
    }
    const nm = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'][i] + ' ' + row.msg + (row.leg ? (row.leg === 'A' ? ' (단말 쪽)' : ' (서버 쪽)') : '') + (shown && row.dip === B ? ' · 브로드캐스트' : '');
    g += `<text class="lb${sel ? ' sel' : ''}" x="${mid}" y="${y - 6}" text-anchor="middle">${escHtml(nm)}</text>`;
    if (shown) g += `<text class="sb" x="${mid}" y="${y + 13}" text-anchor="middle">${row.sip} → ${row.dip}</text>`;
  });
  return `<svg class="dh-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="DHCP 메시지 흐름 사다리 그림">${g}</svg>`;
}
function dhRenderFig() {
  const el = document.getElementById('dh-fig'); if (!el) return;
  const S = NAT.st, N = S.rows.length, sel = S.sel != null ? S.rows[S.sel] : null, shown = !!(S.marks || S.revealed);
  let why = '<div class="dh-why">칸이나 줄을 누르면 그림에서 그 메시지가 강조돼요. 풀이 보기 · 채점 뒤에는 이유가 나옵니다.</div>';
  if (sel && shown) { const e = dhExplain(sel, S.c); why = `<div class="dh-why on"><b>${S.sel + 1}. ${sel.msg}${sel.leg ? (sel.leg === 'A' ? ' · 단말 쪽' : ' · 서버 쪽') : ''}</b><div class="v">${e.hdr}</div>${e.why}</div>`; }
  else if (sel) why = `<div class="dh-why on"><b>${S.sel + 1}. ${sel.msg}</b> — 이 메시지의 주소 · 포트를 표에 채워 보세요.</div>`;
  const lab = S.step ? `${S.step} / ${N} · ${S.rows[S.step - 1].msg}` : `전체 ${N}단계`;
  el.innerHTML = `<div class="dh-fig-hd"><h4>🖼️ 그림 <span class="dh-fignm">— 시간 순서 사다리</span></h4>
      <button type="button" class="dh-fig-toggle" aria-expanded="${NAT.figOpen ? 'true' : 'false'}" onclick="dhToggleFig()">${NAT.figOpen ? '그림 접기 ▲' : '그림 보기 ▼'}</button></div>
    <div class="dh-fig-body"${NAT.figOpen ? '' : ' hidden'}>
      <div class="dh-stepper"><button type="button" onclick="dhStep(-1)" aria-label="이전 단계">◀</button><button type="button" onclick="dhStep(1)" aria-label="다음 단계">▶</button><button type="button" onclick="dhStep(0)">전체</button><span class="lab">${escHtml(lab)}</span></div>
      ${why}${dhSvg(S)}</div>`;
}
function dhResize() { dhFit(); }

const NAT_MODES = {
  pkt: { make() { natMakePkt(); }, render: natRenderPkt, check: natCheckPkt },
  table: { make() { natMakeTable(); }, render: natRenderTable, check: natCheckTable },
  role: { make: natMakeRole, render: natRenderRole, check: natCheckRole },
  dhcp: { make() { dhMake(); }, render: dhRender, check: dhCheckAll },
};

registerPractice({
  id: 'nat', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🔀', title: 'NAT · PAT 주소 변환',
  desc: '패킷이 NAT 를 지날 때 출발지 · 목적지 IP 와 포트가 어떻게 바뀌는지, 변환표에 줄이 언제 생기는지, Inside / Outside 주소 이름을 연습하세요. 틀린 칸에는 흔한 실수(목적지를 바꿈, PAT 포트 안 바꿈, 사설 포트만 보고 줄 고름 등)를 알려 줍니다',
  mount: natMount,
  onEnter(e) {
    if (!NAT) return;
    if (natAllOk() || NAT.st.revealed) { e.preventDefault(); natNext(); natFocusFirst(); }
  },
});
