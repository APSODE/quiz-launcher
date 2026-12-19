import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync } from 'node:fs';
import { makeTestApp, memberClient, answersFor } from './helpers.ts';
import { all } from '../src/db.ts';
import { kstDay, weekStartDay } from '../src/live.ts';
import { endlessUnitOf, ENDLESS_FULL_UNIT } from '@quiz/core';

let t: Awaited<ReturnType<typeof makeTestApp>>;
beforeAll(async () => { t = await makeTestApp(); }, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

const DAY = 86_400_000;
let cs = 0;
const cid = () => 'en-' + ++cs;

/** 한 과목 · 시험에서 서술형이 아닌 문항이 가장 많은 곳 (문항은 서버 쪽 원본: 정답 포함) */
function pool() {
  const by = new Map<string, { subject: string; exam: string; items: any[] }>();
  for (const s of t.ctx.content.data.sets.values()) {
    if (s.summary.kind === '단어집') continue;
    const k = s.summary.subject + '|' + s.summary.exam;
    const x = by.get(k) ?? { subject: s.summary.subject, exam: s.summary.exam, items: [] };
    x.items.push(...s.items.filter((i) => i.type !== 'essay'));
    by.set(k, x);
  }
  return [...by.values()].sort((a, b) => b.items.length - a.items.length)[0];
}
const send = (c: any, p: ReturnType<typeof pool>, items: any[], at: number, wrongEvery = 0, extra: Record<string, unknown> = {}) =>
  c.post('/sessions', { clientSessionId: cid(), kind: 'endless', subject: p.subject, exam: p.exam, startedAt: at - 1000, finishedAt: at, answers: answersFor(items, wrongEvery), ...extra });
const weekRow = async (c: any, nick: string) => ((await c.get('/live')).json.week as any[]).find((x) => x.nickname === nick);
const lbRow = async (c: any, nick: string) => ((await c.get('/leaderboard')).json as any[]).find((x) => x.nickname === nick);

describe('끝없이 풀기', () => {
  it('묶음 저장 · 다른 과목 문항은 버림 · 범위 조회', async () => {
    const a = await memberClient(t, 'enda', '끝없이에이');
    const p = pool();
    expect(p.items.length).toBeGreaterThanOrEqual(25);
    const other = [...t.ctx.content.data.sets.values()].find((s) => s.summary.subject !== p.subject && s.items.some((i) => i.type !== 'essay'))!;
    const foreign = other.items.find((i) => i.type !== 'essay')!;
    const r = await a.post('/sessions', {
      clientSessionId: cid(), kind: 'endless', subject: p.subject, exam: p.exam, startedAt: Date.now() - 1000, finishedAt: Date.now(),
      answers: [...answersFor(p.items.slice(0, 10), 3), ...answersFor([foreign])],
    });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ counted: true, total: 10, scored: 10, duplicate: false });
    expect(r.json.scoredCorrect).toBe(r.json.score);
    expect(r.json.results.map((x: any) => x.itemId)).toEqual(p.items.slice(0, 10).map((i) => i.itemId));
    // 범위 조회: 서술형 없음 · 장 붙음 · 내 기록
    const pr = await a.get('/endless/pool?' + new URLSearchParams({ subject: p.subject, exam: p.exam }));
    expect(pr.status).toBe(200);
    expect(pr.json.items.length).toBe(p.items.length);
    expect(pr.json.items.every((i: any) => i.type !== 'essay' && typeof i.unit === 'string' && typeof i.setPath === 'string')).toBe(true);
    expect(pr.json.state.length).toBe(10);
    const wrongIds = new Set(p.items.slice(0, 10).filter((_, i) => i % 3 === 0).map((i) => i.itemId));
    for (const st of pr.json.state) expect(st).toMatchObject({ n: 1, lastOk: !wrongIds.has(st.itemId) });
    const sm = (await a.get('/endless/summary?' + new URLSearchParams({ subject: p.subject, exam: p.exam }))).json;
    expect(sm).toEqual({ total: p.items.length, todo: p.items.length - 10, wrong: wrongIds.size, guessed: 0, peeked: 0 });
  });

  it('범위 응답의 문항마다 분류(kind) · 장(모의고사 · 기출 전 범위 묶음)', async () => {
    const a = await memberClient(t, 'endk', '끝없이분류');
    // 분류가 둘 이상이고 장 없는 모의고사 · 기출이 있는 과목 · 시험
    const by = new Map<string, Set<string>>();
    let target: { subject: string; exam: string } | null = null;
    for (const s of t.ctx.content.data.sets.values()) {
      const sm = s.summary; if (sm.kind === '단어집' || !s.items.some((i) => i.type !== 'essay')) continue;
      const k = sm.subject + '|' + sm.exam; const ks = by.get(k) ?? new Set(); ks.add(sm.kind); by.set(k, ks);
    }
    for (const s of t.ctx.content.data.sets.values()) {
      const sm = s.summary;
      if ((by.get(sm.subject + '|' + sm.exam)?.size ?? 0) > 1 && endlessUnitOf(sm.kind, sm.unit) === ENDLESS_FULL_UNIT && s.items.some((i) => i.type !== 'essay')) { target = { subject: sm.subject, exam: sm.exam }; break; }
    }
    expect(target).not.toBeNull();
    const pr = await a.get('/endless/pool?' + new URLSearchParams(target!));
    expect(pr.status).toBe(200);
    const sets = t.ctx.content.data.sets;
    const kinds = new Set<string>();
    for (const it of pr.json.items) {
      const sm = [...sets.values()].find((s) => s.summary.path === it.setPath)!.summary;
      expect(it.kind).toBe(sm.kind);
      expect(it.unit).toBe(endlessUnitOf(sm.kind, sm.unit));
      kinds.add(it.kind);
    }
    expect(kinds.size).toBeGreaterThan(1);
    expect(pr.json.items.some((i: any) => i.unit === ENDLESS_FULL_UNIT)).toBe(true);
    expect(pr.json.items.some((i: any) => i.unit === '기타' && (i.kind === '모의고사' || i.kind === '기출'))).toBe(false);
  });

  it('같은 문항은 하루(한국 시간)에 한 번만 점수 · 리더보드 · 복습에 센다', async () => {
    const b = await memberClient(t, 'endb', '끝없이비');
    const uid = (all<{ id: number }>(t.ctx.db, "SELECT id FROM users WHERE username = 'endb'"))[0].id;
    const p = pool();
    const ten = p.items.slice(0, 10);
    const now = Date.now();
    const r1 = await send(b, p, ten, now);
    expect(r1.json).toMatchObject({ counted: true, scored: 10, scoredCorrect: 10 });
    const w1 = await weekRow(b, '끝없이비'), l1 = await lbRow(b, '끝없이비');
    expect(w1).toMatchObject({ items: 10, correct: 10 });
    expect(l1).toMatchObject({ solved: 10, attempts: 10, correct: 10 });
    const reps1 = all<{ reps: number }>(t.ctx.db, 'SELECT reps FROM srs_cards WHERE user_id = ?', uid).map((x) => x.reps);
    expect(reps1.length).toBe(10);

    // 같은 날 같은 10문항 + 새 5문항 (반은 틀림) → 새 5문항만 센다
    const mixed = [...p.items.slice(5, 10), ...p.items.slice(10, 15)];
    const r2 = await send(b, p, mixed, now + 1);
    expect(r2.json).toMatchObject({ counted: true, total: 10, scored: 5 });
    const w2 = await weekRow(b, '끝없이비'), l2 = await lbRow(b, '끝없이비');
    expect(w2.items).toBe(15);
    expect(l2).toMatchObject({ solved: 15, attempts: 15 });
    // 복습 일정: 다시 푼 5문항은 그대로
    const cards = new Map(all<{ item_id: string; reps: number }>(t.ctx.db, 'SELECT item_id, reps FROM srs_cards WHERE user_id = ?', uid).map((x) => [x.item_id, x.reps]));
    expect(cards.size).toBe(15);
    for (const it of p.items.slice(5, 10)) expect(cards.get(it.itemId)).toBe(1);
    // 오답 분석에는 모든 답이 들어간다
    const an = (await b.get('/me/analysis?' + new URLSearchParams({ subject: p.subject, exam: p.exam }))).json;
    expect(an.items.find((x: any) => x.itemId === p.items[5].itemId).n).toBe(2);

    // 세트 · 복습 등 다른 풀이로 오늘 이미 센 문항도 끝없이 풀기에서는 다시 안 센다
    const set = [...t.ctx.content.data.sets.values()].find((s) => s.summary.subject === p.subject && s.summary.exam === p.exam && s.items.length > 0 && s.items.every((i) => i.type !== 'essay'))!;
    const rs = await b.post('/sessions', { clientSessionId: cid(), kind: 'set', subject: p.subject, exam: p.exam, setPath: set.summary.path, startedAt: now, finishedAt: now + 2, answers: answersFor(set.items) });
    expect(rs.json.counted).toBe(true);
    const r3 = await send(b, p, set.items.slice(0, 3), now + 3);
    expect(r3.json.scored).toBe(0);
  });

  it('어제 센 문항은 오늘 다시 센다', async () => {
    const c = await memberClient(t, 'endc', '끝없이씨');
    const p = pool();
    const ten = p.items.slice(0, 10);
    const now = Date.now();
    expect((await send(c, p, ten, now - DAY)).json.scored).toBe(10);
    expect((await send(c, p, ten, now)).json.scored).toBe(10);
    expect(await lbRow(c, '끝없이씨')).toMatchObject({ solved: 10, attempts: 20 });
  });

  it('연속 공부 일수: 그날 끝없이 풀기 10문제 이상(반복 포함)이면 인정', async () => {
    const d = await memberClient(t, 'endd', '끝없이디');
    const p = pool();
    const now = Date.now();
    await send(d, p, p.items.slice(0, 10), now - 2 * DAY);   // 그저께 10문제
    await send(d, p, p.items.slice(0, 9), now - DAY);         // 어제 9문제 → 끊김
    await send(d, p, p.items.slice(0, 6), now - 10);           // 오늘 6문제
    expect((await weekRow(d, '끝없이디')).streak).toBe(0);
    await send(d, p, p.items.slice(0, 4), now - 5);            // 오늘 같은 문항 4개 더(점수는 안 셈) → 오늘 10문제
    const w = await weekRow(d, '끝없이디');
    expect(w.streak).toBe(1);
    const wk = weekStartDay(now), inWk = (at: number) => kstDay(at) >= wk ? 1 : 0;
    expect(w.items).toBe(6 + 9 * inWk(now - DAY) + 10 * inWk(now - 2 * DAY));   // 오늘 반복한 4문제는 점수에 안 들어감
    // 어제 1문제 더 → 어제도 10문제 → 사흘 연속
    await send(d, p, p.items.slice(20, 21), now - DAY + 1);
    expect((await weekRow(d, '끝없이디')).streak).toBe(3);
  });
});
