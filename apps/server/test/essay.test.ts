import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { makeTestApp, login, memberClient } from './helpers.ts';
import { checkEssayResult } from '../src/essay.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
const PATH = 'C++프로그래밍/일반문제/C++프로그래밍_테스트_서술형.jsx';
const MIXED = 'C++프로그래밍/모의고사/C++프로그래밍_테스트_혼합.jsx';
const RUBRIC = [
  { id: 'R1', criterion: '출력을 1 3 6 으로 쓴다', points: 3 },
  { id: 'R2', criterion: 'throw 뒤 문장은 실행되지 않는다', points: 3 },
  { id: 'R3', criterion: '기반 클래스 catch 가 먼저 잡는다', points: 4 },
];
const ESSAY = { question: '출력과 이유를 쓰시오 (테스트)', modelAnswer: '출력은 1 3 6 이다.', rubric: RUBRIC, gradingNotes: 'R3 부분 2점', source: '12장 p.9' };

beforeAll(async () => {
  t = await makeTestApp();
  t.ctx.config.essayGraderToken = 'grader-secret';
  for (const [p, qs] of [[PATH, [ESSAY]], [MIXED, [{ question: 'OX 테스트 문항', answer: true, explanation: 'x' }, { ...ESSAY, question: '혼합 서술형 (테스트)' }]]] as const) {
    mkdirSync(join(t.sandbox.content, p, '..'), { recursive: true });
    writeFileSync(join(t.sandbox.content, p), `const META = ${JSON.stringify({ exam: '기말고사', unit: '12장', title: '테스트' })};\nconst QUESTIONS = ${JSON.stringify(qs)};\n`);
  }
  t.ctx.reloadNow();
}, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

const grader = (c: Awaited<ReturnType<typeof login>>, path: string, b: unknown) => c.raw('POST', path, b, { 'x-grader-token': 'grader-secret' });

describe('서술형 AI 채점', () => {
  it('브라우저용 문항에는 모범답안 · 기준표가 없고 만점만 있다', async () => {
    const c = await memberClient(t, 'es_a', '서술에이');
    const set = (await c.get('/content/set?path=' + encodeURIComponent(PATH))).json;
    expect(set.typeCounts.essay).toBe(1);
    const q = set.items[0];
    expect(q.type).toBe('essay');
    expect(q.points).toBe(10);
    expect(q.modelAnswer).toBeUndefined();
    expect(q.rubric).toBeUndefined();
    expect(q.gradingNotes).toBeUndefined();
  });

  it('채점기가 없으면 꺼짐(503), 연결되면 채점 → 결과 · 모범답안', async () => {
    const c = await memberClient(t, 'es_b', '서술비');
    const itemId = (await c.get('/content/set?path=' + encodeURIComponent(PATH))).json.items[0].itemId;
    expect((await c.get('/essay/status')).json).toEqual({ enabled: true, online: false, available: false });
    expect((await c.post('/essay/grade', { itemId, answer: '1 3 6' })).status).toBe(503);

    // 토큰이 틀리면 거절
    expect((await c.raw('POST', '/grader/claim', { waitMs: 0 }, { 'x-grader-token': 'nope' })).status).toBe(401);
    expect((await grader(c, '/grader/claim', { waitMs: 0, model: 'gemma4:31b', host: 'pc' })).json).toEqual({ job: null });
    expect((await c.get('/essay/status')).json.available).toBe(true);

    const answer = '출력은 1 3 6 입니다. throw 이후 코드는 실행되지 않습니다.';
    const job = (await c.post('/essay/grade', { itemId, answer })).json;
    expect(job.status).toBe('pending');
    const claim = (await grader(c, '/grader/claim', { waitMs: 0 })).json.job;
    expect(claim.id).toBe(job.id);
    expect(claim.prompt).toContain('<answer>');
    expect(claim.prompt).toContain('출력은 1 3 6 이다.');   // 모범답안은 채점기에만
    const out = { elements: [
      { id: 'R1', score: 3, verdict: '맞음', quote: '출력은 1 3 6 입니다.', reason: '맞아요' },
      { id: 'R2', score: 3, verdict: '맞음', quote: 'throw 이후 코드는 실행되지 않습니다.', reason: '맞아요' },
      { id: 'R3', score: 4, verdict: '맞음', quote: '답안에 없는 문장', reason: '지어냄' },   // 인용이 답에 없음 → 0점
    ], total: 10, feedback: '좋아요' };
    const res = (await grader(c, '/grader/result', { id: job.id, ok: true, output: JSON.stringify(out), model: 'gemma4:31b', sec: 2.4 })).json;
    expect(res.ok).toBe(true);
    expect(res.total).toBe(6);
    const done = (await c.get('/essay/jobs/' + job.id)).json;
    expect(done.status).toBe('done');
    expect(done.total).toBe(6);
    expect(done.elements.find((e: any) => e.id === 'R3')).toMatchObject({ score: 0, verdict: '틀림', quote: '' });
    expect(done.modelAnswer).toBe('출력은 1 3 6 이다.');

    // 같은 답(공백만 다름)은 저장된 결과를 바로 쓴다
    const again = (await c.post('/essay/grade', { itemId, answer: answer.replace(/ /g, '  ') })).json;
    expect(again.status).toBe('done');
    expect(again.total).toBe(6);

    // 다른 사람 채점 기록은 못 본다
    const other = await memberClient(t, 'es_c', '서술씨');
    expect((await other.get('/essay/jobs/' + job.id)).status).toBe(404);

    // 이의 → 최고 관리자 화면에 보이고 점수를 고칠 수 있다
    expect((await c.post(`/essay/jobs/${job.id}/appeal`, { body: 'R3 도 썼어요' })).json.appealStatus).toBe('open');
    const admin = await login(t.app);
    const av = (await admin.get('/admin/essay')).json;
    expect(av.openAppeals).toBe(1);
    expect(av.recent[0].id).toBe(job.id);
    const fixed = (await admin.put(`/admin/essay/jobs/${job.id}`, { scores: { R3: 2 }, note: '부분 인정', resolve: true })).json;
    expect(fixed.total).toBe(8);
    expect(fixed.appealStatus).toBe('resolved');
    expect((await c.get('/me/essay-stats')).json.find((x: any) => x.setPath === PATH)).toMatchObject({ graded: 1, max: 10 });
  });

  it('최고 관리자가 끄면 새 채점을 받지 않고, 일반 회원은 스위치를 못 건드린다', async () => {
    const c = await memberClient(t, 'es_d', '서술디');
    expect((await c.put('/admin/essay', { enabled: false })).status).toBe(403);
    const admin = await login(t.app);
    expect((await admin.put('/admin/essay', { enabled: false })).json).toMatchObject({ enabled: false, available: false });
    const itemId = (await c.get('/content/set?path=' + encodeURIComponent(PATH))).json.items[0].itemId;
    const r = await c.post('/essay/grade', { itemId, answer: '아무 답' });
    expect(r.status).toBe(503);
    expect(r.json.error).toContain('멈췄');
    expect((await admin.put('/admin/essay', { enabled: true })).json.enabled).toBe(true);
  });

  it('모르겠음은 채점기 없이 0점 + 모범답안', async () => {
    const c = await memberClient(t, 'es_e', '서술이');
    const itemId = (await c.get('/content/set?path=' + encodeURIComponent(PATH))).json.items[0].itemId;
    const j = (await c.post('/essay/giveup', { itemId })).json;
    expect(j).toMatchObject({ status: 'done', total: 0, max: 10, modelAnswer: '출력은 1 3 6 이다.' });
  });

  it('혼합 세트(모의고사): 서술형 답은 풀이 기록에서 빠지고, 나머지를 다 풀면 반영된다', async () => {
    const c = await memberClient(t, 'es_f', '서술에프');
    const set = (await c.get('/content/set?path=' + encodeURIComponent(MIXED))).json;
    const r = (await c.post('/sessions', {
      clientSessionId: 'es-mixed', kind: 'set', subject: set.subject, exam: set.exam, setPath: MIXED, startedAt: Date.now() - 1000, finishedAt: Date.now(),
      answers: set.items.map((q: any) => ({ itemId: q.itemId, raw: q.type === 'ox' ? true : null })),   // 서술형은 건너뜀
    })).json;
    expect(r.counted).toBe(true);
    expect(r.total).toBe(1);
    expect(r.score).toBe(1);
  });

  it('결과 검사: 판정 없는 요소 0점, 점수 범위 밖은 잘라 냄, 형식이 아니면 null', () => {
    const q = { type: 'essay', question: 'x', category: '일반', itemId: 'x', rubric: RUBRIC } as any;
    const r = checkEssayResult(q, '1 3 6', { elements: [{ id: 'R1', score: 9, verdict: '맞음', quote: '1 3 6', reason: '' }], feedback: '' })!;
    expect(r.elements.map((e) => e.score)).toEqual([3, 0, 0]);
    expect(r.total).toBe(3);
    expect(r.warnings.length).toBe(3);
    expect(checkEssayResult(q, 'a', 'not json')).toBeNull();
  });
});
