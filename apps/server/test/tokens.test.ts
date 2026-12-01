import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { rmSync } from 'node:fs';
import { login, makeTestApp, memberClient } from './helpers.ts';
import { run } from '../src/db.ts';

let t: Awaited<ReturnType<typeof makeTestApp>>;
let m: Awaited<ReturnType<typeof memberClient>>;
beforeAll(async () => { t = await makeTestApp(); m = await memberClient(t, 'tokm', '토큰멤버'); }, 60000);
afterAll(() => { if (t) rmSync(t.base, { recursive: true, force: true }); });

/** 토큰으로 부르기 (쿠키 · Origin 없음 — 출제 도구와 같은 조건) */
async function withToken(token: string, method: string, path: string, extra: Record<string, string> = {}, body?: BodyInit) {
  const res = await t.app.request('/api' + path, { method, headers: { authorization: `Bearer ${token}`, ...extra }, body });
  return { status: res.status, headers: res.headers, text: await res.text() };
}
const rulesQ = `/rules?subject=${encodeURIComponent('운영체제')}&exam=${encodeURIComponent('기말고사')}`;

describe('개인 API 토큰', () => {
  let token = '';
  let id = 0;

  it('발급: 원문은 한 번만, 목록엔 hint 만 · 만료 기본 90일', async () => {
    const r = await m.post('/me/tokens', { name: '내 노트북' });
    expect(r.status).toBe(200);
    token = r.json.token; id = r.json.id;
    expect(token.startsWith('qt_')).toBe(true);
    expect(r.json.hint).toBe(token.slice(-4));
    expect(Math.round((r.json.expiresAt - r.json.createdAt) / 86400000)).toBe(90);
    const l = await m.get('/me/tokens');
    expect(l.json).toHaveLength(1);
    expect(JSON.stringify(l.json)).not.toContain(token);
    expect(l.json[0]).toMatchObject({ id, name: '내 노트북', scope: 'quiz', expired: false, lastUsedAt: null });
  });

  it('만료일 검사: 1~90 정수만, 무기한 없음 · 멤버는 관리자 토큰 못 받음', async () => {
    for (const d of [0, -1, 91, 365, 1.5, '30']) expect((await m.post('/me/tokens', { name: 'x', expiresInDays: d })).status).toBe(400);
    expect((await m.post('/me/tokens', { name: 'x', scope: 'admin' })).status).toBe(403);
    expect((await m.post('/me/tokens', { name: 'x', scope: 'root' })).status).toBe(400);
    expect((await m.post('/me/tokens', { name: '' })).status).toBe(400);
    const r = await m.post('/me/tokens', { name: '7일', expiresInDays: 7 });
    expect(Math.round((r.json.expiresAt - r.json.createdAt) / 86400000)).toBe(7);
    await m.del(`/me/tokens/${r.json.id}`);
  });

  it('토큰으로 허용된 API: auth/me · rules · manifest · uploads/check (Origin 없이)', async () => {
    const me = await withToken(token, 'GET', '/auth/me');
    expect(me.status).toBe(200);
    expect(JSON.parse(me.text).username).toBe('tokm');
    expect((await withToken(token, 'GET', rulesQ)).status).toBe(200);
    expect((await withToken(token, 'GET', '/content/manifest')).status).toBe(200);
    const fd = new FormData();
    fd.append('files', new Blob(['{}'], { type: 'application/json' }), 'a.json');
    const ck = await withToken(token, 'POST', '/uploads/check', {}, fd);
    expect(ck.status).toBe(200);
    expect(Array.isArray(JSON.parse(ck.text))).toBe(true);
  });

  it('허용 밖 API 는 403: 업로드 제출 · 토큰 관리 · 기록 · 관리자', async () => {
    expect((await withToken(token, 'POST', '/uploads', {}, new FormData())).status).toBe(403);
    expect((await withToken(token, 'GET', '/me/tokens')).status).toBe(403);
    expect((await withToken(token, 'POST', '/me/tokens', { 'content-type': 'application/json' }, JSON.stringify({ name: 'x' }))).status).toBe(403);
    expect((await withToken(token, 'GET', '/me/analysis?subject=a&exam=중간고사')).status).toBe(403);
    expect((await withToken(token, 'GET', '/admin/rules')).status).toBe(403);
  });

  it('잘못된 · 형식 틀린 토큰은 401, 쿠키로 대신 통과하지 않는다', async () => {
    expect((await withToken('qt_wrong', 'GET', '/auth/me')).status).toBe(401);
    expect((await withToken('abc', 'GET', '/auth/me')).status).toBe(401);
    const res = await t.app.request('/api/auth/me', { headers: { authorization: 'Bearer ' } });
    expect(res.status).toBe(401);
  });

  it('마지막 사용 시각이 기록된다', async () => {
    const l = await m.get('/me/tokens');
    expect(l.json[0].lastUsedAt).toBeGreaterThan(0);
  });

  it('ETag: rules · manifest 는 If-None-Match 가 같으면 304, 바뀌면 200', async () => {
    const a = await withToken(token, 'GET', rulesQ);
    const tag = a.headers.get('etag')!;
    expect(tag).toMatch(/^"[0-9a-f]{32}"$/);
    const b = await withToken(token, 'GET', rulesQ, { 'if-none-match': tag });
    expect(b.status).toBe(304);
    expect(b.text).toBe('');
    expect(b.headers.get('etag')).toBe(tag);
    expect((await withToken(token, 'GET', rulesQ, { 'if-none-match': `W/${tag}` })).status).toBe(304);
    expect((await withToken(token, 'GET', rulesQ, { 'if-none-match': '"other"' })).status).toBe(200);
    // 다른 시험은 다른 ETag
    const other = await withToken(token, 'GET', `/rules?subject=${encodeURIComponent('운영체제')}&exam=${encodeURIComponent('중간고사')}`);
    expect(other.headers.get('etag')).not.toBe(tag);
    const mf = await withToken(token, 'GET', '/content/manifest');
    expect((await withToken(token, 'GET', '/content/manifest', { 'if-none-match': mf.headers.get('etag')! })).status).toBe(304);
  });

  it('format=json: 출제 양식(md · rev · avoid · entry · rubric) + 따로 ETag', async () => {
    const md = await withToken(token, 'GET', rulesQ);
    const r = await withToken(token, 'GET', rulesQ + '&format=json');
    expect(r.status).toBe(200);
    const f = JSON.parse(r.text);
    expect(f.md).toBe(md.text);
    expect(f.subject).toBe('운영체제');
    expect(f.exam).toBe('기말고사');
    expect(f.rulesRev).toBe(t.ctx.content.data.rules!.rev);
    expect(f.avoid).toEqual(expect.arrayContaining(t.ctx.content.data.rules!.avoid));
    expect(f.entry?.subject).toBe('운영체제');
    expect(f.rubric).toContain('기초');
    const tag = r.headers.get('etag')!;
    expect(tag).not.toBe(md.headers.get('etag'));
    expect((await withToken(token, 'GET', rulesQ + '&format=json', { 'if-none-match': tag })).status).toBe(304);
    // 새 과목: md 는 400, 양식은 entry null
    const nq = `/rules?subject=${encodeURIComponent('새과목테스트')}&exam=${encodeURIComponent('중간고사')}`;
    expect((await withToken(token, 'GET', nq)).status).toBe(400);
    const nf = await withToken(token, 'GET', nq + '&format=json');
    expect(nf.status).toBe(200);
    expect(JSON.parse(nf.text)).toMatchObject({ subject: '새과목테스트', entry: null, scopeRev: null });
  });

  it('최대 5개 (만료된 건 세지 않음)', async () => {
    const ids: number[] = [];
    for (let i = 0; i < 4; i++) { const r = await m.post('/me/tokens', { name: `t${i}` }); expect(r.status).toBe(200); ids.push(r.json.id); }
    expect((await m.post('/me/tokens', { name: '6번째' })).status).toBe(409);
    run(t.ctx.db, 'UPDATE api_tokens SET expires_at = ? WHERE id = ?', Date.now() - 1, ids[0]);
    const r = await m.post('/me/tokens', { name: '만료 하나 뒤' });
    expect(r.status).toBe(200);
    const l = await m.get('/me/tokens');
    expect(l.json.find((x: any) => x.id === ids[0]).expired).toBe(true);
    for (const x of [...ids, r.json.id]) if (x !== ids[0]) await m.del(`/me/tokens/${x}`);
  });

  it('만료된 토큰 401 · 폐기하면 401 · 남의 토큰은 못 지운다', async () => {
    const r = await m.post('/me/tokens', { name: '곧 만료' });
    run(t.ctx.db, 'UPDATE api_tokens SET expires_at = ? WHERE id = ?', Date.now() - 1, r.json.id);
    const ex = await withToken(r.json.token, 'GET', '/auth/me');
    expect(ex.status).toBe(401);
    expect(ex.text).toContain('만료');
    const other = await memberClient(t, 'tokm2', '토큰멤버2');
    expect((await other.del(`/me/tokens/${id}`)).status).toBe(404);
    expect((await m.del(`/me/tokens/${id}`)).status).toBe(200);
    expect((await withToken(token, 'GET', '/auth/me')).status).toBe(401);
  });

  it('정지된 계정의 토큰은 401', async () => {
    const r = await m.post('/me/tokens', { name: '정지 전' });
    expect((await withToken(r.json.token, 'GET', '/auth/me')).status).toBe(200);
    run(t.ctx.db, "UPDATE users SET status = 'suspended' WHERE username = 'tokm'");
    expect((await withToken(r.json.token, 'GET', '/auth/me')).status).toBe(401);
    run(t.ctx.db, "UPDATE users SET status = 'active' WHERE username = 'tokm'");
  });

  it('토큰 관리 API 는 Origin 검사를 그대로 받는다(쿠키 요청)', async () => {
    const r = await m.raw('POST', '/me/tokens', { name: 'x' }, { origin: 'http://evil.example' });
    expect(r.status).toBe(403);
  });
});

describe('관리자 API 토큰 (관리자 출제 도구)', () => {
  let a: Awaited<ReturnType<typeof login>>;
  let at = '';
  let qt = '';
  const json = { 'content-type': 'application/json' };
  const scopeQ = `/admin/scope?subject=${encodeURIComponent('운영체제')}&exam=${encodeURIComponent('기말고사')}`;
  beforeAll(async () => { a = await login(t.app); });

  it('발급: 관리자만, 만료 기본 · 최대 30일', async () => {
    for (const d of [31, 90]) expect((await a.post('/me/tokens', { name: 'x', scope: 'admin', expiresInDays: d })).status).toBe(400);
    const r = await a.post('/me/tokens', { name: '관리 도구', scope: 'admin' });
    expect(r.status).toBe(200);
    expect(r.json.scope).toBe('admin');
    expect(Math.round((r.json.expiresAt - r.json.createdAt) / 86400000)).toBe(30);
    at = r.json.token;
    qt = (await a.post('/me/tokens', { name: '관리자의 출제용' })).json.token;
  });

  it('관리자 토큰: 출제용 API + 관리자 출제 도구 API 만', async () => {
    expect((await withToken(at, 'GET', rulesQ)).status).toBe(200);
    const fb = await withToken(at, 'GET', '/admin/feedback');
    expect(fb.status).toBe(200);
    expect(JSON.parse(fb.text)).toMatchObject({ reports: expect.any(Array), rejects: expect.any(Array) });
    const sc = await withToken(at, 'GET', scopeQ);
    expect(sc.status).toBe(200);
    const s = JSON.parse(sc.text);
    expect(s.entry?.subject).toBe('운영체제');
    expect(s.units.length).toBeGreaterThan(0);
    expect(s.rules.rev).toBe(t.ctx.content.data.rules!.rev);
    expect((await withToken(at, 'GET', '/admin/rules')).status).toBe(200);
    // 그 밖의 관리자 API · 토큰 관리는 안 됨
    expect((await withToken(at, 'GET', '/admin/reports')).status).toBe(403);
    expect((await withToken(at, 'GET', '/admin/users')).status).toBe(403);
    expect((await withToken(at, 'POST', '/me/tokens', json, JSON.stringify({ name: 'x' }))).status).toBe(403);
    // 관리자의 출제용(quiz) 토큰은 관리자 API 불가
    expect((await withToken(qt, 'GET', '/admin/feedback')).status).toBe(403);
  });

  it('미리보기 · 범위 저장(rev 비교)이 토큰으로 된다', async () => {
    const cur = JSON.parse((await withToken(at, 'GET', scopeQ)).text);
    const scope = { units: [], include: [], exclude: ['토큰테스트키워드'], avoid: ['토큰으로 넣은 내지 말 것'] };
    const pv = await withToken(at, 'POST', '/admin/scope/preview', json, JSON.stringify({ subject: '운영체제', exam: '기말고사', scope }));
    expect(pv.status).toBe(200);
    expect(JSON.parse(pv.text)).toMatchObject({ subject: '운영체제', suspectCount: expect.any(Number) });
    const body = { subject: '운영체제', exam: '기말고사', scope, baseRev: cur.scope?.rev ?? 0 };
    const sv = await withToken(at, 'PUT', '/admin/scope', json, JSON.stringify(body));
    expect(sv.status).toBe(200);
    expect(JSON.parse(sv.text)).toMatchObject({ ok: true, rev: (cur.scope?.rev ?? 0) + 1 });
    expect((await withToken(at, 'PUT', '/admin/scope', json, JSON.stringify(body))).status).toBe(409);   // 같은 baseRev 로 또 → 충돌
    const after = JSON.parse((await withToken(at, 'GET', scopeQ)).text);
    expect(after.scope.avoid).toEqual(['토큰으로 넣은 내지 말 것']);
  }, 30000);

  it('피드백: 확정 신고(세트 · 단원 · 분류 붙여서) + 반려 파일(표시 문항의 원문)', async () => {
    const set = [...t.ctx.content.data.sets.values()].find((x) => x.summary.subject === '운영체제')!;
    const q0 = set.items[0];
    const rep = (await m.post('/reports', { itemId: q0.itemId, type: '범위 밖', body: '시험에 안 나옴', setPath: set.summary.path })).json;
    await a.patch(`/admin/reports/${rep.id}`, { status: 'resolved', note: '맞음' });
    const open = (await m.post('/reports', { itemId: q0.itemId, type: '오타', body: '열린 신고', setPath: set.summary.path })).json;
    const data = {
      meta: { subject: '운영체제', grade: 2, semester: 2, exam: '기말고사', kind: '일반문제', title: '반려 테스트', unit: '9장' },
      questions: [
        { category: '스왑', question: '스왑 공간은 디스크에 있다.', answer: true, explanation: '디스크.', difficulty: '기초', source: 'p.1' },
        { category: '스왑', question: '스왑은 언제나 빠르다.', answer: false, explanation: '느리다.', difficulty: '기초', source: 'p.2' },
      ],
    };
    const fd = new FormData();
    fd.append('files', new File([JSON.stringify(data)], 'rej.json', { type: 'application/json' }));
    const up = (await m.raw('POST', '/uploads', fd)).json.upload;
    const f0 = up.files[0];
    const d = await a.post(`/admin/uploads/${up.id}/decide`, { files: [{ id: f0.id, approve: false, reason: '보기 부실', flags: [{ itemId: 'x', no: 2, question: '스왑은 언제나…', type: '기타', note: '자명함' }] }] });
    expect(d.status).toBe(200);
    const fb = JSON.parse((await withToken(at, 'GET', '/admin/feedback')).text);
    const r = fb.reports.find((x: any) => x.id === rep.id);
    expect(r).toMatchObject({ type: '범위 밖', body: '시험에 안 나옴', adminNote: '맞음', subject: '운영체제', exam: set.summary.exam, unit: set.summary.unit, title: set.summary.title, category: q0.category, status: '' });
    expect(fb.reports.some((x: any) => x.id === open.id)).toBe(false);
    const rj = fb.rejects.find((x: any) => x.id === f0.id);
    expect(rj).toMatchObject({ subject: '운영체제', exam: '기말고사', title: '반려 테스트', rejectReason: '보기 부실' });
    expect(rj.flags[0]).toMatchObject({ no: 2, note: '자명함', item: { question: '스왑은 언제나 빠르다.', answer: false } });
  }, 30000);

  it('토큰 주인이 관리자가 아니게 되면 관리자 API 403', async () => {
    run(t.ctx.db, "UPDATE users SET role = 'member' WHERE username = 'admin'");
    expect((await withToken(at, 'GET', '/admin/feedback')).status).toBe(403);
    run(t.ctx.db, "UPDATE users SET role = 'admin' WHERE username = 'admin'");
    expect((await withToken(at, 'GET', '/admin/feedback')).status).toBe(200);
  });
});
