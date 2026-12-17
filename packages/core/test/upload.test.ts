import { describe, it, expect } from 'vitest';
import { checkUploadFile, uploadToJsx, parseJSX, validateCatalog, resolveReplaceIds, type UploadJson } from '../src/index.ts';

const catalog = validateCatalog([
  { subject: '운영체제', grade: 2, semester: 2, scope: { 기말고사: { rev: 3, units: ['8장'], include: [], exclude: ['Belady'], difficultyMix: { 기초: 3, 표준: 5, 심화: 2 } } } },
  { subject: '컴퓨터네트워크', grade: 2, semester: 2 },
]).catalog;
const ctx = { catalog, existing: [] };
const q = (i: number, extra: Record<string, unknown> = {}) => ({ category: '페이지 교체', question: `문제 ${i} 번 페이지 교체 설명 ${'가나다라마바사'.slice(0, i % 7)}${i}`, answer: i % 2 === 0, explanation: '해설', source: '8장 p.3', difficulty: '표준', ...extra });
const file = (questions: Record<string, unknown>[], meta: Record<string, unknown> = {}) => ({ meta: { subject: '운영체제', exam: '기말고사', kind: '일반문제', title: 't', unit: '8장', scopeRev: 3, ...meta }, questions });
const msgs = (r: { messages: { level: string; where: string; message: string }[] }) => r.messages.map((m) => `${m.level} ${m.where} ${m.message}`);

describe('업로드 · source · difficulty · scopeRev', () => {
  it('보기 앞 번호: "1. " · "2) " · "①" 은 오류, IP 주소 · 소수로 시작하는 보기는 통과', () => {
    const c = (choices: string[]) => q(1, { answer: 0, choices });
    const bad = checkUploadFile('a.json', file([c(['1. 가', '2. 나']), c(['①가', '②나']), c(['1) 가', '2) 나'])]), ctx);
    expect(msgs(bad).filter((x) => x.includes('보기 앞에 번호'))).toHaveLength(3);
    const ok = checkUploadFile('a.json', file([c(['200.20.1.0/24 ~ 200.20.4.0/24', '200.20.0.0/22']), c(['1.5배', '2.0배'])]), ctx);
    expect(msgs(ok).filter((x) => x.includes('보기 앞에 번호'))).toEqual([]);
  });
  it('모두 맞으면 경고 없음 (10문항 미만이면 비율 검사 안 함)', () => {
    const r = checkUploadFile('a.json', file([q(1), q(2, { difficulty: '기초' })]), ctx);
    expect(r.ok).toBe(true);
    expect(msgs(r)).toEqual([]);
  });
  it('잘못된 difficulty · source · scopeRev 는 오류', () => {
    const r = checkUploadFile('a.json', file([q(1, { difficulty: '어려움' }), q(2, { source: 3 })], { scopeRev: 0 }), ctx);
    expect(r.ok).toBe(false);
    const m = msgs(r);
    expect(m.some((x) => x.startsWith('error 1번 difficulty'))).toBe(true);
    expect(m.some((x) => x.startsWith('error 2번 source'))).toBe(true);
    expect(m.some((x) => x.startsWith('error meta scopeRev'))).toBe(true);
  });
  it('누락은 파일당 한 번 개수 요약 경고, scopeRev 없음 · 다름 경고', () => {
    const { source, difficulty, ...bare } = q(1);
    let r = checkUploadFile('a.json', file([bare, { ...bare, question: '다른 문제입니다 정말로' }], { scopeRev: undefined }), ctx);
    expect(r.ok).toBe(true);
    const m = msgs(r);
    expect(m.filter((x) => x.includes('difficulty 가 없는 문항 2개'))).toHaveLength(1);
    expect(m.filter((x) => x.includes('source(출처)가 없는 문항 2개'))).toHaveLength(1);
    expect(m.some((x) => x.startsWith('warn meta scopeRev 가 없습니다'))).toBe(true);
    r = checkUploadFile('a.json', file([q(1)], { scopeRev: 2 }), ctx);
    expect(msgs(r)).toEqual([expect.stringMatching(/^warn meta scopeRev 2 가 지금 기말고사 범위\(rev 3\)와 다릅니다/)]);
  });
  it('범위 밖 의심 (단원 · 제외 키워드) 은 문항별 경고', () => {
    const r = checkUploadFile('a.json', file([q(1, { question: 'Belady 의 이상 현상은 FIFO 에서 생긴다.' })], { unit: '7장' }), ctx);
    expect(r.ok).toBe(true);
    const m = msgs(r).filter((x) => x.includes('범위 밖 의심'));
    expect(m).toHaveLength(1);
    expect(m[0]).toMatch(/^warn 1번 범위 밖 의심: 단원 '7장'.*제외 항목 'Belady'/);
  });
  it('범위 없는 과목에 scopeRev 를 적으면 경고', () => {
    const r = checkUploadFile('a.json', file([q(1)], { subject: '컴퓨터네트워크' }), ctx);
    expect(msgs(r)).toEqual([expect.stringMatching(/등록된 범위가 없습니다/)]);
  });
  it('난이도 있는 문항 10개 이상이고 비율이 15%p 넘게 다르면 경고', () => {
    const many = Array.from({ length: 10 }, (_, i) => q(i, { difficulty: i < 7 ? '심화' : '표준' }));
    let r = checkUploadFile('a.json', file(many), ctx);
    expect(msgs(r).filter((x) => x.includes('난이도 비율'))).toHaveLength(1);
    const ok = Array.from({ length: 10 }, (_, i) => q(i, { difficulty: i < 3 ? '기초' : i < 8 ? '표준' : '심화' }));
    r = checkUploadFile('a.json', file(ok), ctx);
    expect(msgs(r).filter((x) => x.includes('난이도 비율'))).toEqual([]);
  });
  it('일반문제: unit 이 없으면 경고(오류 아님), 모의고사는 없어도 경고 없음', () => {
    const r = checkUploadFile('a.json', file([q(1)], { unit: undefined }), ctx);
    expect(r.ok).toBe(true);
    expect(r.messages.filter((m) => m.where === 'meta').map((m) => m.message)).toEqual([expect.stringMatching(/unit/)]);
    expect(checkUploadFile('a.json', file([q(1)], { kind: '모의고사', unit: undefined }), ctx).messages.filter((m) => m.where === 'meta')).toEqual([]);
  });
  it('개념익히기: 범위 비율 대신 5:4:1 로 검사하고, unit 이 없으면 경고', () => {
    const concept = Array.from({ length: 10 }, (_, i) => q(i, { difficulty: i < 5 ? '기초' : i < 9 ? '표준' : '심화' }));
    let r = checkUploadFile('a.json', file(concept, { kind: '개념익히기' }), ctx);
    expect(r.messages.filter((m) => m.level === 'error')).toEqual([]);
    expect(msgs(r).filter((x) => /난이도 비율|장별로/.test(x))).toEqual([]);
    const hard = Array.from({ length: 10 }, (_, i) => q(i, { difficulty: i < 3 ? '기초' : i < 8 ? '표준' : '심화' }));
    r = checkUploadFile('a.json', file(hard, { kind: '개념익히기', unit: undefined }), ctx);
    expect(msgs(r).filter((x) => /난이도 비율|장별로/.test(x))).toHaveLength(2);
  });
  it('JSX 출력: META.scopeRev · 문항 source · difficulty 를 쓰고 파서가 다시 읽는다', () => {
    const data = file([q(1)]) as unknown as UploadJson;
    const code = uploadToJsx(data, { uploaderUsername: 'u', uploaderNickname: 'n', date: '2026-11-20', assignIds: false });
    expect(code).toContain('"scopeRev":3');
    const p = parseJSX('운영체제/일반문제/x.jsx', code, { group: '운영체제' });
    expect(p.scopeRev).toBe(3);
    expect(p.questions[0].difficulty).toBe('표준');
    expect(p.questions[0].source).toBe('8장 p.3');
  });
});

describe('업로드 · rulesRev', () => {
  const rctx = { ...ctx, rules: { rev: 2, avoid: ['단축키'] } };
  it('잘못된 rulesRev 는 오류', () => {
    const r = checkUploadFile('a.json', file([q(1)], { rulesRev: 0 }), rctx);
    expect(msgs(r).some((x) => x.startsWith('error meta rulesRev'))).toBe(true);
    expect(checkUploadFile('a.json', file([q(1)], { rulesRev: '2' }), rctx).ok).toBe(false);
  });
  it('지금보다 낮을 때만 경고 · 없으면 경고 없음 · JSX 에는 안 남김', () => {
    expect(msgs(checkUploadFile('a.json', file([q(1)], { rulesRev: 1 }), rctx))).toEqual(['warn meta 옛 출제 규칙(rev 1) 기준 — 지금 rev 2. 바뀐 출제 규칙(내지 말 것)을 확인하세요.']);
    expect(msgs(checkUploadFile('a.json', file([q(1)], { rulesRev: 2 }), rctx))).toEqual([]);
    expect(msgs(checkUploadFile('a.json', file([q(1)]), rctx))).toEqual([]);
    expect(msgs(checkUploadFile('a.json', file([q(1)], { rulesRev: 1 }), ctx))).toEqual([]);
    const jsx = uploadToJsx(file([q(1)], { rulesRev: 2 }) as UploadJson, { uploaderUsername: 'u', uploaderNickname: 'n', date: 'd' });
    expect(jsx).not.toContain('rulesRev');
  });
});

describe('업로드 · 교체 (meta.replaces)', () => {
  const P = '운영체제/일반문제/운영체제_t.jsx';
  const orig = [
    { type: 'ox' as const, category: '페이지 교체', question: '그대로인 문제입니다 원본', answer: true, explanation: '해설', source: '8장 p.3', difficulty: '표준' as const, id: 'u1' },
    { type: 'ox' as const, category: '페이지 교체', question: '고칠 문제입니다 원본 글', answer: true, explanation: '해설', source: '8장 p.3', difficulty: '표준' as const, id: 'u2' },
    { type: 'ox' as const, category: '페이지 교체', question: 'id 없는 옛 문제입니다', answer: false, explanation: '해설', source: '8장 p.3', difficulty: '표준' as const },
    { type: 'ox' as const, category: '페이지 교체', question: '빠질 문제입니다 원본', answer: false, explanation: '해설', source: '8장 p.3', difficulty: '표준' as const, id: 'u4' },
  ];
  const target = { path: P, subject: '운영체제', kind: '일반문제' as const, exam: '기말고사', uploader: 'apsode', questions: orig };
  const rctx = { ...ctx, existing: orig.map((o) => ({ subject: '운영체제', path: P, question: o.question })), replaceTarget: (p: string) => (p === P ? target : null) };
  const base = (o: (typeof orig)[number]) => { const { type, id, ...r } = o; return r; };
  const up = () => file([
    base(orig[0]),                                                     // id 없이 같은 글 → u1 이어 감
    { ...base(orig[1]), id: 'u2', question: '고친 문제입니다 새 글로' },   // id 로 이어 감, 바뀜
    base(orig[2]),                                                     // id 없는 원본 → id 없이(해시 유지)
    q(9),                                                              // 새 문항
  ], { replaces: P });

  it('비교: 그대로 · 바뀜 · 새로 · 빠짐, 대상 세트와의 중복 경고는 없음', () => {
    const r = checkUploadFile('a.json', up(), { ...rctx, user: { username: 'apsode', admin: false } });
    expect(r.ok).toBe(true);
    expect(msgs(r).filter((x) => x.includes('비슷합니다'))).toEqual([]);
    expect(r.replace).toMatchObject({ path: P, kept: 2, changed: 1, added: 1, removed: 1 });
  });
  it('JSX: 원본 id 를 이어 가고, id 없던 문항은 id 없이, 새 문항만 새 id', () => {
    const code = uploadToJsx(up() as unknown as UploadJson, { uploaderUsername: 'admin', uploaderNickname: '관리자', date: '2026-12-03', replaceTarget: target });
    const p = parseJSX(P, code, { group: '운영체제' });
    expect(p.uploader).toBe('apsode');
    expect(p.questions.slice(0, 3).map((x) => x.id)).toEqual(['u1', 'u2', undefined]);
    expect(p.questions[3].id).toMatch(/^u[0-9a-z]+$/);
    expect(p.questions[3].id).not.toBe('u4');
    expect(code).not.toContain('replaces');
  });
  it('질문 글이 같은 원본 문항 둘(id 없음)은 둘 다 id 없이 이어 감', () => {
    const dup = { ...target, questions: [orig[2], { ...orig[2], answer: true }] };
    const ids = resolveReplaceIds([{ question: orig[2].question }, { question: orig[2].question }, { question: orig[2].question }], dup);
    expect(ids).toEqual([null, null, undefined]);
  });
  it('오류: 없는 세트 · 다른 사람 · 원본에 없는 id · kind 다름 · 교체가 아닌데 id', () => {
    expect(msgs(checkUploadFile('a.json', file([q(1)], { replaces: '운영체제/일반문제/없음.jsx' }), rctx)).some((x) => x.includes('바꿀 세트가 없습니다'))).toBe(true);
    expect(msgs(checkUploadFile('a.json', up(), { ...rctx, user: { username: 'other', admin: false } })).some((x) => x.includes('원래 올린 사람이나 관리자'))).toBe(true);
    expect(checkUploadFile('a.json', up(), { ...rctx, user: { username: 'other', admin: true } }).ok).toBe(true);
    expect(msgs(checkUploadFile('a.json', file([q(1, { id: 'zz' })], { replaces: P }), rctx)).some((x) => x.includes('원본 세트에 없는 id'))).toBe(true);
    expect(msgs(checkUploadFile('a.json', file([q(1)], { replaces: P, kind: '모의고사' }), rctx)).some((x) => x.includes('kind 가 원본'))).toBe(true);
    expect(msgs(checkUploadFile('a.json', file([q(1, { id: 'u1' })]), rctx)).some((x) => x.includes('교체 업로드(meta.replaces)에서만'))).toBe(true);
    expect(msgs(checkUploadFile('a.json', file([q(1)], { replaces: '../x.jsx' }), rctx)).some((x) => x.startsWith('error meta replaces'))).toBe(true);
    expect(msgs(checkUploadFile('a.json', up(), ctx)).some((x) => x.includes('확인할 수 없습니다'))).toBe(true);
  });
});
