// 10_NAT_PAT.js — quiz_launcher 플러그인: NAT · PAT(주소 · 포트 변환) — 기출 OX · 빈칸 / 패킷 주소 따라가기 / 변환표 만들기 / 주소 이름 붙이기
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 nat / NAT 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg).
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
//     · 동적 NAT 풀에서 어느 주소를 먼저 주는지 → p.16 예는 앞 주소부터지만 규칙 문장은 없음 → ③ 탭은 '앞 주소부터 차례로'를 문제 조건으로 적는다.
//     · 표에 없는 바깥 패킷이 들어오면 버리는지 → 문장 없음(p.9 '외부에서 내부 접근 어려움' 뿐) → 문제로 내지 않는다.
//     · 같은 사설 IP:포트가 다시 나갈 때 줄을 다시 쓰는지 → 문장 없음 → 같은 출발지를 두 번 내보내는 문제는 내지 않는다.
//
// 기출 (2026-12-18 정답_대조표): 표를 채우는 계산 문항은 없고 모두 OX · 빈칸이다.
//   2018 ⑨ PAT 는 공인 IP 하나를 여러 컴퓨터가 공유(O) · 2020 ④ PAT 는 포트 번호로 장치 구분(O) · 2021 ② PAT 는 IP 와 포트로 변환(O)
//   2024 ⑫ PAT 는 IP 와 포트를 같이 이용(O) · 2025 ⑦ NAT 는 내부 구조를 숨김(O) · 2025 빈칸 ③ 공인 IP 하나를 여러 컴퓨터가 공유하는 NAT = PAT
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
//   natLegs(cfg, start, dir)          ② 탭: 처음 패킷 → [ⓐ NAT 를 지난 뒤, ⓑ 상대의 응답(같은 쪽), ⓒ 응답이 NAT 를 지난 뒤]
//   natSimulate(setup, events)        ③ 탭: 사건을 차례로 돌려 줄이 언제 생기는지 → { steps: [{ isNew, fail, row }], rows }
//                                     setup = { kind: 'pat' | 'dyn', pub, ports: [...] (PAT 공인 포트, 문제에서 줌), pool: [...] (동적 풀, 앞부터 차례로 — 문제 조건) }
//                                     events: { t: 'out', sip, sp, dip, dp } · { t: 'resp', ref: 앞 사건 번호 }
//   natPktCheck(field, raw, c)        ② 칸 채점 + 실수 안내 → { ok, why }  field = 'sip' | 'sp' | 'dip' | 'dp'
//   natSimCheck(field, raw, c)        ③ 칸 채점 + 실수 안내  field = 'new' | 'gi' | 'gp'
//   natRoleParse(s) · natRoleCheck(raw, c)   ④ 주소 이름 (IL · IG · OG · OL)
//   natBlankCheck(raw, item)          ① 빈칸 채점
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
// ② 칸 채점. c = { ans(정답 패킷), prev(이 단계 바로 앞 패킷), op: 'out' | 'in' | 'swap', kind, rows, row(이 대화의 줄), hosts(이름표: ip → 'A') }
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
// ③ 칸 채점. c = { kind, step(정답 단계), ev(사건), sim, setup, k(사건 번호), rowIndex(새 줄 순번) }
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

// ④ 주소 이름 (p.10 ~ 11)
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

function natBlankCheck(raw, item) {
  const t = String(raw == null ? '' : raw).trim().toLowerCase().replace(/[\s()·]/g, '');
  if (!t) return { ok: false, why: '빈칸이에요.' };
  if (item.a.some(a => a.toLowerCase().replace(/[\s()·]/g, '') === t)) return { ok: true, why: '' };
  const w = item.wrong && item.wrong.find(x => x.k.some(k => k.toLowerCase().replace(/[\s()·]/g, '') === t));
  return { ok: false, why: w ? w.why : '' };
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
  // ③ 수업 예제: p.16 사건 순서(A · B · C · D) / p.19 사건 순서(A · B · C)에 응답 하나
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
// ② 패킷 따라가기 문제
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
// ③ 변환표 만들기 문제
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
// ④ 주소 이름 문제 (p.11 그림: 출발지 — NAT — 인터넷 — NAT — 목적지)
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
//  ① 기출 OX · 빈칸 (src = 기출 문장 그대로, 나머지는 슬라이드 문장 바꿔치기)
// ════════════════════════════════════════════════════════
const NAT_OX = [
  { q: 'PAT는 하나의 공인 IP를 여러 컴퓨터가 공유하여 사용한다.', a: true, p: 'p.12 · 17', src: '2018 기말 ⑨', why: 'NAT 오버로딩 = PAT — 하나의 공인 IP 를 여러 컴퓨터가 공유(1:n).' },
  { q: 'PAT에서는 포트 번호를 이용하여 각 장치를 구분한다.', a: true, p: 'p.17', src: '2020 기말 ④', why: '컴퓨터마다 포트 번호를 다르게 — 같은 공인 IP · 다른 포트 번호로 구분.' },
  { q: 'PAT에서는 IP와 포트 번호를 이용하여 주소를 변환한다.', a: true, p: 'p.12', src: '2021 기말 ②', why: 'IP 주소와 TCP/UDP 포트 번호를 이용하여 주소 변환.' },
  { q: 'PAT는 IP 주소와 포트 번호를 같이 이용한다.', a: true, p: 'p.12', src: '2024 기말 ⑫', why: 'IP 주소와 TCP/UDP 포트 번호를 함께 바꿉니다(p.19 10.6.6.61:2222 → 32.8.2.66:7777).' },
  { q: 'NAT는 내부 네트워크 구조를 외부에 숨긴다.', a: true, p: 'p.9', src: '2025 기말 ⑦', why: '사설네트워크의 내부 IP 주소를 외부로부터 숨겨 보안성 향상.' },
  { q: 'PAT는 IP 주소만 바꾸고 포트 번호는 그대로 둔다.', a: false, p: 'p.12 · 19', why: 'PAT 는 포트 번호도 바꿉니다 — 포트를 그대로 두는 건 정적 · 동적 NAT(p.14 · 16).' },
  { q: '동적 NAT는 하나의 공인 IP를 여러 내부 컴퓨터가 동시에 공유한다.', a: false, p: 'p.12 · 15', why: '동적 NAT 는 풀에서 1:1 할당 — 공인 IP 수만큼만 동시 할당. 공유(1:n)는 PAT.' },
  { q: '동적 NAT에서 풀의 공인 IP를 모두 쓰고 있으면 다음 내부 컴퓨터는 공인 IP를 받지 못한다.', a: true, p: 'p.15 · 16', why: '공인 IP 수만큼만 동시 할당 — p.16 D 는 no IP available.' },
  { q: '정적 NAT는 내부 컴퓨터 수만큼 공인 IP가 필요하다.', a: true, p: 'p.12', why: '사설 IP 와 공인 IP 를 1:1 로 매칭 — 내부 컴퓨터 수만큼 필요.' },
  { q: '외부에서 내부 사설망의 서버(DNS · 이메일 서버 등)로 먼저 접속해야 할 때는 정적 NAT를 쓴다.', a: true, p: 'p.12 · 13', why: '미리 1:1 매핑해 두어 내부 서버가 고정된 공인 IP 를 가집니다.' },
  { q: '정적 NAT의 변환표는 내부 컴퓨터가 처음 인터넷으로 패킷을 보낼 때 만들어진다.', a: false, p: 'p.13', why: '정적 NAT 는 미리 1:1 매핑해 둡니다 — 그래서 외부에서 먼저 접속할 수 있어요.' },
  { q: 'PAT를 쓰면 공인 IP 수가 내부 컴퓨터 수보다 적어도 인터넷을 쓸 수 있다.', a: true, p: 'p.12', why: '"공인 IP 수가 내부 컴퓨터 수보다 적어도 사용 가능".' },
  { q: 'PAT에서 내부의 두 컴퓨터가 같은 사설 포트 번호를 쓰면 둘 중 하나는 인터넷과 통신할 수 없다.', a: false, p: 'p.19', why: 'p.19 B · C 는 둘 다 3333 이지만 공인 포트 8888 · 9999 로 나뉩니다.' },
  { q: 'PAT로 하나의 공인 IP에 약 64000개의 사설 IP를 쓸 수 있다.', a: true, p: 'p.17', why: '"약 64000 개의 사설 IP 를 하나의 공인 IP 로 사용 가능".' },
  { q: '내부 컴퓨터가 인터넷으로 보내는 패킷이 NAT를 지나면 목적지 주소가 공인 IP로 바뀐다.', a: false, p: 'p.19', why: '나가는 패킷은 출발지(사설 → 공인)가 바뀌고 목적지는 그대로입니다.' },
  { q: '인터넷에서 돌아온 응답 패킷은 NAT가 같은 변환표로 목적지를 사설 IP(와 포트)로 바꿔 내부 컴퓨터에 전달한다.', a: true, p: 'p.20', why: 'Response Traffic: DST 32.8.2.66:7777 → 10.6.6.61:2222.' },
  { q: '사설 주소는 인터넷에서 그대로 쓸 수 있다.', a: false, p: 'p.6', why: '사설주소는 사설네트워크 안에서만 — 인터넷 불가.' },
  { q: '서로 다른 사설네트워크라면 같은 사설 주소를 써도 된다.', a: true, p: 'p.6', why: '"사설네트워크가 다르면 같은 주소를 써도 됨".' },
  { q: '172.32.0.1 은 사설 주소이다.', a: false, p: 'p.7', why: 'Class B 사설 대역은 172.16.0.0 ~ 172.31.255.255 (/12) — 172.32 는 밖.' },
  { q: '192.168.10.5 는 사설 주소이다.', a: true, p: 'p.7', why: 'Class C 사설 대역 192.168.0.0 ~ 192.168.255.255.' },
  { q: 'NAT를 쓰면 패킷 처리에 지연이 생기고 패킷 추적이 어려워진다.', a: true, p: 'p.9', why: 'NAT 의 단점 — 처리 지연 · 추적 어려움 · 외부에서 내부 접근 어려움.' },
  { q: 'NAT를 쓰면 외부에서 내부 사설망으로 접근하기 쉬워진다.', a: false, p: 'p.9', why: '단점: 외부에서 내부 사설망으로는 접근 어려움.' },
  { q: 'Inside Global 은 내부 컴퓨터가 실제로 쓰는 사설 IP 이다.', a: false, p: 'p.10', why: '실제 사설 IP 는 Inside Local. Inside Global 은 나갈 때 변환된 공인 IP.' },
  { q: '목적지 컴퓨터가 공인 IP를 쓰면 Outside Global 과 Outside Local 은 같다.', a: true, p: 'p.10', why: '목적지에 NAT 가 없으니 바깥 주소 = 실제 주소.' },
  { q: 'NAT로 하나의 공인 IP로 들어온 요청을 여러 내부 서버의 사설 IP로 나눠 보낼 수 있다.', a: true, p: 'p.21 · 22', why: '서버 트래픽 분산 — 212.31.126.65 → 192.168.0.2 또는 .3 (랜덤 · 순차 등).' },
];
const NAT_BLANK = [
  { q: '하나의 공인 IP 주소를 여러 컴퓨터가 공유하도록 하는 NAT 방식은 (   ) 이다.', a: ['PAT', 'NAT 오버로딩', 'NAT overloading', 'Port Address Translation', '오버로딩'], show: 'PAT (NAT 오버로딩)', p: 'p.12 · 17', src: '2025 기말 2-③',
    wrong: [{ k: ['동적 NAT', '동적', 'Dynamic NAT'], why: '동적 NAT 는 풀에서 1:1 할당 — 공유(1:n)가 아니에요.' }, { k: ['정적 NAT', '정적', 'Static NAT'], why: '정적 NAT 는 1:1 고정 매핑이에요.' }] },
  { q: '사설 IP 주소를 공인 IP 주소로 변환해 주는 기술을 (   ) 라고 한다.', a: ['NAT', 'Network Address Translation', '네트워크 주소 변환'], show: 'NAT', p: 'p.8' },
  { q: '내부 컴퓨터들이 실제로 쓰는 사설 주소, 즉 출발지 NAT 로 변환하기 전 주소를 (   ) 라고 한다.', a: ['Inside Local', 'IL', '인사이드 로컬'], show: 'Inside Local', p: 'p.10',
    wrong: [{ k: ['Inside Global', 'IG'], why: 'Inside Global 은 변환 후 공인 주소예요.' }, { k: ['Outside Local', 'OL'], why: 'Outside 는 목적지 쪽이에요.' }] },
  { q: '내부 컴퓨터가 외부로 나갈 때 변환되는 공인 주소를 (   ) 라고 한다.', a: ['Inside Global', 'IG', '인사이드 글로벌'], show: 'Inside Global', p: 'p.10',
    wrong: [{ k: ['Inside Local', 'IL'], why: 'Inside Local 은 변환 전 사설 주소예요.' }, { k: ['Outside Global', 'OG'], why: 'Outside Global 은 목적지 쪽 공인 주소예요.' }] },
  { q: '사설 IP 와 공인 IP 를 미리 1:1 로 매핑해 두는 NAT 를 (   ) NAT 라고 한다.', a: ['정적', '정적 NAT', 'Static', 'Static NAT'], show: '정적(Static)', p: 'p.12 · 13',
    wrong: [{ k: ['동적', '동적 NAT', 'Dynamic'], why: '동적은 통신할 때 풀에서 할당해요 — "미리" 가 아니에요.' }] },
  { q: '공인 IP 풀(Pool)을 두고 인터넷과 통신할 때 내부 컴퓨터에 1:1 로 할당하는 NAT 를 (   ) NAT 라고 한다.', a: ['동적', '동적 NAT', 'Dynamic', 'Dynamic NAT'], show: '동적(Dynamic)', p: 'p.12 · 15',
    wrong: [{ k: ['PAT', 'NAT 오버로딩'], why: 'PAT 는 1:n 공유예요 — 풀 1:1 은 동적 NAT.' }] },
];

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let NAT = null;
const NAT_VIEWS = [['exam', '① 기출 OX · 빈칸'], ['pkt', '② 패킷 주소 따라가기'], ['table', '③ 변환표 만들기'], ['role', '④ 주소 이름']];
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
  .nat-ox { font-size: 16px; line-height: 1.75; margin: 4px 0 12px; }
  .nat-oxb { display: flex; gap: 10px; }
  .nat-oxb button { min-width: 86px; min-height: 48px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
  .nat-oxb button.ok { background: var(--hl); border-color: var(--hl); }
  .nat-oxb button.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .nat-oxb button:disabled { cursor: default; }
  .nat-oxb kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .nat-blank { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .nat-blank .nat-in { width: 220px; font-family: var(--sans); }
  .nat-prog { font-size: 12px; color: var(--sub); margin-bottom: 8px; font-family: var(--mono); }
  .nat-note { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 8px; }
  .nat-diag { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; margin: 4px 0 12px; }
  .nat-diag span { border: 1.5px solid var(--line); border-radius: 10px; padding: 4px 10px; font-family: var(--mono); }
  .nat-diag span.cloud { border-style: dashed; font-family: var(--sans); }
  .nat-diag i { font-style: normal; color: var(--sub); }
  @media (max-width: 760px) {
    .nat-net { grid-template-columns: 1fr; }
  }
  @media (max-width: 560px) {
    #nat-main .nat-tbl th, #nat-main .nat-tbl td { padding: 5px 4px; font-size: 12px; }
    .nat-in.ip { width: 128px; }
    .nat-in { font-size: 15px; }
    .nat-blank .nat-in { width: 100%; }
    .nat-tbl .w { display: none; }
    .nat-tbl .nat-in.ip { width: 118px; }
    .nat-tbl td.brk { white-space: normal; }
    .nat-tbl .nat-in:not(.ip):not(.ox) { width: 62px; }
  }
`;
function natLoadOpt() {
  try {
    const o = JSON.parse(localStorage.getItem('natOpt') || 'null');
    if (o && ['pat', 'dyn', 'static', 'mix'].includes(o.kind)) return { kind: o.kind };
  } catch (e) { /* 저장소 없음 */ }
  return { kind: 'pat' };
}
function natSaveOpt() { try { localStorage.setItem('natOpt', JSON.stringify(NAT.opt)); } catch (e) { /* 무시 */ } }
function natMount(root) {
  NAT = { view: 'exam', opt: natLoadOpt(), st: null };
  root.innerHTML = `<style>${NAT_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="nat-views"></div>
      <div class="nat-opts" id="nat-opts"></div>
      <div class="pr-sub" style="margin-top:10px">기출은 OX · 빈칸(PAT 문장이 다섯 해 반복)이라 ① 을 먼저 두었습니다. ② ~ ④ 는 강의 예제(p.14 · 16 · 19 · 20) 형식입니다.
        칸에서 Enter = 다음 빈칸, 다 채우면 채점 · 모두 맞으면 Enter = 다음 문제. PAT 의 공인 포트는 고르는 규칙이 수업에 없어 늘 문제에서 줍니다.</div>
    </div>
    <div id="nat-main"></div>`;
  natSetView('exam');
}
function natSetOpt(k, v) { NAT.opt[k] = v; natSaveOpt(); natRenderOpts(); natNext(); }
function natRenderOpts() {
  const v = NAT.view, el = document.getElementById('nat-opts');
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
function natNext() { natMode().make(); natRender(); }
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
  if (NAT.view === 'exam') { natExamEnter(); return; }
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

// ── ② 패킷 주소 따라가기 ──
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
    <h3 class="pr-h">② 패킷 주소 따라가기 <span class="pr-chip">${NAT_KIND_NAME[c.kind]}</span></h3>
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

// ── ③ 변환표 만들기 ──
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
    <h3 class="pr-h">③ 변환표 만들기 <span class="pr-chip">${NAT_KIND_NAME[set.kind]}</span></h3>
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

// ── ④ 주소 이름 ──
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
    <h3 class="pr-h">④ 주소 이름 붙이기</h3>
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

// ── ① 기출 OX · 빈칸 ──
function natMakeExam() {
  // 기출 문장(src) 6개는 늘 넣고, 나머지는 섞어서 10문항
  const ox = NAT_OX.map((it, i) => ({ t: 'ox', i })), bl = NAT_BLANK.map((it, i) => ({ t: 'bl', i }));
  const must = ox.filter(x => NAT_OX[x.i].src).concat(bl.filter(x => NAT_BLANK[x.i].src));
  const rest = natShuffle(ox.filter(x => !NAT_OX[x.i].src).concat(bl.filter(x => !NAT_BLANK[x.i].src))).slice(0, 10 - must.length);
  NAT.st = { order: natShuffle(must.concat(rest)), i: 0, pick: null, val: '', res: null, score: 0, done: false };
}
function natExamItem() { const S = NAT.st, x = S.order[S.i]; return x.t === 'ox' ? NAT_OX[x.i] : NAT_BLANK[x.i]; }
function natOXPick(b) {
  const S = NAT.st;
  if (S.done || S.pick != null || S.order[S.i].t !== 'ox') return;
  S.pick = b; if (b === natExamItem().a) S.score++;
  natRender();
}
function natBlankSubmit() {
  const S = NAT.st;
  if (S.done || S.res || S.order[S.i].t !== 'bl') return;
  const inp = natMain().querySelector('input.nat-in'); if (inp) S.val = inp.value;
  if (!String(S.val).trim()) return;
  S.res = natBlankCheck(S.val, natExamItem()); if (S.res.ok) S.score++;
  natRender();
  natFocusFirst();
}
function natExamNext() {
  const S = NAT.st;
  if (S.pick == null && !S.res) return;
  if (S.i + 1 >= S.order.length) S.done = true; else { S.i++; S.pick = null; S.res = null; S.val = ''; }
  natRender();
  natFocusFirst();
}
function natExamEnter() {
  const S = NAT.st;
  if (S.done) { natNext(); natFocusFirst(); return; }
  if (S.order[S.i].t === 'bl' && !S.res) { natBlankSubmit(); return; }
  natExamNext();
}
function natRenderExam() {
  const S = NAT.st;
  if (S.done) {
    natMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">① 기출 OX · 빈칸</h3>
      <div class="pr-result ${S.score === S.order.length ? 'good' : 'bad'}" style="font-size:15px"><b>${S.score} / ${S.order.length}</b> 맞았습니다.
      <span style="font-size:13px">기말 OX 는 틀리면 −1 점 — 맞을 확률이 1/3 보다 크면 쓰는 쪽이 이득(경향분석 5절).</span></div>
      <div class="pr-actions"><button class="pr-btn" onclick="natNext()">🔁 새 세트 (Enter)</button></div></div>`;
    return;
  }
  const x = S.order[S.i], it = natExamItem();
  let body;
  if (x.t === 'ox') {
    const p = S.pick, a = p != null, cls = b => (!a ? '' : b === it.a ? 'ok' : b === p ? 'ng' : '');
    body = `<div class="nat-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}${escHtml(it.q)}</div>
      <div class="nat-oxb nat-choices"><button class="${cls(true)}" ${a ? 'disabled' : ''} onclick="natOXPick(true)">O<kbd>O</kbd></button><button class="${cls(false)}" ${a ? 'disabled' : ''} onclick="natOXPick(false)">X<kbd>X</kbd></button></div>
      ${a ? `<div class="pr-answer">${p === it.a ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${it.a ? 'O' : 'X'}</b> — ${escHtml(it.why)} <span class="pr-chip">${it.p}</span></div>
        <div class="pr-actions"><button class="pr-btn" onclick="natExamNext()">다음 → (Enter)</button></div>` : ''}`;
  } else {
    const r = S.res, mk = r ? (r.ok ? ' ok' : ' ng') : '';
    body = `<div class="nat-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}<span class="pr-chip">빈칸</span> ${escHtml(it.q)}</div>
      <div class="nat-blank"><input class="pr-num nat-in${mk}" value="${escHtml(S.val)}" placeholder="용어" spellcheck="false" autocomplete="off" aria-label="빈칸 답" ${r ? 'readonly' : ''}
        oninput="NAT.st.val = this.value" onkeydown="natKey(event)"><button class="pr-btn indigo" onclick="${r ? 'natExamNext()' : 'natBlankSubmit()'}">${r ? '다음 →' : '확인'} (Enter)</button></div>
      ${r ? `<div class="pr-answer">${r.ok ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.' + (r.why ? ' ' + escHtml(r.why) : '')} 정답 <b>${escHtml(it.show)}</b> <span class="pr-chip">${it.p}</span></div>` : ''}`;
  }
  natMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">① 기출 OX · 빈칸</h3>
    <div class="nat-prog">${S.i + 1} / ${S.order.length} · 맞음 ${S.score}</div>${body}</div>`;
}

const NAT_MODES = {
  exam: { make: natMakeExam, render: natRenderExam, check() {} },
  pkt: { make() { natMakePkt(); }, render: natRenderPkt, check: natCheckPkt },
  table: { make() { natMakeTable(); }, render: natRenderTable, check: natCheckTable },
  role: { make: natMakeRole, render: natRenderRole, check: natCheckRole },
};

registerPractice({
  id: 'nat', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '🔀', title: 'NAT · PAT 주소 변환',
  desc: '기출 PAT OX · 빈칸을 풀고, 패킷이 NAT 를 지날 때 출발지 · 목적지 IP 와 포트가 어떻게 바뀌는지, 변환표에 줄이 언제 생기는지, Inside / Outside 주소 이름을 연습하세요. 틀린 칸에는 흔한 실수(목적지를 바꿈, PAT 포트 안 바꿈, 사설 포트만 보고 줄 고름 등)를 알려 줍니다',
  mount: natMount,
  onKey(act, e) {
    if (!NAT || NAT.view !== 'exam' || (act !== 'o' && act !== 'x')) return;
    if (NAT.st.done || NAT.st.order[NAT.st.i].t !== 'ox') return;
    e.preventDefault(); natOXPick(act === 'o');
  },
  onEnter(e) {
    if (!NAT) return;
    if (NAT.view === 'exam') { e.preventDefault(); natExamEnter(); return; }
    if (natAllOk() || NAT.st.revealed) { e.preventDefault(); natNext(); natFocusFirst(); }
  },
});
