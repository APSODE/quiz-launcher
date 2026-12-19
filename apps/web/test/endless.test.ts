// 끝없이 풀기 분류 · 출제 차례: '보고 맞힘'(peek)은 지난번 틀림 다음, 찍어서 맞힘 앞
import { describe, expect, it, vi } from 'vitest';
import type { EndlessItem, EndlessItemState } from '@quiz/core';
vi.mock('../src/api.ts', () => ({ api: {} }));   // 브라우저 전용(window) 모듈은 빼고 차례 계산만
import { CAT_LABEL, CAT_ORDER, catOf, countRange, EndlessQueue, memOf } from '../src/lib/endless.ts';

const item = (id: string): EndlessItem => ({ itemId: id, type: 'ox', question: id, setPath: 's', unit: '1장', kind: '일반문제', category: '일반' } as unknown as EndlessItem);
const st = (itemId: string, lastOk: boolean, mark: 0 | 1 | 2 = 0): EndlessItemState => ({ itemId, n: 1, lastOk, guessed: mark === 1, peeked: mark === 2, at: 1 });

describe('끝없이 풀기 · 보고 맞힘 분류', () => {
  it('분류: 마지막이 보고 맞힘이면 peek, 틀림이 먼저, 옛 응답(peeked 없음)은 그대로', () => {
    const mem = memOf([st('a', true, 2), st('b', true, 1), st('c', false), st('d', true)]);
    expect(['a', 'b', 'c', 'd', 'e'].map((id) => catOf(mem.get(id)))).toEqual(['peek', 'guess', 'wrong', 'ok', 'new']);
    const old = memOf([{ itemId: 'x', n: 1, lastOk: true, guessed: false, at: 1 } as unknown as EndlessItemState]);
    expect(catOf(old.get('x'))).toBe('ok');
    expect(CAT_LABEL.peek).toBe('보고 맞힘');
    expect(CAT_ORDER).toEqual(['new', 'wrong', 'peek', 'guess', 'ok']);
  });

  it('약한 것부터: 안 푼 → 틀림 → 보고 맞힘 → 찍어서 맞힘 → 맞힘 순서 · 남은 수 · 범위 수', () => {
    const items = ['ok1', 'g1', 'p1', 'w1', 'n1', 'p2'].map(item);
    const mem = memOf([st('ok1', true), st('g1', true, 1), st('p1', true, 2), st('w1', false), st('p2', true, 2)]);
    const r = { kinds: [], units: ['1장'], types: ['ox' as const] };
    expect(countRange(items, mem, r)).toEqual({ n: 6, new: 1, wrong: 1, peek: 2, guess: 1, ok: 1 });
    const q = new EndlessQueue(items, mem, true, () => 0.5);
    const b = q.nextBundle();
    expect(b.slots.map((s) => s.why)).toEqual(['new', 'wrong', 'peek', 'peek', 'guess', 'ok']);
    expect(b.slots.map((s) => s.item.itemId).slice(0, 2)).toEqual(['n1', 'w1']);
    expect(q.remaining()).toEqual({ new: 0, wrong: 0, peek: 0, guess: 0, ok: 0 });
  });

  it('풀고 나면: 맞힌 답에 보고 풀었어요 표시 → 다음 바퀴에 peek, 다시 제대로 맞히면 ok', () => {
    const q = new EndlessQueue([item('a')], memOf([]), true, () => 0.5);
    q.reveal('a', true, 0, 1);
    q.peek('a', true);
    expect(q.cat('a')).toBe('peek');
    q.reveal('a', true, 1, 2);
    expect(q.cat('a')).toBe('ok');
    q.reveal('a', false, 2, 3);
    q.peek('a', true);                     // 틀린 답의 표시는 무시
    expect(q.cat('a')).toBe('wrong');
  });
});
