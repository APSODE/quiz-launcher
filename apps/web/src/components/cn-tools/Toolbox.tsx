// 컴퓨터네트워크 연습 도구 상자 (2026-12-18, 시안 ~/.local/share/quiz-tools/mockups/cn-practice-tools-2026-12-18 의 B안)
// AI 버튼 위 '도구' 버튼 → 아이콘 줄 → 도구마다 따로 작은 창(여러 개 동시에, 끌어 옮기기 · 앞으로 가져오기).
// 좁은 화면(< 961px, AI 질문 창과 같은 기준)은 한 번에 하나만 아래 시트, 아이콘 줄은 시트 위쪽에 남겨 바로 바꿔 열 수 있게.
// 단축키: ` 열기 · 닫기(답 칸에 있어도 됨) · Alt+1~6 도구 바로 열기 · Esc 그 도구 닫기.
// 도구 안 키 입력은 밖(문제 채점 Enter · 플러그인 단축키 · AI 창 Esc)으로 새지 않게 창에서 막는다.
// 창 내용(계산 기록 · 연습장 표)은 이 연습 화면을 떠나면(컴포넌트가 내려가면) 지운다.
import { signal } from '@preact/signals';
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { toast } from '../../state.ts';
import { useWide } from '../AskChat.tsx';
import type { CnTopic } from '../../lib/cnToolsData.ts';
import type { ToolApi } from './api.ts';
import '../../styles/cn-tools.css';

export type ToolId = 'calc' | 'bits' | 'masks' | 'formula' | 'scratch' | 'lookup';
export const CN_TOOL_ORDER: ToolId[] = ['calc', 'bits', 'masks', 'formula', 'scratch', 'lookup'];

const svg = (d: ComponentChildren) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>;
const ICON_TOOL = svg(<><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18M10 12.5v2h4v-2" /></>);
const TOOLS: Record<ToolId, { label: string; icon: JSX.Element; width?: number }> = {
  calc: { label: '계산기', icon: svg(<><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8.5 7h7M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h3.5" /></>) },
  bits: { label: '비트', icon: svg(<><rect x="3" y="6" width="5" height="12" rx="1.5" /><rect x="10" y="6" width="5" height="12" rx="1.5" /><path d="M19.5 6v12" /></>) },
  masks: { label: '마스크 표', width: 372, icon: svg(<><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M3.5 9h17M3.5 14.5h17M9.5 4v16" /></>) },
  formula: { label: '공식', icon: svg(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h3M13 12h3M8 16h8" /></>) },
  scratch: { label: '연습장', icon: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16M15 4v16" /></>) },
  lookup: { label: '찾기', icon: svg(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>) },
};

// 패널(공식 · 용어 데이터 포함)은 처음 도구를 열 때 따로 불러온다(첫 화면 묶음을 가볍게)
type Panels = typeof import('./panels.ts')['PANELS'];
const panels = signal<Panels | null>(null);
let panelsLoading: Promise<void> | null = null;
function loadPanels() {
  panelsLoading ??= import('./panels.ts').then((m) => { panels.value = m.PANELS; }, (e) => { panelsLoading = null; toast('도구를 불러오지 못했습니다: ' + (e as Error).message, 'err'); });
}

// ───────── 상태 (버튼 줄과 창이 서로 다른 곳에 그려져서 signal 로 나눠 쓴다) ─────────
const isOpen = signal(false);              // 도구 상자(아이콘 줄) 열림
const shown = signal<ToolId[]>([]);        // 보이는 창 (연 순서, 마지막이 맨 앞)
const made = signal<ToolId[]>([]);         // 한 번이라도 연 창: 닫아도 숨기기만 해서 내용이 남는다
const ctl: { toggle: (() => void) | null; openTool: ((id: ToolId, focus: boolean) => void) | null; closeTool: ((id: ToolId) => void) | null } = { toggle: null, openTool: null, closeTool: null };

// 시안과 같은 저장 이름: 마지막 도구 · 닫을 때 열려 있던 창들 · 창 자리
const store = {
  get: (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } },
};
const isTool = (x: unknown): x is ToolId => CN_TOOL_ORDER.includes(x as ToolId);
const lastTool = (): ToolId => { const v = store.get('cnt-last'); return isTool(v) ? v : 'calc'; };
const savedOpen = (): ToolId[] => { try { const v = JSON.parse(store.get('cnt-bopen') || '[]'); return Array.isArray(v) ? v.filter(isTool) : []; } catch { return []; } };

/** AI 버튼 위에 놓는 '도구' 버튼 + 열렸을 때 아이콘 줄 (PracticeAsk 의 fabTop) */
export function CnToolsFab() {
  const wide = useWide(), on = isOpen.value, sh = shown.value;
  return <>
    {on && <div class="cnt-tray" role="toolbar" aria-label="도구 고르기">{CN_TOOL_ORDER.map((id, k) => {
      const t = TOOLS[id], v = sh.includes(id);
      return <button type="button" key={id} class={'cnt-tb' + (v ? ' on' : '')} aria-pressed={v} title={`${t.label} (Alt+${k + 1})`}
        onClick={() => (v ? ctl.closeTool?.(id) : ctl.openTool?.(id, true))}>{t.icon}<span>{t.label}</span></button>;
    })}</div>}
    <button type="button" class={'cnt-fab' + (on ? ' on' : '')} aria-expanded={on} onClick={() => ctl.toggle?.()}>{ICON_TOOL}<span>도구</span>{wide && <kbd>`</kbd>}</button>
  </>;
}

const FIELD_SKIP = /^(button|submit|checkbox|radio|range|file|hidden|color)$/;

/** 도구 창들. root = 연습 화면(.pr-body): 마지막으로 누른 답 칸을 여기서 기억한다 */
export function CnToolbox({ root, topic }: { root: { current: HTMLElement | null }; topic: CnTopic }) {
  const wide = useWide();
  const sh = shown.value, mk = made.value, PS = panels.value;
  const [front, setFront] = useState<ToolId | null>(null);
  const wins = useRef<Partial<Record<ToolId, HTMLDivElement | null>>>({});
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const zTop = useRef(70);
  const after = useRef<{ place: ToolId[]; front: ToolId | null; focus: ToolId | null }>({ place: [], front: null, focus: null });
  const wideRef = useRef(wide); wideRef.current = wide;

  const isField = (el: Element | null): el is HTMLInputElement | HTMLTextAreaElement =>
    !!el && !!root.current?.contains(el) && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !FIELD_SKIP.test((el as HTMLInputElement).type)));
  /** 커서가 도구 안이나 아무 데도 없으면(창 머리를 눌렀을 때 등) 닫은 뒤 답 칸으로 돌려보낸다 */
  const focusInside = () => { const a = document.activeElement as Element | null; return !a || a === document.body || !!a.closest?.('.cnt-win, .cnt-tray'); };
  const backToField = (inside: boolean) => { const f = field.current; if (inside && f?.isConnected && wideRef.current) f.focus(); };
  const saveOpen = (list: ToolId[]) => store.set('cnt-bopen', JSON.stringify(list));

  function openTool(id: ToolId, focus: boolean) {
    loadPanels();
    if (isField(document.activeElement)) field.current = document.activeElement;
    const was = shown.value.includes(id);
    const rest = wideRef.current ? shown.value.filter((x) => x !== id) : [];   // 좁은 화면은 한 번에 하나
    shown.value = [...rest, id];
    if (!made.value.includes(id)) made.value = [...made.value, id];
    isOpen.value = true;
    store.set('cnt-last', id); saveOpen(shown.value);
    if (!was && wideRef.current) after.current.place.push(id);
    after.current.front = id;
    if (focus) after.current.focus = id;
  }
  function closeTool(id: ToolId) {
    const inside = focusInside();
    shown.value = shown.value.filter((x) => x !== id);   // 아이콘 줄은 남겨 둔다
    saveOpen(shown.value);
    if (!shown.value.length) backToField(inside);
    else if (inside) after.current.focus = shown.value[shown.value.length - 1];
  }
  function openAll() {
    isOpen.value = true;
    const saved = savedOpen();
    const list = wideRef.current && saved.length ? saved : [lastTool()];
    list.forEach((id, k) => openTool(id, k === list.length - 1));
  }
  function closeAll(back: boolean) {
    const inside = focusInside();
    if (shown.value.length) saveOpen(shown.value);
    shown.value = []; isOpen.value = false;
    if (back) backToField(inside);
  }
  const fns = useRef({ openTool, closeTool, openAll, closeAll });
  fns.current = { openTool, closeTool, openAll, closeAll };

  // 버튼 줄(다른 컴포넌트)에서 부를 수 있게
  useEffect(() => {
    ctl.openTool = (id, f) => fns.current.openTool(id, f);
    ctl.closeTool = (id) => fns.current.closeTool(id);
    ctl.toggle = () => (isOpen.value ? fns.current.closeAll(true) : fns.current.openAll());
    return () => { ctl.openTool = ctl.closeTool = ctl.toggle = null; isOpen.value = false; shown.value = []; made.value = []; document.body.classList.remove('cnt-sheet-open'); };
  }, []);
  // 마지막으로 누른 답 칸 기억
  useEffect(() => {
    const el = root.current; if (!el) return;
    const f = (e: FocusEvent) => { if (isField(e.target as Element)) field.current = e.target as HTMLInputElement; };
    el.addEventListener('focusin', f);
    return () => el.removeEventListener('focusin', f);
  }, [root.current]);
  // 단축키 (잡는 단계에서 막아 답 칸에 ` 이 찍히지 않게, 플러그인 단축키로도 가지 않게)
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.code === 'Backquote' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) ctl.toggle?.();
        return;
      }
      const m = /^Digit([1-6])$/.exec(e.code);
      if (m && e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); e.stopPropagation();
        if (!e.repeat) fns.current.openTool(CN_TOOL_ORDER[+m[1] - 1], true);
        return;
      }
      // 좁은 화면: 시트 밖(커서가 없을 때)에서 Esc → 닫기. 창 안의 Esc 는 창이 맡는다
      if (e.key === 'Escape' && !wideRef.current && shown.value.length && !(e.target as Element)?.closest?.('.cnt-win')) {
        e.preventDefault(); e.stopPropagation(); fns.current.closeAll(true);
      }
    };
    document.addEventListener('keydown', f, true);
    return () => document.removeEventListener('keydown', f, true);
  }, []);
  // 넓이 기준이 바뀌면(창 ↔ 시트) 닫는다
  const firstWide = useRef(true);
  useEffect(() => { if (firstWide.current) { firstWide.current = false; return; } if (isOpen.value) fns.current.closeAll(false); }, [wide]);
  // 좁은 화면에서 시트가 열려 있으면 바탕을 어둡게 · 버튼 줄을 위로
  const sheet = !wide && sh.length > 0;
  useEffect(() => { document.body.classList.toggle('cnt-sheet-open', sheet); }, [sheet]);

  // ───── 창 자리 · 앞으로 · 커서 (그린 뒤에) ─────
  const fitHeight = (w: HTMLDivElement) => { w.style.maxHeight = Math.max(240, innerHeight - w.getBoundingClientRect().top - 12) + 'px'; };
  function bringFront(id: ToolId) {
    const w = wins.current[id]; if (!w) return;
    w.style.zIndex = String(++zTop.current); setFront(id);
  }
  function loadPos(id: ToolId, w: HTMLDivElement): boolean {
    try {
      const v = JSON.parse(store.get('cnt-pos-b-' + id) || 'null') as number[] | null; if (!v) return false;
      w.style.left = Math.max(0, Math.min(v[0], innerWidth - 120)) + 'px'; w.style.top = Math.max(0, Math.min(v[1], innerHeight - 60)) + 'px';
      w.classList.add('moved'); return true;
    } catch { return false; }
  }
  /** skip: 이번에 함께 열려 아직 자리를 안 잡은 창 (계산에서 뺀다) */
  function place(id: ToolId, skip: ToolId[]) {
    const w = wins.current[id]; if (!w) return;
    w.style.maxHeight = '';
    if (!loadPos(id, w)) {
      // 열려 있는 창 왼쪽에 나란히 (자리가 없으면 겹쳐서 계단식)
      const others = shown.value.filter((x) => x !== id && !skip.includes(x)).map((x) => wins.current[x]?.getBoundingClientRect()).filter((r): r is DOMRect => !!r);
      const ww = w.offsetWidth || 340;
      let right = innerWidth - 24, top = 64;
      // 화면이 낮아(768px 노트북 등) 창이 오른쪽 아래 버튼 줄(아이콘 줄 · 도구 · AI)에 닿으면 버튼 줄 왼쪽에 둔다
      const fabs = document.querySelector('.fabs')?.getBoundingClientRect();
      if (fabs && fabs.width) {
        const fabTop = fabs.top - (document.querySelector('.cnt-tray') ? 0 : 72);
        if (top + w.offsetHeight > fabTop - 8) right = Math.min(right, fabs.left - 12);
      }
      const limit = right;
      others.forEach((r) => { right = Math.min(right, r.left - 12); });
      let left = right - ww;
      if (left < 12) { left = limit - ww - others.length * 28; top = 64 + others.length * 28; }
      w.style.left = Math.max(8, left) + 'px'; w.style.top = top + 'px';
    }
    fitHeight(w);
  }
  useLayoutEffect(() => {
    if (!PS) return;   // 패널을 불러온 뒤 자리 · 커서를 정한다
    const a = after.current;
    const list = a.place.splice(0);
    if (wide) list.forEach((id, k) => place(id, list.slice(k + 1)));
    if (a.front) { bringFront(a.front); a.front = null; }
    if (a.focus) {
      // 휴대폰은 화면 키보드가 도구를 가리지 않게 커서를 주지 않는다
      const el = wide ? wins.current[a.focus]?.querySelector('[data-autofocus]') as HTMLInputElement | null : null;
      a.focus = null; el?.focus(); el?.select?.();
    }
  });

  // 머리를 끌어서 옮기기 (컴퓨터)
  const drag = useRef<{ id: ToolId; d: number[] } | null>(null);
  const down = (id: ToolId) => (e: PointerEvent) => {
    const w = wins.current[id];
    if (!wide || e.button !== 0 || !w || (e.target as Element).closest('button, input, select, a')) return;
    const r = w.getBoundingClientRect();
    drag.current = { id, d: [e.clientX, e.clientY, r.left, r.top] };
    (e.currentTarget as Element).setPointerCapture(e.pointerId); w.classList.add('dragging');
  };
  const move = (e: PointerEvent) => {
    const g = drag.current, w = g && wins.current[g.id]; if (!g || !w) return;
    w.style.left = Math.max(0, Math.min(innerWidth - 80, g.d[2] + e.clientX - g.d[0])) + 'px';
    w.style.top = Math.max(0, Math.min(innerHeight - 44, g.d[3] + e.clientY - g.d[1])) + 'px';
    w.classList.add('moved');
  };
  const up = () => {
    const g = drag.current; drag.current = null;
    const w = g && wins.current[g.id]; if (!g || !w) return;
    w.classList.remove('dragging'); fitHeight(w);
    store.set('cnt-pos-b-' + g.id, JSON.stringify([parseFloat(w.style.left), parseFloat(w.style.top)]));
  };

  // 도구마다 넘기는 약속(api)
  const apis = useMemo(() => {
    const insert = (text: string) => {
      const f = field.current;
      if (!f?.isConnected) return false;
      f.value = String(text);
      f.dispatchEvent(new Event('input', { bubbles: true }));
      f.focus(); f.select?.();
      return true;
    };
    const o = {} as Record<ToolId, ToolApi>;
    CN_TOOL_ORDER.forEach((id) => { o[id] = { topic, insert, close: () => fns.current.closeTool(id), toast }; });
    return o;
  }, [topic]);

  // 창 안 키는 밖으로 보내지 않는다. 도구가 쓰지 않은 Esc 는 그 도구 닫기
  const onKey = (id: ToolId) => (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing) { e.preventDefault(); closeTool(id); }
    e.stopPropagation();
  };
  const stop = (e: Event) => e.stopPropagation();

  return <>
    {sheet && <div class="cnt-backdrop" onClick={() => closeAll(true)} />}
    {PS && CN_TOOL_ORDER.filter((id) => mk.includes(id)).map((id) => {
      const t = TOOLS[id], P = PS[id];
      return <div key={id} ref={(el) => { wins.current[id] = el; }} class={'cnt-win' + (front === id ? ' front' : '')} data-id={id}
        hidden={!sh.includes(id)} role="dialog" aria-label={t.label} style={t.width ? { width: t.width + 'px' } : undefined}
        onPointerDownCapture={() => { if (front !== id) bringFront(id); }} onFocusCapture={() => { if (front !== id) bringFront(id); }}
        onKeyDown={onKey(id)} onKeyUp={stop} onKeyPress={stop}>
        <div class="cnt-grab" aria-hidden="true" />
        <div class="cnt-hd" onPointerDown={down(id)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <span class="cnt-ico">{t.icon}</span><b>{t.label}</b>{wide && <span class="m">끌어서 옮기기</span>}
          <button type="button" class="linkbtn cnt-x" title="이 도구 닫기 (Esc)" onClick={() => closeTool(id)}>닫기</button>
        </div>
        <div class="cnt-body"><P api={apis[id]} wide={wide} /></div>
      </div>;
    })}
  </>;
}
