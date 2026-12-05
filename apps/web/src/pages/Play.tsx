// 세트 풀이(/q?path=) · 오늘의 복습(/review) · 오답 다시 풀기 · 다시 풀 목록 풀기
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Difficulty, Exam, SetDetail } from '@quiz/core';
import { DIFFICULTIES, effective3 } from '@quiz/core';
import { api } from '../api.ts';
import { manifest } from '../state.ts';
import { loadSetStats, setStats } from '../lib/setStats.ts';
import { navigate } from '../lib/router.ts';
import { subjectHome } from '../lib/nav.ts';
import { Player, type PlayItem, type SessionCtx } from '../components/Player.tsx';
import { Page, Spinner, ErrorBox, useAsync } from '../components/common.tsx';
import { usePresence } from '../lib/live.ts';

type DiffFilter = '전체' | Difficulty;
const DIFF_FILTERS: DiffFilter[] = ['전체', ...DIFFICULTIES];

export function PlaySet({ path }: { path: string }) {
  const r = useAsync(() => api.set(path), [path]);
  const [filter, setFilter] = useState<DiffFilter>('전체');
  useEffect(() => setFilter('전체'), [path]);
  useEffect(() => { void loadSetStats(); }, []);
  const s: SetDetail | null = r.data ?? null;
  usePresence(s ? { setPath: s.path } : null);
  // 난이도 3단계(실측 우선, 없으면 출제자 예상). 값이 없는 문항은 '전체'에서만 나온다
  const all = useMemo<PlayItem[]>(() => s ? s.items.map((it) => ({ ...it, setPath: s.path })) : [], [s]);
  const counts = useMemo(() => {
    const c: Record<Difficulty, number> = { 기초: 0, 표준: 0, 심화: 0 };
    for (const it of all) { const d = effective3(it); if (d) c[d]++; }
    return c;
  }, [all]);
  const filtered = useMemo(() => filter === '전체' ? all : all.filter((it) => effective3(it) === filter), [all, filter]);
  if (r.loading) return <Spinner />;
  if (r.error || !s) return <Page><ErrorBox error={r.error || '세트를 찾을 수 없습니다.'} onRetry={r.reload} /></Page>;
  const back = subjectHome(manifest.value, s.subject, s.exam);
  const hasDiff = DIFFICULTIES.some((d) => counts[d] > 0);
  const chips = hasDiff ? (
    <div class="diff-filter">
      <span class="lab">난이도</span>
      <div class="tabs">
        {DIFF_FILTERS.map((f) => {
          const n = f === '전체' ? all.length : counts[f];
          return <button key={f} class={filter === f ? 'on' : ''} disabled={!n} onClick={() => setFilter(f)}>{f}<span class="m">{n}</span></button>;
        })}
      </div>
      <span class="note">{filter === '전체' ? '전체 말고 하나를 고르면 부분 풀이로 기록돼요(리더보드 · 복습에 안 들어감).' : '일부 문항만 풀면 부분 풀이로 기록합니다(리더보드 · 복습 미반영).'}</span>
    </div>
  ) : undefined;
  // 필터를 걸면 부분 풀이(partial) — 리더보드 · SRS 에 반영하지 않는다
  const session: SessionCtx = filter === '전체'
    ? { kind: 'set', subject: s.subject, exam: s.exam, setPath: s.path }
    : { kind: 'partial', subject: s.subject, exam: s.exam };
  return <Player key={s.path + s.hash + filter} title={filter === '전체' ? s.title : `${s.title} · ${filter}`} subtitle={s.topic} items={filtered}
    session={session} beforeStart={chips} history={setStats.value ? setStats.value.get(s.path) ?? null : undefined}
    backLabel={`${s.subject} ${s.exam}`} onBack={() => navigate(back)} />;
}

export function PlayReview({ subject, exam }: { subject: string; exam: Exam }) {
  // 복습할 문항이 없으면 서버가 빈 items 를 준다
  const r = useAsync(() => api.reviewBatch(subject, exam), [subject, exam]);
  usePresence(r.data?.items.length ? { subject, exam } : null);
  const back = subjectHome(manifest.value, subject, exam);
  if (r.loading) return <Spinner text="복습 목록을 만드는 중…" />;
  if (r.error || !r.data) return <Page><ErrorBox error={r.error || '복습 목록을 만들지 못했습니다.'} onRetry={r.reload} /></Page>;
  if (!r.data.items.length) return (
    <Page narrow back={{ href: back, label: `${subject} ${exam}` }} title="오늘 복습할 문항이 없어요"
      lead="세트를 끝까지 풀면 그 문항이 복습 대상이 됩니다. 복습할 때가 되면 여기에 나타나요.">
      <div style={{ marginTop: 8 }}><button class="primary-btn" onClick={() => navigate(back)}>{subject} {exam}로 돌아가기</button></div>
    </Page>
  );
  return <Player key={r.data.batchId} title={`${subject} 오늘의 복습`} subtitle={exam} items={r.data.items}
    session={{ kind: 'review', subject, exam, reviewBatchId: r.data.batchId }}
    backLabel={`${subject} ${exam}`} onBack={() => navigate(back)} />;
}

/** 문항 ID 목록을 실제 문항으로 (세트별로 받아서 찾는다) */
export async function resolveItems(refs: { itemId: string; setPath: string }[]): Promise<PlayItem[]> {
  const paths = [...new Set(refs.map((r) => r.setPath))];
  const sets = await Promise.all(paths.map((p) => api.set(p).catch(() => null)));
  const byId = new Map<string, PlayItem>();
  sets.forEach((s) => s?.items.forEach((it) => byId.set(it.itemId, { ...it, setPath: s.path })));
  return refs.map((r) => byId.get(r.itemId)).filter((x): x is PlayItem => !!x);
}
