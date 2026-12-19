// 지금 공부 중(접속 신호, 메모리에만) · 오늘 푼 사람 · 이번 주 열공 점수
import { Hono } from 'hono';
import { ENDLESS_STREAK_MIN, EXAMS, type Exam, type LivePresence, type LiveSummary, type LiveToday, type WeeklyRow } from '@quiz/core';
import type { AppContext } from './context.ts';
import { all } from './db.ts';
import { requireUser, type Env } from './auth.ts';
import { battleHub } from './battle.ts';
import { body, fail, now } from './util.ts';

/** 신호가 이보다 오래 없으면 '지금 공부 중'에서 뺀다 (화면은 30초마다 보냄) */
export const PRESENCE_TTL = 90_000;
const DAY = 86_400_000;
const KST = 9 * 3_600_000;
/** 연속 공부 하루당 점수 */
export const STREAK_POINTS = 10;

interface Presence { subject: string; exam: Exam; setPath: string | null; since: number; seen: number }
const stores = new WeakMap<AppContext, Map<number, Presence>>();
function storeOf(app: AppContext): Map<number, Presence> {
  let m = stores.get(app);
  if (!m) stores.set(app, m = new Map());
  return m;
}
function alive(app: AppContext, t = now()): Map<number, Presence> {
  const m = storeOf(app);
  for (const [id, p] of m) if (t - p.seen > PRESENCE_TTL) m.delete(id);
  return m;
}

/** 한국 시간 날짜 번호 (1970-01-01 = 0) */
export const kstDay = (t: number) => Math.floor((t + KST) / DAY);
/** 한국 시간 날짜 번호의 0시 (밀리초) */
export const dayStart = (d: number) => d * DAY - KST;
/** 이번 주 월요일 0시(한국 시간)의 날짜 번호. 1970-01-01 은 목요일 */
export const weekStartDay = (t: number) => { const d = kstDay(t); return d - (d + 3) % 7; };

export function ping(app: AppContext, userId: number, b: Record<string, unknown>, t = now()): void {
  let p: Omit<Presence, 'since' | 'seen'>;
  if (typeof b.setPath === 'string') {
    const s = app.content.data.sets.get(b.setPath.normalize('NFC'));
    if (!s) fail(404, '세트를 찾을 수 없습니다.');
    p = { subject: s.summary.subject, exam: s.summary.exam, setPath: s.summary.path };
  } else {
    if (typeof b.subject !== 'string' || !EXAMS.includes(b.exam as Exam)) fail(400, 'setPath 또는 subject · exam 이 필요합니다.');
    p = { subject: (b.subject as string).normalize('NFC'), exam: b.exam as Exam, setPath: null };
  }
  const m = storeOf(app), old = m.get(userId);
  const same = old && t - old.seen <= PRESENCE_TTL && old.setPath === p.setPath && old.subject === p.subject && old.exam === p.exam;
  m.set(userId, { ...p, since: same ? old.since : t, seen: t });
}
export function leave(app: AppContext, userId: number): void { storeOf(app).delete(userId); }

export function liveSummary(app: AppContext, me: number, t = now()): LiveSummary {
  const users = new Map(all<{ id: number; nickname: string; created_at: number }>(app.db, "SELECT id, nickname, created_at FROM users WHERE status = 'active'").map((u) => [u.id, u]));
  const pres = alive(app, t);
  const nowList: LivePresence[] = [];
  // 대결 방에 있는 사람은 '대결 중'으로 (풀이 화면 신호보다 먼저). 대결로 푼 문항은 아래 열공 점수에 들어가지 않는다
  const hub = battleHub(app);
  const duel = hub.presence();
  for (const [id, b] of duel) {
    const u = users.get(id);
    if (u && id !== me) nowList.push({ nickname: u.nickname, subject: b.subject, exam: b.exam, setPath: null, since: b.since, battle: b.battle });
  }
  for (const [id, p] of pres) {
    const u = users.get(id);
    if (u && id !== me && !duel.has(id)) nowList.push({ nickname: u.nickname, subject: p.subject, exam: p.exam, setPath: p.setPath, since: p.since });
  }
  nowList.sort((a, b) => a.since - b.since);

  const today = kstDay(t), wk = weekStartDay(t);
  // 연속 일수를 세려고 넉넉히 60일 치 끝까지 푼 세션을 본다
  const sessions = all<{ id: number; user_id: number; kind: string; subject: string; exam: Exam; finished_at: number }>(app.db,
    'SELECT id, user_id, kind, subject, exam, finished_at FROM quiz_sessions WHERE counted = 1 AND finished_at >= ?', dayStart(today - 60));
  // 세션별 점수로 센 답 수(n) · 그중 맞힌 수(c). 보고 맞힌 답(guessed = 2)은 문항 수만 세고 정답 몫에서 뺀다
  const answers = new Map<number, { n: number; c: number }>();
  for (const r of all<{ session_id: number; n: number; c: number }>(app.db,
    `SELECT a.session_id, SUM(a.scored) AS n, SUM(a.correct * a.scored * (a.guessed <> 2)) AS c FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
     WHERE s.counted = 1 AND s.finished_at >= ? GROUP BY a.session_id`, dayStart(Math.min(wk, today))))
    answers.set(r.session_id, { n: r.n ?? 0, c: r.c ?? 0 });
  // 끝없이 풀기는 그날 푼 답 수(점수로 안 센 반복 포함)가 ENDLESS_STREAK_MIN 이상이면 연속 공부 일수로 인정
  const endlessN = new Map<number, number>();
  for (const r of all<{ session_id: number; n: number }>(app.db,
    `SELECT a.session_id, COUNT(*) AS n FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
     WHERE s.counted = 1 AND s.kind = 'endless' AND s.finished_at >= ? GROUP BY a.session_id`, dayStart(today - 60)))
    endlessN.set(r.session_id, r.n);
  const endlessDays = new Map<string, number>();

  const setDays = new Map<number, Set<number>>();
  const week = new Map<number, { items: number; correct: number }>();
  const todayBy = new Map<string, LiveToday & { uid: number }>();
  for (const s of sessions) {
    if (!users.has(s.user_id)) continue;
    const d = kstDay(s.finished_at);
    const addDay = () => { let x = setDays.get(s.user_id); if (!x) setDays.set(s.user_id, x = new Set()); x.add(d); };
    if (s.kind === 'set') addDay();
    else if (s.kind === 'endless') {
      const k = `${s.user_id}\0${d}`, n = (endlessDays.get(k) ?? 0) + (endlessN.get(s.id) ?? 0);
      endlessDays.set(k, n);
      if (n >= ENDLESS_STREAK_MIN) addDay();
    }
    const a = answers.get(s.id);
    if (d >= wk && a) { const w = week.get(s.user_id) ?? { items: 0, correct: 0 }; w.items += a.n; w.correct += a.c; week.set(s.user_id, w); }
    if (d === today && s.user_id !== me) {
      const k = `${s.user_id}\0${s.subject}\0${s.exam}`;
      const x = todayBy.get(k) ?? { uid: s.user_id, nickname: users.get(s.user_id)!.nickname, subject: s.subject, exam: s.exam, at: 0, items: 0 };
      x.at = Math.max(x.at, s.finished_at); x.items += a?.n ?? 0;
      todayBy.set(k, x);
    }
  }

  const rows: (WeeklyRow & { _c: number })[] = [];
  for (const [id, u] of users) {
    const days = setDays.get(id) ?? new Set<number>();
    // 오늘 아직 안 풀었으면 어제까지 이어진 것도 연속으로 본다
    let d = days.has(today) ? today : today - 1, streak = 0, inWeek = 0;
    while (days.has(d)) { streak++; if (d >= wk) inWeek++; d--; }
    const w = week.get(id) ?? { items: 0, correct: 0 };
    const score = w.items + w.correct + STREAK_POINTS * inWeek;
    if (score <= 0 && id !== me) continue;
    rows.push({ nickname: u.nickname, score, items: w.items, correct: w.correct, streak, online: pres.has(id), me: id === me, _c: u.created_at });
  }
  rows.sort((a, b) => b.score - a.score || b.items - a.items || a._c - b._c);

  return {
    now: nowList,
    today: [...todayBy.values()].filter((x) => !nowList.some((p) => p.nickname === x.nickname && p.subject === x.subject && p.exam === x.exam))
      .sort((a, b) => b.at - a.at).map(({ uid: _u, ...x }) => x),
    week: rows.map(({ _c, ...r }) => r),
    weekStart: dayStart(wk),
    battles: hub.liveRooms(),
  };
}

export function liveRoutes(): Hono<Env> {
  const r = new Hono<Env>();
  r.get('/live', (c) => c.json(liveSummary(c.get('app'), requireUser(c).id)));
  r.post('/live/ping', async (c) => { const u = requireUser(c); ping(c.get('app'), u.id, await body(c)); return c.json({ ok: true }); });
  r.post('/live/leave', (c) => { leave(c.get('app'), requireUser(c).id); return c.json({ ok: true }); });
  return r;
}
