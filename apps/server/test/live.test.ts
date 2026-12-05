import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync } from 'node:fs';
import { makeTestApp, memberClient, answersFor } from './helpers.ts';
import { kstDay, weekStartDay, STREAK_POINTS } from '../src/live.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
beforeAll(async () => { t = await makeTestApp(); }, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

const someSet = () => [...t.ctx.content.data.sets.values()].find((x) => x.summary.subject === '운영체제' && x.items.length >= 4)!;
const DAY = 86_400_000;
let cs = 0;

describe('지금 공부 중 · 이번 주 열공', () => {
  it('한국 시간 날짜 · 주 시작(월요일)', () => {
    // 2026-12-07(월) 00:30 KST = 2026-12-06 15:30 UTC
    const mon = Date.UTC(2026, 11, 6, 15, 30);
    expect(weekStartDay(mon)).toBe(kstDay(mon));
    expect(weekStartDay(mon - 3_600_000)).toBe(kstDay(mon) - 7);   // 일요일 23:30 KST 는 지난주
    expect(weekStartDay(mon + 4 * DAY)).toBe(kstDay(mon));
  });

  it('접속 신호 · 나는 빼고 · 나가면 빠짐 · 오늘 푼 사람 · 주간 점수와 연속 일수', async () => {
    const a = await memberClient(t, 'livea', '라이브에이');
    const b = await memberClient(t, 'liveb', '라이브비');
    const s = someSet();
    const set = s.summary;

    // 비가 세트를 연다 → 에이에게는 보이고, 비 자신에게는 안 보인다
    expect((await b.post('/live/ping', { setPath: set.path })).status).toBe(200);
    const la = (await a.get('/live')).json;
    expect(la.now).toEqual([{ nickname: '라이브비', subject: set.subject, exam: set.exam, setPath: set.path, since: expect.any(Number) }]);
    expect((await b.get('/live')).json.now).toEqual([]);
    expect((await b.post('/live/ping', { setPath: 'zz/없는세트.json' })).status).toBe(404);
    // 복습 화면(세트 없음)
    await b.post('/live/ping', { subject: set.subject, exam: set.exam });
    expect((await a.get('/live')).json.now[0].setPath).toBeNull();
    await b.post('/live/leave');
    expect((await a.get('/live')).json.now).toEqual([]);

    // 에이: 오늘 · 어제 · 그저께 세트를 끝까지 풀었다 → 연속 3일
    const now = Date.now();
    const wrong = 2;
    for (const at of [now - 2 * DAY, now - DAY, now]) {
      const r = await a.post('/sessions', { clientSessionId: 'lv-' + ++cs, kind: 'set', subject: set.subject, exam: set.exam, setPath: set.path, startedAt: at - 1000, finishedAt: at, answers: answersFor(s.items, wrong) });
      expect(r.json.counted).toBe(true);
    }
    // 부분 풀이는 연속 일수 · 점수에 안 들어간다
    await a.post('/sessions', { clientSessionId: 'lv-' + ++cs, kind: 'partial', subject: set.subject, exam: set.exam, startedAt: now - 3 * DAY, finishedAt: now - 3 * DAY, answers: answersFor(s.items.slice(0, 2)) });

    const wk = weekStartDay(now), today = kstDay(now);
    const days = [today - 2, today - 1, today];
    const inWeek = days.filter((d) => d >= wk);
    const perSet = s.items.filter((q) => q.type !== 'essay').length;
    const correctPerSet = answersFor(s.items, wrong).filter((_, i) => i % wrong !== 0).length;
    const lb = (await b.get('/live')).json;
    const row = lb.week.find((x: any) => x.nickname === '라이브에이');
    expect(row).toMatchObject({ streak: 3, items: perSet * inWeek.length, correct: correctPerSet * inWeek.length, online: false, me: false });
    expect(row.score).toBe(row.items + row.correct + STREAK_POINTS * inWeek.length);
    expect(lb.week[0].nickname).toBe('라이브에이');
    // 비는 점수가 없어도 자기 줄은 받는다(내 자리 표시)
    expect(lb.week.find((x: any) => x.me)).toMatchObject({ nickname: '라이브비', score: 0 });
    // 오늘 푼 사람
    expect(lb.today).toEqual([{ nickname: '라이브에이', subject: set.subject, exam: set.exam, at: expect.any(Number), items: perSet }]);
    // 지금 같은 과목을 풀고 있으면 '오늘 풀었음'에서는 빠지고 online 이 켜진다
    await a.post('/live/ping', { setPath: set.path });
    const lb2 = (await b.get('/live')).json;
    expect(lb2.today).toEqual([]);
    expect(lb2.week.find((x: any) => x.nickname === '라이브에이').online).toBe(true);
  });
});
