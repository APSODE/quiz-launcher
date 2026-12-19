// TCP 흐름 제어 · 연결 추적 시안 (2차 수정) — 실제 연습 화면 틀(PracticeAsk · 컴네 도구 상자 포함) 키 입력 · 레이아웃 검사 (컴퓨터 1366×768)
// 사용: check/ui/run-ui.sh test-tcpflow.cjs 1366,768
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
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(35); };
  const dragMouse = async (x1, y1, x2, y2) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1, y: y1 });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 5; i++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1 + (x2 - x1) * i / 5, y: y1 + (y2 - y1) * i / 5, button: 'left', buttons: 1 });
      await sleep(25);
    }
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', clickCount: 1 });
    await sleep(80);
  };
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3000), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const act = "(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k) || (document.activeElement && document.activeElement.tagName)";
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  await sleep(1200);
  await ev("localStorage.removeItem('tfOpt'); tfMount(document.getElementById('root')); 1");
  await sleep(120);

  const tab = t => ev(`[...document.querySelectorAll('#tf-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const ctrlBtn = t => ev(`[...document.querySelectorAll('#tf-ctrl button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const res = () => ev("(document.querySelector('#tf-main .pr-result') || {}).textContent || ''");
  const why = () => ev("(document.querySelector('#tf-fig .tf-why') || {}).textContent || ''");
  const why2 = () => ev("(document.querySelector('#tf-fig .tf-why') || {}).className || ''");
  const focusFirst = () => ev("document.querySelector('#tf-main input.tf-in').focus(), 1");
  const focusK = k => ev(`(() => { const i = document.querySelector('#tf-main input[data-k="${k}"]'); i.focus(); i.select(); return 1; })()`);
  const setK = async (k, v) => { await focusK(k); await key('Backspace', 'Backspace', ''); await type(v); };
  const answers = (over = {}) => ev(`[...document.querySelectorAll('#tf-main input.tf-in')].map(i => { const o = ${JSON.stringify(over)}; if (i.dataset.k in o) return o[i.dataset.k]; const f = TF.st.F.find(x => x.k === i.dataset.k); return f.kind === 'flags' ? f.alt[0] : f.ans === null ? '-' : String(f.ans); })`);
  const fillAll = async (over) => { await focusFirst(); const a = await answers(over); for (const v of a) { await type(v); await enter(); } return a.length; };
  const noOX = () => ev("![...document.querySelectorAll('#root button')].some(b => /^\\s*[OX]\\s*(O|X)?\\s*$/.test(b.textContent))");
  const flowX = () => ev("document.documentElement.scrollWidth <= innerWidth");
  const noPageY = () => ev("document.documentElement.scrollHeight <= innerHeight + 2");
  const layout2Col = () => ev(`(() => {
    const l = document.querySelector('.tf-left').getBoundingClientRect();
    const r = document.querySelector('#tf-fig').getBoundingClientRect();
    const act = document.querySelector('.tf-actbar').getBoundingClientRect();
    return { sideBySide: l.right <= r.left + 1 && Math.abs(l.top - r.top) < 6, actInView: act.bottom <= innerHeight + 2, figInView: r.bottom <= innerHeight + 2, sh: document.documentElement.scrollHeight, ih: innerHeight };
  })()`);

  // ── 1. 초기 진입: 무작위 기본 · 1366×768 2열 무스크롤 ──
  const l0 = await layout2Col();
  ok('초기 진입: ① 수신 버퍼 · 무작위 기본(보통 4단계)', await ev("document.querySelector('#tf-views .active').textContent.includes('수신 버퍼') && TF.src === 'rand' && TF.st.ex === null && TF.st.c.steps.length === 4"));
  ok('1366×768 2열 배치(왼쪽 답안 · 오른쪽 그림 나란히) · 액션 바/그림 첫 화면에 보임', l0.sideBySide && l0.actInView && l0.figInView, l0);
  ok('1366×768 초기 화면 페이지 세로 스크롤 없음 · 가로 넘침 없음', (await noPageY()) && (await flowX()), l0);
  await shot('pc-1-initial-rand.png');

  // ── 2. 난이도 변경 · 다음 문제 새 문제 ──
  await ctrlBtn('쉬움'); await sleep(80);
  ok('난이도 쉬움 → 3단계', await ev("TF.st.c.steps.length === 3"));
  await ctrlBtn('어려움'); await sleep(80);
  ok('난이도 어려움 → 5단계 · 페이지 세로 스크롤 여전히 없음', (await ev("TF.st.c.steps.length === 5")) && (await noPageY()));
  const beforeNext = await ev("JSON.stringify(TF.st.c)");
  await btn('다음 문제'); await sleep(80);
  const afterNext = await ev("JSON.stringify(TF.st.c)");
  ok('"다음 문제" → 바로 새 무작위 문제 생성', beforeNext !== afterNext && (await ev("TF.src === 'rand' && TF.st.ex === null")));
  await ctrlBtn('보통'); await sleep(80);
  await fillAll();
  ok('① 무작위 문제 키 입력 → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"), await res());
  const beforeEnter = await ev("JSON.stringify(TF.st.c)");
  await enter(); await sleep(100);
  ok('모두 맞은 뒤 Enter → 새 무작위 문제(칸 비움)', beforeEnter !== (await ev("JSON.stringify(TF.st.c)")) && (await ev("Object.keys(TF.st.vals).length === 0")));

  // ── 3. 보조 모드 "기출·예제 그대로" — 기출 2025-3 ──
  await ctrlBtn('기출·예제 그대로'); await sleep(120);
  ok('보조 모드 전환 → 기출 2025-3 (버퍼 5000 · 순서 번호 3500 · 3단계)', await ev("TF.src === 'ex' && TF.st.ex === 'rw2025' && document.querySelector('.tf-given').textContent.includes('5000') && document.querySelectorAll('#tf-main tr[data-r]').length === 3"));
  await focusFirst();
  await type('4000'); await enter();
  ok('Enter → 다음 칸(단계 2 rwnd)', (await ev(act)) === 'w1');
  ok('칸 커서 → 그림 2 / 4, 적은 값(rwnd=4000) 즉시 표시', (await ev("document.querySelector('.tf-stepper .lab').textContent")).startsWith('2 / 4') && (await ev("[...document.querySelectorAll('#tf-fig text')].some(t => t.textContent.includes('rwnd=4000'))")));
  await type('2500'); await enter(); await type('4500'); await enter();
  ok('단계 끝 → WindowRange 시작 칸', (await ev(act)) === 'st');
  await type('6000'); await enter(); await type('10,499'); await enter();
  ok('2025-3 정답(쉼표 무시) → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"), await res());
  // 실수 + 풀이 보기
  await ctrlBtn('기출 2025-3'); await sleep(100);
  await fillAll({ w2: '2500', st: '5999', en: '10500' });
  const r1 = await res();
  ok('2025-3 실수 3칸 → 틀림 표시 · −1 / 다음 번호 안내', (await ev("document.querySelectorAll('#tf-main input.tf-in.ng').length === 3")) && r1.includes('−1') && r1.includes('다음 번호'), r1.slice(0, 200));
  ok('틀린 칸 커서 → 그림 아래 빨간 설명 · 줄 강조', (await ev(act)) === 'w2' && (await why2()).includes('ng') && (await ev("!!document.querySelector('#tf-fig rect.band') && !!document.querySelector('#tf-main tr.sel')")));
  await focusK('en'); await sleep(50);
  ok('WindowRange 끝 칸 커서 → 화살표 빨강 · 막대 끝 표시', await ev("document.querySelectorAll('#tf-fig line.arr.ng').length >= 1 && document.querySelectorAll('#tf-fig svg')[1].textContent.includes('끝')"));
  await shot('pc-2-rw-mistakes.png');
  await btn('풀이 보기'); await sleep(100);
  ok('풀이 보기 → 오른쪽 칸 안에 .pr-answer · 1 / 4 · 페이지 스크롤 없음', (await ev("document.querySelector('.tf-stepper .lab').textContent.startsWith('1 / 4') && !!document.querySelector('#tf-fig .pr-answer') && document.querySelector('#tf-fig .pr-answer').textContent.includes('10499')")) && (await noPageY()));
  for (let i = 0; i < 3; i++) await ev("document.querySelector('.tf-stepper button[aria-label=\"다음 단계\"]').click()");
  ok('▶ 세 번 → 4 / 4 · 막대에 10499', (await ev("document.querySelector('.tf-stepper .lab').textContent")).startsWith('4 / 4') && (await why()).includes('WindowRange'));
  await shot('pc-3-rw-reveal.png');
  await ctrlBtn('무작위 연습'); await sleep(80);
  await ctrlBtn('쌓임 포함'); await sleep(80);
  ok('옵션 "쌓임 포함" → 칸 수 = 단계×2 + 2', await ev("document.querySelectorAll('#tf-main input.tf-in').length === TF.st.c.steps.length * 2 + 2"));
  await fillAll(); ok('무작위 쌓임 포함 정답 → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await ctrlBtn('rwnd · 범위');

  // ── 4. ② 송신 창 ──
  await tab('송신 창'); await sleep(100);
  ok('② 송신 창 기본 = 무작위 · 페이지 세로 스크롤 없음', (await ev("TF.src === 'rand' && TF.st.ex === null")) && (await noPageY()));
  await ctrlBtn('기출·예제 그대로'); await sleep(100);
  ok('② p.85~86 (11줄) → 왼쪽 칸 내부 스크롤, 페이지 세로 스크롤 0', (await ev("document.querySelectorAll('#tf-main tr[data-r]').length === 11")) && (await noPageY()), await layout2Col());
  await fillAll({ u6: '1000', e1: '2600' });
  const r2 = await res();
  ok('② 실수 안내: in-flight · 창 끝 그대로', r2.includes('in-flight') && r2.includes('움직이지 않습니다'), r2.slice(0, 260));
  await focusK('u6'); await sleep(50);
  await shot('pc-4-send-mistake.png');
  await ctrlBtn('무작위 연습'); await sleep(80);
  await ctrlBtn('4칸'); await sleep(80);
  await fillAll(); ok('② 무작위 4칸 정답 → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await ctrlBtn('창 끝 · 보낼 양');

  // ── 5. ③ Seq · ACK ──
  await tab('Seq · ACK'); await sleep(100);
  ok('③ Seq · ACK 기본 = 무작위 · 페이지 세로 스크롤 없음', (await ev("TF.src === 'rand' && TF.st.ex === null")) && (await noPageY()));
  await ctrlBtn('기출·예제 그대로'); await sleep(100);
  await fillAll({ s0: '8000' });
  ok('③ p.99~100 첫 Seq 8000 → SYN 안내', (await res()).includes('SYN'));
  await setK('s0', '8001'); await enter(1 << 1);
  ok('③ 고치고 Ctrl+Enter → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-5-seq-p100.png');
  await ctrlBtn('p.60'); await sleep(60); await fillAll(); ok('③ p.60 누적 ACK → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await ctrlBtn('telnet'); await sleep(60); await fillAll(); ok('③ p.61 telnet → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await ctrlBtn('무작위 연습'); await sleep(60);
  await ctrlBtn('마지막 바이트 포함'); await sleep(60);
  await fillAll(); ok('③ 무작위 + 마지막 바이트 → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await ctrlBtn('Seq · ACK');

  // ── 6. ④ 연결 맺기 · 끊기 ──
  await tab('연결 맺기'); await sleep(100);
  ok('④ 연결 맺기 기본 = 무작위 · 페이지 세로 스크롤 없음', (await ev("TF.src === 'rand' && TF.st.ex === null")) && (await noPageY()));
  await ctrlBtn('기출·예제 그대로'); await sleep(100);
  ok('④ p.99~101: 상태 6칸 · 나머지 숨김(·) · 단계 이름 답 미노출', await ev("document.querySelectorAll('#tf-main input[data-k^=\"cs\"], #tf-main input[data-k^=\"ss\"]').length === 6 && [...document.querySelectorAll('#tf-main td.g')].some(t => t.textContent === '·') && !/ SYN| FIN/.test(document.querySelector('.tf-stepper .lab').textContent)"));
  await focusK('f0');
  await ev("[...document.querySelectorAll('.tf-pal button')].find(b => b.textContent === 'SYN').click()"); await sleep(80);
  ok('④ 플래그 단추 SYN → 입력 및 다음 빈칸 이동', (await ev("document.querySelector('#tf-main input[data-k=\"f0\"]').value")) === 'SYN' && (await ev(act)) !== 'f0');
  const over = await ev(`(() => { const o = {}; TF.st.F.forEach(f => { if (f.kind === 'state') o[f.k] = f.ans === 'ESTABLISHED' ? 'estab' : f.ans === 'TIME_WAIT' ? 'TIMED_WAIT' : f.ans.replace(/_/g, '-').toLowerCase(); if (f.kind === 'flags') o[f.k] = f.alt[0] === 'SYN+ACK' ? 'syn ack' : f.alt[0] === 'FIN' ? 'FIN+ACK' : f.alt[0].toLowerCase(); }); o.f0 = 'SYN'; return o; })()`);
  await ev("document.querySelectorAll('#tf-main input.tf-in')[1].focus()"); const a4 = await answers(over); for (const v of a4.slice(1)) { await type(v); await enter(); }
  ok('④ 표기 바꾼 플래그·상태 → 모두 맞음 · 상태 그림 2칸 초록', await ev("!!document.querySelector('.pr-result.good') && document.querySelectorAll('#tf-fig rect.sbox.cur').length === 2"), await res());
  await shot('pc-6-conn-ok.png');
  await ctrlBtn('모든 줄'); await sleep(60);
  await fillAll({ cs0: 'CLOSE_WAIT', ss1: 'ESTABLISHED' });
  const r4 = await res();
  ok('④ 모든 줄 실수 안내: 서버 상태 · 셋째 ACK', r4.includes('서버(받는 쪽) 상태') && r4.includes('셋째 ACK'));
  await shot('pc-7-conn-mistakes.png');
  await ctrlBtn('일부 줄');

  // ── 7. ⑤ ACK · 빠른 재전송 ──
  await tab('빠른 재전송'); await sleep(100);
  ok('⑤ 받는 쪽 ACK 기본 = 무작위 · 페이지 세로 스크롤 없음', (await ev("TF.src === 'rand' && TF.st.ex === null")) && (await noPageY()));
  const dIdx = await ev("TF.st.res.rows.findIndex(r => r.rule === 'delay')");
  await fillAll(dIdx >= 0 ? { ['a' + dIdx]: '99999' } : {});
  if (dIdx >= 0) { ok('⑤ 지연 ACK 실수 안내', (await res()).includes('지연 ACK')); await setK('a' + dIdx, '-'); await enter(1 << 1); }
  ok('⑤ − (안 보냄) 포함 정답 → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-8-ack-rcv.png');
  await ctrlBtn('보내는 쪽 빠른 재전송'); await sleep(100);
  ok('⑤ 빠른 재전송 기본 = 무작위 · 재전송 보장', await ev("TF.src === 'rand' && TF.st.res.rtxAt !== null"));
  await ctrlBtn('기출·예제 그대로'); await sleep(100);
  await fillAll({ rt: '5', d0: '1' });
  const r5 = await res();
  ok('⑤ p.80 실수 안내(중복 · 재전송) · 사라진 ✕ 표시', r5.includes('중복으로 세지') && r5.includes('재전송') && (await ev("document.querySelectorAll('#tf-fig line.x').length === 2")));
  await setK('rt', '4'); await setK('d0', '0'); await enter(1 << 1);
  ok('⑤ p.80 고친 뒤 → 모두 맞음', await ev("!!document.querySelector('.pr-result.good')"));
  await shot('pc-9-fast80.png');

  // ── 8. 떠 있는 "개념 한 장" 창: 인라인 제거 · 열기 · 지금 탭 우선 · 탭 연동 · 드래그 · 리사이즈 · 키 격리 · Esc 닫기 ──
  ok('인라인 접힘 개념 카드(details.tf-concept) 제거됨', await ev("!document.querySelector('details.tf-concept')"));
  await ev("document.getElementById('tf-cbtn').click()"); await sleep(120);
  ok('📘 개념 한 장 버튼 → 떠 있는 창 열림(position:fixed, aria-expanded=true, .on)', await ev("document.getElementById('tf-cbtn').getAttribute('aria-expanded') === 'true' && document.getElementById('tf-cbtn').classList.contains('on') && !document.getElementById('tf-cwin').hidden && getComputedStyle(document.getElementById('tf-cwin')).position === 'fixed'"));
  ok('지금 탭(⑤ ACK·재전송) 카드 3장 맨 위 표시', await ev("document.querySelector('#tf-cchips button.on').textContent.includes('지금 탭') && document.querySelector('#tf-cbody .tf-csec-h').textContent.includes('ACK') && document.querySelectorAll('#tf-cbody .tf-ccard').length === 3"));
  // 탭 변경 연동
  await tab('수신 버퍼'); await sleep(100);
  ok('메인 탭 바꾸면 떠 있는 개념 창도 지금 탭(① 수신 버퍼)으로 연동', await ev("document.querySelector('#tf-cbody .tf-csec-h').textContent.includes('수신 버퍼') && document.querySelectorAll('#tf-cbody .tf-ccard').length === 3"));
  // 전체 칩: 지금 탭 섹션이 맨 위
  await ev("[...document.querySelectorAll('#tf-cchips button')].find(b => b.textContent === '전체').click()"); await sleep(60);
  ok('"전체" 칩에서도 지금 탭 섹션이 맨 위', await ev("document.querySelectorAll('#tf-cbody .tf-csec-h')[0].textContent.includes('수신 버퍼') && document.querySelectorAll('#tf-cbody .tf-ccard').length === 15"));
  await ev("[...document.querySelectorAll('#tf-cchips button')].find(b => b.textContent === '지금 탭').click()"); await sleep(60);
  // 드래그 이동 + localStorage 저장
  const rBefore = await ev("(() => { const r = document.getElementById('tf-cwin').getBoundingClientRect(), h = document.getElementById('tf-chd').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, hx: h.left + 80, hy: h.top + h.height / 2 }; })()");
  await dragMouse(rBefore.hx, rBefore.hy, rBefore.hx - 90, rBefore.hy + 30);
  const rAfterDrag = await ev("(() => { const r = document.getElementById('tf-cwin').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()");
  ok('개념 창 헤더 드래그로 이동 · localStorage 저장', rAfterDrag.x < rBefore.x - 40 && rAfterDrag.y > rBefore.y + 10 && (await ev("!!JSON.parse(localStorage.getItem('tfOpt')).cwin")), { rBefore, rAfterDrag });
  // 리사이즈 핸들 + localStorage 저장
  const rzPt = await ev("(() => { const r = document.getElementById('tf-cresize').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()");
  await dragMouse(rzPt.x, rzPt.y, rzPt.x + 50, rzPt.y + 35);
  const rAfterRz = await ev("(() => { const r = document.getElementById('tf-cwin').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()");
  ok('개념 창 우측 하단 리사이즈 핸들 크기 조절 · 저장', rAfterRz.w > rAfterDrag.w + 30 && rAfterRz.h > rAfterDrag.h + 20, { rAfterDrag, rAfterRz });
  await shot('pc-10-concept-win.png');
  // 키 격리 + Esc 닫기
  const sigBeforeEsc = await ev("JSON.stringify(TF.st.c)");
  await ev("document.getElementById('tf-cwin').focus()"); await enter(); await sleep(60);
  ok('개념 창 안 Enter 가 문제 화면으로 새지 않음', sigBeforeEsc === (await ev("JSON.stringify(TF.st.c)")));
  await key('Escape', 'Escape', ''); await sleep(80);
  ok('Esc 로 개념 창 닫힘 (aria-expanded=false)', await ev("document.getElementById('tf-cwin').hidden && document.getElementById('tf-cbtn').getAttribute('aria-expanded') === 'false'"));
  // 다시 열 때 위치/크기 복원
  await ev("document.getElementById('tf-cbtn').click()"); await sleep(80);
  const rRestore = await ev("(() => { const r = document.getElementById('tf-cwin').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })()");
  ok('다시 열 때 저장된 위치 · 크기 복원', Math.abs(rRestore.x - Math.round(rAfterRz.x)) <= 2 && Math.abs(rRestore.w - Math.round(rAfterRz.w)) <= 2, { rAfterRz, rRestore });
  await ev("document.querySelector('#tf-cwin .tf-cx').click()"); await sleep(60);

  // ── 9. OX 없음 · 도구 상자(` · Alt+4) 공존 ──
  let allOX = true;
  for (const t of ['수신 버퍼', '송신 창', 'Seq · ACK', '연결 맺기', '빠른 재전송']) { await tab(t); await sleep(60); if (!(await noOX())) allOX = false; }
  ok('다섯 탭 어디에도 O · X 고르는 단추 없음', allOX);
  await tab('수신 버퍼'); await sleep(80); await focusFirst();
  await key('`', 'Backquote', '`'); await sleep(150);
  ok('` → 계산기 열림 · 답 칸에 ` 안 찍힘', await ev("!!document.querySelector('.cnt-calc-out') && !document.querySelector('#tf-main input.tf-in').value.includes('`')"));
  await key('4', 'Digit4', '', 1); await sleep(150);
  ok('Alt+4 공식 → TCP 카드 먼저 (흐름 제어 카드 포함)', await ev("[...document.querySelectorAll('.cnt-formula-now')].some(e => /흐름 제어|TCP|RTT/.test(e.textContent))"));
  await shot('pc-11-toolbox.png');
  ok('1366 폭 가로 넘침 없음 · 세로 스크롤 없음', (await flowX()) && (await noPageY()));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
