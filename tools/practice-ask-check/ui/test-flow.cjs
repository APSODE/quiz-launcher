// 추가 검사: 계산기 Enter 가 채점으로 새지 않는지, AI 창 열기 · 질문 · 답 · 채점 뒤 질문 · 다음 문제 새 대화, 둘 다 열기, 스크린샷
const port = process.argv[2]; const fs = require('fs');
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value;
  const key = async (key, code, text, mod = 0) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, modifiers: mod, windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowUp: 38, Backquote: 192 }[key] || (text ? text.toUpperCase().charCodeAt(0) : 0) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod }); };
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shot = async (f) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(process.env.SHOT_DIR ? process.env.SHOT_DIR + '/' + f : f, Buffer.from(r.data, 'base64')); };
  await sleep(1200);
  // 1) 계산기 Enter 가 채점으로 새지 않음
  await ev("document.querySelectorAll('#root input')[0].focus()");
  await key('`', 'Backquote', '`'); await type('60000/6000'); await key('Enter', 'Enter', '\r'); await sleep(300);
  console.log('계산기 Enter 뒤 채점 결과 없음:', await ev("!document.querySelector('#root .pr-result')"));
  await shot('ui_calc_open.png');
  // 2) AI 창: 채점 전
  await ev("document.querySelector('.ask-fab').click()"); await sleep(600);
  console.log('AI 창 열림:', await ev("!!document.querySelector('.ask-drawer')"), '· 계산기도 열린 채:', await ev("!document.querySelector('.calc-win').hidden"));
  console.log('채점 전 질문:', await ev("[...document.querySelectorAll('.ask-opts button')].map(b=>b.firstChild.textContent).join(' | ')"));
  console.log('채점 전 보낼 글:', await ev("document.querySelector('.chat-ctx pre').textContent"));
  await shot('ui_both_open.png');
  await key('`', 'Backquote', '`');
  // 3) 채점
  await ev("document.querySelectorAll('#root input').forEach((i,k)=>{i.value=String(k+1);i.dispatchEvent(new Event('input',{bubbles:true}))})");
  await ev("[...document.querySelectorAll('#root button')].find(b=>/채점하기/.test(b.textContent)).click()"); await sleep(900);
  console.log('채점 뒤 질문:', await ev("[...document.querySelectorAll('.ask-opts button')].map(b=>b.firstChild.textContent).join(' | ')"));
  console.log('채점 뒤 보낼 글에 ❌ · 풀이:', await ev("/❌/.test(document.querySelector('.chat-ctx pre').textContent) && /풀이/.test(document.querySelector('.chat-ctx pre').textContent)"));
  await ev("document.querySelector('.ask-opts button').click()"); await sleep(2500);
  console.log('보낸 것:', await ev("JSON.stringify(window.__sent.map(x=>({kind:x.kind,graded:x.graded,len:x.context.length})))"));
  console.log('답 표시:', await ev("document.querySelector('.chat-ai')?.textContent.slice(0,30)"), '· 남은 질문 칩:', await ev("document.querySelectorAll('.chat-chips .mini').length"));
  await ev("document.querySelector('.chat-ctx').open = true"); await shot('ui_ask_answer.png'); await ev("document.querySelector('.chat-ctx').open = false");
  // 4) 다음 문제 → 새 대화
  await ev("[...document.querySelectorAll('#root button')].find(b=>/다음 문제/.test(b.textContent)).click()"); await sleep(900);
  console.log('새 대화 안내:', await ev("document.querySelector('.chat-new')?.textContent"), '· 대화 수:', await ev("document.querySelectorAll('.chat-turn').length"));
  await shot('ui_next.png');
  await ev("document.querySelector('.chat-new button').click()"); await sleep(300);
  console.log('앞 문제 대화 보기:', await ev("document.querySelectorAll('.chat-turn').length"));
  // 5) Esc 로 AI 창 닫기
  await key('Escape', 'Escape'); await sleep(300);
  console.log('Esc 로 AI 창 닫힘:', await ev("!document.querySelector('.ask-drawer')"));
  ws.close(); process.exit(0);
})();
