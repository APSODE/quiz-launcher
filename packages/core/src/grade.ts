// 채점: 브라우저(즉시 표시)와 서버(저장용 재채점)가 같은 함수를 쓴다. 규칙은 기존 실행기와 같다.
import { normalizeAnswer } from './parse.ts';
import type { Question, RawAnswer, Term } from './types.ts';

export function checkShortAnswer(input: unknown, q: Pick<Question, 'answers'>): boolean {
  const norm = normalizeAnswer(input ?? '');
  if (!norm) return false;
  return (q.answers || []).some((a) => normalizeAnswer(a) === norm);
}

/** 원래 답(raw)을 채점한다. raw 형식이 문항 유형과 맞지 않으면 오답. 서술형은 여기서 채점하지 않는다(AI 채점, essay.ts) */
export function gradeAnswer(q: Question, raw: RawAnswer): boolean {
  if (raw === null || raw === undefined || q.type === 'essay') return false;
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
