// 비슷한 문제 판정: 글자 2-gram 다이스 유사도 (check.js --dup 과 같은 방식의 간이판)
export function bigrams(s: string): Map<string, number> {
  const t = String(s).replace(/\s+/g, '').toLowerCase();
  const m = new Map<string, number>();
  for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); }
  return m;
}
export function similarity(a: string, b: string): number {
  const A = bigrams(a), B = bigrams(b);
  let inter = 0, na = 0, nb = 0;
  A.forEach((v, k) => { na += v; const w = B.get(k); if (w) inter += Math.min(v, w); });
  B.forEach((v) => { nb += v; });
  return na + nb === 0 ? (a === b ? 1 : 0) : (2 * inter) / (na + nb);
}

// ── 여러 문항 비교 (업로드 검사) — similarity() 와 판정 · 점수가 같고, 2-gram 을 문항마다 한 번만 만든다 ──

/** 정렬한 2-gram 목록(중복 포함). 글자 2개 = 숫자 하나 */
function gramsOf(s: string): Uint32Array {
  const t = String(s).replace(/\s+/g, '').toLowerCase();
  const out = new Uint32Array(Math.max(0, t.length - 1));
  for (let i = 0; i < out.length; i++) out[i] = t.charCodeAt(i) * 65536 + t.charCodeAt(i + 1);
  return out.sort();
}

/** 유사도가 th 이상이면 그 점수, 아니면 -1 */
function scoreAtLeast(a: string, A: Uint32Array, b: string, B: Uint32Array, th: number): number {
  const n = A.length + B.length;
  if (n === 0) { const s = a === b ? 1 : 0; return s >= th ? s : -1; }
  if ((2 * Math.min(A.length, B.length)) / n < th) return -1;   // 길이만으로 th 에 못 미침
  let i = 0, j = 0, inter = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) { inter++; i++; j++; } else if (A[i] < B[j]) i++; else j++;
  }
  const s = (2 * inter) / n;
  return s >= th ? s : -1;
}

/** 비교 대상: 기존 문항 전체 + 같이 올린 파일들 */
export interface SimilarCorpus {
  existing: { subject: string; path: string; question: string }[];
  batch: { name: string; subject: string; questions: string[] }[];
}
/** 파일 하나의 비교 요청 */
export interface SimilarQuery { name: string; subject: string; questions: string[]; excludePath?: string; threshold: number }
/** 문항 하나의 결과: 처음 나온 비슷한 기존 문항 · 처음 나온 같이 올린 파일 */
export interface SimilarHit { existing?: { path: string; question: string; score: number }; batch?: string }

/** 문항 하나씩 비교하는 함수를 만든다. 비교 대상의 2-gram 은 처음 쓸 때 한 번만 계산한다 */
export function similarFinder(corpus: SimilarCorpus): (q: SimilarQuery, index: number) => SimilarHit {
  const bySubject = new Map<string, { path: string; question: string; grams: Uint32Array }[]>();
  const existingOf = (subject: string) => {
    let list = bySubject.get(subject);
    if (!list) bySubject.set(subject, list = corpus.existing.filter((e) => e.subject === subject).map((e) => ({ path: e.path, question: e.question, grams: gramsOf(e.question) })));
    return list;
  };
  const batchGrams: (Uint32Array[] | undefined)[] = [];
  return (q, index) => {
    const text = q.questions[index], grams = gramsOf(text), hit: SimilarHit = {};
    for (const e of existingOf(q.subject)) {
      if (e.path === q.excludePath) continue;
      const score = scoreAtLeast(text, grams, e.question, e.grams, q.threshold);
      if (score >= 0) { hit.existing = { path: e.path, question: e.question, score }; break; }
    }
    for (let i = 0; i < corpus.batch.length; i++) {
      const o = corpus.batch[i];
      if (o.name === q.name || o.subject !== q.subject) continue;
      const gs = batchGrams[i] ??= o.questions.map(gramsOf);
      if (o.questions.some((x, k) => scoreAtLeast(text, grams, x, gs[k], q.threshold) >= 0)) { hit.batch = o.name; break; }
    }
    return hit;
  };
}
