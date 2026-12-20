// 서브넷 · VLSM · 수퍼넷팅 연습 — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함) 키 입력 · 레이아웃 검사 (컴퓨터 1366×768)
// 사용: tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/4_서브넷_슈퍼넷.js 컴퓨터네트워크 test-subnet.cjs 1366,768
const port = process.argv[2]; const fs = require('fs');
let fail = 0, cnt = 0;
const ok = (name, v, info) => { cnt++; console.log((v ? '통과' : '실패') + ' · ' + name + (v || info === undefined ? '' : ' · ' + JSON.stringify(info))); if (!v) fail++; };
(async () => {
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d.result); delete wait[d.id]; } };
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); if (r.exceptionDetails) console.log('식 오류:', e.slice(0, 200), r.exceptionDetails.exception && r.exceptionDetails.exception.description); return r.result && r.result.value; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const VK = { Enter: 13, Escape: 27, Tab: 9, Backquote: 192, Backspace: 8 };
  const key = async (key, code, text, mod = 0) => {
    const vk = VK[key] || VK[code] || (/^Digit\d$/.test(code) ? 48 + +code[5] : /^Key[A-Z]$/.test(code) ? code.charCodeAt(3) : 0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: mod & 3 ? undefined : text, modifiers: mod, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers: mod, windowsVirtualKeyCode: vk });
    await sleep(40);
  };
  const enter = (mod = 0) => key('Enter', 'Enter', '\r', mod);
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(20); };
  const dragMouse = async (x1, y1, x2, y2) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1, y: y1 });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 5; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1 + (x2 - x1) * i / 5, y: y1 + (y2 - y1) * i / 5, button: 'left', buttons: 1 }); await sleep(25); }
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', clickCount: 1 });
    await sleep(80);
  };
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64')); };
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const tab = t => ev(`(() => { const b = [...document.querySelectorAll('#sn-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const ctrlBtn = t => ev(`(() => { const b = [...document.querySelectorAll('#sn-ctrl button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const res = () => ev("(document.querySelector('#sn-main .pr-result') || {}).textContent || ''");
  const good = () => ev("!!document.querySelector('#sn-main .pr-result.good')");
  const noPageY = () => ev("document.documentElement.scrollHeight <= innerHeight + 2");
  const flowX = () => ev("document.documentElement.scrollWidth <= innerWidth");
  const noOX = () => ev("![...document.querySelectorAll('#root button')].some(b => /^\\s*[OX]\\s*$/.test(b.textContent)) && !document.querySelector('#root .wq-choice')");
  const layout = () => ev(`(() => { const l = document.querySelector('.sn-left').getBoundingClientRect(), r = document.querySelector('#sn-fig').getBoundingClientRect(), a = document.querySelector('.sn-actbar').getBoundingClientRect();
    return { side: l.right <= r.left + 1 && Math.abs(l.top - r.top) < 6, act: a.bottom <= innerHeight + 2, fig: r.bottom <= innerHeight + 2, sh: document.documentElement.scrollHeight, ih: innerHeight }; })()`);
  // 정답을 실제 키로 넣기: 빈 답 칸(남는 행)은 건너뛰고, 칸마다 눌러 들어가 쳐 넣고 Enter
  const fillAll = async (over = {}) => {
    const a = await ev(`[...document.querySelectorAll('#sn-main input.sn-in')].map(i => { const o = ${JSON.stringify(over)}; const f = SN.st.F.find(x => x.k === i.dataset.k); return [i.dataset.k, i.dataset.k in o ? o[i.dataset.k] : f.ans]; })`);
    const todo = a.filter(([, v]) => v !== '');
    for (let j = 0; j < todo.length; j++) {
      const [k, v] = todo[j];
      const cur = await ev("document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : ''");
      if (cur !== k) await ev(`document.querySelector('#sn-main input[data-k="${k}"]').focus()`);
      await type(v); await enter();
    }
    return todo.length;
  };
  await sleep(1200);
  await ev("localStorage.removeItem('snOpt'); snMount(document.getElementById('root')); 1");
  await sleep(150);

  // ── 1. 첫 화면 ──
  ok('첫 탭 🔍 주소 분석 · 무작위 기본(보통)', await ev("SN.view === 'addr' && SN.src === 'rand' && SN.opt.diff === 'mid' && !SN.st.ex"));
  const L0 = await layout();
  ok('1366×768 2열(왼쪽 답 · 오른쪽 그림) · 단추 · 그림 첫 화면 안', L0.side && L0.act && L0.fig, L0);
  ok('페이지 세로 스크롤 없음 · 가로 넘침 없음', (await noPageY()) && (await flowX()), L0);
  ok('최장 일치 탭 기본 숨김', await ev("![...document.querySelectorAll('#sn-views button')].some(b => b.textContent.includes('최장'))"));
  await shot('pc-1-addr.png');

  // ── 2. 주소 분석: 틀린 칸 짚기 → 정답 키 입력 → Enter 다음 문제 ──
  await ev("document.querySelector('#sn-main input.sn-in').focus()");
  const netK = await ev("SN.st.F.find(f => f.k === 'net').ans");
  const wrongNet = await ev(`snStr(snParseIp('${netK}') + 1)`);
  const n1 = await fillAll({ net: wrongNet });
  ok('주소 분석: 키로 6칸 입력 → 채점, 틀린 네트워크 칸만 빨강', n1 === 6 && (await ev("document.querySelectorAll('#sn-main input.sn-in.ng').length === 1 && document.querySelector('#sn-main input.sn-in.ng').dataset.k === 'net'")), await res());
  ok('틀린 칸 이유: 1 차이 안내 · 그림 칸 설명(빨강)', /1 차이|네트워크/.test(await res()) && (await ev("document.querySelector('#sn-fig .sn-why.ng') !== null")));
  await shot('pc-2-addr-wrong.png');
  await ev("document.querySelector('#sn-main input[data-k=\"net\"]').select()"); await type(netK); await enter(); await sleep(60);
  ok('고쳐 Enter → 모두 맞음', await good());
  const sig1 = await ev("JSON.stringify(SN.st.c)"); await ev("document.activeElement.blur()"); await enter(); await sleep(80);
  ok('맞은 뒤 Enter → 새 무작위 문제', sig1 !== (await ev("JSON.stringify(SN.st.c)")));
  await ctrlBtn('클래스 기본'); await sleep(60);
  await fillAll(); ok('주소 분석 클래스 기본(p.20~21 꼴) 키 입력 → 모두 맞음', await good());
  await ctrlBtn('기출·예제'); await sleep(60);
  ok('기출·예제 그대로: p.21 ① 202.31.201.156', await ev("SN.st.ex === 'a0' && snStr(SN.st.c.ip) === '202.31.201.156'"));
  await ctrlBtn('CIDR · 마스크'); await sleep(40); await ctrlBtn('무작위'); await sleep(40);

  // ── 3. 탭마다: 무작위 기본 · 2열 · 무스크롤 · 키 입력 정답 ──
  const tabs = [['변환', 'conv', 'pc-3-conv.png'], ['서브넷팅', 'flsm', 'pc-4-flsm.png'], ['VLSM', 'vlsm', 'pc-5-vlsm.png'], ['수퍼넷팅', 'agg', 'pc-6-agg.png'], ['실전', 'exam', 'pc-7-exam.png']];
  for (const [t, v, f] of tabs) {
    await tab(t); await sleep(100);
    const L = await layout();
    ok(`${t}: 무작위 기본 · 2열 · 페이지 세로 스크롤 없음`, (await ev(`SN.view === '${v}' && SN.src === 'rand'`)) && L.side && L.act && (await noPageY()), L);
    const nf = await fillAll(); await sleep(60);
    ok(`${t}: 키 입력 ${nf}칸 → 모두 맞음`, await good(), await res());
    ok(`${t}: 채점 뒤에도 무스크롤`, await noPageY(), await layout());
    await shot(f);
  }

  // ── 4. VLSM: 그림에서 찾기 · 함정 ──
  await tab('VLSM'); await sleep(80);
  ok('VLSM: 채점 전 그림에 서브넷 이름 없음 · 행이 서브넷보다 많음', await ev("document.querySelectorAll('#sn-fig .ntag').length === 0 && SN.st.c.rows > SN.st.c.subs.length && !document.querySelector('#sn-main').textContent.includes('연결 링크')"));
  // LAN 만 적고 링크 빠뜨리기
  const over = await ev(`(() => { const o = {}; SN.st.c.canon.forEach((a, i) => { if (SN.st.c.subs.find(s => s.name === a.name).kind === 'link') ['n','a','m','f','l','b'].forEach(k => o[k + i] = ''); }); return o; })()`);
  await fillAll(over); await sleep(60);
  ok('VLSM: 라우터 사이 링크 빠뜨림 → 틀림 · "링크도 서브넷" 안내 · 그림에 이름 표시', !(await good()) && /링크/.test(await res()) && (await ev("document.querySelectorAll('#sn-fig .ntag').length > 0")), await res());
  await shot('pc-8-vlsm-trap.png');
  await ctrlBtn('기출·예제'); await sleep(80);
  ok('VLSM 기출 2019-2: 호스트 100 – R1 – R2 – 호스트 60, 4행', await ev("SN.st.ex === 'y2019' && SN.st.c.rows === 4 && document.querySelectorAll('#sn-fig rect.lan').length === 2 && document.querySelectorAll('#sn-fig circle.rt').length === 2"));
  await fillAll(); ok('2019-2 키 입력(빈 행 1줄 비움) → 모두 맞음', await good(), await res());
  await btn('풀이 보기'); await sleep(60);
  for (let i = 0; i < 3; i++) { await ev("document.querySelector('.sn-stepper button[aria-label=\"다음 단계\"]').click()"); await sleep(40); }
  ok('2019-2 풀이: ▶ 로 넘기면 막대에 A /25 부터 하나씩', await ev("document.querySelector('.sn-stepper .lab').textContent.startsWith('4 /') && [...document.querySelectorAll('#sn-fig .sl')].some(t => t.textContent === 'A')"));
  await shot('pc-9-vlsm-2019-steps.png');
  await ctrlBtn('무작위'); await sleep(60);

  // ── 5. 수퍼넷팅: 2025-4 · 넘치게 묶기 · 2020-2 ──
  await tab('수퍼넷팅'); await sleep(80);
  await ctrlBtn('기출·예제'); await sleep(60);
  ok('수퍼넷팅 기출 2025-4 (4~9 /24 6개)', await ev("SN.st.ex === 'y2025' && SN.st.c.blocks.length === 6 && SN.st.c.rows === 3"));
  await fillAll({ a0: '192.168.4.0', m0: '255.255.248.0', a1: '', m1: '' }); await sleep(60);
  ok('2025-4: /21 하나로 적으면 틀림 · "주어지지 않은 주소" 안내', !(await good()) && /주어지지 않은|넘|포함/.test(await res()), await res());
  await ev("SN.st.vals = {}; snRender()"); await sleep(40);
  await fillAll(); ok('2025-4: /22 + /23 키 입력 → 모두 맞음', await good(), await res());
  await btn('풀이 보기'); await sleep(60);
  await ev("document.querySelector('.sn-stepper button[aria-label=\"다음 단계\"]').click()"); await sleep(40);
  ok('2025-4 풀이 2단계: 첫 블록 /22 괄호만 보임 · 2024 1④ 설명', (await ev("document.querySelectorAll('#sn-fig path.br.cur').length === 1")) && /1④/.test(await ev("document.querySelector('#sn-fig .pr-answer').textContent")));
  await shot('pc-10-agg-2025-steps.png');
  await ev("[...document.querySelectorAll('#sn-ctrl .sn-ex button')].find(b => b.textContent.includes('2020')).click()"); await sleep(60);
  ok('2020-2: 묶음 2개 그림(떨어진 /24 · /27)', await ev("document.querySelectorAll('#sn-fig svg[aria-label^=\"수퍼넷 묶음\"]').length === 2"));
  await fillAll(); ok('2020-2 키 입력 → 모두 맞음', await good());
  await ctrlBtn('무작위'); await sleep(40); await ctrlBtn('범위까지'); await sleep(60);
  await fillAll(); ok('수퍼넷팅 범위까지(p.85 칸) 무작위 → 모두 맞음 · 무스크롤', (await good()) && (await noPageY()), await layout());
  await ctrlBtn('주소 · 마스크'); await sleep(40);

  // ── 6. 어려움에서도 무스크롤 ──
  await ctrlBtn('어려움'); await sleep(60);
  let allNoY = true; const bad = [];
  for (const [t] of [['주소'], ['변환'], ['서브넷팅'], ['VLSM'], ['수퍼넷팅'], ['실전']]) {
    await tab(t); await sleep(60);
    for (let i = 0; i < 4; i++) { await btn('다음 문제'); await sleep(40); if (!(await noPageY()) || !(await flowX())) { allNoY = false; bad.push([t, await layout()]); } }
  }
  ok('어려움 · 탭 6개 × 4문제: 페이지 세로 스크롤 · 가로 넘침 없음', allNoY, bad);
  await tab('실전'); await ctrlBtn('20'); await sleep(80);
  ok('실전 세트 20문제: 왼쪽 칸 안 스크롤 · 페이지 무스크롤', (await noPageY()) && (await ev("(() => { const s = document.querySelector('.sn-left-scroll'); return s.scrollHeight > s.clientHeight; })()")));
  await ctrlBtn('보통'); await ctrlBtn('10'); await sleep(40);

  // ── 7. 보충: 최장 일치 탭 켜기 ──
  await ctrlBtn('보충'); await sleep(80);
  ok('보충 켜기 → 최장 일치 탭 생김 · 그 탭으로 이동 · 보충 표시', await ev("SN.view === 'lpm' && [...document.querySelectorAll('#sn-views button')].some(b => b.textContent.includes('최장')) && document.querySelector('#sn-main').textContent.includes('슬라이드 밖')"));
  await fillAll(); ok('최장 일치 키 입력 → 모두 맞음 · 무스크롤', (await good()) && (await noPageY()));
  await shot('pc-11-lpm-sup.png');
  await ctrlBtn('끄기'); await sleep(60);
  ok('보충 끄기 → 탭 사라짐', await ev("SN.view !== 'lpm' && ![...document.querySelectorAll('#sn-views button')].some(b => b.textContent.includes('최장'))"));

  // ── 8. 개념 한 장 창 없음 · 풀이 단계 단추(◀ ▶ 전체) 글자 가운데 ──
  ok('📘 개념 한 장 단추 · 창 없음', await ev("!document.getElementById('sn-cbtn') && !document.getElementById('sn-cwin') && !document.getElementById('sn-cbackdrop') && !/개념 한 장/.test(document.body.textContent)"));
  await tab('VLSM'); await ctrlBtn('기출·예제'); await sleep(80); await btn('풀이 보기'); await sleep(80);
  const cen = await ev("(() => { const out = []; document.querySelectorAll('.sn-stepper button').forEach(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), c = b.getBoundingClientRect(); out.push({ s: b.textContent, dx: +((t.left + t.width / 2) - (c.left + c.width / 2)).toFixed(2), dy: +((t.top + t.height / 2) - (c.top + c.height / 2)).toFixed(2) }); }); return out; })()");
  ok('◀ ▶ 전체 단추 글자가 가로 · 세로 가운데(차이 1px 이하)', cen.length === 3 && cen.every(c => Math.abs(c.dx) <= 1 && Math.abs(c.dy) <= 1), cen);
  await shot('pc-12-stepper.png');

  // ── 9. OX 없음 · 도구 상자 공존 ──
  let allOX = true;
  for (const t of ['주소', '변환', '서브넷팅', 'VLSM', '수퍼넷팅', '실전']) { await tab(t); await sleep(50); if (!(await noOX())) allOX = false; }
  ok('모든 탭: O · X · 고르기 단추 없음', allOX);
  await tab('주소'); await sleep(60); await ev("document.querySelector('#sn-main input.sn-in').focus()");
  await key('`', 'Backquote', '`'); await sleep(150);
  ok('` → 도구 상자 계산기 · 답 칸에 ` 안 찍힘', await ev("!!document.querySelector('.cnt-calc-out') && !document.querySelector('#sn-main input.sn-in').value.includes('`')"));
  await shot('pc-13-toolbox.png');
  ok('끝: 가로 넘침 · 세로 스크롤 없음', (await flowX()) && (await noPageY()));

  console.log(fail ? `\n실패 ${fail}건 / ${cnt}건` : `\n모두 통과 (${cnt}건)`);
  ws.close(); process.exit(fail ? 1 : 0);
})();
