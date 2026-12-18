// 리눅스 명령 연습 터미널 중계 (2026-12-11, 오픈소스소프트웨어 플러그인 「리눅스 명령 완성 · 실행」)
//
// 브라우저 ⇄ 웹소켓 /api/shell/term ⇄ 이 서버 ⇄ 웹소켓 /api/shell/runner ⇄ 집 PC 실행기(tools/shell-runner/runner.mjs) ⇄ 세션별 우분투 컨테이너
//   - 실행기가 서버로 먼저 연결한다(집 PC 에 열린 포트 없음). 토큰 = SHELL_RUNNER_TOKEN, 헤더 X-Shell-Token. 비우면 이 기능은 꺼짐.
//   - 브라우저 연결: 로그인 쿠키 + Origin = PUBLIC_ORIGIN 확인. 사람마다 연결 하나(새 탭이 열리면 앞 연결을 닫는다).
//   - 서버는 내용을 해석하지 않고 형식 · 크기만 확인해 sid('u<사용자 id>')를 붙여 넘긴다. 친 명령은 기록하지 않는다(열기 · 닫기만 로그).
//   - 컨테이너 수명(끊긴 뒤 5분 유예 · 무입력 10분 · 최대 30분)과 동시 접속 한도는 실행기가 맡는다.
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { WebSocketServer, WebSocket } from 'ws';
import type { AppContext } from './context.ts';
import { requireUser, userFromCookieHeader, type Env } from './auth.ts';

const MAX_MSG = 64 * 1024;          // 브라우저 → 서버 한 메시지 (붙여 넣기 포함)
const MAX_SCRIPT = 8 * 1024;        // 준비 · 검사 스크립트
const PING_MS = 25_000;             // Cloudflare 터널 유휴 끊김(100초) 방지 + 죽은 연결 정리

export interface ShellStatus { enabled: boolean; online: boolean; active: number; max: number }

export class ShellHub {
  runner: WebSocket | null = null;
  stats = { active: 0, max: 0 };
  clients = new Map<string, WebSocket>();
  private token: string;
  constructor(token: string) { this.token = token; }
  get enabled(): boolean { return !!this.token; }

  status(): ShellStatus {
    const online = !!this.runner && this.runner.readyState === WebSocket.OPEN;
    return { enabled: this.enabled, online, active: online ? this.stats.active : 0, max: online ? this.stats.max : 0 };
  }

  tokenOk(given: string | undefined): boolean {
    if (!this.token || !given) return false;
    const a = Buffer.from(given), b = Buffer.from(this.token);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  toRunner(m: Record<string, unknown>): boolean {
    if (!this.runner || this.runner.readyState !== WebSocket.OPEN) return false;
    this.runner.send(JSON.stringify(m));
    return true;
  }

  /** 실행기 연결 */
  attachRunner(ws: WebSocket): void {
    if (this.runner) { try { this.runner.close(4000, 'replaced'); } catch { /* 무시 */ } }
    this.runner = ws;
    console.log('[shell] 실행기 연결됨');
    ws.on('message', (raw) => {
      let m: { t?: string; sid?: unknown; active?: number; max?: number };
      try { m = JSON.parse(raw.toString()); } catch { return; }
      if (m.t === 'stats') { this.stats = { active: Number(m.active) || 0, max: Number(m.max) || 0 }; return; }
      if (m.t === 'hello') { this.stats.max = Number(m.max) || 0; return; }
      if (typeof m.sid !== 'string') return;
      const c = this.clients.get(m.sid);
      if (!c || c.readyState !== WebSocket.OPEN) return;
      const { sid: _sid, ...rest } = m;
      c.send(JSON.stringify(rest));
      if (m.t === 'closed') { this.clients.delete(m.sid); c.close(1000, 'closed'); }
    });
    ws.on('close', () => {
      if (this.runner !== ws) return;
      this.runner = null;
      console.log('[shell] 실행기 연결 끊김');
      for (const [sid, c] of this.clients) { try { c.send(JSON.stringify({ t: 'closed', reason: 'runner' })); c.close(1000, 'runner'); } catch { /* 무시 */ } this.clients.delete(sid); }
    });
  }

  /** 브라우저 연결 (로그인 확인 뒤) */
  attachClient(ws: WebSocket, userId: number): void {
    const sid = 'u' + userId;
    const prev = this.clients.get(sid);
    if (prev) { try { prev.send(JSON.stringify({ t: 'closed', reason: 'other-tab' })); prev.close(1000, 'other-tab'); } catch { /* 무시 */ } }
    this.clients.set(sid, ws);
    let opened = false;
    if (!this.status().online) { ws.send(JSON.stringify({ t: 'closed', reason: 'runner' })); ws.close(1000, 'runner'); this.clients.delete(sid); return; }
    ws.on('message', (raw, isBinary) => {
      if (isBinary) return;
      let m: Record<string, unknown>;
      try { m = JSON.parse(raw.toString()); } catch { return; }
      const out = clean(m);
      if (!out) return;
      if (out.t === 'open') { if (opened) return; opened = true; console.log(`[shell] 열기 ${sid}`); }
      else if (!opened) return;
      if (!this.toRunner({ ...out, sid })) { ws.send(JSON.stringify({ t: 'closed', reason: 'runner' })); ws.close(1000, 'runner'); }
    });
    ws.on('close', () => {
      if (this.clients.get(sid) !== ws) return;        // 새 탭이 이미 자리를 차지했다
      this.clients.delete(sid);
      if (opened) { this.toRunner({ t: 'detach', sid }); console.log(`[shell] 끊김 ${sid} (5분 유예)`); }
    });
  }
}

const dim = (v: unknown, lo: number, hi: number): number | null => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : null);
const script = (v: unknown): string | null => (v === undefined ? '' : typeof v === 'string' && v.length <= MAX_SCRIPT ? v : null);

/** 브라우저 메시지 → 실행기로 넘길 모양 (모르는 필드는 버린다). 잘못되면 null */
export function clean(m: Record<string, unknown>): Record<string, unknown> | null {
  const cols = dim(m.cols, 10, 400), rows = dim(m.rows, 4, 200);
  switch (m.t) {
    case 'open': { const setup = script(m.setup); return cols && rows && setup !== null ? { t: 'open', cols, rows, setup } : null; }
    case 'in': return typeof m.d === 'string' && m.d.length > 0 && m.d.length <= MAX_MSG ? { t: 'in', d: m.d } : null;
    case 'resize': return cols && rows ? { t: 'resize', cols, rows } : null;
    case 'fresh': { const setup = script(m.setup); const id = dim(m.id, 0, 1e9); return setup !== null && id !== null ? { t: 'fresh', id, setup } : null; }
    case 'check': { const cmd = script(m.cmd); const id = dim(m.id, 0, 1e9); return cmd && id !== null ? { t: 'check', id, cmd } : null; }
    case 'close': return { t: 'close' };
    default: return null;
  }
}

const hubs = new WeakMap<AppContext, ShellHub>();
export function shellHub(app: AppContext): ShellHub {
  let h = hubs.get(app);
  if (!h) { h = new ShellHub(app.config.shellRunnerToken); hubs.set(app, h); }
  return h;
}

/** node http 서버의 upgrade 를 받아 두 웹소켓 경로를 처리한다 (index.ts 에서 한 번) */
export function attachShell(server: Server, app: AppContext): void {
  const hub = shellHub(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG + 1024, perMessageDeflate: false });
  const runnerWss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 * 1024, perMessageDeflate: false });
  const alive = new WeakMap<WebSocket, boolean>();
  const track = (ws: WebSocket) => { alive.set(ws, true); ws.on('pong', () => alive.set(ws, true)); };
  const timer = setInterval(() => {
    for (const set of [wss.clients, runnerWss.clients]) for (const ws of set) {
      if (!alive.get(ws)) { ws.terminate(); continue; }
      alive.set(ws, false);
      try { ws.ping(); } catch { /* 무시 */ }
    }
  }, PING_MS);
  timer.unref();

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = (req.url || '').split('?')[0];
    const deny = (code: number, msg: string) => { socket.write(`HTTP/1.1 ${code} ${msg}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); socket.destroy(); };
    if (path === '/api/shell/runner') {
      if (!hub.tokenOk(req.headers['x-shell-token'] as string | undefined)) return deny(401, 'Unauthorized');
      runnerWss.handleUpgrade(req, socket, head, (ws) => { track(ws); hub.attachRunner(ws); });
      return;
    }
    if (path === '/api/shell/term') {
      if (!hub.enabled) return deny(503, 'Service Unavailable');
      if (req.headers.origin !== app.config.publicOrigin) return deny(403, 'Forbidden');      // 다른 사이트에서 쿠키로 여는 것 차단
      const u = userFromCookieHeader(app, req.headers.cookie);
      if (!u) return deny(401, 'Unauthorized');
      wss.handleUpgrade(req, socket, head, (ws) => { track(ws); hub.attachClient(ws, u.id); });
      return;
    }
    if (path.startsWith('/api/battle/')) return;   // 실시간 대결 웹소켓은 battle.ts 의 upgrade 처리가 맡는다
    socket.destroy();
  });
}

export function shellRoutes(): Hono<Env> {
  const r = new Hono<Env>();
  r.get('/shell/status', (c) => { requireUser(c); return c.json(shellHub(c.get('app')).status()); });
  return r;
}
