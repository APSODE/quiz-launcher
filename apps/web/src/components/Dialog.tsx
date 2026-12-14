// 화면을 덮고 묻는 창. 열리면 첫 단추(없으면 창)에 포커스, 탭은 창 안에서만 돈다. onClose 가 없으면 꼭 골라야 닫힌다
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

export function Dialog({ label, onClose, children, cls }: { label: string; onClose?: () => void; children: ComponentChildren; /** 창에 더할 클래스 */ cls?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (ref.current?.querySelector<HTMLElement>('.acts button') ?? ref.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && close.current) { e.preventDefault(); close.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled)')];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement), end = e.shiftKey ? 0 : f.length - 1;
      if (i < 0 || i === end) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('keydown', onKey, true); before?.focus?.(); };
  }, []);
  return <div class="dlg-wrap"><div class={'dlg' + (cls ? ' ' + cls : '')} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>{children}</div></div>;
}
