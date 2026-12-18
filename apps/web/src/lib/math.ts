// AI 답의 수식(KaTeX) — 답에 수식이 있을 때만 불러온다(프로그램 · CSS · 글꼴 따로 조각). 2026-12-18 시각화 B안
// 불러오기 전이나 실패하면 null → 화면은 수식 원문을 그대로 보여 준다.
import type { KatexOptions } from 'katex';

type Katex = typeof import('katex').default;
let katex: Katex | null = null;
let loading: Promise<Katex | null> | null = null;

/** 이미 불러왔으면 바로 */
export const katexLoaded = () => katex;

/** 처음 부를 때만 내려받는다. 실패하면 다음에 다시 시도할 수 있게 비운다 */
export function loadKatex(): Promise<Katex | null> {
  return loading ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')])
    .then(([m]) => (katex = m.default))
    .catch(() => { loading = null; return null; });
}

// trust: false → \href · \url · \htmlClass 같은 명령을 막는다(KaTeX 가 입력 글자를 모두 이스케이프해 HTML 을 만든다)
// throwOnError: false → 틀린 식은 그 식만 빨간 원문으로 남고 나머지는 그대로
const OPTS: KatexOptions = { throwOnError: false, trust: false, strict: 'ignore', maxSize: 20, maxExpand: 200, output: 'htmlAndMathml' };
const cache = new Map<string, string>();

/** 수식 → KaTeX HTML. 아직 못 불러왔거나 그리지 못하면 null */
export function texHtml(tex: string, display: boolean): string | null {
  if (!katex) return null;
  const key = (display ? 'D' : 'I') + tex;
  let html = cache.get(key);
  if (html === undefined) {
    try { html = katex.renderToString(tex, { ...OPTS, displayMode: display }); } catch { html = ''; }
    if (cache.size > 500) cache.clear();
    cache.set(key, html);
  }
  return html || null;
}
