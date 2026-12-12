// vim 편집기 연습(3_vim_편집기.js) 문항 확인: 가짜 서버 역할을 하며 실행기를 붙여, 플러그인과 같은 채점 함수로 실제 컨테이너 vim 에서 돌린다.
//   키 맞히기 · 실행 모드: 정답 · 다른 정답은 통과, 틀린 답은 떨어져야 한다(진짜 vim 채점과 글자 비교 둘 다). pre 가 있으면 now(보여 주는 지금 내용)도 맞는지 본다.
//   직접 편집 미션: 홈에 준비한 파일을 모범 키(solve)로 실제 고친 뒤(사용자 터미널과 같은 기본 설정의 vim) 미션 채점을 돌려 통과, 손대지 않은 상태는 떨어져야 한다.
//   설정 · 파일: 정답 절차(ans)는 모든 단계 통과, 틀린 절차(bad)는 한 단계 이상 떨어져야 한다. 절차 안에서 vk 파일 '키' 로 vim 을 돌릴 수 있다.
// 문항마다 새 컨테이너, 어긋나면 종료 코드 1.
// 사용 (레포 루트, 실행기 이미지에 이 파일을 붙여 쓴다):
//   docker run -d --name vcheck --network host -v "$PWD:/repo:ro" -v "$PWD/tools/shell-runner/check-vim.mjs:/app/check-vim.mjs:ro" quiz-shell-runner:1 node check-vim.mjs
//   docker run --rm --network host -v /var/run/docker.sock:/var/run/docker.sock -e SHELL_SERVER=ws://127.0.0.1:18897 -e SHELL_RUNNER_TOKEN=x -e SHELL_INSTANCE=test \
//     [-e SHELL_IMAGE=…] quiz-shell-runner:1      → docker logs -f vcheck   (ONLY=id1,id2 로 일부만, SHOW=1 이면 실제 결과도)
import { WebSocketServer } from 'ws';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const code = readFileSync(process.env.PLUGIN || '/repo/플러그인/오픈소스소프트웨어/3_vim_편집기.js', 'utf8');
const ctx = { registerPractice() {}, escHtml: (s) => String(s), window: {}, console, TextEncoder, btoa };
vm.createContext(ctx);
vm.runInContext(code + '\n;globalThis.P = { Q: VIM_Q, vimRaw, vimTextOk, vimRunScript, vimParse, vimResOk, vimNorm, vimEditScript, vimEditParse, vimStepScript, vimSetupOf, VIM_MAX_KEYS };', ctx);
const P = ctx.P, only = process.env.ONLY ? process.env.ONLY.split(',') : null;
// 사용자 터미널과 같은 설정(시스템 vimrc · defaults.vim)의 vim 에 키를 넣는다: vk '파일들' '키(printf %b)'
const VK = String.raw`vk(){ printf '%b' "$2" > /tmp/.vk; TERM=dumb timeout 4 script -qec "vim -N -i NONE -n -c 'call feedkeys(join(readfile(\"/tmp/.vk\",\"b\"),\"\\n\"),\"t\")' $1" /dev/null </dev/null >/dev/null 2>&1; }` + '\n';
const wss = new WebSocketServer({ port: 18897 });
wss.on('connection', async (ws) => {
  const waiters = new Map();
  ws.on('message', (raw) => { const m = JSON.parse(raw); const k = m.t === 'freshed' ? 'f' + m.id : m.t === 'checked' ? 'c' + m.id : m.t; const f = waiters.get(k); if (f) { waiters.delete(k); f(m); } });
  const req = (key, m) => new Promise(r => { waiters.set(key, r); ws.send(JSON.stringify({ sid: 'u1', ...m })); });
  await req('ready', { t: 'open', cols: 120, rows: 30 });
  let id = 0, n = 0, fails = 0, maxLen = 0, maxMs = 0;
  const bad = (...a) => { fails++; console.log('✘', ...a); };
  const check = async (cmd) => { maxLen = Math.max(maxLen, cmd.length); if (cmd.length > 8192) bad('스크립트가 8KB 를 넘음'); const t = Date.now(); const r = await req('c' + (++id), { t: 'check', id, cmd }); maxMs = Math.max(maxMs, Date.now() - t); return r; };
  const fresh = async (q) => { const fr = await req('f' + (++id), { t: 'fresh', id, setup: P.vimSetupOf(q) }); if (!fr.ok) bad(q.id, '준비 스크립트', fr.out); };
  const run = async (q, keys) => { const r = await check(P.vimRunScript(q, P.vimRaw(keys), '@mark@')); const res = P.vimParse(r.out, '@mark@'); if (process.env.SHOW) console.log(`── ${q.id} [${JSON.stringify(keys)}]\n${res ? `${res.quit ? 'Q' : 'R'} ${res.code}\n${res.text}` : r.out}`); return res; };
  for (const q of P.Q) {
    if (only && !only.includes(q.id)) continue;
    await fresh(q);
    if (q.tab === 'key' || q.tab === 'ex') {
      if ((q.mode === 'mark') !== q.want.includes('▮')) bad(q.id, 'mark 문항인데 목표에 ▮ 가 없음(또는 반대)');
      if ((q.start.match(/▮/g) || []).length !== 1) bad(q.id, '처음 내용에 ▮ 가 하나가 아님');
      if (q.pre) { const r = await run({ ...q, mode: 'buf', want: q.now }, ''); n++; if (!P.vimResOk({ ...q, mode: 'buf', want: q.now }, r)) bad(q.id, 'now 가 pre 뒤 내용과 다름', JSON.stringify(r)); }
      for (const [a, want] of [...[q.ans, ...q.alt].map(a => [a, true]), ...q.bad.map(a => [a, false])]) {
        if (P.vimRaw(a).length > P.VIM_MAX_KEYS) bad(q.id, '키가 너무 김', a);
        const r = await run(q, a); n++;
        if (P.vimResOk(q, r) !== want) bad(q.id, want ? '정답이 떨어짐' : '틀린 답이 통과', JSON.stringify(a), JSON.stringify(r));
        n++; if (P.vimTextOk(q, a) !== want) bad(q.id, '글자 채점이 다름', JSON.stringify(a));
      }
      continue;
    }
    if (q.tab === 'edit') {
      const ev = async () => { const r = await check(P.vimEditScript(q, '@mark@')); const e = P.vimEditParse(r.out, '@mark@'); return { e, ok: !!e && e.file && P.vimNorm(e.text) === P.vimNorm(q.want) }; };
      let r = await ev(); n++;
      if (r.ok) bad(q.id, '손대지 않았는데 통과');
      const keys = P.vimRaw(q.solve);
      const esc = [...new TextEncoder().encode(keys)].map(b => '\\x' + b.toString(16).padStart(2, '0')).join('');
      await check('cd ~\n' + VK + `vk ${q.file} '${esc}'\n`);
      r = await ev(); n++;
      if (process.env.SHOW) console.log(`── ${q.id}\n${r.e && r.e.text}`);
      if (!r.ok) bad(q.id, '모범 키로 고쳤는데 떨어짐', JSON.stringify(r.e));
      if (r.e && r.e.vim) bad(q.id, '모범 키 뒤에도 vim 이 남아 있음');
      continue;
    }
    if (q.tab === 'set') {
      for (const [cmd, want] of [[q.ans, true], ...q.bad.map(a => [a, false])]) {
        await fresh(q);
        await check('cd ~\n' + VK + cmd + '\nexit 0\n');
        const r = await check(P.vimStepScript(q, '@mark@')), st = q.steps.map((_, i) => r.out.includes(`@mark@${i} ok`)), ok = st.every(Boolean);
        n++; if (ok !== want) bad(q.id, want ? '정답 절차가 떨어짐' : '틀린 절차가 통과', cmd, JSON.stringify(st));
        else if (process.env.SHOW) console.log(`── ${q.id} ${want ? '정답' : '틀림'} ${JSON.stringify(st)}`);
      }
    }
  }
  console.log(`끝: ${n}회 확인, 어긋남 ${fails} (가장 긴 스크립트 ${maxLen}자, 가장 오래 걸린 채점 ${maxMs}ms)`);
  process.exit(fails ? 1 : 0);
});
