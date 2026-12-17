const port = process.argv[2]; const fs = require('fs');
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shot = async (f) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(process.env.SHOT_DIR ? process.env.SHOT_DIR + '/' + f : f, Buffer.from(r.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await send('Page.reload'); await sleep(2000);
  await shot('m_fabs.png');
  await ev("document.querySelector('.calc-fab').click()"); await sleep(400); await shot('m_calc.png');
  console.log('휴대폰 계산기 시트:', await ev("!document.querySelector('.calc-sheet-wrap').hidden"));
  await ev("document.querySelector('.calc-sheet-wrap .rank-sheet-wrap').click()"); await sleep(300);
  await ev("document.querySelector('.ask-fab').click()"); await sleep(600); await shot('m_ask.png');
  console.log('휴대폰 AI 시트:', await ev("!!document.querySelector('.chat-sheet .chat')"));
  ws.close(); process.exit(0);
})();
