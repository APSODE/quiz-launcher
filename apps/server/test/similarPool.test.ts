import { describe, expect, it, vi } from 'vitest';
import type { SimilarCorpus, SimilarQuery } from '@quiz/core';
import { findSimilarParallel } from '../src/similarPool.ts';

const text = (i: number) => `문제 ${i * 7919} 번: ${'가나다라마바사아자차카타파하'.slice(i % 9)} 의 값 ${i * 104729} 을 고르시오`;
const corpus: SimilarCorpus = {
  existing: Array.from({ length: 600 }, (_, i) => ({ subject: '운영체제', path: `운영체제/${i % 30}.jsx`, question: text(i) })),
  batch: [{ name: 'a.json', subject: '운영체제', questions: Array.from({ length: 30 }, (_, i) => text(i * 40)) }, { name: 'b.json', subject: '운영체제', questions: [text(80), '전혀 다른 내용'] }],
};
const queries: SimilarQuery[] = corpus.batch.map((b) => ({ ...b, threshold: 0.8 }));

describe('findSimilarParallel', () => {
  it('스레드 여러 개로 나눠도 바로 계산한 것과 결과 · 순서가 같다', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const inline = await findSimilarParallel(corpus, queries, 4, { inlinePairs: Infinity });
    const [a, b] = await Promise.all([1, 2].map(() => findSimilarParallel(corpus, queries, 4, { inlinePairs: 0 })));
    expect(a).toEqual(inline);
    expect(b).toEqual(inline);
    expect(inline[0].some((h) => h.existing)).toBe(true);
    expect(err).not.toHaveBeenCalled();   // 스레드가 실패해 메인에서 계산한 것이 아님
    err.mockRestore();
  });

  it('스레드가 실패하면 메인 스레드에서 같은 결과를 낸다', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const bad = { ...corpus, x: () => 0 } as SimilarCorpus;   // 함수는 스레드로 보낼 수 없다
    expect(await findSimilarParallel(bad, queries, 2, { inlinePairs: 0 })).toEqual(await findSimilarParallel(corpus, queries, 2, { inlinePairs: Infinity }));
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });
});
