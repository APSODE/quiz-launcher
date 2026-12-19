// 라우팅 개편 시안 (2차 수정) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키 · 포인터 · 레이아웃 검사
// 사용: check/ui/run-ui.sh test-rt.cjs 1366,768 · 휴대폰은 test-phone-rt.cjs
const port = process.argv[2]; const fs = require('fs');
let fail = 0;
const ok = (name, v, info) => { console.log((v ? '통과' : '실패') + ' · ' + name + (v || info === undefined ? '' : ' · ' + JSON.stringify(info))); if (!v) fail++; };
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); if (r.exceptionDetails) console.log('식 오류:', e, r.exceptionDetails.exception && r.exceptionDetails.exception.description); return r.result && r.result.value; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const VK = { Enter: 13, Escape: 27, Tab: 9, Backquote: 192, Backspace: 8 };
  const key = async (k, code, text, mod = 0) => {
    const vk = VK[k] || VK[code] || (/^Digit\d$/.test(code) ? 48 + +code[5] : /^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : 0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, text: mod & 3 ? undefined : text, modifiers: mod, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, modifiers: mod, windowsVirtualKeyCode: vk });
    await sleep(60);
  };
  const enter = (mod = 0) => key('Enter', 'Enter', '\r', mod);
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(35); };
  const drag = async (x1, y1, x2, y2) => {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', clickCount: 1, buttons: 1 });
    await sleep(30);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round((x1 + x2) / 2), y: Math.round((y1 + y2) / 2), button: 'left', buttons: 1 });
    await sleep(30);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x2, y: y2, button: 'left', buttons: 1 });
    await sleep(30);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', clickCount: 1, buttons: 0 });
    await sleep(60);
  };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3000), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const PHONE = !!process.env.PHONE || process.argv[3] === 'phone';
  const P = PHONE ? 'm-' : 'pc-';
  if (PHONE) { await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(1800); }
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => !b.hidden && b.offsetParent !== null && b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const res = () => ev("(document.querySelector('#rt-main .pr-result') || {}).textContent || ''");
  const noX = () => ev("document.documentElement.scrollWidth <= innerWidth + 1");
  const noY = () => ev("document.documentElement.scrollHeight <= innerHeight + 2");
  const dims = () => ev("[document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight, innerHeight]");

  await sleep(900);
  await ev("localStorage.removeItem('rtOpt'); rtMount(document.getElementById('root')); 1");
  await sleep(150);

  // ── 1. 초기 진입: 무작위 기본 · 2열(PC) / 1열+접기(모바일) · 스크롤 0 ──
  ok('기본 모드 = 무작위 연습', await ev("RT.opt.src === 'gen' && document.querySelector('#rt-main h3').textContent.includes('무작위')"), await ev("document.querySelector('#rt-main h3').textContent"));
  ok('인라인 개념 카드(.rt-concept) 제거됨', await ev("!document.querySelector('.rt-concept')"));
  ok('상단 개념 한 장 토글 버튼 있음', await ev("!!document.getElementById('rt-cbtn') && document.getElementById('rt-cbtn').getAttribute('aria-expanded') === 'false'"));
  ok('가로 넘침 없음(초기)', await noX(), await dims());
  if (!PHONE) {
    const rects = await ev("(() => { const l = document.querySelector('.rt-left').getBoundingClientRect(), r = document.querySelector('.rt-right').getBoundingClientRect(), s = document.querySelector('#rt-fig .rt-svg'); const vb = s.getAttribute('viewBox').split(' ').map(Number), sr = s.getBoundingClientRect(); return { lx: l.left, lr: l.right, lw: l.width, lt: l.top, rx: r.left, rr: r.right, rw: r.width, rt: r.top, rb: r.bottom, vbW: vb[2], vbH: vb[3], sw: sr.width, sh: sr.height, sb: sr.bottom }; })()");
    ok('PC 2열 배치(왼쪽 답안 · 오른쪽 그림)', rects.lr <= rects.rx + 2 && Math.abs(rects.lt - rects.rt) < 8, rects);
    ok('PC 무작위 그림 비율 균형(왜곡 없이 한눈에 들어옴)', rects.vbW / rects.vbH <= 2.2 && rects.sh >= 240 && rects.sb <= rects.rb + 4, rects);
    ok('PC 1366x768 페이지 세로 스크롤 없음(초기)', await noY(), await dims());
    await ev("rtFigModalOpen(); 1"); await sleep(80);
    const mw = await ev("(() => { const m = document.getElementById('rt-fmod'), s = document.querySelector('#rt-fmod-body .rt-svg'); const sr = s ? s.getBoundingClientRect() : null; return { open: !m.hidden, sw: sr ? sr.width : 0, sh: sr ? sr.height : 0 }; })()");
    ok('그림 크게 보기 모달 열림(비율 유지 확대)', mw.open && mw.sh >= 480 && mw.sw >= 420, mw);
    await key('Escape'); await sleep(80);
    ok('그림 크게 보기 모달 Esc 로 닫힘', await ev("document.getElementById('rt-fmod').hidden === true"));
  } else {
    const rects = await ev("(() => { const l = document.querySelector('.rt-left').getBoundingClientRect(), r = document.querySelector('.rt-right').getBoundingClientRect(); return { lt: l.top, rb: r.bottom }; })()");
    ok('모바일 1열 세로 배치(그림 위 · 답안 아래)', rects.rb <= rects.lt + 20, rects);
    ok('모바일 그림 접기 버튼 보임', await ev("!!document.querySelector('.rt-figfold') && document.querySelector('.rt-figfold').offsetHeight > 0"));
    await ev("document.querySelector('.rt-figfold').click(); 1"); await sleep(60);
    ok('모바일 그림 접기 동작', await ev("document.querySelector('.rt-figwrap').classList.contains('folded') && document.querySelector('.rt-figwrap').offsetHeight === 0"));
    await ev("document.querySelector('.rt-figfold').click(); 1"); await sleep(60);
    ok('모바일 그림 다시 펼치기 동작', await ev("!document.querySelector('.rt-figwrap').classList.contains('folded') && document.querySelector('.rt-figwrap').offsetHeight > 40"));
  }
  await shot(P + '1-init.png');

  // 정답 채우기 헬퍼
  const answers = (alt) => ev(`(() => {
    const S = RT.st, sol = S.sol, cols = rtAsCols(S), out = [];
    const rows = S.typed ? sol.ask.filter(r => r.req) : sol.ask;
    for (let i = 0; i < (S.typed ? S.nRows : rows.length); i++) { const r = rows[i]; cols.forEach(c => { if (!r || (!S.typed && !r.req)) { out.push(''); return; } const a = r.alts[${alt ? 'r.alts.length - 1' : '0'}];
      out.push(c === 'net' ? r.cidr.split('/')[0] : c === 'mask' ? '/' + r.n : c === 'cost' ? (r.costOpen ? '' : String(r.cost)) : c === 'nh' ? (r.nhOpen ? '' : a.nh) : (r.ifOpen ? '' : a.ifc)); }); }
    if (sol.ebgp) sol.ebgp.nets.forEach(n => out.push(n, sol.ebgp.nh, sol.ebgp.path));
    if (sol.header) out.push(sol.header.sIp, sol.header.sMac, sol.header.dIp, sol.header.dMac);
    return out; })()`);
  const fillAll = async vals => {
    await ev("document.querySelector('#rt-main input.rt-in').focus(); 1");
    for (const v of vals) { if (v) await type(v); await enter(); }
  };

  // ── 2. 무작위 문제 풀기 → 채점 → 풀이 단계 → 다음 문제 새 문제 생성 ──
  const firstSig = await ev("RT.st.sol.ask.map(r => r.cidr).join(',') + '@' + RT.st.sc.nodes[RT.st.sc.target].id");
  let a = await answers();
  await fillAll(a);
  ok('무작위 문제 Enter 흐름 → 모두 정답', (await res()).includes('모두 정답'), await res());
  await btn('풀이 단계'); await sleep(100);
  const t0 = await ev("document.querySelector('#rt-steps .t').textContent");
  await btn('다음 ▶'); await btn('다음 ▶'); await sleep(100);
  const t1 = await ev("document.querySelector('#rt-steps .t').textContent");
  ok('풀이 단계 넘기기 + .pr-answer 유지', t0 !== t1 && await ev("!!document.querySelector('#rt-steps .pr-answer')"), [t0, t1]);
  if (!PHONE) ok('PC 채점·풀이 뒤에도 세로 스크롤 없음', await noY(), await dims());
  await shot(P + '2-gen-graded.png');

  // 다음 문제 → 즉시 새 무작위 문제
  let changed = false;
  for (let k = 0; k < 3; k++) {
    await btn('다음 문제'); await sleep(100);
    const sig2 = await ev("RT.st.sol.ask.map(r => r.cidr).join(',') + '@' + RT.st.sc.nodes[RT.st.sc.target].id");
    if (sig2 !== firstSig) { changed = true; break; }
  }
  ok('다음 문제 → 새 무작위 문제 생성', changed && await ev("!RT.st.marks"));

  // 세부 조건 팝오버 열기/닫기 (PC 세로 스크롤 변화 없음)
  await btn('세부 조건'); await sleep(80);
  ok('세부 조건 패널 열림', await ev("!document.getElementById('rt-cfgbox').hidden"));
  if (!PHONE) ok('세부 조건 열어도 PC 세로 스크롤 없음', await noY(), await dims());
  await key('Escape', 'Escape', ''); await sleep(60);
  ok('Esc 로 세부 조건 닫힘', await ev("document.getElementById('rt-cfgbox').hidden"));

  // ── 3. 떠 있는 "개념 한 장" 창 (.cnt-win 규격) ──
  await ev("document.getElementById('rt-cbtn').click(); 1"); await sleep(120);
  ok('개념 한 장 창 열림 + aria-expanded=true', await ev("!document.getElementById('rt-cwin').hidden && document.getElementById('rt-cbtn').classList.contains('on') && document.getElementById('rt-cbtn').getAttribute('aria-expanded') === 'true'"));
  ok('개념 창: 지금 탭(다른 AS 표) 카드 5장 먼저 표시', await ev("document.querySelectorAll('#rt-cbody .rt-card').length === 5 && document.querySelector('#rt-cbody .rt-card h5').textContent.includes('/27')"), await ev("document.querySelector('#rt-cbody .rt-card h5') && document.querySelector('#rt-cbody .rt-card h5').textContent"));
  if (!PHONE) {
    const b0 = await ev("(() => { const r = document.getElementById('rt-cwin').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })()");
    ok('개념 창 기본 크기 ~440x500', b0.w >= 400 && b0.h >= 460, b0);
    // 드래그 이동
    const hd = await ev("(() => { const r = document.getElementById('rt-chd').getBoundingClientRect(); return { x: Math.round(r.left + 80), y: Math.round(r.top + 16) }; })()");
    await drag(hd.x, hd.y, hd.x - 160, hd.y + 40);
    const b1 = await ev("(() => { const r = document.getElementById('rt-cwin').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })()");
    ok('개념 창 헤더 드래그 이동 + localStorage 저장', b1.x < b0.x - 50 && await ev("!!JSON.parse(localStorage.getItem('rtOpt')).cwin"), [b0, b1]);
    // 크기 조절
    const rz = await ev("(() => { const r = document.getElementById('rt-cresize').getBoundingClientRect(); return { x: Math.round(r.left + 9), y: Math.round(r.top + 9) }; })()");
    await drag(rz.x, rz.y, rz.x - 60, rz.y - 50);
    const b2 = await ev("(() => { const r = document.getElementById('rt-cwin').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })()");
    ok('개념 창 우측 하단 리사이즈', b2.w < b1.w - 20 && b2.h < b1.h - 20, [b1, b2]);
    // 키 격리: 창 안 버튼에서 Enter 쳐도 문제 채점이 실행되지 않음
    await ev("document.querySelector('#rt-cchips button').focus(); 1");
    await enter();
    ok('개념 창 키 격리(Enter 가 문제 채점으로 새지 않음)', await ev("!RT.st.marks"));
    await shot(P + '3-concept-win.png');
    // Esc 로 닫기
    await key('Escape', 'Escape', ''); await sleep(80);
    ok('개념 창 Esc 로 닫힘', await ev("document.getElementById('rt-cwin').hidden && document.getElementById('rt-cbtn').getAttribute('aria-expanded') === 'false'"));
  } else {
    const sh = await ev("(() => { const r = document.getElementById('rt-cwin').getBoundingClientRect(), g = document.querySelector('.rt-cgrab').getBoundingClientRect(); return { w: Math.round(r.width), b: Math.round(r.bottom), ih: innerHeight, iw: innerWidth, gh: Math.round(g.height) }; })()");
    ok('모바일 개념 창 = 아래 시트 + 잡기 막대', Math.abs(sh.w - sh.iw) <= 2 && Math.abs(sh.b - sh.ih) <= 2 && sh.gh >= 3, sh);
    await shot(P + '3-concept-sheet.png');
    await ev("document.getElementById('rt-cback').click(); 1"); await sleep(80);
    ok('모바일 배경 클릭 시 개념 시트 닫힘', await ev("document.getElementById('rt-cwin').hidden"));
  }

  // ── 4. 보조 모드: 기출·예제 그대로 (2025 · 2018 · p.83 · p.95) ──
  await btn('기출·예제 그대로'); await sleep(100);
  await btn('③ 기출 6종'); await sleep(80); await btn('2025'); await sleep(120);
  ok('보조 모드 2025 기출: LOCAL_PREF 3개', (await ev("document.querySelector('.rt-conds').textContent")).split('LOCAL_PREF').length - 1 === 3);
  a = await answers();
  const i160 = await ev("RT.st.sol.ask.findIndex(r => r.cidr === '202.31.20.160/27')");
  a[i160 * 2] = '4'; a[a.length - 3] = '66';
  await fillAll(a);
  const r25 = await res();
  ok('2025 기출 틀린 칸 2개만 틀림', /(\d+) \/ (\d+)/.test(r25) && (() => { const m = r25.match(/(\d+) \/ (\d+)/); return +m[2] - +m[1] === 2; })(), r25);
  await ev("document.querySelectorAll('#rt-main input.rt-in.ng')[0].focus(); 1"); await sleep(100);
  const why = await ev("document.querySelector('#rt-why.pr-answer.on') ? document.querySelector('#rt-why').textContent : ''");
  ok('틀린 칸 클릭 → 오른쪽 그림 강조 + .pr-answer 설명(5 + 5 = 10)', why.includes('5 + 5') && why.includes('10') && await ev("document.querySelectorAll('#rt-fig .rt-lk.path').length >= 1"), why);
  await shot(P + '4-y2025-why.png');

  await btn('2018'); await sleep(120);
  a = await answers(true);
  await fillAll(a);
  ok('2018 같은 비용 다른 길 → 모두 정답', (await res()).includes('모두 정답'), await res());

  await btn('① p.83'); await sleep(100);
  ok('① p.83 eBGP 입력칸 있음', await ev("!!document.querySelector('#rt-main input[oninput*=\"e0_net\"]')"));
  await btn('② p.93'); await sleep(100);
  ok('② p.95 라우터 8개', await ev("document.querySelectorAll('#rt-fig circle.rt-rt').length === 8"));
  await btn('인터페이스'); await btn('비용·LP');
  ok('그림 보조 켜기', await ev("document.querySelectorAll('#rt-fig .rt-ifb').length > 4 && document.querySelectorAll('#rt-fig .rt-cchip').length > 3"));
  await btn('무작위 연습'); await sleep(100);

  // ── 5. RIP 갱신 (무작위 기본 + 기출 그대로 보조 + 개념 창 탭 연동) ──
  await ev("[...document.querySelectorAll('#rt-views button')].find(b => b.textContent.includes('RIP')).click(); 1"); await sleep(120);
  ok('RIP 기본 = 무작위', await ev("RT.opt.ripSrc === 'gen' && document.querySelector('#rt-main h3').textContent.includes('RIP')"));
  if (!PHONE) ok('RIP PC 세로 스크롤 없음', await noY(), await dims());
  // 개념 창 열어서 탭 연동 확인 (RIP 카드가 맨 위에!)
  await ev("document.getElementById('rt-cbtn').click(); 1"); await sleep(80);
  ok('개념 창 탭 연동: RIP 카드가 맨 위', await ev("document.querySelector('#rt-cbody .rt-card h5').textContent.includes('RIP')"), await ev("document.querySelector('#rt-cbody .rt-card h5').textContent"));
  await ev("rtConceptClose(); 1"); await sleep(60);

  // 보조 모드: p.16(2024-3) 그대로
  await btn('p.16(2024-3) 그대로'); await sleep(100);
  await ev("document.querySelector('#rt-main input.rt-in').focus(); 1");
  for (const v of ['2', 'A', '3', 'B', '4', 'B', '6', 'C', '6', 'B']) { await type(v); await enter(); }
  ok('RIP p.16 Net3=4 → 9 / 10', (await res()).includes('9 / 10'), await res());
  await btn('한 줄씩'); await btn('다음 ▶'); await btn('다음 ▶'); await sleep(80);
  ok('RIP 한 줄씩 + 흐름도 칠함', (await ev("document.querySelector('#rt-rsteps .t').textContent")).includes('같은 Next Hop') && await ev("document.querySelectorAll('#rt-rsteps .rt-fb.on').length >= 3"));
  await shot(P + '5-rip-step.png');

  // RIPv1 2019 그대로
  await btn('RIPv1 실주소'); await sleep(80);
  await btn('2019-3 그대로'); await sleep(80);
  await ev("document.querySelector('#rt-main input.rt-in').focus(); 1");
  for (const v of ['255.255.255.0', '2', '160.1.1.1', 'S0', '255.0.0.0', '6', '160.2.2.2', 'S1', '255.255.255.0', '6', '160.3.3.3', 'S2', '255.255.255.0', '7', '160.2.2.2', 'S1', '255.255.0.0', '4', '160.2.2.2', 'S1']) { await type(v); await enter(); }
  ok('RIPv1 2019 그대로 → 모두 정답', (await res()).includes('모두 정답'), await res());

  // ── 6. OSPF (비용 · 경로 비교 · Dijkstra) ──
  await ev("[...document.querySelectorAll('#rt-views button')].find(b => b.textContent.includes('OSPF')).click(); 1"); await sleep(100);
  if (!PHONE) ok('OSPF 비용 PC 세로 스크롤 없음', await noY(), await dims());
  await ev("document.querySelector('#rt-main input.rt-in').focus(); 1");
  const ans = await ev("RT.st.item.ans"); await type(ans); await enter();
  ok('OSPF 비용 Enter 채점 → 정답', (await res()).includes('정답'), await res());

  await btn('경로 비교'); await sleep(100);
  if (!PHONE) ok('OSPF 경로 비교 PC 세로 스크롤 없음', await noY(), await dims());

  await btn('Dijkstra'); await sleep(100);
  await btn('단계 넘기기'); await btn('다음 ▶'); await btn('다음 ▶'); await sleep(80);
  ok('Dijkstra 단계: 확정 노드 칠함', await ev("document.querySelectorAll('#rt-main circle.rt-rt.done').length >= 2"));
  if (!PHONE) ok('OSPF Dijkstra PC 세로 스크롤 없음', await noY(), await dims());
  await shot(P + '6-ospf-dijk.png');

  // ── 7. 포워딩 판정 & 실전 세트 ──
  await ev("[...document.querySelectorAll('#rt-views button')].find(b => b.textContent.includes('포워딩')).click(); 1"); await sleep(100);
  await key('1', 'Digit1', '1'); await sleep(80);
  ok('포워딩: 숫자 키 선택 + .pr-answer', await ev("RT.st.done === true && !!document.querySelector('#rt-main .pr-answer')"));
  if (!PHONE) ok('포워딩 PC 세로 스크롤 없음', await noY(), await dims());
  ok('가로 넘침 없음(포워딩)', await noX(), await dims());
  await shot(P + '7-fwd.png');

  await ev("[...document.querySelectorAll('#rt-views button')].find(b => b.textContent.includes('실전')).click(); 1"); await sleep(100);
  ok('실전 세트에 OX 단추 없음', await ev("![...document.querySelectorAll('#rt-main button')].some(b => /^\\s*[OX]\\s*$/.test(b.textContent))"));
  if (!PHONE) ok('실전 세트 PC 세로 스크롤 없음', await noY(), await dims());
  ok('가로 넘침 없음(실전)', await noX(), await dims());
  if (!PHONE) await shot(P + '8-exam.png');

  console.log(fail ? `실패 ${fail}건` : '모두 통과');
  process.exit(fail ? 1 : 0);
})();
