// 신호 인코딩 연습(9_신호_인코딩.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9342 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/9_신호_인코딩.js 컴퓨터네트워크 test-enc.cjs 1366,768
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
  const VK = { Enter: 13, Escape: 27, Tab: 9, Backquote: 192, Backspace: 8, ' ': 32 };
  const key = async (key, code, text, mod = 0) => {
    const vk = VK[key] || VK[code] || (/^Digit\d$/.test(code) ? 48 + +code[5] : /^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : code === 'Space' ? 32 : 0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: mod & 3 ? undefined : text, modifiers: mod, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod, windowsVirtualKeyCode: vk });
    await sleep(60);
  };
  const enter = (mod = 0) => key('Enter', 'Enter', '\r', mod);
  const digit = d => key(String(d), 'Digit' + d, String(d));
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(40); };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3200), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const act = "(document.activeElement && document.activeElement.dataset && (document.activeElement.dataset.k || document.activeElement.dataset.id)) || (document.activeElement && document.activeElement.tagName)";
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const tab = t => ev(`[...document.querySelectorAll('#enc-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const opt = t => ev(`[...document.querySelectorAll('#enc-opts button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const fill = async vals => { for (const v of vals) { await type(v); await enter(); } };
  const resText = "(document.querySelector('#enc-main .pr-result') || {}).textContent || ''";
  await sleep(1200);
  await ev("localStorage.removeItem('encOpt'); 1");
  ok('플러그인 오류 없음 · 처음 탭 = ① PCM', await ev("typeof ENC === 'object' && document.querySelector('#enc-views .active').textContent.includes('PCM')"));

  // ── ① PCM ──
  ok('칸 수 = δ 1 + 표본 × 2', await ev("document.querySelectorAll('#enc-main input.enc-in').length === 1 + ENC.st.c.vs.length * 2"));
  ok('문제 그림(SVG)에 표본 막대 · 레벨 선은 채점 전엔 안 보임', await ev("document.querySelectorAll('.enc-pcm .stem').length === ENC.st.c.vs.length && document.querySelectorAll('.enc-pcm line.lv:not(.top)').length === 0"));
  await btn('기출 (2018-7'); await sleep(150);
  ok('기출 2018-7: −5 ~ +5, 3비트, −3.72 · 4.76', await ev("ENC.st.c.min === -5 && ENC.st.c.n === 3 && ENC.st.c.vs.join() === '-3.72,4.76' && document.querySelector('.enc-given').textContent.includes('2018')"));
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  await type('1.25'); await enter();
  ok('Enter → 다음 빈칸(표본 1 레벨)', (await ev(act)) === 'lv0');
  await fill(['-3.75', '001', '3.75']);
  ok('마지막 칸 전까지 채점 안 함', await ev("!ENC.st.marks"));
  await type('111'); await enter();
  ok('마지막 칸 Enter → 채점, 모두 정답 (5칸)', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('#enc-main input.ok').length === 5"));
  ok('채점 뒤 그림: 레벨 선 8개 · 내린 점(노랑) 2개 · 부호 001 · 111', await ev("document.querySelectorAll('.enc-pcm line.lv:not(.top)').length === 8 && document.querySelectorAll('.enc-pcm .dot2').length === 2 && [...document.querySelectorAll('.enc-pcm .tcode')].map(t => t.textContent).join() === '001,111'"));
  ok('풀이: δ = 10 / 8 = 1.25 · 레벨표 −5.00(000) … 3.75(111)', await ev("(() => { const t = document.querySelector('.pr-answer').textContent; return t.includes('10 / 8 = 1.25') && t.includes('−5.00(000)') && t.includes('3.75(111)'); })()"));
  await shot('pc-1-pcm-ok.png');
  const sig1 = await ev("JSON.stringify(ENC.st.c)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제(커서 δ 칸)', (await ev("JSON.stringify(ENC.st.c)")) !== sig1 && (await ev(act)) === 'delta' && await ev("!ENC.st.marks"));

  await btn('기출 (2018-7'); await sleep(100);       // 기출 버튼은 차례로 돈다 → 2020
  ok('기출 2020-6: −16 ~ +16, 4비트', await ev("ENC.st.c.min === -16 && ENC.st.c.n === 4"));
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  await fill(['2.13', '-13.72', '1', '4']);
  await type('0010'); await enter();
  const why1 = await ev(resText);
  ok('2020 실수 → δ 2ⁿ−1 · 표본 값 그대로 · 0 채움 · 최솟값부터 안내', why1.includes('1 / 5') && why1.includes('2ⁿ − 1') && why1.includes('표본 값 그대로') && why1.includes('앞에 0') && why1.includes('가장 작은 값'), why1.slice(0, 300));
  ok('틀린 칸 4개 · 커서가 첫 틀린 칸(δ)', (await ev("document.querySelectorAll('#enc-main input.ng').length")) === 4 && (await ev(act)) === 'delta');
  await shot('pc-2-pcm-mistakes.png');
  await ev("document.activeElement.select()"); await type('2'); await enter(1 << 1);
  ok('Ctrl+Enter 다시 채점 → 틀린 칸 3개', (await ev("document.querySelectorAll('#enc-main input.ng').length")) === 3);
  await opt('미리 보이기'); await sleep(100);
  ok('설정 레벨 선 미리 보이기 → 레벨 선 16개 · 저장', await ev("document.querySelectorAll('.enc-pcm line.lv:not(.top)').length === 16 && JSON.parse(localStorage.getItem('encOpt')).lv === 'on'"));
  await opt('풀이에서만'); await sleep(50);
  await btn('수업 예제 (p.49'); await sleep(100);
  ok('수업 예제 p.49: 표본 9개 · 부호 칸만(δ + 9)', await ev("ENC.st.c.vs.length === 9 && document.querySelectorAll('#enc-main input.enc-in').length === 10"));
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  await fill(['1.25', '011', '110', '111', '110', '011', '001', '000', '001']);
  await type('010'); await enter();
  ok('수업 예제 p.49 부호 011 110 111 110 011 001 000 001 010 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));

  // ── ② 맨체스터 ──
  await tab('맨체스터'); await sleep(100);
  await opt('그리기'); await sleep(100);
  await btn('수업 예제 (p.20'); await sleep(100);
  ok('② 그리기: 수업 예제 101001, 클락 · 데이터 · 맨체스터 줄', await ev("ENC.st.c.bits === '101001' && ENC.st.c.dir === 'draw' && document.querySelector('.enc-man').textContent.includes('클락')"));
  await ev("document.getElementById('enc-man').focus()");
  await type('LH HL LH');
  ok('치는 대로 그림에 그려짐(맨체스터 줄 경로)', await ev("[...document.querySelectorAll('#enc-man-draw path.sig')].some(p => p.getAttribute('d').length > 20)"));
  await type(' HL HL LH'); await enter();
  ok('Enter → 채점, 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-3-man-draw-ok.png');
  await btn('수업 예제 (p.20'); await sleep(100);
  await ev("document.getElementById('enc-man').focus()");
  await type('HL LH HL LH LH HL'); await enter();
  ok('전부 반대 → "0 = 하향" 안내 · 틀린 비트 6칸 빨강', (await ev(resText)).includes('전부 반대') && (await ev("document.querySelectorAll('.enc-man .badbg').length")) === 6);
  await shot('pc-4-man-mistake.png');
  const click = async (sel, where) => {      // 실제 마우스 누르기 (where: 'top' | 'bottom')
    const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * ${where === 'top' ? 0.2 : 0.8}]; })()`);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: 'left', clickCount: 1 });
    await sleep(80);
  };
  await click('.enc-man rect.hit[data-h="0"]', 'bottom');
  await click('.enc-man rect.hit[data-h="1"]', 'top');
  ok('그림 칸 누르기(앞 반 아래쪽 · 뒤 반 위쪽) → 첫 비트 LH, 글자 칸도 같이', await ev("document.getElementById('enc-man').value.startsWith('LH LH')"));
  await btn('수업 예제 (p.20'); await sleep(100);
  await ev("document.getElementById('enc-man').focus()");
  await type('ㅣㅗㅚㅣㅗㅚㅚㅣㅗ'); await enter();
  ok('한글 자판으로 친 ㅣㅗ · ㅚ(H 다음 L) 도 정답', await ev("!!document.querySelector('.pr-result.good')"), await ev(resText));
  await opt('읽기'); await sleep(100);
  ok('② 읽기: 파형만, 데이터 줄 없음', await ev("ENC.st.c.dir === 'read' && !document.querySelector('.enc-man .tbit')"));
  const bits = await ev('ENC.st.c.bits');
  await ev("document.getElementById('enc-bits').focus()");
  await type([...bits].map(b => (b === '0' ? '1' : '0')).join('')); await enter();
  ok('반대로 읽음 → 안내', (await ev(resText)).includes('반대로 읽었'));
  await ev("document.activeElement.select()"); await type(bits); await enter();
  ok('고쳐서 Enter → 정답, 다시 Enter → 다음 문제', await ev("!!document.querySelector('.pr-result.good')"));
  await enter();
  ok('다음 문제', (await ev('ENC.st.c.bits')) !== bits || await ev('!ENC.st.marks'));

  // ── ③ FM · PM ──
  await tab('FM · PM'); await sleep(100);
  await btn('기출 (2024-6'); await sleep(150);
  ok('③ 기출 2024-6: 보기 7개 × 4줄, Carrier · m(t) 그림', await ev("ENC.st.kind === 'time' && ENC.st.opts.length === 7 && document.querySelectorAll('.enc-chip').length === 28 && !!document.querySelector('.enc-m') && !!document.querySelector('.enc-mod')"));
  // Tab 으로 옮겨 Space 로 고르기 (실제 키)
  await ev("document.querySelector('.enc-chip[data-row=fmHi][data-id=\"p1-\"]').focus()");
  await key(' ', 'Space', ' ');
  ok('Space → 보기 고름 (aria-pressed)', await ev("document.querySelector('.enc-chip[data-row=fmHi][data-id=\"p1-\"]').getAttribute('aria-pressed') === 'true'"));
  await key('Tab', 'Tab', '');
  ok('Tab → 옆 보기로', (await ev(act)) === 'p1');
  for (const [r, i] of [['fmLo', 'p1+'], ['pmHi', 's0'], ['pmHi', 's1'], ['pmLo', 'p1']]) await ev(`document.querySelector('.enc-chip[data-row=${r}][data-id="${i}"]').click()`);
  await ev("document.querySelector('.enc-chip[data-row=pmLo][data-id=\"p1\"]').focus()");
  await enter();
  ok('보기에서 Enter → 채점, 4줄 모두 정답', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('.enc-row .h.ok').length === 4"));
  ok('풀이: FM · PM 변조 파형 그림 + 점프 설명', await ev("document.querySelectorAll('.pr-answer .enc-mod').length === 3 && document.querySelector('.pr-answer').textContent.includes('뚝 떨어짐')"));
  await shot('pc-5-angle-ok.png', true);
  await ev("document.activeElement && document.activeElement.blur(); 1");
  await enter();
  ok('Enter → 다음 문제', await ev("!ENC.st.marks"));
  await opt('고 · 저주파 시간'); await sleep(50);
  await btn('기출 (2024-6'); await sleep(100);
  for (const [r, i] of [['fmHi', 's0'], ['fmHi', 's1'], ['fmLo', 'p1+'], ['pmHi', 'p1-'], ['pmLo', 's1']]) await ev(`document.querySelector('.enc-chip[data-row=${r}][data-id="${i}"]').click()`);
  await btn('채점하기'); await sleep(100);
  const why3 = await ev(resText);
  ok('FM 칸에 PM 답 · PM 칸에 FM 답 · 점프 순간 안내', why3.includes('1 / 4') && why3.includes('FM 은 기울기가 아니라') && why3.includes('PM 은 m(t) 값이 아니라') && why3.includes('떨어지는 순간'), why3.slice(0, 300));
  await shot('pc-6-angle-mistake.png');
  await btn('파형 고르기 (p.65'); await sleep(150);
  ok('파형 고르기: 사인 m(t) + 파형 보기 3개 (m(t) 와 시간축 맞춤)', await ev("ENC.st.kind === 'wave' && document.querySelectorAll('button.enc-pickb').length === 3 && (() => { const a = document.querySelector('.enc-pickm svg').getBoundingClientRect(), b = document.querySelector('button.enc-pickb svg').getBoundingClientRect(); return Math.abs(a.left - b.left) < 2 && Math.abs(a.width - b.width) < 2; })()"));
  const ans3 = await ev('ENC.st.c.order.indexOf(ENC.st.c.ask)');
  await ev("document.activeElement && document.activeElement.blur(); 1");
  await digit(ans3 + 1);
  ok('숫자 키로 정답 고르기 → 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-7-wave-pick.png', true);
  await enter();
  ok('Enter → 다음 문제', await ev("ENC.st.chosen == null"));

  // ── ④ 디지털 ──
  await tab('디지털'); await sleep(100);
  await opt('파형 → 방식'); await sleep(100);
  for (let i = 0; i < 40 && (await ev("ENC.st.c.m")) !== 'FSK'; i++) { await btn('다음 문제'); await sleep(30); }
  ok('④ 파형 → 방식: FSK 문제', (await ev("ENC.st.c.m")) === 'FSK');
  await ev("document.activeElement && document.activeElement.blur(); 1");
  await digit(3);                                     // PSK (틀림)
  ok('숫자 키 3 → PSK 고름, 커서가 비트열 칸', await ev("ENC.st.chosen === 2") && (await ev(act)) === 'bits');
  await type(await ev('ENC.st.c.bits')); await enter();
  ok('방식 틀림 → FSK · PSK 구별 안내, 비트열은 맞음', (await ev(resText)).includes('촘촘한 정도') && await ev("document.querySelector('#enc-main input.enc-in').classList.contains('ok')"));
  await shot('pc-8-digital-wave.png');
  await ev("document.activeElement && document.activeElement.blur(); 1");
  await digit(2);
  await ev("document.querySelector('#enc-main input.enc-in').focus()"); await enter();
  ok('고쳐서 2(FSK) → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await opt('계산'); await sleep(100);
  await btn('수업 예제 (p.35'); await sleep(100);
  ok('계산: 8-QAM Baud 8 → Bit rate 칸', await ev("ENC.st.c.kind === 'rate' && document.querySelectorAll('#enc-main input.enc-in').length === 1"));
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  await type('64'); await enter();
  ok('Baud × S 실수 → log₂ 안내', (await ev(resText)).includes('log₂8'));
  await ev("document.activeElement.select()"); await type('24'); await enter();
  ok('24 → 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-9-calc.png');

  // ── ⑤ OX ──
  await tab('함정'); await sleep(100);
  await ev("document.activeElement && document.activeElement.blur(); 1");
  ok('⑤ OX: 1 / 10, 설정 줄 없음', await ev("document.querySelector('.enc-prog').textContent.startsWith('1 / 10') && document.querySelector('#enc-opts').textContent === ''"));
  await key('o', 'KeyO', 'o');
  ok('O 키 → 답 + 쪽 번호', await ev("!!document.querySelector('.pr-answer') && /p\\.\\d/.test(document.querySelector('.pr-answer').textContent)"));
  await shot('pc-10-trap.png');
  await enter();
  ok('Enter → 2 / 10', await ev("document.querySelector('.enc-prog').textContent.startsWith('2 / 10')"));
  for (let i = 0; i < 9; i++) { await key('x', 'KeyX', 'x'); await enter(); }
  ok('10문항 끝 → 점수', await ev("document.querySelector('.pr-result').textContent.includes('/ 10')"));
  await enter();
  ok('Enter → 새 세트', await ev("document.querySelector('.enc-prog').textContent.startsWith('1 / 10')"));

  // ── 도구 상자 (api.ts cnTopicOf: encoding → 'encoding') ──
  await tab('PCM'); await sleep(100);
  await ev("document.querySelector('#enc-main input.enc-in').focus()");
  await key('`', 'Backquote', '`'); await sleep(150);
  const hot = await ev("[...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).sort().join(',')");
  ok('` → 계산기, 신호 인코딩 강조 키 ÷ · 2^ · log2 (δ = D / 2ⁿ, L = log₂S)', hot === ['÷', '2^', 'log2'].sort().join(','), hot);
  ok('답 칸에 ` 안 찍힘', await ev("!document.querySelector('#enc-main input.enc-in').value.includes('`')"));
  await type('10/8');
  ok('계산기 10/8 = 1.25', (await ev("document.querySelector('.cnt-calc-out').textContent")) === '= 1.25');
  await key('Enter', 'Enter', '\r', 8); await sleep(100);
  ok('Shift+Enter → δ 칸에 1.25', (await ev("document.querySelector('#enc-main input[data-k=delta]').value")) === '1.25');
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → 신호 인코딩 카드 먼저(PCM 양자화)', await ev("!!document.querySelector('.cnt-formula-now') && document.querySelector('.cnt-formula-now').textContent.includes('PCM')"));
  await key('5', 'Digit5', '', 1); await sleep(150);
  const tpl = await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent");
  ok('Alt+5 연습장 → PCM 양자화 표가 처음 틀', (tpl || '').includes('PCM'), tpl);
  await shot('pc-11-toolbox.png');
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
