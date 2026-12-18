// ARP · 스위치 · 헤더 연습(8_ARP_스위치_헤더.js) — 휴대폰 390×844 화면 검사 (가로 넘침 · 탭마다 스크린샷 · 칸 Enter 흐름 · 도구 시트)
// 사용: UI_PORT=9341 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/8_ARP_스위치_헤더.js 컴퓨터네트워크 test-phone-arp.cjs 390,844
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
  const tab = t => ev(`[...document.querySelectorAll('#ar-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const noOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#ar-main .pr-tablewrap')].every(w => w.scrollWidth <= w.clientWidth + 1)";
  const fill = async vals => { for (const v of vals) { await type(v); await enter(); } };
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(2000);
  await ev("localStorage.removeItem('arOpt'); 1");

  // ① 2024 를 Enter 로 끝까지
  for (let i = 0; i < 4; i++) { await btn('기출 ('); await sleep(80); }
  ok('① 2024 예제', await ev("AR.st.c.tag.includes('2024')"));
  ok('① 휴대폰: 가로 넘침 없음 · 그림 상자 세로로', await ev(noOverflow + " && getComputedStyle(document.querySelector('.ar-topo')).flexDirection === 'column'"), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  ok('① 입력 칸 높이 ≥ 36px (손가락)', await ev("document.querySelector('#ar-main input.ar-in').getBoundingClientRect().height >= 36"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['R1', 'A', 'a', 'B', 'b']); await enter();
  await fill(['C', 'F', 'r2', 'f', 'a', '1', 'b', '2', 'c', '3', 'r1', '4']); await enter();
  ok('① Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"), await ev("(document.querySelector('.pr-result') || {}).textContent"));
  await shot('m-1-exam2024.png', true);
  // 틀렸을 때 안내가 화면 안에
  await btn('기출 ('); await sleep(100);      // 2018
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['A', 'r3', 'R3', 'r3']); await enter();
  await fill(['A', 'a', 'B', 'b']); await enter();
  await fill(['A', 'C', 'a', 'c', 'A', 'C', 'a', 'c']);
  await fill(['a', '1', 'b', '2', 'c', '2', 'd', '2', 'e', '3', 'f', '3']);
  ok('① 틀린 안내가 화면 안에 보임 · 게이트웨이 안내(A-r3)', await ev("(() => { const r = document.querySelector('.pr-result.bad'); const b = r.getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0 && r.textContent.includes('게이트웨이') && r.textContent.includes('허브'); })()"), await ev("(document.querySelector('.pr-result') || {}).textContent"));
  await shot('m-2-exam2018-mistakes.png');

  await tab('구간별'); await sleep(100);
  ok('② 휴대폰: 가로 넘침 없음', await ev(noOverflow), await ev("[...document.querySelectorAll('#ar-main .pr-tablewrap')].map(w => [w.scrollWidth, w.clientWidth])"));
  const rows = JSON.parse(await ev("JSON.stringify(AR.st.rows)"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  for (const r of rows) await fill([r.sip, r.dip, r.smac, r.dmac]);
  ok('② 휴대폰 Enter 흐름 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-3-hop.png', true);

  await tab('스위치 학습'); await sleep(100);
  ok('③ 휴대폰: 가로 넘침 없음', await ev(noOverflow));
  await shot('m-4-learn.png', true);

  await tab('함정'); await sleep(100);
  await ev("document.querySelector('.ar-oxb button').click()"); await sleep(100);
  ok('④ 휴대폰: O 버튼 누르면 해설 · 버튼 높이 ≥ 44px', await ev("!!document.querySelector('.pr-answer') && document.querySelector('.ar-oxb button').getBoundingClientRect().height >= 44"));
  await shot('m-5-trap.png');

  // 도구 시트
  await tab('기출형'); await sleep(100);
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(400);
  ok('도구 버튼 → 아래 시트 열림', await ev("document.body.classList.contains('cnt-sheet-open')"));
  await shot('m-6-toolsheet.png');

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
