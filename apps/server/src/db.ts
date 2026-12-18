// SQLite (node:sqlite). 스키마는 설계 13장 + 프로토타입 보충 칼럼(quiz_sessions.counted · exam, analysis_resets.exam 등).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export type DB = DatabaseSync;
type Param = string | number | bigint | null | Uint8Array;

/** 스키마 변경. 문자열은 그대로 실행, 함수는 데이터 이전(백필)까지. 각 단계는 한 트랜잭션 안에서 돈다 */
const MIGRATIONS: (string | ((db: DB) => void))[] = [
  `
  CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, nickname TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'active',
    created_at INTEGER NOT NULL, invite_id INTEGER);
  CREATE TABLE auth_sessions (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, token_hash TEXT UNIQUE NOT NULL,
    created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL);
  CREATE TABLE invites (id INTEGER PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, created_by INTEGER NOT NULL,
    expires_at INTEGER NOT NULL, max_uses INTEGER NOT NULL, used_count INTEGER NOT NULL DEFAULT 0,
    revoked_at INTEGER, created_at INTEGER NOT NULL);
  CREATE TABLE password_resets (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, token_hash TEXT UNIQUE NOT NULL,
    expires_at INTEGER NOT NULL, used_at INTEGER, created_by INTEGER NOT NULL);

  CREATE TABLE quiz_sessions (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, client_session_id TEXT NOT NULL,
    kind TEXT NOT NULL, subject TEXT NOT NULL, exam TEXT NOT NULL, set_path TEXT, review_batch_id INTEGER,
    content_version TEXT, started_at INTEGER NOT NULL, finished_at INTEGER NOT NULL, score INTEGER NOT NULL,
    total INTEGER NOT NULL, counted INTEGER NOT NULL, created_at INTEGER NOT NULL,
    UNIQUE (user_id, client_session_id));
  CREATE TABLE session_answers (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
    item_id TEXT NOT NULL, seq INTEGER NOT NULL, raw_answer TEXT, correct INTEGER NOT NULL, elapsed_ms INTEGER);
  CREATE INDEX session_answers_user_item ON session_answers (user_id, item_id);
  CREATE INDEX session_answers_session ON session_answers (session_id);

  CREATE TABLE srs_cards (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, subject TEXT NOT NULL, due INTEGER NOT NULL,
    stability REAL NOT NULL, difficulty REAL NOT NULL, elapsed_days REAL NOT NULL, scheduled_days REAL NOT NULL,
    reps INTEGER NOT NULL, lapses INTEGER NOT NULL, state INTEGER NOT NULL, last_review INTEGER,
    learning_steps INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, item_id));
  CREATE INDEX srs_cards_due ON srs_cards (user_id, subject, due);
  CREATE TABLE review_batches (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, subject TEXT NOT NULL, exam TEXT NOT NULL,
    item_ids TEXT NOT NULL, created_at INTEGER NOT NULL, completed_at INTEGER);

  CREATE TABLE pinned_items (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, subject TEXT NOT NULL, created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, item_id));
  CREATE TABLE user_subject_prefs (user_id INTEGER NOT NULL, subject TEXT NOT NULL, hidden INTEGER NOT NULL,
    updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, subject));
  CREATE TABLE analysis_resets (user_id INTEGER NOT NULL, subject TEXT NOT NULL, exam TEXT NOT NULL, reset_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, subject, exam));

  CREATE TABLE item_aliases (old_id TEXT PRIMARY KEY, new_id TEXT NOT NULL, confirmed_by INTEGER, confirmed_at INTEGER NOT NULL);
  CREATE TABLE alias_candidates (id INTEGER PRIMARY KEY, old_id TEXT NOT NULL, new_id TEXT NOT NULL, similarity REAL NOT NULL,
    set_path TEXT NOT NULL, old_question TEXT NOT NULL, new_question TEXT NOT NULL, created_at INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'open', UNIQUE (old_id, new_id));

  CREATE TABLE uploads (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, status TEXT NOT NULL, created_at INTEGER NOT NULL,
    decided_at INTEGER, commit_sha TEXT);
  CREATE TABLE upload_files (id INTEGER PRIMARY KEY, upload_id INTEGER NOT NULL, original_name TEXT NOT NULL,
    raw_json TEXT NOT NULL, subject TEXT, kind TEXT, title TEXT, exam TEXT, check_result TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', reject_reason TEXT, target_path TEXT);

  CREATE TABLE reports (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, item_id TEXT NOT NULL, type TEXT NOT NULL,
    body TEXT NOT NULL, snapshot TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', admin_note TEXT,
    created_at INTEGER NOT NULL, resolved_at INTEGER);
  CREATE TABLE comments (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, item_id TEXT NOT NULL, body TEXT NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER, deleted_at INTEGER);
  CREATE INDEX comments_item ON comments (item_id);
  `,
  // 2: 문항별 첫 풀이(사용자마다 처음 한 번만). 난이도 실측용. 기존 풀이 기록으로 백필
  (db) => {
    db.exec(`
    CREATE TABLE IF NOT EXISTS item_first_attempts (item_id TEXT NOT NULL, user_id INTEGER NOT NULL, correct INTEGER NOT NULL,
      at INTEGER NOT NULL, PRIMARY KEY (item_id, user_id));
    `);
    backfillFirstAttempts(db);
  },
  // 3: 업로드 검수 투표(설계 8.3). 칼럼 추가만(기존 행 보존) · 이미 있으면 건너뜀.
  // 대기 중인 기존 제출은 제출 시각 기준으로 스냅샷을 채운다(auth_sessions 는 마지막 접속만 남으므로 근사치)
  (db) => {
    const cols = (t: string) => new Set((db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name));
    if (!cols('uploads').has('voter_count')) db.exec('ALTER TABLE uploads ADD COLUMN voter_count INTEGER');
    if (!cols('upload_files').has('decided_by')) db.exec('ALTER TABLE upload_files ADD COLUMN decided_by TEXT');
    db.exec(`
    CREATE TABLE IF NOT EXISTS upload_votes (file_id INTEGER NOT NULL, user_id INTEGER NOT NULL, approve INTEGER NOT NULL,
      reason_type TEXT, reason TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (file_id, user_id));
    CREATE INDEX IF NOT EXISTS upload_votes_user ON upload_votes (user_id, updated_at);
    `);
    for (const u of db.prepare("SELECT id, user_id, created_at FROM uploads WHERE status = 'pending' AND voter_count IS NULL").all() as { id: number; user_id: number; created_at: number }[])
      db.prepare('UPDATE uploads SET voter_count = ? WHERE id = ?').run(countActiveVoters(db, u.user_id, u.created_at), u.id);
  },
  // 4: 미리 풀어보기에서 '부적절' 표시한 문항(ItemFlag[] JSON) — 반려 표 · 반려된 파일에 붙는다
  (db) => {
    const cols = (t: string) => new Set((db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name));
    if (!cols('upload_votes').has('flags')) db.exec('ALTER TABLE upload_votes ADD COLUMN flags TEXT');
    if (!cols('upload_files').has('reject_flags')) db.exec('ALTER TABLE upload_files ADD COLUMN reject_flags TEXT');
  },
  // 5: 개인 API 토큰(출제 도구용). 원문 대신 sha256 · 끝 4자(hint)만
  `
  CREATE TABLE IF NOT EXISTS api_tokens (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, name TEXT NOT NULL,
    token_hash TEXT UNIQUE NOT NULL, hint TEXT NOT NULL, scope TEXT NOT NULL DEFAULT 'quiz',
    created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, last_used_at INTEGER);
  CREATE INDEX IF NOT EXISTS api_tokens_user ON api_tokens (user_id);
  `,
  // 6: 플러그인 · 연습 데이터 업로드 (관리자 승인만). content = 올린 원문, check_result = PluginCheckResult JSON
  `
  CREATE TABLE IF NOT EXISTS plugin_uploads (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT NOT NULL, subject TEXT NOT NULL,
    original_name TEXT NOT NULL, target_path TEXT, content TEXT NOT NULL, check_result TEXT NOT NULL, status TEXT NOT NULL,
    reject_reason TEXT, decided_by TEXT, commit_sha TEXT, created_at INTEGER NOT NULL, decided_at INTEGER);
  CREATE INDEX IF NOT EXISTS plugin_uploads_user ON plugin_uploads (user_id, created_at);
  CREATE INDEX IF NOT EXISTS plugin_uploads_status ON plugin_uploads (status);
  `,
  // 7: 서술형 AI 채점 (essay.ts). settings = 키-값(최고 관리자 스위치), essay_jobs = 채점 작업 · 결과 · 이의
  `
  CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT);
  CREATE TABLE IF NOT EXISTS essay_jobs (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, item_id TEXT NOT NULL, set_path TEXT,
    answer TEXT NOT NULL, answer_hash TEXT NOT NULL, status TEXT NOT NULL, prompt_ver INTEGER NOT NULL,
    result TEXT, total INTEGER, max INTEGER NOT NULL, model TEXT, sec REAL, error TEXT, attempts INTEGER NOT NULL DEFAULT 0,
    claimed_at INTEGER, created_at INTEGER NOT NULL, done_at INTEGER,
    appeal TEXT, appeal_at INTEGER, appeal_status TEXT, admin_note TEXT);
  CREATE INDEX IF NOT EXISTS essay_jobs_user ON essay_jobs (user_id, item_id, created_at);
  CREATE INDEX IF NOT EXISTS essay_jobs_status ON essay_jobs (status, created_at);
  CREATE INDEX IF NOT EXISTS essay_jobs_cache ON essay_jobs (item_id, answer_hash, prompt_ver, status);
  `,
  // 8: 찍었어요 표시(session_answers.guessed) · 풀던 세트(set_progress, progress.ts).
  // set_progress.data = SetProgress JSON, NULL 이면 끝냈거나 지운 기록(다른 기기의 옛 기록이 되살아나지 않게 자리만 남긴다)
  (db) => {
    const cols = new Set((db.prepare('PRAGMA table_info(session_answers)').all() as { name: string }[]).map((c) => c.name));
    if (!cols.has('guessed')) db.exec('ALTER TABLE session_answers ADD COLUMN guessed INTEGER NOT NULL DEFAULT 0');
    db.exec(`CREATE TABLE IF NOT EXISTS set_progress (user_id INTEGER NOT NULL, set_path TEXT NOT NULL, run_id TEXT NOT NULL,
      data TEXT, saved_at INTEGER NOT NULL, PRIMARY KEY (user_id, set_path))`);
  },
  // 9: AI에게 물어보기(ask.ts). cache_key 가 있으면 모두가 같이 쓰는 버튼 질문, NULL 이면 직접 질문(물어본 사람만).
  // 살아 있는 작업 · 답은 키마다 하나만(같은 질문 합치기). prev = 이어 물은 앞 질문의 id 배열(JSON)
  `
  CREATE TABLE IF NOT EXISTS ask_jobs (id INTEGER PRIMARY KEY, cache_key TEXT, item_id TEXT NOT NULL, item_hash TEXT NOT NULL,
    kind TEXT NOT NULL, wrong TEXT NOT NULL DEFAULT '', question TEXT NOT NULL DEFAULT '', prev TEXT NOT NULL DEFAULT '[]',
    user_id INTEGER NOT NULL, status TEXT NOT NULL, answer TEXT, thinking INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0,
    waiting INTEGER NOT NULL DEFAULT 0, claimed_at INTEGER, created_at INTEGER NOT NULL, done_at INTEGER, sec REAL, error TEXT);
  CREATE UNIQUE INDEX IF NOT EXISTS ask_jobs_key ON ask_jobs (cache_key) WHERE cache_key IS NOT NULL AND status IN ('pending', 'working', 'done');
  CREATE INDEX IF NOT EXISTS ask_jobs_status ON ask_jobs (status, id);
  CREATE INDEX IF NOT EXISTS ask_jobs_own ON ask_jobs (user_id, item_id, kind);
  CREATE TABLE IF NOT EXISTS ask_reports (job_id INTEGER NOT NULL, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (job_id, user_id));
  CREATE TABLE IF NOT EXISTS ask_access (user_id INTEGER PRIMARY KEY, granted_by INTEGER NOT NULL, created_at INTEGER NOT NULL);
  `,
  // 10: 끝없이 풀기(kind = 'endless'). session_answers.scored = 점수(리더보드 · 열공 · 복습)로 센 답인지.
  // 끝없이 풀기는 같은 사용자 · 문항을 하루(한국 시간) 한 번만 센다. 기존 답은 모두 1(지금까지와 같은 뜻)
  (db) => {
    const cols = new Set((db.prepare('PRAGMA table_info(session_answers)').all() as { name: string }[]).map((c) => c.name));
    if (!cols.has('scored')) db.exec('ALTER TABLE session_answers ADD COLUMN scored INTEGER NOT NULL DEFAULT 1');
    db.exec('CREATE INDEX IF NOT EXISTS quiz_sessions_user_finished ON quiz_sessions (user_id, finished_at)');
  },
  // 11: 나만 숨기기(hidden.ts). item_id = 숨길 때의 문항 ID(별칭으로 지금 ID 를 찾는다), question = 숨길 때 문항 글(문항이 사라져도 목록에 보이게),
  // report_id = '관리자에게도 신고'로 함께 만든 신고
  `
  CREATE TABLE IF NOT EXISTS hidden_items (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, subject TEXT NOT NULL, exam TEXT NOT NULL,
    set_path TEXT NOT NULL, question TEXT NOT NULL, reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', report_id INTEGER,
    created_at INTEGER NOT NULL, PRIMARY KEY (user_id, item_id));
  CREATE INDEX IF NOT EXISTS hidden_items_item ON hidden_items (item_id);
  `,
  // 12: 계정 삭제(social.ts). status = 'deleted' 이면 username 은 '#deleted-<id>' 로 비우고 원래 아이디는 former_username 에 둔다
  // (레포의 세트 머리말에 적힌 업로더 아이디를 '삭제된 사용자'로 보여 주려고)
  (db) => {
    const cols = new Set((db.prepare('PRAGMA table_info(users)').all() as { name: string }[]).map((c) => c.name));
    if (!cols.has('former_username')) db.exec('ALTER TABLE users ADD COLUMN former_username TEXT');
  },
  // 13: 실시간 대결(battle.ts). 방 상태는 서버 메모리, 끝난 판만 남긴다. session_answers · 열공 · 리더보드 · 첫 풀이 · 복습에는 넣지 않는다
  `
  CREATE TABLE IF NOT EXISTS battles (id INTEGER PRIMARY KEY, room_no TEXT NOT NULL, host_id INTEGER NOT NULL,
    subject TEXT NOT NULL, exam TEXT NOT NULL, scope TEXT NOT NULL, mode TEXT NOT NULL,
    n INTEGER NOT NULL, sec INTEGER NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER);
  CREATE TABLE IF NOT EXISTS battle_players (battle_id INTEGER NOT NULL, user_id INTEGER NOT NULL, rank INTEGER, score INTEGER NOT NULL,
    correct INTEGER NOT NULL, left_early INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (battle_id, user_id));
  CREATE TABLE IF NOT EXISTS battle_answers (battle_id INTEGER NOT NULL, qi INTEGER NOT NULL, item_id TEXT NOT NULL, user_id INTEGER NOT NULL,
    value TEXT, correct INTEGER NOT NULL, ms INTEGER, points INTEGER NOT NULL, PRIMARY KEY (battle_id, qi, user_id));
  CREATE INDEX IF NOT EXISTS battle_players_user ON battle_players (user_id);
  `,
  // 14: 대결 2차 — 방식 B 먼저 맞히기('first') · C 생존전('survive'). battles.mode 는 TEXT 라 값만 늘어남.
  //     C 에서 몇 번째 문항에서 탈락했는지(0부터, 생존이면 NULL)
  (db: DB) => {
    const cols = new Set((db.prepare('PRAGMA table_info(battle_players)').all() as { name: string }[]).map((c) => c.name));
    if (!cols.has('out_qi')) db.exec('ALTER TABLE battle_players ADD COLUMN out_qi INTEGER');
  },
];

/** 활동 판정 기간 (UPLOAD_ACTIVE_DAYS 와 같음) */
export const ACTIVE_MS = 14 * 86400000;
/**
 * 투표권자 수(분모) = at 기준 최근 14일 안에 활동한 active 사용자 수, 올린 사람 제외.
 * 활동 = 로그인 세션 사용(auth_sessions.created_at · last_seen_at, 하루 단위로 갱신 · 로그아웃하면 행 삭제)
 *      ∪ 풀이 저장(quiz_sessions.created_at) ∪ 검수 투표(upload_votes.updated_at).
 * 로그아웃으로 세션 행이 지워져도 풀이 · 투표 기록으로 잡힌다. 미래 시각(at 이후) 활동은 세지 않는다.
 */
export function countActiveVoters(db: DB, uploaderId: number, at: number): number {
  const from = at - ACTIVE_MS;
  return (db.prepare(`SELECT COUNT(*) AS n FROM users u WHERE u.status = 'active' AND u.id != ? AND (
      EXISTS (SELECT 1 FROM auth_sessions a WHERE a.user_id = u.id AND ((a.last_seen_at >= ? AND a.last_seen_at <= ?) OR (a.created_at >= ? AND a.created_at <= ?)))
      OR EXISTS (SELECT 1 FROM quiz_sessions q WHERE q.user_id = u.id AND q.created_at >= ? AND q.created_at <= ?)
      OR EXISTS (SELECT 1 FROM upload_votes v WHERE v.user_id = u.id AND v.updated_at >= ? AND v.updated_at <= ?))`)
    .get(uploaderId, from, at, from, at, from, at, from, at) as { n: number }).n;
}

/** session_answers 에서 (별칭 해소한 문항, 사용자)마다 가장 이른 답을 넣는다. 이미 있으면 더 이른 쪽만 남는다(여러 번 돌려도 같다) */
export function backfillFirstAttempts(db: DB): void {
  const aliases = new Map((db.prepare('SELECT old_id, new_id FROM item_aliases').all() as { old_id: string; new_id: string }[]).map((r) => [r.old_id, r.new_id]));
  const resolve = (id: string) => { let cur = id; for (let i = 0; i < 20 && aliases.has(cur); i++) cur = aliases.get(cur)!; return cur; };
  const rows = db.prepare(`SELECT a.item_id, a.user_id, a.correct, s.finished_at FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
    ORDER BY s.finished_at, a.session_id, a.seq`).all() as { item_id: string; user_id: number; correct: number; finished_at: number }[];
  const ins = db.prepare(UPSERT_FIRST_ATTEMPT);
  for (const r of rows) ins.run(resolve(r.item_id), r.user_id, r.correct ? 1 : 0, r.finished_at);
}

/** 첫 풀이 기록. 이미 있으면 더 이른 시각일 때만 바꾼다 */
export const UPSERT_FIRST_ATTEMPT = `INSERT INTO item_first_attempts (item_id, user_id, correct, at) VALUES (?, ?, ?, ?)
  ON CONFLICT (item_id, user_id) DO UPDATE SET correct = excluded.correct, at = excluded.at WHERE excluded.at < item_first_attempts.at`;

export function openDb(path: string): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  const v = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  for (let i = v; i < MIGRATIONS.length; i++) {
    db.exec('BEGIN');
    try { const m = MIGRATIONS[i]; if (typeof m === 'string') db.exec(m); else m(db); db.exec(`PRAGMA user_version = ${i + 1}`); db.exec('COMMIT'); }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  return db;
}

const norm = (p: unknown[]): Param[] =>
  p.map((x) => (x === undefined ? null : typeof x === 'boolean' ? (x ? 1 : 0) : (x as Param)));
export function all<T>(db: DB, sql: string, ...p: unknown[]): T[] { return db.prepare(sql).all(...norm(p)) as T[]; }
export function get<T>(db: DB, sql: string, ...p: unknown[]): T | undefined { return db.prepare(sql).get(...norm(p)) as T | undefined; }
export function run(db: DB, sql: string, ...p: unknown[]): { changes: number; id: number } {
  const r = db.prepare(sql).run(...norm(p));
  return { changes: Number(r.changes), id: Number(r.lastInsertRowid) };
}
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}
