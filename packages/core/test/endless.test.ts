import { describe, it, expect } from 'vitest';
import {
  compactKinds, endlessKindsOf, endlessRangeQuery, endlessUnitOf, endlessUnitsFor, ENDLESS_FULL_UNIT, followUnits, inEndlessRange, parseEndlessRange,
} from '../src/index.ts';

const items = [
  { kind: '개념익히기', unit: '7장', type: 'ox' },
  { kind: '일반문제', unit: '7장', type: 'choice' },
  { kind: '일반문제', unit: '8장', type: 'short' },
  { kind: '모의고사', unit: '8장', type: 'ox' },
  { kind: '모의고사', unit: ENDLESS_FULL_UNIT, type: 'short' },
  { kind: '기출', unit: ENDLESS_FULL_UNIT, type: 'ox' },
];

describe('끝없이 풀기 범위(분류 × 장 × 유형)', () => {
  it('장 없는 모의고사 · 기출은 전 범위 묶음 하나로', () => {
    expect(endlessUnitOf('모의고사', undefined)).toBe(ENDLESS_FULL_UNIT);
    expect(endlessUnitOf('모의고사', '모의고사')).toBe(ENDLESS_FULL_UNIT);
    expect(endlessUnitOf('기출', '기출')).toBe(ENDLESS_FULL_UNIT);
    expect(endlessUnitOf('기출', '')).toBe(ENDLESS_FULL_UNIT);
    expect(endlessUnitOf('모의고사', '8장')).toBe('8장');
    expect(endlessUnitOf('일반문제', undefined)).toBe('기타');
    expect(endlessUnitOf('일반문제', '모의고사')).toBe('모의고사');
  });

  it('있는 분류만 정한 차례로, 분류 안의 장만', () => {
    expect(endlessKindsOf(items)).toEqual(['개념익히기', '일반문제', '모의고사', '기출']);
    expect(endlessKindsOf(items.slice(1, 3))).toEqual(['일반문제']);
    expect(endlessUnitsFor(items, ['개념익히기']).sort()).toEqual(['7장']);
    expect(endlessUnitsFor(items, ['모의고사', '기출']).sort()).toEqual(['8장', ENDLESS_FULL_UNIT].sort());
    expect(endlessUnitsFor(items, []).length).toBe(3);   // 빈 목록 = 전체
  });

  it('분류 × 장 × 유형 교집합만', () => {
    const r = { kinds: ['일반문제', '모의고사'], units: ['8장'], types: ['ox', 'short'] };
    expect(items.filter((i) => inEndlessRange(i, r))).toEqual([items[2], items[3]]);
    expect(items.filter((i) => inEndlessRange(i, { ...r, kinds: ['모의고사'] }))).toEqual([items[3]]);
  });

  it('분류가 없으면(예전 주소 · 기록 · kind 없는 문항) 모든 분류', () => {
    const old = parseEndlessRange(new URLSearchParams('subject=a&exam=b&u=7장&u=8장&t=ox&weak=1'));
    expect(old).toEqual({ kinds: [], units: ['7장', '8장'], types: ['ox'], weak: true });
    expect(items.filter((i) => inEndlessRange(i, old))).toEqual([items[0], items[3]]);
    expect(inEndlessRange({ unit: '7장', type: 'ox' }, old)).toBe(true);
    expect(inEndlessRange({ unit: '7장', type: 'ox' }, { ...old, kinds: ['일반문제'] })).toBe(false);
  });

  it('주소에 분류를 넣고 다시 읽는다', () => {
    const r = { kinds: ['개념익히기', '기출'], units: ['7장', ENDLESS_FULL_UNIT], types: ['ox'], weak: false };
    const q = endlessRangeQuery(new URLSearchParams({ subject: '운영체제', exam: '기말고사' }), r);
    expect(q.getAll('k')).toEqual(['개념익히기', '기출']);
    expect(parseEndlessRange(new URLSearchParams(q.toString()))).toEqual(r);
    expect(endlessRangeQuery(new URLSearchParams(), { ...r, kinds: [] }).has('k')).toBe(false);
  });

  it('분류를 바꾸면 장 선택이 따라간다', () => {
    // 장을 모두 골라 두었으면 새 분류의 장 모두
    expect(followUnits(['7장', '8장'], ['7장', '8장'], ['8장', ENDLESS_FULL_UNIT])).toEqual(['8장', ENDLESS_FULL_UNIT]);
    // 일부만 골랐으면 새 분류에 있는 것만
    expect(followUnits(['7장'], ['7장', '8장', '9장'], ['7장', '9장'])).toEqual(['7장']);
    // 하나도 안 남으면 새 분류 전체
    expect(followUnits(['7장'], ['7장', '8장'], ['8장', '9장'])).toEqual(['8장', '9장']);
  });

  it('분류를 모두 고르면 주소에서는 전체(빈 목록)', () => {
    expect(compactKinds(['일반문제', '모의고사'], ['일반문제', '모의고사'])).toEqual([]);
    expect(compactKinds(['모의고사'], ['일반문제', '모의고사'])).toEqual(['모의고사']);
  });
});
