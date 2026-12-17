// 비슷한 문제 비교 스레드 (similarPool.ts 가 띄운다). 남은 문항을 하나씩 집어 가며 비교하고, 다 떨어지면 한꺼번에 돌려준다
import { parentPort, workerData } from 'node:worker_threads';
import { similarFinder, type SimilarCorpus, type SimilarHit, type SimilarQuery } from '@quiz/core/similar';

export interface SimilarWorkerData { corpus: SimilarCorpus; queries: SimilarQuery[]; next: Int32Array<SharedArrayBuffer> }
/** [몇 번째 요청, 몇 번째 문항, 결과] */
export type SimilarWorkerResult = [number, number, SimilarHit][];

const { corpus, queries, next } = workerData as SimilarWorkerData;
const tasks = queries.flatMap((q, qi) => q.questions.map((_, i) => [qi, i] as const));
const find = similarFinder(corpus);
const out: SimilarWorkerResult = [];
for (let t = Atomics.add(next, 0, 1); t < tasks.length; t = Atomics.add(next, 0, 1)) {
  const [qi, i] = tasks[t];
  out.push([qi, i, find(queries[qi], i)]);
}
parentPort!.postMessage(out);
