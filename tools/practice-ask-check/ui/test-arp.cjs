// ARP · 스위치 · 헤더 연습(8_ARP_스위치_헤더.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9341 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/8_ARP_스위치_헤더.js 컴퓨터네트워크 test-arp.cjs 1366,768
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
  await ev("localStorage.removeItem('arOpt'); 1");
  const tabBtn = t => ev(`[...document.querySelectorAll('#ar-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const res = () => ev("(document.querySelector('#ar-main .pr-result') || {}).textContent || ''");
  const focusK = k => ev(`(() => { const i = document.querySelector('#ar-main input[data-k="${k}"]'); i.focus(); i.select(); return 1; })()`);
  const clearK = async k => { await focusK(k); await key('Backspace', 'Backspace', ''); };

  // ── ① 기출형 ──
  ok('처음 탭 = ① 기출형, 질문 4개 · 그림 상자', await ev("document.querySelector('#ar-views .active').textContent.includes('기출형') && document.querySelectorAll('#ar-main .ar-q').length === 4 && !!document.querySelector('.ar-topo .rt')"));
  await btn('기출 (2018'); await sleep(150);
  ok('기출 2018: 허브 LAN 3개 · 모든 컴퓨터 간', await ev("AR.st.c.tag.includes('2018') && document.querySelectorAll('.ar-topo .ar-box').length === 4 && document.querySelector('.ar-given').textContent.includes('모든 컴퓨터들 간')"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['E', 'e', 'R3', 'r3']);
  ok('빈 행 첫 칸에서 Enter 전: 3행 IP 칸', (await ev(act)) === 'q0r2a');
  await enter();
  ok('빈 행에서 Enter → 다음 표(②) 첫 칸으로', (await ev(act)) === 'q1r0a');
  await fill(['A', 'a', 'B', 'b']); await enter();
  ok('② 끝 → ③ 헤더 첫 칸', (await ev(act)) === 'q2h0sip');
  await fill(['A', 'C', 'a', 'r1', 'A', 'C', 'r2', 'c']);
  ok('③ 끝 → ④ 표 첫 칸', (await ev(act)) === 'q3r0a');
  await fill(['b', '1', 'a', '1', 'C', '2', 'd', '2', 'f', '3', 'e', '3']);
  ok('2018 끝 칸에서 Enter → 채점, 모두 정답(순서 · 대소문자 상관없음)', await ev("!!document.querySelector('.pr-result.good')"), await res());
  ok('풀이: 통신 구간 · 답', await ev("document.querySelector('.pr-answer').textContent.includes('E – e, R3 – r3')"));
  await shot('pc-1-exam2018-ok.png', true);
  const sig = await ev("JSON.stringify(AR.st.c.T)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제', (await ev("JSON.stringify(AR.st.c.T)")) !== sig || (await ev("!AR.st.marks")));

  // 2020: 흔한 실수 세 가지
  await btn('기출 (2020'); await sleep(150);
  ok('기출 2020: A - 스위치 - 라우터 - B 직결', await ev("AR.st.c.tag.includes('2020') && document.querySelector('.ar-topo').textContent.includes('직접 연결')"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['A', 'a', 'B', 'b']); await enter();               // 라우터 인터페이스1 ARP 에 B (다른 LAN)
  await fill(['a', '1', 'r1', '2', 'b', '2']); await enter();    // 스위치에 b (다른 LAN MAC)
  await fill(['A', 'B', 'a', 'b']);                              // B 수신 Source MAC 에 a (첫 구간 MAC)
  const r20 = await res();
  ok('2020 실수: 라우터 ARP 에 다른 LAN B → 그 LAN 노드만 안내', r20.includes('노드만'), r20.slice(0, 300));
  ok('2020 실수: 스위치에 다른 LAN b → 라우터를 지나면 r1 안내', r20.includes('라우터를 지나면'), r20.slice(0, 300));
  ok('2020 실수: 받은 헤더 출발 MAC a → r2 로 바뀜 안내(s.16)', r20.includes('s.16'));
  ok('틀린 행은 빨간 줄, 맞은 행은 초록 줄', await ev("document.querySelectorAll('#ar-main tr.ng').length === 2 && document.querySelectorAll('#ar-main tr.ok').length === 3"));
  ok('채점 뒤 첫 틀린 칸에 커서', (await ev(act)) === 'q0r1a');
  await shot('pc-2-exam2020-mistakes.png');
  await clearK('q0r1a'); await clearK('q0r1b'); await clearK('q1r2a'); await clearK('q1r2b');
  await focusK('q2h0smac'); await type('r2'); await enter(1 << 1);
  ok('고치고 Ctrl+Enter → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"), await res());

  // 2021 · 2024
  await btn('기출 (2021'); await sleep(150);
  ok('기출 2021: A와 D, A와 C 간에만 · 질문 ①②에 A 와 라우터 인터페이스 1', await ev("document.querySelector('.ar-given').textContent.includes('A와 D 간에, A와 C 간에만') && document.querySelectorAll('.ar-q')[1].textContent.includes('라우터 인터페이스 1')"));
  await btn('기출 (2024'); await sleep(150);
  ok('기출 2024: ② 는 ③ 전 상태(불포함) · ④ 는 ③ 포함으로 못 박음', await ev("document.querySelectorAll('.ar-q')[1].querySelector('.ar-tag.no').textContent.includes('불포함') && document.querySelectorAll('.ar-q')[3].querySelector('.ar-tag:not(.no)').textContent.includes('포함')"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['R1']);
  ok('게이트웨이 칸 Enter → ② 표', (await ev(act)) === 'q1r0a');
  await fill(['A', 'a', 'B', 'b', 'C', 'c']); await enter();      // 불포함인데 C 를 넣음
  await fill(['C', 'F', 'r2', 'f']);
  await fill(['a', '1', 'b', '2', 'c', '3', 'r1', '4']); await enter();
  const r24 = await res();
  ok('2024 ② 에 C-c → 불포함 조건 안내, 나머지 맞음', r24.includes('불포함') && await ev("document.querySelectorAll('#ar-main input.ar-in.ng').length === 2"), r24.slice(0, 300));
  await shot('pc-3-exam2024-incl.png', true);
  await clearK('q1r2a'); await clearK('q1r2b'); await enter(1 << 1);
  ok('C-c 지우고 Ctrl+Enter → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"), await res());

  // 무작위 문제: 정답을 키로 쳐서 만점
  for (let t = 0; t < 3; t++) {
    await btn('다음 문제'); await sleep(120);
    const qs = JSON.parse(await ev("JSON.stringify(AR.st.c.qs.map(q => ({ t: q.t, at: q.at, ans: arQAnswer(AR.st.c, q) })))"));
    await ev("document.querySelector('#ar-main input.ar-in').focus()");
    for (const q of qs) {
      if (q.t === 'gw') { await fill([q.ans]); continue; }
      if (q.t === 'hdr') { for (const h of q.ans) await fill([h.sip, h.dip, h.smac, h.dmac]); continue; }
      for (const e of q.ans) await fill([String(e[0]), String(e[1])]);
      if (q.ans.length < (q.t === 'arp' ? 4 : 6)) await enter();
    }
    if (!(await ev("!!AR.st.marks"))) await enter(1 << 1);
    ok(`무작위 기출형 #${t + 1} 정답을 쳐서 만점`, await ev("!!document.querySelector('.pr-result.good')"), (await res()).slice(0, 300));
  }

  // ── ② 구간별 헤더 ──
  await tabBtn('구간별'); await sleep(120);
  ok('② 탭: 설정 줄(묻는 구간) · 구간 그림', await ev("document.querySelector('#ar-opts').textContent.includes('모든 구간') && !!document.querySelector('.ar-chain .nd.pc')"));
  await btn('기출 (2025'); await sleep(120);
  ok('2025 예제: 보낸 것 · 받은 것 2행, 가운데 생략', await ev("document.querySelectorAll('#ar-main tr td.k').length === 2 && document.querySelector('.ar-chain .gap') !== null"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['202.31.20.66', '210.92.10.33', '66', '65', '202.31.20.66', '210.92.10.33', '66', '65']);
  const r25 = await res();
  ok('2025 PDF 학생 답(수신 66 · 65) → 구간마다 · 첫 구간 안내', r25.includes('구간마다') && r25.includes('첫 구간'), r25.slice(0, 300));
  await shot('pc-4-hop2025-mistake.png');
  await focusK('h1smac'); await type('34'); await enter(); await ev("document.activeElement.select()"); await type('33'); await enter();
  ok('34 · 33 으로 고치고 Enter → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"), await res());
  await enter();
  ok('Enter → 무작위 문제(모든 구간 행)', await ev("document.querySelectorAll('#ar-main tr td.k').length === AR.st.rows.length && !AR.st.ch.gap"));
  const rows = JSON.parse(await ev("JSON.stringify(AR.st.rows)"));
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  for (const r of rows) await fill([r.sip, r.dip, r.smac, r.dmac]);
  ok(`무작위 ${rows.length}구간 모두 정답`, await ev("!!document.querySelector('.pr-result.good')"), await res());
  await shot('pc-5-hop-random-ok.png', true);
  await ev("[...document.querySelectorAll('#ar-opts button')].find(b => b.textContent.includes('기출형')).click()"); await sleep(120);
  ok('설정 "보낸 것 · 받은 것만" → 2행 이하 · 저장', await ev("document.querySelectorAll('#ar-main tr td.k').length <= 2 && JSON.parse(localStorage.getItem('arOpt')).hopRows === 'ends'"));
  await ev("[...document.querySelectorAll('#ar-opts button')].find(b => b.textContent.includes('모든 구간')).click()"); await sleep(80);

  // ── ③ 스위치 학습 ──
  await tabBtn('스위치 학습'); await sleep(120);
  ok('③ 탭: 설정 줄 없음 · 프레임 표', await ev("document.querySelector('#ar-opts').textContent === '' && document.querySelectorAll('#ar-main input[data-k^=f]').length === AR.st.run.length"));
  await btn('수업 예제 (p.6-77'); await sleep(120);
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill(['플러딩', '1', 'A', '1', "A'", '4']); await enter();
  ok('p.6-77: 플러딩 → 포트 1, 표 A 1 · A\' 4 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"), await res());
  // 무작위: 첫 프레임에 목적지 포트를 적는 실수
  for (let t = 0; t < 20; t++) { await btn('다음 문제'); await sleep(60); if (await ev("(() => { const r = AR.st.run[0], p = Object.keys(AR.st.c.sw.ports).find(k => AR.st.c.sw.ports[k].includes(r.d)); return +p !== r.inP; })()")) break; }
  const L = JSON.parse(await ev("JSON.stringify({ run: AR.st.run, ports: AR.st.c.sw.ports })"));
  const dp = Object.keys(L.ports).find(k => L.ports[k].includes(L.run[0].d));
  const actTxt = a => a === 'flood' ? '플러딩' : a === 'drop' ? '버림' : String(a);
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await fill([dp].concat(L.run.slice(1).map(r => actTxt(r.act))));
  const fin = L.run[L.run.length - 1].table;
  for (const m of Object.keys(fin)) await fill([m, String(fin[m])]);
  if (Object.keys(fin).length < 6) await enter();
  const rl = await res();
  ok('③ 첫 프레임에 목적지 포트 → 배운 적 없음 · 플러딩 안내, 나머지 맞음', rl.includes('배운 적이 없어요') && await ev("document.querySelectorAll('#ar-main input.ar-in.ng').length === 1"), rl.slice(0, 300));
  await shot('pc-6-learn-mistake.png', true);

  // ── ④ 함정 OX ──
  await tabBtn('함정'); await sleep(100);
  await ev("document.activeElement && document.activeElement.blur(); 1");
  ok('④ 함정 OX: 1 / 10', await ev("document.querySelector('.ar-prog').textContent.startsWith('1 / 10')"));
  await key('o', 'KeyO', 'o');
  ok('O 키 → 답 · 쪽 번호', await ev("!!document.querySelector('.pr-answer') && /p\\.6-|s\\.\\d/.test(document.querySelector('.pr-answer').textContent)"));
  await shot('pc-7-trap.png');
  await enter();
  ok('Enter → 2 / 10', await ev("document.querySelector('.ar-prog').textContent.startsWith('2 / 10')"));
  for (let i = 0; i < 9; i++) { await key('x', 'KeyX', 'x'); await enter(); }
  ok('10문항 끝 → 점수', await ev("document.querySelector('.pr-result').textContent.includes('/ 10')"));
  await enter();
  ok('Enter → 새 세트', await ev("document.querySelector('.ar-prog').textContent.startsWith('1 / 10')"));

  // ── 도구 상자 연결 (api.ts cnTopicOf: arp → 'arp') ──
  await tabBtn('기출형'); await sleep(100);
  await ev("document.querySelector('#ar-main input.ar-in').focus()");
  await key('`', 'Backquote', '`'); await sleep(150);
  ok('` → 계산기 열림 · 답 칸에 ` 안 찍힘', await ev("!!document.querySelector('.cnt-calc-out') && !document.querySelector('#ar-main input.ar-in').value.includes('`')"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → ARP · 스위치 카드 먼저', await ev("document.querySelector('.cnt-formula-now') && /ARP|스위치|홉/.test(document.querySelector('.cnt-formula-now').textContent)"), await ev("(document.querySelector('.cnt-formula-now') || {}).textContent"));
  await key('5', 'Digit5', '', 1); await sleep(150);
  ok('Alt+5 연습장 → ARP · 스위치 표가 처음 틀', await ev("((document.querySelector('.cnt-scratch-tpls .on') || {}).textContent || '').includes('ARP')"), await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent"));
  ok('연습장 틀 단추 줄이 창 밖으로 넘치지 않음', await ev("(() => { const t = document.querySelector('.cnt-scratch-tpls'); if (!t) return false; const r = t.getBoundingClientRect(); return [...t.children].every((b) => b.getBoundingClientRect().right <= r.right + 1 || getComputedStyle(t).overflowX !== 'visible'); })()"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  await shot('pc-8-toolbox.png');
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
