// 끝없이 풀기 범위: 분류(개념익히기 · 일반문제 · 모의고사 · 기출) × 장 × 유형.
// 화면(범위 고르는 창 · 풀이 화면)과 서버(범위 응답의 장 이름)가 함께 쓴다.
import { KINDS, type Kind } from './types.ts';

/** 장 정보가 없는 모의고사 · 기출 묶음 이름 (과목 화면의 '실전 (전 범위)' 묶음과 같은 이름) */
export const ENDLESS_FULL_UNIT = '실전 (전 범위)';
/** 끝없이 풀기에 나오는 분류(단어집 제외)와 짧은 이름 */
export const ENDLESS_KINDS: { k: Exclude<Kind, '단어집'>; label: string }[] = [
  { k: '개념익히기', label: '개념 익히기' }, { k: '일반문제', label: '일반 문제' }, { k: '모의고사', label: '모의고사' }, { k: '기출', label: '기출' },
];
export const endlessKindLabel = (k: string) => ENDLESS_KINDS.find((x) => x.k === k)?.label ?? k;

/** 범위에서 쓰는 장 이름. 모의고사 · 기출은 unit 이 없거나 "모의고사" · "기출"(여러 장을 섞은 세트)이면 전 범위 묶음 하나로 */
export function endlessUnitOf(kind: string, unit: string | undefined | null): string {
  if ((kind === '모의고사' || kind === '기출') && (!unit || unit === '모의고사' || unit === '기출')) return ENDLESS_FULL_UNIT;
  return unit || '기타';
}

/** kinds 가 비었으면 모든 분류(예전 주소 · 기록과 하위 호환) */
export interface EndlessRange { kinds: string[]; units: string[]; types: string[]; weak: boolean }
type RangeItem = { kind?: string; unit: string; type: string };
export const kindIn = (it: { kind?: string }, kinds: string[]) => !kinds.length || (it.kind != null && kinds.includes(it.kind));
export const inEndlessRange = (it: RangeItem, r: Pick<EndlessRange, 'kinds' | 'units' | 'types'>) =>
  kindIn(it, r.kinds) && r.units.includes(it.unit) && r.types.includes(it.type);

/** 범위에 실제로 있는 분류(정한 차례대로) */
export function endlessKindsOf(items: { kind?: string }[]): string[] {
  const has = new Set(items.map((i) => i.kind));
  return [...ENDLESS_KINDS.map((x) => x.k as string), ...KINDS].filter((k, i, a) => a.indexOf(k) === i && has.has(k));
}
/** 고른 분류 안에 있는 장 */
export function endlessUnitsFor(items: RangeItem[], kinds: string[]): string[] {
  return [...new Set(items.filter((i) => kindIn(i, kinds)).map((i) => i.unit))];
}
/**
 * 분류를 바꿨을 때 장 선택: 장을 모두 골라 두었으면 새 분류의 장도 모두, 아니면 새 분류에 있는 장만 남긴다.
 * 남는 장이 없으면 새 분류의 장 전체.
 */
export function followUnits(picked: string[], before: string[], after: string[]): string[] {
  const all = before.length > 0 && before.every((u) => picked.includes(u));
  if (all) return [...after];
  const keep = picked.filter((u) => after.includes(u));
  return keep.length ? keep : [...after];
}
/** 고른 분류가 있는 분류 전부면 [](= 전체)로 줄인다. 나중에 생긴 분류도 '전체'에 들어가게 */
export const compactKinds = (kinds: string[], present: string[]) => present.every((k) => kinds.includes(k)) ? [] : kinds.filter((k) => present.includes(k));

/** 주소 쿼리: k=분류 u=장 t=유형 weak=1|0 */
export function endlessRangeQuery(q: URLSearchParams, r: EndlessRange): URLSearchParams {
  r.kinds.forEach((x) => q.append('k', x));
  r.units.forEach((x) => q.append('u', x));
  r.types.forEach((x) => q.append('t', x));
  q.set('weak', r.weak ? '1' : '0');
  return q;
}
export function parseEndlessRange(q: URLSearchParams): EndlessRange {
  return { kinds: q.getAll('k'), units: q.getAll('u'), types: q.getAll('t'), weak: q.get('weak') !== '0' };
}
