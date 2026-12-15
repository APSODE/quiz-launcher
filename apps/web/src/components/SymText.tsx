// 글자 위에 막대 · 모자를 얹은 통계 기호(X̄ · d̄ · P̂ …)와 첨자(t₀.₀₂₅ · H₁ · 10⁻⁹)만 Noto Sans 로 그린다.
// 본문 글꼴(Gothic A1 · IBM Plex Mono)은 얹는 자리가 어긋나거나(막대가 다음 글자로 밀림) 글자가 없어 □ 로 나온다. 첨자도 일부 숫자만 있어 높이 · 크기가 들쭉날쭉하다. 글꼴은 index.html, 모양은 base.css .sym-mark
import type { ComponentChildren } from 'preact';

// 얹은 글자 | 아래첨자 묶음(사이의 점 포함: ₀.₀₂₅) | 위첨자 묶음(² · ³ 만 있으면 본문 글꼴로 충분해 그대로 둔다)
const SUB = '[\\u2080-\\u209c\\u1d62-\\u1d6a]', SUP = '\\u2070-\\u207f';
const MARKED = new RegExp(`(?:[A-Za-zα-ωΑ-Ω][\\u0300-\\u036f]+|${SUB}+(?:[.,]${SUB}+)*|[¹²³]*[${SUP}][¹²³${SUP}]*)+`, 'g');
const hasMark = (s: string) => /[\u0300-\u036f\u2070-\u209c\u1d62-\u1d6a]/.test(s);

/** 글 → 기호만 감싼 조각들. 기호가 없으면 글 그대로 */
export function symText(text: string | undefined | null): ComponentChildren {
  if (!text || !hasMark(text)) return text;
  const out: ComponentChildren[] = [];
  let last = 0;
  for (const m of text.matchAll(MARKED)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(<span class="sym-mark" key={`s${m.index}`}>{m[0]}</span>);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const SKIP = 'script, style, textarea, option, .sym-mark';
function wrapNode(root: Node) {
  const found: Text[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n: Node | null = root.nodeType === Node.TEXT_NODE ? root : walk.nextNode(); n; n = walk.nextNode()) {
    if (hasMark((n as Text).data) && !(n as Text).parentElement?.closest(SKIP)) found.push(n as Text);
  }
  for (const t of found) {
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of t.data.matchAll(MARKED)) {
      frag.append(t.data.slice(last, m.index));
      const s = document.createElement('span');
      s.className = 'sym-mark'; s.textContent = m[0];
      frag.append(s);
      last = m.index! + m[0].length;
    }
    if (!last) continue;
    frag.append(t.data.slice(last));
    // flex · grid 안에서는 글 조각이 저마다 한 칸이 되어 줄이 갈라진다 → 원래대로 한 덩어리로 묶는다
    if (/flex|grid/.test(getComputedStyle(t.parentElement!).display)) {
      const one = document.createElement('span');
      one.append(frag);
      t.replaceWith(one);
    } else t.replaceWith(frag);
  }
}
/** 스스로 HTML 을 그리는 플러그인 화면용: 그릴 때마다(화면에 나오기 전에) 기호를 감싼다. 돌려준 함수로 멈춘다 */
export function watchSymbols(root: HTMLElement): () => void {
  const ob = new MutationObserver((list) => {
    for (const r of list) {
      if (r.type === 'characterData') { if (r.target.isConnected) wrapNode(r.target); }
      else r.addedNodes.forEach((n) => { if (n.isConnected) wrapNode(n); });
    }
  });
  ob.observe(root, { childList: true, subtree: true, characterData: true });
  return () => ob.disconnect();
}
