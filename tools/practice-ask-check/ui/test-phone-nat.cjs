// NAT · PAT 연습(10_NAT_PAT.js) — 휴대폰 390×844 화면 검사 (가로 넘침 · 탭마다 스크린샷 · 칸 Enter 흐름 · 도구 시트)
// 사용: UI_PORT=9343 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/10_NAT_PAT.js 컴퓨터네트워크 test-phone-nat.cjs 390,844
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
  const enter = async () => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(60); };
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(30); };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 2600), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const tab = t => ev(`[...document.querySelectorAll('#nat-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const btn = t => ev(`[...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const noOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#nat-main .pr-tablewrap')].every(w => w.scrollWidth <= w.clientWidth + 1) && [...document.querySelectorAll('#nat-main input')].every(i => i.getBoundingClientRect().right <= innerWidth)";
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(2000);
  await ev("localStorage.removeItem('natOpt'); 1");

  // 첫 탭 = ① 패킷 주소 따라가기 (기출 OX · 빈칸 탭은 2026-12-21 지움 — 연습 메뉴는 계산 · 표 · 추적만)
  ok('휴대폰: 첫 탭 = 패킷 주소 따라가기 · 탭 4개 · OX 없음 · 가로 넘침 없음', await ev("document.querySelector('#nat-views .active').textContent.includes('패킷') && document.querySelectorAll('#nat-views button').length === 4 && !document.querySelector('.nat-prog')") && await ev(noOverflow), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  await shot('m-1-first-tab.png');

  // ① 수업 예제 PAT 를 Enter 로 끝까지
  await tab('패킷'); await sleep(100);
  await btn('수업 예제 PAT'); await sleep(100);
  ok('① 휴대폰: 가로 넘침 없음(표 · 칸 화면 안)', await ev(noOverflow), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  ok('① 입력 칸 높이 ≥ 36px (손가락)', await ev("document.querySelector('#nat-main input.nat-in').getBoundingClientRect().height >= 36"));
  await ev("document.querySelector('#nat-main input.nat-in').focus()");
  for (const v of ['32.8.2.66', '8888', '28.2.4.6', '80', '28.2.4.6', '80', '32.8.2.66', '8888', '28.2.4.6', '80', '10.6.6.62', '3333']) { await type(v); await enter(); }
  ok('① Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-2-pkt.png', true);
  await btn('수업 예제 PAT'); await sleep(100);
  await ev("document.querySelector('#nat-main input.nat-in').focus()");
  for (const v of ['10.6.6.62', '3333', '28.2.4.6', '80', '28.2.4.6', '80', '32.8.2.66', '8888', '28.2.4.6', '80', '32.8.2.66', '8888']) { await type(v); await enter(); }
  ok('① 틀린 칸 안내가 화면 안에 보임', await ev("(() => { const r = document.querySelector('.pr-result.bad').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()"));
  await shot('m-3-pkt-mistakes.png');

  // ② 변환표
  await tab('변환표'); await sleep(100);
  await btn('수업 예제 PAT (p.19'); await sleep(100);
  ok('② 휴대폰: 가로 넘침 없음', await ev(noOverflow), await ev("[document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('#nat-main .pr-tablewrap')].map(w => [w.scrollWidth, w.clientWidth])]"));
  await ev("document.querySelector('#nat-main input.nat-in').focus()");
  for (const v of ['O', 'X', 'O', 'O', '32.8.2.66', '7777', '32.8.2.66', '8888', '32.8.2.66', '9999']) { await type(v); await enter(); }
  ok('② 수업 예제 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-4-table.png', true);

  // ③ 주소 이름
  await tab('주소 이름'); await sleep(100);
  ok('③ 휴대폰: 가로 넘침 없음 · 그림 줄바꿈', await ev(noOverflow + " && [...document.querySelectorAll('.nat-diag span')].every(s => s.getBoundingClientRect().right <= innerWidth)"));
  await shot('m-5-role.png');

  // ④ DHCP — 휴대폰 (그림 위 · 접기 · 칸 2열 · Enter 흐름)
  await tab('DHCP'); await sleep(150);
  const dhNoOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#nat-main input')].every(i => i.getBoundingClientRect().right <= innerWidth + 1) && [...document.querySelectorAll('#nat-main .dh-card *')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)";
  for (const lv of [1, 2, 3]) {
    await ev(`[...document.querySelectorAll('#nat-opts .pr-seg')[0].children][${lv - 1}].click()`); await sleep(120);
    ok(`④ 휴대폰 난이도 ${lv}: 가로 넘침 없음 · 그림이 칸 위 · 칸 높이 ≥ 34px`, await ev(dhNoOverflow) && await ev("document.querySelector('#dh-fig').getBoundingClientRect().top < document.querySelector('.dh-t').getBoundingClientRect().top && document.querySelector('#nat-main input.nat-in').getBoundingClientRect().height >= 34"), await ev("[...document.querySelectorAll('#nat-main .dh-card *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map(e => e.className + '|' + e.tagName + '|' + Math.round(e.getBoundingClientRect().right))"));
  }
  await ev("document.querySelector('.dh-fig-toggle').click()"); await sleep(80);
  ok('④ 휴대폰: 그림 접기 단추 → 그림 몸통 숨김', await ev("document.querySelector('.dh-fig-body').hidden === true && getComputedStyle(document.querySelector('.dh-fig-body')).display === 'none'"));
  await ev("document.querySelector('.dh-fig-toggle').click()"); await sleep(80);
  await ev("document.querySelector('#nat-main input.nat-in').focus()");
  const dans = await ev("(() => { const S = NAT.st, a = []; S.rows.forEach(r => ['sip','dip','smac','dmac','sp','dp'].forEach(f => a.push(String(r[f])))); S.extras.forEach(x => a.push(x.ans)); return a; })()");
  for (const v of dans) { await type(v); await enter(); }
  ok('④ 휴대폰: Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-7-dhcp.png', true);
  const sctr = await ev(`(() => [...document.querySelectorAll('.dh-stepper button')].slice(0, 2).map(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), o = b.getBoundingClientRect(); return [Math.abs((t.left + t.right) / 2 - (o.left + o.right) / 2), Math.abs((t.top + t.bottom) / 2 - (o.top + o.bottom) / 2)]; }))()`);
  ok('④ 휴대폰: ◀ ▶ 글자 가운데(≤1px)', sctr.every(([a, b]) => a <= 1 && b <= 1), sctr);

  // 도구 시트
  await tab('패킷'); await sleep(100);
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(400);
  ok('도구 버튼 → 아래 시트 열림', await ev("document.body.classList.contains('cnt-sheet-open')"));
  await shot('m-6-toolsheet.png');

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
