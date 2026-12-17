const port = process.argv[2];
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
  const key = async (key, code, text) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode: 192 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code }); };
  await new Promise(r => setTimeout(r, 1500));
  console.log('계산기 버튼 없음:', await ev("!document.querySelector('.calc-fab') && !document.querySelector('.calc-win')"), '· AI 버튼 있음:', await ev("!!document.querySelector('.ask-fab')"));
  await ev("document.querySelector('#root input') && document.querySelector('#root input').focus()");
  await key('`', 'Backquote', '`');
  console.log('` 를 막지 않음(칸에 그대로 들어감):', await ev("(document.querySelector('#root input')||{value:'`'}).value.includes('`')"));
  ws.close(); process.exit(0);
})();
