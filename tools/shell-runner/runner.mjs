// 리눅스 명령 연습 실행기 (집 PC) — 오픈소스소프트웨어 플러그인 「리눅스 명령 완성 · 실행」의 진짜 우분투 터미널.
//
// 흐름: 브라우저 ⇄ (웹소켓) ⇄ 서버 /api/shell/term ⇄ (웹소켓, 이 실행기가 먼저 연결) ⇄ 실행기 ⇄ 도커 API ⇄ 세션별 컨테이너
//   - 서버로 나가는 연결만 쓴다(집 PC 에 열린 포트 없음). 토큰 = 서버 SHELL_RUNNER_TOKEN, 헤더 X-Shell-Token.
//   - 사람마다 컨테이너 하나(sid = 서버가 붙인 'u<사용자 id>'). 문제를 넘기면(fresh) 미리 띄워 둔 새 컨테이너로 바꿔 끼운다.
//   - 끊기면 5분(GRACE) 동안 같은 컨테이너로 다시 붙고(출력 64KB 다시 보여 줌), 넘으면 지운다. 무입력 10분 · 최대 30분.
//   - 사용자가 친 글자는 터미널 스트림으로만 들어간다. 도커 API 요청(경로 · JSON)에는 절대 넣지 않는다.
//     setup · check 스크립트도 컨테이너 안 bash 의 인자로만 넘긴다(그 사람 컨테이너 안에서만 실행 — 터미널에 직접 치는 것과 같은 권한).
//   - 친 명령 내용은 기록하지 않는다. 세션 열기 · 닫기 · 이유만 남긴다.
//
// 격리 (README 참고): gVisor(runsc) · 네트워크 없음 · 메모리 256MB · CPU 0.5 · 프로세스 128 · 권한 최소 · 호스트 폴더 마운트 없음.
//   gVisor 런타임(runsc-suid = runsc --allow-suid, 컨테이너 안 sudo 용)이 없으면 시작하지 않는다(시험용 SHELL_ALLOW_RUNC=1 만 예외).
import http from 'node:http';
import net from 'node:net';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';

const env = process.env;
// 앞에서부터 차례로 시도한다: Tailscale 직결(오라클 `tailscale serve --tcp 8788 tcp://127.0.0.1:8080`, WireGuard 로 암호화) → 안 되면 Cloudflare
const SERVERS = (env.SHELL_SERVER || 'ws://100.82.127.35:8788/api/shell/runner,wss://quiz.apsode.co.kr/api/shell/runner').split(',').map((s) => s.trim()).filter(Boolean);
const TOKEN = (env.SHELL_RUNNER_TOKEN || (env.TOKEN_FILE ? readFileSync(env.TOKEN_FILE, 'utf8') : '')).trim();
const SOCK = env.DOCKER_SOCK || '/var/run/docker.sock';
const IMAGE = env.SHELL_IMAGE || 'quiz-oss-ubuntu:1';
const INST = (env.SHELL_INSTANCE || 'main').replace(/[^\w.-]/g, '');   // 실행기 이름 — 시작할 때 이 이름의 남은 컨테이너만 정리(시험용 실행기가 운영 것을 지우지 않게)
const RUNTIME = env.SHELL_RUNTIME || 'runsc-suid';   // = runsc --allow-suid (README) — 기본 runsc 는 setuid 를 막아 sudo 가 안 된다
const MAX = int(env.SHELL_MAX, 20);             // 동시 세션
const POOL = int(env.SHELL_POOL, 3);            // 미리 띄워 둘 컨테이너
const GRACE_MS = int(env.SHELL_GRACE_S, 300) * 1000;
const IDLE_MS = int(env.SHELL_IDLE_S, 600) * 1000;
const LIFE_MS = int(env.SHELL_LIFE_S, 1800) * 1000;
const MEM = int(env.SHELL_MEM_MB, 256) * 1024 * 1024;
const CPUS = Number(env.SHELL_CPUS || 0.5);
const PIDS = int(env.SHELL_PIDS, 128);
const BUF_MAX = 64 * 1024;
const CHECK_TIMEOUT_S = 10;
const VERSION = 1;

function int(v, d) { const n = parseInt(v || '', 10); return Number.isFinite(n) && n > 0 ? n : d; }
const log = (...a) => console.log(new Date().toISOString().slice(0, 19), ...a);

// ── 도커 API (유닉스 소켓) ──
function api(method, path, body, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : JSON.stringify(body);
    const req = http.request({ socketPath: SOCK, method, path, timeout, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        let json = null;
        if ((res.headers['content-type'] || '').includes('json') && buf.length) { try { json = JSON.parse(buf.toString('utf8')); } catch { /* 무시 */ } }
        resolve({ status: res.statusCode, json, buf });
      });
    });
    req.on('timeout', () => req.destroy(new Error('도커 API 시간 초과: ' + method + ' ' + path.split('?')[0])));
    req.on('error', reject);
    req.end(data);
  });
}
async function ok(p, what) { const r = await p; if (r.status >= 300) throw new Error(`${what}: ${r.status} ${(r.json && r.json.message) || r.buf.toString('utf8').slice(0, 200)}`); return r; }

/** exec 를 붙잡아(hijack) 양방향 원시 스트림으로 — Tty 이면 다중화 머리말이 없다 */
function hijack(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({ socketPath: SOCK, method: 'POST', path, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), Connection: 'Upgrade', Upgrade: 'tcp' } });
    req.on('upgrade', (_res, socket, head) => resolve({ socket, head }));
    req.on('response', (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => reject(new Error('exec 연결 실패: ' + res.statusCode + ' ' + b.slice(0, 200)))); });
    req.on('error', reject);
    req.end(data);
  });
}
/** Tty 아닌 exec 출력(8바이트 머리말 다중화) → 문자열 */
function demux(buf) {
  const out = [];
  let i = 0;
  while (i + 8 <= buf.length) { const len = buf.readUInt32BE(i + 4); out.push(buf.subarray(i + 8, i + 8 + len)); i += 8 + len; }
  return Buffer.concat(out).toString('utf8');
}

const CAPS = ['CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'FSETID', 'KILL', 'SETUID', 'SETGID', 'SETPCAP', 'AUDIT_WRITE'];
async function createContainer() {
  const name = 'qsh-' + randomBytes(5).toString('hex');
  const r = await ok(api('POST', '/containers/create?name=' + name, {
    Image: IMAGE, Hostname: 'Ubuntu', User: 'root', Labels: { 'quiz-shell': '1', 'quiz-shell-inst': INST }, StopTimeout: 1, NetworkDisabled: true,
    HostConfig: {
      Runtime: RUNTIME, NetworkMode: 'none', AutoRemove: true, Init: true,
      Memory: MEM, MemorySwap: MEM, NanoCpus: Math.round(CPUS * 1e9), PidsLimit: PIDS,
      CapDrop: ['ALL'], CapAdd: CAPS,
      Ulimits: [{ Name: 'nofile', Soft: 1024, Hard: 1024 }, { Name: 'fsize', Soft: 128 * 1024 * 1024, Hard: 128 * 1024 * 1024 }],
      LogConfig: { Type: 'none' },
    },
  }), '컨테이너 만들기');
  const id = r.json.Id;
  await ok(api('POST', `/containers/${id}/start`), '컨테이너 시작');
  return id;
}
function removeContainer(id) { if (id) api('DELETE', `/containers/${id}?force=true`).catch(() => {}); }

/** 컨테이너 안에서 oss 로 bash -c 스크립트 실행 → { code, out } (출력 16KB까지) */
async function execScript(ctr, script, user = 'oss') {
  const c = await ok(api('POST', `/containers/${ctr}/exec`, {
    AttachStdout: true, AttachStderr: true, Tty: false, User: user, WorkingDir: '/home/oss',
    Env: ['HOME=/home/oss', 'USER=oss', 'LANG=ko_KR.UTF-8', 'TERM=xterm-256color'],
    Cmd: ['timeout', String(CHECK_TIMEOUT_S), 'bash', '-c', script],
  }), 'exec 만들기');
  const r = await api('POST', `/exec/${c.json.Id}/start`, { Detach: false, Tty: false }, (CHECK_TIMEOUT_S + 5) * 1000);
  const info = await api('GET', `/exec/${c.json.Id}/json`);
  return { code: info.json ? info.json.ExitCode : -1, out: demux(r.buf).slice(0, 16384) };
}

// ── 미리 띄워 둔 컨테이너 ──
const pool = [];
let filling = false;
async function fillPool() {
  if (filling) return;
  filling = true;
  try {
    while (pool.length < POOL && sessions.size + pool.length < MAX + POOL) pool.push(await createContainer());
  } catch (e) { log('미리 띄우기 실패:', e.message); } finally { filling = false; }
}
async function takeContainer() {
  const id = pool.shift() || await createContainer();
  setTimeout(fillPool, 50);
  return id;
}

// ── 세션 ──
/** @type {Map<string, any>} */
const sessions = new Map();

function send(m) { if (link && link.readyState === WebSocket.OPEN) link.send(JSON.stringify(m)); }

async function startTerm(s) {
  const c = await ok(api('POST', `/containers/${s.ctr}/exec`, {
    AttachStdin: true, AttachStdout: true, AttachStderr: true, Tty: true, User: 'oss', WorkingDir: '/home/oss',
    Env: ['HOME=/home/oss', 'USER=oss', 'LOGNAME=oss', 'SHELL=/bin/bash', 'TERM=xterm-256color', 'LANG=ko_KR.UTF-8', 'LANGUAGE=ko_KR:ko', 'TZ=Asia/Seoul'],
    Cmd: ['/bin/bash', '-l'],
  }), '터미널 exec 만들기');
  const execId = c.json.Id;
  const { socket, head } = await hijack(`/exec/${execId}/start`, { Detach: false, Tty: true });
  const term = { execId, socket, ctr: s.ctr };
  s.term = term;
  socket.setNoDelay(true);
  if (head && head.length) onOut(s, head);
  socket.on('data', (d) => { if (s.term === term) onOut(s, d); });
  socket.on('close', () => {
    if (s.term !== term || !sessions.has(s.sid)) return;
    s.term = null;
    onOut(s, Buffer.from('\r\n\x1b[2m[셸이 끝나서 새 셸을 엽니다]\x1b[0m\r\n'));
    startTerm(s).catch((e) => closeSession(s, 'error', e.message));
  });
  resize(s);
}
function resize(s) { if (s.term && s.cols && s.rows) api('POST', `/exec/${s.term.execId}/resize?h=${s.rows}&w=${s.cols}`).catch(() => {}); }

function onOut(s, d) {
  s.buf.push(d); s.bufLen += d.length;
  while (s.bufLen > BUF_MAX && s.buf.length > 1) s.bufLen -= s.buf.shift().length;
  if (!s.attached) return;
  s.pend.push(d);
  if (!s.flushT) s.flushT = setImmediate(() => flush(s));   // 같은 순간에 들어온 조각만 모아 바로 보낸다(키 입력 반응)
}
function flush(s) {
  s.flushT = null;
  if (!s.pend.length) return;
  const d = Buffer.concat(s.pend); s.pend = [];
  send({ t: 'out', sid: s.sid, d: d.toString('base64') });
}

function closeSession(s, reason, detail) {
  if (!sessions.has(s.sid)) return;
  sessions.delete(s.sid);
  if (s.term) { try { s.term.socket.destroy(); } catch { /* 무시 */ } s.term = null; }
  removeContainer(s.ctr);
  send({ t: 'closed', sid: s.sid, reason, detail: detail || '' });
  log(`세션 닫음 ${s.sid} (${reason}) · 사용 중 ${sessions.size}/${MAX}`);
  setTimeout(fillPool, 50);
  stats();
}
function stats() { send({ t: 'stats', active: sessions.size, max: MAX, pool: pool.length }); }

async function onOpen(m) {
  const sid = m.sid;
  const old = sessions.get(sid);
  if (old) {                                 // 다시 붙기: 같은 컨테이너 · 지난 출력 다시 보여 줌
    old.attached = true; old.detachedAt = 0; old.cols = m.cols; old.rows = m.rows; old.lastInput = Date.now();
    send({ t: 'ready', sid, resumed: true, left: Math.max(0, LIFE_MS - (Date.now() - old.openedAt)) });
    const all = Buffer.concat(old.buf);
    if (all.length) send({ t: 'out', sid, d: all.toString('base64') });
    resize(old);
    return;
  }
  if (sessions.size >= MAX) { send({ t: 'closed', sid, reason: 'full', detail: '' }); return; }
  const s = { sid, ctr: null, term: null, buf: [], bufLen: 0, pend: [], flushT: null, attached: true, openedAt: Date.now(), lastInput: Date.now(), detachedAt: 0, cols: m.cols, rows: m.rows, busy: Promise.resolve() };
  sessions.set(sid, s);
  try {
    s.ctr = await takeContainer();
    if (m.setup) await execScript(s.ctr, m.setup);
    send({ t: 'ready', sid, resumed: false, left: LIFE_MS });   // 셸 출력보다 먼저 (브라우저가 화면을 지운 뒤 받도록)
    await startTerm(s);
    log(`세션 열림 ${sid} · 사용 중 ${sessions.size}/${MAX}`);
    stats();
  } catch (e) { log('세션 열기 실패', sid, e.message); closeSession(s, 'error', '컨테이너를 띄우지 못했습니다'); }
}

/** 문제 넘김 · 환경 초기화: 새 컨테이너 + 준비 스크립트 → 터미널을 거기로 옮긴다 */
async function onFresh(s, m) {
  const oldCtr = s.ctr, oldTerm = s.term;
  let setupOut = '', code = 0;
  const ctr = await takeContainer();
  try { if (m.setup) { const r = await execScript(ctr, m.setup); setupOut = r.out; code = r.code; } }
  catch (e) { removeContainer(ctr); send({ t: 'freshed', sid: s.sid, id: m.id, ok: false, out: e.message }); return; }
  if (!sessions.has(s.sid)) { removeContainer(ctr); return; }
  s.ctr = ctr; s.term = null; s.buf = []; s.bufLen = 0; s.pend = [];
  if (oldTerm) { try { oldTerm.socket.destroy(); } catch { /* 무시 */ } }
  removeContainer(oldCtr);
  send({ t: 'freshed', sid: s.sid, id: m.id, ok: code === 0, out: code === 0 ? '' : setupOut });
  await startTerm(s);
}

async function onMessage(m) {
  if (!m || typeof m.sid !== 'string') return;
  if (m.t === 'open') return onOpen(m);
  const s = sessions.get(m.sid);
  if (!s) { if (m.t !== 'detach' && m.t !== 'close') send({ t: 'closed', sid: m.sid, reason: 'gone', detail: '' }); return; }
  switch (m.t) {
    case 'in':
      if (typeof m.d === 'string' && s.term) { s.lastInput = Date.now(); s.term.socket.write(m.d); }
      break;
    case 'resize':
      s.cols = m.cols; s.rows = m.rows; resize(s);
      break;
    case 'fresh':        // 차례대로 (빠르게 여러 번 눌러도 꼬이지 않게)
      s.lastInput = Date.now();
      s.busy = s.busy.then(() => onFresh(s, m)).catch((e) => closeSession(s, 'error', e.message));
      break;
    case 'check':
      s.busy = s.busy.then(async () => {
        if (!sessions.has(s.sid)) return;
        try { const r = await execScript(s.ctr, String(m.cmd || '')); send({ t: 'checked', sid: s.sid, id: m.id, code: r.code, out: r.out }); }
        catch (e) { send({ t: 'checked', sid: s.sid, id: m.id, code: -1, out: '', err: e.message }); }
      });
      break;
    case 'detach':
      s.attached = false; s.detachedAt = Date.now();
      break;
    case 'close':
      closeSession(s, 'closed');
      break;
  }
}

// 시간 제한 (15초마다)
setInterval(() => {
  const t = Date.now();
  for (const s of [...sessions.values()]) {
    if (!s.attached && s.detachedAt && t - s.detachedAt > GRACE_MS) closeSession(s, 'grace');
    else if (t - s.lastInput > IDLE_MS) closeSession(s, 'idle');
    else if (t - s.openedAt > LIFE_MS) closeSession(s, 'life');
  }
}, 15000).unref();

// ── 서버 연결 (끊기면 다시) ──
let link = null, backoff = 1000, si = 0;
function connect() {
  const SERVER = SERVERS[si];
  let opened = false;
  const ws = new WebSocket(SERVER, { headers: { 'X-Shell-Token': TOKEN }, handshakeTimeout: 5000, maxPayload: 1024 * 1024 });
  let alive = true;
  const ping = setInterval(() => { if (!alive) { ws.terminate(); return; } alive = false; try { ws.ping(); } catch { /* 무시 */ } }, 25000);
  ws.on('pong', () => { alive = true; });
  ws.on('open', () => {
    link = ws; backoff = 1000; opened = true;
    log('서버 연결됨', SERVER);
    send({ t: 'hello', v: VERSION, max: MAX });
    stats();
  });
  ws.on('message', (raw) => { alive = true; let m; try { m = JSON.parse(raw.toString('utf8')); } catch { return; } onMessage(m).catch((e) => log('처리 오류', e.message)); });
  ws.on('close', (code) => {
    clearInterval(ping);
    if (link === ws) link = null;
    for (const s of sessions.values()) if (s.attached) { s.attached = false; s.detachedAt = Date.now(); }   // 서버가 다시 붙으면 브라우저가 다시 연다
    // 열리지 못했으면 다음 주소를 바로 시도, 다 실패했거나 쓰던 연결이 끊기면 첫 주소부터 기다렸다 다시
    if (!opened && si + 1 < SERVERS.length) { si++; log(`연결 실패 (${code}) — 다음 주소로: ${SERVERS[si]}`); setTimeout(connect, 200); return; }
    si = 0;
    log(`서버 연결 끊김 (${code}) — ${Math.round(backoff / 1000)}초 뒤 다시`);
    setTimeout(connect, backoff);
    backoff = Math.min(backoff * 2, 30000);
  });
  ws.on('error', (e) => log('서버 연결 오류:', e.message));
}

async function main() {
  if (!TOKEN) { console.error('SHELL_RUNNER_TOKEN 또는 TOKEN_FILE 이 필요합니다.'); process.exit(1); }
  const info = await ok(api('GET', '/info'), '도커 정보');
  const runtimes = Object.keys(info.json.Runtimes || {});
  if (!runtimes.includes(RUNTIME)) { console.error(`도커에 런타임 '${RUNTIME}' 이 없습니다 (있는 것: ${runtimes.join(', ')}). README 의 gVisor 설치를 먼저 하세요.`); process.exit(1); }
  const gvisor = /(^|\/)runsc$/.test(String((info.json.Runtimes[RUNTIME] || {}).path || ''));     // 런타임 이름이 아니라 실제 실행 파일로 판단
  if (!gvisor && env.SHELL_ALLOW_RUNC !== '1') { console.error(`런타임 '${RUNTIME}' 은 gVisor(runsc) 가 아닙니다. 시험용(SHELL_ALLOW_RUNC=1)으로만 쓸 수 있습니다.`); process.exit(1); }
  if (!gvisor) log('⚠ 시험 모드: gVisor 가 아닌 런타임 —', RUNTIME, '(친구들에게 열지 말 것)');
  const img = await api('GET', `/images/${encodeURIComponent(IMAGE)}/json`);
  if (img.status !== 200) { console.error(`이미지 ${IMAGE} 가 없습니다: docker build -t ${IMAGE} tools/shell-runner/image`); process.exit(1); }
  // 지난 실행에서 남은 컨테이너 정리
  const left = await api('GET', '/containers/json?all=1&filters=' + encodeURIComponent(JSON.stringify({ label: ['quiz-shell=1', `quiz-shell-inst=${INST}`] })));
  for (const c of left.json || []) removeContainer(c.Id);
  if ((left.json || []).length) log(`남은 컨테이너 ${left.json.length}개 정리`);
  log(`실행기 시작 · 런타임 ${RUNTIME} · 이미지 ${IMAGE} · 동시 ${MAX} · 대기 ${POOL}`);
  await fillPool();
  connect();
}
// 대체 주소(Cloudflare)로 붙어 있으면 5분마다 첫 주소(Tailscale 직결)가 열렸는지 TCP 로만 확인하고,
// 쓰는 사람이 없을 때 끊어 첫 주소로 다시 붙는다(부팅 때 Tailscale 보다 먼저 떠서 Cloudflare 로 붙은 경우).
// 웹소켓으로 확인하면 서버가 새 실행기로 보고 지금 연결을 바꿔 버리므로 TCP 연결만 본다.
setInterval(() => {
  if (!link || si === 0 || SERVERS.length < 2 || sessions.size) return;
  const u = new URL(SERVERS[0]);
  const sock = net.connect({ host: u.hostname, port: Number(u.port) || (u.protocol === 'wss:' ? 443 : 80), timeout: 3000 });
  sock.on('connect', () => { sock.destroy(); if (link && !sessions.size) { log('첫 주소가 열려 다시 연결합니다:', SERVERS[0]); link.close(1000, 'switch'); } });
  sock.on('timeout', () => sock.destroy()); sock.on('error', () => {});
}, Number(env.SHELL_PROBE_MS) || 5 * 60 * 1000).unref();

const bye = () => { for (const s of sessions.values()) removeContainer(s.ctr); for (const id of pool) removeContainer(id); setTimeout(() => process.exit(0), 500); };
process.on('SIGTERM', bye); process.on('SIGINT', bye);
main().catch((e) => { console.error(e.message); process.exit(1); });
