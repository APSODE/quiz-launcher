// 계산형(numeric): 칸별 채점 · 허용오차 · 파서 판별 · 업로드 검사 (2026-12-15 확률및통계)
import { describe, it, expect } from 'vitest';
import {
  checkUploadFile, gradeAnswer, gradeNumeric, gradeNumericField, itemPrint, levelWarnings, numericText, parseJSX, parseNumericInput,
  filledRaw, tailWarnings, uploadToJsx, validateCatalog, type Question,
} from '../src/index.ts';

const CI: Question = {
  type: 'numeric', category: '신뢰구간', question: '표본 25개, 평균 240, 모표준편차 10. 모평균의 95% 신뢰구간을 구하시오.',
  fields: [{ label: '하한', value: 236.08 }, { label: '상한', value: 243.92 }], hint: 'x̄ ± z(0.025)·σ/√n', explanation: '240 ± 1.96·2',
};
const TEST: Question = {
  type: 'numeric', category: '가설검정', question: '유의수준 5%에서 검정하시오.',
  fields: [{ label: '검정통계량 z', value: 2.5 }, { label: '결론', choices: ['H0 기각', 'H0 채택'], answer: 'H0 기각' }], hint: 'z = (x̄ − μ0)/(σ/√n)',
};

describe('계산형 채점', () => {
  it('숫자 칸: |입력 − 정답| ≤ 0.01 이면 맞음 (경계 포함, 부동소수 여유)', () => {
    const f = { label: '하한', value: 236.08 };
    expect(gradeNumericField(f, '236.08')).toBe(true);
    expect(gradeNumericField(f, '236.09')).toBe(true);    // 0.01 차이(부동소수로는 0.0100000000000193)
    expect(gradeNumericField(f, '236.07')).toBe(true);
    expect(gradeNumericField(f, 236.0701)).toBe(true);
    expect(gradeNumericField(f, '236.0999')).toBe(false); // 0.0199
    expect(gradeNumericField(f, '236.1')).toBe(false);
    expect(gradeNumericField(f, '236.0699')).toBe(false);
    expect(gradeNumericField({ label: 'p', value: 0.1 }, '0.11')).toBe(true);
    expect(gradeNumericField({ label: 'p', value: 0.1 }, '0.111')).toBe(false);
    expect(gradeNumericField({ label: 'z', value: -1.96 }, '−1.96')).toBe(true);   // 유니코드 빼기
  });
  it('숫자 입력 해석: 공백 · 천 단위 쉼표 · 지수 허용, 글 · 빈칸 · 무한대는 null', () => {
    expect(parseNumericInput(' 1,234.5 ')).toBe(1234.5);
    expect(parseNumericInput('.5')).toBe(0.5);
    expect(parseNumericInput('5.')).toBe(5);
    expect(parseNumericInput('-3')).toBe(-3);
    expect(parseNumericInput('1e3')).toBe(1000);
    expect(parseNumericInput(7)).toBe(7);
    for (const bad of ['', ' ', '.', '-', 'abc', '1.2.3', '12,34', '1/2', 'Infinity', 'NaN', '0x10', null, true, Infinity]) expect(parseNumericInput(bad)).toBeNull();
  });
  it('선택 칸: 고른 보기 글(대소문자 · 앞뒤 공백 무시) 또는 0-기반 번호', () => {
    const f = { label: '결론', choices: ['H0 기각', 'H0 채택'], answer: 'H0 기각' };
    expect(gradeNumericField(f, 'H0 기각')).toBe(true);
    expect(gradeNumericField(f, ' h0 기각 ')).toBe(true);
    expect(gradeNumericField(f, 0)).toBe(true);
    expect(gradeNumericField(f, 1)).toBe(false);
    expect(gradeNumericField(f, 'H0 채택')).toBe(false);
    expect(gradeNumericField(f, 5)).toBe(false);
    expect(gradeNumericField(f, null)).toBe(false);
  });
  it('칸별 결과 + 모든 칸이 맞을 때만 정답', () => {
    expect(gradeNumeric(TEST, ['2.5', 'H0 기각'])).toEqual({ correct: true, fields: [true, true] });
    expect(gradeNumeric(TEST, ['2.51', 'H0 채택'])).toEqual({ correct: false, fields: [true, false] });
    expect(gradeNumeric(TEST, ['2.6', 'H0 기각'])).toEqual({ correct: false, fields: [false, true] });
    expect(gradeNumeric(TEST, ['2.5'])).toEqual({ correct: false, fields: [true, false] });          // 모자란 칸 = 틀림
    expect(gradeNumeric(TEST, [null, null])).toEqual({ correct: false, fields: [false, false] });
    expect(gradeNumeric(TEST, '2.5')).toEqual({ correct: false, fields: [false, false] });          // 배열이 아니면 모두 틀림
    expect(gradeNumeric({ fields: [] }, [])).toEqual({ correct: false, fields: [] });
    expect(gradeAnswer(CI, ['236.08', '243.92'])).toBe(true);
    expect(gradeAnswer(CI, ['236.08', '243.95'])).toBe(false);
    expect(gradeAnswer(CI, null)).toBe(false);
  });
  it('다른 유형에 배열 답이 오면 오답', () => {
    expect(gradeAnswer({ type: 'short', question: 'q', category: 'c', answers: ['a'] }, ['a'])).toBe(false);
    expect(gradeAnswer({ type: 'ox', question: 'q', category: 'c', answer: true }, [true as never])).toBe(false);
  });
  it('정답 · 낸 답 글, 답을 적었는가, 지문', () => {
    expect(numericText(TEST)).toBe('검정통계량 z = 2.5 · 결론 = H0 기각');
    expect(numericText(TEST, ['2.4', 1])).toBe('검정통계량 z = 2.4 · 결론 = H0 채택');
    expect(numericText(TEST, [null, ''])).toBe('검정통계량 z = (빈칸) · 결론 = (빈칸)');
    expect(filledRaw([null, ' '])).toBe(false);
    expect(filledRaw([null, '1'])).toBe(true);
    // 칸 이름이 바뀌면 지문이 바뀐다(저장된 칸별 답을 버림). 다른 유형의 지문은 예전 그대로
    const renamed = { ...TEST, fields: [{ label: '통계량', value: 2.5 }, TEST.fields![1]] };
    expect(itemPrint(renamed)).not.toBe(itemPrint(TEST));
    expect(itemPrint({ ...TEST, fields: [{ label: '검정통계량 z', value: 9 }, TEST.fields![1]] })).toBe(itemPrint(TEST));   // 정답만 고치면 그대로
  });
});

describe('계산형 파싱', () => {
  it('type: "numeric" 또는 fields 가 있으면 계산형 (answers 를 만들지 않는다)', () => {
    const code = `const META = { exam: "기말고사" };\nconst QUESTIONS = [${JSON.stringify({ type: 'numeric', question: 'a', fields: [{ label: 'x', value: 1 }], hint: 'h' })}, ${JSON.stringify({ question: 'b', fields: [{ label: 'x', value: 1 }] })}];`;
    const p = parseJSX('확률및통계/일반문제/x.jsx', code, { group: '확률및통계' });
    expect(p.questions.map((q) => q.type)).toEqual(['numeric', 'numeric']);
    expect(p.questions[0].answers).toBeUndefined();
  });
});

const catalog = validateCatalog([{ subject: '확률및통계', grade: 2, semester: 2 }, { subject: '운영체제', grade: 2, semester: 2 }]).catalog;
const ctx = { catalog, existing: [] };
const upQ = (extra: Record<string, unknown> = {}) => ({
  type: 'numeric', category: '신뢰구간', question: '표본 25개, 평균 240, 모표준편차 10일 때 모평균의 95% 신뢰구간을 구하시오.',
  fields: [{ label: '하한', value: 236.08 }, { label: '상한', value: 243.92 }], hint: 'x̄ ± 1.96·σ/√n', explanation: '240 ± 3.92',
  source: '8장 p.4', difficulty: '표준', ...extra,
});
const file = (questions: Record<string, unknown>[], subject = '확률및통계') => ({ meta: { subject, exam: '기말고사', kind: '모의고사', title: 't', unit: '8장' }, questions });
const msgs = (r: { messages: { level: string; where: string; message: string }[] }) => r.messages.map((m) => `${m.level} ${m.where} ${m.message}`);

describe('계산형 업로드 검사', () => {
  it('바른 계산형(숫자 칸 · 선택 칸)은 통과하고, JSX 로 바꿔 다시 읽어도 칸이 그대로', () => {
    const test = upQ({ question: '유의수준 0.05 에서 z 검정을 하시오. 표본평균 52, μ0 = 50, σ = 4, n = 16.', fields: [{ label: 'z', value: 2 }, { label: '결론', choices: ['H0 기각', 'H0 채택'], answer: 'H0 기각' }] });
    const r = checkUploadFile('a.json', file([upQ(), test]), ctx);
    expect(msgs(r)).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.parsed!.questions[1].fields).toEqual(test.fields);
    const code = uploadToJsx(r.data!, { uploaderUsername: 'u', uploaderNickname: 'n', date: 'd', now: 1 });
    expect(code).toContain('"type":"numeric"');
    expect(parseJSX('확률및통계/모의고사/x.jsx', code, { group: '확률및통계' }).questions.map((q) => q.type)).toEqual(['numeric', 'numeric']);
  });
  it('확률및통계에 다른 유형이 있으면 오류, 다른 과목의 계산형은 괜찮다', () => {
    const r = checkUploadFile('a.json', file([upQ(), { category: 'c', question: '모평균은 상수다.', answer: true, explanation: 'e', source: 's', difficulty: '기초' }]), ctx);
    expect(r.ok).toBe(false);
    expect(msgs(r).some((m) => m.startsWith('error 2번') && m.includes('계산형'))).toBe(true);
    expect(checkUploadFile('b.json', file([upQ()], '운영체제'), ctx).ok).toBe(true);
  });
  it('hint 없음 · 빈 fields · 수가 아닌 value · choices 밖 answer 는 오류', () => {
    const cases: [Record<string, unknown>, string][] = [
      [upQ({ hint: undefined }), 'hint'],
      [upQ({ hint: ' ' }), 'hint'],
      [upQ({ fields: [] }), 'fields'],
      [upQ({ fields: undefined }), 'fields'],
      [upQ({ fields: [{ label: '하한', value: '236.08' }] }), 'value'],
      [upQ({ fields: [{ label: '하한', value: null }] }), 'value'],
      [upQ({ fields: [{ label: '결론', choices: ['H0 기각', 'H0 채택'], answer: '기각' }] }), 'answer'],
      [upQ({ fields: [{ label: '결론', choices: ['H0 기각'], answer: 'H0 기각' }] }), 'choices'],
      [upQ({ fields: [{ label: '', value: 1 }] }), 'label'],
      [upQ({ fields: [{ label: 'a', value: 1 }, { label: 'a', value: 2 }] }), '겹칩'],
      [upQ({ fields: [{ label: 'a', value: 1, choices: ['x', 'y'], answer: 'x' }] }), 'value 와 choices'],
      [upQ({ answers: ['1'] }), 'answers'],
    ];
    for (const [q, word] of cases) {
      const r = checkUploadFile('a.json', file([q]), ctx);
      expect(r.ok, word).toBe(false);
      expect(msgs(r).some((m) => m.startsWith('error') && m.includes(word)), `${word}: ${msgs(r).join(' / ')}`).toBe(true);
    }
  });
  it('type 은 "numeric" 만, fields 는 type 과 함께', () => {
    expect(msgs(checkUploadFile('a.json', file([upQ({ type: 'short' })], '운영체제'), ctx)).some((m) => m.includes('type 은 계산형'))).toBe(true);
    expect(msgs(checkUploadFile('a.json', file([upQ({ type: undefined })]), ctx)).some((m) => m.includes('fields 는 계산형'))).toBe(true);
  });
  it('신뢰수준 · 유의수준이 90 · 95 · 99%(α 0.10 · 0.05 · 0.01) 밖이면 경고', () => {
    const r = checkUploadFile('a.json', file([upQ({ question: '표본 25개, 평균 240일 때 97% 신뢰구간을 구하시오.' })]), ctx);
    expect(r.ok).toBe(true);
    expect(msgs(r).filter((m) => m.startsWith('warn 1번 신뢰수준 97%'))).toHaveLength(1);
    expect(levelWarnings('95% 신뢰구간과 신뢰수준 99%, 신뢰도 90 %, 신뢰수준 0.95')).toEqual([]);
    expect(levelWarnings('유의수준 5%, 유의수준 0.01, 유의수준 α = 0.10, 10% 유의수준, α = 0.05, 1 − α = 0.95')).toEqual([]);
    expect(levelWarnings('신뢰수준 98%')).toHaveLength(1);
    expect(levelWarnings('신뢰수준 0.98')).toHaveLength(1);
    expect(levelWarnings('92%의 신뢰구간')).toHaveLength(1);
    expect(levelWarnings('유의수준 2.5%')).toHaveLength(1);
    expect(levelWarnings('유의수준 0.025')).toHaveLength(1);
    expect(levelWarnings('α = 0.2 로 검정')).toHaveLength(1);
    expect(levelWarnings('3% 유의수준')).toHaveLength(1);
    expect(levelWarnings('표본 95개의 평균이 0.05 이다')).toEqual([]);   // 수준 말이 없으면 안 본다
  });
  it('분포표 값(tables): 선택 필드, 있으면 label · 유한수 value 검사, 계산형에만', () => {
    const tables = [{ label: 't₀.₀₂₅(15)', value: 2.131 }, { label: 'z_0.05', value: 1.645 }];
    const ok = checkUploadFile('a.json', file([upQ({ tables })]), ctx);
    expect(msgs(ok)).toEqual([]);
    expect(ok.parsed!.questions[0].tables).toEqual(tables);
    const bad: [unknown, string][] = [
      [[{ label: '', value: 1 }], 'label'],
      [[{ label: 'z', value: '1.96' }], 'value'],
      [[{ label: 'z', value: null }], 'value'],
      [[{ label: 'z', value: 1, note: 'x' }], 'note'],
      [{ label: 'z', value: 1 }, '배열'],
    ];
    for (const [t, word] of bad) {
      const r = checkUploadFile('a.json', file([upQ({ tables: t })]), ctx);
      expect(r.ok, word).toBe(false);
      expect(msgs(r).some((m) => m.startsWith('error') && m.includes(word)), `${word}: ${msgs(r).join(' / ')}`).toBe(true);
    }
    const ox = checkUploadFile('b.json', file([{ category: 'c', question: '참이다', answer: true, explanation: 'e', source: 's', difficulty: '기초', tables }], '운영체제'), ctx);
    expect(msgs(ox).some((m) => m.startsWith('error') && m.includes('tables'))).toBe(true);
  });
  it('분포표 값 이름의 꼬리 확률 · 수준도 90 · 95 · 99% 기준으로 경고', () => {
    for (const ok of ['t₀.₀₂₅(15)', 'z₀.₀₀₅', 'z_{0.05}', 'χ²₀.₉₇₅(9)', 'F0.05(3,10)', 'z(0.10)', '표준정규 95% 신뢰 계수']) expect(tailWarnings(ok).concat(levelWarnings(ok)), ok).toEqual([]);
    expect(tailWarnings('t₀.₀₁₅(10)')).toHaveLength(1);
    expect(tailWarnings('z_0.2')).toHaveLength(1);
    const r = checkUploadFile('a.json', file([upQ({ tables: [{ label: 'z₀.₀₁₅', value: 2.17 }, { label: '97% 신뢰 계수', value: 2.17 }] })]), ctx);
    expect(r.ok).toBe(true);
    expect(msgs(r).filter((m) => m.startsWith('warn 1번 분포표 값'))).toHaveLength(2);
  });
  it('교체 비교: 칸 정답만 바뀌어도 바뀐 문항', async () => {
    const { replaceDiff } = await import('../src/index.ts');
    const before = { ...CI, id: 'u1' };
    const after = { ...CI, id: 'u1', fields: [{ label: '하한', value: 236.1 }, { label: '상한', value: 243.92 }] };
    expect(replaceDiff({ path: 'p', subject: 's', kind: '일반문제', questions: [before] }, [after], ['u1'])).toMatchObject({ kept: 0, changed: 1 });
  });
});
