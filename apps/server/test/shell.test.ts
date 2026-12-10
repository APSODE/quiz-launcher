import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { serve } from '@hono/node-server';
import { WebSocket } from 'ws';
import { makeTestApp, ORIGIN, login } from './helpers.ts';
import { attachShell, clean, shellHub } from '../src/shell.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
let server: Server;
let base = '';
let cookie = '';

beforeAll(async () => {
  t = await makeTestApp();
  t.ctx.config.shellRunnerToken = 'runner-secret';
  server = serve({ fetch: t.app.fetch, port: 0 }) as Server;
  await new Promise<void>((r) => server.once('listening', () => r()));
  attachShell(server, t.ctx);
  base = 'ws://127.0.0.1:' + (server.address() as AddressInfo).port;
  const res = await t.app.request('/api/auth/login', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'admin1234' }) });
  cookie = /qsid=[^;]+/.exec(res.headers.get('set-cookie') || '')![0];
}, 60000);
afterAll(() => { server?.close(); if (t) rmSync(t.base, { recursive: true, force: true }); });

/** 연결 결과: 열림(ws) 또는 거절 상태 코드 */
function connect(path: string, headers: Record<string, string>): Promise<{ ws?: WebSocket; status?: number; msgs: any[] }> {
  return new Promise((resolve) => {
    const msgs: any[] = [];
    const ws = new WebSocket(base + path, { headers });
    ws.on('message', (raw) => msgs.push(JSON.parse(raw.toString())));
    ws.on('open', () => resolve({ ws, msgs }));
    ws.on('unexpected-response', (_req, res) => resolve({ status: res.statusCode, msgs }));
    ws.on('error', () => {});
  });
}
const until = async (f: () => boolean, ms = 2000) => { const end = Date.now() + ms; while (!f()) { if (Date.now() > end) throw new Error('시간 초과'); await new Promise((r) => setTimeout(r, 10)); } };

describe('리눅스 명령 터미널 중계', () => {
  it('브라우저 메시지는 정해진 모양만 넘긴다', () => {
    expect(clean({ t: 'open', cols: 80, rows: 24, setup: 'mkdir a', extra: 1 })).toEqual({ t: 'open', cols: 80, rows: 24, setup: 'mkdir a' });
    expect(clean({ t: 'open', cols: 5, rows: 24 })).toBeNull();
    expect(clean({ t: 'in', d: 'ls\r' })).toEqual({ t: 'in', d: 'ls\r' });
    expect(clean({ t: 'in', d: 'x'.repeat(70000) })).toBeNull();
    expect(clean({ t: 'check', id: 3, cmd: 'test -d a' })).toEqual({ t: 'check', id: 3, cmd: 'test -d a' });
    expect(clean({ t: 'check', id: 3, cmd: 'x'.repeat(9000) })).toBeNull();
    expect(clean({ t: 'fresh', id: 1 })).toEqual({ t: 'fresh', id: 1, setup: '' });
    expect(clean({ t: 'detach' })).toBeNull();          // detach 는 서버만 보낸다
    expect(clean({ t: 'nope' })).toBeNull();
  });

  it('실행기 · 브라우저 연결 확인 (토큰 · 로그인 · Origin)', async () => {
    expect((await connect('/api/shell/runner', { 'x-shell-token': 'wrong' })).status).toBe(401);
    expect((await connect('/api/shell/term', { origin: ORIGIN })).status).toBe(401);
    expect((await connect('/api/shell/term', { origin: 'https://evil.example', cookie })).status).toBe(403);
    // 실행기가 없으면 열리자마자 runner 로 닫힌다
    const c = await connect('/api/shell/term', { origin: ORIGIN, cookie });
    await until(() => c.msgs.length > 0);
    expect(c.msgs[0]).toEqual({ t: 'closed', reason: 'runner' });
  });

  it('브라우저 ⇄ 실행기 중계 · 상태 · 새 탭 · 끊김(detach)', async () => {
    const r = await connect('/api/shell/runner', { 'x-shell-token': 'runner-secret' });
    r.ws!.send(JSON.stringify({ t: 'stats', active: 2, max: 20 }));
    await until(() => shellHub(t.ctx).status().max === 20);
    const a = await login(t.app);
    expect((await a.get('/shell/status')).json).toEqual({ enabled: true, online: true, active: 2, max: 20 });

    const c = await connect('/api/shell/term', { origin: ORIGIN, cookie });
    c.ws!.send(JSON.stringify({ t: 'in', d: 'ls\r' }));                 // open 전 입력은 버린다
    c.ws!.send(JSON.stringify({ t: 'open', cols: 100, rows: 30 }));
    c.ws!.send(JSON.stringify({ t: 'in', d: 'ls\r' }));
    await until(() => r.msgs.length >= 2);
    const sid = 'u' + t.admin.id;
    expect(r.msgs[0]).toEqual({ t: 'open', cols: 100, rows: 30, setup: '', sid });
    expect(r.msgs[1]).toEqual({ t: 'in', d: 'ls\r', sid });
    r.ws!.send(JSON.stringify({ t: 'out', sid, d: Buffer.from('hi').toString('base64') }));
    r.ws!.send(JSON.stringify({ t: 'out', sid: 'u999', d: 'eA==' }));     // 다른 사람 것은 안 온다
    await until(() => c.msgs.length >= 1);
    expect(c.msgs).toEqual([{ t: 'out', d: Buffer.from('hi').toString('base64') }]);

    // 새 탭: 앞 연결은 other-tab 으로 닫히고, 실행기에는 detach 가 가지 않는다
    const c2 = await connect('/api/shell/term', { origin: ORIGIN, cookie });
    await until(() => c.msgs.length >= 2);
    expect(c.msgs[1]).toEqual({ t: 'closed', reason: 'other-tab' });
    c2.ws!.send(JSON.stringify({ t: 'open', cols: 80, rows: 24 }));
    await until(() => r.msgs.length >= 3);
    expect(r.msgs.filter((m) => m.t === 'detach')).toHaveLength(0);
    c2.ws!.close();
    await until(() => r.msgs.some((m) => m.t === 'detach'));
    expect(r.msgs.at(-1)).toEqual({ t: 'detach', sid });

    // 실행기가 끊기면 상태는 꺼짐
    r.ws!.close();
    await until(() => !shellHub(t.ctx).status().online);
    expect((await a.get('/shell/status')).json.online).toBe(false);
  });
});
