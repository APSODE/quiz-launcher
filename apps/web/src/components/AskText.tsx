// AI에게 물어보기 답 전용 글 (2026-12-18, 시각화 B안): 소제목 · 굵게 · 목록 · 표 · 코드 · 수식.
// 문항 · 해설은 RichText 를 그대로 쓴다. 글 → 나무는 core askmd(서버 답 검사와 같은 규칙), 여기서는 Preact 요소로만 그린다.
// HTML 은 해석하지 않는다(글자는 Preact 가 글자로 넣음). 예외는 KaTeX 가 만든 수식 HTML 하나뿐(lib/math.ts, trust: false).
// 옛 답(줄글)은 문단 · 줄바꿈만 있는 글이라 그대로 보인다.
import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { askMdHasMath, parseAskMd, type MdBlock, type MdInline } from '@quiz/core';
import { highlightCpp } from './RichText.tsx';
import { symText } from './SymText.tsx';
import { katexLoaded, loadKatex, texHtml } from '../lib/math.ts';

const CPP_LANGS = new Set(['', 'cpp', 'c++', 'cc', 'c', 'h', 'hpp']);

/** 수식: KaTeX 를 불러왔으면 그림, 아니면 원문($…$ 그대로). 수식 안은 SymText 를 거치지 않는다(KaTeX 글꼴이 맡음) */
function TexMath({ tex, src, display, block }: { tex: string; src: string; display: boolean; block?: boolean }) {
  const html = texHtml(tex, display);
  if (block) return html ? <div class="mathblock" dangerouslySetInnerHTML={{ __html: html }} /> : <div class="rawmath blk">{src}</div>;
  if (!html) return <span class={'rawmath' + (display ? ' blk' : '')}>{src}</span>;
  return <span class={display ? 'mathblock' : 'math'} dangerouslySetInnerHTML={{ __html: html }} />;
}

function inline(c: MdInline[], key: string): ComponentChildren[] {
  return c.map((x, n) => {
    const k = key + '.' + n;
    switch (x.t) {
      case 'text': return <Fragment key={k}>{symText(x.v)}</Fragment>;
      case 'code': return <code class="ic" key={k}>{symText(x.v)}</code>;
      case 'b': return <strong key={k}>{inline(x.c, k)}</strong>;
      case 'br': return <br key={k} />;
      case 'math': return <TexMath key={k} tex={x.v} src={x.src} display={x.display} />;
    }
  });
}

/** 표: 좁은 폭에서는 옆으로 밀어서 본다. 넘칠 때만 안내 한 줄 */
function Table({ b, k }: { b: Extract<MdBlock, { t: 'table' }>; k: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const check = () => setOver(el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2);
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const al = (i: number) => (b.align[i] ? { textAlign: b.align[i]! } : undefined);
  return <>
    <div class="tbl" ref={box} tabIndex={over ? 0 : undefined} role={over ? 'region' : undefined} aria-label={over ? '표 (옆으로 밀어서 보기)' : undefined}>
      <table>
        <thead><tr>{b.head.map((c, i) => <th key={i} style={al(i)}>{inline(c, `${k}h${i}`)}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, i) => <td key={i} style={al(i)}>{inline(c, `${k}r${j}c${i}`)}</td>)}</tr>)}</tbody>
      </table>
    </div>
    {over && <div class="tbl-hint" aria-hidden="true">← 옆으로 밀어서 보기 →</div>}
  </>;
}

function block(b: MdBlock, k: string): ComponentChildren {
  switch (b.t) {
    case 'p': return <p key={k}>{inline(b.c, k)}</p>;
    case 'h': return b.level <= 3 ? <h3 key={k}>{inline(b.c, k)}</h3> : <h4 key={k}>{inline(b.c, k)}</h4>;
    case 'ul': return <ul key={k}>{b.items.map((it, i) => <li key={i}>{it.map((x, j) => block(x, `${k}.${i}.${j}`))}</li>)}</ul>;
    case 'ol': return <ol key={k} start={b.start !== 1 ? b.start : undefined}>{b.items.map((it, i) => <li key={i}>{it.map((x, j) => block(x, `${k}.${i}.${j}`))}</li>)}</ol>;
    case 'table': return <Table key={k} b={b} k={k} />;
    case 'code': return <pre class="code" key={k} data-lang={b.lang || undefined}><code>{CPP_LANGS.has(b.lang.toLowerCase()) ? highlightCpp(b.v) : b.v}</code></pre>;
    case 'math': return <TexMath key={k} tex={b.v} src={b.src} display block />;
    case 'quote': return <blockquote key={k}>{b.c.map((x, j) => block(x, `${k}.${j}`))}</blockquote>;
    case 'hr': return <hr key={k} />;
  }
}

export function AskText({ text }: { text: string | null | undefined }) {
  const blocks = useMemo(() => parseAskMd(text), [text]);
  const math = useMemo(() => askMdHasMath(blocks), [blocks]);
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!math || katexLoaded()) return;
    let alive = true;
    void loadKatex().then((k) => { if (alive && k) redraw((n) => n + 1); });
    return () => { alive = false; };
  }, [math]);
  if (!blocks.length) return null;
  return <div class="ask-md">{blocks.map((b, i) => block(b, 'b' + i))}</div>;
}
