import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { serve } from '@hono/node-server';
import { WebSocket } from 'ws';
import { battleMixLabel, battleQuota, battleRanks, battleRanksFor, battlePoints, gradeAnswer, type BattleServerMsg, type BattleWatchMsg, type Item } from '@quiz/core';
import { makeTestApp, ORIGIN, login } from './helpers.ts';
import { createUser } from '../src/auth.ts';
import { createReport } from '../src/social.ts';
import { all, get, run } from '../src/db.ts';
import { attachBattle, battleItems, battleMixData, battleMixPrio, battlePool, battleUsable, BattleHub, orderBattleItems, pickBattleItems, setBattleHub, type Client, type Watcher } from '../src/battle.ts';
import { attachShell } from '../src/shell.ts';
import { liveSummary } from '../src/live.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
let hub: BattleHub;
let setPath = '', subject = '', exam: '중간고사' | '기말고사' = '기말고사';
let u2 = 0, u3 = 0;

const OPTS = { secMs: 40, countdownMs: 20, revealMs: 40, dropMs: 120, waitDropMs: 120, chatGapMs: 0, sweepMs: 1e9, firstLockMs: 60 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (f: () => boolean, ms = 3000) => { const end = Date.now() + ms; while (!f()) { if (Date.now() > end) throw new Error('시간 초과'); await sleep(5); } };

function fake(userId: number, nick: string): Client & { msgs: BattleServerMsg[]; closedN: number; last: <T extends BattleServerMsg['t']>(t: T) => Extract<BattleServerMsg, { t: T }> | undefined } {
  const msgs: BattleServerMsg[] = [];
  const c = {
    userId, nick, roomNo: null as string | null, msgs, closedN: 0,
    send: (m: BattleServerMsg) => { msgs.push(JSON.parse(JSON.stringify(m))); },
    close: () => { c.closedN++; },
    last: <T extends BattleServerMsg['t']>(tt: T) => [...msgs].reverse().find((m) => m.t === tt) as Extract<BattleServerMsg, { t: T }> | undefined,
  };
  return c;
}
const itemAt = (no: string, qi: number) => (hub.rooms.get(no) as any).items[qi].item as Item;
const right = (q: Item) => (q.type === 'ox' ? q.answer : q.type === 'choice' ? q.answerIndex : q.answers![0]);
const wrong = (q: Item) => (q.type === 'ox' ? !q.answer : q.type === 'choice' ? (q.answerIndex! + 1) % q.choices!.length : '틀린답xyz');

beforeAll(async () => {
  t = await makeTestApp();
  hub = new BattleHub(t.ctx, OPTS);
  setBattleHub(t.ctx, hub);
  u2 = createUser(t.ctx, { username: 'minji', nickname: '민지', password: 'password1' }).id;
  u3 = createUser(t.ctx, { username: 'junho', nickname: '준호', password: 'password1' }).id;
  // 대결에 쓸 수 있는 문항이 10~20개인 세트 하나 (서술형 · 계산형 없는 곳)
  for (const s of t.ctx.content.data.sets.values()) {
    if (s.summary.kind === '단어집') continue;
    const n = s.items.filter(battleUsable).length;
    if (n >= 10 && n <= 20 && n === s.items.length) { setPath = s.summary.path; subject = s.summary.subject; exam = s.summary.exam; break; }
  }
  if (!setPath) throw new Error('시험용 세트를 찾지 못함');
}, 60000);
afterAll(() => { hub?.stop(); if (t) rmSync(t.base, { recursive: true, force: true }); });

describe('점수 · 순위 공식', () => {
  it('맞힘 100 + round(50 × 남은/제한), 틀림 0', () => {
    expect(battlePoints(true, 15000, 15000)).toBe(150);
    expect(battlePoints(true, 0, 15000)).toBe(100);
    expect(battlePoints(true, 9400, 15000)).toBe(131);
    expect(battlePoints(false, 15000, 15000)).toBe(0);
    expect(battlePoints(true, 20000, 15000)).toBe(150);   // 넘쳐도 최대 150
  });
  it('동점은 맞힌 문항 답 시간 합이 짧은 쪽, 그래도 같으면 같은 순위', () => {
    const r = battleRanks([
      { id: 'a', score: 300, okMs: 9000 }, { id: 'b', score: 300, okMs: 7000 }, { id: 'c', score: 400, okMs: 20000 },
      { id: 'd', score: 300, okMs: 9000 }, { id: 'e', score: 0, okMs: 0 },
    ]);
    expect(r.map((x) => [x.id, x.rank])).toEqual([['c', 1], ['b', 2], ['a', 3], ['d', 3], ['e', 5]]);
  });
});

describe('문항 고르기', () => {
  it('ox · choice · short 만, 서술형 · 계산형 제외', () => {
    const base = { itemId: 'x', category: 'c', question: 'q' };
    expect(battleUsable({ ...base, type: 'ox', answer: true } as Item)).toBe(true);
    expect(battleUsable({ ...base, type: 'choice', choices: ['a', 'b'], answerIndex: 1 } as Item)).toBe(true);
    expect(battleUsable({ ...base, type: 'choice', choices: ['a', 'b'], answerIndex: -1 } as Item)).toBe(false);
    expect(battleUsable({ ...base, type: 'short', answers: ['답'] } as Item)).toBe(true);
    expect(battleUsable({ ...base, type: 'essay', rubric: [] } as unknown as Item)).toBe(false);
    expect(battleUsable({ ...base, type: 'numeric', fields: [] } as unknown as Item)).toBe(false);
  });
  it('참가자 누구든 숨긴 문항 · 신고 대기 문항은 빠진다', async () => {
    const pool = battleItems(t.ctx, subject, exam, { kind: 'set', paths: [setPath] }, new Set());
    const [hid, rep] = [pool[0].item.itemId, pool[1].item.itemId];
    run(t.ctx.db, `INSERT INTO hidden_items (user_id, item_id, subject, exam, set_path, question, reason, note, created_at) VALUES (?, ?, ?, ?, ?, ?, '그냥 싫음', '', 0)`, u2, hid, subject, exam, setPath, 'q');
    const repId = createReport(t.ctx, t.admin.id, rep, '오타', '시험');
    const no = hub.create(t.admin.id, '운영자', { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 20, sec: 15, max: 4, mode: 'score', visible: true });
    const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지');
    hub.open(a); hub.open(b);
    hub.message(a, { t: 'join', no }); hub.message(b, { t: 'join', no });
    hub.message(b, { t: 'ready', on: true });
    hub.message(a, { t: 'start' });
    const ids = ((hub.rooms.get(no) as any).items as { item: Item }[]).map((x) => x.item.itemId);
    expect(ids.length).toBe(pool.length - 2);
    expect(ids).not.toContain(hid);
    expect(ids).not.toContain(rep);
    hub.message(a, { t: 'leave' }); hub.message(b, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
    run(t.ctx.db, 'DELETE FROM hidden_items'); run(t.ctx.db, "UPDATE reports SET status = 'resolved' WHERE id = ?", repId);
  });
});

describe('방 엔진', () => {
  it('한 판: 공개 전 정답 비노출 · 모두 내면 바로 공개 · 경기 중 채팅 거부 · 끊김/복귀 · 결과 저장', async () => {
    const before = get<{ n: number }>(t.ctx.db, 'SELECT COUNT(*) AS n FROM session_answers')!.n;
    const no = hub.create(t.admin.id, '운영자', { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 10, sec: 15, max: 4, mode: 'score', visible: true });
    const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지');
    hub.open(a); hub.open(b);
    hub.message(a, { t: 'join', no }); hub.message(b, { t: 'join', no });
    expect(a.last('room')!.room.players.map((p) => p.nick)).toEqual(['운영자', '민지']);
    expect(a.last('room')!.room.hostId).toBe(t.admin.id);
    // 대기실 채팅은 된다
    hub.message(b, { t: 'chat', text: '안녕' });
    expect(a.last('chat')!.msg).toMatchObject({ nick: '민지', text: '안녕' });
    // 준비 전엔 시작 못 함, 방장 아닌 사람도 못 함
    hub.message(a, { t: 'start' }); expect(a.last('error')!.code).toBe('not-ready');
    hub.message(b, { t: 'start' }); expect(b.last('error')!.code).toBe('not-host');
    hub.message(b, { t: 'ready', on: true });
    hub.message(a, { t: 'start' });
    expect(a.last('countdown')).toBeTruthy();
    await until(() => !!a.last('question'));
    // 문항에 정답 · 인정 답 · 해설 · 힌트가 없다
    const q0 = a.last('question')!.q;
    const raw = JSON.stringify(a.msgs) + JSON.stringify(b.msgs);
    for (const k of ['"answerIndex"', '"answers"', '"explanation"', '"hint"', '"displayAnswer"', '"answer"']) expect(raw).not.toContain(k);
    expect(q0.qi).toBe(0); expect(q0.total).toBe(10);
    // 경기 중 채팅은 서버가 거부
    hub.message(b, { t: 'chat', text: '정답 1번' });
    expect(b.last('error')!.code).toBe('chat-closed');
    expect(a.msgs.filter((m) => m.t === 'chat').length).toBe(1);
    // 1번: 운영자 맞힘, 민지 틀림 → 둘 다 내면 마감 전에 바로 공개
    const it0 = itemAt(no, 0);
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    expect(a.last('ack')).toEqual({ t: 'ack', qi: 0 });
    expect(b.last('progress')).toEqual({ t: 'progress', qi: 0, submitted: [t.admin.id] });
    expect(b.last('reveal')).toBeUndefined();
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    expect(a.last('error')!.code).toBe('twice');
    hub.message(b, { t: 'answer', qi: 0, value: wrong(it0) });
    const rv = b.last('reveal')!.r;
    expect(rv.qi).toBe(0);
    const pa = rv.picks.find((p) => p.userId === t.admin.id)!, pb = rv.picks.find((p) => p.userId === u2)!;
    expect(pa.correct).toBe(true); expect(pa.points).toBeGreaterThanOrEqual(100); expect(pa.points).toBeLessThanOrEqual(150);
    expect(pb).toMatchObject({ correct: false, points: 0 });
    expect(rv.scores[0]).toMatchObject({ userId: t.admin.id, rank: 1, delta: pa.points });
    expect(gradeAnswer(it0, rv.answer as any)).toBe(true);
    // 2번: 민지 연결 끊김 → 운영자만 내면 바로 공개, 민지는 0점
    await until(() => a.last('question')?.q.qi === 1);
    hub.closed(b);
    expect(a.last('room')!.room.players.find((p) => p.id === u2)!.conn).toBe('drop');
    hub.message(a, { t: 'answer', qi: 1, value: wrong(itemAt(no, 1)) });
    await until(() => a.last('reveal')?.r.qi === 1);
    expect(a.last('reveal')!.r.picks.find((p) => p.userId === u2)).toMatchObject({ value: null, points: 0 });
    // 30초(여기선 120ms)가 넘어도 경기 끝나기 전엔 다시 받아 준다 (지나간 문항 0점, 남은 문항부터)
    await sleep(OPTS.dropMs + 30);
    expect(a.last('room')!.room.players.find((p) => p.id === u2)!.leftEarly).toBe(true);
    const b2 = fake(u2, '민지');
    hub.open(b2); hub.message(b2, { t: 'join', no });
    const view = b2.last('room')!.room;
    expect(view.players.find((p) => p.id === u2)).toMatchObject({ conn: 'on', leftEarly: false });
    expect(view.game).toBeTruthy();
    await until(() => b2.msgs.some((m) => m.t === 'question' || m.t === 'reveal'));
    // 나머지는 둘 다 맞힘
    for (let qi = 2; qi < 10; qi++) {
      await until(() => a.last('question')?.q.qi === qi && b2.last('question')?.q.qi === qi);
      const it = itemAt(no, qi);
      hub.message(a, { t: 'answer', qi, value: right(it) });
      hub.message(b2, { t: 'answer', qi, value: right(it) });
    }
    await until(() => !!a.last('end') && !!b2.last('end'));
    const end = a.last('end')!.end;
    expect(end.total).toBe(10);
    expect(end.ranking.map((r) => r.userId)).toEqual([t.admin.id, u2]);
    expect(end.ranking[0].correct).toBe(9); expect(end.ranking[1].correct).toBe(8);
    expect(end.mine.length).toBe(10);
    expect(end.questions[0].rightN).toBe(1);
    // 끝나면 대기실로 돌아가고 준비가 풀린다, 채팅이 다시 된다
    const back = a.last('room')!.room;
    expect(back.state).toBe('waiting');
    expect(back.players.every((p) => !p.ready)).toBe(true);
    hub.message(b2, { t: 'chat', text: 'gg' });
    expect(a.last('chat')!.msg.text).toBe('gg');
    // DB: 끝난 판만, 대결 답은 session_answers 에 안 들어간다
    const bt = get<any>(t.ctx.db, 'SELECT * FROM battles WHERE id = ?', end.battleId)!;
    expect(bt).toMatchObject({ room_no: no, subject, n: 10, sec: 15, mode: 'score' });
    const bp = all<any>(t.ctx.db, 'SELECT * FROM battle_players WHERE battle_id = ? ORDER BY rank', end.battleId);
    expect(bp.map((x) => [x.user_id, x.rank, x.correct])).toEqual([[t.admin.id, 1, 9], [u2, 2, 8]]);
    expect(get<{ n: number }>(t.ctx.db, 'SELECT COUNT(*) AS n FROM battle_answers WHERE battle_id = ?', end.battleId)!.n).toBe(20);
    expect(get<{ n: number }>(t.ctx.db, 'SELECT COUNT(*) AS n FROM session_answers')!.n).toBe(before);
    hub.message(a, { t: 'leave' }); hub.message(b2, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
  }, 20000);

  it('시간이 끝나면 못 낸 사람 0점으로 공개, 나가기는 기권(다시 못 들어옴), 지금 공부 중에 대결 표시', async () => {
    const no = hub.create(t.admin.id, '운영자', { subject, exam, scope: { kind: 'all' }, n: 10, sec: 15, max: 2, mode: 'score', visible: true });
    const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지'), c = fake(u3, '준호');
    hub.open(a); hub.open(b); hub.open(c);
    hub.message(a, { t: 'join', no }); hub.message(b, { t: 'join', no });
    hub.message(c, { t: 'join', no }); expect(c.last('error')!.code).toBe('full');
    // 목록 · 지금 공부 중
    expect(hub.list().find((r) => r.no === no)).toMatchObject({ count: 2, max: 2, state: 'waiting' });
    hub.message(b, { t: 'ready', on: true });
    hub.message(a, { t: 'start' });
    await until(() => !!a.last('question'));
    const live = liveSummary(t.ctx, u3);
    expect(live.now.find((p) => p.nickname === '민지')!.battle).toMatchObject({ roomNo: no, qi: 1, total: 10, players: 2 });
    expect(live.battles!.find((r) => r.no === no)).toMatchObject({ playing: true, count: 2 });
    // 경기 중이어도 자리가 다 차면(참가자 + 대기자 ≥ 최대 인원) 대기로도 못 들어옴
    hub.message(c, { t: 'join', no }); expect(c.last('error')!.code).toBe('full');
    // 아무도 안 내면 제한 시간(10 × 40ms) 뒤 공개
    const t0 = Date.now();
    await until(() => !!a.last('reveal'), 2000);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(300);
    expect(a.last('reveal')!.r.picks.every((p) => p.points === 0 && p.value === null)).toBe(true);
    // 민지 기권 → 다시 못 들어옴
    hub.message(b, { t: 'leave' });
    expect(b.last('left')).toEqual({ t: 'left', reason: 'leave' });
    expect(a.last('room')!.room.players.find((p) => p.id === u2)!.conn).toBe('gone');
    hub.message(b, { t: 'join', no }); expect(b.last('error')!.code).toBe('forfeit');
    hub.message(a, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
    // 둘 다 기권하면 그때까지 판을 남기고 방은 닫힌다
    const last = get<any>(t.ctx.db, "SELECT * FROM battles WHERE room_no = ? ORDER BY id DESC LIMIT 1", no);
    expect(last).toBeTruthy();
    expect(all<any>(t.ctx.db, 'SELECT left_early FROM battle_players WHERE battle_id = ?', last.id).every((x) => x.left_early === 1)).toBe(true);
  }, 20000);

  it('방장만 설정 · 내보내기, 내보낸 사람은 다시 못 들어옴, 방장이 나가면 다음 사람이 방장', () => {
    const no = hub.create(t.admin.id, '운영자', { subject, exam, scope: { kind: 'all' }, n: 10, sec: 15, max: 8, mode: 'score', visible: false });
    expect(hub.list().some((r) => r.no === no)).toBe(false);   // 목록에 안 보이는 방
    const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지'), c = fake(u3, '준호');
    for (const x of [a, b, c]) { hub.open(x); hub.message(x, { t: 'join', no }); }
    hub.message(b, { t: 'config', config: { n: 20 } }); expect(b.last('error')!.code).toBe('not-host');
    hub.message(a, { t: 'config', config: { n: 20, max: 2 } }); expect(a.last('error')!.code).toBe('bad-config');
    hub.message(a, { t: 'config', config: { n: 20, sec: 30 } });
    expect(c.last('room')!.room.config).toMatchObject({ n: 20, sec: 30 });
    hub.message(a, { t: 'kick', userId: u3 });
    expect(c.last('left')).toEqual({ t: 'left', reason: 'kick' });
    hub.message(c, { t: 'join', no }); expect(c.last('error')!.code).toBe('kicked');
    hub.message(a, { t: 'leave' });
    expect(b.last('room')!.room.hostId).toBe(u2);
    hub.message(b, { t: 'leave' });
    expect(hub.rooms.has(no)).toBe(false);
  });
});

describe('2차 설정 검증', () => {
  it('문제 수 · 최대 인원은 최댓값으로 맞추고, 제한 시간 · 방식은 정해진 값만', () => {
    const users = get<{ n: number }>(t.ctx.db, "SELECT COUNT(*) AS n FROM users WHERE status = 'active'")!.n;
    const avail = battleItems(t.ctx, subject, exam, { kind: 'set', paths: [setPath] }, new Set()).length;
    const base = { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 99999, sec: 45, max: 999, mode: 'first', visible: true };
    const no = hub.create(t.admin.id, '운영자', base);
    const room = hub.rooms.get(no)!;
    expect(room.config).toMatchObject({ n: avail, max: users, sec: 45, mode: 'first' });
    expect(room.chat.map((m) => m.text)).toEqual(expect.arrayContaining([`범위에 ${avail}문항뿐이라 ${avail}문제로 맞췄어요.`, `최대 ${users}명이라 ${users}명으로 맞췄어요.`]));
    // 틀린 값은 거절
    for (const bad of [{ sec: 10 }, { sec: 20 }, { sec: 105 }, { sec: 50 }, { n: 0 }, { n: 1.5 }, { max: 1 }, { mode: 'x' }]) {
      expect(() => hub.create(t.admin.id, '운영자', { ...base, ...bad })).toThrow();
    }
    for (const sec of [15, 30, 45, 60, 75, 90]) expect(hub.rooms.get(hub.create(t.admin.id, '운영자', { ...base, sec }))!.config.sec).toBe(sec);
    // 대기실 설정 바꾸기도 같은 검사
    const a = fake(t.admin.id, '운영자'); hub.open(a); hub.message(a, { t: 'join', no });
    hub.message(a, { t: 'config', config: { sec: 20 } }); expect(a.last('error')!.code).toBe('bad-config');
    hub.message(a, { t: 'config', config: { n: 3, mode: 'survive', max: 2 } });
    expect(a.last('room')!.room.config).toMatchObject({ n: 3, mode: 'survive', max: 2 });
    hub.message(a, { t: 'config', config: { n: 100000 } });
    expect(a.last('room')!.room.config.n).toBe(avail);
    hub.message(a, { t: 'leave' });
    for (const [k] of [...hub.rooms]) if (!hub.rooms.get(k)!.players.size) hub.rooms.delete(k);
  });
  it('순위: B 는 먼저 맞힌 수 → 답 시간 합, C 는 생존 → 늦게 탈락 → 맞힌 수 → 답 시간 합', () => {
    const ps = [
      { id: 'a', score: 0, okMs: 9000, correct: 3, out: 2 }, { id: 'b', score: 0, okMs: 5000, correct: 3, out: null },
      { id: 'c', score: 0, okMs: 3000, correct: 5, out: 0 }, { id: 'd', score: 0, okMs: 1000, correct: 2, out: null },
      { id: 'e', score: 0, okMs: 8000, correct: 3, out: 2 },
    ];
    expect(battleRanksFor('survive', ps).map((x) => [x.id, x.rank])).toEqual([['b', 1], ['d', 2], ['e', 3], ['a', 4], ['c', 5]]);
    expect(battleRanksFor('first', ps).map((x) => [x.id, x.rank])).toEqual([['c', 1], ['b', 2], ['e', 3], ['a', 4], ['d', 5]]);
    const tie = battleRanksFor('survive', [{ id: 'x', score: 0, okMs: 100, correct: 1, out: null }, { id: 'y', score: 0, okMs: 100, correct: 1, out: null }]);
    expect(tie.map((x) => x.rank)).toEqual([1, 1]);
  });
});

describe('출제 성향 (12-19)', () => {
  const mk = (k: number, unit = '1장') => ({ id: 'i' + k, unit });
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
  it('몫 = round(n × share%) (적어도 1, n 이하), 골고루는 0', () => {
    expect(battleQuota(10, { kind: 'wrong', share: 30 })).toBe(3);
    expect(battleQuota(10, { kind: 'hard', share: 70 })).toBe(7);
    expect(battleQuota(3, { kind: 'new', share: 50 })).toBe(2);
    expect(battleQuota(1, { kind: 'wrong', share: 30 })).toBe(1);
    expect(battleQuota(10, { kind: 'even', share: 70 })).toBe(0);
  });
  it('우선 문제에서 몫만큼(점수 높은 순) + 나머지는 무작위, 중복 없음', () => {
    const pool = Array.from({ length: 30 }, (_, k) => mk(k));
    const prio = new Map([['i1', 6], ['i2', 5], ['i3', 4], ['i4', 3], ['i5', 2], ['i6', 1], ['i7', 1]]);
    for (let rep = 0; rep < 20; rep++) {
      const got = ids(pickBattleItems(pool, 10, { kind: 'wrong', share: 50 }, 'shuffle', prio, new Map()));
      expect(got.length).toBe(10);
      expect(new Set(got).size).toBe(10);
      for (const id of ['i1', 'i2', 'i3', 'i4', 'i5']) expect(got).toContain(id);   // 위 5개는 반드시
    }
  });
  it('우선 문제가 몫보다 적으면 다 넣고 모자란 자리는 무작위로 채움 · 범위보다 n 이 크면 있는 만큼', () => {
    const pool = Array.from({ length: 12 }, (_, k) => mk(k));
    const prio = new Map([['i3', 1], ['i9', 2]]);
    const got = ids(pickBattleItems(pool, 10, { kind: 'wrong', share: 70 }, 'shuffle', prio, new Map()));
    expect(got.length).toBe(10); expect(new Set(got).size).toBe(10);
    expect(got).toEqual(expect.arrayContaining(['i3', 'i9']));
    expect(pickBattleItems(pool, 50, { kind: 'new', share: 30 }, 'shuffle', prio, new Map()).length).toBe(12);
    // 골고루면 우선 점수를 보지 않는다
    const even = ids(pickBattleItems(pool, 5, { kind: 'even', share: 50 }, 'shuffle', prio, new Map()));
    expect(even.length).toBe(5); expect(new Set(even).size).toBe(5);
  });
  it('순서: 쉬운 것부터 · 어려운 것부터(오답률 모르면 중간) · 장 순서(같은 장 안은 섞기)', () => {
    const items = [mk(1), mk(2), mk(3), mk(4), mk(5)];
    const rates = new Map([['i1', 0.9], ['i2', 0.1], ['i3', 0.5], ['i5', 0.3]]);   // i4 모름 → 중간값(0.3)
    const easy = ids(orderBattleItems(items, 'easy', rates));
    expect(easy[0]).toBe('i2'); expect(easy[4]).toBe('i1'); expect(easy.indexOf('i3')).toBe(3);
    expect(easy.slice(1, 3).sort()).toEqual(['i4', 'i5']);
    const hard = ids(orderBattleItems(items, 'hard', rates));
    expect(hard[0]).toBe('i1'); expect(hard[1]).toBe('i3'); expect(hard[4]).toBe('i2');
    const us = [mk(1, '10장'), mk(2, '2장'), mk(3, '1장'), mk(4, '2장'), mk(5, '10장')];
    const byUnit = orderBattleItems(us, 'unit', new Map()).map((x) => x.unit);
    expect(byUnit).toEqual(['1장', '2장', '2장', '10장', '10장']);
    expect(ids(orderBattleItems(items, 'shuffle', rates)).sort()).toEqual(['i1', 'i2', 'i3', 'i4', 'i5']);
  });
  it('참가자 기록 합치기: 마지막 답 틀림 · 찍어서 맞힘 · 다시 풀 목록, 맞혀서 끝난 건 빼기 · 오답률은 풀이 5회 이상만', () => {
    const pool = battleItems(t.ctx, subject, exam, { kind: 'set', paths: [setPath] }, new Set());
    const [A, B, C, D, E, F] = pool.map((x) => x.id);
    let sid = 0;
    const sess = (u: number, at: number, ans: [string, number, number][]) => {
      sid = run(t.ctx.db, `INSERT INTO quiz_sessions (user_id, client_session_id, kind, subject, exam, set_path, started_at, finished_at, score, total, counted, created_at)
        VALUES (?, ?, 'set', ?, ?, ?, ?, ?, 0, ?, 1, ?)`, u, 'mix-' + u + '-' + at, subject, exam, setPath, at, at, ans.length, at).id;
      ans.forEach(([id, ok, g], i) => run(t.ctx.db, 'INSERT INTO session_answers (session_id, user_id, item_id, seq, raw_answer, correct, elapsed_ms, guessed) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', sid, u, id, i, '""', ok, 1000, g));
    };
    sess(u2, 1000, [[A, 0, 0], [B, 1, 1], [C, 0, 0]]);
    sess(u2, 2000, [[C, 1, 0]]);                 // C 는 나중에 맞힘 → 틀린 문제 아님
    sess(u3, 1500, [[A, 0, 0]]);
    run(t.ctx.db, 'INSERT INTO pinned_items (user_id, item_id, subject, created_at) VALUES (?, ?, ?, 0)', u3, D, subject);
    for (let k = 0; k < 5; k++) run(t.ctx.db, 'INSERT INTO item_first_attempts (item_id, user_id, correct, at) VALUES (?, ?, ?, 0)', E, 9000 + k, k === 0 ? 1 : 0);
    for (let k = 0; k < 4; k++) run(t.ctx.db, 'INSERT INTO item_first_attempts (item_id, user_id, correct, at) VALUES (?, ?, 0, 0)', F, 9000 + k);
    t.ctx.markStatsDirty();
    try {
      const both = battleMixData(t.ctx, [u2, u3], subject, exam);
      expect(both.wrong.get(A)).toBe(2);
      expect(both.wrong.get(B)).toBe(1);
      expect(both.wrong.has(C)).toBe(false);
      expect(both.wrong.get(D)).toBe(1);
      expect([...both.seen].sort()).toEqual([A, B, C].sort());
      expect(both.rates.get(E)).toBeCloseTo(0.8); expect(both.rates.has(F)).toBe(false);
      const only2 = battleMixData(t.ctx, [u2], subject, exam);
      expect(only2.wrong.get(A)).toBe(1); expect(only2.wrong.has(D)).toBe(false);
      expect([...battleMixPrio('wrong', pool, both).keys()].sort()).toEqual([A, B, D].sort());
      expect(battleMixPrio('new', pool, both).size).toBe(pool.length - 3);
      expect([...battleMixPrio('hard', pool, both).keys()]).toEqual([E]);
      expect(battleMixPrio('even', pool, both).size).toBe(0);
      // 방 만들기 창 미리보기: 세트별 개수만, 센 사람 수
      const pl = battlePool(t.ctx, u2, subject, exam, [u2, u3]);
      const si = pl.sets.findIndex((s) => s.path === setPath);
      expect(pl.mix!.people).toBe(2);
      expect(pl.mix!.sets[si]).toEqual({ wrong: 3, new: pool.length - 3, hard: 1 });

      // 방: 설정 기본값 호환 · 틀린 값은 기본 · 바꾸면 채팅 줄 · 로비 꼬리표 · 대기실 개수 · 시작 때 우선 문제가 들어감
      const base = { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 4, sec: 15, max: 3, mode: 'score', visible: true };
      const r0 = hub.rooms.get(hub.create(t.admin.id, '운영자', base))!;
      expect(r0.config).toMatchObject({ mix: { kind: 'even', share: 50 }, order: 'shuffle' });
      const r1 = hub.rooms.get(hub.create(t.admin.id, '운영자', { ...base, mix: { kind: 'zzz', share: 40 }, order: 'up' }))!;
      expect(r1.config).toMatchObject({ mix: { kind: 'even', share: 50 }, order: 'shuffle' });
      expect(hub.summary(r1).mix).toBeUndefined();
      const no = hub.create(t.admin.id, '운영자', base);
      const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지'), c = fake(u3, '준호');
      for (const x of [a, b, c]) { hub.open(x); hub.message(x, { t: 'join', no }); }
      expect(a.last('room')!.room.mixCount).toEqual({ wrong: 3, new: pool.length - 3, hard: 1, people: 3 });
      hub.message(a, { t: 'config', config: { mix: { kind: 'wrong', share: 70 }, order: 'easy' } });
      const v = a.last('room')!.room;
      expect(v.config).toMatchObject({ mix: { kind: 'wrong', share: 70 }, order: 'easy', n: 4 });
      expect(battleMixLabel(v.config)).toBe('틀린 문제 많이 · 많이 · 쉬운 것부터');
      expect(v.chat.map((m) => m.text)).toContain('방장이 설정을 바꿨어요 — 출제 성향: 틀린 문제 많이 · 많이 · 쉬운 것부터. 다시 준비해 주세요.');
      expect(hub.summary(hub.rooms.get(no)!).mix).toEqual({ kind: 'wrong', share: 70 });
      hub.message(a, { t: 'config', config: { sec: 30 } });   // 출제 성향을 안 보내면 그대로
      expect(a.last('room')!.room.config.mix).toEqual({ kind: 'wrong', share: 70 });
      expect(a.last('room')!.room.chat.at(-1)!.text).toBe('방장이 설정을 바꿨어요. 다시 준비해 주세요.');
      hub.message(b, { t: 'ready', on: true }); hub.message(c, { t: 'ready', on: true });
      hub.message(a, { t: 'start' });
      const got = ((hub.rooms.get(no) as any).items as { id: string }[]).map((x) => x.id);
      expect(got.length).toBe(4);
      expect(got).toEqual(expect.arrayContaining([A, B, D]));   // 몫 3 = 우선 문제 3개 전부
      for (const x of [a, b, c]) hub.message(x, { t: 'leave' });
    } finally {
      run(t.ctx.db, "DELETE FROM session_answers WHERE session_id IN (SELECT id FROM quiz_sessions WHERE client_session_id LIKE 'mix-%')");
      run(t.ctx.db, "DELETE FROM quiz_sessions WHERE client_session_id LIKE 'mix-%'");
      run(t.ctx.db, 'DELETE FROM pinned_items'); run(t.ctx.db, 'DELETE FROM item_first_attempts WHERE user_id >= 9000');
      t.ctx.markStatsDirty();
      for (const [k] of [...hub.rooms]) if (!hub.rooms.get(k)!.players.size) hub.rooms.delete(k);
    }
  });
});

/** 세 명이 들어와 준비하고 시작 */
function startRoom(cfg: Record<string, unknown>) {
  const no = hub.create(t.admin.id, '운영자', { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 10, sec: 15, max: 3, visible: true, ...cfg });
  const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지'), c = fake(u3, '준호');
  for (const x of [a, b, c]) { hub.open(x); hub.message(x, { t: 'join', no }); }
  hub.message(b, { t: 'ready', on: true }); hub.message(c, { t: 'ready', on: true });
  hub.message(a, { t: 'start' });
  return { no, a, b, c };
}

describe('B 먼저 맞히기', () => {
  it('2초 잠금 · 틀리면 잠김 · 첫 정답 즉시 공개 · 늦은 답 거절 · 모두 틀림 즉시 공개 · 시간 끝 공개', async () => {
    const { no, a, b, c } = startRoom({ mode: 'first' });
    await until(() => a.last('question')?.q.qi === 0);
    expect(a.last('question')!.q.lockMs).toBeGreaterThan(0);
    const it0 = itemAt(no, 0);
    // 처음 2초(여기선 60ms)는 서버가 거부
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    expect(a.last('error')!.code).toBe('early');
    expect(a.last('reveal')).toBeUndefined();
    await sleep(OPTS.firstLockMs + 10);
    // 민지 틀림 → 잠김, 공개 안 됨, 다른 사람에게 '냈음(=틀림)'만 보임
    hub.message(b, { t: 'answer', qi: 0, value: wrong(it0) });
    expect(c.last('progress')).toEqual({ t: 'progress', qi: 0, submitted: [u2] });
    expect(JSON.stringify(c.msgs)).not.toContain('"value"');
    expect(a.last('reveal')).toBeUndefined();
    hub.message(b, { t: 'answer', qi: 0, value: right(it0) });
    expect(b.last('error')!.code).toBe('twice');
    // 운영자 맞힘 → 그 자리에서 공개, 100점, 보너스 없음
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    const rv = c.last('reveal')!.r;
    expect(rv).toMatchObject({ qi: 0, winner: t.admin.id, why: 'first' });
    expect(rv.picks.find((p) => p.userId === t.admin.id)).toMatchObject({ correct: true, points: 100 });
    expect(rv.picks.find((p) => p.userId === u2)).toMatchObject({ correct: false, points: 0 });
    expect(rv.picks.find((p) => p.userId === u3)).toMatchObject({ value: null, points: 0 });
    expect(rv.scores[0]).toMatchObject({ userId: t.admin.id, correct: 1, rank: 1 });
    // 거의 동시에 맞힌 두 번째 사람은 late
    hub.message(c, { t: 'answer', qi: 0, value: right(it0) });
    expect(c.last('error')!.code).toBe('late');
    // 2번: 셋 다 틀림 → 시간 전에 바로 공개(allwrong)
    await until(() => a.last('question')?.q.qi === 1);
    await sleep(OPTS.firstLockMs + 10);
    const it1 = itemAt(no, 1);
    const t1 = Date.now();
    for (const x of [a, b, c]) hub.message(x, { t: 'answer', qi: 1, value: wrong(it1) });
    expect(a.last('reveal')!.r).toMatchObject({ qi: 1, winner: null, why: 'allwrong' });
    expect(Date.now() - t1).toBeLessThan(200);
    // 3번: 아무도 안 냄 → 시간 끝(time)
    await until(() => a.last('reveal')?.r.qi === 2, 3000);
    expect(a.last('reveal')!.r).toMatchObject({ winner: null, why: 'time' });
    for (const x of [a, b, c]) hub.message(x, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
    const bt = get<any>(t.ctx.db, 'SELECT * FROM battles WHERE room_no = ? ORDER BY id DESC LIMIT 1', no);
    expect(bt.mode).toBe('first');
    const top = get<any>(t.ctx.db, 'SELECT * FROM battle_players WHERE battle_id = ? AND user_id = ?', bt.id, t.admin.id);
    expect(top).toMatchObject({ rank: 1, score: 100, correct: 1, out_qi: null });
  }, 20000);
});

describe('C 생존전', () => {
  it('틀리면 탈락 · 구경자 답 거부 · 모두 틀리면 무탈락 · 끊긴 생존자 탈락 · 한 명 남으면 끝 · 순위 · DB out_qi', async () => {
    const { no, a, b, c } = startRoom({ mode: 'survive' });
    await until(() => a.last('question')?.q.qi === 0);
    const it0 = itemAt(no, 0);
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    hub.message(b, { t: 'answer', qi: 0, value: wrong(it0) });
    hub.message(c, { t: 'answer', qi: 0, value: right(it0) });
    const r0 = a.last('reveal')!.r;
    expect(r0).toMatchObject({ out: [u2], tie: false, aliveBefore: 3, alive: 2, last: false });
    expect(a.last('room')!.room.players.find((p) => p.id === u2)!.out).toBe(0);
    // 2번: 민지는 구경 → 답 거부, 남은 둘이 모두 틀림 → 바로 공개, 아무도 탈락 안 함
    await until(() => b.last('question')?.q.qi === 1);
    const it1 = itemAt(no, 1);
    hub.message(b, { t: 'answer', qi: 1, value: right(it1) });
    expect(b.last('error')!.code).toBe('spectator');
    hub.message(a, { t: 'answer', qi: 1, value: wrong(it1) });
    expect(a.last('reveal')?.r.qi).toBe(0);
    hub.message(c, { t: 'answer', qi: 1, value: wrong(it1) });
    const r1 = a.last('reveal')!.r;
    expect(r1).toMatchObject({ qi: 1, out: [], tie: true, aliveBefore: 2, alive: 2 });
    expect(r1.picks.find((p) => p.userId === u2)).toMatchObject({ spect: true, value: null });
    // 3번: 준호 연결 끊김 → 운영자만 내면 공개, 준호는 못 내서 탈락 → 한 명 남아 끝
    await until(() => a.last('question')?.q.qi === 2);
    hub.closed(c);
    hub.message(a, { t: 'answer', qi: 2, value: right(itemAt(no, 2)) });
    const r2 = a.last('reveal')!.r;
    expect(r2).toMatchObject({ qi: 2, out: [u3], tie: false, alive: 1, last: true });
    await until(() => !!a.last('end'));
    const end = a.last('end')!.end;
    expect(end.mode).toBe('survive');
    expect(end.total).toBe(3); expect(end.want).toBe(10);
    expect(end.ranking.map((r) => [r.userId, r.rank, r.out])).toEqual([[t.admin.id, 1, null], [u3, 2, 2], [u2, 3, 0]]);
    expect(end.questions[1]).toMatchObject({ tie: true, out: [] });
    expect(end.questions[2]).toMatchObject({ out: [u3], aliveBefore: 2 });
    const bm = b.last('end')!.end.mine;
    expect(bm.find((m) => m.qi === 1)).toMatchObject({ spect: true });
    const rows = all<any>(t.ctx.db, 'SELECT user_id, rank, out_qi FROM battle_players WHERE battle_id = ? ORDER BY rank', end.battleId);
    expect(rows.map((x) => [x.user_id, x.rank, x.out_qi])).toEqual([[t.admin.id, 1, null], [u3, 2, 2], [u2, 3, 0]]);
    expect(get<any>(t.ctx.db, 'SELECT n, mode FROM battles WHERE id = ?', end.battleId)).toMatchObject({ n: 3, mode: 'survive' });
    // 끝나면 대기실, 탈락 표시는 풀린다
    expect(a.last('room')!.room.state).toBe('waiting');
    expect(a.last('room')!.room.players.every((p) => p.out == null)).toBe(true);
    for (const x of [a, b]) hub.message(x, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
  }, 20000);

  it('문제가 다 떨어지면 남은 사람 공동 생존, 순위는 맞힌 수 → 답 시간 합', async () => {
    const { no, a, b, c } = startRoom({ mode: 'survive', n: 2 });
    for (let qi = 0; qi < 2; qi++) {
      await until(() => a.last('question')?.q.qi === qi);
      const it = itemAt(no, qi);
      hub.message(c, { t: 'answer', qi, value: qi === 0 ? wrong(it) : right(it) });   // 준호: 1번에서 탈락 → 2번은 거부
      if (qi === 0) await sleep(5);
      hub.message(b, { t: 'answer', qi, value: right(it) });
      await sleep(5);
      hub.message(a, { t: 'answer', qi, value: right(it) });
    }
    await until(() => !!a.last('end'));
    const end = a.last('end')!.end;
    expect(end.total).toBe(2);
    expect(end.ranking.map((r) => [r.userId, r.out])).toEqual([[u2, null], [t.admin.id, null], [u3, 0]]);
    expect(end.ranking[0].okMs).toBeLessThan(end.ranking[1].okMs);
    for (const x of [a, b, c]) hub.message(x, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
  }, 20000);
});

describe('중계 (관전 전용, 12-21)', () => {
  const watcher = (userId = u3) => {
    const msgs: BattleWatchMsg[] = [];
    const w: Watcher & { msgs: BattleWatchMsg[]; closedN: number; last: <T extends BattleWatchMsg['t']>(t: T) => Extract<BattleWatchMsg, { t: T }> | undefined } = {
      userId, roomNo: null, msgs, closedN: 0,
      send: (m) => { msgs.push(JSON.parse(JSON.stringify(m))); },
      close: () => { w.closedN++; },
      last: (tt) => [...msgs].reverse().find((m) => m.t === tt) as any,
    };
    return w;
  };
  const cfg = () => ({ subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 10, sec: 15, max: 3, visible: true });

  it('관전자는 인원 · 준비 · 시작 조건에 안 들어가고, 참가자 메시지에 중계 정보가 없다', () => {
    const no = hub.create(t.admin.id, '운영자', { ...cfg(), mode: 'score' });
    const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지');
    for (const x of [a, b]) { hub.open(x); hub.message(x, { t: 'join', no }); }
    const ws = Array.from({ length: 5 }, () => watcher(u2));   // 참가자 본인 계정으로 열어도 참가 연결을 닫지 않음
    for (const w of ws) expect(hub.watch(w, no)).toBe(true);
    expect(b.closedN).toBe(0);
    expect(hub.summary(hub.rooms.get(no)!).count).toBe(2);
    expect(hub.liveRooms()[0]).toMatchObject({ count: 2 });
    expect(a.last('room')!.room.players.length).toBe(2);
    expect(JSON.stringify(a.msgs)).not.toMatch(/watchers|관전|중계/);
    hub.message(a, { t: 'start' });   // 민지가 아직 준비 안 함 → 관전자가 있어도 시작 못 함
    expect(a.last('error')!.code).toBe('not-ready');
    hub.message(b, { t: 'ready', on: true });
    hub.message(a, { t: 'start' });
    expect(hub.rooms.get(no)!.state).toBe('countdown');
    for (const x of [a, b]) hub.message(x, { t: 'leave' });
  });

  it('공개 전에는 정답 · 해설 · 고른 답이 없고, 공개 때 참가자와 같은 내용 + 해설, 관전자 메시지는 무시', async () => {
    const { no, a, b, c } = startRoom({ mode: 'score' });
    const w = watcher();
    expect(hub.watch(w, no)).toBe(true);
    await until(() => w.last('question')?.q.qi === 0);
    const it0 = itemAt(no, 0);
    // 관전자가 보낸 어떤 메시지도 방에 영향 없음
    for (const m of [{ t: 'answer', qi: 0, value: right(it0) }, { t: 'ready', on: true }, { t: 'kick', userId: u2 }, { t: 'chat', text: 'hi' }, { t: 'start' }, { t: 'leave' }, { t: 'config', config: { watch: false } }]) hub.watchMessage(w, m);
    expect(hub.rooms.get(no)!.config.watch).toBe(true);
    expect([...(hub.rooms.get(no) as any).players.values()].some((p: any) => p.answers.has(0))).toBe(false);
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    hub.message(b, { t: 'answer', qi: 0, value: wrong(it0) });
    await sleep(5);
    expect(w.last('progress')).toEqual({ t: 'progress', qi: 0, submitted: expect.arrayContaining([t.admin.id, u2]) });
    // 늦게 들어온 관전자도 같은 규칙
    const late = watcher();
    hub.watch(late, no);
    for (const x of [w, late]) {
      const pre = JSON.stringify(x.msgs);
      expect(x.last('reveal')).toBeUndefined();
      expect(pre).not.toContain('"answer"'); expect(pre).not.toContain('"display"'); expect(pre).not.toContain('"explanation"'); expect(pre).not.toContain('"picks"'); expect(pre).not.toContain('"value"');
      expect(x.last('watch')!.room.game!.scores.every((s) => s.score === 0)).toBe(true);
    }
    hub.message(c, { t: 'answer', qi: 0, value: right(it0) });   // 모두 냄 → 공개
    await until(() => !!w.last('reveal') && !!late.last('reveal'));
    const rv = w.last('reveal')!.r;
    expect(rv).toEqual({ ...c.last('reveal')!.r, nextMs: rv.nextMs });
    expect(rv.explanation).toBe(c.last('reveal')!.r.explanation);
    for (const x of [a, b, c]) hub.message(x, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
    expect(w.last('left')).toMatchObject({ reason: 'closed' }); expect(w.closedN).toBe(1);
  }, 20000);

  it('경기 도중 늦게 들어오면 현재 문항만, 끝나면 결과를 받고 대기 중 늦게 와도 결과', async () => {
    const { no, a, b, c } = startRoom({ mode: 'score', n: 2 });
    await until(() => a.last('question')?.q.qi === 0);
    const w = watcher(); hub.watch(w, no);
    expect(w.msgs.map((m) => m.t)).toEqual(['watch', 'question']);
    expect(JSON.stringify(w.msgs)).not.toContain('explanation');
    for (const x of [a, b, c]) hub.message(x, { t: 'answer', qi: 0, value: right(itemAt(no, 0)) });
    await until(() => a.last('question')?.q.qi === 1);
    for (const x of [a, b, c]) hub.message(x, { t: 'answer', qi: 1, value: right(itemAt(no, 1)) });
    await until(() => !!w.last('end'));
    expect(w.last('end')!.end).not.toHaveProperty('mine');
    expect(w.last('end')!.end.questions.length).toBe(2);
    const late = watcher(); hub.watch(late, no);
    expect(late.last('end')!.end.ranking.length).toBe(3);
    for (const x of [a, b, c]) hub.message(x, { t: 'leave' });
  }, 20000);

  it('중간에 모두 나가 끝나도 공개 안 된 문항 정답은 안 나감', async () => {
    const { no, a, b, c } = startRoom({ mode: 'score', n: 3 });
    await until(() => a.last('question')?.q.qi === 0);
    const w = watcher(); hub.watch(w, no);
    for (const x of [a, b, c]) hub.message(x, { t: 'leave' });
    await until(() => !hub.rooms.has(no));
    expect(JSON.stringify(w.msgs)).not.toMatch(/"answer"|"display"/);
  }, 20000);

  it('중계 꺼진 방은 거부 · 설정 바꾸면 관전자 정리 · 방당 상한 · 없는 방', () => {
    const off = hub.create(t.admin.id, '운영자', { ...cfg(), mode: 'score', watch: false });
    const w0 = watcher(); expect(hub.watch(w0, off)).toBe(false);
    expect(w0.last('error')!.code).toBe('no-watch');
    expect(hub.summary(hub.rooms.get(off)!).watch).toBe(false);
    const w1 = watcher(); expect(hub.watch(w1, '0000')).toBe(false); expect(w1.last('error')!.code).toBe('no-room');
    const no = hub.create(t.admin.id, '운영자', { ...cfg(), mode: 'score' });   // 옛 설정(watch 없음)은 켬
    expect(hub.rooms.get(no)!.config.watch).toBe(true);
    const a = fake(t.admin.id, '운영자'); hub.open(a); hub.message(a, { t: 'join', no });
    const ws = Array.from({ length: 50 }, () => watcher());
    for (const w of ws) expect(hub.watch(w, no)).toBe(true);
    const over = watcher(); expect(hub.watch(over, no)).toBe(false); expect(over.last('error')!.code).toBe('watch-full');
    hub.message(a, { t: 'config', config: { watch: false } });
    expect(hub.rooms.get(no)!.config.watch).toBe(false);
    expect(ws.every((w) => w.closedN === 1 && w.last('left')!.reason === 'off')).toBe(true);
    expect(JSON.stringify(a.msgs)).not.toMatch(/관전|중계/);
    hub.message(a, { t: 'leave' });
  });
});

describe('다음 판 대기자 (12-21)', () => {
  let u4 = 0, u5 = 0;
  beforeAll(() => {
    u4 = createUser(t.ctx, { username: 'seoyeon', nickname: '서연', password: 'password1' }).id;
    u5 = createUser(t.ctx, { username: 'dohyun', nickname: '도현', password: 'password1' }).id;
  });
  const two = (cfg: Record<string, unknown>) => {
    const no = hub.create(t.admin.id, '운영자', { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 2, sec: 15, max: 3, visible: true, ...cfg });
    const a = fake(t.admin.id, '운영자'), b = fake(u2, '민지');
    for (const x of [a, b]) { hub.open(x); hub.message(x, { t: 'join', no }); }
    hub.message(b, { t: 'ready', on: true });
    hub.message(a, { t: 'start' });
    return { no, a, b };
  };
  const room = (no: string) => hub.rooms.get(no) as any;

  it('경기 중 들어오면 대기자 · 공개 판정 · 점수 · 기록에 안 들어감 · 공개 전 정답 없음 · 요청 거부 · 자리 예약 · 끝나면 참가자로', async () => {
    const { no, a, b } = two({ mode: 'score' });
    await until(() => a.last('question')?.q.qi === 0);
    const d = fake(u4, '서연'); hub.open(d);
    hub.message(d, { t: 'join', no });
    expect(d.last('error')).toBeUndefined();
    const dv = d.last('room')!.room;
    expect(dv.queued).toBe(true); expect(dv.queue).toBe(1);
    expect(dv.players.map((p) => p.id)).not.toContain(u4);
    expect(room(no).players.has(u4)).toBe(false);
    expect(a.last('room')!.room.queue).toBe(1); expect(a.last('room')!.room.queued).toBeUndefined();
    expect(d.last('question')).toMatchObject({ q: { qi: 0 }, mine: null });
    expect(hub.summary(room(no))).toMatchObject({ count: 2, queue: 1, state: 'question' });
    // 대기자 요청은 모두 거부
    const it0 = itemAt(no, 0);
    hub.message(d, { t: 'answer', qi: 0, value: right(it0) }); expect(d.last('error')!.code).toBe('queued');
    hub.message(d, { t: 'ready', on: true }); expect(d.last('error')!.code).toBe('queued');
    hub.message(d, { t: 'start' }); expect(d.last('error')!.code).toBe('queued');
    hub.message(d, { t: 'item', qi: 0, slot: 0 }); expect(d.last('error')!.code).toBe('queued');
    hub.message(d, { t: 'chat', text: '안녕' }); expect(d.last('error')!.code).toBe('chat-closed');
    expect(a.msgs.some((m) => m.t === 'chat' && m.msg.text === '안녕')).toBe(false);
    // 자리 예약: 참가 2 + 대기 1 = 최대 3 → 더 못 들어옴
    const e = fake(u5, '도현'); hub.open(e);
    hub.message(e, { t: 'join', no }); expect(e.last('error')!.code).toBe('full');
    // 같은 사람이 다시 join 해도 중복 안 됨
    hub.message(d, { t: 'join', no });
    expect(room(no).queue.size).toBe(1); expect(room(no).players.size).toBe(2);
    // 참가자 한 명이 내면 공개 전: 대기자에게 정답 · 고른 답 · 해설 없음
    hub.message(a, { t: 'answer', qi: 0, value: right(it0) });
    await sleep(5);
    expect(d.last('progress')).toMatchObject({ qi: 0, submitted: [t.admin.id] });
    const pre = JSON.stringify(d.msgs);
    for (const k of ['"answer"', '"display"', '"explanation"', '"picks"', '"value"', '"answers"', '"hint"']) expect(pre).not.toContain(k);
    // 참가자가 모두 내면 대기자를 기다리지 않고 바로 공개
    hub.message(b, { t: 'answer', qi: 0, value: wrong(it0) });
    await until(() => !!d.last('reveal'));
    const rv = d.last('reveal')!.r;
    expect(rv.picks.map((p) => p.userId).sort()).toEqual([t.admin.id, u2].sort());
    expect(rv.scores.map((s) => s.userId)).not.toContain(u4);
    expect(rv).toEqual({ ...a.last('reveal')!.r, nextMs: rv.nextMs });
    // 대기자가 나가면 자리 반환 → 다른 사람이 대기로 들어옴
    hub.message(d, { t: 'leave' });
    expect(d.last('left')).toEqual({ t: 'left', reason: 'leave' });
    expect(room(no).queue.size).toBe(0);
    hub.message(e, { t: 'join', no });
    expect(e.last('room')!.room.queued).toBe(true);
    await until(() => a.last('question')?.q.qi === 1);
    expect(e.last('question')).toMatchObject({ q: { qi: 1 }, mine: null });
    const it1 = itemAt(no, 1);
    for (const x of [a, b]) hub.message(x, { t: 'answer', qi: 1, value: right(it1) });
    await until(() => !!e.last('end'));
    // 대기자 결과: 내 답 없음, 순위엔 참가자만 · DB 기록에도 참가자만
    const end = e.last('end')!.end;
    expect(end.mine).toEqual([]);
    expect(end.ranking.map((r) => r.userId).sort()).toEqual([t.admin.id, u2].sort());
    expect(all<any>(t.ctx.db, 'SELECT user_id FROM battle_players WHERE battle_id = ?', end.battleId).map((x) => x.user_id).sort()).toEqual([t.admin.id, u2].sort());
    expect(all<any>(t.ctx.db, 'SELECT 1 FROM battle_answers WHERE battle_id = ? AND user_id = ?', end.battleId, u5).length).toBe(0);
    // 결과(end) 다음에 대기실 room: 일반 참가자, 준비 꺼짐
    const ei = e.msgs.findIndex((m) => m.t === 'end');
    const after = e.msgs.slice(ei).find((m) => m.t === 'room') as Extract<BattleServerMsg, { t: 'room' }>;
    expect(after.room.state).toBe('waiting'); expect(after.room.queued).toBeUndefined(); expect(after.room.queue).toBe(0);
    expect(after.room.players.find((p) => p.id === u5)).toMatchObject({ me: true, ready: false, conn: 'on' });
    expect(room(no).players.get(u5).ready).toBe(false);
    // 이제 참가자로 준비 · 채팅 가능
    hub.message(e, { t: 'ready', on: true });
    expect(e.last('room')!.room.players.find((p) => p.id === u5)!.ready).toBe(true);
    for (const x of [a, b, e]) hub.message(x, { t: 'leave' });
    expect(hub.rooms.has(no)).toBe(false);
  }, 20000);

  it('대기자 끊김: 30초(여기선 dropMs) 안에 다시 오면 대기 그대로, 넘으면 자리 반환 · 참가자가 모두 기권하면 대기자가 이어받음', async () => {
    const { no, a, b } = two({ mode: 'survive', n: 3 });
    await until(() => a.last('question')?.q.qi === 0);
    const d = fake(u4, '서연'); hub.open(d); hub.message(d, { t: 'join', no });
    hub.closed(d);
    expect(room(no).queue.get(u4).conn).toBe('drop');
    expect(hub.summary(room(no)).queue).toBe(1);   // 자리는 잡아 둠
    const d2 = fake(u4, '서연'); hub.open(d2); hub.message(d2, { t: 'join', no });
    expect(d2.last('room')!.room.queued).toBe(true);
    expect(d2.last('question')).toMatchObject({ q: { qi: 0 }, mine: null });
    expect(room(no).queue.size).toBe(1);
    // 생존전: 대기자는 생존자 수 · 탈락 판정에 안 들어감
    expect(hub.summary(room(no)).alive).toBe(2);
    hub.closed(d2);
    await sleep(OPTS.dropMs + 60);
    expect(room(no).queue.size).toBe(0);
    // 다시 대기로 들어온 뒤 참가자가 모두 기권 → 결과 받고 대기자가 참가자 · 방장
    const d3 = fake(u4, '서연'); hub.open(d3); hub.message(d3, { t: 'join', no });
    expect(d3.last('room')!.room.queued).toBe(true);
    for (const x of [a, b]) hub.message(x, { t: 'leave' });
    expect(d3.last('end')).toBeTruthy();
    expect(hub.rooms.has(no)).toBe(true);
    expect(d3.last('room')!.room).toMatchObject({ state: 'waiting', hostId: u4 });
    hub.message(d3, { t: 'leave' });
    expect(hub.rooms.has(no)).toBe(false);
  }, 20000);

  it('방이 닫히면 대기자에게도 안내', async () => {
    const { no, a, b } = two({ mode: 'score' });
    await until(() => a.last('question')?.q.qi === 0);
    const d = fake(u4, '서연'); hub.open(d); hub.message(d, { t: 'join', no });
    (hub as any).close(room(no), 'restart');
    expect(d.last('left')).toEqual({ t: 'left', reason: 'restart' });
    expect(d.roomNo).toBeNull();
    void b;
  });
});

describe('D 아이템전 (12-21)', () => {
  const room = (no: string) => hub.rooms.get(no) as any;
  const setSlots = (no: string, uid: number, slots: (string | null)[]) => { room(no).players.get(uid).slots = slots.slice(); };
  const slotsOf = (no: string, uid: number) => room(no).players.get(uid).slots as (string | null)[];
  /** 아이템전 방 + 문항을 시험용으로 바꿔 둔다: 0 객관식 4지(정답 2, 힌트) · 1 OX(힌트 없음) · 2 객관식 3지(정답 0) · 그 뒤 OX */
  function itemRoom() {
    const x = startRoom({ mode: 'item' });
    const pool = battleItems(t.ctx, subject, exam, { kind: 'set', paths: [setPath] }, new Set());
    const base = (i: number) => ({ itemId: pool[i].item.itemId, category: 'c', explanation: '', source: '' });
    const items: Item[] = [
      { ...base(0), type: 'choice', question: 'q0', choices: ['가', '나', '다', '라'], answerIndex: 2, hint: '비밀힌트H0' } as Item,
      { ...base(1), type: 'ox', question: 'q1', answer: true } as Item,
      { ...base(2), type: 'choice', question: 'q2', choices: ['가', '나', '다'], answerIndex: 0 } as Item,
      ...[3, 4, 5].map((i) => ({ ...base(i), type: 'ox', question: 'q' + i, answer: false } as Item)),
    ];
    room(x.no).items = items.map((item, i) => ({ item, setTitle: 's', subject, id: pool[i].item.itemId, unit: '1' }));
    return x;
  }
  const W = () => {
    const msgs: BattleWatchMsg[] = [];
    return { userId: u3, roomNo: null as string | null, msgs, send: (m: BattleWatchMsg) => { msgs.push(JSON.parse(JSON.stringify(m))); }, close: () => {} };
  };
  const done = async (no: string, xs: ReturnType<typeof fake>[]) => { for (const x of xs) hub.message(x, { t: 'leave' }); await until(() => !hub.rooms.has(no)); };

  it('다른 방식에서는 아이템 메시지 거부', async () => {
    const { no, a, b, c } = startRoom({ mode: 'score' });
    await until(() => a.last('question')?.q.qi === 0);
    hub.message(a, { t: 'item', qi: 0, slot: 0 });
    expect(a.last('error')!.code).toBe('no-item');
    expect(a.msgs.some((m) => m.t === 'items')).toBe(false);
    expect(b.msgs.some((m) => m.t === 'itemUse')).toBe(false);
    expect(a.last('room')!.room.game!.held).toBeUndefined();
    await done(no, [a, b, c]);
  });

  it('맞히면 상자 · 2칸 상한 · 미보유 · 문항당 1회 · 낸 뒤 거부 · 방패는 직접 못 씀 · 두 배(맞음 2배, 틀림 0)', async () => {
    const { no, a, b, c } = itemRoom();
    await until(() => a.last('question')?.q.qi === 0);
    expect(a.last('items')!.me).toMatchObject({ qi: 0, slots: [null, null], used: null });
    hub.message(a, { t: 'item', qi: 0, slot: 0 });
    expect(a.last('error')).toMatchObject({ code: 'item' });
    hub.message(a, { t: 'answer', qi: 0, value: 2 }); hub.message(b, { t: 'answer', qi: 0, value: 2 }); hub.message(c, { t: 'answer', qi: 0, value: 0 });
    const r0 = a.last('reveal')!.r;
    expect(r0.gain!.map((g) => g.userId).sort()).toEqual([t.admin.id, u2].sort());
    expect(slotsOf(no, t.admin.id).filter(Boolean).length).toBe(1);
    expect(slotsOf(no, u3)).toEqual([null, null]);
    expect(r0.held!.find((h) => h.userId === u2)!.items.filter(Boolean).length).toBe(1);
    // 2번(OX)
    await until(() => a.last('question')?.q.qi === 1);
    setSlots(no, t.admin.id, ['double', 'shield']); setSlots(no, u2, ['hint', 'time']); setSlots(no, u3, ['double', null]);
    hub.message(a, { t: 'item', qi: 1, slot: 0 });
    expect(a.last('items')!.me).toMatchObject({ used: 'double', double: true, slots: [null, 'shield'] });
    expect(b.last('itemUse')!.ev).toMatchObject({ userId: t.admin.id, kind: 'double', target: null });
    hub.message(a, { t: 'item', qi: 1, slot: 1 });
    expect(a.last('error')!.text).toContain('문항당 하나');
    hub.message(b, { t: 'item', qi: 1, slot: 0 });   // 0칸 힌트: OX 문항엔 힌트가 없음
    expect(b.last('error')!.text).toContain('힌트가 없어요');
    expect(slotsOf(no, u2)).toEqual(['hint', 'time']);
    hub.message(b, { t: 'item', qi: 1, slot: 5 });
    expect(b.last('error')!.code).toBe('item');
    hub.message(c, { t: 'item', qi: 1, slot: 0 });
    hub.message(c, { t: 'answer', qi: 1, value: false });   // 틀림
    hub.message(c, { t: 'item', qi: 1, slot: 0 });
    expect(c.last('error')!.text).toContain('답을 낸 뒤');
    hub.message(a, { t: 'answer', qi: 1, value: true });
    hub.message(b, { t: 'answer', qi: 1, value: true });
    const r1 = a.last('reveal')!.r;
    const pa = r1.picks.find((x) => x.userId === t.admin.id)!, pb = r1.picks.find((x) => x.userId === u2)!, pc = r1.picks.find((x) => x.userId === u3)!;
    expect(pa).toMatchObject({ correct: true, item: 'double' });
    expect(pa.points).toBe(2 * battlePoints(true, 600 - pa.ms!, 600));
    expect(pb.points).toBe(battlePoints(true, 600 - pb.ms!, 600));
    expect(pc).toMatchObject({ correct: false, points: 0, item: 'double' });
    // 맞힌 둘 다 상자: 칸이 꽉 찬 민지는 먼저 얻은 힌트를 버리고 뒤에 새 아이템, 운영자는 남은 방패를 앞으로 당기고 뒤에
    const gm = r1.gain!.find((g) => g.userId === u2)!, ga = r1.gain!.find((g) => g.userId === t.admin.id)!;
    expect(r1.gain!.map((g) => g.userId).sort()).toEqual([t.admin.id, u2].sort());
    expect(gm.dropped).toBe('hint');
    expect(ga.dropped).toBeUndefined();
    expect(slotsOf(no, u2)).toEqual(['time', gm.kind]);
    expect(slotsOf(no, t.admin.id)).toEqual(['shield', ga.kind]);
    await until(() => a.last('question')?.q.qi === 2);
    hub.message(a, { t: 'item', qi: 1, slot: 0 });   // 지난 문항
    expect(a.last('error')!.code).toBe('item');
    expect(room(no).players.get(t.admin.id)).toMatchObject({ usedN: 1, got: 2 });
    await done(no, [a, b, c]);
  }, 20000);

  it('반 지우기는 오답만 · 쓴 사람에게만, 힌트도 쓴 사람에게만 (다른 참가자 · 중계엔 누가 무엇을 썼는지만) · 비객관식 거부', async () => {
    const { no, a, b, c } = itemRoom();
    const w = W();
    expect(hub.watch(w, no)).toBe(true);
    await until(() => a.last('question')?.q.qi === 0);
    setSlots(no, t.admin.id, ['halve', null]); setSlots(no, u3, [null, 'hint']);
    hub.message(a, { t: 'item', qi: 0, slot: 0 });
    const me = a.last('items')!.me;
    expect(me.removed.length).toBe(2);
    expect(me.removed).not.toContain(2);
    hub.message(c, { t: 'item', qi: 0, slot: 1 });
    expect(c.last('items')!.me.hint).toBe('비밀힌트H0');
    expect(c.last('items')!.me.removed).toEqual([]);
    // 다른 사람 · 중계: 지운 보기 · 힌트 내용 없음 (민지가 받은 items 는 자기 것: 빈 값)
    for (const m of b.msgs) if (m.t === 'items') expect(m.me).toMatchObject({ removed: [], hint: null });
    const others = JSON.stringify(b.msgs.filter((m) => m.t !== 'items')) + JSON.stringify(w.msgs) + JSON.stringify(a.msgs);
    expect(others).not.toContain('비밀힌트H0');
    expect(JSON.stringify(w.msgs)).not.toContain('"removed"');
    expect(JSON.stringify(b.msgs.filter((m) => m.t !== 'items'))).not.toContain('"removed"');
    expect(JSON.stringify(c.msgs.filter((m) => m.t !== 'items'))).not.toContain('"removed"');
    expect(w.msgs.filter((m) => m.t === 'itemUse').map((m) => (m as any).ev.kind)).toEqual(['halve', 'hint']);
    // 공개 전 메시지에 정답 번호가 없다
    for (const x of [a, b, c]) for (const k of ['"answerIndex"', '"answer"']) expect(JSON.stringify(x.msgs)).not.toContain(k);
    for (const x of [a, b, c]) hub.message(x, { t: 'answer', qi: 0, value: 2 });
    // 2번 OX: 반 지우기 거부(칸 그대로)
    await until(() => a.last('question')?.q.qi === 1);
    setSlots(no, u2, ['halve', null]);
    hub.message(b, { t: 'item', qi: 1, slot: 0 });
    expect(b.last('error')!.text).toContain('객관식에서만');
    expect(slotsOf(no, u2)).toEqual(['halve', null]);
    for (const x of [a, b, c]) hub.message(x, { t: 'answer', qi: 1, value: true });
    // 3번 객관식 3지: 1개만
    await until(() => a.last('question')?.q.qi === 2);
    setSlots(no, t.admin.id, ['halve', null]);
    hub.message(a, { t: 'item', qi: 2, slot: 0 });
    expect(a.last('items')!.me.removed.length).toBe(1);
    expect(a.last('items')!.me.removed).not.toContain(0);
    hub.unwatch(w);
    await done(no, [a, b, c]);
  }, 20000);

  it('시간 더: 공개가 그 사람 마감까지 늦춰지고, 다른 사람은 기본 마감 뒤 거부, 보너스는 늘어난 시간 기준', async () => {
    const { no, a, b, c } = itemRoom();
    await until(() => a.last('question')?.q.qi === 0);
    setSlots(no, t.admin.id, ['time', null]);
    hub.message(a, { t: 'item', qi: 0, slot: 0 });
    expect(a.last('items')!.me).toMatchObject({ extraMs: 800, limitMs: 1400 });
    expect(b.last('itemUse')!.ev).toMatchObject({ kind: 'time' });
    expect(b.last('itemUse')!.ev.leftMs).toBeGreaterThan(1000);
    hub.message(b, { t: 'answer', qi: 0, value: 2 });
    await sleep(700);   // 기본 마감(600ms) 지남
    expect(a.last('reveal')).toBeUndefined();
    hub.message(c, { t: 'answer', qi: 0, value: 2 });
    expect(c.last('error')!.code).toBe('late');
    hub.message(a, { t: 'answer', qi: 0, value: 2 });   // 운영자가 내면(준호는 마감 지남) 바로 공개
    const r0 = a.last('reveal')!.r;
    const pa = r0.picks.find((x) => x.userId === t.admin.id)!;
    expect(pa.ms!).toBeGreaterThan(600);
    expect(pa.points).toBe(battlePoints(true, 1400 - pa.ms!, 1400));
    expect(pa.points).toBeGreaterThan(100);
    // 2번: 시간 더 쓰고 아무도 안 내면 늘어난 마감에 공개
    await until(() => a.last('question')?.q.qi === 1);
    const t1 = Date.now();
    setSlots(no, u2, ['time', null]);
    hub.message(b, { t: 'item', qi: 1, slot: 0 });
    await until(() => a.last('reveal')?.r.qi === 1, 4000);
    expect(Date.now() - t1).toBeGreaterThan(1250);
    await done(no, [a, b, c]);
  }, 20000);

  it('흐림: 1위에게(내가 1위면 2위) 다음 문항 처음에 · 방패가 있으면 자동으로 막음', async () => {
    const { no, a, b, c } = itemRoom();
    await until(() => a.last('question')?.q.qi === 0);
    hub.message(a, { t: 'answer', qi: 0, value: 2 }); hub.message(b, { t: 'answer', qi: 0, value: 0 }); hub.message(c, { t: 'answer', qi: 0, value: 0 });
    await until(() => a.last('question')?.q.qi === 1);   // 운영자 1위, 민지 · 준호 공동 2위
    setSlots(no, u3, ['blur', null]); setSlots(no, t.admin.id, ['blur', null]); setSlots(no, u2, ['shield', 'hint']);
    hub.message(c, { t: 'item', qi: 1, slot: 0 });
    expect(a.last('itemUse')!.ev).toMatchObject({ userId: u3, kind: 'blur', target: t.admin.id, blocked: false });
    hub.message(a, { t: 'item', qi: 1, slot: 0 });   // 내가 1위 → 2위(민지)에게, 방패로 막힘
    expect(c.last('itemUse')!.ev).toMatchObject({ userId: t.admin.id, kind: 'blur', target: u2, blocked: true });
    expect(slotsOf(no, u2)).toEqual([null, 'hint']);
    expect(b.last('items')!.me.blocked).toBe(true);
    expect(c.last('itemUse')!.ev.held.find((h) => h.userId === u2)!.items).toEqual([null, 'hint']);
    for (const x of [a, b, c]) hub.message(x, { t: 'answer', qi: 1, value: true });
    await until(() => a.last('question')?.q.qi === 2);
    expect(a.last('items')!.me).toMatchObject({ qi: 2, blurBy: u3 });
    expect(a.last('items')!.me.blurMs).toBeGreaterThan(0);
    expect(b.last('items')!.me).toMatchObject({ qi: 2, blurBy: null, blurMs: 0, blocked: false });
    await done(no, [a, b, c]);
  }, 20000);

  it('다시 연결하면 보유 아이템 · 지운 보기 · 힌트 · 늘어난 마감 · 흐림을 다시 받음', async () => {
    const { no, a, b, c } = itemRoom();
    await until(() => a.last('question')?.q.qi === 0);
    setSlots(no, t.admin.id, ['halve', 'shield']); setSlots(no, u2, ['time', 'double']); setSlots(no, u3, ['hint', null]);
    hub.message(a, { t: 'item', qi: 0, slot: 0 });
    hub.message(b, { t: 'item', qi: 0, slot: 0 });
    hub.message(c, { t: 'item', qi: 0, slot: 0 });
    const removed = a.last('items')!.me.removed;
    for (const x of [a, b, c]) hub.closed(x);
    const a2 = fake(t.admin.id, '운영자'), b2 = fake(u2, '민지'), c2 = fake(u3, '준호');
    for (const x of [a2, b2, c2]) { hub.open(x); hub.message(x, { t: 'join', no }); }
    expect(a2.last('items')!.me).toMatchObject({ qi: 0, slots: [null, 'shield'], used: 'halve', removed });
    expect(b2.last('items')!.me).toMatchObject({ slots: [null, 'double'], used: 'time', extraMs: 800, limitMs: 1400 });
    expect(b2.last('question')!.q.limitMs).toBe(1400);
    expect(c2.last('items')!.me).toMatchObject({ used: 'hint', hint: '비밀힌트H0' });
    expect(a2.last('room')!.room.game!.uses!.map((u) => u.kind)).toEqual(['halve', 'time', 'hint']);
    expect(a2.last('room')!.room.game!.held!.find((h) => h.userId === u2)!.items).toEqual([null, 'double']);
    await done(no, [a2, b2, c2]);
  }, 20000);
});

describe('웹소켓', () => {
  let server: Server;
  let base = '';
  beforeAll(async () => {
    server = serve({ fetch: t.app.fetch, port: 0 }) as Server;
    await new Promise<void>((r) => server.once('listening', () => r()));
    attachShell(server, t.ctx);
    attachBattle(server, t.ctx);
    base = 'ws://127.0.0.1:' + (server.address() as AddressInfo).port;
  });
  afterAll(() => server?.close());

  const cookieOf = async (username: string, password: string) => {
    const res = await t.app.request('/api/auth/login', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
    return /qsid=[^;]+/.exec(res.headers.get('set-cookie') || '')![0];
  };
  function connect(headers: Record<string, string>): Promise<{ ws?: WebSocket; status?: number; msgs: any[] }> {
    return new Promise((resolve) => {
      const msgs: any[] = [];
      const ws = new WebSocket(base + '/api/battle/ws', { headers });
      ws.on('message', (raw) => msgs.push(JSON.parse(raw.toString())));
      ws.on('open', () => resolve({ ws, msgs }));
      ws.on('unexpected-response', (_req, res) => resolve({ status: res.statusCode, msgs }));
      ws.on('error', () => {});
    });
  }

  it('로그인 · Origin 확인, 두 명이 웹소켓으로 한 판', async () => {
    const ca = await cookieOf('admin', 'admin1234'), cb = await cookieOf('minji', 'password1');
    expect((await connect({ origin: ORIGIN })).status).toBe(401);
    expect((await connect({ origin: 'https://evil.example', cookie: ca })).status).toBe(403);
    const admin = await login(t.app);
    const made = await admin.post('/battle/rooms', { subject, exam, scope: { kind: 'set', paths: [setPath] }, n: 10, sec: 15, max: 4, mode: 'score', visible: true });
    expect(made.status).toBe(200);
    const no = made.json.no as string;
    expect((await admin.get('/battle/rooms')).json.length).toBe(0);   // 아무도 안 들어간 방은 목록에 없음
    const pool = await admin.get('/battle/pool?' + new URLSearchParams({ subject, exam }));
    expect(pool.json.total).toBeGreaterThan(0);
    expect(pool.json.users).toBe(get<{ n: number }>(t.ctx.db, "SELECT COUNT(*) AS n FROM users WHERE status = 'active'")!.n);
    const A = await connect({ origin: ORIGIN, cookie: ca }), B = await connect({ origin: ORIGIN, cookie: cb });
    const send = (x: typeof A, m: unknown) => x.ws!.send(JSON.stringify(m));
    const lastOf = (x: typeof A, tt: string) => [...x.msgs].reverse().find((m) => m.t === tt);
    send(A, { t: 'join', no }); await until(() => !!lastOf(A, 'room'));
    send(B, { t: 'join', no }); await until(() => lastOf(A, 'room')?.room.players.length === 2);
    expect((await admin.get('/battle/rooms')).json[0]).toMatchObject({ no, count: 2 });
    send(B, { t: 'ready', on: true }); await until(() => lastOf(A, 'room')?.room.players[1].ready === true);
    send(A, { t: 'start' });
    for (let qi = 0; qi < 10; qi++) {
      await until(() => lastOf(A, 'question')?.q.qi === qi && lastOf(B, 'question')?.q.qi === qi);
      const it = itemAt(no, qi);
      send(A, { t: 'answer', qi, value: right(it) });
      send(B, { t: 'answer', qi, value: qi % 2 ? right(it) : wrong(it) });
      await until(() => lastOf(B, 'reveal')?.r.qi === qi);
    }
    await until(() => !!lastOf(A, 'end') && !!lastOf(B, 'end'));
    const end = lastOf(B, 'end').end;
    expect(end.ranking[0].userId).toBe(t.admin.id);
    expect(end.ranking[1]).toMatchObject({ userId: u2, correct: 5 });
    expect(end.mine.filter((m: any) => m.correct).length).toBe(5);
    // 중계 연결: 참가 연결과 따로, 참가 연결을 닫지 않고, 보내도 무시
    const W = await new Promise<{ ws: WebSocket; msgs: any[] }>((resolve) => {
      const msgs: any[] = []; const ws = new WebSocket(base + '/api/battle/ws?watch=' + no, { headers: { origin: ORIGIN, cookie: ca } });
      ws.on('message', (raw) => msgs.push(JSON.parse(raw.toString()))); ws.on('open', () => resolve({ ws, msgs }));
    });
    await until(() => W.msgs.some((m) => m.t === 'watch'));
    W.ws.send(JSON.stringify({ t: 'start' }));
    await sleep(60);
    expect(A.ws!.readyState).toBe(WebSocket.OPEN);
    expect(W.msgs.find((m) => m.t === 'watch').room.no).toBe(no);
    W.ws.close();
    A.ws!.close(); B.ws!.close();
  }, 20000);
});
