// 운영체제 연습 메뉴 계산기 (2026-12-17, 시안 A): AI 버튼 위 '계산기' 버튼 → 컴퓨터는 끌어 옮기는 320px 창, 휴대폰은 아래 시트.
// 키보드: ` 열기 · 닫기(답 칸에 있어도 됨, 어느 칸에서 왔는지 기억) · Enter 계산 · Shift+Enter 답 칸에 넣고 돌아가기 · Esc 닫기 · ↑↓ 기록 · Delete 식 지우기.
// 계산기 입력의 키는 밖으로 새지 않게 막는다(문제 채점 Enter · 플러그인 단축키 · 앱 단축키와 겹치지 않게).
// 기록은 이 연습 화면을 떠나면(컴포넌트가 내려가면) 지운다.
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { calcEval, calcFmt } from '@quiz/core';
import { toast } from '../state.ts';
import { useWide } from './AskChat.tsx';

export const calcOpen = signal(false);
const ctl: { toggle: (() => void) | null } = { toggle: null };

const IconCalc = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h3.5" /></svg>;

export function CalcFab() {
  const wide = useWide();
  return <button type="button" class={'calc-fab' + (calcOpen.value ? ' on' : '')} aria-expanded={calcOpen.value} onClick={() => ctl.toggle?.()}>
    <IconCalc />계산기{wide && <> <kbd>`</kbd></>}</button>;
}

const KEYS: [string, string?][] = [['7'], ['8'], ['9'], ['÷', 'op'], ['⌫', 'fn'], ['4'], ['5'], ['6'], ['×', 'op'], ['(', 'op'], ['1'], ['2'], ['3'], ['−', 'op'], [')', 'op'],
  ['0'], ['.'], ['^', 'op'], ['+', 'op'], ['=', 'eq'], ['2^', 'fn'], ['log2', 'fn'], ['√', 'fn'], ['KB', 'fn'], ['C', 'fn']];
const plainNum = (s: string) => s.replace(/,/g, '');
const tryEval = (e: string): string | null => { try { return calcFmt(calcEval(e)); } catch { return null; } };

export function CalcWindow({ root }: { root: { current: HTMLElement | null } }) {
  const wide = useWide(), open = calcOpen.value;
  const [hist, setHist] = useState<{ e: string; r: string }[]>([]);
  const [expr, setExpr] = useState('');
  const inp = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null), histEl = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const st = useRef({ fresh: false, hi: -1, hist: [] as { e: string; r: string }[] });
  st.current.hist = hist;

  const isField = (el: Element | null): el is HTMLInputElement | HTMLTextAreaElement =>
    !!el && !!root.current?.contains(el) && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|range|file|hidden|color)$/.test((el as HTMLInputElement).type)));
  const sync = () => { const i = inp.current; if (i) setExpr(i.value); };
  const setVal = (v: string) => { const i = inp.current; if (i) { i.value = v; sync(); } };

  function openCalc() {
    if (isField(document.activeElement)) field.current = document.activeElement;
    calcOpen.value = true;
    // 그려진 뒤 바로 식 입력에 커서 (숨김이 풀리기 전에는 포커스가 안 간다)
    // 휴대폰은 화면 키보드가 계산기 키를 가리지 않게 커서를 주지 않는다
    if (!matchMedia('(min-width: 961px)').matches) return;
    inp.current?.closest('[hidden]')?.removeAttribute('hidden');
    inp.current?.focus(); inp.current?.select();
  }
  function closeCalc(back: boolean) {
    calcOpen.value = false;
    const f = field.current;
    if (back && f?.isConnected) f.focus();
  }
  function commit(): string | null {
    const i = inp.current; if (!i) return null;
    const r = tryEval(i.value);
    if (r == null) return null;
    setHist((h) => [...h, { e: i.value, r }]);
    setVal(plainNum(r));
    st.current.fresh = true; st.current.hi = -1;
    return plainNum(r);
  }
  function put() {
    const i = inp.current; if (!i) return;
    if (tryEval(i.value) == null) { toast('식을 끝까지 써 주세요', 'err'); return; }
    const f = field.current;
    if (!f?.isConnected) { toast('먼저 답 칸을 한 번 눌러 주세요', 'err'); return; }
    const v = commit()!;
    f.value = v;
    f.dispatchEvent(new Event('input', { bubbles: true }));
    closeCalc(true);
    f.select?.();
    toast(`${v} 을(를) 답 칸에 넣었어요`, 'ok');
  }
  ctl.toggle = () => { if (calcOpen.value) closeCalc(true); else openCalc(); };

  // 마지막으로 누른 답 칸 기억
  useEffect(() => {
    const el = root.current; if (!el) return;
    const f = (e: FocusEvent) => { if (isField(e.target as Element)) field.current = e.target as HTMLInputElement; };
    el.addEventListener('focusin', f);
    return () => el.removeEventListener('focusin', f);
  }, [root.current]);
  // ` (숫자 1 왼쪽 키): 어디서든 열기 · 닫기. 잡는 단계에서 막아 답 칸에 ` 이 찍히지 않게
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.code !== 'Backquote' || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) ctl.toggle?.();
    };
    document.addEventListener('keydown', f, true);
    return () => { document.removeEventListener('keydown', f, true); ctl.toggle = null; calcOpen.value = false; };
  }, []);
  useEffect(() => { if (histEl.current) histEl.current.scrollTop = 1e6; }, [hist.length]);

  const onKey = (e: KeyboardEvent) => {
    e.stopPropagation();                       // 계산기 키는 밖(채점 Enter · 플러그인 · 앱 단축키 · AI 창 Esc)으로 보내지 않는다
    if (e.isComposing) return;
    const s = st.current, H = s.hist;
    if (e.key === 'Escape') { e.preventDefault(); closeCalc(true); }
    else if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); put(); }
    else if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); if (!H.length) return;
      s.hi = e.key === 'ArrowUp' ? (s.hi < 0 ? H.length - 1 : Math.max(0, s.hi - 1)) : (s.hi < 0 ? -1 : s.hi + 1);
      if (s.hi >= H.length) s.hi = -1;
      setVal(s.hi < 0 ? '' : H[s.hi].e); s.fresh = false;
    } else if (e.key === 'Delete') { e.preventDefault(); setVal(''); s.fresh = false; }
    else if (s.fresh && e.key.length === 1) {   // 계산 직후: 숫자를 치면 새 식, 연산자를 치면 결과에 이어서
      if (/[0-9.(√]/.test(e.key)) inp.current!.value = '';
      s.fresh = false;
    }
  };
  const onInput = () => {
    const i = inp.current!; const p = i.selectionStart ?? i.value.length;
    const v = i.value.replace(/\*/g, '×').replace(/\//g, '÷');
    if (v !== i.value) { i.value = v; i.setSelectionRange(p, p); }
    sync();
  };
  const press = (k: string) => {
    const i = inp.current!; st.current.fresh = false;
    if (k === '=') commit();
    else if (k === 'C') setVal('');
    else if (k === '⌫') setVal(i.value.slice(0, -1));
    else setVal(i.value + (k === 'log2' ? 'log2(' : k === '√' ? '√(' : k));
    i.focus();
  };
  // 머리를 끌어서 옮기기 (컴퓨터)
  const drag = useRef<number[] | null>(null);
  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest('button') || !box.current) return;
    drag.current = [e.clientX, e.clientY, box.current.offsetLeft, box.current.offsetTop];
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current, b = box.current; if (!d || !b) return;
    b.style.left = Math.max(0, Math.min(innerWidth - 60, d[2] + e.clientX - d[0])) + 'px';
    b.style.top = Math.max(0, Math.min(innerHeight - 40, d[3] + e.clientY - d[1])) + 'px';
    b.style.right = 'auto'; b.style.bottom = 'auto'; b.classList.add('moved');
  };

  const res = expr.trim() ? tryEval(expr) : '';
  const out = res == null ? '식을 끝까지 써 주세요' : res ? '= ' + res : '';
  const body = <div class="calc" role="dialog" aria-label="계산기">
    <div class="calc-hd" onPointerDown={wide ? down : undefined} onPointerMove={move} onPointerUp={() => { drag.current = null; }}>
      <b>계산기{wide && <span class="m">끌어서 옮기기 · 키보드로도 입력</span>}</b>
      <button type="button" class="linkbtn calc-close" onClick={() => closeCalc(true)}>닫기</button>
    </div>
    <div class="calc-screen">
      <div class="calc-hist" ref={histEl}>{hist.map((h, k) => <button type="button" key={k} onClick={() => { setVal((inp.current?.value ?? '') + plainNum(h.r)); st.current.fresh = false; inp.current?.focus(); }}>
        <span>{h.e} =</span><b>{h.r}</b></button>)}</div>
      <input class="calc-in" ref={inp} spellcheck={false} autoComplete="off" inputMode="decimal" aria-label="계산식" onKeyDown={onKey} onInput={onInput} />
      <div class={'calc-out' + (res == null ? ' err' : '')} aria-live="polite">{out}</div>
    </div>
    <div class="calc-keys">{KEYS.map(([k, c]) => <button type="button" key={k} class={c ?? ''} onClick={() => press(k)}>{k}</button>)}</div>
    <div class="calc-put">
      <button type="button" class="btn calc-copy" onClick={() => { if (res) void navigator.clipboard?.writeText(plainNum(res)).then(() => toast('결과를 복사했어요', 'ok'), () => {}); }}>결과 복사</button>
      <button type="button" class="btn calc-into" onClick={put}>입력 칸에 넣기{wide && <> <kbd>⇧↵</kbd></>}</button>
    </div>
    {wide
      ? <div class="calc-keyhelp"><span><kbd>Enter</kbd> 계산</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> 답 칸에 넣고 돌아가기</span><span><kbd>↑</kbd><kbd>↓</kbd> 기록</span><span><kbd>Esc</kbd> 닫기</span><span><kbd>`</kbd> 열기 · 닫기</span></div>
      : <div class="calc-note">'입력 칸에 넣기'는 마지막으로 누른 답 칸에 결과를 넣습니다.</div>}
  </div>;
  return wide
    ? <div class="calc-win" ref={box} hidden={!open}>{body}</div>
    : <div class="calc-sheet-wrap" hidden={!open}><div class="rank-sheet-wrap" onClick={(e) => { if (e.target === e.currentTarget) closeCalc(true); }}>
      <div class="rank-sheet chat-sheet calc-sheet">{<div class="grab" aria-hidden="true" />}{body}</div></div></div>;
}
