// 채점: 브라우저(즉시 표시)와 서버(저장용 재채점)가 같은 함수를 쓴다. 규칙은 기존 실행기와 같다.
import { normalizeAnswer } from './parse.ts';
import type { NumericField, NumericGrade, Question, RawAnswer, Term } from './types.ts';
import { NUMERIC_TOLERANCE } from './types.ts';

export function checkShortAnswer(input: unknown, q: Pick<Question, 'answers'>): boolean {
  const norm = normalizeAnswer(input ?? '');
  if (!norm) return false;
  return (q.answers || []).some((a) => normalizeAnswer(a) === norm);
}

/** 부동소수 계산 오차 여유 (0.01 경계에 걸친 입력이 0.0100000001 로 틀리지 않게) */
const NUMERIC_EPS = 1e-9;

/** 숫자 칸 입력 → 수. 앞뒤 공백 · 천 단위 쉼표 · 유니코드 빼기(−)를 허용하고, 수가 아니면 null */
export function parseNumericInput(input: unknown): number | null {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  if (typeof input !== 'string') return null;
  const s = input.trim().replace(/[\u2212\u2013\uFE63\uFF0D]/g, '-').replace(/\s+/g, '');
  if (!/^[+-]?(\d{1,3}(,\d{3})+|\d+)?(\.\d*)?([eE][+-]?\d+)?$/.test(s) || !/\d/.test(s.replace(/[eE].*$/, ''))) return null;
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 계산형 칸 하나 채점. 숫자 칸 = |입력 − 정답| ≤ 0.01, 선택 칸 = 고른 보기(글 또는 0-기반 번호)가 정답 보기 */
export function gradeNumericField(f: NumericField, input: unknown): boolean {
  if (input === null || input === undefined) return false;
  if ('choices' in f) {
    const picked = typeof input === 'number' ? (Number.isInteger(input) ? f.choices[input] : undefined) : typeof input === 'string' ? input : undefined;
    return picked != null && normalizeAnswer(picked) !== '' && normalizeAnswer(picked) === normalizeAnswer(f.answer);
  }
  const n = parseNumericInput(input);
  return n !== null && Number.isFinite(f.value) && Math.abs(n - f.value) <= NUMERIC_TOLERANCE + NUMERIC_EPS;
}

/** 계산형 채점: 칸별 맞음/틀림 + 모든 칸이 맞을 때만 정답. raw 가 배열이 아니면 모든 칸 틀림 */
export function gradeNumeric(q: Pick<Question, 'fields'>, raw: RawAnswer): NumericGrade {
  const fs = q.fields || [];
  const arr = Array.isArray(raw) ? raw : [];
  const fields = fs.map((f, i) => gradeNumericField(f, arr[i]));
  return { correct: fields.length > 0 && fields.every(Boolean), fields };
}

/** 계산형 정답 · 낸 답을 한 줄 글로 ("하한 = 236.67 · 결론 = H0 기각"). raw 를 주면 낸 답(비운 칸 = 빈칸) */
export function numericText(q: Pick<Question, 'fields'>, raw?: RawAnswer): string {
  const arr = Array.isArray(raw) ? raw : null;
  return (q.fields || []).map((f, i) => {
    let v: string;
    if (raw === undefined) v = 'choices' in f ? f.answer : String(f.value);
    else {
      const x = arr?.[i];
      v = x == null || x === '' ? '(빈칸)' : 'choices' in f && typeof x === 'number' ? String(f.choices[x] ?? x) : String(x).trim();
    }
    return `${f.label} = ${v}`;
  }).join(' · ');
}

/** 원래 답(raw)을 채점한다. raw 형식이 문항 유형과 맞지 않으면 오답. 서술형은 여기서 채점하지 않는다(AI 채점, essay.ts) */
export function gradeAnswer(q: Question, raw: RawAnswer): boolean {
  if (raw === null || raw === undefined || q.type === 'essay') return false;
  if (q.type === 'numeric') return gradeNumeric(q, raw).correct;
  if (Array.isArray(raw)) return false;
  if (q.type === 'ox') return typeof raw === 'boolean' && raw === q.answer;
  if (q.type === 'choice') return typeof raw === 'number' && Number.isInteger(raw) && raw === q.answerIndex && raw >= 0;
  return typeof raw === 'string' && checkShortAnswer(raw, q);
}

/** 단어 암기 테스트: 공백 · . · , · - · _ 제거 + 소문자 */
export function normalizeTerm(s: unknown): string {
  return String(s ?? '').toLowerCase().replace(/[\s.,\-_]/g, '');
}
export function checkTermAnswer(input: unknown, t: Term): boolean {
  const n = normalizeTerm(input);
  return !!n && t.terms.some((x) => normalizeTerm(x) === n);
}

/** 서술형 만점 = 기준표 점수 합 */
export function essayMax(q: Pick<Question, 'rubric'>): number {
  return (q.rubric || []).reduce((a, r) => a + (Number.isFinite(r.points) ? r.points : 0), 0);
}
/** 브라우저로 보내는 문항: 서술형은 모범답안 · 기준표 · 채점 참고를 빼고 만점만 붙인다(채점 결과와 함께 따로 보냄) */
export function publicItem<T extends Question>(q: T): T {
  if (q.type !== 'essay') return q;
  const { modelAnswer: _m, rubric: _r, gradingNotes: _n, ...rest } = q;
  return { ...rest, points: essayMax(q) } as T;
}
