import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { EXAM_LIMITS, itemPrint, newCardState, reviewCard } from '@quiz/core';
import { makeTestApp, memberClient, answersFor } from './helpers.ts';
import { all, get, openDb, run } from '../src/db.ts';
import { SERVER_ROOT } from '../src/config.ts';
import { battleMixData } from '../src/battle.ts';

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

describe('보고 풀었어요', () => {
  /** OX · 객관식 · 단답만 있는 세트(answersFor 가 맞게 답할 수 있는 것) */
  const plainSet = () => [...t.ctx.content.data.sets.values()].find((x) => x.items.length >= 6 && x.items.every((i) => i.type === 'ox' || i.type === 'choice' || i.type === 'short'))!;
  it('맞은 답만 2로 저장 · 세트 점수에는 들어감 · 복습은 틀림 · 열공 정답 몫 · 리더보드 정답률 · 첫 풀이 통계에서 빠짐', async () => {
    const c = await memberClient(t, 'pk_a', '보고에이');
    const set = plainSet(), n = set.items.length, key = { subject: set.summary.subject, exam: set.summary.exam };
    const answers: any[] = answersFor(set.items);
    answers[1] = { ...answers[1], peek: true };                            // 보고 맞힘
    answers[2] = { ...answersFor(set.items, 2)[2], peek: true };           // 틀린 답 + 표시 → 버림
    answers[3] = { ...answers[3], peek: true, guess: true };               // 둘 다 오면 봤음
    answers[4] = { ...answers[4], guess: true };                           // 찍었어요는 그대로 1
    answers[5] = { ...answers[5], peek: 'yes' };                           // 형식이 다른 표시는 무시
    const r = (await submit(c, set, 'pk1', answers)).json;
    expect(r.results.slice(0, 6).map((x: any) => x.correct)).toEqual([true, true, false, true, true, true]);
    expect(r.score).toBe(n - 1);                                           // 세트 점수: 보고 맞힌 것도 맞음
    expect(r.scoredCorrect).toBe(n - 3);                                   // 열공 정답 몫: 보고 맞힌 2개 뺌
    const u = uid('pk_a');
    expect(all<{ guessed: number }>(t.ctx.db, 'SELECT guessed FROM session_answers WHERE user_id = ? ORDER BY seq LIMIT 6', u).map((x) => x.guessed)).toEqual([0, 2, 0, 2, 1, 0]);
    // 복습 카드: 보고 맞힘 · 찍었어요 · 틀림은 모두 틀림 처리
    const card = (i: number) => get<{ due: number; last_review: number }>(t.ctx.db, 'SELECT due, last_review FROM srs_cards WHERE user_id = ? AND item_id = ?', u, t.ctx.resolve(set.items[i].itemId))!;
    const at = card(0).last_review, dueIf = (ok: boolean) => reviewCard(newCardState(at), ok, at).due;
    expect([0, 1, 2, 3, 4, 5].map((i) => card(i).due)).toEqual([dueIf(true), dueIf(false), dueIf(false), dueIf(false), dueIf(false), dueIf(true)]);
    // 리더보드: 푼 문제 수 · 풀이 수는 그대로, 맞힌 수(정답률)에서는 뺌
    expect((await c.get('/leaderboard')).json.find((x: any) => x.nickname === '보고에이')).toMatchObject({ solved: n, attempts: n, correct: n - 3 });
    // 열공 점수: 문항 수는 그대로, 정답 몫만 뺌
    expect(((await c.get('/live')).json.week as any[]).find((x) => x.nickname === '보고에이')).toMatchObject({ items: n, correct: n - 3 });
    // 첫 풀이 통계: 보고 맞힌 문항은 기록하지 않고, 다음에 제대로 푼 답이 첫 기록이 된다
    const first = (i: number) => get<{ correct: number }>(t.ctx.db, 'SELECT correct FROM item_first_attempts WHERE user_id = ? AND item_id = ?', u, t.ctx.resolve(set.items[i].itemId));
    expect(first(1)).toBeUndefined();
    expect(first(3)).toBeUndefined();
    expect(first(4)).toEqual({ correct: 1 });
    const again: any[] = answersFor(set.items, 2);                        // 1번은 맞게, 0 · 2 · 4번은 틀리게
    again[3] = { ...again[3], peek: true };                                // 다시 보고 맞힘 → 여전히 기록 없음
    await submit(c, set, 'pk2', again);
    expect(first(1)).toEqual({ correct: 1 });
    expect(first(3)).toBeUndefined();
    expect(first(0)).toEqual({ correct: 1 });                              // 이미 있던 첫 기록은 그대로
    // 끝없이 풀기 상태 · 요약: 마지막 답 기준 보고 맞힘 = peeked
    const qs = '?' + new URLSearchParams(key);
    const st = new Map(((await c.get('/endless/pool' + qs)).json.state as any[]).map((x) => [x.itemId, x]));
    expect(st.get(set.items[3].itemId)).toMatchObject({ n: 2, lastOk: true, guessed: false, peeked: true });
    expect(st.get(set.items[1].itemId)).toMatchObject({ n: 2, lastOk: true, guessed: false, peeked: false });
    expect(st.get(set.items[4].itemId)).toMatchObject({ lastOk: false, peeked: false });
    const sm = (await c.get('/endless/summary' + qs)).json;
    expect(sm.peeked).toBeGreaterThanOrEqual(1);
    // 오답 분석: 보고 맞힌 답은 오답률에 안 들어가고, 문항별 peek · lastPeek 로 따로
    const an = (await c.get('/me/analysis' + qs)).json;
    const ai = new Map((an.items as any[]).map((x) => [x.itemId, x]));
    expect(ai.get(t.ctx.resolve(set.items[3].itemId))).toMatchObject({ n: 2, wrong: 0, peek: 2, lastOk: true, lastPeek: true });
    expect(ai.get(t.ctx.resolve(set.items[1].itemId))).toMatchObject({ n: 2, wrong: 0, peek: 1, lastOk: true, lastPeek: false });
    // 대결 틀린 문제 판정: 마지막이 보고 맞힘인 문제도 틀린 문제
    const mix = battleMixData(t.ctx, [u], key.subject, key.exam as any);
    expect(mix.wrong.get(t.ctx.resolve(set.items[3].itemId))).toBe(1);
    expect(mix.wrong.has(t.ctx.resolve(set.items[1].itemId))).toBe(false);
  });

  it('풀던 세트에 보고 풀었어요 표시를 남긴다(찍었어요보다 우선)', async () => {
    const c = await memberClient(t, 'pk_b', '보고비');
    const set = plainSet(), at = Date.now();
    const body = prog(set, 'pr1', 3, at);
    body.answers[0] = { ...body.answers[0], peek: true };
    body.answers[1] = { ...body.answers[1], peek: true, guess: true };
    body.answers[2] = { ...body.answers[2], guess: true };
    expect((await c.raw('PUT', '/me/progress/set', body)).status).toBe(200);
    const got = (await load(c, set)).progress.answers;
    expect(got.map((a: any) => [a.peek ?? false, a.guess ?? false])).toEqual([[true, false], [true, false], [false, true]]);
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
      expect(get(db, 'PRAGMA user_version')).toEqual({ user_version: 14 });
      expect(all(db, 'SELECT item_id, raw_answer, correct, guessed FROM session_answers')).toEqual([{ item_id: 'x#a', raw_answer: 'true', correct: 1, guessed: 0 }]);
      expect(all(db, 'SELECT * FROM set_progress')).toEqual([]);
      db.close();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
