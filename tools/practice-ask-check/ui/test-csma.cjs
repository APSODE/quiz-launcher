// CSMA/CA 백오프 연습(11_CSMA_CA.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9344 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/11_CSMA_CA.js 컴퓨터네트워크 test-csma.cjs 1366,768
const port = process.argv[2]; const fs = require('fs');
let fail = 0, pass = 0;
const ok = (name, v, info) => { console.log((v ? '통과' : '실패') + ' · ' + name + (v || info === undefined ? '' : ' · ' + JSON.stringify(info))); if (!v) fail++; else pass++; };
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
  const tab = t => ev(`[...document.querySelectorAll('#cs-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const opt = t => ev(`[...document.querySelectorAll('#cs-opts button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const fill = async vals => { for (const v of vals) { await type(v); await enter(); } };
  // 화면의 칸 순서대로 정답 (플러그인 상태에서 읽음)
  const answers = () => ev(`[...document.querySelectorAll('#cs-main input.cs-in')].map(x => {
      const k = x.dataset.k, S = CS.st; let m;
      if ((m = k.match(/^r(\\d+)who$/))) return S.res.rounds[+m[1]].senders.join(',');
      if ((m = k.match(/^r(\\d+)at$/))) return String(S.res.rounds[+m[1]].start);
      if ((m = k.match(/^r(\\d+)c([A-Z])$/))) return String(S.res.rounds[+m[1]].after[m[2]]);
      if ((m = k.match(/^r(\\d+)m([A-Z])$/))) return String(S.res.rounds[+m[1]].mNext[m[2]]);
      if ((m = k.match(/^w(\\d+)m$/))) return String(csM(S.w.ks[+m[1]]));
      if ((m = k.match(/^w(\\d+)max$/))) return String(csMax(csM(S.w.ks[+m[1]])));
      if ((m = k.match(/^w(\\d+)wait$/))) return String(csMax(csM(S.w.ks[+m[1]])) * S.w.slot);
      return '?';
    })`);
  const focus1 = () => ev("document.querySelector('#cs-main input.cs-in').focus()");
  await sleep(1200);
  await ev("localStorage.removeItem('csOpt'); 1");

  // ── ① 시간 축 따라가기 · 수업 예제 p.20 ──
  ok('처음 탭 = ① 시간 축 따라가기 · 기본 802.11b · 2대 · 시각 칸', await ev("document.querySelector('#cs-views .active').textContent.includes('시간 축') && [...document.querySelectorAll('#cs-opts button.active')].map(b => b.textContent).join('|').includes('802.11b') && CS.opt.n === 2 && CS.opt.time === 'on'"));
  ok('채점 전 그림: 줄(A · B · C)과 Busy 만, DATA 없음', await ev("document.querySelectorAll('.cs-tl rect.busy').length === 3 && document.querySelectorAll('.cs-tl rect.data').length === 0"));
  await btn('수업 예제 (p.20'); await sleep(150);
  ok('수업 예제: 802.11b · A 5 → 7 · C 8 · 칸 11개(마지막 차례 C 는 —)', await ev("document.querySelector('.cs-given').textContent.includes('p.20') && document.querySelector('.cs-draws').textContent.replace(/\\s/g,'') === 'A5→7C8' && document.querySelectorAll('#cs-main input.cs-in').length === 11 && document.querySelectorAll('.cs-tbl td.na').length === 1"));
  await focus1();
  await type('A'); await enter();
  ok('Enter → 다음 빈칸(시작 시각)', (await ev(act)) === 'r0at');
  await fill(['150', '0', '3', 'c', '600', '4', '0', 'A', '1,070µs']);
  ok('마지막 칸 전까지 채점 안 함', await ev("!CS.st.marks"));
  await type('0'); await enter();
  ok('마지막 칸 Enter → 채점, 11칸 모두 정답 (쉼표 · µs 받음)', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('#cs-main input.ok').length === 11"), await ev("JSON.stringify([CS.st.vals, CS.st.marks, CS.st.whys])"));
  ok('그림: DATA 3 · ACK 3 · DIFS 3 · C 의 이어감(노란 원)', await ev("document.querySelectorAll('.cs-tl rect.data').length === 3 && document.querySelectorAll('.cs-tl rect.ack').length === 3 && document.querySelectorAll('.cs-tl .difst').length === 3 && document.querySelectorAll('.cs-tl circle.re').length === 2"));
  ok('풀이: 50 + 5 × 20 = 150 · 8 − 5 = 3 · 540 + 3 × 20 = 600', await ev("(() => { const t = document.querySelector('.pr-answer').textContent; return t.includes('50 + 5 × 20 = 150') && t.includes('C 8 − 5 = 3') && t.includes('540 + 3 × 20 = 600'); })()"));
  await shot('pc-1-lecture-ok.png', true);
  const sig1 = await ev("JSON.stringify(CS.st.sc)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제(커서 첫 칸)', (await ev("JSON.stringify(CS.st.sc)")) !== sig1 && (await ev(act)) === 'r0who' && await ev("!CS.st.marks"));

  // 흔한 실수 그대로
  await btn('수업 예제 (p.20'); await sleep(100);
  await focus1();
  await fill(['A', '100', '0', '8', 'A', '560', '7', '0', 'A', '1070']);
  await type('0'); await enter();
  const why = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('실수 5칸: DIFS 빠뜨림 · 안 줄임 · 새로 뽑은 A 를 먼저 · ACK 빠뜨림', !!why && why.includes('6 / 11') && why.includes('DIFS 를 먼저') && why.includes('줄었습니다') && why.includes('이어 가는 C') && why.includes('ACK 가 끝나야'), why && why.slice(0, 300));
  ok('채점 뒤 커서 = 첫 틀린 칸, 그림은 맞힌 차례 없음 → DATA 0', (await ev(act)) === 'r0at' && await ev("document.querySelectorAll('.cs-tl rect.data').length === 0"));
  await shot('pc-2-mistakes.png');
  await ev("document.activeElement.select()"); await type('150');
  await ev("(() => { const i = document.querySelector('#cs-main input[data-k=r0cC]'); i.focus(); i.select(); })()"); await type('3'); await enter(1 << 1);
  ok('차례 1 을 고치고 Ctrl+Enter → 차례 1 까지 그림(DATA 1)', await ev("document.querySelectorAll('.cs-tl rect.data').length === 1 && document.querySelectorAll('#cs-main input.ng').length === 3"));

  // ── 설정 ──
  await opt('카운터만'); await sleep(100);
  ok('시각 칸 끄기 → 시작 열 사라짐 · 저장', await ev("!document.querySelector('#cs-main input[data-k=r0at]') && !document.querySelector('.cs-tbl').textContent.includes('시작') && JSON.parse(localStorage.getItem('csOpt')).time === 'off'"));
  await opt('3대'); await sleep(100);
  ok('3대 → D 열 · 단말 3 · 새 문제', await ev("CS.st.sc.st.length === 3 && document.querySelector('.cs-tbl').textContent.includes('D') && !CS.st.marks"));
  await focus1(); await fill(await answers());
  ok('3대 · 카운터만: Enter 흐름으로 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-3-three-counteronly.png', true);
  await opt('시각(µs)도'); await opt('2대'); await opt('802.11a'); await sleep(100);
  ok('802.11a → 슬롯 9 · DIFS 34', await ev("CS.st.sc.slot === 9 && CS.st.sc.difs === 34 && document.querySelector('.cs-given').textContent.includes('802.11a')"));
  await btn('풀이 보기'); await sleep(100);
  ok('풀이 보기 → 그림 전부', await ev("document.querySelectorAll('.cs-tl rect.data').length === CS.st.res.rounds.length && !!document.querySelector('.pr-answer')"));
  await opt('802.11b'); await sleep(50);

  // ── ② 경쟁 창 표 ──
  await tab('경쟁 창'); await sleep(100);
  ok('② 4줄 × 3칸 · 충돌 0 줄 있음', await ev("document.querySelectorAll('#cs-main input.cs-in').length === 12 && document.querySelector('.cs-tbl').textContent.includes('처음')"));
  const A2 = await answers();
  const bad2 = A2.slice(); bad2[1] = String(+A2[1] + 1);           // 첫 줄 최대값에 2^m (−1 빠뜨림)
  await focus1(); await fill(bad2);
  ok('② 2^m 쓰면 −1 안내 · 11/12', await ev("document.querySelector('.pr-result.bad').textContent.includes('2^m − 1') && document.querySelector('.pr-result.bad').textContent.includes('11 / 12')"));
  await shot('pc-4-window-mistake.png');
  await ev("document.activeElement.select()"); await type(A2[1]); await enter();
  ok('② 고치고 Enter → 모두 정답 · 풀이 표', await ev("!!document.querySelector('.pr-result.good') && document.querySelector('.pr-answer').textContent.includes('2^m − 1')"));

  // ── ③ 충돌 따라가기 ──
  await tab('충돌'); await sleep(150);
  ok('③ 두 단말 · 첫 차례 충돌 · 타임아웃 값 · m 칸', await ev("CS.st.sc.st.length === 2 && CS.st.res.rounds[0].collide && document.querySelector('.cs-given').textContent.includes('타임아웃') && !!document.querySelector('#cs-main input[data-k=r0mA]')"));
  const A3 = await answers();
  const bad3 = A3.slice(), keys3 = await ev("[...document.querySelectorAll('#cs-main input.cs-in')].map(x => x.dataset.k)");
  bad3[keys3.indexOf('r0who')] = 'A'; bad3[keys3.indexOf('r0mA')] = '1';
  await focus1(); await fill(bad3);
  const why3 = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('③ 하나만 → 충돌 안내 · m 1 → 5 에서 시작 안내', !!why3 && why3.includes('충돌합니다') && why3.includes('5 에서 시작'), why3 && why3.slice(0, 300));
  for (const k of ['r0who', 'r0mA']) { await ev(`(() => { const i = document.querySelector('#cs-main input[data-k=${k}]'); i.focus(); i.select(); })()`); await type(A3[keys3.indexOf(k)]); }
  await enter(1 << 1);
  ok('③ 고치고 → 모두 정답 · 그림에 충돌 DATA · 타임아웃 선', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('.cs-tl rect.data.bad').length === 2 && document.querySelectorAll('.cs-tl line.to').length === 2"));
  ok('③ 풀이에 m = 6 → 0 ~ 63', await ev("document.querySelector('.pr-answer').textContent.includes('m = 6 → 0 ~ 63')"));
  await shot('pc-5-collide.png', true);

  // ── ④ 함정 OX ──
  await tab('함정'); await sleep(100);
  await ev("document.activeElement && document.activeElement.blur(); 1");
  ok('④ 1 / 10, 설정 줄 숨김', await ev("document.querySelector('.cs-prog').textContent.startsWith('1 / 10') && document.querySelector('#cs-opts').textContent === ''"));
  await key('o', 'KeyO', 'o');
  ok('O 키 → 답 + 쪽 번호', await ev("!!document.querySelector('.pr-answer') && /p\\.\\d/.test(document.querySelector('.pr-answer').textContent)"));
  await shot('pc-6-trap.png');
  await enter();
  ok('Enter → 2 / 10', await ev("document.querySelector('.cs-prog').textContent.startsWith('2 / 10')"));
  for (let i = 0; i < 9; i++) { await key('x', 'KeyX', 'x'); await enter(); }
  ok('10문항 끝 → 점수', await ev("document.querySelector('.pr-result').textContent.includes('/ 10')"));
  await enter();
  ok('Enter → 새 세트', await ev("document.querySelector('.cs-prog').textContent.startsWith('1 / 10')"));

  // ── 도구 상자 연결 (api.ts cnTopicOf: csma → 'csma') ──
  await tab('시간 축'); await sleep(100);
  await focus1();
  await key('`', 'Backquote', '`'); await sleep(150);
  const hot = await ev("[...document.querySelectorAll('.cnt-calc-keys button.hot')].map(b => b.textContent).sort().join(',')");
  ok('` → 계산기 · 강조 키 2^ · × · + (시각 = DIFS 끝 + 카운터 × 슬롯)', hot === ['2^', '×', '+'].sort().join(','), hot);
  ok('답 칸에 ` 안 찍힘', await ev("!document.querySelector('#cs-main input.cs-in').value.includes('`')"));
  await type('540+3*20');
  ok('계산기 540+3×20 = 600', (await ev("document.querySelector('.cnt-calc-out').textContent")) === '= 600', await ev("document.querySelector('.cnt-calc-out').textContent"));
  await key('Enter', 'Enter', '\r', 8); await sleep(100);
  ok('Shift+Enter → 마지막 답 칸에 600', (await ev("document.querySelector('#cs-main input[data-k=r0who]').value")) === '600');
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → 지금 연습 = 다중 접근 · 무선, 첫 카드 802.11 백오프 타이머', await ev("!!document.querySelector('.cnt-formula-now') && document.querySelector('.cnt-formula-now').textContent.includes('무선') && document.querySelector('.cnt-formula-now .cnt-formula-card h4').textContent.includes('백오프')"));
  ok('둘째 카드 = CSMA/CA 1 · 2단계 · ACK', await ev("(document.querySelectorAll('.cnt-formula-now .cnt-formula-card h4')[1] || {}).textContent === 'CSMA/CA 1 · 2단계 · ACK'"), await ev("(document.querySelectorAll('.cnt-formula-now .cnt-formula-card h4')[1] || {}).textContent"));
  await shot('pc-7-toolbox.png');
  await key('5', 'Digit5', '', 1); await sleep(150);
  ok('Alt+5 연습장 → CSMA/CA 표가 처음 틀', ((await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent")) || '') === 'CSMA/CA', await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent"));
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));
  ok('AI 질문 보낸 글 없음(검사 중 질문 안 함)', await ev("window.__sent.length === 0"));

  console.log(fail ? `\n통과 ${pass} · 실패 ${fail}건` : `\n모두 통과 (${pass})`);
  ws.close(); process.exit(fail ? 1 : 0);
})();
