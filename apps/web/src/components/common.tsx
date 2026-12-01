import { useEffect, useState, useCallback } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

/** 비동기 데이터 훅: deps 가 바뀌면 다시 불러온다 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | null; error: string | null; loading: boolean; reload: () => void; setData: (v: T) => void } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true); setError(null);
    fn().then((d) => { if (alive) { setData(d); setLoading(false); } }, (e: Error) => { if (alive) { setError(e.message); setLoading(false); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}

export function Spinner({ text }: { text?: string }) { return <div class="spinner">{text || '불러오는 중…'}</div>; }
export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return <div class="banner err">{error} {onRetry && <button class="btn sm ghost" style={{ marginLeft: 8 }} onClick={onRetry}>다시 시도</button>}</div>;
}
interface HeadProps {
  /** 띠 위 제목 */
  title?: ComponentChildren;
  /** 제목 아래 보조 설명 */
  lead?: ComponentChildren;
  /** 제목 위 "← 돌아가기" */
  back?: { href: string; label: string };
  /** 제목 위 경로(탐색) */
  crumbs?: ComponentChildren;
  /** 띠 맨 아래(밑줄 탭 등) */
  extra?: ComponentChildren;
}
/** 짙은 띠로 된 화면 머리 (전역 메뉴 띠에 이어 붙는다) */
export function PageHead({ title, lead, back, crumbs, extra, narrow }: HeadProps & { narrow?: boolean }) {
  return (
    <section class={'phead' + (narrow ? ' narrow' : '')}>
      <div class="phead-in">
        {back && <a class="back" href={back.href}>← {back.label}</a>}
        {crumbs}
        {title && <h1>{title}</h1>}
        {lead && <p class="lead">{lead}</p>}
        {extra}
      </div>
    </section>
  );
}
export function Page({ children, narrow, ...head }: { children: ComponentChildren; narrow?: boolean } & HeadProps) {
  const hasHead = head.title || head.lead || head.back || head.crumbs || head.extra;
  return <>
    {hasHead && <PageHead {...head} narrow={narrow} />}
    <div class={'page' + (narrow ? ' narrow' : '')}>{children}</div>
  </>;
}
/** 상태 태그: ok 승인 · 통과(세이지) / err 반려 · 오류 / warn 주의(주황) / off 취소 · 기각(테두리만) / 기본 대기(회색) */
export function Pill({ tone, children }: { tone?: 'ok' | 'warn' | 'err' | 'blue' | 'off'; children: ComponentChildren }) {
  return <span class={'pill' + (tone ? ' ' + tone : '')}>{children}</span>;
}
/** 경로 가능한 절대 URL 로 */
export function absUrl(u: string): string { return u.startsWith('/') ? location.origin + u : u; }
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}
