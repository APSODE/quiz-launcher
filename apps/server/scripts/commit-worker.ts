// 반영 작업자 실행: node scripts/commit-worker.ts  (집 PC, systemd --user 서비스 quiz-commit-worker)
// 환경 변수
//   CONTENT_DIR      콘텐츠 작업 사본(origin push 권한 · core.hooksPath tools/hooks). 기본 ~/.local/share/quiz-commit-worker/content
//   CONTENT_BRANCH   기본 master
//   WORKER_HOST      기본 127.0.0.1 (Tailscale 주소로 열 것)
//   WORKER_PORT      기본 8790
//   WORKER_ALLOW     허용 IP(쉼표). 기본 127.0.0.1,100.82.127.35(오라클 서버)
//   WORKER_TOKEN_FILE 기본 ~/.config/quiz-commit-worker/token (없으면 만든다 — 서버 .env COMMIT_WORKER_TOKEN 에 같은 값)
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { loadConfig } from '../src/config.ts';
import { openDb } from '../src/db.ts';
import { AppContext } from '../src/context.ts';
import { startWorker } from '../src/commitWorkerServer.ts';

const env = process.env;
const contentDir = env.CONTENT_DIR || join(homedir(), '.local/share/quiz-commit-worker/content');
if (!existsSync(join(contentDir, '.git'))) {
  console.error(`[commit-worker] 콘텐츠 작업 사본이 없습니다: ${contentDir}\n  git clone git@github.com:APSODE/quiz-launcher.git ${contentDir} && git -C ${contentDir} config core.hooksPath tools/hooks`);
  process.exit(1);
}
const tokenFile = env.WORKER_TOKEN_FILE || join(homedir(), '.config/quiz-commit-worker/token');
if (!existsSync(tokenFile)) {
  mkdirSync(dirname(tokenFile), { recursive: true });
  writeFileSync(tokenFile, randomBytes(32).toString('base64url'));
  chmodSync(tokenFile, 0o600);
}
const token = readFileSync(tokenFile, 'utf8').trim();

const config = loadConfig({ ...env, CONTENT_DIR: contentDir, CONTENT_BRANCH: env.CONTENT_BRANCH || 'master', DATABASE_PATH: ':memory:' });
const app = new AppContext(openDb(':memory:'), config);
await app.init();
if (app.hookWarning) { console.error('[commit-worker] ' + app.hookWarning); process.exit(1); }
const p = await app.pullAndReload();
if (!p.ok) console.warn('[commit-worker] 시작 pull 실패: ' + p.output);
console.log(`[commit-worker] 콘텐츠 세트 ${app.content.data.sets.size}개 · 문항 ${app.content.data.items.size}개 · HEAD ${app.headSha.slice(0, 10)}`);

startWorker(app, {
  host: env.WORKER_HOST || '127.0.0.1',
  port: Number(env.WORKER_PORT || 8790),
  token,
  allow: new Set((env.WORKER_ALLOW || '127.0.0.1,100.82.127.35').split(',').map((x) => x.trim()).filter(Boolean)),
});
