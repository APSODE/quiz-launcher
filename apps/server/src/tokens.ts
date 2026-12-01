// 개인 API 토큰 (docs/설계_API토큰_오프라인.md) — 출제 도구가 레포 · SSH 없이 출제 정보를 받기 위함
// - 원문은 발급 때 한 번만 응답, DB 에는 sha256 만
// - 만료는 발급할 때 1~90일(기본 90, 무기한 없음), 사용자당 유효한 토큰 최대 5개, 언제든 폐기
// - 발급 · 목록 · 폐기는 로그인 세션으로만(토큰으로 토큰을 만들 수 없다)
// - 토큰으로 부를 수 있는 API 는 TOKEN_ROUTES 에 있는 것뿐
import { Hono, type Context } from 'hono';
import type { ApiTokenCreated, ApiTokenScope, ApiTokenView } from '@quiz/core';
import { requireUser, type Env, type UserRow } from './auth.ts';
import { all, get, run } from './db.ts';
import { body, fail, now, randomToken, sha256, str } from './util.ts';

const DAY = 86400000;
export const TOKEN_MAX_DAYS = 90;
export const ADMIN_TOKEN_MAX_DAYS = 30;   // 관리자 토큰은 시험 범위 · 출제 규칙을 저장(커밋)할 수 있어 더 짧게
export const TOKEN_MAX_ACTIVE = 5;
const PREFIX = 'qt_';
const TOUCH_MS = 3600000;   // 마지막 사용 시각은 한 시간에 한 번만 갱신

/** scope 별로 토큰이 부를 수 있는 'METHOD 경로'. admin = 출제용 + 관리자 출제 도구(scope-feedback · quality-feedback) 용.
 *  관리자 API 는 각 라우트의 requireAdmin 이 다시 검사한다(토큰 주인이 관리자가 아니게 되면 403) */
const QUIZ_ROUTES = ['GET /api/auth/me', 'GET /api/rules', 'GET /api/content/manifest', 'POST /api/uploads/check'];
const TOKEN_ROUTES: Record<ApiTokenScope, Set<string>> = {
  quiz: new Set(QUIZ_ROUTES),
  admin: new Set([...QUIZ_ROUTES,
    'GET /api/admin/feedback', 'GET /api/admin/scope', 'POST /api/admin/scope/preview', 'PUT /api/admin/scope',
    'GET /api/admin/rules', 'PUT /api/admin/rules']),
};

interface TokenRow { id: number; user_id: number; name: string; token_hash: string; hint: string; scope: ApiTokenScope; created_at: number; expires_at: number; last_used_at: number | null }

const bearerOf = (c: Context): string | null => {
  const h = c.req.header('authorization');
  if (!h) return null;
  const m = /^Bearer\s+(\S+)\s*$/i.exec(h);
  return m ? m[1] : '';
};
export const hasBearer = (c: Context): boolean => bearerOf(c) !== null;

/**
 * Authorization: Bearer 가 있으면 토큰으로만 인증한다(쿠키는 보지 않음).
 * 잘못됐거나 만료된 토큰은 401, 허용 목록 밖의 API 는 403. 성공하면 user 와 authVia='token' 을 세운다.
 * 반환값: 토큰 요청이었으면 true (세션 쿠키 처리를 건너뛰라는 뜻)
 */
export function bearerAuth(c: Context<Env>): boolean {
  const token = bearerOf(c);
  if (token === null) return false;
  const app = c.get('app');
  const t = now();
  const row = token.startsWith(PREFIX) ? get<TokenRow>(app.db, 'SELECT * FROM api_tokens WHERE token_hash = ?', sha256(token)) : undefined;
  if (!row || row.expires_at <= t) fail(401, row ? 'API 토큰이 만료됐습니다. 웹 설정에서 새로 발급하세요.' : 'API 토큰이 잘못됐거나 폐기됐습니다.');
  const u = get<UserRow>(app.db, 'SELECT * FROM users WHERE id = ?', row.user_id);
  if (!u || u.status !== 'active') fail(401, '토큰 주인의 계정을 쓸 수 없습니다.');
  if (!TOKEN_ROUTES[row.scope]?.has(`${c.req.method === 'HEAD' ? 'GET' : c.req.method} ${c.req.path}`)) fail(403, 'API 토큰으로는 쓸 수 없는 API 입니다.');
  if (!row.last_used_at || t - row.last_used_at > TOUCH_MS) run(app.db, 'UPDATE api_tokens SET last_used_at = ? WHERE id = ?', t, row.id);
  c.set('user', u);
  c.set('authVia', 'token');
  return true;
}

const view = (r: TokenRow, t: number): ApiTokenView => ({
  id: r.id, name: r.name, hint: r.hint, scope: r.scope, createdAt: r.created_at, expiresAt: r.expires_at,
  lastUsedAt: r.last_used_at, expired: r.expires_at <= t,
});

function requireSession(c: Context<Env>): UserRow {
  const u = requireUser(c);
  if (c.get('authVia') !== 'session') fail(403, '토큰 관리는 웹에 로그인해서 하세요.');
  return u;
}

export function tokenRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  r.get('/me/tokens', (c) => {
    const u = requireSession(c);
    const t = now();
    return c.json(all<TokenRow>(c.get('app').db, 'SELECT * FROM api_tokens WHERE user_id = ? ORDER BY created_at DESC, id DESC', u.id).map((x) => view(x, t)));
  });

  r.post('/me/tokens', async (c) => {
    const u = requireSession(c);
    const app = c.get('app');
    const b = await body(c);
    const name = str(b.name, '토큰 이름', { min: 1, max: 40 });
    const scope = (b.scope ?? 'quiz') as ApiTokenScope;
    if (scope !== 'quiz' && scope !== 'admin') fail(400, 'scope 는 quiz · admin 중 하나입니다.');
    if (scope === 'admin' && u.role !== 'admin') fail(403, '관리자 토큰은 관리자만 발급할 수 있습니다.');
    const max = scope === 'admin' ? ADMIN_TOKEN_MAX_DAYS : TOKEN_MAX_DAYS;
    const days = b.expiresInDays == null ? max : b.expiresInDays;
    if (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > max) fail(400, `만료일은 1~${max}일 사이 정수로 지정하세요.`);
    const t = now();
    const active = get<{ n: number }>(app.db, 'SELECT COUNT(*) AS n FROM api_tokens WHERE user_id = ? AND expires_at > ?', u.id, t)!.n;
    if (active >= TOKEN_MAX_ACTIVE) fail(409, `유효한 토큰은 최대 ${TOKEN_MAX_ACTIVE}개입니다. 안 쓰는 토큰을 먼저 폐기하세요.`);
    const token = PREFIX + randomToken();
    const id = run(app.db, 'INSERT INTO api_tokens (user_id, name, token_hash, hint, scope, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      u.id, name, sha256(token), token.slice(-4), scope, t, t + days * DAY).id;
    const row = get<TokenRow>(app.db, 'SELECT * FROM api_tokens WHERE id = ?', id)!;
    const res: ApiTokenCreated = { ...view(row, t), token };
    return c.json(res);
  });

  r.delete('/me/tokens/:id', (c) => {
    const u = requireSession(c);
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id)) fail(400, 'id 는 정수여야 합니다.');
    if (!run(c.get('app').db, 'DELETE FROM api_tokens WHERE id = ? AND user_id = ?', id, u.id).changes) fail(404, '없는 토큰입니다.');
    return c.json({ ok: true });
  });

  return r;
}

/**
 * 양식 응답에 ETag. If-None-Match 가 같으면 본문 없이 304.
 * key = ETag 를 만들 정규화된 본문(규칙 md 는 날마다 바뀌는 '생성일' 줄을 뺀 것)
 */
export function withEtag(c: Context, key: string, send: () => Response): Response {
  const tag = `"${sha256(key).slice(0, 32)}"`;
  const inm = c.req.header('if-none-match');
  if (inm && inm.split(',').map((s) => s.trim().replace(/^W\//, '')).some((s) => s === tag || s === '*')) {
    return c.body(null, 304, { ETag: tag });
  }
  const res = send();
  res.headers.set('ETag', tag);
  return res;
}
