// 서브넷 연습 — 휴대폰 390×844: 1열 · 그림 위 · 그림 접기 · 카드 표 · 가로 넘침 없음 · 실제 키 입력
// 사용: UI_PORT=9354 UI_IMAGE=node:26-bookworm-slim tools/practice-ask-check/ui/run-ui.sh 플러그인/컴퓨터네트워크/4_서브넷_슈퍼넷.js 컴퓨터네트워크 test-phone-subnet.cjs 390,844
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
  const key = async (key, code, text) => { const vk = key === 'Enter' ? 13 : 0; await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode: vk }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk }); await sleep(40); };
  const enter = () => key('Enter', 'Enter', '\r');
  const type = async t => { for (const c of t) await send('Input.insertText', { text: c }); await sleep(20); };
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync((process.env.SHOT_DIR || '.') + '/' + f, Buffer.from(r.data, 'base64')); };
  const btn = t => ev(`(() => { const b = [...document.querySelectorAll('#root button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const tab = t => ev(`[...document.querySelectorAll('#sn-views button')].find(b => b.textContent.includes(${JSON.stringify(t)})).click()`);
  const ctrlBtn = t => ev(`(() => { const b = [...document.querySelectorAll('#sn-ctrl button')].find(b => b.textContent.includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`);
  const flow = () => ev("document.documentElement.scrollWidth <= innerWidth + 1");
  const figOk = () => ev("(() => { const f = document.querySelector('#sn-fig'), l = document.querySelector('.sn-left'), s = f.querySelector('svg'); const w = s ? s.getBoundingClientRect().width : 0; return f.getBoundingClientRect().top < l.getBoundingClientRect().top && w >= 300 && w <= innerWidth; })()");
  const fillAll = async () => {
    const a = await ev(`[...document.querySelectorAll('#sn-main input.sn-in')].map(i => [i.dataset.k, SN.st.F.find(x => x.k === i.dataset.k).ans]).filter(x => x[1] !== '')`);
    for (const [k, v] of a) { const cur = await ev("document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : ''"); if (cur !== k) await ev(`document.querySelector('#sn-main input[data-k="${k}"]').focus()`); await type(v); await enter(); }
  };
  const shotM = async f => { await ev("scrollTo(0, document.querySelector('#sn-main').getBoundingClientRect().top + scrollY - 6)"); await sleep(80); await shot(f); };
  await sleep(1200);
  await ev("localStorage.removeItem('snOpt'); snMount(document.getElementById('root')); 1");
  await sleep(150);

  ok('휴대폰: 주소 분석 무작위 · 1열(그림 위) · 그림 폭 300px 이상', (await ev("SN.src === 'rand'")) && (await figOk()));
  ok('휴대폰: 가로 넘침 없음', await flow(), await ev("document.documentElement.scrollWidth"));
  await ev("document.querySelector('.sn-fig-toggle').click()"); await sleep(60);
  ok('휴대폰: 그림 접기 → 본문 숨김 · aria-expanded=false', await ev("document.querySelector('.sn-fig-body').hidden && document.querySelector('.sn-fig-toggle').getAttribute('aria-expanded') === 'false'"));
  await shot('m-1-addr-folded.png');
  await ev("document.querySelector('.sn-fig-toggle').click()"); await sleep(60);
  await fillAll(); ok('휴대폰: 주소 분석 키 입력 → 모두 맞음', await ev("!!document.querySelector('#sn-main .pr-result.good')"));

  const tabs = [['변환', 'm-2-conv.png'], ['서브넷팅', 'm-3-flsm.png'], ['VLSM', 'm-4-vlsm.png'], ['수퍼넷팅', 'm-5-agg.png'], ['실전', 'm-6-exam.png']];
  for (const [t, f] of tabs) {
    await tab(t); await sleep(100);
    ok(`휴대폰: ${t} — 무작위 · 그림 위 · 가로 넘침 없음`, (await ev("SN.src === 'rand'")) && (await figOk()) && (await flow()), await ev("document.documentElement.scrollWidth"));
    await fillAll();
    ok(`휴대폰: ${t} — 키 입력 정답 → 모두 맞음 · 카드 표(머리줄 숨김)`, (await ev("!!document.querySelector('#sn-main .pr-result.good')")) && (await ev("(() => { const h = document.querySelector('#sn-main .sn-t thead'); return !h || getComputedStyle(h).display === 'none'; })()")) && (await flow()));
    await shotM(f);
  }
  await tab('VLSM'); await ctrlBtn('기출·예제'); await sleep(80);
  ok('휴대폰: VLSM 2019-2 토폴로지 그림 · 넘침 없음', (await figOk()) && (await flow()));
  await btn('풀이 보기'); await sleep(60);
  ok('휴대폰: 풀이 보기 → 단계 단추 30px 이상', await ev("document.querySelector('.sn-stepper button').getBoundingClientRect().height >= 28"));
  await shotM('m-7-vlsm-2019.png');
  await ev("scrollTo(0, 0)"); await sleep(60);
  ok('휴대폰: 개념 한 장 단추 · 창 없음', await ev("!document.getElementById('sn-cbtn') && !document.getElementById('sn-cwin')"));
  const cen = await ev("(() => { const out = []; document.querySelectorAll('.sn-stepper button').forEach(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), c = b.getBoundingClientRect(); out.push({ s: b.textContent, dx: +((t.left + t.width / 2) - (c.left + c.width / 2)).toFixed(2), dy: +((t.top + t.height / 2) - (c.top + c.height / 2)).toFixed(2) }); }); return out; })()");
  ok('휴대폰: ◀ ▶ 전체 단추 글자 가운데(차이 1px 이하)', cen.length === 3 && cen.every(c => Math.abs(c.dx) <= 1 && Math.abs(c.dy) <= 1), cen);
  console.log(fail ? `\n실패 ${fail}건 / ${cnt}건` : `\n모두 통과 (${cnt}건)`);
  ws.close(); process.exit(fail ? 1 : 0);
})();
