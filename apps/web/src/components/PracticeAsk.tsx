// 연습 메뉴 AI에게 물어보기 (2026-12-17, 시안 A): 오른쪽 아래 떠 있는 버튼 → 컴퓨터는 오른쪽 창, 휴대폰은 아래 시트.
// 플러그인은 고치지 않고 지금 연습 화면(.pr-body)의 글을 모아 보낸다(lib/practiceContext.ts).
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ASK_LABELS, ASK_MAX_QUESTION, PRACTICE_ASK_AFTER, PRACTICE_ASK_BEFORE } from '@quiz/core';
import { collectPractice, type PracticeSnapshot } from '../lib/practiceContext.ts';
import { contextOf, enterPractice, loadStatus, noteSig, pAsk, pOpen, retryPractice, sendPractice, type PMeta, type PTurn } from '../lib/practiceAsk.ts';
import { AskSheet, IconAsk, offText, useWide, Wait } from './AskChat.tsx';
import { RichText } from './RichText.tsx';

const LATE = '평소보다 오래 걸리네요. 다음 문제로 넘어가도 돼요. 답이 오면 알려 드리고 앞 문제 대화에 남겨 둘게요.';

/** fabTop: AI 버튼 위에 함께 둘 버튼(운영체제 계산기) */
export function PracticeAsk({ root, meta, fabTop }: { root: { current: HTMLElement | null }; meta: PMeta; fabTop?: ComponentChildren }) {
  const [open, setOpen] = useState(false);
  const wide = useWide();
  useEffect(() => { enterPractice(meta.subject + '/' + meta.practice); }, [meta.subject, meta.practice]);
  useEffect(() => {
    pOpen.current = open;
    document.body.classList.toggle('ask-open', open && wide);   // 오른쪽 창이 열리면 계산기 버튼 · 창을 왼쪽으로 비킨다
    return () => { pOpen.current = false; document.body.classList.remove('ask-open'); };
  }, [open, wide]);
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', f);
    return () => document.removeEventListener('keydown', f);
  }, [open]);
  const close = () => setOpen(false);
  const chat = <PracticeChat root={root} meta={meta} onClose={close} />;
  return <>
    <div class="fabs">{fabTop}{!open && <button type="button" class="ask-fab" onClick={() => setOpen(true)}><IconAsk />AI에게 물어보기</button>}</div>
    {open && (wide
      ? <div class="ask-drawer-wrap"><div class="ask-drawer" role="dialog" aria-label="AI에게 물어보기">{chat}</div></div>
      : <AskSheet onClose={close}>{chat}</AskSheet>)}
  </>;
}

/** 화면이 바뀌면(문제 · 입력 · 채점) 글을 다시 모은다 */
function useSnapshot(root: { current: HTMLElement | null }): PracticeSnapshot | null {
  const [snap, setSnap] = useState<PracticeSnapshot | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const take = () => { t = null; try { const s = collectPractice(el); noteSig(s.sig); setSnap(s); } catch { /* 플러그인이 다시 그리는 중 */ } };
    const later = () => { if (!t) t = setTimeout(take, 350); };
    take();
    const mo = new MutationObserver(later);
    mo.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    el.addEventListener('input', later); el.addEventListener('change', later); el.addEventListener('click', later);
    return () => { mo.disconnect(); el.removeEventListener('input', later); el.removeEventListener('change', later); el.removeEventListener('click', later); if (t) clearTimeout(t); };
  }, [root.current]);
  return snap;
}

function Turns({ turns, status, onRetry }: { turns: PTurn[]; status: PracticeState['status']; onRetry?: (t: PTurn) => void }) {
  return <>{turns.map((x) => <div class="chat-turn" key={x.uid}>
    <div class="chat-me">{x.question}</div>
    {x.fail || x.job?.status === 'error' || x.job?.status === 'deleted'
      ? <div class="banner err" role="status"><b>{x.fail ?? x.job?.error}</b>
        {onRetry && <div class="links"><button type="button" disabled={!status?.available} onClick={() => onRetry(x)}>다시 시도</button></div>}</div>
      : x.job?.status === 'done'
        ? <div class="chat-ai"><RichText text={x.job.answer ?? ''} /></div>
        : <Wait turn={x} status={status} lateText={LATE} />}
  </div>)}</>;
}
type PracticeState = typeof pAsk.value;

function PracticeChat({ root, meta, onClose }: { root: { current: HTMLElement | null }; meta: PMeta; onClose: () => void }) {
  const snap = useSnapshot(root);
  const st = pAsk.value, s = st.status, turns = st.cur.turns;
  const [text, setText] = useState('');
  const [showPrev, setShowPrev] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void loadStatus();
    // 꺼짐 · 쉬는 중이 풀리면 버튼이 저절로 켜지게
    const t = setInterval(() => { if (document.visibilityState !== 'hidden') void loadStatus(); }, 20_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (!st.prev) setShowPrev(false); }, [st.prev]);
  // 새 질문 · 새 답이 오면 마지막 질문이 위로 오게
  const mark = turns.map((x) => x.uid + (x.job?.status ?? '') + (x.fail ? 'f' : '')).join() + showPrev;
  useEffect(() => {
    const el = log.current, last = [...el?.querySelectorAll<HTMLElement>('.chat-turn') ?? []].pop();
    if (el && last) el.scrollTop = last.offsetTop - el.offsetTop - 4;
  }, [mark]);

  const graded = !!snap?.graded;
  const kinds = graded ? PRACTICE_ASK_AFTER : PRACTICE_ASK_BEFORE;
  const asked = new Set(turns.filter((x) => !x.fail && x.job?.status !== 'error').map((x) => x.kind));
  const opts = kinds.filter((k) => !asked.has(k));
  const ready = !!snap && !!s?.available && !!snap.text.trim();
  const ask = (k: (typeof kinds)[number]) => { if (ready) void sendPractice(meta, snap!, k); };
  const busyOwn = turns.some((x) => x.kind === 'own' && !x.fail && (!x.job || x.job.status === 'pending' || x.job.status === 'working'));
  const own = () => { const q = text.trim(); if (!q || busyOwn || !ready) return; setText(''); void sendPractice(meta, snap!, 'own', q); };
  const off = s && !s.available ? offText(s) : null;
  const shown = snap ? contextOf(meta, snap) + (graded ? '' : '\n※ 채점 전이라 정답 · 풀이는 AI에게 보내지 않아요') : '';

  return (
    <div class="chat" role="region" aria-label="AI에게 물어보기">
      <div class="chat-hd"><b>AI에게 물어보기</b><button type="button" class="linkbtn" onClick={onClose}>닫기</button></div>
      <details class="chat-ctx"><summary>AI에게 보내는 내용 보기</summary><pre>{shown || '화면 글을 모으는 중이에요.'}</pre></details>
      {showPrev && st.prev
        ? <div class="chat-log" ref={log}>
          <div class="chat-new">앞 문제 대화예요. <button type="button" onClick={() => setShowPrev(false)}>지금 문제로 돌아가기</button></div>
          <Turns turns={st.prev.turns} status={s} />
        </div>
        : <div class="chat-log" ref={log}>
          {st.moved && st.prev && !turns.length && <div class="chat-new">새 문제로 넘어갔어요. 앞 문제 대화는 <button type="button" onClick={() => setShowPrev(true)}>여기</button>에서 다시 볼 수 있어요.</div>}
          {!graded && !turns.length && <div class="chat-hint">채점 전에는 정답을 알려 주지 않고, 푸는 방향만 알려 줘요.</div>}
          <Turns turns={turns} status={s} onRetry={(t) => snap && retryPractice(meta, snap, t)} />
          {st.error && <div class="banner err" role="status"><b>{st.error}</b><div class="links"><button type="button" onClick={() => void loadStatus()}>다시 시도</button></div></div>}
          {off && <div class="banner warn" role="status"><b>{off.b}</b> {off.t}</div>}
          {!turns.length && s && <div class="ask-opts">{opts.map((k) => <button type="button" key={k} disabled={!ready} onClick={() => ask(k)}>{ASK_LABELS[k]}<span class="m">→</span></button>)}</div>}
          {!s && !st.error && <div class="chat-wait"><i aria-hidden="true" /><span>불러오는 중</span></div>}
          {st.prev && !st.moved && !turns.length && <div class="chat-rep"><button type="button" class="linkbtn" onClick={() => setShowPrev(true)}>앞 문제 대화 보기</button></div>}
        </div>}
      {!showPrev && turns.length > 0 && opts.length > 0 && <div class="chat-chips">{opts.map((k) => <button type="button" class="mini" key={k} disabled={!ready} onClick={() => ask(k)}>{ASK_LABELS[k]}</button>)}</div>}
      {!showPrev && s?.canOwn && <div class="ask-own">
        <input class="input" aria-label="직접 물어보기" autoComplete="off" maxLength={ASK_MAX_QUESTION} placeholder={turns.length ? '이어서 물어보기' : '직접 물어보기'} value={text} disabled={!s.available}
          onInput={(e) => setText((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); own(); } }} />
        <button type="button" class="btn" disabled={!ready || busyOwn || !text.trim()} onClick={own}>보내기</button>
      </div>}
      <div class="chat-ft">AI 답은 틀릴 수 있어요. 숫자는 풀이와 꼭 맞춰 보세요.</div>
    </div>
  );
}
