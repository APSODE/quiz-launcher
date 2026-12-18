// 컴네 연습 도구 상자(B안) 실제 키 입력 검사 — 크롬 개발자 프로토콜로 키를 친다.
// 사용: tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/4_서브넷_슈퍼넷.js 컴퓨터네트워크 test-cn-tools.cjs 1366,768
const port = process.argv[2]; const fs = require('fs');
let fail = 0;
const ok = (name, v) => { console.log((v ? '통과' : '실패') + ' · ' + name); if (!v) fail++; };
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); if (r.exceptionDetails) console.log('식 오류:', e, r.exceptionDetails.exception && r.exceptionDetails.exception.description); return r.result && r.result.value; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const VK = { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowRight: 39, Backquote: 192, Backspace: 8 };
  const key = async (key, code, text, mod = 0) => {
    const vk = VK[key] || VK[code] || (/^Digit\d$/.test(code) ? 48 + +code[5] : text ? text.toUpperCase().charCodeAt(0) : 0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: mod & 1 ? undefined : text, modifiers: mod, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod, windowsVirtualKeyCode: vk });
    await sleep(60);
  };
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(80); };
  const shot = async (f) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64')); };
  const shownIds = "[...document.querySelectorAll('.cnt-win:not([hidden])')].map(w => w.dataset.id).join(',')";
  const act = "(document.activeElement && (document.activeElement.className || document.activeElement.tagName))";
  await sleep(1500);

  // 밖으로 새는 키 세기: 창 안에서 시작한 키가 document 까지 올라오면 센다
  await ev("window.__leak = 0; document.addEventListener('keydown', e => { if (e.target.closest && e.target.closest('.cnt-win')) window.__leak++; }); 1");
  ok('처음엔 창 · 아이콘 줄 없음', await ev("!document.querySelector('.cnt-win:not([hidden])') && !document.querySelector('.cnt-tray')"));
  ok('도구 버튼이 AI 버튼 위에', await ev("(() => { const f = document.querySelector('.cnt-fab').getBoundingClientRect(), a = document.querySelector('.ask-fab').getBoundingClientRect(); return f.bottom <= a.top; })()"));
  await ev("document.querySelector('#root input.sn-in').focus()");
  const field = "document.querySelector('#root input.sn-in')";

  // ` 열기 → 계산기
  await key('`', 'Backquote', '`');
  ok('` 로 열림(아이콘 줄 + 계산기 창)', await ev("!!document.querySelector('.cnt-tray')") && (await ev(shownIds)) === 'calc');
  ok('커서가 계산식 칸에', (await ev(act)) === 'cnt-calc-in');
  ok('답 칸에 ` 이 안 찍힘', await ev(`!${field}.value.includes('\`')`));
  await type('10^8/100M');
  ok('미리 보기 10^8/100M = 1', (await ev("document.querySelector('.cnt-calc-out').textContent")) === '= 1');
  await key('Enter', 'Enter', '\r');
  ok('Enter 계산 → 기록 1개, 결과 1', (await ev("document.querySelectorAll('.cnt-calc-hist button').length")) === 1 && (await ev("document.querySelector('.cnt-calc-in').value")) === '1');
  await key('Delete', 'Delete');
  await type('77 mod 64');
  ok('mod: 77 mod 64 = 13 (2진 1101 · 16진 0xD)', (await ev("document.querySelector('.cnt-calc-out').textContent")) === '= 13' && /1101/.test(await ev("document.querySelector('.cnt-calc-bases').textContent")));
  await key('Delete', 'Delete');
  await type('17 % 5');
  ok('% 도 나머지: 17 % 5 = 2', (await ev("document.querySelector('.cnt-calc-out').textContent")) === '= 2');
  ok('mod 버튼 글자', await ev("[...document.querySelectorAll('.cnt-calc-keys button')].some(b => b.textContent === 'mod')"));
  ok('단위 줄은 접혀 있음', await ev("![...document.querySelectorAll('.cnt-calc-keys button')].some(b => b.textContent === 'Ki') && document.querySelector('.cnt-calc-ufold').getAttribute('aria-expanded') === 'false'"));
  ok('서브넷 메뉴: 2^ · log2 · 0b · mod 강조', (await ev("[...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).join(',')")) === '2^,log2,mod,0b');
  const calcFit = await ev("(() => { const w = document.querySelector('.cnt-win[data-id=calc]'), b = w.querySelector('.cnt-body'), r = w.getBoundingClientRect(); return { h: Math.round(r.height), bottom: Math.round(r.bottom), vh: innerHeight, scroll: b.scrollHeight - b.clientHeight }; })()");
  console.log('계산기 창 크기:', JSON.stringify(calcFit));
  ok('계산기 창이 화면 안 · 안쪽 스크롤 없음', calcFit.bottom <= calcFit.vh && calcFit.scroll <= 1);
  await shot('pc-calc.png');
  ok('계산기 안 키가 밖으로 안 샘', (await ev('window.__leak')) === 0);

  // Shift+Enter → 답 칸에 넣고 돌아가기
  await key('Enter', 'Enter', '\r', 8);
  ok('Shift+Enter → 답 칸 값 2', (await ev(`${field}.value`)) === '2');
  ok('계산기 닫히고 답 칸으로 커서', (await ev(shownIds)) === '' && await ev(`document.activeElement === ${field}`));

  // Alt+2 비트, Alt+3 마스크 → 두 창 동시에
  await key('2', 'Digit2', '', 1);
  ok('Alt+2 → 비트 창, 커서가 입력 칸', (await ev(shownIds)) === 'bits' && (await ev("document.activeElement.id")) === 'cnt-bits-in');
  ok('답 칸에 2 가 더 안 들어감', (await ev(`${field}.value`)) === '2');
  ok('/26 → 점 표기 마스크 보임', await ev("document.querySelector('.cnt-bits-out').textContent.includes('255.255.255.192')"));
  ok('정답(네트워크 주소 · 브로드캐스트) 기본 숨김', await ev("!document.querySelector('.cnt-bits-reveal') && !document.querySelector('.cnt-bits-out').textContent.includes('192.168.10.64') && !document.querySelector('.cnt-bits-out').textContent.includes('브로드캐스트')"));
  await key('3', 'Digit3', '', 1);
  await type('62');
  ok('Alt+3 → 마스크 창, 62 → /26 줄 강조', (await ev(shownIds)) === 'bits,masks' && (await ev("document.querySelector('.cnt-masks-t tr.hit').dataset.n")) === '26');
  ok('두 창이 겹치지 않게 나란히', await ev("(() => { const a = document.querySelector('.cnt-win[data-id=bits]').getBoundingClientRect(), b = document.querySelector('.cnt-win[data-id=masks]').getBoundingClientRect(); return b.right <= a.left || a.right <= b.left; })()"));
  ok('맨 앞 창 = 마스크', await ev("document.querySelector('.cnt-win.front').dataset.id === 'masks'"));
  await key('1', 'Digit1', '', 1);
  await shot('pc-three.png');
  ok('Alt+1 → 세 창 동시에', (await ev(shownIds)) === 'calc,bits,masks');
  ok('창이 아이콘 줄 · 도구 버튼을 가리지 않음', await ev("[...document.querySelectorAll('.cnt-tb'), document.querySelector('.cnt-fab'), document.querySelector('.ask-fab')].every(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && b.contains(e); })"));
  ok('마스크 표 네 칸이 가로로 잘리지 않음', await ev("(() => { const t = document.querySelector('.cnt-masks-tw'); return t.scrollWidth <= t.clientWidth; })()"));
  ok('세 창 모두 화면 안', await ev("[...document.querySelectorAll('.cnt-win:not([hidden])')].every(w => { const r = w.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })"));
  // Esc 는 그 창만 닫기
  await ev("document.querySelector('#cnt-masks-q').focus()");
  await key('Escape', 'Escape');
  ok('마스크 칸에서 Esc → 마스크 창만 닫힘', (await ev(shownIds)) === 'calc,bits');
  // 비트: 설정에서 풀이 확인 접기
  await ev("document.querySelector('.cnt-bits-gear').click()"); await sleep(100);
  await ev("[...document.querySelectorAll('.cnt-bits-set button')].find(b => b.textContent.includes('풀이 확인')).click()"); await sleep(100);
  ok('설정 켜면 접힌 풀이 확인(닫힌 채)', await ev("!!document.querySelector('details.cnt-bits-reveal') && !document.querySelector('details.cnt-bits-reveal').open"));
  ok('저장 이름 cnt-bits-reveal = fold', (await ev("localStorage.getItem('cnt-bits-reveal')")) === 'fold');
  await ev("[...document.querySelectorAll('.cnt-bits-set button')].find(b => b.textContent.includes('숨김')).click()"); await sleep(100);
  ok('다시 숨김으로', await ev("!document.querySelector('details.cnt-bits-reveal')"));
  // AND 연습: 키보드 0 · 1 채우기
  await ev("[...document.querySelectorAll('.cnt-bits-seg button')].find(b => b.textContent === 'AND 연습').click()"); await sleep(100);
  await ev("document.querySelector('[data-fill=\"0\"]').focus()");
  for (const c of '11000000') await key(c, 'Digit' + c, c);
  ok('AND 칸 키보드로 8칸 채우고 다음 칸으로', (await ev("document.activeElement.dataset.fill")) === '8' && (await ev("document.querySelectorAll('.cnt-bits-c.fill:not(.blank)').length")) === 8);
  await ev("document.querySelector('.cnt-bits-btn.pri').click()"); await sleep(100);
  ok('맞는지 보기: 192 = 11000000 모두 맞음', (await ev("document.querySelectorAll('.cnt-bits-c.fill.ok').length")) === 8 && (await ev("document.querySelectorAll('.cnt-bits-c.fill.bad').length")) === 0);
  ok('AND 칸의 0 · 1 키가 플러그인 단축키 · 답 칸으로 안 감', (await ev(`${field}.value`)) === '2' && (await ev('window.__leak')) === 0);

  // 공식 · 연습장 · 찾기
  await key('4', 'Digit4', '', 1);
  ok('Alt+4 공식: 지금 연습(서브넷) 카드 먼저', await ev("document.querySelector('.cnt-formula-now .cnt-formula-sec-h').textContent.includes('IP 주소')"));
  await type('Offset');
  ok('공식 찾기 Offset', await ev("document.querySelector('.cnt-formula-list').textContent.includes('Offset')"));
  await key('Escape', 'Escape');
  ok('공식 찾기 칸 Esc 는 글자만 지움(창 유지)', (await ev("document.querySelector('.cnt-formula-q').value")) === '' && (await ev(shownIds)).includes('formula'));
  await key('5', 'Digit5', '', 1);
  ok('Alt+5 연습장: 서브넷 → VLSM 틀, 커서가 첫 칸', await ev("document.querySelector('.cnt-scratch-tpls .on').textContent === 'VLSM'") && (await ev("document.activeElement.dataset.r")) === '0');
  await type('A'); await key('Enter', 'Enter', '\r'); await type('B');
  ok('연습장 Enter → 아래 줄', (await ev("document.querySelector('input[data-r=\"1\"][data-c=\"0\"]').value")) === 'B' && (await ev("document.querySelector('input[data-r=\"0\"][data-c=\"0\"]').value")) === 'A');
  await key('6', 'Digit6', '', 1);
  await type('MTU');
  ok('Alt+6 찾기: MTU', await ev("document.querySelector('.cnt-lookup-list .cnt-lookup-name b').textContent.includes('MTU')"));
  ok('검색 칸 Enter 가 밖으로 안 샘', (await key('Enter', 'Enter', '\r'), (await ev('window.__leak')) === 0));
  await shot('pc-many.png');

  // 끌어서 옮기기
  const before = await ev("document.querySelector('.cnt-win[data-id=lookup]').getBoundingClientRect().left");
  const hd = await ev("(() => { const r = document.querySelector('.cnt-win[data-id=lookup] .cnt-hd b').getBoundingClientRect(); return [r.left + 5, r.top + 5]; })()");
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: hd[0], y: hd[1], button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hd[0] - 200, y: hd[1] + 40, button: 'left' });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: hd[0] - 200, y: hd[1] + 40, button: 'left', clickCount: 1 });
  await sleep(100);
  const after = await ev("document.querySelector('.cnt-win[data-id=lookup]').getBoundingClientRect().left");
  ok('머리 끌어 옮기기 + 자리 저장', Math.abs(before - 200 - after) < 3 && !!(await ev("localStorage.getItem('cnt-pos-b-lookup')")));

  // ` 로 모두 닫기 → 답 칸으로, 다시 ` → 열려 있던 창들 그대로
  await key('`', 'Backquote', '`');
  ok('` 로 모두 닫힘 · 답 칸 복귀', (await ev(shownIds)) === '' && !(await ev("!!document.querySelector('.cnt-tray')")) && await ev(`document.activeElement === ${field}`));
  await key('`', 'Backquote', '`');
  ok('다시 ` → 닫기 전 창들 다시 열림 · 연습장 내용 유지', (await ev(shownIds)).split(',').length >= 4 && (await ev("document.querySelector('input[data-r=\"1\"][data-c=\"0\"]').value")) === 'B');
  await key('`', 'Backquote', '`');
  ok('답 칸에 ` 이 한 번도 안 찍힘', !(await ev(`${field}.value`)).includes('`'));

  // ───── 휴대폰 ─────
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await sleep(2500);
  await shot('m-fabs.png');
  await ev("document.querySelector('.cnt-fab').click()"); await sleep(300);
  ok('휴대폰: 시트 하나(마지막 도구)', (await ev(shownIds)).split(',').length === 1 && await ev("!!document.querySelector('.cnt-backdrop') && document.body.classList.contains('cnt-sheet-open')"));
  ok('휴대폰: 시트가 화면 아래 끝 · 폭 가득', await ev("(() => { const r = document.querySelector('.cnt-win:not([hidden])').getBoundingClientRect(); return Math.abs(r.bottom - innerHeight) < 2 && Math.abs(r.width - innerWidth) < 2; })()"));
  ok('휴대폰: 아이콘 줄이 위쪽에 남고 AI 버튼은 숨김', await ev("(() => { const t = document.querySelector('.cnt-tray').getBoundingClientRect(); return t.top < 80 && getComputedStyle(document.querySelector('.ask-fab')).display === 'none'; })()"));
  await ev("[...document.querySelectorAll('.cnt-tb')].find(b => b.textContent.includes('계산기')).click()"); await sleep(300);
  ok('휴대폰: 계산기로 바꿔 열기 → 한 번에 하나', (await ev(shownIds)) === 'calc');
  await shot('m-calc.png');
  ok('휴대폰: 커서를 주지 않음(화면 키보드 안 뜸)', (await ev(act)) !== 'cnt-calc-in');
  await ev("[...document.querySelectorAll('.cnt-tb')].find(b => b.textContent.includes('비트')).click()"); await sleep(300);
  ok('휴대폰: 비트로 바꿔 열기', (await ev(shownIds)) === 'bits');
  await shot('m-bits.png');
  await ev("document.querySelector('.cnt-backdrop').click()"); await sleep(300);
  ok('휴대폰: 바탕 누르면 닫힘', (await ev(shownIds)) === '' && !(await ev("document.body.classList.contains('cnt-sheet-open')")));

  console.log(fail ? `실패 ${fail}개` : '모두 통과');
  ws.close(); process.exit(0);
})();
