// 반영 작업자 클라이언트: 업로드 승인 반영(다시 검사 · 커밋 훅 · push)을 집 PC(Tailscale)에 맡긴다.
// 오라클 무료 서버는 CPU 제한(steal 75%+)과 메모리 부족으로 반영이 수 분 걸려서, PC 가 켜져 있으면 PC 가 하고 서버는 pull 만 한다.
// PC 가 꺼져 있거나(2초 안에 /health 응답 없음) PC 쪽 준비 문제면 null → 호출한 쪽이 이 서버에서 직접 반영한다.
// 작업자 서버는 commitWorkerServer.ts (scripts/commit-worker.ts 로 실행).
import { randomUUID } from 'node:crypto';
import type { AppContext } from './context.ts';
import { git } from './git.ts';
import type { ApprovedFile, CommitApprovedResult } from './uploads.ts';

const HEALTH_MS = 2_000;
const JOB_MS = 15 * 60_000;

/** 작업자 응답 (commitWorkerServer.ts 와 같은 모양) */
export interface WorkerReply {
  ok: boolean; commitSha?: string; hookOutput?: string; error?: string;
  /** [업로드 파일 id, 경로] — 원격에 push 된 커밋이 있을 때만 */
  paths?: [number, string][];
  /** 작업자 쪽 준비 문제(pull · push 실패 등) — 서버가 직접 반영하면 된다 */
  fallback?: boolean;
}

export async function commitViaWorker(app: AppContext, approved: ApprovedFile[], uploader: { username: string; nickname: string }, via: string): Promise<CommitApprovedResult | null> {
  const { commitWorkerUrl: url, commitWorkerToken: token } = app.config;
  if (!url || !token) return null;
  const headers = { 'content-type': 'application/json', 'x-worker-token': token };
  try {
    const h = await fetch(url + '/health', { headers, signal: AbortSignal.timeout(HEALTH_MS) });
    if (!h.ok) return null;
  } catch { return null; }

  const jobId = randomUUID();
  let reply: WorkerReply;
  try {
    const r = await fetch(url + '/commit-upload', {
      method: 'POST', headers, signal: AbortSignal.timeout(JOB_MS),
      body: JSON.stringify({
        jobId, uploader, via,
        author: { name: app.config.gitAuthorName, email: app.config.gitAuthorEmail },
        approved: approved.map((a) => ({ id: a.row.id, name: a.row.original_name, raw: a.row.raw_json })),
      }),
    });
    reply = await r.json() as WorkerReply;
    if (!r.ok && !reply.paths) reply = { ok: false, fallback: true, error: reply.error || `작업자 HTTP ${r.status}` };
  } catch (e) {
    // 응답이 끊김: 작업자가 push 까지 했을 수 있다 → 원격에서 이 파일들의 커밋을 찾는다.
    // 못 찾아도 서버가 바로 직접 반영하지 않는다(작업자가 아직 push 중이면 같은 파일이 두 번 들어감). 다시 누르면 그때 원격을 다시 확인한다
    const found = await findFilesCommit(app, approved.map((a) => a.row.id));
    if (found) return found;
    return { ok: false, error: `집 PC 반영 작업자 응답이 끊겼습니다(${(e as Error).message}). 1~2분 뒤 다시 '결정 확정'을 누르세요(이미 반영됐으면 그 커밋을 찾아 이어 갑니다).` };
  }
  if (reply.fallback) {
    console.warn(`[commit-worker] 작업자 준비 문제(${reply.error}) → 서버에서 직접 반영`);
    return null;
  }
  if (reply.paths) {
    // 작업자가 push 한 커밋을 받아 온다(잠금 안)
    const p = await app.pullAndReload();
    if (!p.ok) return { ok: false, commitSha: reply.commitSha, hookOutput: reply.hookOutput, error: '작업자가 반영했지만 서버 pull 실패: ' + p.output, paths: new Map(reply.paths) };
  }
  return { ok: reply.ok, commitSha: reply.commitSha, hookOutput: reply.hookOutput ? `[집 PC에서 반영]\n${reply.hookOutput}` : undefined, error: reply.error, ...(reply.paths ? { paths: new Map(reply.paths) } : {}) };
}

/**
 * 원격 최근 커밋에서 이 업로드 파일들(Quiz-File: <id> <경로>)이 이미 반영됐는지 찾는다. 모두 있으면 pull 하고 결과를 돌려준다.
 * 일부만 있으면 오류(사람이 확인). 하나도 없으면 null. 원격이 없거나 fetch 실패면 null
 */
export async function findFilesCommit(app: AppContext, fileIds: number[]): Promise<CommitApprovedResult | null> {
  const dir = app.config.contentDir, branch = app.config.contentBranch;
  if (!fileIds.length || (await git(dir, ['fetch', '-q', 'origin', branch])).code !== 0) return null;
  const log = await git(dir, ['log', '-200', '--format=%H%x00%B%x1e', `origin/${branch}`]);
  const found = new Map<number, { sha: string; path: string }>();
  const want = new Set(fileIds);
  for (const rec of log.stdout.split('\x1e')) {
    const [sha, msg] = rec.trim().split('\x00');
    if (!msg) continue;
    for (const m of msg.matchAll(/^Quiz-File: (\d+) (.+)$/gm)) if (want.has(Number(m[1])) && !found.has(Number(m[1]))) found.set(Number(m[1]), { sha, path: m[2].trim() });
  }
  if (!found.size) return null;
  const shas = [...new Set([...found.values()].map((x) => x.sha))];
  if (found.size < want.size) return { ok: false, error: `일부 파일만 이미 반영돼 있습니다(커밋 ${shas.map((x) => x.slice(0, 10)).join(', ')}). 제출을 열어 확인하세요.` };
  const p = await app.pullAndReload();
  return { ok: p.ok, commitSha: shas[0], paths: new Map([...found].map(([id, x]) => [id, x.path])), hookOutput: `이미 반영된 커밋을 찾았습니다(${shas.map((x) => x.slice(0, 10)).join(', ')}).`, ...(p.ok ? {} : { error: '서버 pull 실패: ' + p.output }) };
}
