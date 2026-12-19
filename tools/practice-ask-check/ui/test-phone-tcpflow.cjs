// 휴대폰(390×844) 화면 검사 (2차 수정) — 1열 배치 · 그림 접기/펼치기 · 개념 아래 시트 · 가로 넘침 0 · 입력 흐름
// 사용: check/ui/run-ui.sh test-phone-tcpflow.cjs 390,844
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
  const shot = async (f, full) => {
    let clip;
    if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 3000), scale: 1 }; }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
    fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64'));
  };
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  await sleep(1200);
  await ev("localStorage.removeItem('tfOpt'); tfMount(document.getElementById('root')); 1");
  await sleep(120);

  const tab = t => ev(`[...document.querySelectorAll('#tf-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const ctrlBtn = t => ev(`[...document.querySelectorAll('#tf-ctrl button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const flow = () => ev("document.documentElement.scrollWidth <= innerWidth + 1");
  const answers = () => ev(`[...document.querySelectorAll('#tf-main input.tf-in')].map(i => { const f = TF.st.F.find(x => x.k === i.dataset.k); return f.kind === 'flags' ? f.alt[0] : f.ans === null ? '-' : String(f.ans); })`);
  const fillAll = async () => { await ev("document.querySelector('#tf-main input.tf-in').focus()"); for (const v of await answers()) { await type(v); await enter(); } };
  const figOk = () => ev("(() => { const f = document.querySelector('#tf-fig'), l = document.querySelector('.tf-left'), s = f.querySelector('svg').getBoundingClientRect(); return f.getBoundingClientRect().top < l.getBoundingClientRect().top && s.width >= 300 && s.width <= innerWidth; })()");
  const fontPx = () => ev("(() => { const t = [...document.querySelectorAll('#tf-fig svg text')].find(x => /Seq|ACK|AN|rwnd/.test(x.textContent)); return t ? t.getBoundingClientRect().height : 0; })()");
  const shotM = async (f) => { await ev("scrollTo(0, document.querySelector('#tf-main').getBoundingClientRect().top + scrollY - 6)"); await sleep(80); await shot(f); };

  ok('휴대폰: 처음 탭 ① 무작위 기본 · 1열 세로 배치(그림 위) · 폭 300px 이상', (await ev("TF.src === 'rand'")) && (await figOk()));
  ok('휴대폰: 그림 글자 높이 10px 이상', (await fontPx()) >= 10, await fontPx());
  ok('휴대폰: 가로 넘침 없음 (①)', await flow(), await ev("document.documentElement.scrollWidth"));

  // 그림 접기 / 펼치기 토글
  await ev("document.querySelector('.tf-fig-toggle').click()"); await sleep(80);
  ok('휴대폰: 그림 접기 → 그림 본문 숨김 · aria-expanded=false', await ev("document.querySelector('.tf-fig-body').hidden && document.querySelector('.tf-fig-toggle').getAttribute('aria-expanded') === 'false'"));
  await shot('m-1-rw-collapsed.png');
  await ev("document.querySelector('.tf-fig-toggle').click()"); await sleep(80);
  ok('휴대폰: 그림 보기 → 다시 펼침', await ev("!document.querySelector('.tf-fig-body').hidden && document.querySelector('.tf-fig-toggle').getAttribute('aria-expanded') === 'true'"));

  // 기출 2025-3 전환 및 풀이
  await ctrlBtn('기출·예제 그대로'); await sleep(80);
  await fillAll();
  ok('휴대폰: 2025-3 키 입력 → 모두 맞음 · 표 카드 꼴', await ev("!!document.querySelector('.pr-result.good') && getComputedStyle(document.querySelector('.tf-t thead')).display === 'none'"));
  await shotM('m-2-rw2025.png');

  // 나머지 4개 탭 무작위 풀이 + 가로 넘침 0
  const tabs = [['송신 창', 'm-3-send.png'], ['Seq · ACK', 'm-4-seq.png'], ['연결 맺기', 'm-5-conn.png'], ['빠른 재전송', 'm-6-ack.png']];
  for (const [t, f] of tabs) {
    await tab(t); await sleep(100);
    ok(`휴대폰: ${t} — 무작위 기본 · 그림 위 · 가로 넘침 없음`, (await ev("TF.src === 'rand'")) && (await figOk()) && (await flow()), await ev("document.documentElement.scrollWidth"));
    await fillAll();
    ok(`휴대폰: ${t} — 키 입력 정답 → 모두 맞음`, await ev("!!document.querySelector('.pr-result.good')"));
    await shotM(f);
  }
  await ctrlBtn('보내는 쪽 빠른 재전송'); await sleep(80); await ctrlBtn('기출·예제 그대로'); await sleep(80);
  ok('휴대폰: 빠른 재전송 p.80 그림 · 넘침 없음', (await figOk()) && (await flow()));

  // 연결 풀이 보기 (그림 접힌 상태에서도 자동 펼침 + 단계 넘기기)
  await tab('연결 맺기'); await sleep(80);
  await ev("document.querySelector('.tf-fig-toggle').click()"); await sleep(60);
  await btn('풀이 보기'); await sleep(80);
  ok('휴대폰: 풀이 보기 시 그림 자동 펼침 · 단계 단추 30px 이상', await ev("!document.querySelector('.tf-fig-body').hidden && document.querySelector('.tf-stepper button').getBoundingClientRect().height >= 30"));
  await ev("document.querySelector('.tf-stepper button[aria-label=\"다음 단계\"]').click()"); await sleep(60);
  ok('휴대폰: ▶ → 2단계 · 상태 그림 초록 2칸', (await ev("document.querySelector('.tf-stepper .lab').textContent")).startsWith('2 /') && (await ev("document.querySelectorAll('#tf-fig rect.sbox.cur').length === 2")));

  // 개념 한 장 → 아래 시트 + 잡기 막대 + 배경 클릭 닫기
  await ev("scrollTo(0, 0)"); await sleep(60);
  await ev("document.getElementById('tf-cbtn').click()"); await sleep(120);
  const sh = await ev("(() => { const cw = document.documentElement.clientWidth, ch = document.documentElement.clientHeight, w = document.getElementById('tf-cwin').getBoundingClientRect(), g = document.querySelector('.tf-cgrab').getBoundingClientRect(), b = document.getElementById('tf-cbackdrop').getBoundingClientRect(); return { bottomOk: w.bottom >= ch - 2, fullW: w.width >= cw - 2, grabOk: g.width >= 36 && g.height >= 3, bgOk: b.width >= cw - 2 && b.height >= ch - 2 }; })()");
  ok('휴대폰: 개념 한 장 아래 시트 · 잡기 막대 · 어두운 배경 · 넘침 없음', sh.bottomOk && sh.fullW && sh.grabOk && sh.bgOk && (await flow()), sh);
  await shot('m-7-concept-sheet.png');
  await ev("document.getElementById('tf-cbackdrop').click()"); await sleep(80);
  ok('휴대폰: 배경 클릭 → 아래 시트 닫힘', await ev("document.getElementById('tf-cwin').hidden"));

  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  ws.close(); process.exit(fail ? 1 : 0);
})();
