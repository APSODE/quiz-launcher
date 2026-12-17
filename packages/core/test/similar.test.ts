import { describe, expect, it } from 'vitest';
import { similarFinder, similarity, type SimilarCorpus, type SimilarHit, type SimilarQuery } from '../src/index.ts';

/** 정의대로 한 쌍씩 전부 비교한 결과 */
function naive(c: SimilarCorpus, q: SimilarQuery, i: number): SimilarHit {
  const hit: SimilarHit = {}, text = q.questions[i];
  const e = c.existing.find((x) => x.subject === q.subject && x.path !== q.excludePath && similarity(text, x.question) >= q.threshold);
  if (e) hit.existing = { path: e.path, question: e.question, score: similarity(text, e.question) };
  const o = c.batch.find((x) => x.name !== q.name && x.subject === q.subject && x.questions.some((y) => similarity(text, y) >= q.threshold));
  if (o) hit.batch = o.name;
  return hit;
}

describe('similarFinder', () => {
  it('한 쌍씩 similarity() 로 비교한 것과 결과가 같다', () => {
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
    const parts = ['페이지', '교체 ', '알고리즘은', ' FIFO', 'fifo', ' 스레드', '가가가', '😀', '\n', '다.', 'a', ''];
    const text = () => Array.from({ length: rnd(7) }, () => parts[rnd(parts.length)]).join('');
    const corpus: SimilarCorpus = {
      existing: Array.from({ length: 400 }, (_, i) => ({ subject: i % 3 ? '운영체제' : '통계', path: `p${i % 20}`, question: text() })),
      batch: ['a', 'b', 'c'].map((name) => ({ name, subject: name === 'c' ? '통계' : '운영체제', questions: Array.from({ length: 40 }, text) })),
    };
    const find = similarFinder(corpus);
    let found = 0;
    for (const threshold of [0.8, 0.5, 1]) for (const b of corpus.batch) {
      const q: SimilarQuery = { ...b, excludePath: 'p4', threshold };
      b.questions.forEach((_, i) => { const r = find(q, i); expect(r).toEqual(naive(corpus, q, i)); if (r.existing) found++; });
    }
    expect(found).toBeGreaterThan(50);
  });
});
