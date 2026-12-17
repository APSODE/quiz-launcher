// 6_페이지교체.js — quiz_launcher 플러그인: 페이지 교체 알고리즘 연습 (FIFO · OPT · LRU · LFU · 2차 기회 · 시계)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 참조열을 무작위로 만든다. 최상위 이름은 모두 pg / PG 접두어.
// 규칙은 강의 9장(페이지 교체 알고리즘) · 예제 1 기준:
//   - 빈 프레임이 있으면 번호가 작은 프레임부터 채운다. 교체되면 새 페이지는 쫓겨난 페이지의 프레임 자리에 들어간다.
//   - OPT · LFU 는 우선순위가 같으면 FIFO(먼저 적재된 페이지 교체). OPT 에서 앞으로 안 쓰는 페이지는 가장 먼 것으로 본다.
//   - LFU 참조 횟수는 적재될 때 1부터 다시 센다(쫓겨나면 기록이 없어진다).
//   - 2차 기회(강의 정의): 큐(FIFO)에서 Hit 이면 그 페이지를 큐의 제일 뒤로 옮긴다. 교체는 큐의 맨 앞.
//   - 시계: 적재 · Hit 때 참조 비트 1. 교체할 때 포인터 위치부터 돌며 1이면 0으로 바꾸고 다음으로, 0이면 교체하고
//     포인터는 그다음 프레임으로. 빈 프레임을 채울 때도 포인터가 다음으로 이동한다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수)
//   pgSim(refs, n, alg) → { steps: [{ ref, hit, slots: [page|null], slot, victim, info }], faults, hits }
//     alg = 'fifo' | 'opt' | 'lru' | 'lfu' | 'sc' | 'clock'
//     slot = 이번 요청이 들어간(또는 Hit 된) 프레임 번호(0부터), victim = 쫓겨난 페이지(없으면 null)
//     info = 알고리즘별 상태 문자열(큐 · 참조 횟수 · 참조 비트와 포인터)
//   PG_EXAMPLES  강의 예제(정답은 강의 슬라이드 · 원천 md 와 같아야 한다)
// ════════════════════════════════════════════════════════
const PG_ALGS = [
  ['fifo', 'FIFO'], ['opt', 'OPT'], ['lru', 'LRU'], ['lfu', 'LFU'], ['sc', '2차 기회'], ['clock', '시계(Clock)'],
];
const PG_RULES = {
  fifo: '가장 먼저 적재된 페이지를 교체합니다.',
  opt: '앞으로 가장 오랫동안 사용하지 않을 페이지를 교체합니다. 우선순위가 같으면(예: 둘 다 앞으로 안 씀) FIFO 정책 — 먼저 적재된 페이지를 교체합니다.',
  lru: '가장 오랫동안 사용되지 않은(마지막 접근이 가장 오래된) 페이지를 교체합니다.',
  lfu: '참조 횟수가 가장 적은 페이지를 교체합니다. 횟수가 같으면 FIFO 정책. 횟수는 적재될 때 1부터 다시 셉니다.',
  sc: '큐(FIFO)에서 Hit 이면 그 페이지를 큐의 제일 뒤로 옮기고, 교체는 큐의 맨 앞 페이지를 합니다.',
  clock: '적재 · Hit 때 참조 비트 1. 교체할 때는 포인터 위치부터 돌며 1이면 0으로 바꾸고 다음으로, 0이면 교체한 뒤 포인터를 다음 프레임으로 옮깁니다.',
};
const PG_EXAMPLES = [
  { name: '강의 예제 (12회)', refs: [1, 2, 3, 4, 1, 3, 2, 1, 2, 3, 4, 5], n: 3,
    faults: { fifo: 9, opt: 7, lru: 8, lfu: 8, sc: 8, clock: 9 } },
  { name: '벨라디 예제 (프레임 4)', refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], n: 4, faults: { fifo: 10 } },
  { name: '벨라디 예제 (프레임 3)', refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], n: 3, faults: { fifo: 9 } },
  { name: '예제 1 (20회)', refs: [5, 0, 1, 0, 2, 3, 0, 2, 4, 3, 3, 2, 0, 2, 1, 2, 7, 0, 1, 1], n: 3, faults: {} },
];

function pgSim(refs, n, alg) {
  const slots = Array(n).fill(null);
  const loadT = {}, lastT = {}, cnt = {};
  let queue = [], bits = Array(n).fill(0), ptr = 0;
  const steps = [];
  let faults = 0, hits = 0;
  refs.forEach((r, t) => {
    let slot = slots.indexOf(r), victim = null, moved = false, swept = 0;
    const hit = slot >= 0;
    if (hit) {
      hits++;
      lastT[r] = t;
      cnt[r] = (cnt[r] || 0) + 1;
      if (alg === 'sc') { moved = queue[queue.length - 1] !== r; queue = queue.filter(p => p !== r); queue.push(r); }
      if (alg === 'clock') bits[slot] = 1;
    } else {
      faults++;
      const empty = slots.indexOf(null);
      if (alg === 'clock') {
        if (empty >= 0) slot = empty;
        else {
          while (bits[ptr] === 1) { bits[ptr] = 0; ptr = (ptr + 1) % n; swept++; }
          slot = ptr;
        }
        victim = slots[slot];
        slots[slot] = r; bits[slot] = 1; ptr = (slot + 1) % n;
      } else {
        if (empty >= 0) slot = empty;
        else {
          const cand = slots.slice();
          let vp;
          if (alg === 'fifo') vp = pgMin(cand, p => loadT[p]);
          else if (alg === 'lru') vp = pgMin(cand, p => lastT[p]);
          else if (alg === 'sc') vp = queue[0];
          else if (alg === 'lfu') vp = pgMin(cand, p => cnt[p] * 1e6 + loadT[p]);
          else if (alg === 'opt') {
            const next = p => { const k = refs.indexOf(p, t + 1); return k < 0 ? Infinity : k; };
            const far = Math.max(...cand.map(next));
            vp = pgMin(cand.filter(p => next(p) === far), p => loadT[p]);
          }
          slot = slots.indexOf(vp);
        }
        victim = slots[slot];
        if (victim !== null) { delete cnt[victim]; queue = queue.filter(p => p !== victim); }
        slots[slot] = r;
        if (alg === 'sc') queue.push(r);
      }
      loadT[r] = t; lastT[r] = t; cnt[r] = 1;
    }
    steps.push({ ref: r, hit, slots: slots.slice(), slot, victim, moved, swept, info: pgInfo(alg, slots, queue, cnt, bits, ptr) });
  });
  return { steps, faults, hits };
}
function pgMin(arr, key) { return arr.reduce((b, p) => (key(p) < key(b) ? p : b)); }
function pgInfo(alg, slots, queue, cnt, bits, ptr) {
  if (alg === 'sc') return '큐 ' + (queue.length ? queue.join(' ← ') : '(비어 있음)') + ' (왼쪽이 맨 앞)';
  if (alg === 'lfu') return slots.filter(p => p !== null).map(p => `${p}:${cnt[p]}회`).join(' · ');
  if (alg === 'clock') return slots.map((p, i) => (p === null ? '-' : `${p}(${bits[i]})`) + (i === ptr ? '◀' : '')).join(' ');
  return '';
}
function pgRatio(k, total) { return Math.round(k / total * 10000) / 100; }     // 퍼센트, 소수 둘째 자리
// 퍼센트 입력: 소수 첫째 · 둘째 자리 반올림 · 버림 모두 인정, 분수(4/12)도 인정
function pgRatioOk(v, k, total) {
  if (v == null) return false;
  const s = String(v).replace(/\s|%/g, '');
  if (!s) return false;
  const fr = s.match(/^(\d+)\/(\d+)$/);
  if (fr) return +fr[2] > 0 && Math.abs(+fr[1] / +fr[2] - k / total) < 1e-9;
  if (!/^\d+(\.\d+)?$/.test(s)) return false;
  const x = +s, exact = k / total * 100;
  return [0, 1, 2].some(d => { const m = 10 ** d; return Math.abs(Math.round(exact * m) / m - x) < 1e-9 || Math.abs(Math.floor(exact * m) / m - x) < 1e-9; });
}
function pgSetOk(v, pages) {
  const got = String(v || '').split(/[\s,·]+/).filter(Boolean);
  if (!got.every(x => /^\d+$/.test(x))) return false;
  const a = got.map(Number).sort((x, y) => x - y), b = pages.slice().sort((x, y) => x - y);
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

// ── 문제 만들기 ──
function pgMake(ex) {
  const o = PG.opt;
  if (ex) {
    const e = PG_EXAMPLES[PG.exIdx++ % PG_EXAMPLES.length];
    return pgForm({ refs: e.refs.slice(), n: e.n, alg: o.alg, k: e.refs.length >= 20 ? 10 : Math.min(8, e.refs.length), name: e.name });
  }
  const len = o.len, n = o.frames, study = o.alg === 'sc' || o.alg === 'clock';
  let refs;
  for (let tries = 0; tries < 2000; tries++) {
    refs = pgRandRefs(len, n, study);
    if (!study || pgGood(refs, n, o.alg)) break;
  }
  return pgForm({ refs, n, alg: o.alg, k: study ? pgStudyK(refs, n, o.alg) : prRand(Math.ceil(len / 2), len - 2) });
}
function pgRandRefs(len, n, study) {
  // study: 2차 기회 · 시계용 — 페이지 번호 1부터, 바로 앞과 같은 페이지 연속 요청 없음, 페이지 종류는 프레임 수 + 1~2
  const pool = study ? prRand(n + 1, n + 2) : prRand(n + 2, n + 4), base = study ? 1 : 0, refs = [];
  for (let t = 0; t < len; t++) {
    let r;
    do {
      // 최근 페이지를 다시 부르는 비율을 섞어 Hit 이 적당히 나오게 한다
      r = t > 0 && Math.random() < (study ? 0.4 : 0.35) ? refs[t - prRand(1, Math.min(t, 4))] : base + prRand(0, pool - 1);
    } while (study && t > 0 && r === refs[t - 1]);
    refs.push(r);
  }
  return refs;
}
// 2차 기회 · 시계 공부하기 좋은 참조열인가: 알고리즘 특징이 실제로 결과를 바꾸고, 폴트 · 히트가 적당하다
function pgGood(refs, n, alg) {
  const R = pgSim(refs, n, alg), F = pgSim(refs, n, 'fifo'), len = refs.length;
  if (R.faults < Math.ceil(len * 0.45) || R.faults > Math.floor(len * 0.75)) return false;
  const reps = R.steps.filter(s => !s.hit && s.victim !== null);
  if (reps.length < 3) return false;
  // FIFO 와 내보내는 페이지가 한 번 이상 달라야 '두 번째 기회'를 받는 장면이 생긴다
  if (!R.steps.some((s, t) => s.victim !== null && s.victim !== F.steps[t].victim)) return false;
  if (alg === 'sc') return R.steps.filter(s => s.moved).length >= 2;
  // 시계: 비트를 0으로 바꾸며 지나가는 교체가 2번 이상, 그중 한 번은 한 바퀴를 다 돌지 않고 멈춤
  const sw = reps.filter(s => s.swept > 0);
  return sw.length >= 2 && sw.some(s => s.swept < n);
}
// k번째 요청 후 프레임 묻기: 특징 장면(큐 이동 · 비트 정리 교체)이 지난 뒤로 잡는다
function pgStudyK(refs, n, alg) {
  const R = pgSim(refs, n, alg), len = refs.length;
  const ev = R.steps.map((s, t) => ((alg === 'sc' ? s.moved : s.swept > 0) ? t + 1 : 0)).filter(Boolean);
  const lo = Math.max(Math.ceil(len / 2), ev.length ? ev[Math.min(1, ev.length - 1)] : 0);
  return prRand(Math.min(lo, len - 2), len - 2);
}
function pgForm(q) {
  q.run = pgSim(q.refs, q.n, q.alg);
  return Object.assign(q, { vals: {}, marks: null, revealed: false, cells: {}, cellMarks: null });
}

// ── 화면 ──
let PG = null;
const PG_CSS = `
  .pg-given { font-size: 16px; line-height: 1.8; margin: 0 0 12px; }
  .pg-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .pg-rule { font-size: 13px; color: #475569; background: #f8fafc; border-left: 3px solid #6366f1; padding: 6px 10px; margin: 0 0 12px; border-radius: 4px; }
  .pg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
  .pg-grid .pr-num { width: 100%; text-align: left; }
  .pg-tbl { border-collapse: collapse; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; }
  .pg-tbl th, .pg-tbl td { border: 1px solid #cbd5e1; padding: 3px 6px; text-align: center; min-width: 30px; }
  .pg-tbl th { background: #f1f5f9; font-weight: 700; white-space: nowrap; }
  .pg-tbl td.new { background: #fef3c7; font-weight: 800; }
  .pg-tbl td.hitc { background: #dcfce7; }
  .pg-tbl td.f { color: #b91c1c; font-weight: 800; } .pg-tbl td.h { color: #15803d; font-weight: 800; }
  .pg-tbl input { width: 30px; text-align: center; font: inherit; border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px; background: #fff; color: #0f172a; }
  .pg-tbl input.ok { background: #dcfce7; border-color: #16a34a; } .pg-tbl input.ng { background: #fee2e2; border-color: #dc2626; }
  .pg-tbl td.kcol { outline: 2px solid #6366f1; outline-offset: -2px; }
  .pg-info { font-size: 12px; color: #64748b; white-space: nowrap; }
  .pg-scroll { overflow-x: auto; margin: 6px 0 10px; }
  @media (prefers-color-scheme: dark) {
    .pg-rule { background: #1e293b; color: #cbd5e1; }
    .pg-tbl th { background: #1e293b; } .pg-tbl th, .pg-tbl td { border-color: #334155; }
    .pg-tbl td.new { background: #78350f; } .pg-tbl td.hitc { background: #14532d; }
    .pg-tbl input { background: #0f172a; color: #e2e8f0; border-color: #475569; }
  }
`;
function pgLoadOpt() {
  const d = { alg: 'fifo', frames: 3, len: 12, mode: 'answer' };
  try { return Object.assign(d, JSON.parse(localStorage.getItem('pgOpt') || '{}')); } catch (e) { return d; }
}
function pgSaveOpt() { try { localStorage.setItem('pgOpt', JSON.stringify(PG.opt)); } catch (e) { /* 무시 */ } }
function pgSetOpt(k, v) { PG.opt[k] = v; pgSaveOpt(); pgNext(); }

function pgMount(root) {
  PG = { opt: pgLoadOpt(), st: null, exIdx: 0 };
  root.innerHTML = `<style>${PG_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 설정</h3>
      <div class="pr-seg" id="pg-algs"></div>
      <div class="pr-row" style="margin:12px 0 0;align-items:center;gap:14px;flex-wrap:wrap">
        <label class="pr-f">프레임 수 <select id="pg-frames" onchange="pgSetOpt('frames', +this.value)">${[3, 4].map(n => `<option value="${n}">${n}개</option>`).join('')}</select></label>
        <label class="pr-f">참조열 길이 <select id="pg-len" onchange="pgSetOpt('len', +this.value)">${[12, 15, 20].map(n => `<option value="${n}">${n}회</option>`).join('')}</select></label>
        <label class="pr-f">푸는 방식 <select id="pg-mode" onchange="pgSetOpt('mode', this.value)">
          <option value="answer">답만 쓰기 (폴트 · 히트 · 비율 · k번째 후 프레임)</option>
          <option value="table">표 채우기 (요청마다 프레임 상태)</option></select></label>
      </div>
      <div class="pr-sub" style="margin-top:8px">강의 9장 규칙: 빈 프레임은 번호 순서로 채우고, 교체된 페이지 자리에 새 페이지가 들어갑니다.
        비율은 % 숫자(소수 첫째 · 둘째 자리) 또는 분수(4/12)로 쓰세요. 페이지 목록은 공백이나 쉼표로 구분합니다. 입력칸에서 Enter = 채점.</div>
    </div>
    <div id="pg-main"></div>`;
  document.getElementById('pg-frames').value = PG.opt.frames;
  document.getElementById('pg-len').value = PG.opt.len;
  document.getElementById('pg-mode').value = PG.opt.mode;
  pgDrawAlgs();
  pgNext();
}
function pgDrawAlgs() {
  document.getElementById('pg-algs').innerHTML = PG_ALGS.map(([id, nm]) =>
    `<button class="${PG.opt.alg === id ? 'active' : ''}" onclick="pgSetAlg('${id}')">${nm}</button>`).join('');
}
function pgSetAlg(a) { PG.opt.alg = a; pgSaveOpt(); pgDrawAlgs(); if (PG.st && (a === 'sc' || a === 'clock') && !PG.st.name && !pgGood(PG.st.refs, PG.st.n, a)) pgNext(); else if (PG.st) { PG.st.alg = a; pgForm(PG.st); pgRender(); } else pgNext(); }
function pgMain() { return document.getElementById('pg-main'); }
function pgNext() { PG.st = pgMake(false); pgRender(); }
function pgExample() { PG.st = pgMake(true); pgRender(); }

function pgFields(S) {
  const R = S.run, total = S.refs.length, kSlots = R.steps[S.k - 1].slots.filter(p => p !== null);
  return [
    ['faults', '페이지 폴트 횟수', String(R.faults), v => String(v || '').trim() === String(R.faults)],
    ['hits', '페이지 히트 횟수', String(R.hits), v => String(v || '').trim() === String(R.hits)],
    ['hr', 'Hit Ratio (%)', pgRatio(R.hits, total) + '%', v => pgRatioOk(v, R.hits, total)],
    ['mr', 'Miss Ratio (%)', pgRatio(R.faults, total) + '%', v => pgRatioOk(v, R.faults, total)],
    ['kset', `${S.k}번째 요청 후 프레임에 있는 페이지`, kSlots.join(' '), v => pgSetOk(v, kSlots)],
  ];
}
function pgInput(key) {
  const S = PG.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num pg-mono${mk}" value="${escHtml(S.vals[key] || '')}" spellcheck="false" autocomplete="off"
    oninput="PG.st.vals['${key}'] = this.value" onkeydown="pgKey(event)">`;
}
function pgCellInput(t, i) {
  const S = PG.st, key = t + '_' + i, m = S.cellMarks ? (S.cellMarks[key] ? ' ok' : ' ng') : '';
  return `<input class="${m}" value="${escHtml(S.cells[key] || '')}" maxlength="3" autocomplete="off"
    oninput="PG.st.cells['${key}'] = this.value" onkeydown="pgKey(event)">`;
}
function pgKey(e) {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  pgCheck();
}
function pgCheck() {
  const S = PG.st;
  if (PG.opt.mode === 'table') {
    S.cellMarks = {};
    S.run.steps.forEach((st, t) => st.slots.forEach((p, i) => {
      const v = String(S.cells[t + '_' + i] || '').trim();
      S.cellMarks[t + '_' + i] = p === null ? v === '' || v === '-' : v === String(p);
    }));
    S.cellMarks.__hf = true;
  }
  S.marks = {};
  pgFields(S).forEach(([k, , , c]) => { S.marks[k] = !!c(S.vals[k]); });
  pgRender();
}
function pgReveal() {
  const S = PG.st;
  S.revealed = true; S.marks = null; S.cellMarks = null;
  pgFields(S).forEach(([k, , a]) => { S.vals[k] = a; });
  S.run.steps.forEach((st, t) => st.slots.forEach((p, i) => { S.cells[t + '_' + i] = p === null ? '' : String(p); }));
  pgRender();
}

function pgTable(S, inputs) {
  const R = S.run, n = S.n, show = !inputs || S.revealed;
  const head = `<tr><th>요청</th>${S.refs.map((r, t) => `<th class="${t === S.k - 1 ? 'kcol' : ''}">${r}</th>`).join('')}</tr>`;
  const rows = [];
  for (let i = 0; i < n; i++) {
    rows.push(`<tr><th>프레임${i + 1}</th>${R.steps.map((st, t) => {
      const k = t === S.k - 1 ? ' kcol' : '';
      if (inputs && !S.revealed) return `<td class="${k}">${pgCellInput(t, i)}</td>`;
      const p = st.slots[i], cls = (!st.hit && st.slot === i ? 'new' : st.hit && st.slot === i ? 'hitc' : '') + k;
      return `<td class="${cls}">${p === null ? '' : p}</td>`;
    }).join('')}</tr>`);
  }
  const fh = show ? `<tr><th>결과</th>${R.steps.map(st => `<td class="${st.hit ? 'h' : 'f'}">${st.hit ? 'H' : 'F'}</td>`).join('')}</tr>` : '';
  const info = show && S.alg !== 'fifo' && S.alg !== 'opt' && S.alg !== 'lru'
    ? `<tr><th>${S.alg === 'sc' ? '큐' : S.alg === 'lfu' ? '참조 횟수' : '비트 · 포인터'}</th>${R.steps.map(st => `<td class="pg-info">${escHtml(st.info.replace(/^큐 /, '').replace(/ \(왼쪽이 맨 앞\)$/, ''))}</td>`).join('')}</tr>` : '';
  return `<div class="pg-scroll"><table class="pg-tbl">${head}${rows.join('')}${fh}${info}</table></div>`;
}
function pgExplain(S) {
  const R = S.run, total = S.refs.length;
  const lines = R.steps.map((st, t) => {
    if (st.hit) return `${t + 1}. 요청 ${st.ref} → <b style="color:#15803d">Hit</b> (프레임${st.slot + 1})`;
    return `${t + 1}. 요청 ${st.ref} → <b style="color:#b91c1c">Fault</b> → 프레임${st.slot + 1}에 적재` + (st.victim !== null ? ` (페이지 ${st.victim} 교체)` : ' (빈 프레임)');
  });
  return `<div><b>규칙</b> ${escHtml(PG_RULES[S.alg])}</div>
    <div style="margin-top:6px">Page Faults <b>${R.faults}</b>회 · Page Hits <b>${R.hits}</b>회 ·
      Hit Ratio = ${R.hits}/${total} = <b>${pgRatio(R.hits, total)}%</b> · Miss Ratio = ${R.faults}/${total} = <b>${pgRatio(R.faults, total)}%</b></div>
    <div>${S.k}번째 요청 후 프레임: <b>${R.steps[S.k - 1].slots.map(p => (p === null ? '-' : p)).join(' · ')}</b></div>
    ${pgTable(S, false)}
    <ol style="margin:4px 0;padding-left:22px;line-height:1.7;font-size:13.5px">${lines.map(l => `<li style="list-style:none">${l}</li>`).join('')}</ol>`;
}
function pgRender() {
  const S = PG.st, F = pgFields(S), algName = PG_ALGS.find(a => a[0] === S.alg)[1];
  const done = S.marks || S.revealed;
  let summary = '';
  if (S.marks) {
    let ok = F.filter(f => S.marks[f[0]]).length, all = F.length;
    if (S.cellMarks) {
      const ks = Object.keys(S.cellMarks).filter(k => k !== '__hf');
      ok += ks.filter(k => S.cellMarks[k]).length; all += ks.length;
    }
    summary = `<div class="pr-result ${ok === all ? 'good' : 'bad'}"><b>${ok === all ? '🎉 모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${all} 정답${ok === all ? '' : ' · 빨간 칸을 다시 확인하세요.'}</div>`;
  }
  pgMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">🔁 ${algName} 페이지 교체${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    <div class="pg-given">페이지 요청 (${S.refs.length}회): <span class="pg-mono"><b>${S.refs.join(' ')}</b></span><br>
      페이지 프레임 개수: <b>${S.n}</b>개</div>
    <div class="pg-rule">${escHtml(PG_RULES[S.alg])}</div>
    ${PG.opt.mode === 'table' && !S.revealed ? pgTable(S, true) : ''}
    <div class="pg-grid">${F.map(([k, l]) => `<label class="pr-f">${l}${pgInput(k)}</label>`).join('')}</div>
    ${summary}
    ${done ? `<div class="pr-answer"><b>풀이</b>${pgExplain(S)}</div>` : ''}
    <div class="pr-actions">
      <button class="pr-btn indigo" onclick="pgCheck()">✅ 채점하기</button>
      <button class="pr-btn ghost" onclick="pgReveal()">👀 정답 보기</button>
      <button class="pr-btn" onclick="pgNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="pgExample()">📄 강의 예제</button></div></div>`;
}

registerPractice({
  id: 'pagerepl', subject: '운영체제', exams: ['기말고사'], icon: '🔁', title: '페이지 교체 알고리즘 연습',
  desc: 'FIFO · OPT · LRU · LFU · 2차 기회 · 시계(Clock) 알고리즘으로 페이지 폴트 · 히트 횟수, Hit/Miss Ratio, k번째 요청 후 프레임 상태를 구하고 요청별 프레임 표로 풀이를 확인하세요 (강의 9장 규칙)',
  mount: pgMount,
  onEnter(e) { if (PG && PG.st && (PG.st.marks || PG.st.revealed)) { e.preventDefault(); pgNext(); } },
});
