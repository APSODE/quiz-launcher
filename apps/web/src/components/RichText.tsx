// 문항 · 해설 글의 마크다운 코드 표기만 그린다: ```lang … ``` 코드 블록 → <pre class="code">, `글자` → <code class="ic">.
// 나머지는 글자 그대로(줄바꿈은 부모의 white-space: pre-wrap). HTML 은 해석하지 않는다(Preact 가 글자로 넣음).
import type { ComponentChildren } from 'preact';

const FENCE = /```[ \t]*([\w+#.-]*)[ \t]*\n([\s\S]*?)\n?```/g;

function inline(text: string, key: string): ComponentChildren[] {
  const out: ComponentChildren[] = [];
  let last = 0, n = 0;
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(<code class="ic" key={`${key}c${n++}`}>{m[1]}</code>);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// ── C++ 문법 강조 (라이브러리 없이: 주석 · 전처리 · 문자열 · 숫자 · 키워드 · 자료형 · 함수 이름만)
const KW = new Set('if else for while do switch case default break continue return goto try catch throw new delete this class struct union enum namespace using public private protected virtual override final friend operator template typename typedef static const constexpr volatile mutable inline explicit extern sizeof nullptr true false NULL'.split(' '));
const TY = new Set('int long short char bool float double void unsigned signed auto size_t string vector list map set pair ostream istream wchar_t'.split(' '));
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(^[ \t]*#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)[uUlLfF]*\b)|([A-Za-z_]\w*)/gm;

export function highlightCpp(code: string): ComponentChildren[] {
  const out: ComponentChildren[] = [];
  let last = 0, n = 0;
  for (const m of code.matchAll(TOKEN)) {
    const [t, cm, pp, str, num, id] = m;
    let cls = '';
    if (cm) cls = 'hl-cm'; else if (pp) cls = 'hl-pp'; else if (str) cls = 'hl-st'; else if (num) cls = 'hl-nu';
    else if (id) cls = KW.has(id) ? 'hl-kw' : TY.has(id) ? 'hl-ty' : /^\s*\(/.test(code.slice(m.index! + t.length)) ? 'hl-fn' : '';
    if (!cls) continue;
    if (m.index! > last) out.push(code.slice(last, m.index));
    out.push(<span class={cls} key={n++}>{t}</span>);
    last = m.index! + t.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
const CPP_LANGS = new Set(['', 'cpp', 'c++', 'cc', 'c', 'h', 'hpp']);

/** 코드 블록이 있는지 (목록처럼 좁은 곳에서 코드를 접어 보여 줄 때) */
export const hasCode = (text: string | undefined) => !!text && /```/.test(text);

/** 코드 블록을 뺀 첫 문단(목록 한 줄 요약용) */
export const plainLead = (text: string) => text.replace(FENCE, ' ').replace(/\s*\n\s*/g, ' ').trim();

export function RichText({ text }: { text: string | undefined | null }) {
  if (!text) return null;
  const out: ComponentChildren[] = [];
  let last = 0, n = 0;
  for (const m of text.matchAll(FENCE)) {
    // 블록 앞뒤 줄바꿈은 상자가 대신하므로 지운다
    const before = text.slice(last, m.index).replace(/\n+$/, '');
    if (before) out.push(...inline(before, `t${n}`));
    out.push(<pre class="code" key={`b${n}`} data-lang={m[1] || undefined}><code>{CPP_LANGS.has((m[1] || '').toLowerCase()) ? highlightCpp(m[2]) : m[2]}</code></pre>);
    last = m.index! + m[0].length;
    if (text[last] === '\n') last++;
    n++;
  }
  const rest = text.slice(last);
  if (rest) out.push(...inline(rest, 't'));
  return <>{out}</>;
}
