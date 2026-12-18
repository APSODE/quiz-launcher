// A6 용어 · 번호 빠른 찾기 — 기말 범위 단어집 용어 검색(한 · 영) + 강의에 나온 포트 · 프로토콜 번호 · 관리 거리 표. 데이터는 lib/cnToolsData.ts.
import { useRef, useState } from 'preact/hooks';
import { CN_NUM_SECTIONS, CN_TERMS, CN_TOPIC_TERMS, CN_TOPIC_WORD, type CnTerm } from '../../lib/cnToolsData.ts';
import type { ToolApi } from './api.ts';

const norm = (s: string) => String(s).toLowerCase().replace(/[\s\-_·/()]/g, '');

/** 이름이 똑같으면 100, 앞이 같으면 60, 들어 있으면 40, 뜻풀이에 있으면 10 (짧은 이름 먼저) */
export function cnLookupSearch(q: string): CnTerm[] {
  const n = norm(q);
  if (!n) return [];
  const out: [number, CnTerm][] = [];
  for (const t of CN_TERMS) {
    const names = t.n.map(norm);
    let s = 0;
    if (names.some((x) => x === n)) s = 100;
    else if (names.some((x) => x.startsWith(n))) s = 60;
    else if (names.some((x) => x.includes(n))) s = 40;
    else if (norm(t.d).includes(n)) s = 10;
    if (s) out.push([s - t.n[0].length / 100, t]);
  }
  return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

function Term({ t }: { t: CnTerm }) {
  const seen = new Set([norm(t.n[0])]), other: string[] = [];
  for (const x of t.n.slice(1)) { const k = norm(x); if (!seen.has(k)) { seen.add(k); other.push(x); } }   // 띄어쓰기만 다른 이름은 한 번만
  return <li class="cnt-lookup-item">
    <div class="cnt-lookup-name"><b>{t.n[0]}</b>{other.length > 0 && <span>{other.slice(0, 3).join(' · ')}</span>}</div>
    <div class="cnt-lookup-desc">{t.d}</div>
    <div class="cnt-lookup-unit">{t.u} · {t.t}</div>
  </li>;
}

function Numbers({ q }: { q: string }) {
  const n = norm(q);
  const secs = CN_NUM_SECTIONS.map((sec) => ({ h: sec.h, rows: n ? sec.rows.filter((r) => norm(r.join(' ') + sec.h).includes(n)) : sec.rows })).filter((s) => s.rows.length);
  if (!secs.length) return <p class="cnt-lookup-empty">맞는 번호가 없습니다.</p>;
  return <>{secs.map((sec) => <section class="cnt-lookup-sec" key={sec.h}><h4>{sec.h}</h4><table class="cnt-lookup-num"><tbody>{sec.rows.map((r, k) =>
    <tr key={k}><th>{r[0]}{r[2] && <small>{r[2]}</small>}</th><td><b>{r[1]}</b><small>{r[3]}</small></td></tr>)}</tbody></table></section>)}</>;
}

export function LookupPanel({ api }: { api: ToolApi }) {
  const [tab, setTab] = useState<'terms' | 'nums'>('terms');
  const [q, setQ] = useState('');
  const qIn = useRef<HTMLInputElement>(null);
  const ph = tab === 'terms' ? '용어 찾기 (한글 · 영어, 예: 단편화, MTU)' : '번호 찾기 (예: 520, OSPF, DHCP)';
  let body;
  if (tab === 'nums') body = <><Numbers q={q} /><p class="cnt-lookup-foot">강의 슬라이드에 나온 번호만 실었습니다. 출처는 각 줄 오른쪽 아래에 있습니다.</p></>;
  else if (!q.trim()) {
    const units = CN_TOPIC_TERMS[api.topic], word = CN_TOPIC_WORD[api.topic];
    let pick = units ? CN_TERMS.filter((t) => units.includes(t.t)) : [];
    if (word) { const w = pick.filter((t) => word.test(t.n.join(' '))); if (w.length >= 4) pick = w; }
    pick = pick.slice(0, 12);
    body = <><p class="cnt-lookup-hint">기말 범위 용어 {CN_TERMS.length}개에서 찾습니다. 뜻풀이 안의 낱말로도 찾을 수 있습니다.</p>
      {pick.length > 0 && <><div class="cnt-lookup-sub">지금 연습과 가까운 용어</div><ul class="cnt-lookup-list">{pick.map((t) => <Term key={t.n.join('|')} t={t} />)}</ul></>}</>;
  } else {
    const res = cnLookupSearch(q), shown = res.slice(0, 40);
    body = res.length
      ? <><div class="cnt-lookup-sub">{res.length}개{res.length > shown.length ? ` 중 ${shown.length}개` : ''}</div><ul class="cnt-lookup-list">{shown.map((t) => <Term key={t.n.join('|')} t={t} />)}</ul></>
      : <p class="cnt-lookup-empty">맞는 용어가 없습니다. 영어 · 한글을 바꿔 찾아 보세요. 기말 범위 밖 용어는 싣지 않았습니다.</p>;
  }
  return <div class="cnt-lookup">
    <div class="cnt-lookup-tabs" role="tablist">
      {(['terms', 'nums'] as const).map((id) => <button type="button" key={id} role="tab" aria-selected={tab === id} class={tab === id ? 'on' : ''}
        onClick={() => { setTab(id); qIn.current?.focus(); }}>{id === 'terms' ? '용어' : '번호 표'}</button>)}
    </div>
    <input type="search" class="cnt-lookup-q" ref={qIn} data-autofocus autoComplete="off" spellcheck={false} placeholder={ph} aria-label={ph} value={q}
      onInput={(e) => setQ((e.target as HTMLInputElement).value)}
      onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.preventDefault(); setQ(''); } else if (e.key === 'Enter') e.preventDefault(); }} />
    <div class="cnt-lookup-body" aria-live="polite">{body}</div>
  </div>;
}
