import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { EXAM_LIMITS, itemPrint, newCardState, reviewCard } from '@quiz/core';
import { makeTestApp, memberClient, answersFor } from './helpers.ts';
import { all, get, openDb, run } from '../src/db.ts';
import { SERVER_ROOT } from '../src/config.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
beforeAll(async () => { t = await makeTestApp(); }, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

type C = Awaited<ReturnType<typeof memberClient>>;
const setsWith = (n: number) => [...t.ctx.content.data.sets.values()].filter((x) => x.items.length >= n && x.items.every((i) => i.type !== 'essay'));
const prog = (set: any, runId: string, n: number, savedAt: number, extra: object = {}) => ({
  setPath: set.summary.path, runId, startedAt: savedAt - 1000, savedAt,
  answers: answersFor(set.items.slice(0, n)).map((a: any, i: number) => ({ ...a, print: itemPrint(set.items[i]) })), ...extra,
});
const load = async (c: C, set: any) => (await c.get('/me/progress/set?path=' + encodeURIComponent(set.summary.path))).json;
const submit = (c: C, set: any, clientSessionId: string, answers: any[]) => c.post('/sessions', {
  clientSessionId, kind: 'set', subject: set.summary.subject, exam: set.summary.exam, setPath: set.summary.path, startedAt: Date.now() - 1000, finishedAt: Date.now(), answers,
});
const uid = (name: string) => get<{ id: number }>(t.ctx.db, 'SELECT id FROM users WHERE username = ?', name)!.id;

describe('이어서 풀기', () => {
  it('저장 → 목록 · 불러오기, 사용자끼리 섞이지 않는다', async () => {
    const a = await memberClient(t, 'pr_a', '진행에이'), b = await memberClient(t, 'pr_b', '진행비');
    const set = setsWith(4)[0], at = Date.now();
    expect((await a.raw('PUT', '/me/progress/set', prog(set, 'r1', 2, at))).json).toEqual({ saved: true, savedAt: at, conflict: false });
    const got = await load(a, set);
    expect(got.progress.answers).toHaveLength(2);
    expect(got.progress.answers[0].raw).toEqual(answersFor(set.items)[0].raw);
    expect((await a.get('/me/progress')).json).toMatchObject([{ setPath: set.summary.path, answered: 2, total: set.items.length, examMode: false }]);
    expect((await b.get('/me/progress')).json).toEqual([]);
    expect(await load(b, set)).toEqual({ progress: null, cleared: null });
    // 남의 기록은 지울 수 없다
    await b.post('/me/progress/clear', { setPath: set.summary.path, runId: 'r1', savedAt: at + 5 });
    expect((await load(a, set)).progress.runId).toBe('r1');
    // 풀던 기록만으로는 리더보드 · 복습에 들어가지 않는다
    expect(all(t.ctx.db, 'SELECT 1 FROM srs_cards WHERE user_id = ?', uid('pr_a'))).toHaveLength(0);
    expect((await a.get('/leaderboard')).json).toEqual([]);
  });

  it('더 최근 것만 남고, 끝낸 풀이는 늦은 저장으로 되살아나지 않는다', async () => {
    const c = await memberClient(t, 'pr_c', '진행씨');
    const set = setsWith(4)[0], at = Date.now();
    const put = (b: any) => c.raw('PUT', '/me/progress/set', b).then((r) => r.json);
    await put(prog(set, 'r1', 3, at));
    expect(await put(prog(set, 'r1', 1, at - 10))).toEqual({ saved: false, savedAt: at, conflict: false });
    expect((await load(c, set)).progress.answers).toHaveLength(3);
    expect((await submit(c, set, 'r1', answersFor(set.items))).json.counted).toBe(true);
    const done = await load(c, set);
    expect(done.progress).toBeNull();
    expect(done.cleared.runId).toBe('r1');
    expect((await put(prog(set, 'r1', 3, Date.now() + 5000))).saved).toBe(false);
    expect((await load(c, set)).progress).toBeNull();
    // 새 풀이는 저장되고, 뒤늦게 온 옛 세션 · 옛 풀이 지우기에 지워지지 않는다
    expect((await put(prog(set, 'r2', 1, Date.now() + 1000))).saved).toBe(true);
    await submit(c, set, 'r0', answersFor(set.items));
    await c.post('/me/progress/clear', { setPath: set.summary.path, runId: 'r1', savedAt: Date.now() + 9000 });
    expect((await load(c, set)).progress.runId).toBe('r2');
    await c.post('/me/progress/clear', { setPath: set.summary.path, runId: 'r2', savedAt: Date.now() + 9000 });
    expect(await load(c, set)).toMatchObject({ progress: null, cleared: { runId: 'r2' } });
  });

  it('다른 기기의 저장을 모르고 덮지 않고, 시계만 흐른 저장은 쓴 시간만 늘린다', async () => {
    const c = await memberClient(t, 'pr_f', '진행에프');
    const set = setsWith(4)[0], at = Date.now();
    const exam = (usedMs: number) => ({ limitMin: 50, usedMs, overOk: false, later: [], cur: null });
    const put = (b: any) => c.raw('PUT', '/me/progress/set', b).then((r) => r.json);
    await put(prog(set, 'r1', 1, at, { exam: exam(1000) }));
    await put(prog(set, 'r1', 3, at + 10, { exam: exam(5000), base: at }));                                            // PC
    expect(await put(prog(set, 'r1', 1, at, { exam: exam(9000), base: at }))).toMatchObject({ saved: false, conflict: true });       // 휴대폰 시계
    expect(await put(prog(set, 'r1', 2, at + 20, { exam: exam(9000), base: at }))).toMatchObject({ saved: false, conflict: true });  // 휴대폰 답
    expect(await put(prog(set, 'r1', 0, at + 10, { exam: exam(7000), base: at + 10 }))).toMatchObject({ saved: true });
    const p = (await load(c, set)).progress;
    expect([p.answers.length, p.exam.usedMs, p.savedAt]).toEqual([3, 7000, at + 10]);
  });

  it('계정을 바꾼 뒤 옛 화면이 보낸 저장은 받지 않는다', async () => {
    const c = await memberClient(t, 'pr_g', '진행지');
    const set = setsWith(4)[0];
    expect((await c.raw('PUT', '/me/progress/set', prog(set, 'r1', 1, Date.now(), { userId: uid('pr_a') }))).status).toBe(409);
    expect((await c.get('/me/progress')).json).toEqual([]);
    expect((await c.raw('PUT', '/me/progress/set', prog(set, 'r1', 1, Date.now(), { userId: uid('pr_g') }))).status).toBe(200);
  });

  it('세트가 바뀌면 그대로인 문항의 답만 센다', async () => {
    const c = await memberClient(t, 'pr_d', '진행디');
    const set = setsWith(4)[0], p: any = prog(set, 'r1', 3, Date.now());
    p.answers[0].print = 'changed';                                   // 같은 ID, 고쳐진 문항
    p.answers.push({ itemId: set.summary.path + '#gone', raw: true, print: 'x' });   // 빠진 문항
    await c.raw('PUT', '/me/progress/set', p);
    expect((await c.get('/me/progress')).json[0].answered).toBe(2);
    expect((await load(c, set)).progress.answers).toHaveLength(4);     // 몇 개가 바뀌었는지 알리려고 원본은 그대로
  });

  it('시험 모드 상태를 그대로 돌려주고, 형식이 틀리면 거절', async () => {
    const c = await memberClient(t, 'pr_e', '진행이');
    const set = setsWith(4)[0];
    const exam = { limitMin: EXAM_LIMITS[1], usedMs: 61000, overOk: false, later: [set.items[1].itemId], cur: set.items[2].itemId };
    await c.raw('PUT', '/me/progress/set', prog(set, 'x1', 1, Date.now(), { exam }));
    expect((await load(c, set)).progress.exam).toEqual(exam);
    expect((await c.get('/me/progress')).json[0].examMode).toBe(true);
    const bad = async (b: any) => (await c.raw('PUT', '/me/progress/set', { ...prog(set, 'x1', 1, Date.now() + 5), ...b })).status;
    expect(await bad({ answers: 'no' })).toBe(400);
    expect(await bad({ answers: [{ itemId: 'a', print: 'b', raw: { x: 1 } }] })).toBe(400);
    expect(await bad({ exam: { limitMin: -1 } })).toBe(400);
    expect(await bad({ setPath: '없는/세트.jsx' })).toBe(404);
  });
});

describe('복습 나눠 풀기', () => {
  it('오래 밀린 것부터 고른 만큼만, 그만큼만 끝내도 기록된다', async () => {
    const c = await memberClient(t, 'rv_a', '복습에이');
    const set = setsWith(12)[0], key = { subject: set.summary.subject, exam: set.summary.exam };
    await submit(c, set, 's1', answersFor(set.items));
    const u = uid('rv_a');
    set.items.forEach((q, i) => run(t.ctx.db, 'UPDATE srs_cards SET due = ? WHERE user_id = ? AND item_id = ?', 1000 - i, u, q.itemId));
    const total = all(t.ctx.db, 'SELECT 1 FROM srs_cards WHERE user_id = ?', u).length;
    const b = (await c.post('/review/batches', { ...key, limit: 10 })).json;
    expect(b.due).toBe(total);
    const oldest = all<{ item_id: string }>(t.ctx.db, 'SELECT item_id FROM srs_cards WHERE user_id = ? ORDER BY due LIMIT 10', u).map((x) => x.item_id);
    expect(b.items.map((x: any) => x.itemId)).toEqual(oldest);
    const r = (await c.post('/sessions', { clientSessionId: 's2', kind: 'review', ...key, reviewBatchId: b.batchId, startedAt: Date.now(), finishedAt: Date.now(), answers: answersFor(b.items) })).json;
    expect(r).toMatchObject({ counted: true, total: 10 });
    expect((await c.get(`/review/summary?subject=${encodeURIComponent(key.subject)}&exam=${encodeURIComponent(key.exam)}`)).json.due).toBe(total - 10);
    expect((await c.post('/review/batches', key)).json.items).toHaveLength(total - 10);   // 안 고르면 전부(옛 화면)
    for (const limit of [0, -5, 11, 1000, '10', 1.5]) expect((await c.post('/review/batches', { ...key, limit })).status).toBe(400);
  });
});

describe('찍었어요', () => {
  it('점수는 그대로, 복습 일정만 틀린 것처럼. 틀린 답의 표시는 버린다', async () => {
    const c = await memberClient(t, 'gs_a', '찍기에이');
    const set = setsWith(4)[0];
    const answers: any[] = answersFor(set.items);
    answers[1] = { ...answers[1], guess: true };
    answers[2] = { ...answersFor(set.items, 2)[2], guess: true };        // 틀린 답 + 표시
    answers[3] = { ...answers[3], guess: 'yes' };                        // 형식이 다른 표시는 무시
    const r = (await submit(c, set, 'g1', answers)).json;
    expect(r.results.slice(0, 4).map((x: any) => x.correct)).toEqual([true, true, false, true]);
    expect(r.score).toBe(set.items.length - 1);
    const u = uid('gs_a');
    expect(all<{ guessed: number }>(t.ctx.db, 'SELECT guessed FROM session_answers WHERE user_id = ? ORDER BY seq LIMIT 4', u).map((x) => x.guessed)).toEqual([0, 1, 0, 0]);
    const card = (i: number) => get<{ due: number; last_review: number }>(t.ctx.db, 'SELECT due, last_review FROM srs_cards WHERE user_id = ? AND item_id = ?', u, t.ctx.resolve(set.items[i].itemId))!;
    const at = card(0).last_review, dueIf = (ok: boolean) => reviewCard(newCardState(at), ok, at).due;
    expect([0, 1, 2, 3].map((i) => card(i).due)).toEqual([dueIf(true), dueIf(false), dueIf(false), dueIf(true)]);
    expect((await c.get('/leaderboard')).json.find((x: any) => x.nickname === '찍기에이')).toMatchObject({ correct: set.items.length - 1 });
  });
});

describe('마이그레이션 7 → 8', () => {
  it('옛 풀이 기록을 지키고 칼럼 · 표만 더한다', () => {
    const dir = mkdtempSync(join(SERVER_ROOT, '.data', 'test-mig8-'));
    try {
      const path = join(dir, 'q.db');
      let db = openDb(path);
      db.exec('DROP TABLE set_progress; ALTER TABLE session_answers DROP COLUMN guessed; PRAGMA user_version = 7;');
      run(db, "INSERT INTO session_answers (session_id, user_id, item_id, seq, raw_answer, correct) VALUES (1, 1, 'x#a', 0, 'true', 1)");
      db.close();
      db = openDb(path);
      expect(get(db, 'PRAGMA user_version')).toEqual({ user_version: 10 });
      expect(all(db, 'SELECT item_id, raw_answer, correct, guessed FROM session_answers')).toEqual([{ item_id: 'x#a', raw_answer: 'true', correct: 1, guessed: 0 }]);
      expect(all(db, 'SELECT * FROM set_progress')).toEqual([]);
      db.close();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
