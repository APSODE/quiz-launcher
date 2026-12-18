// CRC 연습(12_CRC.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9345 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/12_CRC.js 컴퓨터네트워크 test-crc.cjs 1366,768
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
  const VK = { Enter: 13, Escape: 27, Tab: 9, Backquote: 192, Backspace: 8 };
  const key = async (key, code, text, mod = 0) => {
    const vk = VK[key] || VK[code] || (/^Digit\d$/.test(code) ? 48 + +code[5] : /^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : 0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: mod & 3 ? undefined : text, modifiers: mod, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod, windowsVirtualKeyCode: vk });
    await sleep(60);
  };
  const enter = (mod = 0) => key('Enter', 'Enter', '\r', mod);
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(40); };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3000), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const act = "(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k) || (document.activeElement && document.activeElement.tagName)";
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  // 칸 하나씩: 값 넣고 Enter
  const fill = async vals => { for (const v of vals) { await type(v); await enter(); } };

  await sleep(1200);
  await ev("localStorage.removeItem('crcOpt'); 1");
  const tab = t => ev(`[...document.querySelectorAll('#crc-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const opt = t => ev(`[...document.querySelectorAll('#crc-opts button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const res = "(document.querySelector('.pr-result') || {}).textContent || ''";
  const first = () => ev("document.querySelector('#crc-main input.crc-in').focus()");

  // ── ① 기출형 ──
  ok('처음 탭 = ① 기출형, 칸 4개', await ev("document.querySelector('#crc-views .active').textContent.includes('기출형') && document.querySelectorAll('#crc-main input.crc-in').length === 4"));
  await btn('기출 (2018'); await sleep(150);
  ok('기출 2018-5: G 1001 · D 10100011', await ev("CRC.st.c.g === '1001' && CRC.st.c.d === '10100011' && document.querySelector('.crc-given').textContent.includes('2018')"));
  await first();
  await type('3'); await enter();
  ok('Enter → 다음 빈칸(나눌 값)', (await ev(act)) === 'padded');
  await fill(['10100011000', '101']);
  ok('마지막 칸 전까지 채점 안 함', await ev("!CRC.st.marks"));
  await type('10100011101'); await enter();
  ok('마지막 칸 Enter → 채점, 모두 정답 4/4', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('#crc-main input.ok').length === 4"));
  ok('풀이: 계단 표 + 나머지 101 + 보내는 비트열', await ev("(() => { const a = document.querySelector('.pr-answer'); return !!a.querySelector('.crc-div') && a.textContent.includes('10100011101') && a.textContent.includes('r = 3'); })()"));
  await shot('pc-1-send-ok.png', true);
  const sig1 = await ev("JSON.stringify(CRC.st.c)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제(커서 첫 칸)', (await ev("JSON.stringify(CRC.st.c)")) !== sig1 && (await ev(act)) === 'r' && await ev("!CRC.st.marks"));

  // 흔한 실수 네 가지
  await btn('기출 (2018'); await sleep(100);
  await first();
  await fill(['4', '101000110000', '1000']);
  await type('10100011000'); await enter();
  const why = await ev(res);
  ok('실수 4칸 → r+1 · 0 하나 적게 · XOR · 나머지 넣기 안내', why.includes('0 / 4') && why.includes('r = 3 비트') && why.includes('하나 적은 3 개') && why.includes('XOR') && why.includes('나머지 R(101)'), why.slice(0, 300));
  ok('채점 뒤 커서가 첫 틀린 칸', (await ev(act)) === 'r');
  await shot('pc-2-send-mistakes.png');
  await ev("document.activeElement.select()"); await type('3'); await enter(1 << 1);
  ok('Ctrl+Enter 다시 채점 → 틀린 칸 3개', (await ev("document.querySelectorAll('#crc-main input.ng').length")) === 3);

  // 설정: 답만
  await opt('기출처럼 답만'); await sleep(100);
  ok('설정 답만 → 칸 1개 · 저장', await ev("document.querySelectorAll('#crc-main input.crc-in').length === 1 && JSON.parse(localStorage.getItem('crcOpt')).send === 'answer'"));
  await btn('기출 (2018'); await sleep(100); await first();
  await type('1010 0011 101'); await enter();
  ok('답만: 띄어 쓴 10100011101 → 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await opt('단계별 4칸'); await sleep(100);

  // ── ② 긴 나눗셈 ──
  await tab('긴 나눗셈'); await sleep(100);
  ok('탭 전환 → ② 긴 나눗셈, 계단 표', await ev("document.querySelector('#crc-views .active').textContent.includes('긴 나눗셈') && !!document.querySelector('#crc-main .crc-div')"));
  await btn('수업 예제 (p.13'); await sleep(100);
  ok('수업 예제 p.13: G 1101 · D 100100 · 칸 13개(지금 값 5 · 아래 값 6 · 나머지 · 몫)', await ev("CRC.st.c.g === '1101' && CRC.st.c.d === '100100' && document.querySelectorAll('#crc-main input.crc-in').length === 13"));
  ok('입력 순서: 1단계 아래 값 → 2단계 지금 값 … 나머지 → 몫', await ev("[...document.querySelectorAll('#crc-main input.crc-in')].map(i => i.dataset.k).join(',') === 'ls0,lw1,ls1,lw2,ls2,lw3,ls3,lw4,ls4,lw5,ls5,lrem,lquot'"));
  ok('몫 칸은 화면 맨 위, 나머지 칸은 맨 아래 오른쪽', await ev("(() => { const q = document.querySelector('[data-k=lquot]').getBoundingClientRect(), s = document.querySelector('[data-k=ls0]').getBoundingClientRect(), m = document.querySelector('[data-k=lrem]').getBoundingClientRect(), w = document.querySelector('[data-k=lw5]').getBoundingClientRect(); return q.top < s.top && m.top > w.top && m.right >= w.right - 1; })()"));
  // 칸 글자가 나눌 값 자리와 맞는지: 2단계 지금 값 칸의 왼쪽 = 나눌 값 2번째 글자 칸 왼쪽
  ok('계단: 2단계 칸이 한 자리 오른쪽에서 시작', await ev("(() => { const b = [...document.querySelectorAll('.crc-div .crc-b')], w = document.querySelector('[data-k=lw1]').parentElement.getBoundingClientRect(); return Math.abs(w.left - b[1].getBoundingClientRect().left) < 2; })()"));
  await first();
  await fill(['1101', '1000', '1101', '1010', '1101', '1110', '1101', '0110', '1101', '1100', '1101', '001']);
  await type('111101'); await enter();
  const w2 = await ev(res);
  ok('0 단계에 G(1101) → 1칸만 틀림 · 0000 안내(p.13)', w2.includes('12 / 13') && w2.includes('G 대신 0000') && (await ev(act)) === 'ls4', w2.slice(0, 200));
  await shot('pc-3-long-mistake.png');
  await ev("document.activeElement.select()"); await type('000'); await enter(1 << 1);
  ok('p.15 꼴 000 으로 고치고 Ctrl+Enter → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  ok('풀이: 단계 줄글에 0000 (p.13)', await ev("document.querySelector('.pr-answer').textContent.includes('0000 (p.13)')"));
  await shot('pc-4-long-ok.png', true);
  // 2단계 지금 값에서 비트를 안 내린 실수
  await btn('수업 예제 (p.13'); await sleep(100);       // 두 번째 누름 = p.15
  ok('두 번째 수업 예제 = p.15 (G 1001 · D 101110)', await ev("CRC.st.c.g === '1001' && CRC.st.c.d === '101110'"));
  await ev("(() => { const i = document.querySelector('[data-k=lw1]'); i.focus(); })()");
  await type('010'); await enter(1 << 1);
  ok('지금 값에 XOR 결과만(010) → 비트 내리기 안내', (await ev(res)).includes('맨 앞 0 을 떼고') || (await ev(res)).includes('내려'), (await ev(res)).slice(0, 300));

  // ── ③ 받는 쪽 ──
  await tab('받는 쪽'); await sleep(100);
  ok('③ 칸 2개(나머지 · 판정) + 받은 비트열 상자', await ev("document.querySelectorAll('#crc-main input.crc-in').length === 2 && !!document.querySelector('.crc-recv')"));
  await btn('수업 예제 (p.14'); await sleep(100);
  ok('수업 예제 p.14: 100100001 · G 1101', await ev("CRC.st.c.recv === '100100001' && CRC.st.c.g === '1101'"));
  await first(); await type('000'); await enter(); await type('O'); await enter();
  ok('000 · O → 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-5-recv-ok.png', true);
  await btn('수업 예제 (p.14'); await sleep(100);       // p.15 Receiver
  await first(); await type('000'); await enter(); await type('오류'); await enter();
  ok('p.15 Receiver: 나머지 000 인데 "오류" → 어긋남 안내', (await ev(res)).includes('어긋나요'));
  // 무작위 오류 문제: 받는 쪽에서 0 을 또 붙인 실수
  let tries = 0;
  do { await btn('다음 문제'); await sleep(60); tries++; } while (tries < 40 && !(await ev("CRC.st.c.kind !== 'clean' && crcEncode(CRC.st.c.recv, CRC.st.c.g).rem !== CRC.st.res.rem")));
  const wrongRem = await ev("crcEncode(CRC.st.c.recv, CRC.st.c.g).rem");
  await first(); await type(wrongRem); await enter(); await type('X'); await enter();
  ok('오류 문제에서 0 을 또 붙여 나눈 나머지 → p.14 안내 · 판정 X 는 정답', (await ev(res)).includes('0 을 또 붙이지 않고') && await ev("document.querySelector('[data-k=judge]').classList.contains('ok')"), (await ev(res)).slice(0, 200));
  ok('채점 뒤 바뀐 비트 빨강 표시', await ev("!!document.querySelector('.crc-recv .fl')"));
  await shot('pc-6-recv-mistake.png', true);
  await opt('표도 쓰기'); await sleep(100);
  ok('설정 표도 쓰기 → 계단 표 + 판정 칸', await ev("!!document.querySelector('#crc-main .crc-div') && !!document.querySelector('[data-k=judge]') && !!document.querySelector('[data-k=trem]')"));
  await btn('수업 예제 (p.14'); await sleep(100);
  await first();
  await fill(['1101', '1000', '1101', '1010', '1101', '1110', '1101', '0110', '0000', '1101', '1101', '000', '111101']);
  await type('O'); await enter();
  ok('표 쓰기: p.14 표 전부 + O → 정답', await ev("!!document.querySelector('.pr-result.good')"), (await ev(res)).slice(0, 200));
  await opt('답만'); await sleep(100);

  // ── ④ 용어 · 함정 OX ──
  await tab('함정'); await sleep(100);
  await ev("document.activeElement && document.activeElement.blur(); 1");
  ok('④: 1 / 10, 설정 줄 숨김', await ev("document.querySelector('.crc-prog').textContent.startsWith('1 / 10') && document.querySelector('#crc-opts').textContent === ''"));
  // 첫 문항을 2025 빈칸으로 바꿔 FCS 로 답해 본다
  await ev("(() => { const b = CRC_OX.findIndex(x => x.src && x.src.startsWith('2025')); const o = CRC.st.order.filter(i => i !== b); CRC.st.order = [b].concat(o).slice(0, 10); crcRender(); })()");
  ok('2025 빈칸 문항 + 입력 칸', await ev("document.querySelector('.crc-ox').textContent.includes('Ethernet') && !!document.querySelector('#crc-main input[data-k=blank]')"));
  await first(); await type('FCS'); await enter();
  ok('빈칸 FCS + Enter → 정답 · 해설에 CRC/FCS 둘 다', await ev("document.querySelector('.pr-answer').textContent.includes('맞았습니다') && document.querySelector('.pr-answer').textContent.includes('CRC 또는 FCS')"));
  await shot('pc-7-blank-fcs.png');
  await enter();
  ok('Enter → 2 / 10', await ev("document.querySelector('.crc-prog').textContent.startsWith('2 / 10')"));
  let oxShot = false;
  for (let i = 0; i < 9; i++) {
    const isBlank = await ev("!!CRC_OX[CRC.st.order[CRC.st.i]].b");
    if (isBlank) { await first(); await type(await ev("CRC_OX[CRC.st.order[CRC.st.i]].b[0]")); await enter(); }
    else {
      await ev("document.activeElement && document.activeElement.blur(); 1");
      await key('o', 'KeyO', 'o');
      if (!oxShot) { oxShot = true; ok('O 키 → 답 표시 + 쪽 번호', await ev("!!document.querySelector('.pr-answer') && /p\\.6-\\d/.test(document.querySelector('.pr-answer').textContent)")); await shot('pc-8-ox.png'); }
    }
    await enter();
  }
  ok('10문항 끝 → 점수', await ev("document.querySelector('.pr-result').textContent.includes('/ 10')"));
  await enter();
  ok('Enter → 새 세트', await ev("document.querySelector('.crc-prog').textContent.startsWith('1 / 10')"));

  // ── 도구 상자 연결 (api.ts cnTopicOf: crc → 'crc') ──
  await tab('기출형'); await sleep(100);
  await first();
  await key('`', 'Backquote', '`'); await sleep(150);
  const hot = await ev("[...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).sort().join(',')");
  ok('` → 계산기 열림 · 강조 키 없음 (mod 는 보통 나머지라 모듈로 2 나눗셈과 달라 뺌)', hot === '' && await ev("!!document.querySelector('.cnt-calc-keys')"), hot);
  ok('답 칸에 ` 안 찍힘', await ev("!document.querySelector('#crc-main input.crc-in').value.includes('`')"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → CRC 카드 먼저', await ev("!!document.querySelector('.cnt-formula-now') && document.querySelector('.cnt-formula-now').textContent.includes('CRC 계산')"));
  await shot('pc-9-toolbox-formula.png');
  await key('5', 'Digit5', '', 1); await sleep(150);
  const tpl = await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent");
  ok('Alt+5 연습장 → 빈 표가 처음 틀 (CRC 나눗셈은 ② 탭 계단 표로)', tpl === '빈 표', tpl);
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
