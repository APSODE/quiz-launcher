// 서술형 AI 채점: 채점기 상태(30초마다 확인 — 켜지면 흐려진 문제가 저절로 돌아옴) · 세트별 내 서술형 점수
import { signal } from '@preact/signals';
import type { EssaySetStat, EssayStatus, SetSummary } from '@quiz/core';
import { api } from '../api.ts';

export const essayStatus = signal<EssayStatus | null>(null);
let timer: ReturnType<typeof setInterval> | null = null;
let users = 0;

async function refresh() {
  try { essayStatus.value = await api.essayStatus(); }
  catch { /* 서버 연결 실패: 마지막 값을 둔다 */ }
}
/** 서술형이 보이는 화면에서 부른다. 돌려준 함수로 해제 */
export function watchEssayStatus(): () => void {
  users++;
  if (!timer) { void refresh(); timer = setInterval(() => { if (document.visibilityState !== 'hidden') void refresh(); }, 30_000); }
  return () => { users--; if (users <= 0 && timer) { clearInterval(timer); timer = null; users = 0; } };
}
export const refreshEssayStatus = refresh;

/** 문구: 채점기를 쓸 수 없는 이유 */
export function essayOffText(s: EssayStatus | null, short = false): string {
  if (!s || s.available) return '';
  if (!s.enabled) return short ? '채점 멈춤' : '관리자가 AI 채점을 잠시 멈췄어요.';
  return short ? '채점기 꺼짐' : '채점 PC가 꺼져 있어 지금은 풀 수 없어요. 켜지면 바로 열려요.';
}

export const hasEssay = (s: Pick<SetSummary, 'typeCounts'>) => (s.typeCounts.essay ?? 0) > 0;
/** 서술형만 있는 세트(채점기가 꺼지면 카드 전체를 막는다) */
export const essayOnly = (s: Pick<SetSummary, 'typeCounts' | 'questionCount'>) => hasEssay(s) && s.typeCounts.essay === s.questionCount;

export const essayStats = signal<Map<string, EssaySetStat> | null>(null);
export function loadEssayStats(): void {
  api.essayStats().then((l) => { essayStats.value = new Map(l.map((x) => [x.setPath, x])); }, () => { /* 없어도 됨 */ });
}
