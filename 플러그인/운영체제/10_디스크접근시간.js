// 10_디스크접근시간.js — quiz_launcher 플러그인: 디스크 접근시간 연습 (임의 섹터 vs 연속 섹터)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 da / DA 접두어.
// 규칙은 강의 11장 p.9~11(디스크 접근시간) 기준:
//   1회전 시간       = 60 / rpm 초 = 60000 / rpm msec
//   평균 회전지연시간 = 1회전 시간 / 2
//   1블록 전송시간    = 1회전 시간 / 트랙당 블록 수
//   임의 섹터 k개     = (평균 탐색 + 평균 회전지연 + 1블록 전송) × k        (섹터마다 탐색 · 회전지연이 다시 든다)
//   연속 섹터 k개     = 평균 탐색 + 평균 회전지연 + 1블록 전송 × k          (탐색 · 회전지연은 처음 한 번만)
//   강의 예제: 6000 rpm · 50 블록/트랙 · 평균 탐색 10 msec · 5개 → 임의 76 msec · 연속 16 msec
//   블록 크기 · 갭 · 표면당 트랙 수 · 플래터 수는 강의 예제처럼 보여 주기만 하고 계산에는 쓰지 않는다.
//   채점: 회전지연 · 전송이 소수 셋째 자리 안에서 딱 떨어지는 문제(daClean)는 정확한 값만 맞음(몇 배는 둘째 자리 반올림).
//         딱 떨어지지 않는 문제만 문제 아래에 반올림 안내(중간값을 셋째 자리까지)를 띄우고 오차를 허용한다. 합계(임의 · 연속 · 차이)는 중간값을 셋째 자리로 반올림해 생긴 차이(섹터 8개에서 최대 0.008)까지만 봐준다(±0.01).
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수, tools/os-disk-calc.js 가 참조 구현과 비교)
//   daCalc({ rpm, spt, seek, k }) → { rot, lat, xfer, rand, seq, diff, ratio }   (msec, 반올림 안 함)
//   daSolveK(kind, t, { rpm, spt, seek })    접근시간 t(kind = 'rand' | 'seq')에서 섹터 수
//   daSolveSeek(kind, t, { rpm, spt, k })    접근시간 t에서 평균 탐색시간
//   daSolveRpm(kind, t, { spt, seek, k })    접근시간 t에서 회전속도(rpm)
//   daOk(v, exact, kind, clean)               입력 채점 (kind = 'ms' | 'sum' | 'int' | 'ratio', clean = 딱 떨어지는 문제 → 오차 없음)
//   daClean(c)                                중간값이 딱 떨어지는 문제인가
//   거꾸로 풀기는 주어지는 시간이 소수 셋째 자리 안에서 딱 떨어지는 조합만 낸다(daExact) — 반올림한 시간으로 풀면 답이 어긋나기 때문
// ════════════════════════════════════════════════════════
const DA_MODES = [['basic', '기본 계산'], ['compare', '임의 vs 연속 비교'], ['reverse', '거꾸로 풀기'], ['form', '주어진 값이 다른 형식'], ['mix', '섞어서']];
// 숫자는 회전지연 · 1블록 전송시간이 소수 둘째 자리 안에서 딱 떨어지는 (rpm, 트랙당 블록) 짝만 고른다 (12-17 사용자 요청: 무한소수 · 더러운 계산 금지)
const DA_RPMS = [3000, 4000, 4800, 5000, 6000, 7500, 8000, 10000, 12000, 15000];
const DA_SPTS = [10, 12, 15, 16, 20, 24, 25, 30, 32, 40, 48, 50, 60, 75, 80, 100, 120, 125, 150, 160, 200];
function daDec2(x) { return Math.abs(x * 100 - Math.round(x * 100)) < 1e-6; }   // 소수 둘째 자리 안에서 딱 떨어지나
const DA_NICE_RPMS = DA_RPMS.filter(r => daDec2(r / 60));   // 초당 회전 수도 깔끔한 값 (다른 형식 '초당 회전'에 씀)
const DA_PAIRS = [];
DA_RPMS.forEach(rpm => DA_SPTS.forEach(spt => { if (daDec2(30000 / rpm) && daDec2(60000 / rpm / spt)) DA_PAIRS.push([rpm, spt]); }));
const DA_SEEKS = [3, 4, 5, 6, 8, 9, 10, 12];
const DA_EX = { rpm: 6000, spt: 50, seek: 10, k: 5, block: 500, gap: 0, tps: 50 };

function daR3(x) { return Math.round(x * 1000) / 1000; }
function daCalc(p) {
  const rot = 60000 / p.rpm, lat = rot / 2, xfer = rot / p.spt;
  const rand = (p.seek + lat + xfer) * p.k, seq = p.seek + lat + xfer * p.k;
  return { rot, lat, xfer, rand, seq, diff: rand - seq, ratio: rand / seq };
}
function daSolveK(kind, t, p) {
  const c = daCalc({ rpm: p.rpm, spt: p.spt, seek: p.seek, k: 1 });
  return kind === 'rand' ? t / (p.seek + c.lat + c.xfer) : (t - p.seek - c.lat) / c.xfer;
}
function daSolveSeek(kind, t, p) {
  const c = daCalc({ rpm: p.rpm, spt: p.spt, seek: 0, k: 1 });
  return kind === 'rand' ? t / p.k - c.lat - c.xfer : t - c.lat - c.xfer * p.k;
}
function daSolveRpm(kind, t, p) {
  const rot = kind === 'rand' ? (t / p.k - p.seek) / (0.5 + 1 / p.spt) : (t - p.seek) / (0.5 + p.k / p.spt);
  return 60000 / rot;
}
function daOk(v, exact, kind, clean) {
  const s = String(v == null ? '' : v).replace(/\s|msec|ms|rpm|개|배/gi, '').replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return false;
  const x = +s;
  if (kind === 'int') return x === Math.round(exact);
  if (kind === 'ratio') return Math.abs(x - exact) <= (clean ? 0.005 + 1e-9 : 0.011);
  if (clean) return Math.abs(x - exact) < 1e-6;   // 부동소수점 오차만
  return Math.abs(x - exact) <= (kind === 'sum' ? 0.01 + 1e-9 : 0.0051);   // 정답 크기에 비례시키지 않는다: 84.28 에 84.14 가 맞음이 됐다
}
function daExact(x) { return Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-6; }   // 소수 셋째 자리 안에서 딱 떨어지나
function daClean(c) { return daExact(c.rot) && daExact(c.lat) && daExact(c.xfer); }
function daFmt(x) { return String(daR3(x)); }
function daPick(a) { return a[prRand(0, a.length - 1)]; }

// ── 문제 만들기 ──
// S = { mode, sub, kind, p:{rpm,spt,seek,k,block,gap,tps}, c, fields:[[key, 라벨, 정답 표시, 채점 종류, 정확한 값]], hide:{...}, pos, vals, marks, revealed, name }
function daRandP(rpmOk) {
  const [rpm, spt] = daPick(rpmOk ? DA_PAIRS.filter(([r]) => rpmOk(r)) : DA_PAIRS);
  return { rpm, spt, seek: daPick(DA_SEEKS), k: prRand(3, 8),
    block: daPick([512, 500, 1024]), gap: 0, tps: daPick([50, 100, 200]) };
}
function daF(key, label, exact, kind) { return [key, label, kind === 'int' ? String(Math.round(exact)) : daFmt(exact), kind || 'ms', exact]; }
function daMake(ex) {
  let mode = DA.opt.mode;
  if (mode === 'mix') mode = daPick(['basic', 'compare', 'reverse', 'reverse', 'form']);
  const p = ex ? Object.assign({}, DA_EX) : daRandP();
  const S = { mode, p, hide: {}, vals: {}, marks: null, revealed: false, name: ex ? '강의 예제' : '' };
  if (mode === 'basic') {
    S.c = daCalc(p);
    S.fields = [daF('rot', '1회전 시간 (msec)', S.c.rot), daF('lat', '평균 회전지연시간 (msec)', S.c.lat), daF('xfer', '1블록 전송시간 (msec)', S.c.xfer),
      daF('rand', `임의 섹터 ${p.k}개 접근시간 (msec)`, S.c.rand, 'sum'), daF('seq', `연속 섹터 ${p.k}개 접근시간 (msec)`, S.c.seq, 'sum')];
  } else if (mode === 'compare') {
    for (let tries = 0; !ex && tries < 400 && !daDec2(daCalc(p).ratio); tries++) Object.assign(p, daRandP());   // '몇 배'도 딱 떨어지게
    S.c = daCalc(p);
    S.fields = [daF('rand', `임의 섹터 ${p.k}개 접근시간 (msec)`, S.c.rand, 'sum'), daF('seq', `연속 섹터 ${p.k}개 접근시간 (msec)`, S.c.seq, 'sum'),
      daF('diff', '임의 − 연속 (msec)', S.c.diff, 'sum'), daF('ratio', '임의는 연속의 몇 배 (소수 둘째 자리)', S.c.ratio, 'ratio')];
  } else if (mode === 'reverse') {
    S.sub = ex ? 'k' : daPick(['k', 'k', 'seek', 'rpm']);
    S.kind = ex ? 'rand' : daPick(['rand', 'seq']);
    // 주어지는 시간이 소수 셋째 자리 안에서 딱 떨어지는 조합만 낸다 (반올림한 값으로 거꾸로 풀면 답이 어긋나므로)
    for (let tries = 0; !ex && tries < 300; tries++) {
      if (tries > 0) Object.assign(p, daRandP());
      if (daExact(daCalc(p)[S.kind])) break;
    }
    S.c = daCalc(p);
    S.t = daR3(S.kind === 'rand' ? S.c.rand : S.c.seq);
    const kn = S.kind === 'rand' ? '임의' : '연속';
    if (S.sub === 'k') {
      S.hide.k = true;
      S.fields = [daF('lat', '평균 회전지연시간 (msec)', S.c.lat), daF('xfer', '1블록 전송시간 (msec)', S.c.xfer), daF('k', `${kn} 섹터 수 (개)`, p.k, 'int')];
    } else if (S.sub === 'seek') {
      S.hide.seek = true;
      S.fields = [daF('lat', '평균 회전지연시간 (msec)', S.c.lat), daF('xfer', '1블록 전송시간 (msec)', S.c.xfer), daF('seek', '평균 탐색시간 (msec)', p.seek)];
    } else {
      S.hide.rpm = true;
      S.fields = [daF('rot', '1회전 시간 (msec)', S.c.rot), daF('rpm', '회전속도 (rpm)', p.rpm, 'int')];
    }
  } else {   // form: 회전속도 대신 1회전 시간 · 평균 회전지연 · 초당 회전 수를 준다
    S.sub = ex ? 'rot' : daPick(['rot', 'lat', 'rps']);
    if (!ex && S.sub === 'rps') Object.assign(p, daRandP(r => DA_NICE_RPMS.includes(r)));
    S.c = daCalc(p);
    S.hide.rpm = true;
    const tail = [daF('xfer', '1블록 전송시간 (msec)', S.c.xfer), daF('rand', `임의 섹터 ${p.k}개 접근시간 (msec)`, S.c.rand, 'sum'), daF('seq', `연속 섹터 ${p.k}개 접근시간 (msec)`, S.c.seq, 'sum')];
    if (S.sub === 'rot') S.fields = [daF('lat', '평균 회전지연시간 (msec)', S.c.lat)].concat(tail);
    else if (S.sub === 'lat') S.fields = [daF('rot', '1회전 시간 (msec)', S.c.rot)].concat(tail);
    else S.fields = [daF('rot', '1회전 시간 (msec)', S.c.rot), daF('lat', '평균 회전지연시간 (msec)', S.c.lat)].concat(tail);
  }
  S.pos = daPositions(p);
  return S;
}
// 그림에 칠할 섹터 자리: 임의는 서로 다른 트랙 · 각도, 연속은 한 트랙에 이어서
function daPositions(p) {
  const vis = daVisSectors(p.spt), rand = [], used = new Set();
  for (let i = 0; i < p.k; i++) {
    let ring, sec, tries = 0;
    do { ring = i < 6 ? (i * 7 + 1) % 6 : prRand(0, 5); sec = prRand(0, vis - 1); tries++; }
    while ((used.has(ring + ':' + sec) || rand.some(([r, s]) => Math.abs(s - sec) < 3 || Math.abs(s - sec) > vis - 3)) && tries < 40);
    used.add(ring + ':' + sec); rand.push([ring, sec]);
  }
  const ring = prRand(1, 4), start = prRand(0, vis - 1), seq = [];
  for (let i = 0; i < p.k; i++) seq.push([ring, (start + i) % vis]);
  return { rand, seq };
}
function daVisSectors(spt) { return spt <= 64 ? spt : 60; }

// ── 화면 ──
let DA = null;
const DA_CSS = `
  .da-top { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 24px; align-items: start; }
  @media (max-width: 820px) { .da-top { grid-template-columns: minmax(0, 1fr); } }
  .da-fig { background: var(--bg); border-radius: 14px; padding: 10px 12px; }
  .da-fig .pr-seg { border-bottom-color: var(--off-line); margin-bottom: 6px; }
  .da-fig .pr-seg button { min-height: 34px; font-size: 13px; }
  .da-svg { width: 100%; height: auto; display: block; user-select: none; }
  .da-svg text { font-family: var(--sans); }
  .da-legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 11px; color: var(--sub); margin-top: 2px; }
  .da-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; vertical-align: -1px; margin-right: 4px; }
  .da-play { margin-top: 8px; background: var(--card); color: var(--ink); border: 1px solid var(--off-line); border-radius: 8px; padding: 5px 10px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: inherit; }
  .da-given { font-size: 15px; line-height: 1.9; }
  .da-given b { font-family: var(--mono); font-weight: 600; }
  .da-rule { font-size: 12px; color: var(--sub); margin: 10px 0 4px; }
  .da-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px 18px; margin-top: 10px; }
  .da-grid .pr-num { width: 100%; text-align: left; font-family: var(--mono); }
  .da-mono { font-family: var(--mono); line-height: 1.9; font-size: 13px; }
  .da-tl { margin-top: 10px; }
  .da-tl .row { display: flex; align-items: center; gap: 10px; margin: 6px 0; font-size: 12px; }
  .da-tl .row > span:first-child { width: 96px; color: var(--sub); flex: none; font-family: var(--mono); }
  .da-tl .track { flex: 1; min-width: 0; }
  .da-tl .bar { display: flex; height: 18px; border-radius: 5px; overflow: hidden; min-width: 4px; }
  .da-tl .bar div { height: 100%; box-shadow: inset -1.5px 0 0 var(--bg); }
  .da-seek { background: var(--ink); } .da-lat { background: var(--band-sub); } .da-xfer { background: var(--off-line); }
`;
function daLoadOpt() {
  const d = { mode: 'basic' };
  try { const o = Object.assign(d, JSON.parse(localStorage.getItem('daOpt') || '{}')); if (!DA_MODES.some(m => m[0] === o.mode)) o.mode = 'basic'; return o; } catch (e) { return d; }
}
function daSaveOpt() { try { localStorage.setItem('daOpt', JSON.stringify(DA.opt)); } catch (e) { /* 무시 */ } }
function daMount(root) {
  if (DA && DA.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(DA.raf);
  DA = { opt: daLoadOpt(), st: null, view: 'rand', angle: 0, playing: false, raf: 0 };
  root.innerHTML = `<style>${DA_CSS}</style>
    <div class="pr-card">
      <div class="pr-seg" id="da-modes"></div>
      <div class="pr-sub" style="margin-top:8px">값은 msec 숫자로 쓰세요(ms · msec를 붙여도 됩니다). 딱 떨어지는 문제는 정확한 값만 정답이고, 딱 떨어지지 않는 문제는 반올림할 자리를 문제에 알려 줍니다. 입력칸에서 Enter = 채점, 채점 뒤 Enter = 다음 문제.</div>
    </div>
    <div id="da-main"></div>`;
  daDrawModes();
  daNext();
}
function daDrawModes() {
  document.getElementById('da-modes').innerHTML = DA_MODES.map(([id, nm]) =>
    `<button class="${DA.opt.mode === id ? 'active' : ''}" onclick="daSetMode('${id}')">${nm}</button>`).join('');
}
function daSetMode(m) { DA.opt.mode = m; daSaveOpt(); daDrawModes(); daNext(); }
function daMain() { return document.getElementById('da-main'); }
function daNext() { DA.st = daMake(false); DA.angle = 0; daRender(); }
function daExample() { DA.st = daMake(true); DA.angle = 0; daRender(); }
function daSetView(v) { DA.view = v; daDrawFig(); }
function daKey(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (DA.st.marks || DA.st.revealed) daNext(); else daCheck(); } }
function daCheck() { const S = DA.st; S.marks = {}; S.fields.forEach(([k, , , kind, exact]) => { S.marks[k] = daOk(S.vals[k], exact, kind, daClean(S.c)); }); daRender(); }
function daReveal() { const S = DA.st; S.revealed = true; S.marks = null; S.fields.forEach(([k, , a]) => { S.vals[k] = a; }); daRender(); }
function daTogglePlay() {
  if (typeof requestAnimationFrame !== 'function') return;
  DA.playing = !DA.playing;
  const btn = document.getElementById('da-play');
  if (btn) btn.textContent = DA.playing ? '❚❚ 멈추기' : '▶ 회전 보기';
  if (!DA.playing) { cancelAnimationFrame(DA.raf); return; }
  let last = performance.now();
  const step = now => {
    if (!DA.playing) return;
    if (!document.getElementById('da-svg')) { DA.playing = false; return; }   // 화면을 떠났으면 멈춘다
    DA.angle = (DA.angle + (now - last) * 0.06) % 360; last = now; daDrawFig(true); DA.raf = requestAnimationFrame(step);
  };
  DA.raf = requestAnimationFrame(step);
}

// ── HDD 그림 (위에서 본 원판 · 트랙 · 섹터 · 헤드 · 암) ──
const DA_C = { ink: '#20201F', sub: '#71706C', line: '#E8E6E1', off: '#DAD8D2', card: '#FEFEFC', bandSub: '#A5A39F', bg: '#F1F0EC' };
function daSvg(S, view, angle) {
  const CX = 190, CY = 182, R_OUT = 152, R_HUB = 34, RINGS = 6, RW = (R_OUT - R_HUB - 12) / RINGS, ringR = i => R_HUB + 12 + i * RW;
  const vis = daVisSectors(S.p.spt), step = 360 / vis, C = DA_C;
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
  const f = n => Math.round(n * 100) / 100;
  const wedge = (r1, r2, d1, d2) => {
    const [a, b] = pt(r2, d1), [c, d] = pt(r2, d2), [e, g] = pt(r1, d2), [h, i] = pt(r1, d1);
    return `M${f(a)},${f(b)} A${r2},${r2} 0 0 1 ${f(c)},${f(d)} L${f(e)},${f(g)} A${r1},${r1} 0 0 0 ${f(h)},${f(i)}Z`;
  };
  const known = !S.hide.k || S.revealed || !!S.marks;
  const t = known ? S.pos[view] : [];
  const headR = ringR((t[0] || [3])[0]) + RW / 2;
  let s = `<defs>
    <marker id="da-aR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="${C.sub}"/></marker>
    <marker id="da-aS" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${C.ink}"/></marker></defs>`;
  s += `<circle cx="${CX}" cy="${CY}" r="${R_OUT + 5}" fill="${C.off}"/>`;
  s += `<g transform="rotate(${f(angle)} ${CX} ${CY})">`;
  s += `<circle cx="${CX}" cy="${CY}" r="${R_OUT}" fill="${C.card}"/>`;
  for (let i = 0; i <= RINGS; i++) s += `<circle cx="${CX}" cy="${CY}" r="${f(ringR(i))}" fill="none" stroke="${C.off}" stroke-width="1"/>`;
  for (let k = 0; k < vis; k++) { const [a, b] = pt(ringR(0), k * step), [c, d] = pt(ringR(RINGS), k * step); s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}" stroke="${C.line}" stroke-width=".8"/>`; }
  t.forEach(([ring, sec], n) => {
    const d1 = sec * step, d2 = d1 + step, gap = Math.min(.4, step / 8);
    s += `<path d="${wedge(ringR(ring) + .8, ringR(ring + 1) - .8, d1 + gap, d2 - gap)}" fill="${C.ink}"/>`;
    if (step >= 5) {
      const [x, y] = pt(ringR(ring) + RW / 2, d1 + step / 2);
      s += `<text x="${f(x)}" y="${f(y + 3.5)}" font-size="${step >= 7 ? 10 : 8}" font-weight="700" text-anchor="middle" fill="${C.card}" transform="rotate(${f(-angle)} ${f(x)} ${f(y)})">${n + 1}</text>`;
    }
  });
  s += `</g>`;
  s += `<circle cx="${CX}" cy="${CY}" r="${R_HUB}" fill="${C.bg}" stroke="${C.off}"/><circle cx="${CX}" cy="${CY}" r="5" fill="${C.sub}"/>`;
  // 회전 방향 · 속도
  const RR = R_OUT + 16, [ax, ay] = pt(RR, 205), [bx, by] = pt(RR, 245), [lx, ly] = pt(RR + 16, 225);
  s += `<path d="M${f(ax)},${f(ay)} A${RR},${RR} 0 0 1 ${f(bx)},${f(by)}" fill="none" stroke="${C.sub}" stroke-width="1.5" marker-end="url(#da-aR)"/>`;
  s += `<text x="${f(lx)}" y="${f(ly)}" font-size="11" font-weight="700" fill="${C.sub}" text-anchor="middle">${escHtml(daSpeedLabel(S))}</text>`;
  // 암 · 헤드 (12시 방향 트랙 위)
  const PX = 368, PY = 34, [hx, hy] = pt(headR, 0);
  s += `<line x1="${PX}" y1="${PY}" x2="${f(hx)}" y2="${f(hy)}" stroke="${C.bandSub}" stroke-width="7" stroke-linecap="round"/>`;
  s += `<circle cx="${PX}" cy="${PY}" r="10" fill="${C.sub}"/><circle cx="${PX}" cy="${PY}" r="3.5" fill="${C.card}"/>`;
  s += `<rect x="${f(hx - 5)}" y="${f(hy - 7)}" width="10" height="14" rx="3" fill="${C.ink}"/>`;
  s += `<text x="${PX}" y="${PY + 26}" font-size="11" fill="${C.sub}" text-anchor="middle">헤드 · 암</text>`;
  // 탐색(트랙 사이 이동)
  const sx = f(hx - 16);
  s += `<line x1="${sx}" y1="${f(pt(R_OUT - 4, 0)[1])}" x2="${sx}" y2="${f(pt(ringR(0) + 4, 0)[1])}" stroke="${C.ink}" stroke-width="1.5" marker-start="url(#da-aS)" marker-end="url(#da-aS)"/>`;
  s += `<text x="${f(sx - 6)}" y="${f(pt((R_OUT + ringR(0)) / 2, 0)[1] + 4)}" font-size="11" font-weight="700" fill="${C.ink}" text-anchor="end">탐색</text>`;
  const k = known ? S.p.k : '?';
  const cap = !known ? '섹터 수는 구할 값 — 채점하면 그림에 나옵니다'
    : view === 'rand' ? `서로 다른 트랙 · 위치 → 섹터마다 탐색 + 회전지연 + 전송 (${k}번)`
      : `한 트랙에 이어짐 → 탐색 · 회전지연 1번, 전송 ${k}번`;
  s += `<text x="${CX}" y="366" font-size="12" text-anchor="middle" fill="${C.sub}">${escHtml(cap)}</text>`;
  if (S.p.spt !== vis) s += `<text x="${CX}" y="20" font-size="10" text-anchor="middle" fill="${C.sub}">(트랙당 ${S.p.spt}블록 — 그림은 ${vis}칸으로 줄여 그림)</text>`;
  return `<svg class="da-svg" id="da-svg" viewBox="0 0 400 376" role="img" aria-label="하드디스크를 위에서 본 그림">${s}</svg>`;
}
function daSpeedLabel(S) {
  const p = S.p, open = S.revealed || !!S.marks;
  if (S.mode === 'form') {
    if (S.sub === 'rot') return `1회전 ${daFmt(S.c.rot)} msec`;
    if (S.sub === 'lat') return `평균 회전지연 ${daFmt(S.c.lat)} msec`;
    return `초당 ${daFmt(p.rpm / 60)}회전`;
  }
  return S.hide.rpm && !open ? '? rpm' : `${p.rpm} rpm`;
}
function daDrawFig(svgOnly) {
  const S = DA.st, box = document.getElementById('da-fig');
  if (!box) return;
  if (svgOnly) { const sv = document.getElementById('da-svgbox'); if (sv) sv.innerHTML = daSvg(S, DA.view, DA.angle); return; }
  box.innerHTML = `<div class="pr-seg">
      <button class="${DA.view === 'rand' ? 'active' : ''}" onclick="daSetView('rand')">임의 섹터</button>
      <button class="${DA.view === 'seq' ? 'active' : ''}" onclick="daSetView('seq')">연속 섹터</button></div>
    <div id="da-svgbox">${daSvg(S, DA.view, DA.angle)}</div>
    <div class="da-legend"><span><i style="background:${DA_C.ink}"></i>읽을 섹터</span><span><i style="background:${DA_C.bandSub}"></i>헤드 · 암</span><span>↕ 탐색 · ↻ 회전</span></div>
    <button class="da-play" id="da-play" onclick="daTogglePlay()">${DA.playing ? '❚❚ 멈추기' : '▶ 회전 보기'}</button>`;
}

// ── 문제 · 풀이 글 ──
const DA_ROUND = '※ 딱 떨어지지 않는 문제: 1회전 · 회전지연 · 전송시간을 각각 <b>소수 셋째 자리까지 반올림</b>해서 이어 계산하세요. 반올림 때문에 생기는 작은 차이는 맞음으로 봅니다.';
function daGiven(S) {
  const p = S.p, kn = S.kind === 'rand' ? '임의' : '연속';
  let speed = `회전속도 <b>${p.rpm} rpm</b>`;
  if (S.mode === 'form') speed = S.sub === 'rot' ? `1회전 시간 <b>${daFmt(S.c.rot)} msec</b>` : S.sub === 'lat' ? `평균 회전지연시간 <b>${daFmt(S.c.lat)} msec</b>` : `회전속도 <b>초당 ${daFmt(p.rpm / 60)}회전</b>`;
  if (S.hide.rpm && S.mode === 'reverse') speed = '회전속도 <b>? rpm</b>';
  const seek = S.hide.seek ? '평균 탐색시간 <b>? msec</b>' : `평균 탐색시간 <b>${p.seek} msec</b>`;
  let tail = `읽을 섹터 <b>${p.k}</b>개`;
  if (S.mode === 'reverse') tail = S.hide.k ? `${kn} 섹터를 읽는 데 <b>${daFmt(S.t)} msec</b> 걸렸다 — 몇 개를 읽었나?`
    : `${kn} 섹터 <b>${p.k}</b>개를 읽는 데 <b>${daFmt(S.t)} msec</b> 걸렸다`;
  return `블록(=섹터) 크기 <b>${p.block}</b> Bytes, 갭 <b>${p.gap}</b> Bytes<br>
    트랙당 <b>${p.spt}</b> 블록, 표면당 <b>${p.tps}</b> 트랙, 이중 표면 플래터 1개<br>
    ${speed}, ${seek}<br>${tail}${daClean(S.c) ? '' : `<div class="pr-sub" style="margin-top:6px">${DA_ROUND}</div>`}`;
}
function daExplain(S) {
  const p = S.p, c = S.c, F = daFmt, L = [];
  if (S.mode === 'form' && S.sub === 'rps') L.push(`1회전 시간 = 1 / ${F(p.rpm / 60)} sec = 1000 / ${F(p.rpm / 60)} msec = <b>${F(c.rot)} msec</b>`);
  else if (S.mode === 'form' && S.sub === 'lat') L.push(`1회전 시간 = 평균 회전지연 × 2 = ${F(c.lat)} × 2 = <b>${F(c.rot)} msec</b>`);
  else if (S.mode === 'form') L.push(`1회전 시간 = <b>${F(c.rot)} msec</b> (문제에 주어짐)`);
  else if (S.mode === 'reverse' && S.sub === 'rpm') { /* 아래에서 따로 */ }
  else L.push(`1회전 시간 = 60 / ${p.rpm} sec = 60000 / ${p.rpm} msec = <b>${F(c.rot)} msec</b>`);
  if (!(S.mode === 'reverse' && S.sub === 'rpm')) {
    if (!(S.mode === 'form' && S.sub === 'lat')) L.push(`평균 회전지연시간 = ${F(c.rot)} / 2 = <b>${F(c.lat)} msec</b>`);
    L.push(`1블록 전송시간 = ${F(c.rot)} / ${p.spt} = <b>${F(c.xfer)} msec</b>`);
  }
  if (S.mode === 'reverse') {
    const t = F(S.t);
    if (S.sub === 'k') L.push(S.kind === 'rand'
      ? `임의: ${t} = (${p.seek} + ${F(c.lat)} + ${F(c.xfer)}) × k → k = ${t} / ${F(p.seek + c.lat + c.xfer)} = <b>${p.k}개</b>`
      : `연속: ${t} = ${p.seek} + ${F(c.lat)} + ${F(c.xfer)} × k → k = (${t} − ${F(p.seek + c.lat)}) / ${F(c.xfer)} = <b>${p.k}개</b>`);
    else if (S.sub === 'seek') L.push(S.kind === 'rand'
      ? `임의: ${t} = (탐색 + ${F(c.lat)} + ${F(c.xfer)}) × ${p.k} → 탐색 = ${t} / ${p.k} − ${F(c.lat)} − ${F(c.xfer)} = <b>${p.seek} msec</b>`
      : `연속: ${t} = 탐색 + ${F(c.lat)} + ${F(c.xfer)} × ${p.k} → 탐색 = ${t} − ${F(c.lat)} − ${F(c.xfer * p.k)} = <b>${p.seek} msec</b>`);
    else {
      L.push(S.kind === 'rand'
        ? `1회전 시간을 R이라 하면 평균 회전지연 = R/2, 1블록 전송 = R/${p.spt}<br>&nbsp;&nbsp;${t} = (${p.seek} + R/2 + R/${p.spt}) × ${p.k} → R = (${t} / ${p.k} − ${p.seek}) / (1/2 + 1/${p.spt}) = <b>${F(c.rot)} msec</b>`
        : `1회전 시간을 R이라 하면 평균 회전지연 = R/2, 1블록 전송 = R/${p.spt}<br>&nbsp;&nbsp;${t} = ${p.seek} + R/2 + (R/${p.spt}) × ${p.k} → R = (${t} − ${p.seek}) / (1/2 + ${p.k}/${p.spt}) = <b>${F(c.rot)} msec</b>`);
      L.push(`회전속도 = 60000 / ${F(c.rot)} = <b>${p.rpm} rpm</b>`);
    }
  } else {
    L.push(`임의 섹터 ${p.k}개 = (${p.seek} + ${F(c.lat)} + ${F(c.xfer)}) × ${p.k} = <b>${F(c.rand)} msec</b>`);
    L.push(`연속 섹터 ${p.k}개 = ${p.seek} + ${F(c.lat)} + (${F(c.xfer)} × ${p.k}) = <b>${F(c.seq)} msec</b>`);
    if (S.mode === 'compare') {
      L.push(`차이 = ${F(c.rand)} − ${F(c.seq)} = <b>${F(c.diff)} msec</b> (= (탐색 + 회전지연) × ${p.k - 1})`);
      L.push(`배수 = ${F(c.rand)} / ${F(c.seq)} = <b>${(Math.round(c.ratio * 100) / 100).toFixed(2)}배</b>`);
    }
  }
  return `<div class="da-mono">${L.map((x, i) => `(${i + 1}) ${x}`).join('<br>')}</div>${daTimeline(S)}`;
}
// 시간 막대: 길이 = 실제 시간 비율 (임의가 기준 100%)
function daTimeline(S) {
  const p = S.p, c = S.c, total = c.rand;
  const seg = (cls, ms) => `<div class="${cls}" style="width:${ms / total * 100}%" title="${daFmt(ms)} msec"></div>`;
  let r = '';
  for (let i = 0; i < p.k; i++) r += seg('da-seek', p.seek) + seg('da-lat', c.lat) + seg('da-xfer', c.xfer);
  const q = seg('da-seek', p.seek) + seg('da-lat', c.lat) + seg('da-xfer', c.xfer * p.k);
  return `<div class="da-tl">
    <div class="row"><span>임의 ${daFmt(c.rand)}</span><div class="track"><div class="bar">${r}</div></div></div>
    <div class="row"><span>연속 ${daFmt(c.seq)}</span><div class="track"><div class="bar" style="width:${c.seq / total * 100}%">${q.replace(/width:([\d.e-]+)%/g, (m, w) => `width:${+w * total / c.seq}%`)}</div></div></div>
    <div class="da-legend"><span><i class="da-seek"></i>탐색</span><span><i class="da-lat"></i>회전지연</span><span><i class="da-xfer"></i>전송</span><span>막대 길이 = 실제 시간 비율</span></div></div>`;
}
function daRender() {
  const S = DA.st, F = S.fields, done = S.marks || S.revealed, title = DA_MODES.find(m => m[0] === S.mode)[1];
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f[0]]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답</div>`;
  }
  const inp = ([k, l]) => {
    const mk = S.marks && k in S.marks ? (S.marks[k] ? ' ok' : ' ng') : '';
    return `<label class="pr-f">${l}<input class="pr-num${mk}" value="${escHtml(S.vals[k] == null ? '' : S.vals[k])}" spellcheck="false" autocomplete="off" inputmode="decimal"
      oninput="DA.st.vals['${k}'] = this.value" onkeydown="daKey(event)"></label>`;
  };
  daMain().innerHTML = `<div class="pr-card">
    <div class="da-top">
      <div class="da-fig" id="da-fig"></div>
      <div>
        <h3 class="pr-h">💿 ${title}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
        <div class="da-given">${daGiven(S)}</div>
        <div class="da-rule">접근시간 = 탐색시간 + 회전지연시간 + 전송시간 · 평균 회전지연은 1회전의 절반</div>
        <div class="da-grid">${F.map(inp).join('')}</div>
        ${summary}
        <div class="pr-actions">
          <button class="pr-btn" onclick="daCheck()">채점하기</button>
          <button class="pr-btn ghost" onclick="daReveal()">정답 보기</button>
          <button class="pr-btn" onclick="daNext()">다음 문제 →</button>
          <button class="pr-btn ghost" onclick="daExample()">강의 예제</button></div>
      </div>
    </div>
    ${done ? `<div class="pr-answer"><b>풀이</b>${daExplain(S)}</div>` : ''}</div>`;
  daDrawFig();
}

registerPractice({
  id: 'diskaccess', subject: '운영체제', exams: ['기말고사'], icon: '💿', title: '디스크 접근시간 연습',
  desc: '임의 섹터 vs 연속 섹터 접근시간(탐색 + 회전지연 + 전송)을 하드디스크 그림과 함께 연습하세요 — 기본 계산, 비교, 거꾸로 풀기(섹터 수 · 탐색시간 · 회전속도), 1회전 시간 · 초당 회전 수로 주는 문제 (강의 11장 p.9~11)',
  mount: daMount,
  onEnter(e) { if (DA && DA.st && (DA.st.marks || DA.st.revealed)) { e.preventDefault(); daNext(); } },
});
