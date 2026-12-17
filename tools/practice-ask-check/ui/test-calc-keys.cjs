// 크롬 개발자 프로토콜로 실제 키 입력 흉내
const port = process.argv[2];
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
  const key = async (key, code, text, mod = 0) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, modifiers: mod, windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowUp: 38, Backquote: 192 }[key] || (text ? text.toUpperCase().charCodeAt(0) : 0) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod }); };
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); };
  await new Promise(r => setTimeout(r, 1500));
  console.log('처음 창 숨김:', await ev("document.querySelector('.calc-win').hidden"));
  await ev("document.querySelectorAll('#root input')[2].focus()");   // 1블록 전송시간 칸
  await key('`', 'Backquote', '`');
  console.log('` 로 열림:', await ev("!document.querySelector('.calc-win').hidden"), '· 포커스=계산기:', await ev("document.activeElement.className"));
  await type('8/125'); console.log('식 표시:', await ev("document.querySelector('.calc-in').value"), await ev("document.querySelector('.calc-out').textContent"));
  await key('Enter', 'Enter', '\r'); console.log('Enter 뒤 입력:', await ev("document.querySelector('.calc-in').value"), '기록 수:', await ev("document.querySelectorAll('.calc-hist button').length"));
  await type('*2'); console.log('이어 쓰기:', await ev("document.querySelector('.calc-in').value"));
  await key('Enter', 'Enter', '\r'); await key('5', 'Digit5', '5'); console.log('계산 뒤 숫자 → 새 식:', await ev("document.querySelector('.calc-in').value"));
  await key('ArrowUp', 'ArrowUp'); console.log('↑ 기록:', await ev("document.querySelector('.calc-in').value"));
  await key('ArrowUp', 'ArrowUp'); console.log('↑ 한 번 더:', await ev("document.querySelector('.calc-in').value"));
  await key('Enter', 'Enter', '\r', 8);
  console.log('Shift+Enter → 칸 값:', await ev("document.querySelectorAll('#root input')[2].value"), '· 창 닫힘:', await ev("document.querySelector('.calc-win').hidden"), '· 포커스=답 칸:', await ev("document.activeElement === document.querySelectorAll('#root input')[2]"), '· 기록 수:', await ev("document.querySelectorAll('.calc-hist button').length"));
  await key('`', 'Backquote', '`'); await key('Escape', 'Escape'); console.log('Esc 닫힘:', await ev("document.querySelector('.calc-win').hidden"), '· 답 칸 복귀:', await ev("document.activeElement === document.querySelectorAll('#root input')[2]"), '· 칸에 ` 안 들어감:', await ev("!document.querySelectorAll('#root input')[2].value.includes('`')"));
  ws.close(); process.exit(0);
})();
