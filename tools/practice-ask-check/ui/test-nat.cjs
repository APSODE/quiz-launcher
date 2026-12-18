// NAT · PAT 연습(10_NAT_PAT.js) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함)에서 키를 쳐 보는 검사 (컴퓨터 1366×768)
// 사용: UI_PORT=9343 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/10_NAT_PAT.js 컴퓨터네트워크 test-nat.cjs 1366,768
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
  const tab = t => ev(`[...document.querySelectorAll('#nat-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const fill = async vals => { for (const v of vals) { await type(v); await enter(); } };
  const focus1 = () => ev("document.querySelector('#nat-main input.nat-in').focus()");
  await sleep(1200);
  await ev("localStorage.removeItem('natOpt'); 1");

  // ── ① 기출 OX · 빈칸 ──
  ok('처음 탭 = ① 기출 OX · 빈칸, 1 / 10', await ev("document.querySelector('#nat-views .active').textContent.includes('기출') && document.querySelector('.nat-prog').textContent.startsWith('1 / 10')"));
  ok('세트에 기출 문장 6개(2018 · 2020 · 2021 · 2024 · 2025 ⑦ · 2025 빈칸) 모두 들어감', await ev("NAT.st.order.filter(x => (x.t === 'ox' ? NAT_OX[x.i] : NAT_BLANK[x.i]).src).length === 6"));
  ok('설정 줄 숨김(① 은 종류 설정 없음)', await ev("document.querySelector('#nat-opts').textContent === ''"));
  let wrongDone = false, blankWrongDone = false, shotOX = false, shotBl = false;
  for (let i = 0; i < 10; i++) {
    const it = await ev("(() => { const x = NAT.st.order[NAT.st.i]; return Object.assign({ t: x.t }, x.t === 'ox' ? NAT_OX[x.i] : NAT_BLANK[x.i]); })()");
    if (it.t === 'ox') {
      await ev("document.activeElement && document.activeElement.blur && document.activeElement.blur(); 1");
      const right = it.a ? 'o' : 'x', press = wrongDone ? right : (right === 'o' ? 'x' : 'o');
      await key(press, press === 'o' ? 'KeyO' : 'KeyX', press);
      if (!wrongDone) { ok('OX 틀린 키 → ❌ + 정답 + 쪽 번호', await ev("(() => { const t = document.querySelector('.pr-answer').textContent; return t.includes('틀렸습니다') && /p\\.\\d/.test(t); })()")); wrongDone = true; }
      else if (!shotOX) { ok('OX 맞은 키 → ⭕', await ev("document.querySelector('.pr-answer').textContent.includes('맞았습니다')")); await shot('pc-1-exam-ox.png'); shotOX = true; }
      await enter();
    } else {
      if (i === 0) await focus1();   // 처음 문항은 탭을 연 직후라 커서를 직접 둔다(다른 연습 메뉴와 같이 열자마자 커서를 옮기지 않음)
      ok('빈칸 문항: 입력칸에 커서', (await ev("document.activeElement && document.activeElement.classList.contains('nat-in')")) === true);
      if (!blankWrongDone && it.wrong) { await type(it.wrong[0].k[0]); await enter(); ok('빈칸 오답 → 왜 틀렸는지 안내 + 정답', await ev(`document.querySelector('.pr-answer').textContent.includes(${JSON.stringify(it.wrong[0].why.slice(0, 8))}) && document.querySelector('.pr-answer').textContent.includes(${JSON.stringify(it.show)})`)); blankWrongDone = true; if (!shotBl) { await shot('pc-2-exam-blank.png'); shotBl = true; } }
      else { await type(it.a[0]); await enter(); ok('빈칸 정답 Enter → ⭕', await ev("document.querySelector('.pr-answer').textContent.includes('맞았습니다')")); if (!shotBl) { await shot('pc-2-exam-blank.png'); shotBl = true; } }
      await enter();
    }
  }
  ok('10문항 끝 → 점수 + 감점제 요령', await ev("document.querySelector('.pr-result').textContent.includes('/ 10') && document.querySelector('.pr-result').textContent.includes('1/3')"));
  await enter();
  ok('Enter → 새 세트', await ev("document.querySelector('.nat-prog').textContent.startsWith('1 / 10')"));

  // ── ② 패킷 따라가기: 수업 예제 p.19 ~ 20 (B) ──
  await tab('패킷'); await sleep(100);
  ok('② 탭: 종류 설정 PAT 기본 · 칸 12개', await ev("document.querySelector('#nat-opts .active').textContent.includes('PAT') && document.querySelectorAll('#nat-main input.nat-in').length === 12"));
  await btn('수업 예제 PAT'); await sleep(100);
  ok('수업 예제 p.19: B 10.6.6.62:3333 → 28.2.4.6:80, 표 3줄', await ev("NAT.st.c.start.sip === '10.6.6.62' && document.querySelector('.nat-start').textContent.includes('10.6.6.62:3333') && document.querySelectorAll('.nat-net .nat-tbl tr').length === 4"));
  await focus1();
  await type('32.8.2.66'); await enter();
  ok('Enter → 다음 빈칸(포트)', (await ev(act)) === 'l0sp');
  await fill(['9999', '28.2.4.6', '80', '28.2.4.6', '80', '32.8.2.66', '8888', '28.2.4.6', '80', '32.8.2.66']);
  ok('마지막 칸 전까지 채점 안 함', await ev("!NAT.st.marks"));
  await type('3333'); await enter();
  const why = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('C 의 줄 · 공인 그대로 → 10 / 12, 사설 포트만 보고 · 되돌려요 안내', !!why && why.includes('10 / 12') && why.includes('사설 포트만 보고') && why.includes('되돌려요'), why && why.slice(0, 220));
  ok('채점 뒤 커서가 첫 틀린 칸(ⓐ 출발지 포트)', (await ev(act)) === 'l0sp');
  await shot('pc-3-pkt-mistakes.png');
  await ev("document.activeElement.select()"); await type('8888'); await enter();
  ok('하나 고치고 Enter → 다시 채점, 틀린 칸 1개', (await ev("document.querySelectorAll('#nat-main input.nat-in.ng').length")) === 1 && (await ev(act)) === 'l2dip');
  await ev("document.activeElement.select()"); await type('10.6.6.62'); await enter();
  ok('모두 정답 + 풀이(쓰는 줄 강조 · 단계 표)', await ev("!!document.querySelector('.pr-result.good') && !!document.querySelector('.nat-net tr.pick') && document.querySelector('.pr-answer').textContent.includes('10.6.6.62:3333 ↔ 32.8.2.66:8888')"));
  await shot('pc-4-pkt-ok.png', true);
  const sig = await ev("JSON.stringify(NAT.st.c.start)");
  await enter();
  ok('모두 맞은 뒤 Enter → 다음 문제(커서 첫 칸)', (await ev("JSON.stringify(NAT.st.c.start)")) !== sig && (await ev(act)) === 'l0sip');

  // 정적 p.14 (바깥에서 먼저)
  await btn('정적 (p.14)'); await sleep(100);
  ok('정적 예제: 54.4.5.9 가 먼저 접속, ⓐ 는 내부 쪽', await ev("NAT.st.c.dir === 'in' && document.querySelector('.nat-leg h4').textContent.includes('들어오는')"));
  await focus1();
  await fill(['54.4.5.9', '7772', '10.2.2.33', '80', '10.2.2.33', '80', '54.4.5.9', '7772', '73.8.2.33', '80', '54.4.5.9', '7772']);
  ok('정적 p.14 정답', await ev("!!document.querySelector('.pr-result.good')"));
  // 동적 p.16 — 포트를 바꾸는 실수
  await btn('동적 (p.16)'); await sleep(100);
  await focus1();
  await fill(['54.5.4.3', '4444', '86.8.6.8', '443', '86.8.6.8', '443', '54.5.4.3', '3333', '86.8.6.8', '443', '10.7.7.73', '3333']);
  ok('동적: 포트 바꿈 → 포트는 그대로 안내(p.16)', await ev("document.querySelector('.pr-result.bad').textContent.includes('포트는 그대로')"));
  // 설정: 동적 → 저장 · 새 문제
  await ev("[...document.querySelectorAll('#nat-opts button')].find(b => b.textContent.includes('동적')).click()"); await sleep(100);
  ok('설정 동적 → 저장 · 새 문제 종류 dyn', await ev("NAT.st.c.kind === 'dyn' && JSON.parse(localStorage.getItem('natOpt')).kind === 'dyn'"));
  // 무작위 문제 정답 입력
  await focus1();
  await fill(await ev("NAT.st.legs.flatMap(p => [p.sip, String(p.sp), p.dip, String(p.dp)])"));
  ok('무작위 동적 문제 정답 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await ev("[...document.querySelectorAll('#nat-opts button')].find(b => b.textContent.includes('PAT')).click()"); await sleep(100);

  // ── ③ 변환표 만들기 ──
  await tab('변환표'); await sleep(100);
  ok('③ 탭: 정적 설정 없음(PAT · 동적 · 섞기)', await ev("[...document.querySelectorAll('#nat-opts button')].map(b => b.textContent).join('|') === 'PAT (기출 단골)|동적 NAT|섞기'"));
  await btn('수업 예제 PAT (p.19'); await sleep(100);
  ok('③ 수업 예제: 사건 4개(응답 1) · 표 3줄 · 포트 조건 7777 → 8888 → 9999', await ev("NAT.st.c.events.length === 4 && document.querySelector('.nat-given').textContent.includes('7777 → 8888 → 9999') && document.querySelectorAll('#nat-main input.nat-in').length === 4 + 6"));
  await focus1();
  await fill(['O', 'O', 'O', 'O', '32.8.2.66', '7777', '32.8.2.66', '9999', '32.8.2.66']);
  await type('9999'); await enter();
  const w3 = await ev("document.querySelector('.pr-result.bad') && document.querySelector('.pr-result.bad').textContent");
  ok('응답에 O · 포트를 응답까지 세어 씀 → 응답 안내 · 새 줄 순번 안내', !!w3 && w3.includes('응답 패킷은') && w3.includes('번째 새 줄'), w3 && w3.slice(0, 220));
  await shot('pc-5-table-mistakes.png');
  await ev("(() => { const S = NAT.st; S.vals.e1new = 'X'; S.vals.t2gp = '8888'; S.vals.t3gp = '9999'; document.querySelector('#nat-main input[data-k=t3gp]').focus(); })()");
  await enter(1 << 1);
  ok('고쳐서 Ctrl+Enter → 모두 정답 · 풀이에 새 줄 O/X', await ev("!!document.querySelector('.pr-result.good') && document.querySelector('.pr-answer').textContent.includes('새 줄 X')"));
  await btn('동적 (p.16)'); await sleep(100);
  await focus1();
  await fill(['O', 'O', 'O', 'X', '54.5.4.1', '54.5.4.2', '54.5.4.3']);
  await type('54.5.4.4'); await enter();
  ok('동적 p.16: D 에 주소 → 없음 안내', await ev("document.querySelector('.pr-result.bad').textContent.includes('없음')"));
  await ev("(() => { const i = document.querySelector('#nat-main input[data-k=t3gi]'); i.focus(); i.select(); })()");
  await type('없음'); await enter();
  ok('없음 → 모두 정답', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-6-table-dyn.png', true);
  await enter();
  ok('Enter → 무작위 문제', await ev("!NAT.st.c.tag && !NAT.st.marks"));

  // ── ④ 주소 이름 ──
  await tab('주소 이름'); await sleep(100);
  const want = await ev("NAT.st.c.items.map(it => it.want[0])");
  ok('④ 칸 수 3 또는 4 · 그림', (want.length === 3 || want.length === 4) && await ev("!!document.querySelector('.nat-diag')"));
  await focus1();
  const wrong = { IL: 'IG', IG: 'IL', OG: 'IL', OL: 'IL' };
  await fill([wrong[want[0]]].concat(want.slice(1, -1)));
  await type(want[want.length - 1] === 'IL' ? 'inside local' : want[want.length - 1]); await enter();
  ok('④ 첫 칸 틀림 → 안내, 나머지 맞음(전체 이름도 받음)', await ev(`document.querySelectorAll('#nat-main input.nat-in.ok').length === ${want.length - 1} && document.querySelector('.pr-result.bad').textContent.includes('p.10')`));
  await ev("document.activeElement.select()"); await type(want[0]); await enter();
  ok('④ 고치고 Enter → 모두 정답 + 풀이', await ev("!!document.querySelector('.pr-result.good') && document.querySelector('.pr-answer').textContent.includes('Inside Local')"));
  await shot('pc-7-role.png');

  // ── 도구 상자 (api.ts cnTopicOf: nat → 'nat') ──
  await tab('패킷'); await sleep(100);
  await focus1();
  await key('`', 'Backquote', '`'); await sleep(150);
  ok('` → 계산기 열림, 답 칸에 ` 안 찍힘', await ev("!!document.querySelector('.cnt-calc-keys') && !document.querySelector('#nat-main input.nat-in').value.includes('`')"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → NAT 카드 먼저(지금 연습 · NAT · DHCP)', await ev("!!document.querySelector('.cnt-formula-now') && document.querySelector('.cnt-formula-now').textContent.includes('NAT 종류')"));
  ok('공식 카드 순서: NAT 종류 → 패킷이 NAT 를 지날 때 → DHCP', await ev("[...document.querySelectorAll('.cnt-formula-now .cnt-formula-card h4')].map(h => h.textContent).join('|')").then((t) => /NAT 종류.*\|패킷이 NAT 를 지날 때.*\|DHCP/.test(t || '')), await ev("[...document.querySelectorAll('.cnt-formula-now .cnt-formula-card h4')].map(h => h.textContent).join('|')"));
  await shot('pc-8-toolbox.png');
  await key('5', 'Digit5', '', 1); await sleep(150);
  ok('Alt+5 연습장 → NAT 표가 처음 틀', ((await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent")) || '').includes('NAT'), await ev("(document.querySelector('.cnt-scratch-tpls .on') || {}).textContent"));
  ok('연습 화면이 1366 폭에서 가로로 넘치지 않음', await ev("document.documentElement.scrollWidth <= innerWidth"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
