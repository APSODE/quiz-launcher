import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync } from 'node:fs';
import { makeTestApp, login, memberClient, answersFor } from './helpers.ts';
import { all, get, run } from '../src/db.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
beforeAll(async () => { t = await makeTestApp(); }, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

/** 서술형 없는 문항이 6개 이상인 세트(서버 원본: 정답 포함) */
const someSet = (skip = 0) => [...t.ctx.content.data.sets.values()]
  .filter((x) => x.summary.kind !== '단어집' && x.items.length >= 6 && x.items.every((i) => i.type !== 'essay'))[skip];
let cs = 0;
const cid = () => 'hd-' + ++cs;
const uidOf = (username: string) => get<{ id: number }>(t.ctx.db, 'SELECT id FROM users WHERE username = ?', username)!.id;
const q = (o: Record<string, string>) => '?' + new URLSearchParams(o).toString();

describe('나만 숨기기', () => {
  it('숨기기 · 목록 · 이유 바꾸기 · 되돌리기, 다른 사람에게는 영향 없음', async () => {
    const set = someSet();
    const a = await memberClient(t, 'hida', '숨김에이');
    const b = await memberClient(t, 'hidb', '숨김비');
    const it0 = set.items[0], it1 = set.items[1];
    expect((await a.post('/me/hidden', { itemId: it0.itemId, reason: '아무거나' })).status).toBe(400);
    expect((await a.post('/me/hidden', { itemId: 'x/없는#문항', reason: '범위 밖' })).status).toBe(404);
    const r = await a.post('/me/hidden', { itemId: it0.itemId, reason: '그냥 싫음', note: '메모', report: true });
    expect(r.status).toBe(200);
    expect(r.json.reportId).toBeNull();                   // 그냥 싫음은 신고하지 않는다
    expect(r.json.item).toMatchObject({ itemId: it0.itemId, origId: it0.itemId, setPath: set.summary.path, reason: '그냥 싫음', note: '메모', reported: false, changed: false, gone: false });
    expect((await a.post('/me/hidden', { itemId: it1.itemId, reason: '지엽적' })).status).toBe(200);

    let list = (await a.get('/me/hidden')).json;
    expect(list.map((x: any) => x.itemId).sort()).toEqual([it0.itemId, it1.itemId].sort());
    expect((await a.get('/me/hidden' + q({ subject: set.summary.subject, exam: set.summary.exam }))).json.length).toBe(2);
    expect((await a.get('/me/hidden' + q({ subject: '없는과목' }))).json).toEqual([]);
    expect((await b.get('/me/hidden')).json).toEqual([]);

    // 다시 숨기면 이유만 바뀌고 줄은 하나
    expect((await a.post('/me/hidden', { itemId: it0.itemId, reason: '범위 밖' })).json.item.reason).toBe('범위 밖');
    expect(all(t.ctx.db, 'SELECT 1 FROM hidden_items WHERE user_id = ?', uidOf('hida')).length).toBe(2);

    // 세트 원본은 그대로(다른 사람 화면)
    expect((await b.get('/content/set?path=' + encodeURIComponent(set.summary.path))).json.items.length).toBe(set.items.length);

    expect((await a.post('/me/hidden/restore', { itemIds: [it1.itemId] })).json).toEqual({ restored: 1 });
    list = (await a.get('/me/hidden')).json;
    expect(list.map((x: any) => x.itemId)).toEqual([it0.itemId]);
    expect((await a.post('/me/hidden/restore', { all: true, subject: set.summary.subject, exam: set.summary.exam })).json).toEqual({ restored: 1 });
    expect((await a.get('/me/hidden')).json).toEqual([]);
  });

  it('관리자에게도 신고: 이유에 맞는 유형으로 신고 하나(다시 숨겨도 한 번만)', async () => {
    const set = someSet();
    const c = await memberClient(t, 'hidc', '숨김씨');
    const it = set.items[2];
    const r = await c.post('/me/hidden', { itemId: it.itemId, reason: '정답 이상', note: '답이 둘', report: true });
    expect(r.json.reportId).toBeGreaterThan(0);
    expect(r.json.item.reported).toBe(true);
    const mine = (await c.get('/reports/mine')).json;
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ itemId: it.itemId, type: '정답 오류', body: '답이 둘' });
    const again = await c.post('/me/hidden', { itemId: it.itemId, reason: '문제 모호', report: true });
    expect(again.json.reportId).toBeNull();
    expect((await c.get('/reports/mine')).json).toHaveLength(1);
    // 메모 없이 신고하면 설명에 이유를 적는다
    const it2 = set.items[3];
    await c.post('/me/hidden', { itemId: it2.itemId, reason: '지엽적', report: true });
    const r2 = (await c.get('/reports/mine')).json.find((x: any) => x.itemId === it2.itemId);
    expect(r2).toMatchObject({ type: '지엽적 문제', body: '나만 숨기기 (지엽적)' });
  });

  it('세트: 숨긴 문항 빼고 다 풀면 완료 · 복습 일정에 안 들어감 · 풀던 세트 진행률에서 빠짐', async () => {
    const set = someSet(1);
    const d = await memberClient(t, 'hidd', '숨김디');
    const uid = uidOf('hidd');
    const [h1, h2, ...rest] = set.items;
    // 숨기기 전: 일부만 풀면 완료 아님
    const partial = await d.post('/sessions', { clientSessionId: cid(), kind: 'set', subject: set.summary.subject, exam: set.summary.exam, setPath: set.summary.path, answers: answersFor(rest) });
    expect(partial.json.counted).toBe(false);
    await d.post('/me/hidden', { itemId: h1.itemId, reason: '범위 밖' });
    await d.post('/me/hidden', { itemId: h2.itemId, reason: '지엽적' });
    const done = await d.post('/sessions', { clientSessionId: cid(), kind: 'set', subject: set.summary.subject, exam: set.summary.exam, setPath: set.summary.path, answers: answersFor(rest, 2) });
    expect(done.json).toMatchObject({ counted: true, total: rest.length });
    const stat = (await d.get('/me/set-stats')).json.find((x: any) => x.setPath === set.summary.path);
    expect(stat).toMatchObject({ count: 1, lastTotal: rest.length });
    // 풀다가 숨긴 문항의 답이 와도 복습 일정에는 넣지 않는다
    const withHidden = await d.post('/sessions', { clientSessionId: cid(), kind: 'set', subject: set.summary.subject, exam: set.summary.exam, setPath: set.summary.path, answers: answersFor(set.items) });
    expect(withHidden.json).toMatchObject({ counted: true, total: set.items.length });
    const cards = new Set(all<{ item_id: string }>(t.ctx.db, 'SELECT item_id FROM srs_cards WHERE user_id = ?', uid).map((x) => x.item_id));
    expect(cards.has(h1.itemId) || cards.has(h2.itemId)).toBe(false);
    expect(rest.every((i) => cards.has(i.itemId))).toBe(true);

    // 풀던 세트: 숨긴 문항은 전체 수에서 빠진다
    const p = { userId: uid, setPath: set.summary.path, runId: 'r1', startedAt: Date.now() - 1000, savedAt: Date.now(),
      answers: [{ itemId: rest[0].itemId, raw: null, print: (await import('@quiz/core')).itemPrint(rest[0]) }] };
    expect((await d.put('/me/progress/set', p)).json.saved).toBe(true);
    expect((await d.get('/me/progress')).json[0]).toMatchObject({ setPath: set.summary.path, answered: 1, total: set.items.length - 2 });
  });

  it('오늘의 복습 · 홈 · 다시 풀 목록 · 끝없이 풀기에서 빠지고, 되돌리면 다시 나온다', async () => {
    const set = someSet(2);
    const e = await memberClient(t, 'hide', '숨김이');
    const uid = uidOf('hide');
    const { subject, exam, path } = set.summary;
    expect((await e.post('/sessions', { clientSessionId: cid(), kind: 'set', subject, exam, setPath: path, answers: answersFor(set.items, 1) })).json.counted).toBe(true);
    run(t.ctx.db, 'UPDATE srs_cards SET due = 0 WHERE user_id = ?', uid);
    const due0 = (await e.get('/review/summary' + q({ subject, exam }))).json.due;
    const home0 = (await e.get('/me/home')).json.due.find((x: any) => x.subject === subject && x.exam === exam).due;
    const pool0 = (await e.get('/endless/pool' + q({ subject, exam }))).json.items.length;
    const sum0 = (await e.get('/endless/summary' + q({ subject, exam }))).json.total;
    const target = set.items[0];
    await e.put('/me/pins', { subject, itemIds: [target.itemId], on: true });
    expect((await e.get('/me/analysis' + q({ subject, exam }))).json.pinned).toContain(target.itemId);

    await e.post('/me/hidden', { itemId: target.itemId, reason: '범위 밖' });
    expect((await e.get('/review/summary' + q({ subject, exam }))).json.due).toBe(due0 - 1);
    expect((await e.get('/me/home')).json.due.find((x: any) => x.subject === subject && x.exam === exam).due).toBe(home0 - 1);
    const batch = (await e.post('/review/batches', { subject, exam })).json;
    expect(batch.items.some((x: any) => x.itemId === target.itemId)).toBe(false);
    const pool = (await e.get('/endless/pool' + q({ subject, exam }))).json;
    expect(pool.items.length).toBe(pool0 - 1);
    expect(pool.items.some((x: any) => x.itemId === target.itemId)).toBe(false);
    expect((await e.get('/endless/summary' + q({ subject, exam }))).json.total).toBe(sum0 - 1);
    expect((await e.get('/me/analysis' + q({ subject, exam }))).json.pinned).not.toContain(target.itemId);
    // 리더보드 · 기록은 그대로
    expect(((await e.get('/leaderboard')).json as any[]).find((x) => x.nickname === '숨김이').solved).toBe(set.items.length);

    await e.post('/me/hidden/restore', { itemIds: [target.itemId] });
    expect((await e.get('/review/summary' + q({ subject, exam }))).json.due).toBe(due0);
    expect((await e.get('/endless/pool' + q({ subject, exam }))).json.items.length).toBe(pool0);
    expect((await e.get('/me/analysis' + q({ subject, exam }))).json.pinned).toContain(target.itemId);
  });

  it('문항이 고쳐져 ID 가 바뀌면(별칭) 숨김이 따라가고 changed 로 알린다', async () => {
    const set = someSet(3);
    const f = await memberClient(t, 'hidf', '숨김에프');
    const [oldIt, newIt] = set.items;
    await f.post('/me/hidden', { itemId: oldIt.itemId, reason: '정답 이상' });
    run(t.ctx.db, 'INSERT INTO item_aliases (old_id, new_id, confirmed_at) VALUES (?, ?, 0)', oldIt.itemId, newIt.itemId);
    t.ctx.loadAliases();
    try {
      const list = (await f.get('/me/hidden')).json;
      expect(list).toHaveLength(1);
      expect(list[0]).toMatchObject({ itemId: newIt.itemId, origId: oldIt.itemId, changed: true, gone: false });
      // 새 ID 로 되돌리면 옛 ID 줄이 지워진다
      expect((await f.post('/me/hidden/restore', { itemIds: [newIt.itemId] })).json.restored).toBe(1);
    } finally {
      run(t.ctx.db, 'DELETE FROM item_aliases WHERE old_id = ?', oldIt.itemId);
      t.ctx.loadAliases();
    }
  });

  it('관리자: 3명 이상 숨긴 문항만, 이유 분포 · 신고 수 · 메모 (이름은 없음)', async () => {
    const set = someSet(4);
    const it = set.items[0], few = set.items[1];
    const users = await Promise.all(['hg1', 'hg2', 'hg3'].map((n, i) => memberClient(t, n, '숨김지' + i)));
    await users[0].post('/me/hidden', { itemId: it.itemId, reason: '지엽적', note: '안 나올 듯', report: true });
    await users[1].post('/me/hidden', { itemId: it.itemId, reason: '지엽적' });
    await users[2].post('/me/hidden', { itemId: it.itemId, reason: '그냥 싫음' });
    await users[0].post('/me/hidden', { itemId: few.itemId, reason: '범위 밖' });
    await users[1].post('/me/hidden', { itemId: few.itemId, reason: '범위 밖' });
    expect((await users[0].get('/admin/hidden')).status).toBe(403);
    const admin = await login(t.app);
    const hot = (await admin.get('/admin/hidden')).json as any[];
    const row = hot.find((x) => x.itemId === it.itemId);
    expect(row).toMatchObject({ users: 3, setPath: set.summary.path, no: 1, reported: 1, notes: ['안 나올 듯'], gone: false });
    expect(row.reasons).toEqual([{ reason: '지엽적', n: 2 }, { reason: '그냥 싫음', n: 1 }]);
    expect(JSON.stringify(row)).not.toContain('숨김지');
    expect(hot.some((x) => x.itemId === few.itemId)).toBe(false);
  });
});
