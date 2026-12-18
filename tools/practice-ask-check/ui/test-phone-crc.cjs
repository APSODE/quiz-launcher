// CRC 연습(12_CRC.js) — 휴대폰 390×844 화면 검사 (가로 넘침 · 탭마다 스크린샷 · 칸 Enter 흐름 · 도구 시트)
// 사용: UI_PORT=9345 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/12_CRC.js 컴퓨터네트워크 test-phone-crc.cjs 390,844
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
  const tab = t => ev(`[...document.querySelectorAll('#crc-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const opt = t => ev(`[...document.querySelectorAll('#crc-opts button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const first = () => ev("document.querySelector('#crc-main input.crc-in').focus()");
  const noOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#crc-main .crc-div, #crc-main .pr-tablewrap')].every(w => w.scrollWidth <= w.clientWidth + 1)";
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(2000);
  await ev("localStorage.removeItem('crcOpt'); 1");

  // ① 기출 2018 을 Enter 로 끝까지
  await btn('기출 (2018'); await sleep(100);
  ok('① 휴대폰: 가로 넘침 없음', await ev(noOverflow), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  ok('① 입력 칸 높이 ≥ 36px (손가락)', await ev("document.querySelector('#crc-main input.crc-in').getBoundingClientRect().height >= 36"));
  await first();
  for (const v of ['3', '10100011000', '101', '10100011101']) { await type(v); await enter(); }
  ok('① Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  ok('① 풀이 계단 표도 화면 안', await ev(noOverflow), await ev("[...document.querySelectorAll('#crc-main .crc-div, #crc-main .pr-tablewrap')].map(w => [w.className, w.scrollWidth, w.clientWidth]).concat([[document.documentElement.scrollWidth, innerWidth]])"));
  await shot('m-1-send.png', true);

  // ② p.13 계단 표
  await tab('긴 나눗셈'); await sleep(100);
  await btn('수업 예제 (p.13'); await sleep(100);
  ok('② 휴대폰: 계단 표 가로 넘침 없음', await ev(noOverflow), await ev("(() => { const d = document.querySelector('.crc-div'); return [d.scrollWidth, d.clientWidth]; })()"));
  ok('② 칸 높이 ≥ 34px', await ev("document.querySelector('#crc-main input.crc-in').getBoundingClientRect().height >= 34"));
  ok('② 칸 글자 = 나눌 값 자리 (2단계 칸 왼쪽 = 2번째 비트 칸)', await ev("(() => { const b = [...document.querySelectorAll('.crc-div .crc-b')], w = document.querySelector('[data-k=lw1]').parentElement.getBoundingClientRect(); return Math.abs(w.left - b[1].getBoundingClientRect().left) < 2; })()"));
  await first();
  for (const v of ['1101', '1000', '1101', '1010', '1101', '1110', '1101', '0110', '0000', '1100', '1101', '001', '111101']) { await type(v); await enter(); }
  ok('② 수업 예제 p.13 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-2-long.png', true);
  // 가장 큰 문제(섞기: G 5비트 · D 10비트 → 14자리)
  await ev("(() => { CRC_MODES.long.make({ g: '10011', d: '1011001101' }); crcRender(); })()"); await sleep(100);
  ok('② 섞기 최대 14자리도 가로 넘침 없음', await ev(noOverflow), await ev("(() => { const d = document.querySelector('.crc-div'); return [d.scrollWidth, d.clientWidth, innerWidth]; })()"));
  await shot('m-3-long-max.png', true);

  // ③ 받는 쪽 (표 쓰기)
  await tab('받는 쪽'); await sleep(100);
  await btn('수업 예제 (p.14'); await sleep(100);
  ok('③ 휴대폰: 가로 넘침 없음 · 받은 비트열 상자 화면 안', await ev(noOverflow + " && document.querySelector('.crc-recv').getBoundingClientRect().right <= innerWidth"));
  await first(); await type('000'); await enter(); await type('X'); await enter();
  ok('③ 틀린 칸 안내가 화면 안에 보임', await ev("(() => { const r = document.querySelector('.pr-result.bad').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()"));
  await shot('m-4-recv.png');
  await opt('표도 쓰기'); await sleep(100);
  ok('③ 표 쓰기: 가로 넘침 없음', await ev(noOverflow));
  await shot('m-5-recv-table.png', true);
  await opt('답만'); await sleep(100);

  // ④
  await tab('함정'); await sleep(100);
  await ev("(() => { const o = CRC.st.order, j = o.findIndex(i => !CRC_OX[i].b); const t = o[0]; o[0] = o[j]; o[j] = t; crcRender(); })()");
  await ev("document.querySelector('.crc-choices button').click()"); await sleep(100);
  ok('④ 휴대폰: O 버튼 누르면 해설', await ev("!!document.querySelector('.pr-answer')"));
  ok('④ O/X 버튼 높이 ≥ 44px', await ev("document.querySelector('.crc-choices button').getBoundingClientRect().height >= 44"));
  ok('④ 가로 넘침 없음', await ev("document.documentElement.scrollWidth <= innerWidth"));
  await shot('m-6-trap.png');

  // 도구 시트
  await tab('기출형'); await sleep(100);
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(400);
  ok('도구 버튼 → 아래 시트 열림', await ev("document.body.classList.contains('cnt-sheet-open')"));
  await shot('m-7-toolsheet.png');

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
