// IP 단편화 연습(7_IP_단편화.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9334 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/7_IP_단편화.js 컴퓨터네트워크 test-frag.cjs 1366,768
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
  await ev("localStorage.removeItem('fgOpt'); 1");

  // ── ① 기출형 ──
  ok('처음 탭 = ① 기출형', await ev("document.querySelector('#fg-views .active').textContent.includes('기출형')"));
  ok('칸 수 = 조각 수 × 4', await ev("document.querySelectorAll('#fg-main input.fg-in').length === FG.st.res.frags.length * 4"));
  await btn('기출 (2018'); await sleep(150);
  ok('기출 2018: 4000B · ID 422 · MTU 1500', await ev("FG.st.c.total === 4000 && FG.st.c.id === 422 && FG.st.c.mtu === 1500 && document.querySelector('.fg-given').textContent.includes('2018')"));
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  await type('1500'); await enter();
  ok('Enter → 다음 빈칸(ID)', (await ev(act)) === 'b0id');
  await fill(['422', '1', '0', '1500', '422', '1', '185', '1040', '422', '0']);
  ok('마지막 칸 전까지 채점 안 함', await ev("!FG.st.marks"));
  await type('370'); await enter();
  ok('마지막 칸 Enter → 채점, 모두 정답', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('#fg-main input.ok').length === 12"));
  ok('풀이: 데이터 범위 0 ~ 1479 · 1480 ~ 2959 · 2960 ~ 3979', await ev("(() => { const t = document.querySelector('.pr-answer').textContent; return t.includes('0 ~ 1479') && t.includes('1480 ~ 2959') && t.includes('2960 ~ 3979'); })()"));
  await shot('pc-1-basic-ok.png');
  const sig1 = await ev("JSON.stringify(FG.st.c)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제(커서 첫 칸)', (await ev("JSON.stringify(FG.st.c)")) !== sig1 && (await ev(act)) === 'b0len' && await ev("!FG.st.marks"));

  // 2021 선배 오답 그대로 → 실수 안내
  await btn('기출 (2018'); await sleep(100);       // 2021 (기출 버튼은 차례로 돈다)
  ok('기출 2021: ID 123', await ev("FG.st.c.id === 123"));
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  await fill(['1480', '123', '1', '185', '1480', '123', '1', '185', '1020', '123', '0']);
  await type('127.5'); await enter();
  const why = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('2021 오답 → 6칸 틀림 · 헤더 20 안내 · 조각 크기 ÷ 8 안내', !!why && why.includes('7 / 12') && why.includes('헤더 20 을 더하지') && why.includes('조각 크기가 아니라 시작 바이트'), why && why.slice(0, 200));
  ok('틀린 칸 5개(Length 3 · Offset 2)', (await ev("document.querySelectorAll('#fg-main input.ng').length")) === 5);
  ok('채점 뒤 커서가 첫 틀린 칸', (await ev(act)) === 'b0len');
  await shot('pc-2-basic-mistakes.png');
  // 고쳐서 다시
  await ev("document.activeElement.select()"); await type('1500'); await enter(1 << 1);      // Ctrl+Enter = 바로 채점
  ok('Ctrl+Enter 다시 채점 → 틀린 칸 4개', (await ev("document.querySelectorAll('#fg-main input.ng').length")) === 4);

  // ── 설정: 3비트 ──
  await ev("[...document.querySelectorAll('#fg-opts button')].find(b => b.textContent.includes('3비트')).click()"); await sleep(100);
  ok('3비트 설정 → Flag 칸 자리표시 001 · 머리 (0 DF MF) · 저장', await ev("document.querySelector('#fg-main input[data-k=b0flag]').placeholder === '001' && document.querySelector('.fg-tbl').textContent.includes('0 DF MF') && JSON.parse(localStorage.getItem('fgOpt')).flag === 'bits'"));
  await ev("(() => { const i = document.querySelector('#fg-main input[data-k=b0flag]'); i.value = ''; FG.st.vals.b0flag = ''; i.focus(); })()");
  await type('1'); await enter(1 << 1);
  ok('3비트 설정에서 1 → 3비트 안내', await ev("document.querySelector('.pr-result.bad').textContent.includes('3비트 표기')"));
  await ev("[...document.querySelectorAll('#fg-opts button')].find(b => b.textContent.includes('MF 한 자리')).click()"); await sleep(100);

  // ── ② 다시 쪼개기 (탭 전환) ──
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('다시 쪼개기')).click()"); await sleep(100);
  ok('탭 전환 → ② 다시 쪼개기', await ev("document.querySelector('#fg-views .active').textContent.includes('다시 쪼개기') && !!document.querySelector('.fg-tbl tr.pick')"));
  await btn('수업 예제 (p.4-11'); await sleep(100);
  ok('수업 예제 p.4-11: 1차 표 1420/1420/1220, 단편 2 를 MTU 820 으로', await ev("document.querySelector('.fg-given').textContent.includes('MTU 820') && [...document.querySelectorAll('.fg-tbl')][0].textContent.includes('1220')"));
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  await fill(['820', '14,567', '1', '175', '620', '14567', '0']);
  await type('275'); await enter();
  ok('2.2 에 MF 0 → 모두 MF 1 안내(p.4-11)', await ev("document.querySelector('.pr-result.bad').textContent.includes('모두 MF = 1')"));
  await shot('pc-3-refrag-mistake.png');
  await ev("(() => { const i = document.querySelector('#fg-main input[data-k=r1flag]'); i.focus(); i.select(); })()");
  await type('1'); await enter();
  ok('고치고 Enter → 모두 정답 (14,567 쉼표도 받음)', await ev("!!document.querySelector('.pr-result.good')"));
  ok('풀이: 원본 기준 1400 ÷ 8 = 175 · 2200 ÷ 8 = 275', await ev("document.querySelector('.pr-answer').textContent.includes('2200 ÷ 8 = 275')"));
  await shot('pc-4-refrag-ok.png', true);

  // ── ③ 거꾸로 ──
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('거꾸로')).click()"); await sleep(100);
  ok('③ 거꾸로: 헤더 상자 + 질문 5개', await ev("!!document.querySelector('.fg-hd') && document.querySelectorAll('#fg-main input.fg-in').length === 5"));
  const r = await ev("JSON.stringify(FG.st.r)"), R = JSON.parse(r);
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  await type(String(R.data + 20)); await enter();   // 데이터 칸에 Length 그대로(실수)
  await fill([String(R.start), String(R.end), R.last ? 'O' : 'X']);
  await type(String(R.last ? R.origTotal : R.nextOff)); await enter();
  ok('거꾸로: 데이터 칸 실수 → 헤더 포함 안내, 나머지 맞음', await ev("document.querySelector('.pr-result.bad').textContent.includes('헤더 포함') && document.querySelectorAll('#fg-main input.ok').length === 4"));
  await shot('pc-5-reverse.png');
  await ev("document.activeElement.select()"); await type(String(R.data)); await enter();
  ok('고치고 Enter → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  const sig3 = await ev("JSON.stringify(FG.st.h)");
  await enter();
  ok('Enter → 다음 문제', (await ev("JSON.stringify(FG.st.h)")) !== sig3 || (await ev("!FG.st.marks")));

  // ── ④ 함정 OX (O/X 키, Enter) ──
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('함정')).click()"); await sleep(100);
  await ev("document.activeElement && document.activeElement.blur(); 1");
  ok('④ 함정 OX: 1 / 10, 설정 줄 숨김', await ev("document.querySelector('.fg-prog').textContent.startsWith('1 / 10') && document.querySelector('#fg-opts').textContent === ''"));
  await key('o', 'KeyO', 'o');
  ok('O 키 → 답 표시 + 쪽 번호', await ev("!!document.querySelector('.pr-answer') && /p\\.4-\\d/.test(document.querySelector('.pr-answer').textContent)"));
  await shot('pc-6-trap.png');
  await enter();
  ok('Enter → 2 / 10', await ev("document.querySelector('.fg-prog').textContent.startsWith('2 / 10')"));
  for (let i = 0; i < 9; i++) { await key('x', 'KeyX', 'x'); await enter(); }
  ok('10문항 끝 → 점수', await ev("document.querySelector('.pr-result').textContent.includes('/ 10')"));
  await enter();
  ok('Enter → 새 세트', await ev("document.querySelector('.fg-prog').textContent.startsWith('1 / 10')"));

  // ── 설정: 조각 개수도 직접 정하기 ──
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('기출형')).click()"); await sleep(100);
  ok('기본 설정 = 조각 개수 미리 보여 주기(행 수 고정, ＋ 버튼 없음)', await ev("[...document.querySelectorAll('#fg-opts button.active')].some(b => b.textContent.includes('미리 보여')) && !document.querySelector('.fg-rows')"));
  await ev("[...document.querySelectorAll('#fg-opts button')].find(b => b.textContent.includes('직접 정하기')).click()"); await sleep(100);
  ok('직접 정하기 → 1행(칸 4개)에서 시작 · 조각 1개 · 저장', await ev("document.querySelectorAll('#fg-main input.fg-in').length === 4 && document.querySelector('.fg-cnt').textContent.includes('1') && JSON.parse(localStorage.getItem('fgOpt')).count === 'self' && document.querySelector('.fg-given').textContent.includes('조각 개수도 직접')"));
  const F = JSON.parse(await ev("JSON.stringify(FG.st.res.frags)"));
  const rowVals = f => [String(f.len), String(f.id), String(f.mf), String(f.off)];
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  await fill(rowVals(F[0]));
  const w1 = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('1행만 채우고 Enter → 채점, 조각 개수 모자람 안내 · 개수 칸 빨강', !!w1 && w1.includes('조각 개수') && w1.includes('모자라요') && await ev("document.querySelector('.fg-cnt').classList.contains('ng')"), w1 && w1.slice(0, 160));
  for (let i = 1; i < F.length; i++) {
    await btn('＋ 조각 추가'); await sleep(80);
    ok(`＋ → ${i + 1}행 · 새 행 첫 칸에 커서 · 채점 표시 지움`, (await ev(act)) === `b${i}len` && await ev("!FG.st.marks && !document.querySelector('.pr-result')"));
    await fill(rowVals(F[i]));
  }
  ok(`${F.length}행 다 채우고 Enter → 개수 포함 모두 정답 (${F.length * 4 + 1}칸)`, await ev(`!!document.querySelector('.pr-result.good') && document.querySelector('.pr-result.good').textContent.includes('${F.length * 4 + 1} / ${F.length * 4 + 1}') && document.querySelector('.fg-cnt').classList.contains('ok')`));
  await shot('pc-8-count-self-ok.png');
  await btn('＋ 조각 추가'); await sleep(80);
  await fill(['20', String(F[0].id), '0']); await type('999'); await enter(1 << 1);
  const w2 = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('한 행 더 → 너무 많음 안내 · 남는 행 4칸 빨강 · 안내 목록엔 개수 줄 하나만', !!w2 && w2.includes('너무 많아요') && !w2.includes('필요 없어요') && (await ev(`document.querySelectorAll('#fg-main tr:nth-child(${F.length + 2}) input.ng').length`)) === 4 && (await ev("document.querySelectorAll('.fg-why li').length")) === 1, w2 && w2.slice(0, 160));
  await shot('pc-9-count-self-toomany.png');
  await btn('－ 마지막 조각 빼기'); await sleep(80);
  ok('－ → 다시 ' + F.length + '행 · 지운 행 값 사라짐', await ev(`document.querySelectorAll('#fg-main input.fg-in').length === ${F.length * 4} && !('b${F.length}len' in FG.st.vals)`));
  await ev("document.querySelector('#fg-main input.fg-in').focus()"); await enter(1 << 1);
  ok('Ctrl+Enter 다시 채점 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('다시 쪼개기')).click()"); await sleep(100);
  ok('② 다시 쪼개기도 직접 정하기: 1행 · 행 이름 j.1', await ev("document.querySelectorAll('#fg-main input.fg-in').length === 4 && [...document.querySelectorAll('.fg-tbl')][1].textContent.includes(FG.st.c.pick + '.1')"));
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('거꾸로')).click()"); await sleep(100);
  ok('③ 거꾸로에는 조각 개수 설정 줄 없음', await ev("!document.querySelector('#fg-opts').textContent.includes('조각 개수')"));
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('기출형')).click()"); await sleep(100);
  await ev("[...document.querySelectorAll('#fg-opts button')].find(b => b.textContent.includes('미리 보여')).click()"); await sleep(100);
  ok('미리 보여 주기로 되돌림 → 칸 수 = 조각 수 × 4', await ev("document.querySelectorAll('#fg-main input.fg-in').length === FG.st.res.frags.length * 4 && !document.querySelector('.fg-rows')"));

  // ── 도구 상자 연결 (api.ts cnTopicOf: frag → 'frag') ──
  await ev("[...document.querySelectorAll('#fg-views button')].find(b => b.textContent.includes('기출형')).click()"); await sleep(100);
  await ev("document.querySelector('#fg-main input.fg-in').focus()");
  await key('`', 'Backquote', '`');
  await sleep(150);
  ok('` → 계산기, 단편화 강조 키 ÷8 · 올림 · 버림', (await ev("[...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).sort().join(',')")) === ['÷8','올림','버림'].sort().join(','), await ev("[...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).join(',')"));
  ok('답 칸에 ` 안 찍힘', await ev("!document.querySelector('#fg-main input.fg-in').value.includes('`')"));
  await type('2960/8');
  ok('계산기 2960/8 = 370', (await ev("document.querySelector('.cnt-calc-out').textContent")) === '= 370');
  await key('Enter', 'Enter', '\r', 8);       // Shift+Enter = 답 칸에 넣기
  await sleep(100);
  ok('Shift+Enter → 마지막 답 칸에 370', (await ev("document.querySelector('#fg-main input[data-k=b0len]').value")) === '370');
  await key('5', 'Digit5', '', 1); await sleep(150);
  ok('Alt+5 연습장 → 단편화 표 틀', await ev("document.querySelector('.cnt-scratch-tpls .on').textContent === '단편화'"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → IP 단편화 카드 먼저', await ev("document.querySelector('.cnt-formula-now') && document.querySelector('.cnt-formula-now').textContent.includes('단편')"));
  await shot('pc-7-toolbox.png');
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
