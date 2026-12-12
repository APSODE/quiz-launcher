// 쉘 스크립트 연습(2_쉘_스크립트.js) 문항 확인: 가짜 서버 역할을 하며 실행기를 붙여, 플러그인과 같은 채점 함수로
// 모든 문항을 정답 · 다른 정답(통과해야 함) · 틀린 답(떨어져야 함)으로 돌린다. 문항마다 새 컨테이너, 어긋나면 종료 코드 1.
// 사용 (레포 루트, 실행기 이미지에 이 파일을 붙여 쓴다):
//   docker run -d --name scheck --network host -v "$PWD:/repo:ro" -v "$PWD/tools/shell-runner/check-scripts.mjs:/app/check-scripts.mjs:ro" quiz-shell-runner:1 node check-scripts.mjs
//   docker run --rm --network host -v /var/run/docker.sock:/var/run/docker.sock -e SHELL_SERVER=ws://127.0.0.1:18898 -e SHELL_RUNNER_TOKEN=x -e SHELL_INSTANCE=test \
//     [-e SHELL_IMAGE=…] quiz-shell-runner:1      → docker logs -f scheck   (ONLY=id1,id2 로 일부만, SHOW=1 이면 실제 출력도)
import { WebSocketServer } from 'ws';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const code = readFileSync(process.env.PLUGIN || '/repo/플러그인/오픈소스소프트웨어/2_쉘_스크립트.js', 'utf8');
const ctx = { registerPractice() {}, escHtml: (s) => String(s), window: {}, console, TextEncoder, btoa };
vm.createContext(ctx);
vm.runInContext(code + '\n;globalThis.P = { Q: SHP_Q, shpCheckScript, shpParse, shpCaseOk, shpFillCode, shpFillTextOk, shpStepScript, shpNorm, shpTooLong };', ctx);
const P = ctx.P, only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const wss = new WebSocketServer({ port: 18898 });
wss.on('connection', async (ws) => {
  const waiters = new Map();
  ws.on('message', (raw) => { const m = JSON.parse(raw); const k = m.t === 'freshed' ? 'f' + m.id : m.t === 'checked' ? 'c' + m.id : m.t; const f = waiters.get(k); if (f) { waiters.delete(k); f(m); } });
  const req = (key, m) => new Promise(r => { waiters.set(key, r); ws.send(JSON.stringify({ sid: 'u1', ...m })); });
  await req('ready', { t: 'open', cols: 120, rows: 30 });
  let id = 0, n = 0, fails = 0, maxLen = 0, maxMs = 0;
  const bad = (...a) => { fails++; console.log('✘', ...a); };
  const check = async (cmd) => { maxLen = Math.max(maxLen, cmd.length); if (cmd.length > 8192) bad('스크립트가 8KB 를 넘음'); const t = Date.now(); const r = await req('c' + (++id), { t: 'check', id, cmd }); maxMs = Math.max(maxMs, Date.now() - t); return r; };
  const grade = async (q, src) => {
    const r = await check(P.shpCheckScript(q, src, '@mark@')), res = P.shpParse(r.out, '@mark@', q.cases.length);
    if (process.env.SHOW) console.log(`── ${q.id}\n${res.map(x => P.shpNorm(x.out) + ` [${x.code}]`).join('\n·\n')}`);
    return { ok: res.every((x, i) => P.shpCaseOk(q.cases[i], x)) && !(q.need && !new RegExp(q.need[0]).test(src)), res };
  };
  for (const q of P.Q) {
    if (only && !only.includes(q.id)) continue;
    const fr = await req('f' + (++id), { t: 'fresh', id, setup: q.setup || '' });
    if (!fr.ok) bad(q.id, '준비 스크립트', fr.out);
    if (q.tab === 'step') {
      for (const [cmd, want] of [...[q.ans, ...q.alt].map(a => [a, true]), ...q.bad.map(a => [a, false])]) {
        await req('f' + (++id), { t: 'fresh', id, setup: q.setup || '' });
        await check('cd ~; ' + cmd);
        const r = await check(P.shpStepScript(q, '@mark@')), ok = q.steps.every((_, i) => r.out.includes(`@mark@${i} ok`));
        n++; if (ok !== want) bad(q.id, want ? '정답이 떨어짐' : '틀린 답이 통과', cmd, r.out);
      }
      continue;
    }
    const mk = q.tab === 'fill' ? (a) => P.shpFillCode(q, a) : (a) => a;
    const list = q.tab === 'pred' ? [[q.code, true]] : [...[q.ans, ...q.alt].map(a => [a, true]), ...q.bad.map(a => [a, false])];
    if (q.tab === 'fix') list.push([q.code, false]);
    if (q.tab === 'write') list.push(['#!/bin/bash\n', false]);
    if (q.tab === 'fill' && q.code.split('___').length - 1 !== q.ans.length) bad(q.id, '빈칸 수와 정답 수가 다름');
    for (const [a, want] of list) {
      const r = await grade(q, mk(a)); n++;
      if (r.ok !== want) bad(q.id, want ? '정답이 떨어짐' : '틀린 답이 통과', JSON.stringify(a), JSON.stringify(r.res));
      if (q.tab === 'fill') { n++; if (P.shpFillTextOk(q, a) !== want) bad(q.id, '글자 채점이 다름', JSON.stringify(a)); }
    }
    if (q.tab === 'pred') for (const b of q.bad) { n++; if (P.shpNorm(b) === P.shpNorm(q.cases[0].out)) bad(q.id, '틀린 출력이 정답과 같음'); }
  }
  console.log(`끝: ${n}회 확인, 어긋남 ${fails} (가장 긴 스크립트 ${maxLen}자, 가장 오래 걸린 채점 ${maxMs}ms)`);
  process.exit(fails ? 1 : 0);
});
