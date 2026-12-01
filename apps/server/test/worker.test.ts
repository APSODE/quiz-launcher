// 반영 작업자(집 PC): 켜져 있으면 작업자가 커밋 · push 하고 서버는 pull 만, 꺼져 있으면 서버가 직접. 같은 파일을 두 번 반영하지 않음
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chmodSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { makeTestApp, login, memberClient } from './helpers.ts';
import { git } from '../src/git.ts';
import { loadConfig } from '../src/config.ts';
import { openDb } from '../src/db.ts';
import { AppContext } from '../src/context.ts';
import { startWorker, runUploadJob } from '../src/commitWorkerServer.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
let worker: AppContext;
let server: Server;
const TOKEN = 'worker-test-token';

function uploadForm(name: string, data: unknown) {
  const fd = new FormData();
  fd.append('files', new File([JSON.stringify(data)], name, { type: 'application/json' }));
  return fd;
}
const upload = (title: string, q: string) => ({
  meta: { subject: '운영체제', exam: '중간고사', kind: '일반문제', title },
  questions: [{ category: '테스트', question: q, answer: true, explanation: 'x' }],
});

beforeAll(async () => {
  t = await makeTestApp();
  const dir = join(t.base, 'worker-content');
  const c = await git(t.base, ['clone', '-q', t.sandbox.remote, dir]);
  if (c.code !== 0) throw new Error(c.stderr);
  chmodSync(join(dir, 'tools/hooks/pre-commit'), 0o755);
  for (const a of [['config', 'core.hooksPath', 'tools/hooks'], ['config', 'core.fileMode', 'false']]) await git(dir, a);
  worker = new AppContext(openDb(':memory:'), loadConfig({ CONTENT_DIR: dir, CONTENT_BRANCH: 'main', DATABASE_PATH: ':memory:' }));
  await worker.init();
  server = startWorker(worker, { host: '127.0.0.1', port: 0, token: TOKEN, allow: new Set(['127.0.0.1']) });
  await new Promise((ok) => server.once('listening', ok));
  t.ctx.config.commitWorkerUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  t.ctx.config.commitWorkerToken = TOKEN;
}, 120000);
afterAll(() => { server?.close(); if (t) rmSync(t.base, { recursive: true, force: true }); });

async function submit(user: string, title: string, q: string) {
  const c = await memberClient(t, user, user);
  const up = await c.raw('POST', '/uploads', uploadForm(`${user}.json`, upload(title, q)));
  expect(up.status).toBe(200);
  return { id: up.json.upload.id as number, fid: up.json.upload.files[0].id as number };
}

describe('반영 작업자', () => {
  it('작업자가 켜져 있으면 작업자가 커밋 · push, 서버는 pull 만', async () => {
    const u = await submit('worker_a', '작업자 반영 테스트', '작업자 반영 테스트용 고유 문장입니다.');
    const admin = await login(t.app);
    const d = await admin.post(`/admin/uploads/${u.id}/decide`, { files: [{ id: u.fid, approve: true }] });
    expect(d.json.ok).toBe(true);
    expect(d.json.hookOutput).toContain('[집 PC에서 반영]');
    const remoteHead = (await git(t.sandbox.remote, ['rev-parse', 'main'])).stdout.trim();
    expect(d.json.commitSha).toBe(remoteHead);
    expect((await git(t.sandbox.content, ['rev-parse', 'HEAD'])).stdout.trim()).toBe(remoteHead);   // 서버가 pull 함
    const msg = (await git(t.sandbox.remote, ['log', '-1', '--format=%B', 'main'])).stdout;
    expect(msg).toMatch(new RegExp(`^Quiz-File: ${u.fid} `, 'm'));
    const f = (await admin.get(`/admin/uploads/${u.id}`)).json.files[0];
    expect(f.status).toBe('approved');
    expect(existsSync(join(t.sandbox.content, f.targetPath))).toBe(true);
  }, 120000);

  it('같은 파일을 다시 반영하라고 해도 새 커밋 없이 기존 커밋을 돌려준다', async () => {
    const head = (await git(t.sandbox.remote, ['rev-parse', 'main'])).stdout.trim();
    const msg = (await git(t.sandbox.remote, ['log', '-1', '--format=%B', 'main'])).stdout;
    const fid = Number(/^Quiz-File: (\d+) /m.exec(msg)![1]);
    const r = await runUploadJob(worker, { jobId: 'again', uploader: { username: 'wa', nickname: 'wa' }, approved: [{ id: fid, name: 'wa.json', raw: JSON.stringify(upload('작업자 반영 테스트', '작업자 반영 테스트용 고유 문장입니다.')) }] });
    expect(r).toMatchObject({ ok: true, commitSha: head });
    expect(r.hookOutput).toContain('이미 반영된');
    expect((await git(t.sandbox.remote, ['rev-parse', 'main'])).stdout.trim()).toBe(head);
  }, 120000);

  it('작업자가 꺼져 있으면 서버가 직접 반영', async () => {
    await new Promise((ok) => server.close(ok));
    const u = await submit('worker_b', '서버 직접 반영 테스트', '서버 직접 반영 테스트용 고유 문장입니다.');
    const admin = await login(t.app);
    const d = await admin.post(`/admin/uploads/${u.id}/decide`, { files: [{ id: u.fid, approve: true }] });
    expect(d.json.ok).toBe(true);
    expect(d.json.hookOutput ?? '').not.toContain('[집 PC에서 반영]');
    expect((await admin.get(`/admin/uploads/${u.id}`)).json.files[0].status).toBe('approved');
  }, 120000);
});
