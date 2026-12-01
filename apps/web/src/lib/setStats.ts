// 세트별 내 풀이 기록 (GET /me/set-stats). 한 번 받아 두고, 세트를 끝까지 풀면 다시 받는다
import { signal } from '@preact/signals';
import type { SetStat, SetSummary } from '@quiz/core';
import { api } from '../api.ts';

export const setStats = signal<Map<string, SetStat> | null>(null);
let loading: Promise<void> | null = null;
let stale = true;

export function loadSetStats(force = false): Promise<void> {
  if (!force && !stale && setStats.value) return Promise.resolve();
  if (loading) return loading;
  loading = api.setStats().then(
    (list) => { setStats.value = new Map(list.map((x) => [x.setPath, x])); stale = false; },
    () => { if (!setStats.value) setStats.value = new Map(); },
  ).finally(() => { loading = null; });
  return loading;
}
/** 세트 풀이를 저장한 뒤: 다음에 목록을 볼 때 다시 받게 */
export function invalidateSetStats() { stale = true; void loadSetStats(true); }
export function statOf(path: string): SetStat | undefined { return setStats.value?.get(path); }
/** 목록 중 한 번이라도 끝까지 푼 세트 수 */
export function solvedCount(sets: SetSummary[]): number { const m = setStats.value; return m ? sets.filter((s) => m.has(s.path)).length : 0; }
/** 60% 미만이면 낮은 점수(주황) */
export const lowScore = (score: number, total: number) => total > 0 && score / total < 0.6;
