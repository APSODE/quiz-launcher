// 계산형(numeric): 세트 내려받기 · 제출 채점(칸별 결과) · 기록 · 끝없이 풀기 · 풀던 기록 · AI 질문 · 신고 · 업로드 → 승인(훅 통과)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { itemPrint } from '@quiz/core';
import { all } from '../src/db.ts';
import { makeTestApp, login, memberClient } from './helpers.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
const SUBJECT = '확률및통계';
const PATH = `${SUBJECT}/모의고사/${SUBJECT}_테스트_계산형.jsx`;
const CI = {
  id: 'numci', type: 'numeric', category: '신뢰구간', question: '표본 25개, 표본평균 240, 모표준편차 10일 때 모평균의 95% 신뢰구간을 구하시오.',
  fields: [{ label: '하한', value: 236.08 }, { label: '상한', value: 243.92 }], hint: 'x̄ ± 1.96·σ/√n', explanation: '240 ± 1.96 × 2 = 240 ± 3.92', source: '8장 p.4',
};
const TEST = {
  id: 'numte', type: 'numeric', category: '가설검정', question: '유의수준 5%에서 H0: μ = 50 을 양측 검정하시오. 표본평균 52, σ = 4, n = 16.',
  fields: [{ label: '검정통계량 z', value: 2 }, { label: '결론', choices: ['H0 기각', 'H0 채택'], answer: 'H0 기각' }], hint: 'z = (x̄ − μ0)/(σ/√n)', explanation: 'z = 2 > 1.96 이므로 기각', source: '10장 p.7',
  tables: [{ label: 'z₀.₀₂₅', value: 1.96 }],
};
const CI_ID = 'id:numci', TE_ID = 'id:numte';
let n = 0;
const cid = () => `num-${Date.now()}-${n++}`;
const submit = (c: any, answers: { itemId: string; raw: unknown }[], kind = 'set') =>
  c.post('/sessions', { clientSessionId: cid(), kind, subject: SUBJECT, exam: '기말고사', ...(kind === 'set' ? { setPath: PATH } : {}), startedAt: Date.now() - 1000, finishedAt: Date.now(), answers });

beforeAll(async () => {
  t = await makeTestApp();
  mkdirSync(join(t.sandbox.content, PATH, '..'), { recursive: true });
  writeFileSync(join(t.sandbox.content, PATH), `const META = ${JSON.stringify({ exam: '기말고사', unit: '모의고사', title: '계산형 테스트' })};\nconst QUESTIONS = ${JSON.stringify([CI, TEST])};\n`);
  await t.ctx.reloadNow();
}, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

describe('계산형 문항', () => {
  it('세트에 계산형 수와 칸(fields)이 그대로 내려간다', async () => {
    const c = await memberClient(t, 'nu_a', '계산에이');
    const set = (await c.get('/content/set?path=' + encodeURIComponent(PATH))).json;
    expect(set.typeCounts).toMatchObject({ numeric: 2, ox: 0, short: 0 });
    expect(set.items.map((i: any) => i.type)).toEqual(['numeric', 'numeric']);
    expect(set.items[1].fields).toEqual(TEST.fields);
    expect(set.items[1].tables).toEqual(TEST.tables);
    expect(set.items[0].tables).toBeUndefined();
  });

  it('제출: 칸별 맞음/틀림을 돌려주고, 모든 칸이 맞아야 정답 · 같은 제출을 다시 보내도 칸별 결과가 같다', async () => {
    const c = await memberClient(t, 'nu_b', '계산비');
    const body = { clientSessionId: cid(), kind: 'set', subject: SUBJECT, exam: '기말고사', setPath: PATH, startedAt: Date.now() - 1000, finishedAt: Date.now(),
      answers: [{ itemId: CI_ID, raw: ['236.09', ' 243.92 '] }, { itemId: TE_ID, raw: ['2.02', 'H0 채택'] }] };
    const r = await c.post('/sessions', body);
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ counted: true, score: 1, total: 2 });
    expect(r.json.results).toEqual([{ itemId: CI_ID, correct: true, fields: [true, true] }, { itemId: TE_ID, correct: false, fields: [false, false] }]);
    const again = await c.post('/sessions', body);
    expect(again.json.duplicate).toBe(true);
    expect(again.json.results).toEqual(r.json.results);
    // 원래 답은 칸별 배열 그대로 저장
    const raws = all<{ raw_answer: string; correct: number }>(t.ctx.db, 'SELECT raw_answer, correct FROM session_answers WHERE session_id = ? ORDER BY seq', r.json.sessionId);
    expect(raws.map((x) => JSON.parse(x.raw_answer))).toEqual([['236.09', ' 243.92 '], ['2.02', 'H0 채택']]);
    expect(raws.map((x) => x.correct)).toEqual([1, 0]);
    // 선택 칸은 보기 번호로 내도 된다 · 한 칸만 틀리면 문항은 오답
    const r2 = await submit(c, [{ itemId: CI_ID, raw: ['236.08', '243.94'] }, { itemId: TE_ID, raw: [2, 0] }]);
    expect(r2.json.results).toEqual([{ itemId: CI_ID, correct: false, fields: [true, false] }, { itemId: TE_ID, correct: true, fields: [true, true] }]);
  });

  it('모양이 틀린 답은 오답으로 저장(배열 안 객체 · 문자열 하나)', async () => {
    const c = await memberClient(t, 'nu_c', '계산씨');
    const r = await submit(c, [{ itemId: CI_ID, raw: [{ x: 1 }, '243.92'] }, { itemId: TE_ID, raw: '2' }]);
    expect(r.json.results).toEqual([{ itemId: CI_ID, correct: false, fields: [false, false] }, { itemId: TE_ID, correct: false, fields: [false, false] }]);
    const raws = all<{ raw_answer: string }>(t.ctx.db, 'SELECT raw_answer FROM session_answers WHERE session_id = ? ORDER BY seq', r.json.sessionId);
    expect(raws.map((x) => JSON.parse(x.raw_answer))).toEqual([null, null]);
  });

  it('복습 일정 · 끝없이 풀기 · 오답 분석에 들어간다', async () => {
    const c = await memberClient(t, 'nu_d', '계산디');
    await submit(c, [{ itemId: CI_ID, raw: ['1', '2'] }, { itemId: TE_ID, raw: ['2', 'H0 기각'] }]);
    const q = '?' + new URLSearchParams({ subject: SUBJECT, exam: '기말고사' });
    const pool = (await c.get('/endless/pool' + q)).json;
    expect(pool.items.map((i: any) => i.itemId).sort()).toEqual([CI_ID, TE_ID].sort());
    expect(pool.items.find((i: any) => i.itemId === TE_ID).fields).toEqual(TEST.fields);
    expect(pool.state.find((s: any) => s.itemId === CI_ID)).toMatchObject({ n: 1, lastOk: false });
    const e = await submit(c, [{ itemId: CI_ID, raw: ['236.08', '243.92'] }], 'endless');
    expect(e.json).toMatchObject({ counted: true, score: 1, results: [{ itemId: CI_ID, correct: true, fields: [true, true] }] });
    const an = (await c.get('/me/analysis' + q)).json;
    expect(an.items.find((i: any) => i.itemId === CI_ID)).toMatchObject({ n: 2, wrong: 1, lastOk: true });
  });

  it('풀던 기록(이어서 풀기 · 시험 모드)에 칸별 답을 저장한다', async () => {
    const c = await memberClient(t, 'nu_e', '계산이');
    const items = (await c.get('/content/set?path=' + encodeURIComponent(PATH))).json.items;
    const p = { setPath: PATH, runId: 'nrun', startedAt: Date.now() - 1000, savedAt: Date.now(), exam: { limitMin: 50, usedMs: 10, overOk: false, later: [], cur: CI_ID },
      answers: [{ itemId: CI_ID, raw: ['236.08', null], print: itemPrint(items[0]) }, { itemId: TE_ID, raw: [null, null], print: itemPrint(items[1]) }] };
    expect((await c.put('/me/progress/set', p)).json.saved).toBe(true);
    const got = (await c.get('/me/progress/set?path=' + encodeURIComponent(PATH))).json.progress;
    expect(got.answers.map((a: any) => a.raw)).toEqual([['236.08', null], [null, null]]);
    expect((await c.get('/me/progress')).json[0]).toMatchObject({ setPath: PATH, answered: 1, total: 2 });   // 빈칸뿐인 답은 안 센다
    expect((await c.put('/me/progress/set', { ...p, savedAt: Date.now() + 5, answers: [{ itemId: CI_ID, raw: [{}], print: 'x' }] })).status).toBe(400);
  });

  it('AI 질문: 칸별 답을 받아 틀렸으면 "왜 틀렸어?", 정답 · 낸 답은 칸 이름과 함께 글로', async () => {
    const { askPrompt, rawAsText } = await import('../src/ask.ts');
    const admin = await login(t.app);
    const kinds = async (raw: unknown) => (await admin.post('/ask/item', { itemId: TE_ID, raw })).json.options.map((o: any) => o.kind);
    expect(await kinds(['2', 'H0 채택'])).toContain('why_wrong');
    expect(await kinds(['2', 'H0 기각'])).toContain('why_right');
    expect(await kinds([null, null])).toContain('why_right');   // 아무것도 안 적음
    expect((await admin.post('/ask/item', { itemId: TE_ID, raw: [{ a: 1 }] })).status).toBe(400);
    const q = t.ctx.content.item(TE_ID)!;
    expect(rawAsText(q, ['2.1', 1])).toBe('검정통계량 z = 2.1 · 결론 = H0 채택');
    expect(askPrompt(q, SUBJECT, { kind: 'why_wrong', wrong: rawAsText(q, ['2.1', 1]), question: '' })).toContain('정답: 검정통계량 z = 2 · 결론 = H0 기각');
    expect(askPrompt(q, SUBJECT, { kind: 'easier', wrong: '', question: '' })).toContain('분포표 값: z₀.₀₂₅ = 1.96');
  });

  it('신고 스냅샷의 정답은 칸별 정답 글', async () => {
    const c = await memberClient(t, 'nu_f', '계산에프');
    const rep = (await c.post('/reports', { itemId: CI_ID, type: '정답 오류', body: '상한 확인' })).json;
    const admin = await login(t.app);
    const list = (await admin.get('/admin/reports?status=open')).json;
    const mine = (Array.isArray(list) ? list : list.reports ?? list.items).find((r: any) => r.id === rep.id);
    expect(mine.snapshot.answer).toBe('하한 = 236.08 · 상한 = 243.92');
  });

  it('업로드: 확률및통계에 OX 를 섞으면 오류 · 계산형만이면 승인 후 커밋(훅 통과)', async () => {
    const c = await memberClient(t, 'nu_g', '계산지');
    const meta = { subject: SUBJECT, grade: 2, semester: 2, exam: '기말고사', kind: '일반문제', title: '계산형 업로드 테스트', unit: '7장' };
    const strip = ({ id: _id, ...q }: Record<string, unknown>) => q;
    const form = (data: unknown) => { const fd = new FormData(); fd.append('files', new File([JSON.stringify(data)], 'n.json', { type: 'application/json' })); return fd; };
    const mixed = await c.raw('POST', '/uploads/check', form({ meta, questions: [strip(CI), { category: 'c', question: '표본평균은 확률변수다.', answer: true, explanation: 'e' }] }));
    expect(mixed.json[0].ok).toBe(false);
    expect(mixed.json[0].messages.some((m: any) => m.level === 'error' && m.where === '2번' && m.message.includes('계산형'))).toBe(true);
    const odd = await c.raw('POST', '/uploads/check', form({ meta, questions: [{ ...strip(CI), question: '표본 25개, 평균 240 일 때 97% 신뢰구간을 구하시오.' }] }));
    expect(odd.json[0].ok).toBe(true);
    expect(odd.json[0].messages.some((m: any) => m.level === 'warn' && m.message.includes('신뢰수준 97%'))).toBe(true);

    const up = await c.raw('POST', '/uploads', form({ meta, questions: [strip(CI), strip(TEST)] }));
    expect(up.status).toBe(200);
    const admin = await login(t.app);
    const uploadId = up.json.upload.id, fileId = up.json.upload.files[0].id;
    const pv = (await admin.get(`/admin/uploads/${uploadId}/files/${fileId}/preview`)).json;
    expect(pv.typeCounts.numeric).toBe(2);
    const d = await admin.post(`/admin/uploads/${uploadId}/decide`, { files: [{ id: fileId, approve: true }] });
    expect(d.json.ok).toBe(true);
    expect(d.json.hookOutput).toMatch(/검사 통과/);   // tools/check.js 가 계산형을 받아들인다
    expect(existsSync(join(t.sandbox.content, `${SUBJECT}/일반문제/${SUBJECT}_계산형_업로드_테스트.jsx`))).toBe(true);
  });

  it('개념익히기 업로드: 승인하면 개념익히기 폴더에 커밋되고 목록에 그 종류로 나온다', async () => {
    const c = await memberClient(t, 'nu_h', '계산에이치');
    const meta = { subject: '운영체제', exam: '기말고사', kind: '개념익히기', title: '개념 종류 테스트', unit: '7장' };
    const fd = new FormData();
    fd.append('files', new File([JSON.stringify({ meta, questions: [{ category: 'c', question: '개념 종류 시험용 문항이다.', answer: true, explanation: 'e' }] })], 'c.json', { type: 'application/json' }));
    const up = await c.raw('POST', '/uploads', fd);
    expect(up.status).toBe(200);
    const admin = await login(t.app);
    const d = await admin.post(`/admin/uploads/${up.json.upload.id}/decide`, { files: [{ id: up.json.upload.files[0].id, approve: true }] });
    expect(d.json.ok).toBe(true);
    const s = t.ctx.content.data.sets.get('운영체제/개념익히기/운영체제_개념_종류_테스트.jsx');
    expect(s?.summary).toMatchObject({ kind: '개념익히기', unit: '7장', subject: '운영체제' });
  });
});
