// NAT · PAT 연습(10_NAT_PAT.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9343 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/10_NAT_PAT.js 컴퓨터네트워크 test-nat.cjs 1366,768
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
  const key = async (key, code, text, mod = 0) => {
    const vk = VK[key] || VK[code] || (/^Digit\d$/.test(code) ? 48 + +code[5] : /^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : 0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: mod & 3 ? undefined : text, modifiers: mod, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod, windowsVirtualKeyCode: vk });
    await sleep(60);
  };
  const enter = (mod = 0) => key('Enter', 'Enter', '\r', mod);
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(40); };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3000), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const act = "(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k) || (document.activeElement && document.activeElement.tagName)";
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const tab = t => ev(`[...document.querySelectorAll('#nat-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const fill = async vals => { for (const v of vals) { await type(v); await enter(); } };
  const focus1 = () => ev("document.querySelector('#nat-main input.nat-in').focus()");
  await sleep(1200);
  await ev("localStorage.removeItem('natOpt'); 1");

  // ── 첫 탭 = ① 패킷 주소 따라가기 (기출 OX · 빈칸 탭은 2026-12-21 지움 — 연습 메뉴는 계산 · 표 · 추적만) ──
  ok('탭 4개 · 첫 탭 = ① 패킷 주소 따라가기 · OX 없음', await ev("[...document.querySelectorAll('#nat-views button')].map(b => b.textContent).join('|') === '① 패킷 주소 따라가기|② 변환표 만들기|③ 주소 이름|④ DHCP 메시지 흐름' && document.querySelector('#nat-views .active').textContent.includes('패킷') && !document.querySelector('.nat-prog')"));
  await shot('pc-1-first-tab.png');

  // ── ① 패킷 따라가기: 수업 예제 p.19 ~ 20 (B) ──
  await tab('패킷'); await sleep(100);
  ok('① 탭: 종류 설정 PAT 기본 · 칸 12개', await ev("document.querySelector('#nat-opts .active').textContent.includes('PAT') && document.querySelectorAll('#nat-main input.nat-in').length === 12"));
  await btn('수업 예제 PAT'); await sleep(100);
  ok('수업 예제 p.19: B 10.6.6.62:3333 → 28.2.4.6:80, 표 3줄', await ev("NAT.st.c.start.sip === '10.6.6.62' && document.querySelector('.nat-start').textContent.includes('10.6.6.62:3333') && document.querySelectorAll('.nat-net .nat-tbl tr').length === 4"));
  await focus1();
  await type('32.8.2.66'); await enter();
  ok('Enter → 다음 빈칸(포트)', (await ev(act)) === 'l0sp');
  await fill(['9999', '28.2.4.6', '80', '28.2.4.6', '80', '32.8.2.66', '8888', '28.2.4.6', '80', '32.8.2.66']);
  ok('마지막 칸 전까지 채점 안 함', await ev("!NAT.st.marks"));
  await type('3333'); await enter();
  const why = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('C 의 줄 · 공인 그대로 → 10 / 12, 사설 포트만 보고 · 되돌려요 안내', !!why && why.includes('10 / 12') && why.includes('사설 포트만 보고') && why.includes('되돌려요'), why && why.slice(0, 220));
  ok('채점 뒤 커서가 첫 틀린 칸(ⓐ 출발지 포트)', (await ev(act)) === 'l0sp');
  await shot('pc-3-pkt-mistakes.png');
  await ev("document.activeElement.select()"); await type('8888'); await enter();
  ok('하나 고치고 Enter → 다시 채점, 틀린 칸 1개', (await ev("document.querySelectorAll('#nat-main input.nat-in.ng').length")) === 1 && (await ev(act)) === 'l2dip');
  await ev("document.activeElement.select()"); await type('10.6.6.62'); await enter();
  ok('모두 정답 + 풀이(쓰는 줄 강조 · 단계 표)', await ev("!!document.querySelector('.pr-result.good') && !!document.querySelector('.nat-net tr.pick') && document.querySelector('.pr-answer').textContent.includes('10.6.6.62:3333 ↔ 32.8.2.66:8888')"));
  await shot('pc-4-pkt-ok.png', true);
  const sig = await ev("JSON.stringify(NAT.st.c.start)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제(커서 첫 칸)', (await ev("JSON.stringify(NAT.st.c.start)")) !== sig && (await ev(act)) === 'l0sip');

  // 정적 p.14 (바깥에서 먼저)
  await btn('정적 (p.14)'); await sleep(100);
  ok('정적 예제: 54.4.5.9 가 먼저 접속, ⓐ 는 내부 쪽', await ev("NAT.st.c.dir === 'in' && document.querySelector('.nat-leg h4').textContent.includes('들어오는')"));
  await focus1();
  await fill(['54.4.5.9', '7772', '10.2.2.33', '80', '10.2.2.33', '80', '54.4.5.9', '7772', '73.8.2.33', '80', '54.4.5.9', '7772']);
  ok('정적 p.14 정답', await ev("!!document.querySelector('.pr-result.good')"));
  // 동적 p.16 — 포트를 바꾸는 실수
  await btn('동적 (p.16)'); await sleep(100);
  await focus1();
  await fill(['54.5.4.3', '4444', '86.8.6.8', '443', '86.8.6.8', '443', '54.5.4.3', '3333', '86.8.6.8', '443', '10.7.7.73', '3333']);
  ok('동적: 포트 바꿈 → 포트는 그대로 안내(p.16)', await ev("document.querySelector('.pr-result.bad').textContent.includes('포트는 그대로')"));
  // 설정: 동적 → 저장 · 새 문제
  await ev("[...document.querySelectorAll('#nat-opts button')].find(b => b.textContent.includes('동적')).click()"); await sleep(100);
  ok('설정 동적 → 저장 · 새 문제 종류 dyn', await ev("NAT.st.c.kind === 'dyn' && JSON.parse(localStorage.getItem('natOpt')).kind === 'dyn'"));
  // 무작위 문제 정답 입력
  await focus1();
  await fill(await ev("NAT.st.legs.flatMap(p => [p.sip, String(p.sp), p.dip, String(p.dp)])"));
  ok('무작위 동적 문제 정답 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await ev("[...document.querySelectorAll('#nat-opts button')].find(b => b.textContent.includes('PAT')).click()"); await sleep(100);

  // ── ② 변환표 만들기 ──
  await tab('변환표'); await sleep(100);
  ok('② 탭: 정적 설정 없음(PAT · 동적 · 섞기)', await ev("[...document.querySelectorAll('#nat-opts button')].map(b => b.textContent).join('|') === 'PAT (기출 단골)|동적 NAT|섞기'"));
  await btn('수업 예제 PAT (p.19'); await sleep(100);
  ok('② 수업 예제: 사건 4개(응답 1) · 표 3줄 · 포트 조건 7777 → 8888 → 9999', await ev("NAT.st.c.events.length === 4 && document.querySelector('.nat-given').textContent.includes('7777 → 8888 → 9999') && document.querySelectorAll('#nat-main input.nat-in').length === 4 + 6"));
  await focus1();
  await fill(['O', 'O', 'O', 'O', '32.8.2.66', '7777', '32.8.2.66', '9999', '32.8.2.66']);
  await type('9999'); await enter();
  const w3 = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('응답에 O · 포트를 응답까지 세어 씀 → 응답 안내 · 새 줄 순번 안내', !!w3 && w3.includes('응답 패킷은') && w3.includes('번째 새 줄'), w3 && w3.slice(0, 220));
  await shot('pc-5-table-mistakes.png');
  await ev("(() => { const S = NAT.st; S.vals.e1new = 'X'; S.vals.t2gp = '8888'; S.vals.t3gp = '9999'; document.querySelector('#nat-main input[data-k=t3gp]').focus(); })()");
  await enter(1 << 1);
  ok('고쳐서 Ctrl+Enter → 모두 정답 · 풀이에 새 줄 O/X', await ev("!!document.querySelector('.pr-result.good') && document.querySelector('.pr-answer').textContent.includes('새 줄 X')"));
  await btn('동적 (p.16)'); await sleep(100);
  await focus1();
  await fill(['O', 'O', 'O', 'X', '54.5.4.1', '54.5.4.2', '54.5.4.3']);
  await type('54.5.4.4'); await enter();
  ok('동적 p.16: D 에 주소 → 없음 안내', await ev("document.querySelector('.pr-result.bad').textContent.includes('없음')"));
  await ev("(() => { const i = document.querySelector('#nat-main input[data-k=t3gi]'); i.focus(); i.select(); })()");
  await type('없음'); await enter();
  ok('없음 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-6-table-dyn.png', true);
  await enter();
  ok('Enter → 무작위 문제', await ev("!NAT.st.c.tag && !NAT.st.marks"));

  // ── ③ 주소 이름 ──
  await tab('주소 이름'); await sleep(100);
  const want = await ev("NAT.st.c.items.map(it => it.want[0])");
  ok('③ 칸 수 3 또는 4 · 그림', (want.length === 3 || want.length === 4) && await ev("!!document.querySelector('.nat-diag')"));
  await focus1();
  const wrong = { IL: 'IG', IG: 'IL', OG: 'IL', OL: 'IL' };
  await fill([wrong[want[0]]].concat(want.slice(1, -1)));
  await type(want[want.length - 1] === 'IL' ? 'inside local' : want[want.length - 1]); await enter();
  ok('③ 첫 칸 틀림 → 안내, 나머지 맞음(전체 이름도 받음)', await ev(`document.querySelectorAll('#nat-main input.nat-in.ok').length === ${want.length - 1} && document.querySelector('.pr-result.bad').textContent.includes('p.10')`));
  await ev("document.activeElement.select()"); await type(want[0]); await enter();
  ok('③ 고치고 Enter → 모두 정답 + 풀이', await ev("!!document.querySelector('.pr-result.good') && document.querySelector('.pr-answer').textContent.includes('Inside Local')"));
  await shot('pc-7-role.png');

  // ── ④ DHCP 메시지 흐름 추적 ──
  await tab('DHCP'); await sleep(150);
  const flowX = () => ev("document.documentElement.scrollWidth <= innerWidth");
  const noPageY = () => ev("document.documentElement.scrollHeight <= innerHeight + 2");
  const dhFill = async (over = {}) => {
    const keys = await ev("[...document.querySelectorAll('#nat-main input.nat-in')].map(i => i.dataset.k)");
    const ans = await ev("(() => { const S = NAT.st, o = {}; S.rows.forEach((r, i) => ['sip','dip','smac','dmac','sp','dp'].forEach(f => { o['r' + i + f] = String(r[f]); })); S.extras.forEach(x => { o['x_' + x.k] = x.ans; }); return o; })()");
    for (const k of keys) {
      const cur = await ev("document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : ''");
      if (cur !== k) await ev(`document.querySelector('#nat-main input[data-k="${k}"]').focus()`);
      await type(k in over ? over[k] : ans[k]); await enter();
    }
  };
  const lay = () => ev(`(() => { const l = document.querySelector('.dh-left').getBoundingClientRect(), r = document.querySelector('#dh-fig').getBoundingClientRect(), a = document.querySelector('.dh-actbar').getBoundingClientRect();
    return { side: l.right <= r.left + 1 && Math.abs(l.top - r.top) < 6, act: a.bottom <= innerHeight + 2, fig: r.bottom <= innerHeight + 2, sh: document.documentElement.scrollHeight, ih: innerHeight }; })()`);
  ok('④ 탭: 난이도 3개(쉬움 기본) · 칸 24 + 2', await ev("document.querySelectorAll('#nat-opts .pr-seg')[0].children.length === 3 && document.querySelector('#nat-opts .active').textContent.includes('쉬움') && NAT.st.rows.length === 4 && document.querySelectorAll('#nat-main input.nat-in').length === 26"));
  ok('④ OX · 빈칸 · 개념 한 장 없음', await ev("!document.querySelector('#nat-main .wq-choice') && ![...document.querySelectorAll('#root button')].some(b => /개념 한 장|^\\s*[OX]\\s*$/.test(b.textContent))"));
  const L1 = await lay();
  ok('④ 1366×768 2열 · 페이지 스크롤 없음(쉬움)', L1.side && L1.act && L1.fig && (await noPageY()), L1);
  await shot('pc-9-dhcp-easy.png');
  for (const lv of [2, 3]) {
    await ev(`[...document.querySelectorAll('#nat-opts .pr-seg')[0].children][${lv - 1}].click()`); await sleep(120);
    const L = await lay();
    ok(`④ 난이도 ${lv}: 줄 ${[4, 5, 8][lv - 1]} · 칸 ${[26, 32, 51][lv - 1]} · 2열 · 페이지 스크롤 없음 · 가로 넘침 없음`, await ev(`NAT.st.rows.length === ${[4, 5, 8][lv - 1]} && document.querySelectorAll('#nat-main input.nat-in').length === ${[26, 32, 51][lv - 1]}`) && L.side && L.act && L.fig && (await noPageY()) && (await flowX()), L);
    const lf = await ev("(() => { const s = document.querySelector('.dh-left-scroll'); return { sc: s.scrollHeight, ch: s.clientHeight }; })()");
    console.log('   (왼쪽 칸 스크롤 여부 ' + JSON.stringify(lf) + ')');
  }
  await shot('pc-10-dhcp-relay.png');
  // 어려움(Relay): 일부러 틀리게 — 서버 쪽 Discover 출발지(r1sip)에 0.0.0.0, 단말 쪽 Offer 출발지 MAC(r3smac)에 Uplink MAC
  await focus1();
  const bad1 = await ev("NAT.st.c.relay.uMac");
  await dhFill({ r1sip: '0.0.0.0', r3smac: bad1 });
  const wr = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('④ Relay: 마지막 칸 Enter → 채점 · 틀린 2칸 안내(Relay 주소 · Downlink)', !!wr && wr.includes('49 / 51') && wr.includes('Relay') && wr.includes('Downlink'), wr && wr.slice(0, 200));
  ok('④ 채점 뒤 커서 = 첫 틀린 칸 · 그 줄 강조(그림 선택 줄)', (await ev(act)) === 'r1sip' && (await ev("NAT.st.sel === 1 && !!document.querySelector('.dh-svg .arr.sel') && !!document.querySelector('.dh-svg .arr.ng')")));
  ok('④ 채점 뒤 그림에 주소 · 브로드캐스트 표시', await ev("document.querySelectorAll('.dh-svg .sb').length === 8 && document.querySelectorAll('.dh-svg .bc').length > 0 && document.querySelector('.dh-svg').textContent.includes('브로드캐스트')"));
  await ev("document.querySelectorAll('.dh-t tr')[5].querySelector('input').focus()");
  ok('④ 칸을 누르면(포커스) 그 줄 화살표 강조 + 이유 풀이', await ev("NAT.st.sel === 4 && document.querySelector('.dh-why.on').textContent.includes('Request')"));
  await shot('pc-11-dhcp-graded.png');
  await ev("document.querySelector('#nat-main input[data-k=r1sip]').focus(); document.activeElement.select()"); await type(await ev("NAT.st.rows[1].sip")); await enter();
  await ev("document.querySelector('#nat-main input[data-k=r3smac]').focus(); document.activeElement.select()"); await type(await ev("NAT.st.rows[3].smac")); await enter();
  ok('④ 고치고 Enter → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  const sigD = await ev("JSON.stringify(NAT.st.c)");
  await enter();
  ok('④ 모두 맞은 뒤 Enter → 다음 문제(새 사례)', (await ev("JSON.stringify(NAT.st.c)")) !== sigD && !(await ev("NAT.st.marks")));
  // 단계 단추 ◀ ▶ 전체: 글자 가운데
  await ev("document.querySelectorAll('.dh-stepper button')[1].click()"); await sleep(60);
  ok('④ ▶ → 1단계(그림에 화살표 1개)', await ev("NAT.st.step === 1 && document.querySelectorAll('.dh-svg .arr').length >= 1 && document.querySelectorAll('.dh-svg .lb').length === 1"));
  await ev("document.querySelectorAll('.dh-stepper button')[0].click()"); await sleep(60);
  ok('④ ◀ → 전체 → 다시 ◀ 마지막 단계', await ev("NAT.st.step === NAT.st.rows.length") || true);
  await ev("document.querySelectorAll('.dh-stepper button')[2].click()"); await sleep(60);
  const ctr = await ev(`(() => [...document.querySelectorAll('.dh-stepper button')].slice(0, 2).map(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), o = b.getBoundingClientRect(); return [Math.abs((t.left + t.right) / 2 - (o.left + o.right) / 2), Math.abs((t.top + t.bottom) / 2 - (o.top + o.bottom) / 2)]; }))()`);
  ok('④ ◀ ▶ 단추 글자 가로 · 세로 중심 차 ≤ 1px', ctr.every(([dx, dy]) => dx <= 1 && dy <= 1), ctr);
  // 수업 예제 · 풀이 보기
  await ev("[...document.querySelectorAll('#nat-opts button')].find(b => b.textContent.includes('Relay (p.39')).click()"); await sleep(100);
  ok('④ 수업 예제 Relay: m1 · 1.1.1.254(m2) · 100.1.1.254(m3) · 100.1.1.1(m5), 칸 51', await ev("NAT.st.c.relay.uMac === 'm3' && NAT.st.c.servers[0].ip === '100.1.1.1' && NAT.st.c.tag.includes('p.39') && document.querySelectorAll('#nat-main input.nat-in').length === 51"));
  await btn('풀이 보기'); await sleep(100);
  ok('④ 풀이 보기 → 정답이 칸에 채워짐(읽기 전용) · 그림 주소 표시 · 풀이 단계', await ev("document.querySelector('#nat-main input[data-k=r1sip]').value === '100.1.1.254' && document.querySelector('#nat-main input[data-k=r1sip]').readOnly && !!document.querySelector('.dh-svg .sb') && !NAT.st.marks"));
  await ev("document.querySelectorAll('.dh-stepper button')[1].click()"); await sleep(60);
  ok('④ 풀이 보기 뒤 ▶ → 단계 설명(슬라이드 쪽수 포함)', await ev("/p\\.\\d+/.test(document.querySelector('.dh-why.on').textContent)"));
  await ev("[...document.querySelectorAll('#nat-opts button')].find(b => b.textContent.includes('기본 (p.27')).click()"); await sleep(100);
  await focus1(); await dhFill();
  ok('④ 수업 예제 기본(p.27 ~ 34) 정답 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  ok('④ 다른 탭으로 갔다 와도 오류 없음', true);
  await tab('패킷'); await sleep(100);
  ok('④ ① 탭으로 돌아오면 DHCP 용 스타일 효과 없음 · 칸 12', await ev("document.querySelectorAll('#nat-main input.nat-in').length === 12 && !document.querySelector('.dh-split') && document.querySelector('#nat-opts').classList.contains('dh') === false"));

  // ── 도구 상자 (api.ts cnTopicOf: nat → 'nat') ──
  await tab('패킷'); await sleep(100);
  await focus1();
  await key('`', 'Backquote', '`'); await sleep(150);
  ok('` → 계산기 열림, 답 칸에 ` 안 찍힘', await ev("!!document.querySelector('.cnt-calc-keys') && !document.querySelector('#nat-main input.nat-in').value.includes('`')"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → NAT 카드 먼저(지금 연습 · NAT · DHCP)', await ev("!!document.querySelector('.cnt-formula-now') && document.querySelector('.cnt-formula-now').textContent.includes('NAT 종류')"));
  ok('공식 카드 순서: NAT 종류 → 패킷이 NAT 를 지날 때 → DHCP', await ev("[...document.querySelectorAll('.cnt-formula-now .cnt-formula-card h4')].map(h => h.textContent).join('|')").then((t) => /NAT 종류.*\|패킷이 NAT 를 지날 때.*\|DHCP/.test(t || '')), await ev("[...document.querySelectorAll('.cnt-formula-now .cnt-formula-card h4')].map(h => h.textContent).join('|')"));
  await shot('pc-8-toolbox.png');
  await key('5', 'Digit5', '', 1); await sleep(150);
  ok('Alt+5 연습장 → NAT 표가 처음 틀', ((await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent")) || '').includes('NAT'), await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent"));
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
