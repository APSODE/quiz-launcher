// 콘텐츠 조회 · 풀이 세션 · 오답 분석 · 복습 · 리더보드 · 과목 표시 설정 (설계 3 · 5 · 6 · 7 · 10.4장)
import { Hono } from 'hono';
import {
  gradeAnswer, gradeNumeric, publicItem, newCardState, reviewCard, endlessUnitOf, EXAMS, REVIEW_COUNTS,
  type Analysis, type EndlessItem, type EndlessItemState, type EndlessPool, type EndlessSummary, type Exam, type HomeSummary, type LeaderboardRow, type RankInfo, type RankNeighbor, type RawAnswer, type ReviewBatch, type SessionItemResult, type SessionKind, type SessionResult,
  type SessionSubmit, type SrsCardState, type SubjectPref, type SetStat,
} from '@quiz/core';
import type { AppContext } from './context.ts';
import { all, get, run, tx, UPSERT_FIRST_ATTEMPT } from './db.ts';
import { requireUser, type Env } from './auth.ts';
import { withEtag } from './tokens.ts';
import { finishProgress, progressRoutes } from './progress.ts';
import { body, fail, int, now, numericRaw, str } from './util.ts';
import { dayStart, kstDay } from './live.ts';
import { hiddenIds } from './hidden.ts';

const KINDS_S: SessionKind[] = ['set', 'review', 'partial', 'endless'];
/** session_answers.guessed: 0 없음 · 1 찍었어요 · 2 봤음(보고 풀었어요). 맞은 답에서만 0 이 아니다 */
const GUESSED = 1, PEEKED = 2;
const examOf = (v: unknown): Exam => { if (!EXAMS.includes(v as Exam)) fail(400, 'exam 은 중간고사 또는 기말고사'); return v as Exam; };

interface CardRow extends SrsCardState { user_id: number; item_id: string; subject: string }

function getCard(app: AppContext, userId: number, itemId: string): CardRow | undefined {
  return get<CardRow>(app.db, 'SELECT * FROM srs_cards WHERE user_id = ? AND item_id = ?', userId, itemId);
}
function putCard(app: AppContext, userId: number, itemId: string, subject: string, s: SrsCardState): void {
  run(app.db, `INSERT INTO srs_cards (user_id, item_id, subject, due, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, state, last_review, learning_steps)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (user_id, item_id) DO UPDATE SET subject = excluded.subject, due = excluded.due, stability = excluded.stability,
      difficulty = excluded.difficulty, elapsed_days = excluded.elapsed_days, scheduled_days = excluded.scheduled_days,
      reps = excluded.reps, lapses = excluded.lapses, state = excluded.state, last_review = excluded.last_review, learning_steps = excluded.learning_steps`,
    userId, itemId, subject, s.due, s.stability, s.difficulty, s.elapsed_days, s.scheduled_days, s.reps, s.lapses, s.state, s.last_review, s.learning_steps);
}
const cardState = (r: CardRow): SrsCardState => ({
  due: r.due, stability: r.stability, difficulty: r.difficulty, elapsed_days: r.elapsed_days, scheduled_days: r.scheduled_days,
  reps: r.reps, lapses: r.lapses, state: r.state, last_review: r.last_review, learning_steps: r.learning_steps,
});

function storedResult(app: AppContext, sessionId: number, duplicate: boolean): SessionResult {
  const s = get<{ id: number; score: number; total: number; counted: number }>(app.db, 'SELECT * FROM quiz_sessions WHERE id = ?', sessionId)!;
  const rows = all<{ item_id: string; correct: number; scored: number; raw_answer: string | null; guessed: number }>(app.db, 'SELECT item_id, correct, scored, raw_answer, guessed FROM session_answers WHERE session_id = ? ORDER BY seq', sessionId);
  const sc = s.counted ? rows.filter((r) => r.scored) : [];
  return {
    // scoredCorrect = 열공 정답 몫(live.ts 와 같게 보고 맞힌 답은 뺀다). 세트 점수(score)에는 들어간다
    sessionId, duplicate, counted: !!s.counted, scored: sc.length, scoredCorrect: sc.filter((r) => r.correct && r.guessed !== PEEKED).length,
    score: s.score, total: s.total, results: rows.map((r) => itemResult(app, r.item_id, !!r.correct, r.raw_answer)),
  };
}
/** 문항 하나의 결과. 계산형은 저장된 답을 지금 문항의 칸으로 다시 채점해 칸별 맞음/틀림을 붙인다(DB 에는 문항 정답 여부만 둔다) */
function itemResult(app: AppContext, itemId: string, correct: boolean, rawJson: string | null): SessionItemResult {
  const q = app.content.item(itemId);
  if (q?.type !== 'numeric') return { itemId, correct };
  let raw: RawAnswer = null;
  try { raw = rawJson ? JSON.parse(rawJson) as RawAnswer : null; } catch { /* 옛 기록 */ }
  return { itemId, correct, fields: gradeNumeric(q, raw).fields };
}
/** 저장할 원래 답: 계산형은 칸별 배열만, 다른 유형은 배열이 아닌 값만 (모양이 틀리면 null = 오답) */
function cleanRaw(type: string, v: unknown): RawAnswer {
  if (v === undefined || v === null) return null;
  if (type === 'numeric') return numericRaw(v) ?? null;
  return typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string' ? v : null;
}

/** 세션 저장 · 재채점 · 완료 판정 · SRS 반영 (설계 5 · 7장) */
export function submitSession(app: AppContext, userId: number, s: SessionSubmit): SessionResult {
  const dup = get<{ id: number }>(app.db, 'SELECT id FROM quiz_sessions WHERE user_id = ? AND client_session_id = ?', userId, s.clientSessionId);
  if (dup) return storedResult(app, dup.id, true);
  const subject = s.subject.normalize('NFC');
  const endless = s.kind === 'endless';
  // 재채점: 현재 콘텐츠에 없는 문항의 답은 버린다
  const graded: { itemId: string; raw: RawAnswer; correct: boolean; guessed: 0 | 1 | 2; elapsedMs: number | null }[] = [];
  const seen = new Set<string>();
  for (const a of s.answers) {
    if (!a || typeof a.itemId !== 'string' || seen.has(a.itemId)) continue;
    if (a.itemId.startsWith('upload:')) continue;   // 검수 중 세트(미리보기) 문항: 기록 · 첫 풀이 통계 · 리더보드에 넣지 않는다
    const q = app.content.item(a.itemId);
    if (!q) continue;
    if (q.type === 'essay') continue;   // 서술형: AI 채점 기록(essay_jobs)에만 — 풀이 기록 · 첫 풀이 통계 · 리더보드 · 복습에 넣지 않는다
    if (endless) {   // 끝없이 풀기: 고른 과목 · 시험의 문항만
      const ref = app.content.data.items.get(a.itemId);
      if (!ref || ref.subject.normalize('NFC') !== subject || ref.exam !== s.exam) continue;
    }
    seen.add(a.itemId);
    const raw = cleanRaw(q.type, a.raw);
    const correct = gradeAnswer(q, raw);
    // 표시는 맞은 답에서만(틀린 답은 이미 틀림). 둘 다 오면 봤음이 우선
    const guessed = !correct ? 0 : a.peek === true ? PEEKED : a.guess === true ? GUESSED : 0;
    graded.push({ itemId: a.itemId, raw, correct, guessed, elapsedMs: Number.isFinite(a.elapsedMs) ? Math.round(a.elapsedMs as number) : null });
  }
  let counted = false;
  let batch: { id: number; item_ids: string; completed_at: number | null; user_id: number; subject: string; exam: string } | undefined;
  if (s.kind === 'set') {
    const set = s.setPath ? app.content.data.sets.get(s.setPath.normalize('NFC')) : undefined;
    if (!set) fail(400, '세트를 찾을 수 없습니다(setPath).');
    if (set.summary.subject !== subject || set.summary.exam !== s.exam) fail(400, '세트의 과목 · 시험이 맞지 않습니다.');
    // 숨긴 문항(나만 숨기기)은 빼고 나머지를 다 풀면 완료
    const hid = hiddenIds(app, userId);
    const scored = set.items.filter((i) => i.type !== 'essay');
    counted = graded.length > 0 && scored.every((i) => seen.has(i.itemId) || hid.has(app.resolve(i.itemId)));
  } else if (s.kind === 'review') {
    batch = s.reviewBatchId != null ? get(app.db, 'SELECT * FROM review_batches WHERE id = ?', s.reviewBatchId) : undefined;
    if (!batch || batch.user_id !== userId) fail(400, '복습 목록을 찾을 수 없습니다(reviewBatchId).');
    const ids: string[] = JSON.parse(batch.item_ids);
    const answered = new Set([...seen].map((i) => app.resolve(i)));
    counted = !batch.completed_at && ids.length > 0 && ids.every((i) => answered.has(app.resolve(i)) || !app.content.item(app.resolve(i)));
  } else if (endless) {
    counted = graded.length > 0;
  }
  const t = now();
  const finishedAt = Math.min(Number(s.finishedAt) || t, t);
  const score = graded.filter((g) => g.correct).length;
  // 점수로 셀 답: 끝없이 풀기는 그날(한국 시간) 이미 점수로 센 문항(어떤 풀이 종류든)을 뺀다 — 같은 문제 반복으로 점수 부풀리기 방지
  const scored = new Set<number>(graded.map((_, i) => i));
  if (endless && counted) {
    const d = kstDay(finishedAt);
    const today = new Set(all<{ item_id: string }>(app.db,
      `SELECT a.item_id FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
       WHERE a.user_id = ? AND s.counted = 1 AND a.scored = 1 AND s.finished_at >= ? AND s.finished_at < ?`, userId, dayStart(d), dayStart(d + 1))
      .map((r) => app.resolve(r.item_id)));
    graded.forEach((g, i) => { const fid = app.resolve(g.itemId); if (today.has(fid)) scored.delete(i); else today.add(fid); });
  }
  const sessionId = tx(app.db, () => {
    const id = run(app.db, `INSERT INTO quiz_sessions (user_id, client_session_id, kind, subject, exam, set_path, review_batch_id, content_version,
      started_at, finished_at, score, total, counted, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userId, s.clientSessionId, s.kind, subject, s.exam, s.setPath?.normalize('NFC') ?? null, s.reviewBatchId ?? null, app.content.data.contentVersion,
      Number(s.startedAt) || finishedAt, finishedAt, score, graded.length, counted, t).id;
    graded.forEach((g, seq) => run(app.db, 'INSERT INTO session_answers (session_id, user_id, item_id, seq, raw_answer, correct, elapsed_ms, guessed, scored) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, userId, g.itemId, seq, JSON.stringify(g.raw), g.correct, g.elapsedMs, g.guessed, scored.has(seq)));
    // 첫 풀이 통계: 세션 종류 상관없이, 별칭 해소한 ID 로 사용자당 가장 이른 답.
    // 보고 맞힌 답은 넣지 않는다(이미 있는 첫 기록은 그대로, 없으면 다음에 제대로 푼 답이 첫 기록이 된다)
    for (const g of graded) if (g.guessed !== PEEKED) run(app.db, UPSERT_FIRST_ATTEMPT, app.resolve(g.itemId), userId, g.correct, finishedAt);
    if (batch && counted) run(app.db, 'UPDATE review_batches SET completed_at = ? WHERE id = ?', t, batch.id);
    if (counted) {
      const hid = hiddenIds(app, userId);
      for (const [i, g] of graded.entries()) {
        if (!scored.has(i)) continue;   // 끝없이 풀기에서 그날 두 번째부터는 복습 일정도 그대로
        const fid = app.resolve(g.itemId);
        if (hid.has(fid)) continue;   // 숨긴 문항(풀다가 숨김)은 복습 일정에 넣지 않는다
        const ref = app.content.data.items.get(g.itemId);
        const cur = getCard(app, userId, fid);
        const state = cur ? cardState(cur) : newCardState(finishedAt);
        putCard(app, userId, fid, ref?.subject ?? subject, reviewCard(state, g.correct && !g.guessed, finishedAt));   // 찍어서 · 보고 맞힌 답은 틀린 것처럼 빨리 다시
      }
    }
    if (s.kind === 'set' && s.setPath) finishProgress(app, userId, s.setPath, s.clientSessionId);
    return id;
  });
  app.markStatsDirty();
  return storedResult(app, sessionId, false);
}

function analysis(app: AppContext, userId: number, subject: string, exam: Exam): Analysis {
  const reset = get<{ reset_at: number }>(app.db, 'SELECT reset_at FROM analysis_resets WHERE user_id = ? AND subject = ? AND exam = ?', userId, subject, exam)?.reset_at ?? 0;
  const rows = all<{ item_id: string; correct: number; guessed: number; finished_at: number }>(app.db,
    `SELECT a.item_id, a.correct, a.guessed, s.finished_at FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
     WHERE s.user_id = ? AND s.subject = ? AND s.exam = ? AND s.finished_at > ? ORDER BY s.finished_at, a.seq`, userId, subject, exam, reset);
  const units = new Map<string, { n: number; wrong: number }>();
  const cats = new Map<string, { category: string; unit: string; n: number; wrong: number }>();
  const items = new Map<string, Analysis['items'][number]>();
  for (const r of rows) {
    const fid = app.resolve(r.item_id);
    const ref = app.content.data.items.get(fid) ?? app.content.data.items.get(r.item_id);
    const unit = ref?.unit || '기타', category = ref?.category || '일반';
    const ok = !!r.correct, peek = ok && r.guessed === PEEKED;   // 오답률은 틀린 답만(보고 맞힌 답은 맞음)
    const u = units.get(unit) ?? { n: 0, wrong: 0 }; u.n++; if (!ok) u.wrong++; units.set(unit, u);
    const ck = category + '\u0000' + unit;
    const cc = cats.get(ck) ?? { category, unit, n: 0, wrong: 0 }; cc.n++; if (!ok) cc.wrong++; cats.set(ck, cc);
    const it = items.get(fid) ?? { itemId: fid, setPath: ref?.setPath ?? fid.split('#')[0], category, unit, n: 0, wrong: 0, peek: 0, lastOk: ok, lastPeek: peek, at: 0 };
    it.n++; if (!ok) it.wrong++; if (peek) it.peek++;
    if (r.finished_at >= it.at) { it.lastOk = ok; it.lastPeek = peek; it.at = r.finished_at; }
    items.set(fid, it);
  }
  const setRows = all<{ set_path: string; finished_at: number; score: number; total: number }>(app.db,
    `SELECT set_path, finished_at, score, total FROM quiz_sessions WHERE user_id = ? AND subject = ? AND exam = ? AND kind = 'set' AND counted = 1
     AND finished_at > ? ORDER BY finished_at`, userId, subject, exam, reset);
  const sets = new Map<string, Analysis['sets'][number]>();
  for (const r of setRows) {
    const s = sets.get(r.set_path) ?? { setPath: r.set_path, title: app.content.data.sets.get(r.set_path)?.summary.title ?? r.set_path.split('/').pop()!, runs: [] };
    s.runs.push({ at: r.finished_at, score: r.score, total: r.total });
    if (s.runs.length > 20) s.runs.shift();
    sets.set(r.set_path, s);
  }
  const hid = hiddenIds(app, userId);   // 다시 풀 목록에서 숨긴 문항은 뺀다(목록 자체는 남겨 두어 되돌리면 다시 보인다)
  const pinned = all<{ item_id: string }>(app.db, 'SELECT item_id FROM pinned_items WHERE user_id = ? AND subject = ? ORDER BY created_at', userId, subject)
    .map((r) => app.resolve(r.item_id)).filter((id) => { const ref = app.content.data.items.get(id); return (!ref || ref.exam === exam) && !hid.has(id); });
  return { subject, exam, units: [...units.entries()].map(([unit, v]) => ({ unit, ...v })), categories: [...cats.values()], items: [...items.values()], sets: [...sets.values()], pinned };
}

/** 끝없이 풀기 범위: 과목 · 시험의 문항(서술형 · 단어집 제외)과 문항별 내 기록 */
function endlessItems(app: AppContext, userId: number, subject: string, exam: Exam): EndlessItem[] {
  const out: EndlessItem[] = [];
  const hid = hiddenIds(app, userId);   // 나만 숨기기한 문항은 범위에서 뺀다
  for (const set of app.content.data.sets.values()) {
    const sm = set.summary;
    if (sm.subject !== subject || sm.exam !== exam || sm.kind === '단어집') continue;
    for (const it of set.items) if (it.type !== 'essay' && !hid.has(app.resolve(it.itemId))) out.push({ ...app.withStats(publicItem(it)), setPath: sm.path, unit: endlessUnitOf(sm.kind, sm.unit), kind: sm.kind });
  }
  return out;
}
function endlessState(app: AppContext, userId: number, subject: string, exam: Exam): Map<string, EndlessItemState> {
  const rows = all<{ item_id: string; correct: number; guessed: number; finished_at: number }>(app.db,
    `SELECT a.item_id, a.correct, a.guessed, s.finished_at FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
     WHERE s.user_id = ? AND s.subject = ? AND s.exam = ? ORDER BY s.finished_at, a.session_id, a.seq`, userId, subject, exam);
  const m = new Map<string, EndlessItemState>();
  for (const r of rows) {
    const id = app.resolve(r.item_id);
    const x = m.get(id) ?? { itemId: id, n: 0, lastOk: false, guessed: false, peeked: false, at: 0 };
    x.n++; x.lastOk = !!r.correct; x.guessed = !!r.correct && r.guessed === GUESSED; x.peeked = !!r.correct && r.guessed === PEEKED; x.at = r.finished_at;
    m.set(id, x);
  }
  return m;
}
export function endlessPool(app: AppContext, userId: number, subject: string, exam: Exam): EndlessPool {
  const items = endlessItems(app, userId, subject, exam);
  const st = endlessState(app, userId, subject, exam);
  return { subject, exam, items, state: items.flatMap((it) => { const x = st.get(app.resolve(it.itemId)); return x ? [{ ...x, itemId: it.itemId }] : []; }) };
}
export function endlessSummary(app: AppContext, userId: number, subject: string, exam: Exam): EndlessSummary {
  const items = endlessItems(app, userId, subject, exam);
  const st = endlessState(app, userId, subject, exam);
  const sum: EndlessSummary = { total: items.length, todo: 0, wrong: 0, guessed: 0, peeked: 0 };
  for (const it of items) {
    const x = st.get(app.resolve(it.itemId));
    if (!x) sum.todo++; else if (!x.lastOk) sum.wrong++; else if (x.peeked) sum.peeked++; else if (x.guessed) sum.guessed++;
  }
  return sum;
}

function dueCards(app: AppContext, userId: number, subject: string, exam: Exam): CardRow[] {
  const hid = hiddenIds(app, userId);   // 숨긴 문항은 복습에서 뺀다(일정은 남겨 두어 되돌리면 다시 나온다)
  return all<CardRow>(app.db, 'SELECT * FROM srs_cards WHERE user_id = ? AND subject = ? AND due <= ? ORDER BY due', userId, subject, now())
    .filter((c) => { const ref = app.content.data.items.get(c.item_id); return ref && ref.exam === exam && !hid.has(app.resolve(c.item_id)); });
}

/** 홈 요약: 과목 · 시험별 오늘 복습 수 · 마지막 풀이 시각, 최근 풀이 5개 */
export function homeSummary(app: AppContext, userId: number): HomeSummary {
  const due = new Map<string, HomeSummary['due'][number]>();
  const hid = hiddenIds(app, userId);
  for (const c of all<{ item_id: string; subject: string }>(app.db, 'SELECT item_id, subject FROM srs_cards WHERE user_id = ? AND due <= ?', userId, now())) {
    const ref = app.content.data.items.get(c.item_id);
    if (!ref || hid.has(app.resolve(c.item_id))) continue;
    const k = c.subject + '\0' + ref.exam;
    const x = due.get(k) ?? { subject: c.subject, exam: ref.exam, due: 0 };
    x.due++; due.set(k, x);
  }
  const last = all<{ subject: string; exam: Exam; at: number }>(app.db,
    'SELECT subject, exam, MAX(finished_at) AS at FROM quiz_sessions WHERE user_id = ? GROUP BY subject, exam', userId);
  const recent = all<{ kind: SessionKind; subject: string; exam: Exam; set_path: string | null; score: number; total: number; finished_at: number }>(app.db,
    'SELECT kind, subject, exam, set_path, score, total, finished_at FROM quiz_sessions WHERE user_id = ? ORDER BY finished_at DESC, id DESC LIMIT 5', userId)
    .map((r) => ({
      kind: r.kind, subject: r.subject, exam: r.exam, setPath: r.set_path,
      title: r.set_path ? app.content.data.sets.get(r.set_path)?.summary.title ?? null : null,
      score: r.score, total: r.total, finishedAt: r.finished_at,
    }));
  return { due: [...due.values()], last, recent };
}

/** 세트별 풀이 기록: kind='set' · counted=1 만. 최근 = 마지막으로 끝낸 풀이, 최고 = 정답률이 가장 높은 풀이 */
export function setStats(app: AppContext, userId: number, subject?: string): SetStat[] {
  const rows = all<{ set_path: string; subject: string; exam: Exam; score: number; total: number; finished_at: number }>(app.db,
    `SELECT set_path, subject, exam, score, total, finished_at FROM quiz_sessions
     WHERE user_id = ? AND kind = 'set' AND counted = 1 AND set_path IS NOT NULL${subject ? ' AND subject = ?' : ''} ORDER BY finished_at, id`,
    ...(subject ? [userId, subject] : [userId]));
  const by = new Map<string, SetStat>();
  for (const r of rows) {
    const x = by.get(r.set_path);
    const ratio = r.total ? r.score / r.total : 0;
    if (!x) { by.set(r.set_path, { setPath: r.set_path, subject: r.subject, exam: r.exam, count: 1, lastAt: r.finished_at, lastScore: r.score, lastTotal: r.total, bestScore: r.score, bestTotal: r.total }); continue; }
    x.count++; x.lastAt = r.finished_at; x.lastScore = r.score; x.lastTotal = r.total;
    if (ratio > (x.bestTotal ? x.bestScore / x.bestTotal : 0)) { x.bestScore = r.score; x.bestTotal = r.total; }
  }
  return [...by.values()];
}

/** 리더보드 순서(푼 문제 수 → 정답률 → 먼저 가입). solvedIds 는 순위 안내(rankInfo)용.
 *  보고 맞힌 답: 푼 문제 수 · 풀이 수에는 들어가고, 맞힌 수(정답률)에서는 빠진다(열공 점수와 같게) */
function leaderboardRows(app: AppContext) {
  const rows = all<{ user_id: number; item_id: string; correct: number; guessed: number }>(app.db,
    `SELECT a.user_id, a.item_id, a.correct, a.guessed FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
     JOIN users u ON u.id = a.user_id WHERE s.counted = 1 AND a.scored = 1 AND u.status = 'active'`);
  const by = new Map<number, { solved: Set<string>; attempts: number; correct: number }>();
  for (const r of rows) {
    const x = by.get(r.user_id) ?? { solved: new Set<string>(), attempts: 0, correct: 0 };
    x.solved.add(app.resolve(r.item_id)); x.attempts++; if (r.correct && r.guessed !== PEEKED) x.correct++;
    by.set(r.user_id, x);
  }
  const users = new Map(all<{ id: number; nickname: string; created_at: number }>(app.db, 'SELECT id, nickname, created_at FROM users').map((u) => [u.id, u]));
  return [...by.entries()].map(([id, x]) => ({
    userId: id, solvedIds: x.solved,
    row: { nickname: users.get(id)!.nickname, solved: x.solved.size, attempts: x.attempts, correct: x.correct, accuracy: x.attempts ? x.correct / x.attempts : 0 } as LeaderboardRow,
    _c: users.get(id)!.created_at,
  })).sort((a, b) => b.row.solved - a.row.solved || b.row.accuracy - a.row.accuracy || a._c - b._c);
}

export function leaderboard(app: AppContext): LeaderboardRow[] {
  return leaderboardRows(app).map((x) => x.row);
}

/** 풀이 화면 순위 안내: 내 순위 · 바로 앞 · 뒤, 그리고 보낸 문항 중 아직 안 푼(세면 푼 문제 수가 느는) 문항 */
export function rankInfo(app: AppContext, userId: number, itemIds: string[]): RankInfo {
  const list = leaderboardRows(app);
  const at = (i: number): RankNeighbor | null => i >= 0 && i < list.length ? { rank: i + 1, nickname: list[i].row.nickname, solved: list[i].row.solved } : null;
  const i = list.findIndex((x) => x.userId === userId);
  const solved = i >= 0 ? list[i].solvedIds : new Set<string>();
  const seen = new Set<string>();
  const newItemIds = itemIds.filter((id) => { const r = app.resolve(id); if (solved.has(r) || seen.has(r)) return false; seen.add(r); return true; });
  return { total: list.length, me: i >= 0 ? at(i) : null, ahead: i >= 0 ? at(i - 1) : at(list.length - 1), behind: i >= 0 ? at(i + 1) : null, newItemIds };
}

export function recordRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  // ── 콘텐츠 ──
  r.get('/content/manifest', (c) => {
    requireUser(c);
    const app = c.get('app');
    const json = JSON.stringify({ ...app.content.manifest(app.nicknames()), appVersion: app.appVersion });
    return withEtag(c, json, () => c.body(json, 200, { 'content-type': 'application/json' }));
  });
  r.get('/content/set', (c) => {
    requireUser(c);
    const app = c.get('app');
    const d = app.content.setDetail(c.req.query('path') || '', app.nicknames());
    if (!d) fail(404, '세트를 찾을 수 없습니다.');
    return c.json({ ...d, items: d.items.map((q) => app.withStats(publicItem(q))) });
  });
  r.get('/content/terms', (c) => { requireUser(c); return c.json(c.get('app').content.terms(c.req.query('subject') || undefined, c.req.query('exam') || undefined)); });
  r.get('/content/raw', (c) => {
    requireUser(c);
    const app = c.get('app');
    const p = c.req.query('path') || '';
    if (!app.content.rawAllowed(p)) fail(404, '파일을 찾을 수 없습니다.');
    return c.body(app.content.readRaw(p), 200, { 'content-type': 'text/javascript; charset=utf-8' });
  });

  // ── 세션 ──
  r.post('/sessions', async (c) => {
    const u = requireUser(c);
    const b = await body(c);
    const kind = b.kind as SessionKind;
    if (!KINDS_S.includes(kind)) fail(400, 'kind 는 set · review · partial · endless');
    if (!Array.isArray(b.answers)) fail(400, 'answers 는 배열이어야 합니다.');
    if (b.answers.length > 2000) fail(400, '답이 너무 많습니다.');
    const s: SessionSubmit = {
      clientSessionId: str(b.clientSessionId, 'clientSessionId', { max: 100 }), kind, subject: str(b.subject, 'subject'), exam: examOf(b.exam),
      setPath: typeof b.setPath === 'string' ? b.setPath : undefined, reviewBatchId: b.reviewBatchId != null ? int(b.reviewBatchId, 'reviewBatchId') : undefined,
      startedAt: Number(b.startedAt) || now(), finishedAt: Number(b.finishedAt) || now(), answers: b.answers as SessionSubmit['answers'],
    };
    return c.json(submitSession(c.get('app'), u.id, s));
  });

  // ── 끝없이 풀기 ──
  r.get('/endless/pool', (c) => {
    const u = requireUser(c);
    return c.json(endlessPool(c.get('app'), u.id, str(c.req.query('subject'), 'subject').normalize('NFC'), examOf(c.req.query('exam'))));
  });
  r.get('/endless/summary', (c) => {
    const u = requireUser(c);
    return c.json(endlessSummary(c.get('app'), u.id, str(c.req.query('subject'), 'subject').normalize('NFC'), examOf(c.req.query('exam'))));
  });

  // ── 오답 분석 · 📌 ──
  r.get('/me/analysis', (c) => {
    const u = requireUser(c);
    return c.json(analysis(c.get('app'), u.id, str(c.req.query('subject'), 'subject'), examOf(c.req.query('exam'))));
  });
  r.get('/me/pins', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const subject = c.req.query('subject');
    const rows = subject
      ? all<{ item_id: string }>(app.db, 'SELECT item_id FROM pinned_items WHERE user_id = ? AND subject = ? ORDER BY created_at', u.id, subject)
      : all<{ item_id: string }>(app.db, 'SELECT item_id FROM pinned_items WHERE user_id = ? ORDER BY created_at', u.id);
    return c.json(rows.map((x) => app.resolve(x.item_id)));
  });
  r.put('/me/pins', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    const subject = str(b.subject, 'subject');
    if (!Array.isArray(b.itemIds)) fail(400, 'itemIds 는 배열이어야 합니다.');
    const ids = (b.itemIds as unknown[]).filter((x): x is string => typeof x === 'string');
    tx(app.db, () => {
      for (const id of ids) {
        if (b.on) run(app.db, 'INSERT OR IGNORE INTO pinned_items (user_id, item_id, subject, created_at) VALUES (?, ?, ?, ?)', u.id, app.resolve(id), subject, now());
        else for (const src of app.sourcesOf(id)) run(app.db, 'DELETE FROM pinned_items WHERE user_id = ? AND item_id = ?', u.id, src);
      }
    });
    return c.json({ ok: true });
  });
  r.post('/me/analysis/reset', async (c) => {
    const u = requireUser(c);
    const b = await body(c);
    run(c.get('app').db, `INSERT INTO analysis_resets (user_id, subject, exam, reset_at) VALUES (?, ?, ?, ?)
      ON CONFLICT (user_id, subject, exam) DO UPDATE SET reset_at = excluded.reset_at`, u.id, str(b.subject, 'subject'), examOf(b.exam), now());
    return c.json({ ok: true });
  });

  // ── 과목 표시 설정 ──
  const prefs = (app: AppContext, userId: number): SubjectPref[] =>
    all<{ subject: string; hidden: number }>(app.db, 'SELECT subject, hidden FROM user_subject_prefs WHERE user_id = ? ORDER BY subject', userId)
      .map((p) => ({ subject: p.subject, hidden: !!p.hidden }));
  r.get('/me/subject-prefs', (c) => c.json(prefs(c.get('app'), requireUser(c).id)));
  r.put('/me/subject-prefs', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    if (!Array.isArray(b.subjects)) fail(400, 'subjects 는 배열이어야 합니다.');
    tx(app.db, () => {
      for (const p of b.subjects as SubjectPref[]) {
        if (!p || typeof p.subject !== 'string') continue;
        run(app.db, `INSERT INTO user_subject_prefs (user_id, subject, hidden, updated_at) VALUES (?, ?, ?, ?)
          ON CONFLICT (user_id, subject) DO UPDATE SET hidden = excluded.hidden, updated_at = excluded.updated_at`, u.id, p.subject.normalize('NFC'), !!p.hidden, now());
      }
    });
    return c.json(prefs(app, u.id));
  });

  // ── 복습 ──
  r.get('/review/summary', (c) => {
    const u = requireUser(c);
    const subject = str(c.req.query('subject'), 'subject'), exam = examOf(c.req.query('exam'));
    return c.json({ subject, exam, due: dueCards(c.get('app'), u.id, subject, exam).length });
  });
  r.get('/me/home', (c) => c.json(homeSummary(c.get('app'), requireUser(c).id)));
  r.get('/me/set-stats', (c) => c.json(setStats(c.get('app'), requireUser(c).id, c.req.query('subject') || undefined)));
  r.post('/review/batches', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const b = await body(c);
    const subject = str(b.subject, 'subject'), exam = examOf(b.exam);
    // limit 없음 = 전부. 오래 밀린 것부터 고른 만큼만 목록으로 만들고, 그 목록을 다 풀면 완료
    if (b.limit != null && !(REVIEW_COUNTS as readonly unknown[]).includes(b.limit)) fail(400, `limit 은 ${REVIEW_COUNTS.join(' · ')} 중 하나(전부면 비움)`);
    const all_ = dueCards(app, u.id, subject, exam), due = all_.length;
    const cards = b.limit != null ? all_.slice(0, b.limit as number) : all_;
    if (!cards.length) return c.json({ batchId: 0, subject, exam, due, items: [] } satisfies ReviewBatch);   // 복습할 문항 없음 = 빈 목록
    const ids = cards.map((x) => x.item_id);
    const id = run(app.db, 'INSERT INTO review_batches (user_id, subject, exam, item_ids, created_at) VALUES (?, ?, ?, ?, ?)', u.id, subject, exam, JSON.stringify(ids), now()).id;
    const out: ReviewBatch = {
      batchId: id, subject, exam, due,
      items: ids.map((iid) => ({ ...app.withStats(publicItem(app.content.item(iid)!)), setPath: app.content.data.items.get(iid)!.setPath })),
    };
    return c.json(out);
  });

  // ── 풀던 세트 ──
  r.route('/', progressRoutes());

  // ── 리더보드 ──
  r.get('/leaderboard', (c) => { requireUser(c); return c.json(leaderboard(c.get('app'))); });
  r.post('/me/rank', async (c) => {
    const u = requireUser(c);
    const b = await body(c);
    const ids = Array.isArray(b.itemIds) ? b.itemIds.filter((x): x is string => typeof x === 'string').slice(0, 2000) : [];
    return c.json(rankInfo(c.get('app'), u.id, ids));
  });

  return r;
}
