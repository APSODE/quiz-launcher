// AI에게 물어보기 대화 칸 (시안 F-1 · A-1). 컴퓨터: 오른쪽 문항 · 리더보드 자리, 휴대폰: 아래 시트, 결과 화면: 문항 아래
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ASK_MAX_QUESTION, type AskStatus, type RawAnswer } from '@quiz/core';
import { askKey, loadThread, openKey, reportAsk, retryAsk, sendAsk, threads, type Turn } from '../lib/ask.ts';
import { RichText } from './RichText.tsx';

export const IconAsk = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 16.5h.01" /></svg>;

const WIDE = '(min-width: 961px)';
/** 오른쪽 칸(.paside)이 보이는 폭인가 */
export function useWide(): boolean {
  const [w, setW] = useState(() => matchMedia(WIDE).matches);
  useEffect(() => { const m = matchMedia(WIDE), f = () => setW(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return w;
}

export function AskSheet({ onClose, children }: { onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    document.body.classList.add('sheet-open');
    return () => { document.body.classList.remove('sheet-open'); before?.focus?.({ preventScroll: true }); };
  }, []);
  return <div class="rank-sheet-wrap" onClick={onClose}>
    <div class="rank-sheet chat-sheet" role="dialog" aria-modal="true" aria-label="AI에게 물어보기" tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
      <div class="grab" aria-hidden="true" />{children}
    </div>
  </div>;
}

const clock = (t: number) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
export function offText(s: AskStatus): { b: string; t: string } {
  if (s.state === 'rest') return { b: '지금은 AI가 쉬는 중이에요.', t: `답을 잇따라 받지 못해 잠시 멈췄어요.${s.until ? ` ${clock(s.until)}쯤 다시 시도해요.` : ''}` };
  if (s.state === 'offline') return { b: '지금은 AI가 꺼져 있어요.', t: '켜지면 바로 물어볼 수 있어요.' };
  if (s.state === 'off') return { b: '관리자가 AI 질문을 잠시 멈췄어요.', t: '다시 켜면 물어볼 수 있어요.' };
  return { b: '지금은 AI를 쓸 수 없어요.', t: '관리자가 확인하면 다시 열려요.' };
}

export function Wait({ turn, status, lateText }: { turn: Pick<Turn, 'job' | 'at'>; status: AskStatus | null | undefined; lateText?: string }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(t); }, []);
  const j = turn.job, late = Date.now() - turn.at > 40_000;
  const text = !j ? '보내고 있어요'
    : j.status === 'pending' && status && !status.available ? 'AI가 다시 켜지면 이어서 답해요'
    : j.status === 'pending' && j.ahead > 0 ? `앞에 질문 ${j.ahead}건이 있어요`
    : j.waiting || (j.status === 'pending' && status?.state === 'busy') ? '먼저 하던 일이 끝나기를 기다리고 있어요'
    : j.status === 'pending' ? '차례를 기다리고 있어요' : '답을 쓰고 있어요';
  return <div class="chat-wait" role="status"><i aria-hidden="true" /><span>{text}</span>
    {late && <p>{lateText ?? '평소보다 오래 걸리네요. 다음 문제로 넘어가도 돼요. 답이 오면 알려 드리고 이 문항에 남겨 둘게요.'}</p>}</div>;
}

export function AskChat({ itemId, raw, onClose }: { itemId: string; raw: RawAnswer; onClose: () => void }) {
  const key = askKey(itemId, raw), t = threads.value[key];
  const [text, setText] = useState('');
  const log = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null);
  // 열었을 때 아래가 잘려 있으면 보이는 데까지만 올린다(시트는 늘 화면 안)
  useEffect(() => { if (!root.current?.closest('.chat-sheet')) root.current?.scrollIntoView({ block: 'nearest' }); }, []);
  useEffect(() => {
    openKey.current = key;
    void loadThread(itemId, raw);
    // 꺼짐 · 쉬는 중이 풀리면 버튼이 저절로 켜지게
    const timer = setInterval(() => { if (document.visibilityState !== 'hidden') void loadThread(itemId, raw); }, 20_000);
    return () => { clearInterval(timer); if (openKey.current === key) openKey.current = null; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const turns = t?.turns ?? [], view = t?.view, s = view?.status;
  // 새 질문 · 새 답이 오면 마지막 질문이 위로 오게
  const mark = turns.map((x) => x.uid + (x.job?.status ?? '') + (x.fail ? 'f' : '')).join();
  useEffect(() => {
    const el = log.current, last = [...el?.querySelectorAll<HTMLElement>('.chat-turn') ?? []].pop();
    if (el && last) el.scrollTop = last.offsetTop - el.offsetTop - 4;
  }, [mark]);

  const asked = new Set(turns.filter((x) => !x.fail && x.job?.status !== 'error' && x.job?.status !== 'deleted').map((x) => x.kind));
  const opts = (view?.options ?? []).filter((o) => !asked.has(o.kind));
  const busyOwn = turns.some((x) => x.kind === 'own' && !x.fail && (!x.job || x.job.status === 'pending' || x.job.status === 'working'));
  const own = () => { const q = text.trim(); if (!q || busyOwn || !s?.available) return; setText(''); void sendAsk(itemId, raw, 'own', q); };
  const off = s && !s.available ? offText(s) : null;
  return (
    <div class="chat" ref={root} role="region" aria-label="AI에게 물어보기">
      <div class="chat-hd"><b>AI에게 물어보기</b><button type="button" class="linkbtn" onClick={onClose}>닫기</button></div>
      <div class="chat-log" ref={log}>
        {turns.map((x) => <div class="chat-turn" key={x.uid}>
          <div class="chat-me">{x.question}</div>
          {x.fail || x.job?.status === 'error' || x.job?.status === 'deleted'
            ? <div class="banner err" role="status"><b>{x.fail ?? x.job?.error}</b>
              <div class="links"><button type="button" disabled={!s?.available} onClick={() => retryAsk(itemId, raw, x)}>다시 시도</button></div></div>
            : x.job?.status === 'done'
              ? <div class="chat-ai"><RichText text={x.job.answer ?? ''} />
                <div class="chat-rep">{x.job.reported ? <span>알려 줘서 고마워요. 관리자가 확인할게요.</span> : <button type="button" class="linkbtn" onClick={() => void reportAsk(itemId, raw, x)}>이 답 이상해요</button>}</div></div>
              : <Wait turn={x} status={s} />}
        </div>)}
        {t?.error && <div class="banner err" role="status"><b>{t.error}</b><div class="links"><button type="button" onClick={() => void loadThread(itemId, raw)}>다시 시도</button></div></div>}
        {off && <div class="banner warn" role="status"><b>{off.b}</b> {off.t}{view!.options.some((o) => o.ready) ? ' 저장된 답이 있는 질문은 지금도 볼 수 있어요.' : ''}</div>}
        {!turns.length && <div class="ask-opts">{opts.map((o) => <button type="button" key={o.kind} disabled={!s?.available && !o.ready} onClick={() => void sendAsk(itemId, raw, o.kind)}>{o.label}<span class="m">{o.ready ? '바로 보기 →' : '→'}</span></button>)}</div>}
        {!view && !t?.error && <div class="chat-wait"><i aria-hidden="true" /><span>불러오는 중</span></div>}
      </div>
      {turns.length > 0 && opts.length > 0 && <div class="chat-chips">{opts.map((o) => <button type="button" class="mini" key={o.kind} disabled={!s?.available && !o.ready} onClick={() => void sendAsk(itemId, raw, o.kind)}>{o.label}</button>)}</div>}
      {s?.canOwn && <div class="ask-own">
        <input class="input" aria-label="직접 물어보기" autoComplete="off" maxLength={ASK_MAX_QUESTION} placeholder={turns.length ? '이어서 물어보기' : '직접 물어보기'} value={text} disabled={!s.available}
          onInput={(e) => setText((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); own(); } }} />
        <button type="button" class="btn" disabled={!s.available || busyOwn || !text.trim()} onClick={own}>보내기</button>
      </div>}
      <div class="chat-ft">AI 답은 틀릴 수 있어요. 정답과 해설이 먼저예요.</div>
    </div>
  );
}
