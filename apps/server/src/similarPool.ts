// 업로드 검사의 '비슷한 문제' 비교를 여러 코어로 나눠 한다. 그동안 서버(메인 스레드)는 다른 요청을 계속 처리한다
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { similarFinder, type SimilarCorpus, type SimilarHit, type SimilarQuery } from '@quiz/core';
import type { SimilarWorkerData, SimilarWorkerResult } from './similarWorker.ts';
import { Lock } from './git.ts';

/** 비교할 쌍이 이보다 적으면 스레드를 띄우는 것이 더 느리므로 바로 계산한다 */
const INLINE_PAIRS = 20_000;
const TIMEOUT_MS = 60_000;
const queue = new Lock();   // 검사 여러 건이 겹쳐도 스레드 수가 늘지 않게 차례로

function runWorkers(corpus: SimilarCorpus, queries: SimilarQuery[], threads: number): Promise<SimilarHit[][]> {
  const data: SimilarWorkerData = { corpus, queries, next: new Int32Array(new SharedArrayBuffer(4)) };
  const hits: SimilarHit[][] = queries.map(() => []);
  const workers: Worker[] = [];
  let timer: NodeJS.Timeout | undefined;
  const one = () => new Promise<void>((resolve, reject) => {
    const w = new Worker(new URL('./similarWorker.ts', import.meta.url), { workerData: data, resourceLimits: { maxOldGenerationSizeMb: 256 } });
    workers.push(w);
    w.once('message', (r: SimilarWorkerResult) => { for (const [qi, i, h] of r) hits[qi][i] = h; resolve(); });
    w.once('error', reject);
    w.once('exit', (code) => reject(new Error(`비교 스레드가 결과 없이 끝났습니다(${code})`)));
  });
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('비교 시간 초과')), TIMEOUT_MS); });
  return Promise.race([Promise.all(Array.from({ length: threads }, one)), timeout])
    .then(() => hits)
    .finally(() => { clearTimeout(timer); for (const w of workers) void w.terminate(); });
}

/** 요청마다 · 문항마다 결과(요청 순서 · 문항 순서 그대로). 스레드가 실패하면 이 스레드에서 같은 비교를 한다 */
export async function findSimilarParallel(corpus: SimilarCorpus, queries: SimilarQuery[], maxThreads: number, opts: { inlinePairs?: number } = {}): Promise<SimilarHit[][]> {
  const inline = () => { const find = similarFinder(corpus); return queries.map((q) => q.questions.map((_, i) => find(q, i))); };
  const total = queries.reduce((n, q) => n + q.questions.length, 0);
  const size = corpus.existing.length + corpus.batch.reduce((n, o) => n + o.questions.length, 0);
  if (total * size < (opts.inlinePairs ?? INLINE_PAIRS)) return inline();
  const threads = Math.max(1, Math.min(maxThreads, availableParallelism() - 1, total));
  return queue.run(async () => {
    try { return await runWorkers(corpus, queries, threads); }
    catch (e) { console.error('비슷한 문제 비교 스레드 실패 — 메인 스레드에서 계산합니다:', e); return inline(); }
  });
}
