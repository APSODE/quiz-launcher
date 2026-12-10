// 문항 확인: 가짜 서버 역할을 하며 실행기를 붙여, 모든 문항을 정답 · 다른 정답 · 틀린 답(zzwrong)으로 플러그인과 같은 순서로 돌린다.
// 사용 (레포 루트):
//   docker run -d --name qcheck --network host -v "$PWD:/repo:ro" quiz-shell-runner:1 node check-questions.mjs
//   docker run --rm --network host -v /var/run/docker.sock:/var/run/docker.sock -e SHELL_SERVER=ws://127.0.0.1:18899 -e SHELL_RUNNER_TOKEN=x -e SHELL_INSTANCE=test \
//     [-e SHELL_RUNTIME=runc -e SHELL_ALLOW_RUNC=1] quiz-shell-runner:1      → docker logs -f qcheck   (ONLY=id1,id2 로 일부만)
import { WebSocketServer } from 'ws';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const code = readFileSync(process.env.PLUGIN || '/repo/플러그인/오픈소스소프트웨어/1_리눅스_명령.js', 'utf8');
const ctx = { registerPractice() {}, escHtml: (s) => String(s), window: {}, console };
vm.createContext(ctx); vm.runInContext(code + '\n;globalThis.__Q = LX_Q;', ctx);
const Q = ctx.__Q;
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const wss = new WebSocketServer({ port: 18899 });
wss.on('connection', async (ws) => {
  let lastOut = Date.now(), outBuf = '';
  const waiters = new Map();
  ws.on('message', (raw) => { const m = JSON.parse(raw); if (m.t === 'out') { lastOut = Date.now(); outBuf += Buffer.from(m.d, 'base64').toString(); } else if (m.t === 'freshed') waiters.get('f' + m.id)?.(m); else if (m.t === 'checked') waiters.get('c' + m.id)?.(m); else if (m.t === 'ready') waiters.get('ready')?.(m); });
  const s = (m) => ws.send(JSON.stringify({ sid: 'u1', ...m }));
  const req = (key, m) => new Promise(r => { waiters.set(key, r); s(m); });
  const quiet = async (max) => { const st = Date.now(); while (true) { await wait(60); const n = Date.now(); if ((n - lastOut > 450 && n - st > 500) || n - st > max) return; } };
  await req('ready', { t: 'open', cols: 120, rows: 30 });
  let id = 0, fails = 0, n = 0;
  for (const q of Q) {
    if (q.noexec || q.chk.text) continue;
    if (only && !only.includes(q.id)) continue;
    const cands = [[q.ans, true], ...q.alt.map(a => [a, true]), ['zzwrong', false]];
    for (const [a, expect] of cands) {
      const fr = await req('f' + (++id), { t: 'fresh', id, setup: q.setup || '' });
      if (!fr.ok) console.log('SETUP FAIL', q.id, fr.out);
      await wait(700);
      if (q.pre) { s({ t: 'in', d: q.pre + '\r' }); await wait(900); }
      outBuf = ''; lastOut = Date.now();
      const cmd = q.tpl.replace('___', a);
      s({ t: 'in', d: '\x15' + cmd + '\r' });
      await quiet(6000);
      let script;
      if (q.chk.test) script = q.chk.test;
      else if (q.chk.same) script = `diff <( { ${cmd} ; } 2>&1 ) <( { ${q.chk.same} ; } 2>&1 ) >/dev/null`;
      else script = q.chk.run.split('{CMD}').join(cmd);
      const r = await req('c' + (++id), { t: 'check', id, cmd: script });
      const pass = r.code === 0; n++;
      if (pass !== expect) { fails++; console.log(`✘ ${q.id} [${a}] expected ${expect} got code ${r.code} ${r.out.slice(0,150)}\n   term: ${JSON.stringify(outBuf.slice(-300))}`); }
    }
  }
  console.log(`done ${n} runs, ${fails} mismatches`);
  process.exit(0);
});
