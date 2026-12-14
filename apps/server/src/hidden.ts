// 나만 숨기기: 문항을 내 화면에서만 뺀다. 레포 원본 · 다른 사람은 그대로.
// 숨긴 문항은 세트 완료 판정 · 오늘의 복습 · 끝없이 풀기 · 풀던 세트 진행률에서 빠진다(records.ts · progress.ts 가 hiddenIds 를 쓴다).
// 이미 푼 기록 · 열공 점수 · 리더보드는 그대로. 문항이 고쳐져 ID 가 바뀌면 별칭(item_aliases)을 따라간다.
import { Hono } from 'hono';
import {
  HIDE_NOTE_MAX, HIDE_REASONS, HIDE_REPORT_TYPE, HOT_HIDE_MIN,
  type Exam, type HiddenItemView, type HideReason, type HideResult, type HotHiddenItem,
} from '@quiz/core';
import type { AppContext } from './context.ts';
import { all, get, run, tx } from './db.ts';
import { requireAdmin, requireUser, type Env } from './auth.ts';
import { createReport } from './social.ts';
import { body, fail, now, str } from './util.ts';

interface Row { user_id: number; item_id: string; subject: string; exam: string; set_path: string; question: string; reason: string; note: string; report_id: number | null; created_at: number }

/** 사용자가 숨긴 문항의 지금 ID(별칭 해소) 모음 */
export function hiddenIds(app: AppContext, userId: number): Set<string> {
  return new Set(all<{ item_id: string }>(app.db, 'SELECT item_id FROM hidden_items WHERE user_id = ?', userId).map((r) => app.resolve(r.item_id)));
}
/** 문항 ID(지금 · 옛 ID 모두)가 숨긴 문항인지 */
export const isHiddenIn = (app: AppContext, set: Set<string>, itemId: string) => set.size > 0 && set.has(app.resolve(itemId));

function view(app: AppContext, r: Row): HiddenItemView {
  const id = app.resolve(r.item_id);
  const ref = app.content.data.items.get(id);
  const setPath = ref?.setPath ?? r.set_path;
  const set = app.content.data.sets.get(setPath);
  return {
    itemId: id, origId: r.item_id, subject: ref?.subject.normalize('NFC') ?? r.subject, exam: (ref?.exam ?? r.exam) as Exam, setPath,
    setTitle: set?.summary.title ?? setPath.split('/').pop() ?? setPath, unit: ref?.unit || set?.summary.unit || '기타',
    question: ref?.question ?? r.question, reason: r.reason as HideReason, note: r.note, reported: r.report_id != null, createdAt: r.created_at,
    changed: id !== r.item_id, gone: !ref,
  };
}

export function hiddenRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  /** 내가 숨긴 문항. subject · exam 을 주면 그 과목 · 시험만 (지금 콘텐츠 기준) */
  r.get('/me/hidden', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const subject = c.req.query('subject')?.normalize('NFC'), exam = c.req.query('exam');
    const seen = new Set<string>();
    const out: HiddenItemView[] = [];
    for (const row of all<Row>(app.db, 'SELECT * FROM hidden_items WHERE user_id = ? ORDER BY created_at DESC', u.id)) {
      const v = view(app, row);
      if (seen.has(v.itemId)) continue;   // 옛 ID · 새 ID 로 두 번 숨긴 경우 하나만
      seen.add(v.itemId);
      if ((subject && v.subject !== subject) || (exam && v.exam !== exam)) continue;
      out.push(v);
    }
    return c.json(out);
  });

  /** 숨기기. 이미 숨겼으면 이유 · 메모만 바꾼다. report 면(그냥 싫음 제외) 같은 문항 신고도 만든다(처음 한 번만) */
  r.post('/me/hidden', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    const itemId = app.resolve(str(b.itemId, 'itemId', { max: 400 }));
    const reason = b.reason as HideReason;
    if (!HIDE_REASONS.includes(reason)) fail(400, `이유는 ${HIDE_REASONS.join(' · ')} 중 하나`);
    const note = str(b.note, '메모', { optional: true, max: HIDE_NOTE_MAX });
    const ref = app.content.data.items.get(itemId);
    if (!ref || !app.content.item(itemId)) fail(404, '문항을 찾을 수 없습니다.');
    const result = tx(app.db, () => {
      const srcs = app.sourcesOf(itemId);
      const cur = get<Row>(app.db, `SELECT * FROM hidden_items WHERE user_id = ? AND item_id IN (${srcs.map(() => '?').join(',')}) ORDER BY created_at LIMIT 1`, u.id, ...srcs);
      const type = HIDE_REPORT_TYPE[reason];
      let reportId: number | null = null;
      if (b.report === true && type && cur?.report_id == null) reportId = createReport(app, u.id, itemId, type, note || `나만 숨기기 (${reason})`);
      if (cur) {
        run(app.db, 'UPDATE hidden_items SET reason = ?, note = ?, report_id = COALESCE(report_id, ?) WHERE user_id = ? AND item_id = ?', reason, note, reportId, u.id, cur.item_id);
        return { key: cur.item_id, reportId };
      }
      run(app.db, `INSERT INTO hidden_items (user_id, item_id, subject, exam, set_path, question, reason, note, report_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, u.id, itemId, ref.subject.normalize('NFC'), ref.exam, ref.setPath, ref.question, reason, note, reportId, now());
      return { key: itemId, reportId };
    });
    const row = get<Row>(app.db, 'SELECT * FROM hidden_items WHERE user_id = ? AND item_id = ?', u.id, result.key)!;
    return c.json({ item: view(app, row), reportId: result.reportId } satisfies HideResult);
  });

  /** 되돌리기: itemIds 의 문항(옛 ID 포함) 또는 all 이면 subject · exam(주면)의 숨긴 문항 전부 */
  r.post('/me/hidden/restore', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    let restored = 0;
    tx(app.db, () => {
      if (b.all === true) {
        const subject = typeof b.subject === 'string' ? b.subject.normalize('NFC') : null, exam = typeof b.exam === 'string' ? b.exam : null;
        for (const row of all<Row>(app.db, 'SELECT * FROM hidden_items WHERE user_id = ?', u.id)) {
          const v = view(app, row);
          if ((subject && v.subject !== subject) || (exam && v.exam !== exam)) continue;
          restored += run(app.db, 'DELETE FROM hidden_items WHERE user_id = ? AND item_id = ?', u.id, row.item_id).changes;
        }
        return;
      }
      if (!Array.isArray(b.itemIds) || b.itemIds.length > 2000) fail(400, 'itemIds 는 2000개 이하 배열이어야 합니다.');
      for (const id of b.itemIds as unknown[]) {
        if (typeof id !== 'string') continue;
        for (const src of app.sourcesOf(id)) restored += run(app.db, 'DELETE FROM hidden_items WHERE user_id = ? AND item_id = ?', u.id, src).changes;
      }
    });
    return c.json({ restored });
  });

  /** 관리자: HOT_HIDE_MIN 명 이상이 숨긴 문항 (활성 계정만, 많이 숨긴 순) */
  r.get('/admin/hidden', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const rows = all<Row>(app.db, "SELECT h.* FROM hidden_items h JOIN users u ON u.id = h.user_id WHERE u.status = 'active' ORDER BY h.created_at");
    const by = new Map<string, { rows: Row[]; users: Set<number> }>();
    for (const row of rows) {
      const id = app.resolve(row.item_id);
      const x = by.get(id) ?? { rows: [], users: new Set<number>() };
      if (x.users.has(row.user_id)) continue;   // 같은 사람이 옛 ID · 새 ID 로 두 번
      x.users.add(row.user_id); x.rows.push(row);
      by.set(id, x);
    }
    const out: HotHiddenItem[] = [];
    for (const [id, x] of by) {
      if (x.users.size < HOT_HIDE_MIN) continue;
      const v = view(app, x.rows[x.rows.length - 1]);
      const ref = app.content.data.items.get(id);
      const count = new Map<HideReason, number>();
      for (const r0 of x.rows) count.set(r0.reason as HideReason, (count.get(r0.reason as HideReason) ?? 0) + 1);
      out.push({
        itemId: id, subject: v.subject, exam: v.exam, setPath: v.setPath, setTitle: v.setTitle, no: ref ? ref.index + 1 : null, question: v.question,
        users: x.users.size, reasons: HIDE_REASONS.filter((k) => count.has(k)).map((reason) => ({ reason, n: count.get(reason)! })).sort((a, b) => b.n - a.n),
        reported: x.rows.filter((r0) => r0.report_id != null).length, notes: x.rows.map((r0) => r0.note).filter(Boolean).slice(-10),
        lastAt: Math.max(...x.rows.map((r0) => r0.created_at)), gone: !ref,
      });
    }
    out.sort((a, b) => b.users - a.users || b.lastAt - a.lastAt);
    return c.json(out);
  });

  return r;
}
