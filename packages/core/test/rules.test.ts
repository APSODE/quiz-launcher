import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateWritingRules, formatWritingRules, validateExamScope, buildWritingRules, validateCatalog, DIFFICULTY_RUBRIC_MD, questionGuideMd, ESSAY_GUIDE_MD, NUMERIC_GUIDE_MD, checkUploadFile, EXAMS } from '../src/index.ts';

const catalog = validateCatalog([
  { subject: '운영체제', grade: 2, semester: 2, scope: { 기말고사: { rev: 3, updatedAt: '2026-11-20', units: ['7장', '8장'], include: ['페이지 교체'], exclude: ['Belady'], avoid: ['리눅스 명령어 옵션'], trend: '계산 비중 큼', difficultyMix: { 기초: 2, 표준: 5, 심화: 3 } } } },
  { subject: '컴퓨터네트워크', grade: 2, semester: 2 },
]).catalog;
const GUIDE = questionGuideMd('');
const rules = { rev: 2, updatedAt: '2026-11-25', avoid: ['단축키 · 메뉴 위치 등 도구 조작법', '수업 운영 정보'] };

describe('validateWritingRules', () => {
  it('정상 · 정규화(중복 제거 · trim · 빈 note 버림)', () => {
    const r = validateWritingRules({ rev: 1, avoid: [' a ', 'a', 'b'], note: '  ' });
    expect(r.errors).toEqual([]);
    expect(r.rules).toEqual({ rev: 1, avoid: ['a', 'b'] });
  });
  it('rev 필수(기본) · 관리자 입력은 rev 없이', () => {
    expect(validateWritingRules({ avoid: [] }).errors[0]).toMatch(/rev/);
    expect(validateWritingRules({ avoid: ['x'] }, { requireRev: false }).rules).toEqual({ rev: 0, avoid: ['x'] });
  });
  it('잘못된 모양은 오류', () => {
    expect(validateWritingRules([]).rules).toBeNull();
    expect(validateWritingRules({ rev: 1, avoid: [''] }).errors[0]).toMatch(/avoid/);
    expect(validateWritingRules({ rev: 1, avoid: [], foo: 1 }).errors[0]).toMatch(/모르는 필드: foo/);
    expect(validateWritingRules({ rev: 1, updatedAt: '11/25' }).errors[0]).toMatch(/updatedAt/);
  });
  it('저장소 출제규칙.json 은 통과하고 formatWritingRules 로 그대로 돌아온다', () => {
    const raw = readFileSync(new URL('../../../출제규칙.json', import.meta.url), 'utf8');
    const r = validateWritingRules(JSON.parse(raw));
    expect(r.errors).toEqual([]);
    expect(formatWritingRules(r.rules!)).toBe(raw);
  });
});

describe('buildWritingRules', () => {
  it('범위 · 규칙이 있으면 모든 절과 rev', () => {
    const md = buildWritingRules({ catalog, rules, subject: '운영체제', exam: '기말고사', date: '2026-11-25' });
    expect(md.startsWith('# 출제 규칙 — 운영체제 기말고사\n')).toBe(true);
    for (const h of ['## 내지 말 것', '## 시험 범위', '## 난이도 기준', '## 좋은 문제 기준 · 업로드 양식']) expect(md).toContain('\n' + h + '\n');
    expect(md).toContain('규칙 rev: 2 (2026-11-25)');
    expect(md).toContain('범위 rev: 3 (2026-11-20)');
    expect(md).toContain('`meta.scopeRev` 에 3, `meta.rulesRev` 에 2');
    expect(md).toContain('- 단축키 · 메뉴 위치 등 도구 조작법');
    expect(md).toMatch(/추가 · 예외:\n\n- 리눅스 명령어 옵션/);
    expect(md).toContain('- 단원: 7장, 8장');
    expect(md).toContain('- 제외: Belady');
    expect(md).toContain('2 : 5 : 3');
    expect(md).toContain('**심화**');
    expect(md).toContain('"scopeRev": 3, "rulesRev": 2');
    expect(md.indexOf('## 내지 말 것')).toBeLessThan(md.indexOf('## 시험 범위'));
  });
  it('범위 · 규칙이 없어도 만든다', () => {
    const md = buildWritingRules({ catalog, rules: null, subject: '컴퓨터네트워크', exam: '중간고사', date: '2026-11-25' });
    expect(md).toContain('규칙 rev: 없음');
    expect(md).toContain('범위 rev: 없음');
    expect(md).toContain('등록된 범위가 없다');
    expect(md).toContain('3 : 5 : 2 (기본값)');
    expect(md).toContain('등록된 항목 없음');
    expect(buildWritingRules({ catalog, rules: { rev: 0, avoid: [] }, subject: '새과목', exam: '중간고사', date: 'x' })).toContain('과목목록에 없다');
  });
  it('기준표 · 양식 상수', () => {
    expect(DIFFICULTY_RUBRIC_MD).toMatch(/^# 난이도 3단계 기준표/);
    expect(GUIDE).toContain('0부터 세는 번호');
  });
  it('서술형 절은 서술형 과목(C++)의 규칙 md 에만, 업로드 양식 절 안에 붙는다', () => {
    const catalog = [{ subject: 'C++프로그래밍', grade: 2, semester: 2 }, { subject: '운영체제', grade: 2, semester: 2 }] as any;
    const cpp = buildWritingRules({ catalog, rules: null, subject: 'C++프로그래밍', exam: '기말고사', date: 'x' });
    expect(cpp).toContain('### 서술형 (AI 채점)');
    expect(cpp).toContain('"rubric"');
    expect(cpp.indexOf('### 서술형 (AI 채점)')).toBeGreaterThan(cpp.indexOf('## 좋은 문제 기준 · 업로드 양식'));
    const os = buildWritingRules({ catalog, rules: null, subject: '운영체제', exam: '기말고사', date: 'x' });
    expect(os).not.toContain('### 서술형 (AI 채점)');
    expect(ESSAY_GUIDE_MD).toContain('합은 **10점**');
  });
});

describe('계산형 양식', () => {
  it('양식 요약에 계산형 한 줄, 계산형 절은 계산형만 내는 과목(확률및통계)의 규칙 md 에만', () => {
    expect(GUIDE).toContain('**계산형**');
    expect(GUIDE).toContain('"type": "numeric"');
    const catalog = [{ subject: '확률및통계', grade: 2, semester: 2 }, { subject: '운영체제', grade: 2, semester: 2 }] as any;
    const st = buildWritingRules({ catalog, rules: null, subject: '확률및통계', exam: '기말고사', date: 'x' });
    expect(st).toContain('### 계산형 (숫자 입력 칸)');
    expect(st.indexOf('### 계산형 (숫자 입력 칸)')).toBeGreaterThan(st.indexOf('## 좋은 문제 기준 · 업로드 양식'));
    expect(buildWritingRules({ catalog, rules: null, subject: '운영체제', exam: '기말고사', date: 'x' })).not.toContain('### 계산형 (숫자 입력 칸)');
    // 양식 예시는 그대로 업로드 문항으로 통과하는 모양이어야 한다
    const ex = JSON.parse(NUMERIC_GUIDE_MD.split('```json\n')[1].split('\n```')[0]);
    expect(ex.type).toBe('numeric');
    expect(ex.fields.map((f: any) => f.label)).toEqual(['검정통계량 z', '임계값', '결론']);
    expect(ex.fields[2].choices).toContain(ex.fields[2].answer);
  });
});

describe('자주 지적된 실수 (pitfalls)', () => {
  it('검사 · 형식 · md 절 (전역 + 시험, 없으면 절 없음)', () => {
    expect(validateWritingRules({ rev: 1, avoid: [], pitfalls: [' p1 ', 'p1', 'p2'] }).rules).toEqual({ rev: 1, avoid: [], pitfalls: ['p1', 'p2'] });
    expect(validateWritingRules({ rev: 1, avoid: [], pitfalls: [] }).rules).toEqual({ rev: 1, avoid: [] });
    expect(validateWritingRules({ rev: 1, avoid: [], pitfalls: [''] }).errors[0]).toMatch(/pitfalls/);
    expect(formatWritingRules({ rev: 2, avoid: ['a'], pitfalls: ['p'] })).toBe('{\n  "rev": 2,\n  "avoid": [\n    "a"\n  ],\n  "pitfalls": [\n    "p"\n  ]\n}\n');
    const sc = validateExamScope({ rev: 1, units: [], include: [], exclude: [], pitfalls: ['s1', 's1'] });
    expect(sc.scope?.pitfalls).toEqual(['s1']);
    const cat = [{ subject: '운영체제', grade: 2, semester: 2, scope: { 기말고사: { rev: 1, units: [], include: [], exclude: [], pitfalls: ['계산 문제는 단위를 적는다'] } } }] as any;
    const md = buildWritingRules({ catalog: cat, rules: { rev: 3, avoid: ['x'], pitfalls: ['보기는 같은 범주로'] }, subject: '운영체제', exam: '기말고사', date: 'd' });
    expect(md).toMatch(/## 내지 말 것[\s\S]*## 자주 지적된 실수\n\n[^\n]+\n\n- 보기는 같은 범주로\n\n이 시험\(운영체제 기말고사\)에서:\n\n- 계산 문제는 단위를 적는다\n\n## 시험 범위/);
    expect(buildWritingRules({ catalog: cat, rules: { rev: 3, avoid: [] }, subject: '운영체제', exam: '중간고사', date: 'd' })).not.toContain('자주 지적된 실수');
  });
});

// 규칙 md 가 시키는 meta 와 업로드 검사가 어긋나지 않는지, 실제 과목목록 · 출제규칙으로 본다
describe('규칙 md 의 meta 예시 = 업로드 검사', () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8'));
  const real = validateCatalog(read('과목목록.json')).catalog;
  const realRules = validateWritingRules(read('출제규칙.json')).rules!;
  // meta · 단원에 관한 경고만 본다(난이도 비율 · 비슷한 문제 등은 이 시험과 무관)
  const check = (meta: Record<string, unknown>) => checkUploadFile('a.json', {
    meta, questions: [{ category: '확인', question: '예시 문항 자리', type: 'numeric', fields: [{ label: '값', value: 1 }], hint: 'h', explanation: 'e', source: 'p.1', difficulty: '표준' }],
  }, { catalog: real, existing: [], rules: realRules }).messages.filter((m) => m.where === 'meta' || /범위 밖/.test(m.message));
  const cases = real.flatMap((c) => EXAMS.map((exam) => ({ subject: c.subject, exam, scope: c.scope?.[exam] })));
  const exampleOf = (subject: string, exam: (typeof EXAMS)[number]) => {
    const md = buildWritingRules({ catalog: real, rules: realRules, subject, exam, date: 'd' });
    return JSON.parse(`{${md.split('```json\n"meta"')[1].split('\n```')[0].replace(/^/, '"meta"')}}`).meta as Record<string, unknown>;
  };
  it.each(cases)('$subject $exam: 예시 그대로 · 섞은 모의고사 · 섞은 기출은 경고 없음', ({ subject, exam, scope }) => {
    const ex = exampleOf(subject, exam);
    expect(ex).toMatchObject({ subject, exam });
    expect(ex.scopeRev).toBe(scope?.rev);
    expect(check(ex)).toEqual([]);
    expect(check({ ...ex, kind: '모의고사', unit: '모의고사' })).toEqual([]);
    expect(check({ ...ex, kind: '기출', unit: '기출' })).toEqual([]);
    if (scope?.units.length) expect(check({ ...ex, unit: '99장' })[0].message).toMatch(/범위 밖 의심/);
  });
});
