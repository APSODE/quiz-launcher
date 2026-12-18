// 신호 인코딩 연습(9_신호_인코딩.js) — 휴대폰 390×844 화면 검사 (가로 넘침 · 탭마다 스크린샷 · 칸 Enter 흐름 · 손가락 크기 · 도구 시트)
// 사용: UI_PORT=9342 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/9_신호_인코딩.js 컴퓨터네트워크 test-phone-enc.cjs 390,844
const port = process.argv[2]; const fs = require('fs');
let fail = 0;
const ok = (name, v, info) => { console.log((v ? '통과' : '실패') + ' · ' + name + (v || info === undefined ? '' : ' · ' + JSON.stringify(info))); if (!v) fail++; };
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); if (r.exceptionDetails) console.log('식 오류:', e.slice(0, 120), r.exceptionDetails.exception && r.exceptionDetails.exception.description); return r.result && r.result.value; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const enter = async () => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(60); };
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(30); };
  const tap = async (sel, fy = 0.5) => {      // 실제 손가락 누르기(터치 이벤트), fy = 칸 안 세로 위치
    const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * ${fy}]; })()`);
    if (!r) return false;
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1] }] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(150); return true;
  };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3000), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const tab = t => ev(`[...document.querySelectorAll('#enc-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const opt = t => ev(`[...document.querySelectorAll('#enc-opts button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const noOverflow = "document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#enc-main .pr-tablewrap')].every(w => w.scrollWidth <= w.clientWidth + 1)";
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await send('Page.reload'); await sleep(2200);
  await ev("localStorage.removeItem('encOpt'); 1");

  // ① PCM — 기출 2018 을 Enter 로 끝까지
  await btn('기출 (2018-7'); await sleep(100);
  ok('① 휴대폰: 가로 넘침 없음 · 그림이 화면 폭 안', await ev(noOverflow + " && document.querySelector('.enc-pcm').getBoundingClientRect().right <= innerWidth"), await ev("[document.documentElement.scrollWidth, innerWidth]"));
  ok('① 입력 칸 높이 ≥ 36px (손가락)', await ev("[...document.querySelectorAll('#enc-main input.enc-in')].every(i => i.getBoundingClientRect().height >= 36)"));
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  for (const v of ['1.25', '-3.75', '001', '3.75', '111']) { await type(v); await enter(); }
  ok('① Enter 흐름으로 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-1-pcm.png', true);
  await btn('기출 (2018-7'); await sleep(100);
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  for (const v of ['1.43', '-3.72', '1', '5', '111']) { await type(v); await enter(); }
  ok('① 틀린 칸 안내가 화면 안에 보임', await ev("(() => { const r = document.querySelector('.pr-result.bad').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()"));
  await shot('m-2-pcm-mistakes.png');

  // ② 맨체스터 — 그림 칸을 손가락으로 눌러 그리기
  await tab('맨체스터'); await sleep(100);
  await opt('그리기'); await sleep(100);
  await btn('수업 예제 (p.20'); await sleep(100);
  ok('② 휴대폰: 페이지 가로 넘침 없음(그림은 자기 칸 안에서만 밀기)', await ev("document.documentElement.scrollWidth <= innerWidth"));
  await tap('.enc-man rect.hit[data-h="0"]', 0.2); await tap('.enc-man rect.hit[data-h="1"]', 0.8);
  ok('② 그림 칸 위쪽 · 아래쪽을 손가락으로 눌러 첫 비트 HL → 글자 칸에 반영', await ev("document.getElementById('enc-man').value.startsWith('HL')"), await ev("document.getElementById('enc-man').value"));
  await ev("(() => { const i = document.getElementById('enc-man'); i.value = ''; ENC.st.vals.man = ''; i.focus(); })()");
  await type('LH HL LH HL HL LH'); await enter();
  ok('② 글자로 그리기 → 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-3-man.png', true);

  // ③ FM · PM — 보기를 손가락으로
  await tab('FM · PM'); await sleep(100);
  await opt('고 · 저주파 시간'); await sleep(100);
  await btn('기출 (2024-6'); await sleep(150);
  ok('③ 휴대폰: 가로 넘침 없음', await ev("document.documentElement.scrollWidth <= innerWidth"));
  ok('③ 보기 높이 ≥ 34px', await ev("[...document.querySelectorAll('.enc-chip')].every(b => b.getBoundingClientRect().height >= 34)"));
  for (const [r, i] of [['fmHi', 'p1-'], ['fmLo', 'p1+'], ['pmHi', 's0'], ['pmHi', 's1'], ['pmLo', 'p1']]) await tap(`.enc-chip[data-row=${r}][data-id="${i}"]`);
  await btn('채점하기'); await sleep(150);
  ok('③ 손가락으로 고르고 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('m-4-angle.png', true);
  await btn('파형 고르기 (p.65'); await sleep(150);
  ok('③ 파형 고르기: 보기 3개가 화면 폭 안 · 높이 ≥ 44px', await ev("[...document.querySelectorAll('.enc-pickb:not(.enc-pickm)')].every(b => b.getBoundingClientRect().right <= innerWidth && b.getBoundingClientRect().height >= 44)"));
  await shot('m-5-wave-pick.png', true);

  // ④ 디지털
  await tab('디지털'); await sleep(100);
  await opt('파형 → 방식'); await sleep(100);
  ok('④ 방식 버튼 높이 ≥ 44px · 가로 넘침 없음', await ev("[...document.querySelectorAll('.enc-btns button')].every(b => b.getBoundingClientRect().height >= 44) && document.documentElement.scrollWidth <= innerWidth"));
  await shot('m-6-digital.png', true);
  await opt('계산'); await sleep(100);
  ok('④ 계산: 가로 넘침 없음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  // ⑤ OX
  await tab('함정'); await sleep(100);
  await ev("document.querySelector('.enc-oxb button').click()"); await sleep(100);
  ok('⑤ O 버튼 누르면 해설 · O/X 버튼 높이 ≥ 44px', await ev("!!document.querySelector('.pr-answer') && document.querySelector('.enc-oxb button').getBoundingClientRect().height >= 44"));
  await shot('m-7-trap.png');

  // 도구 시트 (휴대폰은 아래 시트 하나)
  await tab('PCM'); await sleep(100);
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(400);
  ok('도구 버튼 → 아래 시트, 계산기 강조 키 ÷ · 2^ · log2', await ev("document.body.classList.contains('cnt-sheet-open') && [...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).sort().join(',') === ['÷', '2^', 'log2'].sort().join(',')"));
  await shot('m-8-toolsheet.png');

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
