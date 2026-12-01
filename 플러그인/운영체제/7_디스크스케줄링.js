// 7_디스크스케줄링.js — quiz_launcher 플러그인: 디스크 스케줄링 연습 (FCFS · SSTF · Block SSTF · SCAN · LOOK · C-SCAN · C-LOOK) + 디스크 접근시간
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 dk / DK 접두어.
// 규칙은 강의 11장(디스크 스케줄링) 기준:
//   - 이동 거리 = 헤드가 지나간 트랙 수의 합. 현재 헤드 위치와 같은 요청은 거리 0으로 바로 처리한다.
//   - SCAN: 진행 방향의 요청을 다 처리한 뒤 디스크 끝(0 또는 최대 트랙)까지 갔다가 방향을 바꾼다.
//   - LOOK: 진행 방향의 마지막 요청에서 바로 방향을 바꾼다.
//   - C-SCAN: 끝까지 간 뒤 반대쪽 끝으로 돌아가(이 복귀 거리도 더한다) 같은 방향으로 다시 처리한다.
//   - C-LOOK: 마지막 요청에서 반대쪽의 가장 먼 요청으로 바로 건너뛰어(이 거리도 더한다) 같은 방향으로 처리한다.
//   - SSTF: 가장 가까운 요청 먼저. 거리가 같으면 설정한 규칙(낮은 번호 우선 · 높은 번호 우선).
//   - Block SSTF: 도착 순서대로 블록 크기만큼 묶고, 블록 안에서 SSTF.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수)
//   dkSim(q) → { path: [트랙...](시작 헤드 포함, 끝 · 복귀 지점은 {v, edge:true}), order: [처리한 요청], legs: [거리], total }
//     q = { max, head, dir: 'up'|'down', reqs, alg, tie: 'low'|'high', block }
//   dkAccess(p) → 디스크 접근시간 (임의 섹터 · 연속 섹터)
//   DK_EXAMPLE  강의 예제
// ════════════════════════════════════════════════════════
const DK_ALGS = [
  ['fcfs', 'FCFS'], ['sstf', 'SSTF'], ['bsstf', 'Block SSTF'], ['scan', 'SCAN'], ['look', 'LOOK'], ['cscan', 'C-SCAN'], ['clook', 'C-LOOK'], ['access', '접근시간 계산'],
];
const DK_RULES = {
  fcfs: '요청이 들어온 순서대로 처리합니다.',
  sstf: '현재 헤드에서 가장 가까운 요청부터 처리합니다.',
  bsstf: '도착 순서대로 블록 크기만큼 묶고, 블록 안에서는 SSTF로 처리합니다.',
  scan: '진행 방향의 요청을 다 처리한 뒤 디스크 끝까지 갔다가 방향을 바꿔 남은 요청을 처리합니다.',
  look: '진행 방향의 마지막 요청에서 바로 방향을 바꿔 남은 요청을 처리합니다.',
  cscan: '진행 방향으로 끝까지 간 뒤 반대쪽 끝으로 돌아가(복귀 거리 포함) 같은 방향으로 남은 요청을 처리합니다.',
  clook: '진행 방향의 마지막 요청에서 반대쪽 가장 먼 요청으로 건너뛰어(건너뛴 거리 포함) 같은 방향으로 처리합니다.',
};
const DK_EXAMPLE = { max: 29, head: 5, dir: 'up', reqs: [5, 9, 18, 3, 12, 14, 24, 6, 22], tie: 'low', block: 3,
  totals: { fcfs: 83, sstf: 25, sstf_high: 40, bsstf: 49, scan: 50, look: 40, cscan: 56, clook: 40 } };
const DK_ACCESS_EX = { block: 500, gap: 0, spt: 50, tps: 50, rpm: 6000, seek: 10, k: 5, ans: { rand: 76, seq: 16 } };

function dkSstfPick(cur, pend, tie) {
  let best = -1;
  pend.forEach((r, i) => {
    if (best < 0) { best = i; return; }
    const d = Math.abs(r - cur), b = Math.abs(pend[best] - cur);
    if (d < b || (d === b && (tie === 'low' ? r < pend[best] : r > pend[best]))) best = i;
  });
  return best;
}
function dkSim(q) {
  const path = [q.head], order = [];
  let cur = q.head;
  const go = (v, edge) => { path.push(edge ? { v, edge: true } : v); cur = v; };
  const serve = v => { go(v); order.push(v); };
  const up = q.dir === 'up';
  if (q.alg === 'fcfs') q.reqs.forEach(serve);
  else if (q.alg === 'sstf' || q.alg === 'bsstf') {
    const blocks = [];
    const size = q.alg === 'bsstf' ? Math.max(1, q.block) : q.reqs.length;
    for (let i = 0; i < q.reqs.length; i += size) blocks.push(q.reqs.slice(i, i + size));
    blocks.forEach(b => {
      const pend = b.slice();
      while (pend.length) { const i = dkSstfPick(cur, pend, q.tie); serve(pend[i]); pend.splice(i, 1); }
    });
  } else {
    const same = q.reqs.filter(r => r === q.head);
    const ahead = q.reqs.filter(r => (up ? r > q.head : r < q.head)).sort((a, b) => (up ? a - b : b - a));
    const behind = q.reqs.filter(r => (up ? r < q.head : r > q.head)).sort((a, b) => (up ? b - a : a - b));
    same.forEach(serve);
    ahead.forEach(serve);
    if (behind.length) {
      const end = up ? q.max : 0, other = up ? 0 : q.max;
      if (q.alg === 'scan') { if (cur !== end) go(end, true); behind.forEach(serve); }
      else if (q.alg === 'look') behind.forEach(serve);
      else if (q.alg === 'cscan') { if (cur !== end) go(end, true); go(other, true); behind.slice().reverse().forEach(serve); }
      else if (q.alg === 'clook') behind.slice().reverse().forEach(serve);
    }
  }
  const pts = path.map(p => (typeof p === 'object' ? p.v : p));
  const legs = pts.slice(1).map((v, i) => Math.abs(v - pts[i]));
  return { path, order, legs, total: legs.reduce((s, x) => s + x, 0) };
}
function dkAccess(p) {
  const rot = 60000 / p.rpm, lat = rot / 2, xfer = rot / p.spt;
  const r3 = x => Math.round(x * 1000) / 1000;
  return { rot: r3(rot), lat: r3(lat), xfer: r3(xfer), rand: r3((p.seek + lat + xfer) * p.k), seq: r3(p.seek + lat + xfer * p.k) };
}
function dkNumOk(v, ans) {
  const s = String(v || '').replace(/\s|msec|ms/gi, '');
  return /^-?\d+(\.\d+)?$/.test(s) && Math.abs(+s - ans) < 0.0051;
}
function dkListOk(v, list) {
  const got = String(v || '').split(/[\s,→>·-]+/).filter(Boolean);
  return got.length === list.length && got.every((x, i) => /^\d+$/.test(x) && +x === list[i]);
}

// ── 문제 만들기 ──
function dkMake(ex) {
  const alg = DK.opt.alg;
  if (alg === 'access') return dkMakeAccess(ex);
  let q;
  if (ex) {
    q = { max: DK_EXAMPLE.max, head: DK_EXAMPLE.head, dir: DK_EXAMPLE.dir, reqs: DK_EXAMPLE.reqs.slice(), tie: DK.opt.tie, block: DK_EXAMPLE.block, name: '강의 예제' };
  } else {
    const max = [29, 49, 99, 199][prRand(0, 3)], n = prRand(7, 10);
    const head = prRand(Math.floor(max * 0.15), Math.floor(max * 0.7));
    let reqs;
    for (let tries = 0; ; tries++) {
      const set = new Set();
      while (set.size < n) set.add(prRand(0, max));
      reqs = [...set].sort(() => Math.random() - 0.5);
      const lo = reqs.filter(r => r < head).length, hi = reqs.filter(r => r > head).length;
      if (lo >= 2 && hi >= 2) break;   // 헤드 양쪽에 요청이 있어야 SCAN · LOOK 차이가 드러난다
    }
    if (Math.random() < 0.25) reqs[0] = head;   // 가끔 헤드 위치 요청(거리 0)을 넣는다
    q = { max, head, dir: Math.random() < 0.7 ? 'up' : 'down', reqs, tie: DK.opt.tie, block: prRand(3, 4) };
  }
  q.alg = alg;
  q.run = dkSim(q);
  return Object.assign(q, { vals: {}, marks: null, revealed: false });
}
function dkMakeAccess(ex) {
  let p;
  if (ex) p = Object.assign({}, DK_ACCESS_EX, { name: '강의 예제' });
  else {
    p = { block: [512, 500, 1024][prRand(0, 2)], gap: 0, spt: [20, 25, 40, 50, 100][prRand(0, 4)], tps: [50, 100, 200][prRand(0, 2)],
      rpm: [3000, 6000, 7500, 12000][prRand(0, 3)], seek: [4, 5, 8, 10, 12][prRand(0, 4)], k: prRand(3, 8) };
  }
  p.alg = 'access';
  p.run = dkAccess(p);
  return Object.assign(p, { vals: {}, marks: null, revealed: false });
}

// ── 화면 ──
let DK = null;
const DK_CSS = `
  .dk-given { font-size: 16px; line-height: 1.8; margin: 0 0 12px; }
  .dk-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .dk-rule { font-size: 13px; color: #475569; background: #f8fafc; border-left: 3px solid #6366f1; padding: 6px 10px; margin: 0 0 12px; border-radius: 4px; }
  .dk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
  .dk-grid .pr-num { width: 100%; text-align: left; }
  .dk-grid .wide { grid-column: 1 / -1; }
  .dk-svg { width: 100%; max-width: 720px; height: auto; display: block; margin: 8px 0; }
  .dk-svg text { font: 11px ui-monospace, monospace; fill: #475569; }
  .dk-svg .ax { stroke: #94a3b8; } .dk-svg .ln { stroke: #6366f1; stroke-width: 2; fill: none; }
  .dk-svg .jump { stroke: #f59e0b; stroke-dasharray: 4 3; }
  .dk-svg .pt { fill: #6366f1; } .dk-svg .ed { fill: #f59e0b; }
  @media (prefers-color-scheme: dark) { .dk-rule { background: #1e293b; color: #cbd5e1; } .dk-svg text { fill: #94a3b8; } }
`;
function dkLoadOpt() {
  const d = { alg: 'fcfs', tie: 'low' };
  try { return Object.assign(d, JSON.parse(localStorage.getItem('dkOpt') || '{}')); } catch (e) { return d; }
}
function dkSaveOpt() { try { localStorage.setItem('dkOpt', JSON.stringify(DK.opt)); } catch (e) { /* 무시 */ } }
function dkMount(root) {
  DK = { opt: dkLoadOpt(), st: null };
  root.innerHTML = `<style>${DK_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 설정</h3>
      <div class="pr-seg" id="dk-algs"></div>
      <div class="pr-row" style="margin:12px 0 0;align-items:center;gap:14px;flex-wrap:wrap">
        <label class="pr-f">SSTF 동점 규칙 <select id="dk-tie" onchange="dkSetTie(this.value)">
          <option value="low">낮은 번호 우선</option><option value="high">높은 번호 우선</option></select></label>
      </div>
      <div class="pr-sub" style="margin-top:8px">처리 순서는 요청 트랙만 공백(또는 쉼표 · →)으로 구분해 쓰세요. 디스크 끝이나 복귀 지점(0 · 최대 트랙)은 쓰지 않습니다.
        이동 거리는 트랙 수 합계, 접근시간은 msec 숫자입니다. 입력칸에서 Enter = 채점.</div>
    </div>
    <div id="dk-main"></div>`;
  document.getElementById('dk-tie').value = DK.opt.tie;
  dkDrawAlgs();
  dkNext();
}
function dkDrawAlgs() {
  document.getElementById('dk-algs').innerHTML = DK_ALGS.map(([id, nm]) =>
    `<button class="${DK.opt.alg === id ? 'active' : ''}" onclick="dkSetAlg('${id}')">${nm}</button>`).join('');
}
function dkSetAlg(a) {
  const prev = DK.st;
  DK.opt.alg = a; dkSaveOpt(); dkDrawAlgs();
  // 같은 문제로 알고리즘만 바꿔 비교할 수 있게(접근시간 모드와 오갈 때는 새 문제)
  if (prev && prev.alg !== 'access' && a !== 'access') {
    prev.alg = a; prev.run = dkSim(prev); Object.assign(prev, { vals: {}, marks: null, revealed: false }); dkRender();
  } else dkNext();
}
function dkSetTie(t) {
  DK.opt.tie = t; dkSaveOpt();
  const S = DK.st;
  if (S && S.alg !== 'access') { S.tie = t; S.run = dkSim(S); Object.assign(S, { vals: {}, marks: null, revealed: false }); dkRender(); }
}
function dkMain() { return document.getElementById('dk-main'); }
function dkNext() { DK.st = dkMake(false); dkRender(); }
function dkExample() { DK.st = dkMake(true); dkRender(); }

function dkFields(S) {
  const R = S.run;
  if (S.alg === 'access') return [
    ['rot', '1회전 시간 (msec)', R.rot, v => dkNumOk(v, R.rot)],
    ['lat', '평균 회전지연시간 (msec)', R.lat, v => dkNumOk(v, R.lat)],
    ['xfer', '1블록 전송시간 (msec)', R.xfer, v => dkNumOk(v, R.xfer)],
    ['rand', `임의 섹터 ${S.k}개 접근시간 (msec)`, R.rand, v => dkNumOk(v, R.rand)],
    ['seq', `연속 섹터 ${S.k}개 접근시간 (msec)`, R.seq, v => dkNumOk(v, R.seq)],
  ];
  return [
    // 헤드 위치와 같은 요청(거리 0)은 맨 앞에 써도 · 빼도 정답 (강의 풀이가 '5 → 9 → …' 처럼 시작 위치부터 적는다)
    ['order', '처리 순서 (요청 트랙)', R.order.join(' '), v => dkListOk(v, R.order) || (R.order[0] === S.head && dkListOk(v, R.order.slice(1))), 'wide'],
    ['total', '총 이동 거리 (트랙 수)', String(R.total), v => String(v || '').trim() === String(R.total)],
  ];
}
function dkInput(key, cls) {
  const S = DK.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num dk-mono${mk}" value="${escHtml(S.vals[key] == null ? '' : S.vals[key])}" spellcheck="false" autocomplete="off"
    oninput="DK.st.vals['${key}'] = this.value" onkeydown="dkKey(event)">`;
}
function dkKey(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); dkCheck(); } }
function dkCheck() { const S = DK.st; S.marks = {}; dkFields(S).forEach(([k, , , c]) => { S.marks[k] = !!c(S.vals[k]); }); dkRender(); }
function dkReveal() { const S = DK.st; S.revealed = true; S.marks = null; dkFields(S).forEach(([k, , a]) => { S.vals[k] = String(a); }); dkRender(); }

function dkChart(S) {
  const R = S.run, W = 700, top = 22, rowH = 22, H = top + rowH * (R.path.length - 1) + 16, x = v => 20 + (W - 40) * v / S.max;
  const pts = R.path.map((p, i) => ({ v: typeof p === 'object' ? p.v : p, edge: typeof p === 'object', y: top + rowH * i }));
  const ticks = [0, Math.round(S.max / 4), Math.round(S.max / 2), Math.round(S.max * 3 / 4), S.max];
  let svg = `<svg class="dk-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="헤드 이동 경로">`;
  svg += `<line class="ax" x1="20" y1="12" x2="${W - 20}" y2="12"/>` + ticks.map(t => `<text x="${x(t)}" y="9" text-anchor="middle">${t}</text>`).join('');
  pts.slice(1).forEach((p, i) => {
    const a = pts[i], jump = S.alg === 'cscan' && a.edge && p.edge || S.alg === 'clook' && R.legs[i] > 0 && Math.sign(p.v - a.v) !== (S.dir === 'up' ? 1 : -1) && i > 0;
    svg += `<line class="ln${jump ? ' jump' : ''}" x1="${x(a.v)}" y1="${a.y}" x2="${x(p.v)}" y2="${p.y}"/>`;
  });
  pts.forEach(p => { svg += `<circle class="${p.edge ? 'ed' : 'pt'}" cx="${x(p.v)}" cy="${p.y}" r="3.5"/><text x="${x(p.v) + 6}" y="${p.y + 4}">${p.v}</text>`; });
  return svg + '</svg>';
}
function dkExplain(S) {
  const R = S.run;
  if (S.alg === 'access') {
    return `<div class="dk-mono" style="line-height:1.9">
      (1) 1회전 시간 = 60 / ${S.rpm} sec = <b>${R.rot} msec</b><br>
      (2) 평균 회전지연시간 = ${R.rot} / 2 = <b>${R.lat} msec</b><br>
      (3) 1블록 전송시간 = ${R.rot} / ${S.spt} = <b>${R.xfer} msec</b><br>
      (4) 임의 섹터 ${S.k}개 = (${S.seek} + ${R.lat} + ${R.xfer}) × ${S.k} = <b>${R.rand} msec</b><br>
      (5) 연속 섹터 ${S.k}개 = ${S.seek} + ${R.lat} + (${R.xfer} × ${S.k}) = <b>${R.seq} msec</b></div>
      <div class="pr-sub">연속 섹터는 탐색 · 회전지연이 처음 한 번만 들고 전송만 개수만큼 늘어납니다.</div>`;
  }
  const pathStr = R.path.map(p => (typeof p === 'object' ? `(${p.v})` : p)).join(' → ');
  return `<div><b>규칙</b> ${escHtml(DK_RULES[S.alg])}${S.alg === 'sstf' || S.alg === 'bsstf' ? ` 동점이면 ${S.tie === 'low' ? '낮은' : '높은'} 번호 우선.` : ''}</div>
    <div class="dk-mono" style="margin-top:6px">${pathStr}</div>
    <div class="dk-mono">이동 거리 = ${R.legs.join(' + ')} = <b>${R.total}</b></div>
    ${S.alg === 'bsstf' ? `<div class="pr-sub">블록: ${dkBlocks(S).map(b => b.join(', ')).join(' / ')}</div>` : ''}
    <div class="pr-sub">괄호 안 숫자는 요청이 아니라 디스크 끝 · 복귀 지점입니다.</div>
    ${dkChart(S)}`;
}
function dkBlocks(S) { const b = []; for (let i = 0; i < S.reqs.length; i += S.block) b.push(S.reqs.slice(i, i + S.block)); return b; }
function dkRender() {
  const S = DK.st, F = dkFields(S), algName = DK_ALGS.find(a => a[0] === S.alg)[1], done = S.marks || S.revealed;
  let given, rule;
  if (S.alg === 'access') {
    given = `블록(=섹터) 크기 ${S.block} Bytes, 갭 ${S.gap} Bytes, ${S.spt} 블록/트랙, ${S.tps} 트랙/표면, 이중 표면 플래터 1개<br>
      회전속도 <b>${S.rpm} rpm</b>, 평균탐색시간 <b>${S.seek} msec</b>, 읽을 섹터 <b>${S.k}개</b>`;
    rule = '접근시간 = 탐색시간 + 회전지연시간 + 전송시간. 평균 회전지연은 1회전의 절반입니다.';
  } else {
    given = `트랙 <b>0 ~ ${S.max}</b> · 초기 헤드 위치 <b>${S.head}</b> · 진행 방향 <b>${S.dir === 'up' ? `바깥쪽(${S.max}번 방향)` : '안쪽(0번 방향)'}</b><br>
      요청 순서: <span class="dk-mono"><b>${S.reqs.join(', ')}</b></span>${S.alg === 'bsstf' ? `<br>블록 크기: <b>${S.block}</b>` : ''}${S.alg === 'sstf' || S.alg === 'bsstf' ? `<br>거리가 같으면 <b>${S.tie === 'low' ? '낮은' : '높은'} 번호</b> 우선` : ''}`;
    rule = DK_RULES[S.alg];
  }
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f[0]]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '🎉 모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답</div>`;
  }
  dkMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">💽 ${algName}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    <div class="dk-given">${given}</div>
    <div class="dk-rule">${escHtml(rule)}</div>
    <div class="dk-grid">${F.map(([k, l, , , c]) => `<label class="pr-f ${c || ''}">${l}${dkInput(k)}</label>`).join('')}</div>
    ${summary}
    ${done ? `<div class="pr-answer"><b>풀이</b>${dkExplain(S)}</div>` : ''}
    <div class="pr-actions">
      <button class="pr-btn indigo" onclick="dkCheck()">✅ 채점하기</button>
      <button class="pr-btn ghost" onclick="dkReveal()">👀 정답 보기</button>
      <button class="pr-btn" onclick="dkNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="dkExample()">📄 강의 예제</button></div></div>`;
}

registerPractice({
  id: 'diskched', subject: '운영체제', exams: ['기말고사'], icon: '💽', title: '디스크 스케줄링 연습',
  desc: 'FCFS · SSTF · Block SSTF · SCAN · LOOK · C-SCAN · C-LOOK의 처리 순서와 헤드 총 이동 거리, 디스크 접근시간(임의 vs 연속 섹터)을 무작위 문제로 풀고 이동 경로 그림으로 확인하세요 (강의 11장 규칙)',
  mount: dkMount,
  onEnter(e) { if (DK && DK.st && (DK.st.marks || DK.st.revealed)) { e.preventDefault(); dkNext(); } },
});
