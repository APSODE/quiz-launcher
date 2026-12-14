// 나만 숨기기: 내가 숨긴 문항 목록(로그인할 때 한 번 받고, 숨기기 · 되돌리기 때 고친다).
// 세트 풀이 · 시험 모드 · 다시 풀 목록 · 오답 다시 풀기는 이 목록으로 화면에서 거르고, 복습 · 끝없이 풀기 · 완료 판정은 서버가 거른다.
import { computed, signal } from '@preact/signals';
import type { Exam, HiddenItemView, HideInput, HideResult } from '@quiz/core';
import { api } from '../api.ts';
import { dropPool } from './endless.ts';

/** 지금 문항 ID → 숨긴 문항. null = 아직 못 받음 */
export const hiddenItems = signal<Map<string, HiddenItemView> | null>(null);
let loading: Promise<void> | null = null;

export function loadHidden(force = false): Promise<void> {
  if (!force && hiddenItems.value) return Promise.resolve();
  if (loading) return loading;
  loading = api.hidden().then(
    (list) => { hiddenItems.value = new Map(list.map((x) => [x.itemId, x])); },
    () => { if (!hiddenItems.value) hiddenItems.value = new Map(); },   // 못 받으면 숨김 없이 푼다(서버가 복습 등은 따로 거른다)
  ).finally(() => { loading = null; });
  return loading;
}
export const isHidden = (itemId: string) => !!hiddenItems.value?.has(itemId);
/** 지금 숨긴 문항 ID (한 번 읽기: 화면을 연 순간의 목록을 고정할 때) */
export const hiddenNow = (): Set<string> => new Set(hiddenItems.peek()?.keys() ?? []);

/** 세트 경로 → 그 세트에서 숨긴 문항 수(지금 콘텐츠에 있는 것만) */
export const hiddenBySet = computed(() => {
  const m = new Map<string, number>();
  for (const x of hiddenItems.value?.values() ?? []) if (!x.gone) m.set(x.setPath, (m.get(x.setPath) ?? 0) + 1);
  return m;
});
export const hiddenCount = (subject: string, exam: Exam) => [...hiddenItems.value?.values() ?? []].filter((x) => x.subject === subject && x.exam === exam).length;

const changed = () => { dropPool(); };   // 끝없이 풀기 범위를 다시 받게
export async function hideItem(b: HideInput): Promise<HideResult> {
  const r = await api.hide(b);
  const m = new Map(hiddenItems.value ?? []);
  m.set(r.item.itemId, r.item);
  hiddenItems.value = m;
  changed();
  return r;
}
export async function restoreHidden(itemIds: string[]): Promise<number> {
  const r = await api.restoreHidden({ itemIds });
  const m = new Map(hiddenItems.value ?? []);
  for (const id of itemIds) m.delete(id);
  hiddenItems.value = m;
  changed();
  return r.restored;
}
export async function restoreAllHidden(subject: string, exam: Exam): Promise<number> {
  const r = await api.restoreHidden({ all: true, subject, exam });
  hiddenItems.value = new Map([...hiddenItems.value ?? []].filter(([, x]) => !(x.subject === subject && x.exam === exam)));
  changed();
  return r.restored;
}
