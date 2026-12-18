// CSMA/CA 백오프 연습(11_CSMA_CA.js) — 휴대폰 390×844 화면 검사 (가로 넘침 · 탭마다 스크린샷 · 칸 Enter 흐름 · 도구 시트)
// 사용: UI_PORT=9344 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/11_CSMA_CA.js 컴퓨터네트워크 test-phone-csma.cjs 390,844
const port = process.argv[2]; const fs = require('fs');
let fail = 0, pass = 0;
const ok = (name, v, info) => { console.log((v ? '통과' : '실패') + ' · ' + name + (v || info === undefined ? '' : ' · ' + JSON.stringify(info))); if (!v) fail++; else pass++; };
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
  const tab = t => ev(`[...document.querySelectorAll('#cs-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const answers = () => ev(`[...document.querySelectorAll('#cs-main input.cs-in')].map(x => {
      const k = x.dataset.k, S = CS.st; let m;
      if ((m = k.match(/^r(\\d+)who$/))) return S.res.rounds[+m[1]].senders.join(',');
      if ((m = k.match(/^r(\\d+)at$/))) return String(S.res.rounds[+m[1]].start);
      if ((m = k.match(/^r(\\d+)c([A-Z])$/))) return String(S.res.rounds[+m[1]].after[m[2]]);
      if ((m = k.match(/^r(\\d+)m([A-Z])$/))) return String(S.res.rounds[+m[1]].mNext[m[2]]);
      if ((m = k.match(/^w(\\d+)m$/))) return String(csM(S.w.ks[+m[1]]));
      if ((m = k.match(/^w(\\d+)max$/))) return String(csMax(csM(S.w.ks[+m[1]])));
      if ((m = k.match(/^w(\\d+)wait$/))) return String(csMax(csM(S.w.ks[+m[1]])) * S.w.slot);
      return '?';
    })`);
  const fillAll = async () => { await ev("document.querySelector('#cs-main input.cs-in').focus()"); for (const v of await answers()) { await type(v); await enter(); } };
  // 표 · 페이지 가로 넘침 없음 (시간 축 그림은 자기 상자 안에서만 옆으로 밀림)
  const noOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#cs-main .pr-tablewrap')].every(w => w.scrollWidth <= w.clientWidth + 1)";
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(2000);
  await ev("localStorage.removeItem('csOpt'); 1");

  // ① 수업 예제를 Enter 로 끝까지
  await ev("[...document.querySelectorAll('#root button')].find(b => b.textContent.includes('수업 예제 (p.20')).click()"); await sleep(100);
  ok('① 휴대폰: 페이지 · 표 가로 넘침 없음', await ev(noOverflow), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  ok('① 입력 칸 높이 ≥ 36px (손가락)', await ev("document.querySelector('#cs-main input.cs-in').getBoundingClientRect().height >= 36"));
  ok('① 그림 상자는 화면 폭 안(안에서만 옆으로 밀기)', await ev("document.querySelector('.cs-tl').getBoundingClientRect().right <= innerWidth + 1"));
  await fillAll();
  ok('① Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-1-trace.png', true);
  // 틀린 경우 안내가 화면 안에 보이는지
  await ev("[...document.querySelectorAll('#root button')].find(b => b.textContent.includes('수업 예제 (p.20')).click()"); await sleep(100);
  await ev("document.querySelector('#cs-main input.cs-in').focus()");
  for (const v of ['A', '100', '0', '8', 'A', '560', '7', '0', 'A', '1070', '0']) { await type(v); await enter(); }
  ok('① 틀린 칸 안내가 화면 안에 보임', await ev("(() => { const r = document.querySelector('.pr-result.bad').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()"));
  await shot('m-2-trace-mistakes.png');

  await ev("[...document.querySelectorAll('#cs-opts button')].find(b => b.textContent.includes('3대')).click()"); await sleep(100);
  ok('① 3대: 가로 넘침 없음(칸 6열)', await ev(noOverflow), await ev("[...document.querySelectorAll('#cs-main .pr-tablewrap')].map(w => [w.scrollWidth, w.clientWidth])"));
  await fillAll();
  ok('① 3대 Enter 흐름 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-3-three.png', true);

  await tab('경쟁 창'); await sleep(100);
  ok('② 휴대폰: 가로 넘침 없음', await ev(noOverflow));
  await fillAll();
  ok('② 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-4-window.png', true);

  await tab('충돌'); await sleep(150);
  ok('③ 휴대폰: 가로 넘침 없음(m 줄 포함)', await ev(noOverflow), await ev("[...document.querySelectorAll('#cs-main .pr-tablewrap')].map(w => [w.scrollWidth, w.clientWidth])"));
  await fillAll();
  ok('③ 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-5-collide.png', true);

  await tab('함정'); await sleep(100);
  await ev("document.querySelector('.cs-oxb button').click()"); await sleep(100);
  ok('④ 휴대폰: O 버튼 누르면 해설', await ev("!!document.querySelector('.pr-answer')"));
  ok('④ O/X 버튼 높이 ≥ 44px', await ev("document.querySelector('.cs-oxb button').getBoundingClientRect().height >= 44"));
  await shot('m-6-trap.png');

  // 도구 시트 (휴대폰은 아래 시트 하나)
  await tab('시간 축'); await sleep(100);
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(400);
  ok('도구 버튼 → 아래 시트 열림', await ev("document.body.classList.contains('cnt-sheet-open')"));
  await shot('m-7-toolsheet.png');

  console.log(fail ? `\n통과 ${pass} · 실패 ${fail}건` : `\n모두 통과 (${pass})`);
  ws.close(); process.exit(fail ? 1 : 0);
})();
