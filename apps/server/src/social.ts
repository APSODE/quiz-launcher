// 문항 신고 · 댓글 (설계 9장) + 관리자 기능(신고 처리 · 별칭 · 초대 · 계정 · 콘텐츠)
import { Hono } from 'hono';
import {
  REPORT_TYPES, numericText,
  type AdminUserView, type AliasCandidateView, type CommentView, type InviteView, type Item, type ReportType, type ReportView,
} from '@quiz/core';
import type { AppContext } from './context.ts';
import { all, get, run, tx } from './db.ts';
import { DELETED_NICK, checkNickname, createInvite, createResetLink, isSuperAdmin, requireAdmin, requireSuperAdmin, requireUser, type Env } from './auth.ts';
import { body, fail, int, now, str } from './util.ts';

interface ReportRow { id: number; user_id: number; item_id: string; type: ReportType; body: string; snapshot: string; status: ReportView['status']; admin_note: string | null; created_at: number; resolved_at: number | null }
interface CommentRow { id: number; user_id: number; item_id: string; body: string; created_at: number; updated_at: number | null; deleted_at: number | null }

function reportView(app: AppContext, r: ReportRow): ReportView {
  const nick = get<{ nickname: string }>(app.db, 'SELECT nickname FROM users WHERE id = ?', r.user_id)?.nickname ?? '?';
  return { id: r.id, itemId: app.resolve(r.item_id), type: r.type, body: r.body, snapshot: JSON.parse(r.snapshot), status: r.status, adminNote: r.admin_note, createdAt: r.created_at, resolvedAt: r.resolved_at, reporter: nick };
}
function commentView(app: AppContext, r: CommentRow, me: number): CommentView {
  const nick = get<{ nickname: string }>(app.db, 'SELECT nickname FROM users WHERE id = ?', r.user_id)?.nickname ?? '?';
  return { id: r.id, itemId: app.resolve(r.item_id), nickname: nick, mine: r.user_id === me, body: r.body, createdAt: r.created_at, updatedAt: r.updated_at };
}
const answerOf = (q: Item): unknown =>
  q.type === 'numeric' ? numericText(q) : q.type === 'ox' ? q.answer : q.type === 'choice' ? (q.choices ?? [])[q.answerIndex ?? -1] ?? null : q.displayAnswer ?? (q.answers ?? [])[0] ?? null;

/** 문항 신고 하나 저장(신고 당시 문항 글 · 정답 · 해설 · 세트 경로를 남긴다). 신고 화면 · 나만 숨기기(관리자에게도 신고)가 같이 쓴다 */
export function createReport(app: AppContext, userId: number, rawItemId: string, type: ReportType, text: string): number {
  const itemId = app.resolve(rawItemId);
  const q = app.content.item(itemId);
  if (!q) fail(404, '문항을 찾을 수 없습니다.');
  const setPath = app.content.data.items.get(itemId)!.setPath;
  const snapshot = { question: q.question, answer: answerOf(q), explanation: q.explanation, setPath };
  return run(app.db, 'INSERT INTO reports (user_id, item_id, type, body, snapshot, created_at) VALUES (?, ?, ?, ?, ?, ?)', userId, itemId, type, text, JSON.stringify(snapshot), now()).id;
}

export function socialRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  // ── 신고 ──
  r.post('/reports', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    const type = b.type as ReportType;
    if (!REPORT_TYPES.includes(type)) fail(400, '신고 유형이 잘못됐습니다.');
    const id = createReport(app, u.id, str(b.itemId, 'itemId'), type, str(b.body, '설명', { optional: true, max: 1000 }));
    return c.json(reportView(app, get<ReportRow>(app.db, 'SELECT * FROM reports WHERE id = ?', id)!));
  });
  r.get('/reports/mine', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    return c.json(all<ReportRow>(app.db, 'SELECT * FROM reports WHERE user_id = ? ORDER BY id DESC', u.id).map((x) => reportView(app, x)));
  });

  // ── 댓글 ──
  r.get('/items/:itemId/comments', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const ids = app.sourcesOf(decodeURIComponent(c.req.param('itemId')));
    const rows = all<CommentRow>(app.db, `SELECT * FROM comments WHERE deleted_at IS NULL AND item_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at`, ...ids);
    return c.json(rows.map((x) => commentView(app, x, u.id)));
  });
  r.post('/items/:itemId/comments', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const itemId = app.resolve(decodeURIComponent(c.req.param('itemId')));
    if (!app.content.item(itemId)) fail(404, '문항을 찾을 수 없습니다.');
    const b = await body(c);
    const text = str(b.body, '댓글', { min: 1, max: 1000 });
    const id = run(app.db, 'INSERT INTO comments (user_id, item_id, body, created_at) VALUES (?, ?, ?, ?)', u.id, itemId, text, now()).id;
    return c.json(commentView(app, get<CommentRow>(app.db, 'SELECT * FROM comments WHERE id = ?', id)!, u.id));
  });
  const ownComment = (app: AppContext, id: number, userId: number, admin: boolean): CommentRow => {
    const row = get<CommentRow>(app.db, 'SELECT * FROM comments WHERE id = ? AND deleted_at IS NULL', id);
    if (!row) fail(404, '댓글을 찾을 수 없습니다.');
    if (row.user_id !== userId && !admin) fail(403, '본인 댓글만 고칠 수 있습니다.');
    return row;
  };
  r.patch('/comments/:id', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const row = ownComment(app, int(c.req.param('id'), 'id'), u.id, false);
    const b = await body(c);
    run(app.db, 'UPDATE comments SET body = ?, updated_at = ? WHERE id = ?', str(b.body, '댓글', { min: 1, max: 1000 }), now(), row.id);
    return c.json(commentView(app, get<CommentRow>(app.db, 'SELECT * FROM comments WHERE id = ?', row.id)!, u.id));
  });
  r.delete('/comments/:id', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const row = ownComment(app, int(c.req.param('id'), 'id'), u.id, u.role === 'admin');
    run(app.db, 'UPDATE comments SET deleted_at = ? WHERE id = ?', now(), row.id);
    return c.json({ ok: true });
  });

  // ── 관리자: 신고 ──
  r.get('/admin/reports', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const st = c.req.query('status');
    const rows = st ? all<ReportRow>(app.db, 'SELECT * FROM reports WHERE status = ? ORDER BY id DESC', st) : all<ReportRow>(app.db, 'SELECT * FROM reports ORDER BY id DESC');
    return c.json(rows.map((x) => reportView(app, x)));
  });
  r.patch('/admin/reports/:id', async (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const b = await body(c);
    const status = b.status as ReportView['status'];
    if (!['open', 'resolved', 'dismissed'].includes(status)) fail(400, 'status 는 open · resolved · dismissed');
    const id = int(c.req.param('id'), 'id');
    if (!get(app.db, 'SELECT 1 FROM reports WHERE id = ?', id)) fail(404, '신고를 찾을 수 없습니다.');
    run(app.db, 'UPDATE reports SET status = ?, admin_note = ?, resolved_at = ? WHERE id = ?', status, str(b.note, 'note', { optional: true, max: 1000 }) || null, status === 'open' ? null : now(), id);
    return c.json(reportView(app, get<ReportRow>(app.db, 'SELECT * FROM reports WHERE id = ?', id)!));
  });
  /** 일괄 처리 · 기각: { ids, status, note?, notes?: {id: 메모} } — 개별 메모가 있으면 그것, 없으면 공통 메모 */
  r.post('/admin/reports/bulk', async (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const b = await body(c);
    const status = b.status as ReportView['status'];
    if (!['open', 'resolved', 'dismissed'].includes(status)) fail(400, 'status 는 open · resolved · dismissed');
    if (!Array.isArray(b.ids) || !b.ids.length) fail(400, 'ids 가 비었습니다.');
    if (b.ids.length > 500) fail(400, '한 번에 500개까지');
    const ids = [...new Set((b.ids as unknown[]).map((x) => int(x, 'ids')))];
    const common = str(b.note, 'note', { optional: true, max: 1000 }) || null;
    const per = (b.notes && typeof b.notes === 'object' ? b.notes : {}) as Record<string, unknown>;
    const at = status === 'open' ? null : now();
    let updated = 0;
    tx(app.db, () => {
      for (const id of ids) {
        const own = per[String(id)] == null ? '' : str(per[String(id)], 'notes', { optional: true, max: 1000 });
        updated += run(app.db, 'UPDATE reports SET status = ?, admin_note = ?, resolved_at = ? WHERE id = ?', status, own || common, at, id).changes;
      }
    });
    return c.json({ updated });
  });

  // ── 관리자: 별칭 ──
  r.get('/admin/aliases', (c) => {
    requireAdmin(c);
    const rows = all<{ id: number; old_id: string; new_id: string; similarity: number; set_path: string; old_question: string; new_question: string; status: AliasCandidateView['status'] }>(
      c.get('app').db, 'SELECT * FROM alias_candidates ORDER BY status = \'open\' DESC, id DESC');
    return c.json(rows.map((x): AliasCandidateView => ({ id: x.id, oldId: x.old_id, newId: x.new_id, similarity: x.similarity, setPath: x.set_path, oldQuestion: x.old_question, newQuestion: x.new_question, status: x.status })));
  });
  r.post('/admin/aliases/:id', async (c) => {
    const admin = requireAdmin(c);
    const app = c.get('app');
    const b = await body(c);
    const cand = get<{ id: number; old_id: string; new_id: string; status: string }>(app.db, 'SELECT * FROM alias_candidates WHERE id = ?', int(c.req.param('id'), 'id'));
    if (!cand) fail(404, '후보를 찾을 수 없습니다.');
    if (cand.status !== 'open') fail(409, '이미 처리한 후보입니다.');
    tx(app.db, () => {
      if (b.confirm) {
        run(app.db, 'INSERT OR REPLACE INTO item_aliases (old_id, new_id, confirmed_by, confirmed_at) VALUES (?, ?, ?, ?)', cand.old_id, cand.new_id, admin.id, now());
        // 카드 · 📌 를 새 ID 로 옮긴다(새 ID 에 이미 있으면 옛 것은 버린다)
        run(app.db, 'UPDATE OR IGNORE srs_cards SET item_id = ? WHERE item_id = ?', cand.new_id, cand.old_id);
        run(app.db, 'DELETE FROM srs_cards WHERE item_id = ?', cand.old_id);
        run(app.db, 'UPDATE OR IGNORE pinned_items SET item_id = ? WHERE item_id = ?', cand.new_id, cand.old_id);
        run(app.db, 'DELETE FROM pinned_items WHERE item_id = ?', cand.old_id);
        // 첫 풀이도 옮긴다(같은 사용자가 둘 다 풀었으면 더 이른 쪽)
        run(app.db, `INSERT INTO item_first_attempts (item_id, user_id, correct, at) SELECT ?, user_id, correct, at FROM item_first_attempts WHERE item_id = ? AND true
          ON CONFLICT (item_id, user_id) DO UPDATE SET correct = excluded.correct, at = excluded.at WHERE excluded.at < item_first_attempts.at`, cand.new_id, cand.old_id);
        run(app.db, 'DELETE FROM item_first_attempts WHERE item_id = ?', cand.old_id);
        run(app.db, "UPDATE alias_candidates SET status = 'dismissed' WHERE old_id = ? AND id <> ? AND status = 'open'", cand.old_id, cand.id);
      }
      run(app.db, 'UPDATE alias_candidates SET status = ? WHERE id = ?', b.confirm ? 'confirmed' : 'dismissed', cand.id);
    });
    app.loadAliases();
    return c.json({ ok: true });
  });

  // ── 관리자: 초대 ──
  const inviteView = (x: { id: number; expires_at: number; max_uses: number; used_count: number; revoked_at: number | null; created_at: number }, url: string | null): InviteView =>
    ({ id: x.id, url, expiresAt: x.expires_at, maxUses: x.max_uses, usedCount: x.used_count, revoked: !!x.revoked_at, createdAt: x.created_at });
  r.get('/admin/invites', (c) => {
    requireAdmin(c);
    return c.json(all<Parameters<typeof inviteView>[0]>(c.get('app').db, 'SELECT * FROM invites ORDER BY id DESC').map((x) => inviteView(x, null)));
  });
  r.post('/admin/invites', async (c) => {
    const admin = requireAdmin(c);
    const app = c.get('app');
    const b = await body(c);
    const days = b.expiresInDays == null ? 7 : int(b.expiresInDays, 'expiresInDays');
    const max = b.maxUses == null ? 20 : int(b.maxUses, 'maxUses');
    if (days < 1 || days > 365 || max < 1 || max > 1000) fail(400, '만료일(1~365일) · 최대 사용 횟수(1~1000)를 확인하세요.');
    const inv = createInvite(app, admin.id, days, max);
    return c.json(inviteView(get(app.db, 'SELECT * FROM invites WHERE id = ?', inv.id)!, inv.url));
  });
  r.delete('/admin/invites/:id', (c) => {
    requireAdmin(c);
    run(c.get('app').db, 'UPDATE invites SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', now(), int(c.req.param('id'), 'id'));
    return c.json({ ok: true });
  });

  // ── 관리자: 계정 ──
  r.get('/admin/users', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    return c.json(all<Omit<AdminUserView, 'superAdmin' | 'createdAt'> & { created_at: number }>(app.db, "SELECT id, username, nickname, role, status, created_at FROM users WHERE status != 'deleted' ORDER BY id")
      .map(({ created_at, ...x }): AdminUserView => ({ ...x, superAdmin: isSuperAdmin(app, x), createdAt: created_at })));
  });
  /** 계정 정지 · 해제 — 최고 관리자만 */
  r.patch('/admin/users/:id', async (c) => {
    const admin = requireSuperAdmin(c);
    const app = c.get('app');
    const id = int(c.req.param('id'), 'id');
    const b = await body(c);
    if (b.status !== 'active' && b.status !== 'suspended') fail(400, 'status 는 active · suspended');
    if (id === admin.id) fail(400, '자기 계정은 정지할 수 없습니다.');
    if (!run(app.db, "UPDATE users SET status = ? WHERE id = ? AND status != 'deleted'", b.status, id).changes) fail(404, '계정을 찾을 수 없습니다.');
    if (b.status === 'suspended') run(app.db, 'DELETE FROM auth_sessions WHERE user_id = ?', id);
    return c.json({ ok: true });
  });
  /** 다른 사용자 닉네임 변경 — 최고 관리자만. 닉네임은 요청마다 DB 에서 읽으므로 세트 업로더 표시 등에 바로 반영 */
  r.patch('/admin/users/:id/nickname', async (c) => {
    const admin = requireSuperAdmin(c);
    const app = c.get('app');
    const id = int(c.req.param('id'), 'id');
    const b = await body(c);
    const nickname = str(b.nickname, '닉네임', { min: 2, max: 16 });
    const u = get<{ username: string; nickname: string }>(app.db, "SELECT username, nickname FROM users WHERE id = ? AND status != 'deleted'", id);
    if (!u) fail(404, '계정을 찾을 수 없습니다.');
    checkNickname(app, nickname, id);
    run(app.db, 'UPDATE users SET nickname = ? WHERE id = ?', nickname, id);
    console.log(`[admin] ${admin.username}(${admin.id}) → ${u.username}(${id}) 닉네임 ${u.nickname} → ${nickname}`);
    return c.json({ ok: true });
  });
  /** 관리자로 임명 — 최고 관리자만. 임명만 있고 해제는 없다. role 은 요청마다 DB 에서 읽으므로 기존 세션에도 바로 반영 */
  r.post('/admin/users/:id/admin', (c) => {
    const admin = requireSuperAdmin(c);
    const app = c.get('app');
    const id = int(c.req.param('id'), 'id');
    const u = get<{ id: number; username: string; nickname: string; role: string; status: string }>(app.db, 'SELECT id, username, nickname, role, status FROM users WHERE id = ?', id);
    if (!u) fail(404, '계정을 찾을 수 없습니다.');
    if (u.role === 'admin') fail(409, '이미 관리자입니다.');
    if (u.status !== 'active') fail(400, '정지된 계정은 관리자로 임명할 수 없습니다.');
    run(app.db, "UPDATE users SET role = 'admin' WHERE id = ? AND role <> 'admin'", id);
    console.log(`[admin] ${admin.username}(${admin.id}) → ${u.username}(${u.id}) 관리자 임명`);
    return c.json({ ok: true });
  });
  r.post('/admin/users/:id/reset-link', (c) => {
    const admin = requireAdmin(c);
    const app = c.get('app');
    const id = int(c.req.param('id'), 'id');
    if (!get(app.db, "SELECT 1 FROM users WHERE id = ? AND status != 'deleted'", id)) fail(404, '계정을 찾을 수 없습니다.');
    return c.json({ url: createResetLink(app, id, admin.id) });
  });
  /**
   * 계정 삭제 — 최고 관리자만, 정지된 계정만, 되돌릴 수 없다. body.username 에 그 계정 아이디를 다시 적어야 한다.
   * 개인 기록(풀이 · 복습 · 고정 · 숨김 · 진행 · 토큰 · 세션 · 직접 AI 질문 · 서술형 채점)은 지우고,
   * 남이 보는 기록(댓글 · 신고 · 업로드 · 검수 투표 · 함께 쓰는 AI 답)은 '삭제된 사용자 #id' 이름으로 남긴다.
   * 계정 줄은 status = 'deleted' 로 남아 목록 · 리더보드에서 빠지고, 같은 아이디로 다시 가입할 수 있다.
   */
  r.delete('/admin/users/:id', async (c) => {
    const admin = requireSuperAdmin(c);
    const app = c.get('app');
    const id = int(c.req.param('id'), 'id');
    const b = await body(c);
    const u = get<{ id: number; username: string; role: string; status: string }>(app.db, "SELECT id, username, role, status FROM users WHERE id = ? AND status != 'deleted'", id);
    if (!u) fail(404, '계정을 찾을 수 없습니다.');
    if (id === admin.id || isSuperAdmin(app, u)) fail(400, '최고 관리자 계정은 지울 수 없습니다.');
    if (u.status !== 'suspended') fail(400, '정지된 계정만 지울 수 있습니다. 먼저 정지하세요.');
    if (b.username !== u.username) fail(400, '확인용 아이디가 맞지 않습니다.');
    tx(app.db, () => {
      run(app.db, 'DELETE FROM session_answers WHERE user_id = ?', id);
      for (const t of ['auth_sessions', 'password_resets', 'quiz_sessions', 'srs_cards', 'review_batches', 'pinned_items', 'user_subject_prefs',
        'analysis_resets', 'item_first_attempts', 'api_tokens', 'set_progress', 'hidden_items', 'ask_access', 'essay_jobs'])
        run(app.db, `DELETE FROM ${t} WHERE user_id = ?`, id);
      run(app.db, 'DELETE FROM ask_jobs WHERE user_id = ? AND cache_key IS NULL', id);
      run(app.db, "UPDATE users SET status = 'deleted', role = 'member', former_username = username, username = ?, nickname = ?, password_hash = 'deleted' WHERE id = ?",
        `#deleted-${id}`, `${DELETED_NICK} #${id}`, id);
    });
    console.log(`[admin] ${admin.username}(${admin.id}) → ${u.username}(${id}) 계정 삭제`);
    return c.json({ ok: true });
  });

  // ── 관리자: 콘텐츠 ──
  r.post('/admin/content/reload', async (c) => {
    requireAdmin(c);
    const app = c.get('app');
    await app.lock.run(() => app.pullAndReload());
    return c.json(app.status());
  });
  r.get('/admin/content/status', (c) => { requireAdmin(c); return c.json(c.get('app').status()); });

  return r;
}
