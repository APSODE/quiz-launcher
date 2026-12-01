// 반영 작업자 서버 — 집 PC에서 돈다(scripts/commit-worker.ts). 오라클 서버가 Tailscale 로 보낸 승인 파일을
// 이 PC 의 콘텐츠 작업 사본에서 서버와 같은 코드(commitApproved: 다시 검사 → 파일 쓰기 → 커밋 훅 → push)로 반영한다.
// 서버는 결과를 받고 git pull 만 한다. 클라이언트는 commitWorker.ts.
//
// GET  /health          → { ok, head }
// POST /commit-upload   { jobId, uploader, via, author, approved: [{ id, name, raw }] } → WorkerReply
// 헤더 x-worker-token 필수, 허용 IP 만 받는다.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import type { UploadJson } from '@quiz/core';
import type { AppContext } from './context.ts';
import { git } from './git.ts';
import { commitApproved } from './uploads.ts';
import type { WorkerReply } from './commitWorker.ts';

const MAX_BODY = 30 * 1024 * 1024;

export interface WorkerOptions { host: string; port: number; token: string; allow: Set<string> }

const sameToken = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const ipOf = (req: IncomingMessage) => (req.socket.remoteAddress || '').replace(/^::ffff:/, '');

function send(res: ServerResponse, code: number, obj: unknown) {
  const data = Buffer.from(JSON.stringify(obj));
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'content-length': data.length });
  res.end(data);
}

async function readBody(req: IncomingMessage): Promise<string> {
  let n = 0; const chunks: Buffer[] = [];
  for await (const c of req) { n += (c as Buffer).length; if (n > MAX_BODY) throw new Error('본문이 너무 큽니다'); chunks.push(c as Buffer); }
  return Buffer.concat(chunks).toString('utf8');
}

/** 작업 한 건: 서버와 같은 commitApproved. push 가 밀리면 rebase 하지 않고 작업 사본을 원격으로 되돌린 뒤 fallback(서버가 직접) */
export async function runUploadJob(app: AppContext, b: { jobId: string; uploader: { username: string; nickname: string }; via?: string; author?: { name: string; email: string }; approved: { id: number; name: string; raw: string }[] }): Promise<WorkerReply> {
  return app.lock.run(async () => {
    if (b.author?.name) { app.config.gitAuthorName = b.author.name; app.config.gitAuthorEmail = b.author.email; }
    const approved = b.approved.map((a) => ({ row: { id: a.id, original_name: a.name, raw_json: a.raw }, data: JSON.parse(a.raw) as UploadJson }));
    const r = await commitApproved(app, approved, b.uploader, b.via ?? '', b.jobId, { rebaseOnPushFail: false });
    const paths = r.paths ? [...r.paths] as [number, string][] : undefined;
    if (r.ok || (paths && !r.error)) return { ok: r.ok, commitSha: r.commitSha, hookOutput: r.hookOutput, paths };
    if (paths) {
      // 로컬에만 커밋되고 push 실패 → 이 커밋은 버리고 원격 상태로 되돌린다
      const dir = app.config.contentDir, br = app.config.contentBranch;
      await git(dir, ['fetch', '-q', 'origin', br]);
      await git(dir, ['reset', '-q', '--hard', `origin/${br}`]);
      app.pullWarning = null;
      app.reloadNow();
      return { ok: false, fallback: true, error: r.error };
    }
    // pull · add 실패는 작업자 쪽 문제 → 서버가 직접. 검사 · 훅 오류는 내용 문제라 그대로 돌려준다
    if (/^git (pull|add) 실패/.test(r.error ?? '')) return { ok: false, fallback: true, error: r.error };
    return { ok: false, hookOutput: r.hookOutput, error: r.error };
  });
}

export function startWorker(app: AppContext, o: WorkerOptions) {
  const server = createServer(async (req, res) => {
    try {
      if (!o.allow.has(ipOf(req))) return send(res, 403, { error: 'forbidden' });
      if (!sameToken(String(req.headers['x-worker-token'] ?? ''), o.token)) return send(res, 401, { error: 'bad token' });
      if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, head: app.headSha });
      if (req.method === 'POST' && req.url === '/commit-upload') {
        const b = JSON.parse(await readBody(req));
        if (typeof b.jobId !== 'string' || !b.uploader?.username || !Array.isArray(b.approved) || !b.approved.length) return send(res, 400, { error: '형식 오류', fallback: true });
        const t0 = Date.now();
        const out = await runUploadJob(app, b);
        console.log(`[commit-worker] ${b.jobId} 파일 ${b.approved.length}개 → ${out.ok ? 'ok ' + out.commitSha?.slice(0, 10) : (out.fallback ? 'fallback' : 'error')} ${((Date.now() - t0) / 1000).toFixed(1)}초${out.error ? ' — ' + out.error : ''}`);
        return send(res, 200, out);
      }
      send(res, 404, { error: 'not found' });
    } catch (e) {
      send(res, 500, { ok: false, fallback: true, error: (e as Error).message });
    }
  });
  server.listen(o.port, o.host, () => console.log(`[commit-worker] ${o.host}:${o.port} 허용 ${[...o.allow].join(', ')} · 콘텐츠 ${app.config.contentDir} (${app.config.contentBranch})`));
  return server;
}
