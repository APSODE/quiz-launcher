// IP 단편화 연습(7_IP_단편화.js) — 휴대폰 390×844 화면 검사 (가로 넘침 · 탭마다 스크린샷 · 칸 Enter 흐름 · 도구 시트)
// 사용: UI_PORT=9334 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/7_IP_단편화.js 컴퓨터네트워크 test-phone-frag.cjs 390,844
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
  const tab = t => ev(`[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const noOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#fg-main .pr-tablewrap')].every(w => w.scrollWidth <= w.clientWidth + 1)";
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(2000);
  await ev("localStorage.removeItem('fgOpt'); 1");

  // ① 기출 2018 을 Enter 로 끝까지
  await ev("[...document.querySelectorAll('#root button')].find(b => b.textContent.includes('기출 (2018')).click()"); await sleep(100);
  ok('① 휴대폰: 가로 넘침 없음(표 4칸이 화면 안)', await ev(noOverflow), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  ok('① 입력 칸 높이 ≥ 36px (손가락)', await ev("document.querySelector('#fg-main input.fg-in').getBoundingClientRect().height >= 36"));
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  for (const v of ['1500', '422', '1', '0', '1500', '422', '1', '185', '1040', '422', '0', '370']) { await type(v); await enter(); }
  ok('① Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-1-basic.png', true);
  // 틀린 경우 안내가 화면 안에 보이는지
  await ev("[...document.querySelectorAll('#root button')].find(b => b.textContent.includes('기출 (2018')).click()"); await sleep(100);
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  for (const v of ['1480', '123', '1', '185', '1480', '123', '1', '185', '1020', '123', '0', '127.5']) { await type(v); await enter(); }
  ok('① 틀린 칸 안내가 화면 안에 보임', await ev("(() => { const r = document.querySelector('.pr-result.bad').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()"));
  await shot('m-2-basic-mistakes.png');

  await tab('다시 쪼개기'); await sleep(100);
  await ev("[...document.querySelectorAll('#root button')].find(b => b.textContent.includes('수업 예제 (p.4-11')).click()"); await sleep(100);
  ok('② 휴대폰: 가로 넘침 없음', await ev(noOverflow));
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  for (const v of ['820', '14567', '1', '175', '620', '14567', '1', '275']) { await type(v); await enter(); }
  ok('② 수업 예제 p.4-11 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-3-refrag.png', true);

  await tab('거꾸로'); await sleep(100);
  ok('③ 휴대폰: 가로 넘침 없음 · 헤더 상자 화면 안', await ev(noOverflow + " && document.querySelector('.fg-hd').getBoundingClientRect().right <= innerWidth"));
  await shot('m-4-reverse.png', true);

  await tab('함정'); await sleep(100);
  await ev("document.querySelector('.fg-oxb button').click()"); await sleep(100);
  ok('④ 휴대폰: O 버튼 누르면 해설', await ev("!!document.querySelector('.pr-answer')"));
  ok('④ O/X 버튼 높이 ≥ 44px', await ev("document.querySelector('.fg-oxb button').getBoundingClientRect().height >= 44"));
  await shot('m-5-trap.png');

  // 조각 개수 직접 정하기 (휴대폰)
  await tab('기출형'); await sleep(100);
  await ev("[...document.querySelectorAll('#fg-opts button')].find(b => b.textContent.includes('직접 정하기')).click()"); await sleep(100);
  await ev("[...document.querySelectorAll('#root button')].find(b => b.textContent.includes('＋ 조각 추가')).click()"); await sleep(100);
  ok('직접 정하기: ＋ 로 2행 · 가로 넘침 없음', await ev("document.querySelectorAll('#fg-main input.fg-in').length === 8") && await ev(noOverflow));
  ok('＋ · － 버튼 높이 ≥ 36px', await ev("[...document.querySelectorAll('.fg-rows .pr-btn')].every(b => b.getBoundingClientRect().height >= 36)"));
  await shot('m-7-count-self.png', true);
  await ev("[...document.querySelectorAll('#fg-opts button')].find(b => b.textContent.includes('미리 보여')).click()"); await sleep(100);

  // 도구 시트 (휴대폰은 아래 시트 하나)
  await tab('기출형'); await sleep(100);
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(400);
  ok('도구 버튼 → 아래 시트, 계산기 단편화 강조 키', await ev("document.body.classList.contains('cnt-sheet-open') && [...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).sort().join(',') === ['÷8','올림','버림'].sort().join(',')"));
  await shot('m-6-toolsheet.png');

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
