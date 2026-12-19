// 이어서 풀기: 사용자 · 세트마다 풀던 기록 하나 (설계 5.4). 답은 원래 값(raw)만 두고, 채점은 끝낼 때 POST /sessions 가 한다.
// 기기마다 시계가 다르므로 savedAt 은 브라우저가 '마지막으로 본 값보다 크게' 올려 보낸다. 더 새것만 덮어쓴다.
import { Hono } from 'hono';
import { filledRaw, matchProgress, type ExamProgress, type ProgressAnswer, type ProgressState, type ProgressSummary, type RawAnswer, type SetProgress } from '@quiz/core';
import type { AppContext } from './context.ts';
import { all, get, run } from './db.ts';
import { requireUser, type Env } from './auth.ts';
import { body, fail, now, numericRaw, str } from './util.ts';
import { hiddenIds } from './hidden.ts';

interface Row { set_path: string; run_id: string; data: string | null; saved_at: number }
const MAX_ANSWERS = 2000, MAX_TEXT = 3000;
const rowOf = (app: AppContext, userId: number, path: string) =>
  get<Row>(app.db, 'SELECT set_path, run_id, data, saved_at FROM set_progress WHERE user_id = ? AND set_path = ?', userId, path);
/** 앞선 시계가 뒤의 저장을 영영 막지 않게 지금보다 하루 넘게 앞선 시각은 깎는다 */
const clampAt = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), now() + 86400000) : now(); };

function put(app: AppContext, userId: number, path: string, runId: string, data: SetProgress | null, savedAt: number): void {
  run(app.db, `INSERT INTO set_progress (user_id, set_path, run_id, data, saved_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, set_path) DO UPDATE SET run_id = excluded.run_id, data = excluded.data, saved_at = excluded.saved_at`,
    userId, path, runId, data ? JSON.stringify(data) : null, savedAt);
}
/** 세트를 끝내 세션을 저장했을 때: 그 풀이의 기록만 지운다(대기열에서 늦게 온 세션이 새로 풀던 기록을 지우지 않게) */
export function finishProgress(app: AppContext, userId: number, setPath: string, runId: string): void {
  const path = setPath.normalize('NFC'), cur = rowOf(app, userId, path);
  if (!cur) put(app, userId, path, runId, null, 0);                       // 저장 요청이 뒤늦게 와도 되살아나지 않게
  else if (cur.run_id === runId && cur.data) put(app, userId, path, runId, null, Math.max(cur.saved_at, now()));
}

/** 다른 탭에서 계정을 바꾼 뒤 옛 화면이 보낸 저장을 새 사용자에게 넣지 않는다 */
function sameUser(b: Record<string, unknown>, userId: number): void {
  if (b.userId != null && b.userId !== userId) fail(409, '다른 계정으로 로그인되어 있습니다. 화면을 새로고침해 주세요.');
}

function rawOf(v: unknown): RawAnswer {
  if (v == null) return null;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number' && Number.isInteger(v)) return v;
  if (typeof v === 'string' && v.length <= MAX_TEXT) return v;
  if (Array.isArray(v)) { const n = numericRaw(v); if (n) return n; }   // 계산형: 칸별 입력
  return fail(400, '답 형식이 올바르지 않습니다.');
}
function parseProgress(b: Record<string, unknown>, path: string): SetProgress {
  if (!Array.isArray(b.answers) || b.answers.length > MAX_ANSWERS) fail(400, 'answers 는 2000개 이하 배열이어야 합니다.');
  const seen = new Set<string>(), answers: ProgressAnswer[] = [];
  for (const a of b.answers as Record<string, unknown>[]) {
    if (!a || typeof a !== 'object' || typeof a.itemId !== 'string' || a.itemId.length > 400 || typeof a.print !== 'string' || a.print.length > 40) fail(400, 'answers 형식이 올바르지 않습니다.');
    if (seen.has(a.itemId)) continue;
    seen.add(a.itemId);
    answers.push({
      itemId: a.itemId, raw: rawOf(a.raw), print: a.print, ...(a.peek === true ? { peek: true } : a.guess === true ? { guess: true } : {}), ...(a.skipped === true ? { skipped: true } : {}),
      ...(Number.isInteger(a.essayJob) ? { essayJob: a.essayJob as number } : {}),
    });
  }
  let exam: ExamProgress | undefined;
  if (b.exam != null) {
    const e = b.exam as Record<string, unknown>;
    if (typeof e !== 'object' || !Number.isInteger(e.limitMin) || (e.limitMin as number) < 0 || (e.limitMin as number) > 600) fail(400, '제한 시간이 올바르지 않습니다.');
    const usedMs = Number(e.usedMs);
    exam = {
      limitMin: e.limitMin as number, usedMs: Number.isFinite(usedMs) && usedMs > 0 ? Math.floor(usedMs) : 0, overOk: e.overOk === true,
      later: Array.isArray(e.later) ? e.later.filter((x): x is string => typeof x === 'string' && x.length <= 400).slice(0, MAX_ANSWERS) : [],
      cur: typeof e.cur === 'string' && e.cur.length <= 400 ? e.cur : null,
    };
  }
  return { setPath: path, runId: str(b.runId, 'runId', { max: 100 }), startedAt: clampAt(b.startedAt), savedAt: clampAt(b.savedAt), answers, ...(exam ? { exam } : {}) };
}
const stateOf = (r: Row | undefined): ProgressState => ({
  progress: r?.data ? JSON.parse(r.data) as SetProgress : null,
  cleared: r && !r.data ? { runId: r.run_id, savedAt: r.saved_at } : null,
});

export function progressRoutes(): Hono<Env> {
  const r = new Hono<Env>();
  /** 풀다 만 세트 목록. 지금 세트에 그대로 남은 문항의 답만 센다 */
  r.get('/me/progress', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const out: ProgressSummary[] = [];
    let hid: Set<string> | undefined;
    for (const row of all<Row>(app.db, 'SELECT set_path, run_id, data, saved_at FROM set_progress WHERE user_id = ? AND data IS NOT NULL ORDER BY saved_at DESC', u.id)) {
      const set = app.content.data.sets.get(row.set_path);
      if (!set) continue;
      const p = JSON.parse(row.data!) as SetProgress;
      hid ??= hiddenIds(app, u.id);
      const items = hid.size ? set.items.filter((i) => !hid!.has(app.resolve(i.itemId))) : set.items;   // 숨긴 문항은 진행률에서 뺀다
      const kept = [...matchProgress(p, items).kept.values()];
      out.push({
        setPath: row.set_path, subject: set.summary.subject, exam: set.summary.exam, title: set.summary.title,
        answered: p.exam ? kept.filter((a) => filledRaw(a.raw)).length : kept.length, total: items.length, examMode: !!p.exam, savedAt: row.saved_at,
      });
    }
    return c.json(out);
  });
  r.get('/me/progress/set', (c) => {
    const u = requireUser(c);
    return c.json(stateOf(rowOf(c.get('app'), u.id, str(c.req.query('path'), 'path').normalize('NFC'))));
  });
  /** 저장. 이미 끝낸 풀이거나 서버 것이 더 새것이면 덮지 않는다. 어느 쪽이든 지금 서버 상태를 돌려준다 */
  r.put('/me/progress/set', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    sameUser(b, u.id);
    const path = str(b.setPath, 'setPath').normalize('NFC');
    if (!app.content.data.sets.has(path)) fail(404, '세트를 찾을 수 없습니다.');
    const p = parseProgress(b, path);
    const cur = rowOf(app, u.id, path);
    const finished = !!cur && !cur.data && cur.run_id === p.runId;
    // base = 이 화면이 마지막으로 알던 서버 저장 시각. 그사이 다른 기기가 저장했으면 덮지 않고 알려 준다(화면이 새로 불러온다)
    const conflict = finished || (!!cur?.data && b.base != null && cur.saved_at > Number(b.base));
    if (!conflict && cur?.data && cur.run_id === p.runId && cur.saved_at === p.savedAt && p.exam) {
      // 답은 그대로고 시험 시계만 흐른 저장: 쓴 시간만 늘린다
      const old = JSON.parse(cur.data) as SetProgress;
      if (old.exam && p.exam.usedMs > old.exam.usedMs) put(app, u.id, path, p.runId, { ...old, exam: { ...old.exam, usedMs: p.exam.usedMs } }, cur.saved_at);
      return c.json({ saved: true, savedAt: cur.saved_at, conflict: false });
    }
    const ok = !conflict && (!cur || p.savedAt > cur.saved_at);
    if (ok) put(app, u.id, path, p.runId, p, p.savedAt);
    return c.json({ saved: ok, savedAt: ok ? p.savedAt : cur!.saved_at, conflict });
  });
  /** 처음부터 풀기 · 다 풀었음. 그 풀이(runId)의 기록만 지운다 — 다른 기기가 새로 시작한 기록은 그대로 */
  r.post('/me/progress/clear', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    sameUser(b, u.id);
    const path = str(b.setPath, 'setPath').normalize('NFC'), runId = str(b.runId, 'runId', { max: 100 }), at = clampAt(b.savedAt);
    const cur = rowOf(app, u.id, path);
    if (!cur && !app.content.data.sets.has(path)) return c.json({ ok: true });
    if (!cur || cur.run_id === runId) put(app, u.id, path, runId, null, Math.max(at, cur?.saved_at ?? 0));
    return c.json({ ok: true });
  });
  return r;
}
