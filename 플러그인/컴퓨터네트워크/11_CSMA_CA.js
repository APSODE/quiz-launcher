// 11_CSMA_CA.js — quiz_launcher 플러그인: 무선 랜 CSMA/CA 백오프 — 시간 축 따라가기 · 경쟁 창 표 · 충돌 따라가기 · 함정 OX
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 cs / CS 접두어 (다른 컴네 플러그인: gb · dns · rr · sn · rt · tc · fg).
//
// 수업 기준 (12장/추가8_무선 MAC 프로토콜.ppt, 쪽 번호는 슬라이드 아래 "- N -")
//   p.9    CSMA/CD 를 못 쓰는 이유: 충돌 감지 어려움 — 신호 세기 감소(거리).  ※ p.10 숨은 단말은 시험 범위(rev 11) 제외어 → 쓰지 않는다
//   p.11   DCF: 제어 장치 없음 · 경쟁 기반 · 최선형 · CSMA/CA 기반 · 기본 / PCF: 제어 장치(AP) · 비경쟁 · 폴링 · 선택
//   p.12   CSMA/CD: 충돌 후 백오프 타이머 & 재전송
//   p.13   1단계: 일정 시간(DIFS) 동안 여러 번 채널 감지 — 이유: 전파지연 시간 차이로 인한 미감지 회피
//          2단계: Idle 로 감지돼도 전송 전 백오프 타이머만큼 대기 (CSMA/CD 는 Idle 이면 바로 전송)
//   p.14   타이머 = rand(0, 2^m − 1) × 타임 슬롯, m: 5, 6, 7, 8, 9, 10, 10, 10, … (충돌 수)
//          표: 802.11b Slot 20µs · DIFS 50µs, 802.11a Slot 9µs · DIFS 34µs (그 밖의 표준 값도 표에 있음)
//   p.15   매 타임 슬롯마다 감지: Idle → 타이머 1 감소, 0 이면 전송 / Busy → 타이머 멈춤, 1 · 2단계 반복,
//          단 백오프 타이머는 다시 고르지 않고 기존 타이머 사용
//   p.16   1 · 2단계를 해도 충돌 가능(동시에 1단계 시작 + 같은 백오프 값) → 재전송
//   p.17   송신자: 데이터 한 개 → ACK 대기, 못 받으면 타임아웃 후 재전송 / 수신자: 에러 없음 → ACK, 에러 → 폐기 · 무응답 / CSMA/CD 는 ACK 없음
//   p.18~19 정상 동작 · 에러 발생 동작 그림 (타이머 → 데이터 → (ACK 없음) → 다시 1 · 2단계)
//   p.20   동작 예: A 5 · C 8 을 고름(Choose Timer) → A 전송, C 는 3 에서 정지 → B 가 ACK → DIFS →
//          A 는 새 타이머 7, C 는 3 이어감(Resume Timer) → C 전송 → B 가 ACK.  그림에서 ACK 는 DATA 바로 뒤(틈 없음)
//   p.22   802.11 프레임(주소 4개) ≠ 802.3 프레임
//
//   슬라이드에 없어 문제에서 값을 주거나 넣지 않은 것 (12-18 사용자 확인: 모두 추천안):
//     SIFS(넣지 않음 — ACK 는 p.20 그림처럼 DATA 바로 뒤), RTS/CTS(넣지 않음), 타임아웃 길이 · DATA · ACK 길이(문제에서 줌),
//     성공 뒤 m = 5 (슬라이드는 "m … (충돌 수)" 만 — 새 프레임은 충돌 수 0 으로 해석),
//     충돌 뒤 충돌하지 않은 다른 단말이 언제 DIFS 를 시작하는지(그런 문제는 만들지 않음 — 시뮬레이터가 asym 으로 표시)
//
// 기출 (정답_대조표.md): 무선 LAN · CSMA/CA 6문항은 모두 OX · 서술 — 시간 축 계산 문항은 없다.
//   OX 2024 ⑪ 전파지연 미감지 방지 = 백오프 타이머 (X, DIFS) · 2025 ⑫ 충돌 완전 제거 (X) · 2018 ③ 이더넷 · 무선 랜 프레임 같음 (X)
//   · 2021 ⑥ CSMA/CD 수신자 ACK/NACK (X) · 서술 2021-6 무선에서 CSMA/CD 불가 이유 → ④ 함정 OX 에 넣음.
//   Address 3 (2020 ⑨ · 2024 ⑬) 은 판정이 갈려(대조표 '사용자 확인') 넣지 않았다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — 검사 tools/cn-csma-check.js 가 vm 에서 불러 참조 구현과 비교한다)
//   csM(k)                 그 프레임의 충돌 수 k → m = min(5 + k, 10)
//   csMax(m)               고를 수 있는 최대값 2^m − 1
//   csSim(sc, drawFn)      sc = { slot, difs, data, ack, to, t0, st: [{ n, frames, draws: [...] }] }
//                          → { rounds, asym, err, draws: { n: [쓴 값] }, unused }
//                          round = { k, idle, difsEnd, before{n: 카운터}, drawn{n: { v, m }}, c, senders[], collide, start, end,
//                                    ackEnd(성공) | wait(충돌: end + to), after{n: 보내는 순간 카운터, 보낸 단말 0}, mNext{충돌한 n: 다음 m},
//                                    orig{n: 지금 타이머를 뽑았을 때 값}, nextDraw{n: 다음에 뽑을 값 | null}, kBefore{n: 충돌 수} }
//                          drawFn(n, m) 가 있으면 값이 모자랄 때 그 함수로 뽑아 draws 에 적는다(문제 만들기용)
//   csParseNum(s) · csParseWho(s)   칸 해석
//   csCellCheck(kind, raw, c)       칸 채점 + 실수 안내 → { ok, why }   kind = 'who' | 'at' | 'cnt' | 'm' | 'bm' | 'bmax' | 'bwait'
//   CS_STD · CS_EXAMPLES · CS_OX
// ════════════════════════════════════════════════════════
const CS_STD = { b: { name: '802.11b', slot: 20, difs: 50 }, a: { name: '802.11a', slot: 9, difs: 34 } };
function csM(k) { return Math.min(5 + k, 10); }
function csMax(m) { return Math.pow(2, m) - 1; }
function csSim(sc, drawFn) {
  const S = sc.st.map(s => ({ n: s.n, left: s.frames, k: 0, cnt: null, di: 0, ready: sc.t0 || 0, orig: null, draws: (s.draws || []).slice() }));
  const rounds = [];
  let T = sc.t0 || 0, asym = false, err = null;
  for (let guard = 0; S.some(s => s.left > 0); guard++) {
    if (guard >= 24) { err = '차례가 너무 많음'; break; }
    let act = S.filter(s => s.left > 0 && s.ready <= T);
    if (!act.length) { T = Math.min(...S.filter(s => s.left > 0).map(s => s.ready)); act = S.filter(s => s.left > 0 && s.ready <= T); }
    if (S.some(s => s.left > 0 && s.ready > T)) { asym = true; break; }       // 충돌 뒤 다른 단말이 먼저 경쟁 — 슬라이드에 규칙 없음
    const r = { k: rounds.length + 1, idle: T, difsEnd: T + sc.difs, before: {}, drawn: {}, after: {}, mNext: {}, orig: {}, nextDraw: {}, kBefore: {} };
    for (const s of act) {
      r.kBefore[s.n] = s.k;
      if (s.cnt == null) {
        const m = csM(s.k);
        let v;
        if (s.di < s.draws.length) v = s.draws[s.di];
        else if (drawFn) { v = drawFn(s.n, m); s.draws.push(v); }
        else { err = s.n + ' 의 뽑을 값이 모자람'; break; }
        s.di++;
        if (!Number.isInteger(v) || v < 0 || v > csMax(m)) { err = `${s.n} 의 값 ${v} 가 범위 0 ~ ${csMax(m)} 밖`; break; }
        s.cnt = v; s.orig = v; r.drawn[s.n] = { v, m };
      }
      r.before[s.n] = s.cnt;
    }
    if (err) break;
    r.c = Math.min(...act.map(s => s.cnt));
    const snd = act.filter(s => s.cnt === r.c);
    r.senders = snd.map(s => s.n);
    r.collide = snd.length > 1;
    r.start = r.difsEnd + r.c * sc.slot;
    r.end = r.start + sc.data;
    for (const s of act) { r.orig[s.n] = s.orig; s.cnt -= r.c; r.after[s.n] = s.cnt; }
    if (!r.collide) {
      const s = snd[0];
      s.left--; s.k = 0; s.cnt = null; s.orig = null;
      r.ackEnd = r.end + sc.ack; T = r.ackEnd;
    } else {
      for (const s of snd) { s.k++; s.cnt = null; s.orig = null; s.ready = r.end + sc.to; r.mNext[s.n] = csM(s.k); }
      r.wait = r.end + sc.to; T = r.end;
    }
    for (const s of act) r.nextDraw[s.n] = s.di < s.draws.length ? s.draws[s.di] : null;
    rounds.push(r);
  }
  const draws = {}; let unused = false;
  S.forEach(s => { draws[s.n] = s.draws.slice(0, s.di); if (s.di < s.draws.length) unused = true; });
  return { rounds, asym, err, draws, unused };
}
function csParseNum(s) {
  const t = String(s == null ? '' : s).replace(/[,\s]/g, '').replace(/(µs|μs|us|㎲)$/i, '');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}
function csParseWho(s) {
  const t = String(s == null ? '' : s).toUpperCase().replace(/충돌|와|과|랑|,|·|\/|\+|&|\s/g, '');
  if (!t || /[^A-Z]/.test(t)) return null;
  return [...new Set(t.split(''))].sort();
}
const CS_NO = { ok: false, why: '' };
// c = { r(정답 차례), prev(앞 차례 | null), sc, n(단말), k(충돌 수), m, slot }
function csCellCheck(kind, raw, c) {
  const v = kind === 'who' ? csParseWho(raw) : csParseNum(raw);
  if (v == null) return { ok: false, why: String(raw || '').trim() ? (kind === 'who' ? '단말 이름(A · C · D)으로 쓰세요. 충돌이면 둘 다(예: A, C).' : '수로 쓰세요.') : '빈칸입니다.' };
  const r = c.r, sc = c.sc;
  if (kind === 'who') {
    const ans = r.senders.slice().sort();
    if (v.join() === ans.join()) return { ok: true, why: '' };
    const outs = v.filter(x => !(x in r.before));
    if (outs.length) return { ok: false, why: `${outs.join(' · ')} 는 이번 차례에 경쟁하지 않습니다(보낼 프레임이 없음).` };
    if (r.collide && v.length === 1) return { ok: false, why: '카운터가 같은 단말이 둘 — 같은 슬롯에 함께 0 이 되어 동시에 보내고 충돌합니다 (p.16). 둘 다 적으세요.' };
    if (!r.collide && v.length > 1) return { ok: false, why: '충돌은 카운터가 같을 때만 납니다. 남은 카운터가 가장 작은 단말 하나가 먼저 0 이 됩니다 (p.15).' };
    const x = v[0];
    if (r.drawn[x] && !r.drawn[ans[0]]) return { ok: false, why: `${x} 가 방금 새로 뽑은 값보다, 멈췄다가 이어 가는 ${ans[0]} 의 남은 값이 더 작습니다 (p.20: C 3 < A 7).` };
    return { ok: false, why: `${x} 의 카운터가 더 큽니다. 이번 차례에 카운터가 가장 작은 단말이 먼저 0 이 됩니다 (p.15).` };
  }
  if (kind === 'at') {
    if (v === r.start) return { ok: true, why: '' };
    const p = c.prev;
    if (sc.difs && v === r.start - sc.difs) return { ok: false, why: '채널이 빈 뒤 DIFS 를 먼저 기다립니다(1단계), 백오프는 그 다음 (p.13).' };
    if (p && !p.collide && sc.ack && v === r.start - sc.ack) return { ok: false, why: '앞 DATA 가 끝나도 B 의 ACK 가 끝나야 채널이 빕니다 (p.17, p.20 — ACK 뒤에 DIFS).' };
    if (p && p.collide && sc.to && v === r.start - sc.to) return { ok: false, why: '충돌하면 ACK 가 오지 않아, 타임아웃이 지난 뒤에 다시 1단계(DIFS)부터 합니다 (p.17 · 19).' };
    if (v === r.start - sc.slot || v === r.start + sc.slot) return { ok: false, why: '슬롯 하나 차이 — 카운터가 c 면 DIFS 뒤 c 슬롯이 지나 0 이 되는 순간 보냅니다 (p.15).' };
    if (r.c > 0 && sc.slot > 1 && v === r.difsEnd + r.c) return { ok: false, why: '카운터는 슬롯 개수입니다 — 카운터 × 슬롯 시간(µs)을 더하세요 (p.14).' };
    if (r.c > 0 && v < r.difsEnd) return { ok: false, why: 'DIFS 가 끝나기 전에는 보낼 수 없습니다 (p.13).' };
    return { ok: false, why: '시각 = 채널이 빈 시각(앞 ACK 끝, 충돌이면 타임아웃 끝) + DIFS + 가장 작은 카운터 × 슬롯 (p.13~15).' };
  }
  if (kind === 'cnt') {
    const ans = r.after[c.n];
    if (v === ans) return { ok: true, why: '' };
    if (ans === 0) return { ok: false, why: '보내는 단말은 카운터가 0 이 되는 순간 보냅니다 (p.15).' };
    const b = r.before[c.n], o = r.orig[c.n], nx = r.nextDraw[c.n];
    if (v === 0) return { ok: false, why: '이 단말은 보내지 않습니다 — 카운터가 0 이 되기 전에 채널이 Busy 가 되어 멈춥니다 (p.15).' };
    if (v === b) return { ok: false, why: '보낸 단말이 0 이 될 때까지 채널이 비어 있던 슬롯만큼 이 단말 카운터도 줄었습니다 (p.15: Idle 이면 슬롯마다 1 감소).' };
    if (o != null && o !== b && v === o) return { ok: false, why: '처음 뽑은 값으로 되돌아가지 않습니다 — Busy 때 멈춘 값에서 이어서 줄어듭니다 (p.15, p.20 Resume Timer).' };
    if (nx != null && v === nx) return { ok: false, why: '멈춘 단말은 새로 뽑지 않고 기존 타이머를 씁니다 (p.15). 그 값은 다음 프레임 때 씁니다.' };
    if (Math.abs(v - ans) === 1) return { ok: false, why: '한 슬롯 차이 — 보낸 단말과 똑같은 슬롯 수만큼 줄어듭니다 (p.20: 8 − 5 = 3).' };
    return { ok: false, why: '남은 카운터 = 이번 차례 처음 값 − 보낸 단말의 카운터 (p.15, p.20: 8 − 5 = 3).' };
  }
  if (kind === 'm' || kind === 'bm') {
    const ans = csM(c.k);
    if (v === ans) return { ok: true, why: '' };
    if (v === c.k) return { ok: false, why: 'm 은 충돌 수가 아니라 5 에서 시작해 충돌마다 1 씩 커집니다 (p.14: m = 5, 6, 7, …).' };
    if (kind === 'm' && v === csM(c.k - 1)) return { ok: false, why: '충돌했으니 m 이 1 커집니다 (p.14).' };
    if (v > 10) return { ok: false, why: 'm 은 10 에서 더 커지지 않습니다 (p.14: …, 9, 10, 10, 10).' };
    if (v === 5 + c.k - 1 || v === 4 + c.k) return { ok: false, why: '충돌 0번(처음 전송)이 m = 5 입니다 (p.14).' };
    return { ok: false, why: 'm = 5 + 충돌 수, 최대 10 (p.14).' };
  }
  if (kind === 'bmax') {
    const ans = csMax(c.m);
    if (v === ans) return { ok: true, why: '' };
    if (v === Math.pow(2, c.m)) return { ok: false, why: 'rand(0, 2^m − 1) — 0 부터라 가장 큰 값은 2^m − 1 입니다 (p.14).' };
    if (v === csMax(c.m) * c.slot) return { ok: false, why: '이 칸은 슬롯 개수(카운터 값)입니다. 시간은 다음 칸 (p.14).' };
    return { ok: false, why: '가장 큰 값 = 2^m − 1 (p.14). m 칸부터 확인해 보세요.' };
  }
  if (kind === 'bwait') {
    const ans = csMax(c.m) * c.slot;
    if (v === ans) return { ok: true, why: '' };
    if (v === Math.pow(2, c.m) * c.slot) return { ok: false, why: '가장 큰 카운터는 2^m − 1 — (2^m − 1) × 슬롯 (p.14).' };
    if (v === csMax(c.m)) return { ok: false, why: '슬롯 개수에 슬롯 시간(µs)을 곱하세요 (p.14: 타이머 = rand × 타임 슬롯).' };
    if (c.difs && v === ans + c.difs) return { ok: false, why: '백오프 타이머만 묻습니다 — DIFS 는 그 앞 1단계 (p.13).' };
    return { ok: false, why: '최대 백오프 = (2^m − 1) × 슬롯 시간 (p.14).' };
  }
  return CS_NO;
}
const CS_EXAMPLES = {
  // p.20 그림 그대로: A 5 → (다음 프레임) 7, C 8. 그림에 µs 값은 없어 802.11b(p.14 표) · DATA 300 · ACK 40 을 둔다.
  lec: { std: 'b', data: 300, ack: 40, to: 0, t0: 0, tag: '수업 예제 p.20', st: [{ n: 'A', frames: 2, draws: [5, 7] }, { n: 'C', frames: 1, draws: [8] }] },
};

// ════════════════════════════════════════════════════════
//  무작위 문제
// ════════════════════════════════════════════════════════
const CS_NAMES = ['A', 'C', 'D'];
function csPick(a) { return a[prRand(0, a.length - 1)]; }
function csBaseCase(std) {
  const sd = CS_STD[std] || CS_STD.b;
  return std === 'a'
    ? { std: 'a', slot: sd.slot, difs: sd.difs, data: csPick([100, 150, 200, 250]), ack: 30, to: csPick([50, 60]), t0: 0 }
    : { std: 'b', slot: sd.slot, difs: sd.difs, data: csPick([200, 250, 300, 400, 500]), ack: csPick([40, 60]), to: csPick([80, 100]), t0: 0 };
}
// ① 충돌 없는 문제 (단말 n 대)
function csNewBasic(std, n) {
  for (let tries = 0; tries < 400; tries++) {
    const c = csBaseCase(std), names = CS_NAMES.slice(0, n);
    const fr = names.map(() => 1);
    const extra = n === 2 ? prRand(1, 2) : prRand(0, 2);
    for (let i = 0; i < extra; i++) fr[prRand(0, n - 1)] = 2;
    c.st = names.map((nm, i) => ({ n: nm, frames: fr[i], draws: [] }));
    const res = csSim(c, (nm, m) => prRand(0, csMax(m)));
    if (res.err || res.asym || res.rounds.some(r => r.collide)) continue;
    if (res.rounds.length < 2 || res.rounds.length > 5) continue;
    c.st.forEach(s => { s.draws = res.draws[s.n]; });
    return c;
  }
  return csFromExample(CS_EXAMPLES.lec);
}
// ③ 첫 차례가 충돌인 문제 (두 단말) — 충돌 뒤 다시 뽑은 값 하나 이상은 31 보다 크게(범위가 넓어진 것을 보이게)
function csNewCollide(std) {
  for (let tries = 0; tries < 600; tries++) {
    const c = csBaseCase(std), same = prRand(0, 12);
    c.st = [{ n: 'A', frames: prRand(1, 2), draws: [same] }, { n: 'C', frames: 1, draws: [same] }];
    const res = csSim(c, (nm, m) => prRand(0, csMax(m)));
    if (res.err || res.asym || !res.rounds[0].collide) continue;
    if (res.rounds.length < 3 || res.rounds.length > 5) continue;
    const after = c.st.map(s => res.draws[s.n].slice(1)).flat();
    if (!after.some(v => v > 31)) continue;
    c.st.forEach(s => { s.draws = res.draws[s.n]; });
    return c;
  }
  return null;
}
function csFromExample(e) {
  const sd = CS_STD[e.std];
  return Object.assign({ slot: sd.slot, difs: sd.difs }, JSON.parse(JSON.stringify(e)));
}
// ② 경쟁 창 표: 충돌 수 4줄 (0, 1~4 두 개, 5 이상 하나)
function csNewWindow(std) {
  const sd = CS_STD[std] || CS_STD.b, ks = [0];
  while (ks.length < 3) { const k = prRand(1, 4); if (!ks.includes(k)) ks.push(k); }
  ks.push(prRand(5, 9));
  ks.sort(() => Math.random() - 0.5);
  return { std, slot: sd.slot, difs: sd.difs, ks };
}

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let CS = null;
const CS_VIEWS = [['trace', '① 시간 축 따라가기'], ['window', '② 경쟁 창 표'], ['collide', '③ 충돌 따라가기'], ['trap', '④ 함정 OX']];
const CS_CSS = `
  .cs-in { width: 74px; font-family: var(--mono); }
  .cs-in.ok { border-bottom-color: var(--ok); background: var(--sage-bg); }
  .cs-in.ng { border-bottom-color: var(--bad); background: var(--bad-bg); }
  .cs-given { font-size: 15px; line-height: 1.8; margin: 0 0 10px; }
  .cs-given .m { font-family: var(--mono); font-weight: 600; }
  .cs-draws { display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 2px 0 10px; font-family: var(--mono); font-size: 15px; }
  .cs-draws span { background: var(--wait-bg); border-radius: 8px; padding: 3px 10px; }
  .cs-draws b { font-family: var(--sans); margin-right: 6px; }
  .cs-opts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; align-items: center; margin-top: 12px; }
  .cs-opts .k { font-size: 12px; font-weight: 700; color: var(--sub); }
  .cs-opts .pr-seg button { min-height: 34px; font-size: 13px; }
  .cs-tbl th { white-space: nowrap; }
  .cs-tbl td.k, .cs-tbl th.k { font-family: var(--sans); font-weight: 700; white-space: nowrap; }
  .cs-tbl td.na { color: var(--faint); }
  .cs-tbl tr.sub td { border-bottom-style: dashed; font-family: var(--sans); font-size: 13px; text-align: left; }
  .cs-tbl tr.sub .cs-in { width: 56px; margin: 0 10px 0 4px; }
  .cs-why { list-style: none; padding: 0; margin: 6px 0 0; }
  .cs-why li { padding: 3px 0; }
  .cs-why li b { font-family: var(--sans); }
  .cs-steps { margin: 6px 0 8px; padding-left: 20px; }
  .cs-steps li { margin: 3px 0; }
  .cs-tl { overflow-x: auto; margin: 4px 0 10px; }
  .cs-tl svg { display: block; width: 100%; min-width: 560px; height: auto; font-family: var(--mono); }
  .cs-tl .ax { stroke: var(--ink); stroke-width: 2.5; }
  .cs-tl .g { stroke: var(--line); stroke-width: 1; }
  .cs-tl .rl { font-family: var(--sans); font-weight: 700; font-size: 17px; fill: var(--ink); }
  .cs-tl .busy { fill: #7C83D6; } .cs-tl .busyt { fill: #fff; font-size: 13px; font-family: var(--sans); }
  .cs-tl .slot { fill: #F4C46B; stroke: #B9862B; stroke-width: 1; }
  .cs-tl .data { fill: #8FD1A8; stroke: #3E8A60; } .cs-tl .data.bad { fill: #F5B49A; stroke: #B8420F; }
  .cs-tl .ack { fill: #CFE6D7; stroke: #3E8A60; }
  .cs-tl .lbl { font-size: 13px; font-weight: 600; fill: var(--ink); font-family: var(--sans); }
  .cs-tl .num { font-size: 13px; font-weight: 700; fill: #fff; }
  .cs-tl .numc { fill: #3E8A60; } .cs-tl .numc.re { fill: #B9862B; }
  .cs-tl .difs { stroke: #3B48C4; stroke-width: 1.5; } .cs-tl .difst { fill: #3B48C4; font-size: 12px; font-family: var(--sans); }
  .cs-tl .to { stroke: var(--bad); stroke-width: 2; stroke-dasharray: 5 4; } .cs-tl .tot { fill: var(--bad); font-size: 12px; font-family: var(--sans); }
  .cs-tl .tk { font-size: 12px; fill: var(--sub); }
  .cs-tl .hint { font-size: 13px; fill: var(--sub); font-family: var(--sans); }
  .cs-legend { font-size: 12px; color: var(--sub); margin-top: -4px; }
  .cs-ox { font-size: 16px; line-height: 1.75; margin: 4px 0 12px; }
  .cs-oxb { display: flex; gap: 10px; }
  .cs-oxb button { min-width: 86px; min-height: 48px; border: 1px solid var(--off-line); background: var(--card); border-radius: 12px; font: inherit; font-size: 20px; font-weight: 800; cursor: pointer; }
  .cs-oxb button.ok { background: var(--hl); border-color: var(--hl); }
  .cs-oxb button.ng { background: var(--bad-bg); border-color: var(--bad-bg); }
  .cs-oxb button:disabled { cursor: default; }
  .cs-oxb kbd { font-size: 10px; color: var(--sub); font-weight: 500; margin-left: 4px; }
  .cs-prog { font-size: 12px; color: var(--sub); margin-bottom: 8px; font-family: var(--mono); }
  @media (max-width: 560px) {
    .cs-tbl { width: 100%; table-layout: fixed; }
    .cs-tbl th, .cs-tbl td { padding: 6px 3px; font-size: 12px; }
    .cs-tbl th small { display: none; }
    .cs-tbl th.k, .cs-tbl td.k { width: 30px; }
    .cs-tbl .cs-in { width: 100%; min-width: 0; box-sizing: border-box; padding-left: 2px; padding-right: 2px; font-size: 15px; }
    .cs-tbl tr.sub .cs-in { width: 44px; }
    .cs-given { font-size: 14px; }
  }
`;
function csLoadOpt() {
  try {
    const o = JSON.parse(localStorage.getItem('csOpt') || 'null');
    if (o) return { std: o.std === 'a' ? 'a' : 'b', n: o.n === 3 ? 3 : 2, time: o.time === 'off' ? 'off' : 'on' };
  } catch (e) { /* 저장소 없음 */ }
  return { std: 'b', n: 2, time: 'on' };
}
function csSaveOpt() { try { localStorage.setItem('csOpt', JSON.stringify(CS.opt)); } catch (e) { /* 무시 */ } }
function csMount(root) {
  CS = { view: 'trace', opt: csLoadOpt(), st: null };
  root.innerHTML = `<style>${CS_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 모드</h3>
      <div class="pr-seg" id="cs-views"></div>
      <div class="cs-opts" id="cs-opts"></div>
      <div class="pr-sub" style="margin-top:10px">슬롯 · DIFS 는 강의 p.14 표 값, DATA · ACK · 타임아웃 길이는 문제에서 정한 값입니다. ACK 는 DATA 바로 뒤(p.20 그림).
        칸에서 Enter = 다음 빈칸, 다 채우면 채점 · 채점 뒤 모두 맞으면 Enter = 다음 문제. 설정은 브라우저에 기억합니다.</div>
    </div>
    <div id="cs-main"></div>`;
  csSetView('trace');
}
function csSetOpt(k, v) { CS.opt[k] = v; csSaveOpt(); csRenderOpts(); if (k === 'time') { if (CS.st) { CS.st.marks = null; CS.st.whys = null; } csRender(); } else csNext(); }
function csSeg(k, pairs) {
  return `<div class="pr-seg">${pairs.map(([v, nm]) => `<button class="${CS.opt[k] === v ? 'active' : ''}" onclick="csSetOpt('${k}', ${JSON.stringify(v).replace(/"/g, '&quot;')})">${nm}</button>`).join('')}</div>`;
}
function csRenderOpts() {
  const v = CS.view;
  let h = '';
  if (v !== 'trap') h += `<span class="k">표준</span>${csSeg('std', [['b', '802.11b (슬롯 20 · DIFS 50µs)'], ['a', '802.11a (슬롯 9 · DIFS 34µs)']])}`;
  if (v === 'trace') h += `<span class="k">단말 수</span>${csSeg('n', [[2, '2대 (A · C)'], [3, '3대 (A · C · D)']])}`;
  if (v === 'trace' || v === 'collide') h += `<span class="k">시각 칸</span>${csSeg('time', [['on', '시각(µs)도 쓰기'], ['off', '카운터만 (쉬움)']])}`;
  document.getElementById('cs-opts').innerHTML = h;
}
function csSetView(v) {
  CS.view = v;
  document.getElementById('cs-views').innerHTML = CS_VIEWS.map(([id, nm]) => `<button class="${v === id ? 'active' : ''}" onclick="csSetView('${id}')">${nm}</button>`).join('');
  csRenderOpts();
  csNext();
}
function csMain() { return document.getElementById('cs-main'); }
function csMode() { return CS_MODES[CS.view]; }
function csNext() { csMode().make(); csRender(); }
function csRender() { csMode().render(); }
function csCheck() {
  csMode().check(); csRender();
  const bad = csMain().querySelector('input.cs-in.ng'), res = csMain().querySelector('.pr-result');
  if (res && res.scrollIntoView) res.scrollIntoView({ block: 'nearest' });
  if (bad) bad.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function csReveal() { CS.st.revealed = true; csRender(); }
function csAllOk() { const S = CS.st; return !!S && !!S.marks && Object.keys(S.marks).length > 0 && Object.values(S.marks).every(Boolean); }
function csKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault(); e.stopPropagation();
  if (csAllOk()) { csNext(); csFocusFirst(); return; }
  const ins = [...csMain().querySelectorAll('input.cs-in')], k = ins.indexOf(e.target);
  if (!e.ctrlKey && !e.metaKey) {
    const nx = ins.slice(k + 1).concat(ins.slice(0, Math.max(k, 0))).find(x => !x.value.trim());
    if (nx) { nx.focus(); return; }
  }
  csCheck();
}
function csFocusFirst() { const x = csMain().querySelector('input.cs-in'); if (x) x.focus(); }
function csInput(key, ph, mode) {
  const S = CS.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num cs-in${mk}" data-k="${key}" value="${escHtml(S.vals[key] || '')}" placeholder="${ph || ''}" spellcheck="false" autocomplete="off" inputmode="${mode || 'numeric'}"
    aria-label="${escHtml(S.labels && S.labels[key] || key)}" oninput="CS.st.vals['${key}'] = this.value" onkeydown="csKey(event)">`;
}
function csActions(extra) {
  return `<div class="pr-actions">
    <button class="pr-btn indigo" onclick="csCheck()">✅ 채점하기</button>
    <button class="pr-btn ghost" onclick="csReveal()">👀 풀이 보기</button>
    <button class="pr-btn" onclick="csNext()">다음 문제 →</button>${extra || ''}</div>`;
}
function csResult() {
  const S = CS.st;
  if (!S.marks) return '';
  const keys = Object.keys(S.marks), ok = keys.filter(k => S.marks[k]).length;
  if (ok === keys.length) return `<div class="pr-result good"><b>🎉 모두 정답입니다!</b> ${ok} / ${keys.length} · Enter = 다음 문제</div>`;
  const list = keys.filter(k => !S.marks[k]).map(k => `<li><b>${escHtml(S.labels[k])}</b> — ${S.whys[k] ? escHtml(S.whys[k]) : '다시 계산해 보세요.'}</li>`).join('');
  return `<div class="pr-result bad"><b>채점 결과</b> ${ok} / ${keys.length} 정답 · 빨간 칸을 고쳐 Enter 로 다시 채점하세요.<ul class="cs-why">${list}</ul></div>`;
}

// ── 시간 축 그림 (p.20 모양: 단말 줄마다 Busy · 슬롯 상자 · DATA, B 줄에 ACK, 위에 DIFS) ──
// upto = 그릴 차례 수 (0 이면 처음 Busy 와 줄만)
function csSvg(sc, rounds, upto) {
  const names = sc.st.map(s => s.n), rows = [names[0], 'B'].concat(names.slice(1));
  const last = rounds[rounds.length - 1], tEnd = last ? (last.ackEnd || last.wait || last.end) : 400;
  const pre = Math.max(40, Math.round(tEnd * 0.05)), W = 1000, X0 = 70, X1 = W - 16, top = 46, RH = 72;
  const sx = t => X0 + (t + pre) / (tEnd + pre) * (X1 - X0);
  const yOf = n => top + rows.indexOf(n) * RH + 52;
  const H = top + rows.length * RH + 40;
  let g = '';
  rows.forEach(n => {
    const y = yOf(n);
    g += `<text class="rl" x="8" y="${y - 6}">${n === 'B' ? 'B (AP)' : n}</text><line class="ax" x1="${X0}" y1="${y}" x2="${X1}" y2="${y}"/>`;
    g += `<rect class="busy" x="${sx(-pre)}" y="${y - 24}" width="${sx(0) - sx(-pre)}" height="24"/><text class="busyt" x="${sx(-pre) + 4}" y="${y - 7}">Busy</text>`;
  });
  const yb = top + rows.length * RH + 22;
  g += `<text class="tk" x="${sx(0)}" y="${yb + 6}" text-anchor="middle">0</text>`;
  for (let i = 0; i < Math.min(upto, rounds.length); i++) {
    const r = rounds[i], x0 = sx(r.idle), x1 = sx(r.difsEnd);
    g += `<line class="g" x1="${x0}" y1="${top - 6}" x2="${x0}" y2="${yb - 10}"/><line class="g" x1="${x1}" y1="${top - 6}" x2="${x1}" y2="${yb - 10}"/><line class="g" x1="${sx(r.start)}" y1="${top - 6}" x2="${sx(r.start)}" y2="${yb - 10}"/>`;
    g += `<line class="difs" x1="${x0}" y1="${top - 12}" x2="${x1}" y2="${top - 12}"/><text class="difst" x="${(x0 + x1) / 2}" y="${top - 18}" text-anchor="middle">DIFS</text>`;
    Object.keys(r.before).forEach(n => {
      const y = yOf(n), w = sx(sc.slot) - sx(0);
      for (let s = 0; s < r.c; s++) g += `<rect class="slot" x="${x1 + s * w}" y="${y - 22}" width="${w}" height="22"/>`;
      const re = !r.drawn[n];
      g += `<circle class="numc${re ? ' re' : ''}" cx="${x1}" cy="${y - 34}" r="11"/><text class="num" x="${x1}" y="${y - 29.5}" text-anchor="middle">${r.before[n]}</text>`;
      g += `<text class="hint" x="${x1 + 14}" y="${y - 30}">${re ? '이어감' : '뽑음'}${r.after[n] && r.senders.indexOf(n) < 0 ? ' → ' + r.after[n] + ' 정지' : ''}</text>`;
    });
    r.senders.forEach(n => {
      const y = yOf(n);
      g += `<rect class="data${r.collide ? ' bad' : ''}" x="${sx(r.start)}" y="${y - 24}" width="${sx(r.end) - sx(r.start)}" height="24"/><text class="lbl" x="${(sx(r.start) + sx(r.end)) / 2}" y="${y - 7}" text-anchor="middle">${r.collide ? 'DATA 충돌' : 'DATA'}</text>`;
      if (r.collide) g += `<line class="to" x1="${sx(r.end)}" y1="${y - 10}" x2="${sx(r.wait)}" y2="${y - 10}"/><text class="tot" x="${sx(r.end) + 4}" y="${y + 16}">타임아웃</text>`;
    });
    if (!r.collide) { const y = yOf('B'); g += `<rect class="ack" x="${sx(r.end)}" y="${y - 24}" width="${sx(r.ackEnd) - sx(r.end)}" height="24"/><text class="lbl" x="${(sx(r.end) + sx(r.ackEnd)) / 2}" y="${y - 7}" text-anchor="middle">ACK</text>`; }
    g += `<text class="tk" x="${sx(r.start)}" y="${yb + 6}" text-anchor="middle">${r.start}</text>`;
  }
  if (upto < rounds.length) g += `<text class="hint" x="${X1}" y="${yb + 6}" text-anchor="end">${upto ? '맞힌 차례까지 그렸습니다' : '채점하면 맞힌 차례까지 그려집니다'}</text>`;
  return `<div class="cs-tl"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="시간 축 그림">${g}</svg></div>`;
}
function csStdLine(sc) {
  const sd = CS_STD[sc.std];
  return `<b class="m">${sd.name}</b> — 슬롯 <b class="m">${sc.slot}µs</b> · DIFS <b class="m">${sc.difs}µs</b> (p.14 표)`;
}

// ── ① · ③ 시간 축 따라가기 ──
function csMakeTrace(sc) {
  const res = csSim(sc);
  CS.st = { sc, res, vals: {}, marks: null, whys: null, revealed: false, labels: {} };
}
function csTraceName(n) { return `${n} 카운터`; }
function csRenderTrace() {
  const S = CS.st, sc = S.sc, R = S.res.rounds, names = sc.st.map(s => s.n), withT = CS.opt.time !== 'off', col = CS.view === 'collide';
  S.labels = {};
  const tag = sc.tag ? `<span class="pr-chip">${escHtml(sc.tag)}</span> ` : '';
  const fr = sc.st.map(s => `${s.n} ${s.frames}개`).join(' · ');
  let body = '';
  R.forEach((r, i) => {
    S.labels[`r${i}who`] = `차례 ${i + 1} · 보내는 단말`;
    let tds = `<td>${csInput(`r${i}who`, 'A', 'text')}</td>`;
    if (withT) { S.labels[`r${i}at`] = `차례 ${i + 1} · 시작 시각`; tds += `<td>${csInput(`r${i}at`, 'µs')}</td>`; }
    names.forEach(n => {
      if (!(n in r.before)) { tds += '<td class="na">—</td>'; return; }
      S.labels[`r${i}c${n}`] = `차례 ${i + 1} · ${csTraceName(n)}`;
      tds += `<td>${csInput(`r${i}c${n}`)}</td>`;
    });
    body += `<tr><td class="k">${i + 1}</td>${tds}</tr>`;
    if (col && r.collide) {
      const ms = r.senders.map(n => { S.labels[`r${i}m${n}`] = `차례 ${i + 1} · ${n} 의 다음 m`; return `${n} ${csInput(`r${i}m${n}`)}`; }).join('');
      body += `<tr class="sub"><td></td><td colspan="${1 + (withT ? 1 : 0) + names.length}">충돌 → 다음 m: ${ms}</td></tr>`;
    }
  });
  const head = `<tr><th class="k">차례</th><th>보내는 단말</th>${withT ? '<th>시작 <small>(µs)</small></th>' : ''}${names.map(n => `<th>${n} <small>카운터</small></th>`).join('')}</tr>`;
  const upto = S.revealed ? R.length : S.marks ? csGoodRounds() : 0;
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b><ol class="cs-steps">${R.map((r, i) => csStepText(sc, r, i, i ? R[i - 1] : null)).join('')}</ol></div>`;
  const toLine = col ? ` 충돌하면 ACK 가 오지 않으므로, 충돌한 단말은 DATA 가 끝나고 <b class="m">타임아웃 ${sc.to}µs</b> 뒤 다시 1단계(DIFS)부터 한다.` : '';
  csMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">${col ? '③ 충돌 따라가기' : '① 시간 축 따라가기'}</h3>
    <div class="cs-given">${tag}${csStdLine(sc)}. <b class="m">t = 0µs</b> 에 앞 전송(Busy)이 끝난다. AP <b>B</b> 에게 보낼 프레임: <b class="m">${fr}</b>.
      DATA <b class="m">${sc.data}µs</b> · ACK <b class="m">${sc.ack}µs</b>(B 가 DATA 바로 뒤에 보냄).${toLine}
      단말이 새 타이머를 뽑을 때마다 나오는 값(차례대로):</div>
    <div class="cs-draws">${sc.st.map(s => `<span><b>${s.n}</b>${s.draws.join(' → ')}</span>`).join('')}</div>
    <div class="cs-given" style="font-size:14px">차례마다 <b>보내는 단말</b>${withT ? ' · <b>보내기 시작 시각</b>' : ''} · 그 순간 <b>각 단말의 카운터</b>(보내는 단말은 0, 나머지는 멈춘 값)를 쓰시오. 보낼 프레임이 없는 단말은 — .</div>
    ${csSvg(sc, R, upto)}
    <div class="cs-legend">초록 원 = 새로 뽑은 값 · 노란 원 = 멈췄다가 이어 가는 값 · 노란 상자 = 줄어든 슬롯</div>
    <div class="pr-tablewrap"><table class="pr-table cs-tbl">${head}${body}</table></div>
    ${csResult()}${sol}
    ${csActions(col ? '' : '<button class="pr-btn ghost" onclick="csExampleTrace()">📄 수업 예제 (p.20)</button>')}</div>`;
}
// 앞에서부터 칸이 모두 맞은 차례 수
function csGoodRounds() {
  const S = CS.st, R = S.res.rounds;
  let k = 0;
  for (let i = 0; i < R.length; i++) {
    const keys = Object.keys(S.marks).filter(x => new RegExp(`^r${i}[a-zA-Z]`).test(x));
    if (!keys.length || !keys.every(x => S.marks[x])) break;
    k++;
  }
  return k;
}
function csStepText(sc, r, i, prev) {
  const parts = Object.keys(r.before).map(n => `${n} ${r.before[n]}${r.drawn[n] ? `(뽑음${r.drawn[n].m !== 5 ? ', m = ' + r.drawn[n].m + ' → 0 ~ ' + csMax(r.drawn[n].m) : ''})` : '(이어감)'}`).join(' · ');
  const others = Object.keys(r.before).filter(n => r.senders.indexOf(n) < 0).map(n => `${n} ${r.before[n]} − ${r.c} = <b>${r.after[n]}</b>`).join(' · ');
  const from = !prev ? 'Busy 끝' : prev.collide ? '타임아웃 끝' : 'ACK 끝';
  let t = `<li>차례 ${i + 1}: ${from} ${r.idle} → DIFS 끝 ${r.difsEnd}. 카운터 ${parts} → 가장 작은 ${r.c}: `;
  if (r.collide) t += `<b>${r.senders.join(' · ')}</b> 가 함께 0 → ${r.difsEnd} + ${r.c} × ${sc.slot} = <b>${r.start}</b> 에 동시에 보내 <b>충돌</b>. DATA ${r.start} ~ ${r.end}, ACK 없음 → 타임아웃 ${r.end} + ${sc.to} = ${r.wait} 뒤 다시 1단계. 다음 m: ${r.senders.map(n => `${n} <b>${r.mNext[n]}</b>`).join(' · ')}`;
  else t += `<b>${r.senders[0]}</b> 가 ${r.difsEnd} + ${r.c} × ${sc.slot} = <b>${r.start}</b> 에 보냄${others ? `, ${others} 에서 멈춤` : ''}. DATA ${r.start} ~ ${r.end}, ACK ${r.end} ~ ${r.ackEnd}`;
  return t + '</li>';
}
function csCheckTrace() {
  const S = CS.st, sc = S.sc, R = S.res.rounds, withT = CS.opt.time !== 'off';
  S.marks = {}; S.whys = {};
  const put = (key, kind, c) => { const g = csCellCheck(kind, S.vals[key], c); S.marks[key] = g.ok; if (!g.ok) S.whys[key] = g.why; };
  R.forEach((r, i) => {
    const c = { r, prev: i ? R[i - 1] : null, sc };
    put(`r${i}who`, 'who', c);
    if (withT) put(`r${i}at`, 'at', c);
    Object.keys(r.before).forEach(n => put(`r${i}c${n}`, 'cnt', Object.assign({ n }, c)));
    if (CS.view === 'collide' && r.collide) r.senders.forEach(n => put(`r${i}m${n}`, 'm', { r, k: r.kBefore[n] + 1 }));
  });
}
function csExampleTrace() { csMakeTrace(csFromExample(CS_EXAMPLES.lec)); csRender(); csFocusFirst(); }

// ── ② 경쟁 창 표 ──
function csMakeWindow() { CS.st = { w: csNewWindow(CS.opt.std), vals: {}, marks: null, whys: null, revealed: false, labels: {} }; }
function csRenderWindow() {
  const S = CS.st, w = S.w;
  S.labels = {};
  const body = w.ks.map((k, i) => {
    S.labels[`w${i}m`] = `충돌 ${k}번 · m`; S.labels[`w${i}max`] = `충돌 ${k}번 · 최대값`; S.labels[`w${i}wait`] = `충돌 ${k}번 · 최대 백오프`;
    return `<tr><td class="k">${k === 0 ? '0 <small>(처음)</small>' : k}</td><td>${csInput(`w${i}m`)}</td><td>${csInput(`w${i}max`)}</td><td>${csInput(`w${i}wait`, 'µs')}</td></tr>`;
  }).join('');
  const sol = !(S.marks || S.revealed) ? '' : `<div class="pr-answer"><b>풀이</b> m = 5 + 충돌 수(최대 10) · 최대값 = 2^m − 1 · 최대 백오프 = (2^m − 1) × ${w.slot}µs (p.14)
    <div class="pr-tablewrap"><table class="pr-table cs-tbl"><tr><th class="k">충돌 수</th><th>m</th><th>뽑는 범위</th><th>최대 백오프</th></tr>${w.ks.map(k => { const m = csM(k); return `<tr><td class="k">${k}</td><td><b>${m}</b></td><td>0 ~ <b>${csMax(m)}</b></td><td>${csMax(m)} × ${w.slot} = <b>${csMax(m) * w.slot}</b></td></tr>`; }).join('')}</table></div></div>`;
  csMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">② 경쟁 창 표</h3>
    <div class="cs-given">${csStdLine(w)}. 한 프레임이 표의 횟수만큼 충돌한 뒤 백오프 타이머를 다시 뽑는다.
      타이머 = rand(0, 2^m − 1) × 타임 슬롯. 각 줄의 <b>m</b>, 뽑을 수 있는 <b>가장 큰 값</b>, <b>가장 긴 백오프 시간(µs)</b> 을 쓰시오.</div>
    <div class="pr-tablewrap"><table class="pr-table cs-tbl"><tr><th class="k">충돌 수</th><th>m</th><th>최대값 <small>(슬롯 수)</small></th><th>최대 백오프 <small>(µs)</small></th></tr>${body}</table></div>
    ${csResult()}${sol}
    ${csActions()}</div>`;
}
function csCheckWindow() {
  const S = CS.st, w = S.w;
  S.marks = {}; S.whys = {};
  const put = (key, kind, c) => { const g = csCellCheck(kind, S.vals[key], c); S.marks[key] = g.ok; if (!g.ok) S.whys[key] = g.why; };
  w.ks.forEach((k, i) => {
    const m = csM(k), c = { k, m, slot: w.slot, difs: w.difs };
    put(`w${i}m`, 'bm', c); put(`w${i}max`, 'bmax', c); put(`w${i}wait`, 'bwait', c);
  });
}

// ── ④ 함정 OX — 강의 슬라이드에 있는 내용만, 문항마다 쪽 번호 ──
const CS_OX = [
  { q: 'CSMA/CA 에서 전파지연 시간 차이로 인한 미 감지 문제를 피하기 위해 백오프 타이머를 사용한다.', a: false, p: 'p.13', src: '2024 기출 ⑪', why: '전파지연 차이로 인한 미감지를 피하려는 것은 1단계 — DIFS 동안 여러 번 감지하는 이유입니다. 백오프는 2단계(전송 전 대기).' },
  { q: 'CSMA/CA 는 충돌을 완전히 제거한다.', a: false, p: 'p.16', src: '2025 기출 ⑫', why: '동시에 1단계를 시작하고 같은 백오프 값을 고르면 여전히 충돌합니다 → 재전송.' },
  { q: '이더넷과 무선 랜은 동일한 프레임 구조를 갖는다.', a: false, p: 'p.22', src: '2018 기출 ③', why: '802.11 프레임은 주소 칸이 4개(Address 1~4) 등 802.3 과 다릅니다.' },
  { q: 'CSMA/CD 에서 수신자는 송신자에게 ACK/NACK 와 같은 피드백 정보를 제공한다.', a: false, p: 'p.17', src: '2021 기출 ⑥', why: '"CSMA/CD 는 응답(ACK) 없음" — ACK 는 CSMA/CA(무선)에서 씁니다.' },
  { q: '무선 랜에서 CSMA/CD 를 쓰기 어려운 까닭 하나는, 신호가 거리에 따라 급격히 약해져 송신 중 충돌을 감지하기 어렵기 때문이다.', a: true, p: 'p.6 · 9', src: '2021 서술 6 대비', why: '신호 세기 감소 → A 와 C 는 서로의 신호를 거의 못 받아 충돌 감지 불가.' },
  { q: 'CSMA/CA 1단계에서는 DIFS 동안 채널을 여러 번 감지한다.', a: true, p: 'p.13', why: 'CSMA/CD 는 한 번 감지, CSMA/CA 는 DIFS 동안 여러 번.' },
  { q: 'CSMA/CA 에서 DIFS 동안 채널이 Idle 이면 곧바로 데이터를 보낸다.', a: false, p: 'p.13', why: 'Idle 이어도 2단계 — 백오프 타이머만큼 더 기다린 뒤 보냅니다. 바로 보내는 것은 CSMA/CD.' },
  { q: '백오프 중 채널이 Busy 가 되면 타이머를 멈추고, 다시 1 · 2단계를 할 때 남은 값부터 이어 간다.', a: true, p: 'p.15 · 20', why: '"백오프 타이머는 다시 선택하지 않고 기존 타이머 사용" — p.20 C 는 8 → 3 에서 멈췄다가 3 을 이어 갑니다.' },
  { q: '백오프 중 채널이 Busy 가 되면, 다음 경쟁 때 백오프 값을 새로 뽑는다.', a: false, p: 'p.15', why: '다시 선택하지 않고 기존(멈춘) 타이머를 씁니다.' },
  { q: '백오프 타이머는 채널이 Idle 인 타임 슬롯마다 1 씩 줄고, 0 이 되면 데이터를 보낸다.', a: true, p: 'p.15', why: '매 타임 슬롯마다 채널 감지 — Idle: 1 감소, 0 이면 전송.' },
  { q: '802.11 의 백오프 타이머는 rand(0, 2^m − 1) × 타임 슬롯이고, 처음 m 은 5 이다.', a: true, p: 'p.14', why: 'm: 5, 6, 7, 8, 9, 10, 10, 10, … (충돌 수). 처음에는 0 ~ 31.' },
  { q: '충돌이 거듭될수록 m 이 계속 1 씩 커져 상한 없이 늘어난다.', a: false, p: 'p.14', why: 'm 은 10 에서 멈춥니다(…, 10, 10, 10).' },
  { q: '처음 전송할 때 뽑을 수 있는 백오프 값은 0 ~ 32 이다.', a: false, p: 'p.14', why: 'm = 5 → rand(0, 2^5 − 1) = 0 ~ 31.' },
  { q: '수신자는 받은 데이터에 에러가 있으면 송신자에게 NACK 를 보낸다.', a: false, p: 'p.17', why: '에러가 있으면 데이터를 폐기하고 무응답 — 송신자는 타임아웃으로 압니다.' },
  { q: 'CSMA/CA 송신자는 ACK 를 받지 못하면 타임아웃 뒤 데이터를 재전송한다.', a: true, p: 'p.17 · 19', why: 'ACK 미수신 → 타임아웃 발생 후 재전송(충돌 회피 1 · 2단계부터).' },
  { q: 'CSMA/CA 에서 두 단말이 같은 백오프 값을 고르면 충돌이 날 수 있다.', a: true, p: 'p.16', why: '같은 백오프 타이머 → 같은 슬롯에 0 → 동시 전송.' },
  { q: '무선 랜의 기본 모드인 DCF 는 CSMA/CA 기반의 경쟁 방식이다.', a: true, p: 'p.11', why: 'DCF: 제어 장치 없음 · 경쟁 기반 · CSMA/CA · 기본. PCF 는 선택.' },
  { q: 'PCF 모드는 제어 장치 없이 경쟁으로 채널을 얻는다.', a: false, p: 'p.11', why: 'PCF 는 AP 가 폴링하는 비경쟁 방식입니다. 경쟁 방식은 DCF.' },
  { q: 'CSMA/CD 는 채널이 Idle 이면 바로 전송하고, 충돌이 난 뒤 백오프하고 재전송한다.', a: true, p: 'p.12 · 13', why: 'CSMA/CD: 미사용이면 바로 전송, 충돌 발생 후 대기 & 재전송. CSMA/CA 는 충돌 "전" 에 대기.' },
  { q: 'DIFS 는 DCF Inter Frame Space 의 줄임말이다.', a: true, p: 'p.13', why: '채널 감지 시간: DIFS (DCF Inter Frame Space).' },
];
function csMakeTrap() {
  const order = CS_OX.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 10);
  CS.st = { order, i: 0, pick: null, score: 0, done: false };
}
function csTrapPick(b) {
  const S = CS.st;
  if (S.done || S.pick != null) return;
  S.pick = b; if (b === CS_OX[S.order[S.i]].a) S.score++;
  csRender();
}
function csTrapNext() {
  const S = CS.st;
  if (S.pick == null) return;
  if (S.i + 1 >= S.order.length) S.done = true; else { S.i++; S.pick = null; }
  csRender();
}
function csRenderTrap() {
  const S = CS.st;
  if (S.done) {
    csMain().innerHTML = `<div class="pr-card"><h3 class="pr-h">④ 함정 OX</h3>
      <div class="pr-result ${S.score === S.order.length ? 'good' : 'bad'}" style="font-size:15px"><b>${S.score} / ${S.order.length}</b> 맞았습니다.</div>
      <div class="pr-actions"><button class="pr-btn" onclick="csNext()">🔁 새 세트 (Enter)</button></div></div>`;
    return;
  }
  const it = CS_OX[S.order[S.i]], p = S.pick, a = p != null;
  const cls = b => (!a ? '' : b === it.a ? 'ok' : b === p ? 'ng' : '');
  csMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">④ 함정 OX</h3>
    <div class="cs-prog">${S.i + 1} / ${S.order.length} · 맞음 ${S.score}</div>
    <div class="cs-ox">${it.src ? `<span class="pr-chip">${escHtml(it.src)}</span> ` : ''}${escHtml(it.q)}</div>
    <div class="cs-oxb cs-choices"><button class="${cls(true)}" ${a ? 'disabled' : ''} onclick="csTrapPick(true)">O<kbd>O</kbd></button><button class="${cls(false)}" ${a ? 'disabled' : ''} onclick="csTrapPick(false)">X<kbd>X</kbd></button></div>
    ${a ? `<div class="pr-answer">${p === it.a ? '⭕ 맞았습니다.' : '❌ 틀렸습니다.'} 정답 <b>${it.a ? 'O' : 'X'}</b> — ${escHtml(it.why)} <span class="pr-chip">${it.p}</span></div>
      <div class="pr-actions"><button class="pr-btn" onclick="csTrapNext()">다음 → (Enter)</button></div>` : ''}</div>`;
}

const CS_MODES = {
  trace: { make() { csMakeTrace(csNewBasic(CS.opt.std, CS.opt.n)); }, render: csRenderTrace, check: csCheckTrace },
  window: { make: csMakeWindow, render: csRenderWindow, check: csCheckWindow },
  collide: { make() { csMakeTrace(csNewCollide(CS.opt.std) || csNewBasic(CS.opt.std, 2)); }, render: csRenderTrace, check: csCheckTrace },
  trap: { make: csMakeTrap, render: csRenderTrap, check() {} },
};

registerPractice({
  id: 'csma', subject: '컴퓨터네트워크', exams: ['기말고사'], icon: '📶', title: 'CSMA/CA 백오프 따라가기',
  desc: 'DIFS · 백오프 카운터(Idle 이면 슬롯마다 1 감소, Busy 면 멈췄다가 이어감) · ACK 를 시간 축 그림으로 따라가며 다음에 보내는 단말 · 시각 · 카운터를 채우고, 충돌 뒤 경쟁 창(m)이 어떻게 커지는지 연습하세요. 틀린 칸에는 흔한 실수(DIFS · ACK 빠뜨림, 카운터를 새로 뽑음 등)를 알려 줍니다',
  mount: csMount,
  onKey(act, e) {
    if (!CS || CS.view !== 'trap' || (act !== 'o' && act !== 'x')) return;
    e.preventDefault(); csTrapPick(act === 'o');
  },
  onEnter(e) {
    if (!CS) return;
    if (CS.view === 'trap') { e.preventDefault(); if (CS.st.done) csNext(); else csTrapNext(); return; }
    if (csAllOk() || CS.st.revealed) { e.preventDefault(); csNext(); csFocusFirst(); }
  },
});
