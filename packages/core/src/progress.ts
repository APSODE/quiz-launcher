// 풀이 편의 기능의 공통 계약: 이어서 풀기(풀던 기록) · 복습 나눠 풀기 · 실전 시험 모드 (설계 5.4 · 7장)
import { questionHash } from './itemId.ts';
import type { Exam, Kind, Question, RawAnswer } from './types.ts';

/** 시험 모드 제한 시간(분). 0 = 없음. 시험 시간이 정해지면 여기만 바꾼다 */
export const EXAM_LIMITS = [30, 50, 75, 0] as const;
export const EXAM_LIMIT_DEFAULT = 50;
/** 열 때 풀이 방식(일반 풀이 · 시험 모드)을 고르는 세트 분류. 나머지는 바로 일반 풀이 */
export const EXAM_KINDS: Kind[] = ['모의고사', '기출'];

/** 복습을 나눠 풀 때 고를 수 있는 문항 수 (여기에 '전부') */
export const REVIEW_COUNTS = [10, 20, 30] as const;

/** 답 하나. print 는 풀 때의 질문 · 보기 지문(itemPrint): 그사이 문항이 고쳐지면 달라진다 */
export interface ProgressAnswer {
  itemId: string;
  raw: RawAnswer;
  print: string;
  guess?: boolean;           // 일반 풀이: 찍었어요
  peek?: boolean;            // 일반 풀이: 보고 풀었어요 (답 내기 전에도 켤 수 있음)
  essayJob?: number;         // 일반 풀이의 서술형: 채점 작업 번호
  skipped?: boolean;         // 일반 풀이의 서술형: 건너뜀
}
/** 시험 모드 상태. usedMs = 화면을 열어 둔 동안 쓴 시간(닫아 두면 멈춘다) */
export interface ExamProgress {
  limitMin: number;          // 0 = 제한 없음
  usedMs: number;
  overOk: boolean;           // 시간이 끝난 뒤 '계속 풀기'를 골랐는가
  later: string[];           // 나중에 볼 문항 ID
  cur: string | null;        // 보던 문항 ID
}
/** 풀던 세트 (사용자 · 세트마다 하나). runId = 끝냈을 때 보낼 clientSessionId */
export interface SetProgress {
  setPath: string;
  runId: string;
  startedAt: number;
  savedAt: number;
  answers: ProgressAnswer[];
  exam?: ExamProgress;       // 있으면 시험 모드
}
/** GET /me/progress/set: 지웠거나 끝낸 기록은 cleared 로 알린다(다른 기기에 남은 옛 기록을 되살리지 않게) */
export interface ProgressState { progress: SetProgress | null; cleared: { runId: string; savedAt: number } | null }
/** GET /me/progress: 풀다 만 세트 목록(최근 순) */
export interface ProgressSummary { setPath: string; subject: string; exam: Exam; title: string; answered: number; total: number; examMode: boolean; savedAt: number }

/** 질문 글 · 보기가 그대로인지 보는 지문. 고정 ID 문항은 글이 바뀌어도 ID 가 같아서 따로 본다 */
export function itemPrint(q: Pick<Question, 'type' | 'question' | 'choices'> & { fields?: Question['fields'] }): string {
  // 계산형: 답이 칸 순서대로라 칸 이름 · 선택 칸 보기가 바뀌어도 다른 문항으로 본다 (다른 유형은 예전과 같은 값)
  const fs = q.type === 'numeric' ? (q.fields || []).map((f) => [f.label, ...('choices' in f ? f.choices : [])].join('\u0002')) : [];
  return questionHash([q.type, q.question, ...(q.choices || []), ...fs].join('\u0001'));
}
/** 답을 적었는가 (건너뛴 서술형도 지나온 문항으로 센다). 일반 풀이는 비워 두고 확인한 것도 answers 에 들어 있다 */
export const filledRaw = (raw: RawAnswer | undefined): boolean => raw != null
  && (Array.isArray(raw) ? raw.some((x) => x != null && String(x).trim() !== '') : typeof raw !== 'string' || raw.trim() !== '');

/** 저장된 답을 지금 세트에 맞춘다: 그대로인 문항의 답만 남기고, 빠지거나 고쳐진 수를 센다 */
export function matchProgress<T extends Question & { itemId: string }>(p: SetProgress, items: T[]): { kept: Map<string, ProgressAnswer>; changed: number } {
  const prints = new Map(items.map((q) => [q.itemId, itemPrint(q)]));
  const kept = new Map<string, ProgressAnswer>();
  let changed = 0;
  for (const a of p.answers) {
    if (prints.get(a.itemId) === a.print) kept.set(a.itemId, a); else changed++;
  }
  return { kept, changed };
}
