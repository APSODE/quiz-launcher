// A4 공식 카드 — 컴네 기말 범위 공식 · 규칙을 주제별 카드로. 카드마다 출처(강의 파일 · 쪽). 데이터는 lib/cnToolsData.ts.
// 정답을 대신 계산하지 않는다: 식 · 규칙 · 수업 예제 한 줄만 보여 주고, 복사 단추로 식을 옮길 수 있게만 한다.
import { useState } from 'preact/hooks';
import { FORMULA_CARDS, FORMULA_SRC, FORMULA_TOPICS, type CnTopic, type FormulaCard } from '../../lib/cnToolsData.ts';
import { copyText, type ToolApi } from './api.ts';

const COPY = <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>;
const srcText = (c: FormulaCard) => (FORMULA_SRC[c.src[0]] || c.src[0]) + ' ' + c.src[1];
const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');

function Card({ c, api }: { c: FormulaCard; api: ToolApi }) {
  return <article class="cnt-formula-card">
    <div class="cnt-formula-head"><h4>{c.h}</h4>
      <button type="button" class="cnt-formula-copy" title="식 복사" aria-label={`${c.h} 식 복사`} onClick={() => copyText(c.f.join('\n'), api, '식을 복사했습니다.')}>{COPY}</button></div>
    <div class="cnt-formula-f">{c.f.map((l, k) => <div key={k}>{l}</div>)}</div>
    {c.ex && <div class="cnt-formula-ex"><span>예</span>{c.ex}</div>}
    {c.warn && <div class="cnt-formula-warn">{c.warn}</div>}
    {c.note && <div class="cnt-formula-note">{c.note}</div>}
    <div class="cnt-formula-src">출처 · {srcText(c)}</div>
  </article>;
}

export function FormulaPanel({ api }: { api: ToolApi }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<CnTopic>>(() => new Set());   // 사용자가 펼친 주제
  const cur = api.topic, needle = squash(q.trim());
  let list;
  if (needle) {
    const hit = FORMULA_CARDS.filter((c) => squash(c.h + c.f.join('') + (c.ex || '') + (c.note || '') + (c.warn || '')).includes(needle));
    list = hit.length
      ? <><div class="cnt-formula-sec-h">찾은 공식 {hit.length}개</div>{hit.map((c) => <Card key={c.h} c={c} api={api} />)}</>
      : <p class="cnt-formula-empty">맞는 공식이 없습니다. 다른 말로 찾아 보세요.</p>;
  } else {
    const curTopic = FORMULA_TOPICS.find((t) => t[0] === cur);
    list = <>
      {curTopic && <section class="cnt-formula-now"><div class="cnt-formula-sec-h">지금 연습 · {curTopic[1]}</div>
        {FORMULA_CARDS.filter((c) => c.t === cur).map((c) => <Card key={c.h} c={c} api={api} />)}</section>}
      <div class="cnt-formula-sec-h cnt-formula-other-h">{curTopic ? '다른 주제' : '주제를 눌러 펼쳐 보세요'}</div>
      {FORMULA_TOPICS.filter(([id]) => id !== cur).map(([id, name]) => {
        const on = open.has(id), cards = FORMULA_CARDS.filter((c) => c.t === id);
        return <div class={'cnt-formula-group' + (on ? ' on' : '')} key={id}>
          <button type="button" class="cnt-formula-gbtn" aria-expanded={on} onClick={() => setOpen((s) => { const t = new Set(s); if (t.has(id)) t.delete(id); else t.add(id); return t; })}>
            <span>{name}</span><small>{cards.length}</small>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          {on && <div class="cnt-formula-gbody">{cards.map((c) => <Card key={c.h} c={c} api={api} />)}</div>}
        </div>;
      })}
    </>;
  }
  return <div class="cnt-formula">
    <div class="cnt-formula-bar">
      <input type="search" class="cnt-formula-q" data-autofocus placeholder="공식 찾기 (예: Offset, OSPF, δ)" aria-label="공식 찾기" value={q}
        onInput={(e) => setQ((e.target as HTMLInputElement).value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.preventDefault(); setQ(''); } else if (e.key === 'Enter') e.preventDefault(); }} />
    </div>
    <div class="cnt-formula-list" aria-live="polite">{list}</div>
    <p class="cnt-formula-foot">수업 슬라이드 기준 식입니다. 답은 직접 계산해 보세요.</p>
  </div>;
}
