// 글 속 `코드` 표기 나누기 — 마크다운(CommonMark) 코드 표기 규칙: 백틱 n개로 열면 정확히 n개짜리 백틱으로 닫는다.
// 그래서 백틱이 들어간 코드는 `` result=`expr 4 \* 2` `` 처럼 백틱 2개로 감싼다(안쪽 앞뒤 공백 하나씩은 지운다).
// 닫는 짝이 없는 백틱은 글자 그대로 둔다. 코드 표기는 한 줄 안에서만 본다(짝 없는 백틱이 여러 줄을 삼키지 않게).
// 웹 RichText(그리기)와 세트 검사(짝 없는 백틱 경고)가 같은 규칙을 쓴다.

export type InlinePart = { code: string } | { text: string };

/** 코드 블록(```)이 없는 글 조각을 글자 · 코드로 나눈다 */
export function splitInlineCode(text: string): InlinePart[] {
  const out: InlinePart[] = [];
  let buf = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '`') { buf += text[i++]; continue; }
    let n = 0;
    while (text[i + n] === '`') n++;
    // 같은 줄에서 정확히 n개짜리 백틱 묶음을 찾는다
    let j = i + n, close = -1;
    while (j < text.length && text[j] !== '\n') {
      if (text[j] !== '`') { j++; continue; }
      let m = 0;
      while (text[j + m] === '`') m++;
      if (m === n) { close = j; break; }
      j += m;
    }
    if (close < 0) { buf += text.slice(i, i + n); i += n; continue; }
    let code = text.slice(i + n, close);
    if (code.length > 2 && code.startsWith(' ') && code.endsWith(' ') && code.trim()) code = code.slice(1, -1);
    if (buf) { out.push({ text: buf }); buf = ''; }
    out.push({ code });
    i = close + n;
  }
  if (buf) out.push({ text: buf });
  return out;
}

const FENCE_RE = /```[ \t]*[\w+#.-]*[ \t]*\n[\s\S]*?\n?```/g;

/** 코드 블록 밖에서 짝 없이 남은 백틱이 있는가 (글자 그대로 보이게 되므로 검사 경고) */
export function hasStrayBacktick(text: string | undefined | null): boolean {
  if (!text) return false;
  const rest = String(text).replace(FENCE_RE, '\n');
  return splitInlineCode(rest).some((p) => 'text' in p && p.text.includes('`'));
}
