import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTrustProxy, type TrustProxy } from './security.ts';

export const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface Config {
  port: number;
  databasePath: string;
  contentDir: string;
  contentBranch: string;
  publicOrigin: string;
  webhookSecret: string;
  webDist: string | null;
  gitAuthorName: string;
  gitAuthorEmail: string;
  uploadMaxFileBytes: number;
  uploadMaxFiles: number;
  uploadDailyLimit: number;
  /** 업로드 검사(비슷한 문제 비교)에 쓸 스레드 수 상한(UPLOAD_CHECK_THREADS). 실제로는 코어 수 - 1 을 넘지 않는다 */
  uploadCheckThreads: number;
  trustProxy: TrustProxy;          // TRUST_PROXY: private(기본) | none | N — security.ts clientIp
  /** 반영 작업자(집 PC, commitWorker.ts). 비우면 늘 이 서버에서 반영 */
  commitWorkerUrl: string;
  commitWorkerToken: string;
  /** 최고 관리자 아이디(SUPER_ADMIN_USERNAME, 기본 apsode) — 관리자 임명 · 다른 사용자 닉네임 변경 */
  superAdminUsername: string;
  /** 서술형 AI 채점기(집 PC tools/essay-grader) 토큰(ESSAY_GRADER_TOKEN). 비우면 채점기 연결을 받지 않음 */
  essayGraderToken: string;
  /** 리눅스 명령 연습 실행기(집 PC tools/shell-runner) 토큰(SHELL_RUNNER_TOKEN). 비우면 터미널 연습 꺼짐 — shell.ts */
  shellRunnerToken: string;
  /** AI에게 물어보기 연결 프로그램(집 PC tools/ask-relay) 토큰(ASK_RELAY_TOKEN). 비우면 연결을 받지 않음 — ask.ts */
  askRelayToken: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const r = (p: string) => resolve(SERVER_ROOT, p);
  return {
    port: Number(env.PORT || 8787),
    databasePath: env.DATABASE_PATH === ':memory:' ? ':memory:' : r(env.DATABASE_PATH || '.data/dev.sqlite'),
    contentDir: r(env.CONTENT_DIR || '.data/content'),
    contentBranch: env.CONTENT_BRANCH || 'main',
    publicOrigin: (env.PUBLIC_ORIGIN || 'http://localhost:5173').replace(/\/$/, ''),
    webhookSecret: env.GITHUB_WEBHOOK_SECRET || 'dev-secret',
    webDist: env.WEB_DIST ? r(env.WEB_DIST) : null,
    gitAuthorName: env.GIT_AUTHOR_NAME || 'quiz-server',
    gitAuthorEmail: env.GIT_AUTHOR_EMAIL || 'quiz-server@localhost',
    uploadMaxFileBytes: Number(env.UPLOAD_MAX_FILE_BYTES || 1024 * 1024),
    uploadMaxFiles: Number(env.UPLOAD_MAX_FILES || 20),
    uploadDailyLimit: Number(env.UPLOAD_DAILY_LIMIT || 10),
    uploadCheckThreads: Math.max(1, Math.floor(Number(env.UPLOAD_CHECK_THREADS)) || 4),
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    commitWorkerUrl: (env.COMMIT_WORKER_URL || '').replace(/\/$/, ''),
    commitWorkerToken: env.COMMIT_WORKER_TOKEN || '',
    superAdminUsername: (env.SUPER_ADMIN_USERNAME || 'apsode').toLowerCase(),
    essayGraderToken: env.ESSAY_GRADER_TOKEN || '',
    shellRunnerToken: env.SHELL_RUNNER_TOKEN || '',
    askRelayToken: env.ASK_RELAY_TOKEN || '',
  };
}
