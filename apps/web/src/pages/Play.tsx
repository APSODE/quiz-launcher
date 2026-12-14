// 세트 풀이(/q?path=) · 오늘의 복습(/review) · 오답 다시 풀기 · 다시 풀 목록 풀기
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Difficulty, EssayJobView, Exam, SessionResult, SetDetail, SetProgress } from '@quiz/core';
import { DIFFICULTIES, effective3, EXAM_KINDS, matchProgress, REVIEW_COUNTS } from '@quiz/core';
import { api } from '../api.ts';
import { manifest, toast } from '../state.ts';
import { loadSetStats, setStats } from '../lib/setStats.ts';
import { navigate, qs } from '../lib/router.ts';
import { subjectHome } from '../lib/nav.ts';
import { Player, type PlayItem, type SessionCtx } from '../components/Player.tsx';
import { Page, Spinner, ErrorBox, useAsync } from '../components/common.tsx';
import { usePresence } from '../lib/live.ts';
import { clearProgress, loadProgress, newerElsewhere, progressConflict } from '../lib/progress.ts';
import { lsGet, lsSet } from '../lib/util.ts';
import { ExamPlayer, ExamStart } from '../components/ExamPlayer.tsx';
import { hiddenNow, isHidden, loadHidden } from '../lib/hidden.ts';

type DiffFilter = '전체' | Difficulty;
const DIFF_FILTERS: DiffFilter[] = ['전체', ...DIFFICULTIES];

/** 열 때 정해지는 것: 풀던 기록(있으면) · 풀이 방식 · 숨긴 문항(나만 숨기기 — 푸는 도중에 숨겨도 이번 풀이는 그대로). gen 이 바뀌면 풀이 화면을 새로 연다 */
interface Opened { path: string; gen: number; p: SetProgress | null; jobs: Map<string, EssayJobView>; mode: 'start' | 'normal' | { limitMin: number }; changedOk: boolean; hid: Set<string> }

export function PlaySet({ path }: { path: string }) {
  const r = useAsync(() => api.set(path), [path]);
  const [filter, setFilter] = useState<DiffFilter>('전체');
  useEffect(() => setFilter('전체'), [path]);
  useEffect(() => { void loadSetStats(); }, []);
  const s: SetDetail | null = r.data ?? null;
  usePresence(s ? { setPath: s.path } : null);

  // 이어서 풀기: 서버 · 브라우저 중 더 최근 기록으로 연다
  const [o, setO] = useState<Opened | null>(null);
  const gen = useRef(0);
  const open = async () => {
    const [p] = await Promise.all([loadProgress(path), loadHidden()]);
    const jobs = new Map<string, EssayJobView>();
    await Promise.all((p?.answers ?? []).filter((a) => a.essayJob != null).map((a) => api.essayJob(a.essayJob!).then((j) => { jobs.set(a.itemId, j); }, () => { /* 못 받으면 그 문항은 다시 푼다 */ })));
    const hid = hiddenNow();
    // 풀던 기록에 숨긴 문항의 답이 있으면 빼고 이어 간다('문제가 바뀌었어요'로 세지 않게)
    const p2 = p && hid.size ? { ...p, answers: p.answers.filter((a) => !hid.has(a.itemId)) } : p;
    return { path, gen: ++gen.current, p: p2, jobs, mode: p2 ? p2.exam ? { limitMin: p2.exam.limitMin } : 'normal' : 'start', changedOk: false, hid } satisfies Opened;
  };
  useEffect(() => { let live = true; setO(null); void open().then((x) => { if (live) setO(x); }); return () => { live = false; }; }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  // 다른 기기에서 더 풀고 이 화면으로 돌아왔으면 그 기록으로 다시 연다(결과 화면을 보는 중이면 그대로 둔다)
  const finished = useRef(false);
  useEffect(() => {
    let live = true;
    const vis = async () => {
      if (document.visibilityState !== 'visible' || finished.current || filter !== '전체') return;
      if ((await newerElsewhere(path)) && live) await again();
    };
    const again = async () => {
      if (finished.current || filter !== '전체') return;
      const x = await open();
      if (live && !finished.current) { setO(x); toast('다른 기기에서 푼 기록을 불러왔어요.', 'info'); }
    };
    document.addEventListener('visibilitychange', vis);
    const start = progressConflict.peek()?.n ?? 0;
    const off = progressConflict.subscribe((x) => { if (x && x.n > start && x.path === path) void again(); });
    return () => { live = false; off(); document.removeEventListener('visibilitychange', vis); };
  }, [path, filter]); // eslint-disable-line react-hooks/exhaustive-deps
  const restart = (runId: string) => {
    void clearProgress(path, runId);
    finished.current = false;
    setO({ path, gen: ++gen.current, p: null, jobs: new Map(), mode: 'start', changedOk: false, hid: hiddenNow() });
    window.scrollTo(0, 0);
  };

  // 난이도 3단계(실측 우선, 없으면 출제자 예상). 값이 없는 문항은 '전체'에서만 나온다
  // 숨긴 문항(나만 숨기기)은 연 순간의 목록으로 뺀다
  const all = useMemo<PlayItem[]>(() => s && o ? s.items.filter((it) => !o.hid.has(it.itemId)).map((it) => ({ ...it, setPath: s.path })) : [], [s, o?.hid]);
  const counts = useMemo(() => {
    const c: Record<Difficulty, number> = { 기초: 0, 표준: 0, 심화: 0 };
    for (const it of all) { const d = effective3(it); if (d) c[d]++; }
    return c;
  }, [all]);
  const filtered = useMemo(() => filter === '전체' ? all : all.filter((it) => effective3(it) === filter), [all, filter]);
  // 저장된 답을 지금 세트에 맞춘다. 못 받은 서술형 채점은 안 푼 것으로 본다
  const resume = useMemo(() => {
    if (!s || !o?.p || o.path !== path) return null;
    const { kept, changed } = matchProgress(o.p, all);
    if (!o.p.exam) for (const [id, a] of kept) if (a.essayJob != null && !o.jobs.has(id)) kept.delete(id);
    const done = all.filter((it) => kept.has(it.itemId));
    return { p: o.p, changed, answers: done.map((it) => kept.get(it.itemId)!), items: [...done, ...all.filter((it) => !kept.has(it.itemId))] };
  }, [s, o, all, path]);
  if (r.loading || (!r.error && s && o?.path !== path)) return <Spinner />;
  if (r.error || !s || !o) return <Page><ErrorBox error={r.error || '세트를 찾을 수 없습니다.'} onRetry={r.reload} /></Page>;
  const back = subjectHome(manifest.value, s.subject, s.exam) + qs({ kind: s.kind }), backLabel = `${s.subject} ${s.exam}`;
  if (s.items.length > 0 && !all.length) return (
    <Page narrow back={{ href: back, label: backLabel }} title="이 세트의 문제를 모두 숨겼어요" lead={s.title}>
      <div class="panel"><p>숨긴 문제는 과목 화면의 '숨긴 문제'에서 되돌릴 수 있어요.</p></div>
      <button class="primary-btn" onClick={() => navigate('/hidden' + qs({ subject: s.subject, exam: s.exam }))}>숨긴 문제 보기</button>
    </Page>
  );

  if (resume && resume.changed > 0 && !o.changedOk) return (
    <Page narrow back={{ href: back, label: backLabel }} title="그사이 문제가 바뀌었어요" lead={s.title}>
      <div class="panel">
        <p>풀어 둔 {resume.p.answers.length}문항 중 {resume.changed}문항이 고쳐지거나 빠졌어요. {resume.answers.length ? `그대로인 ${resume.answers.length}문항의 답은 살려 두고, 바뀐 문항만 다시 풀면 돼요.` : '그대로 남은 답이 없어서 처음부터 풀어야 해요.'}</p>
      </div>
      {resume.answers.length > 0 && <button class="primary-btn split" onClick={() => setO({ ...o, changedOk: true })}>이어서 풀기<span class="m">{resume.answers.length}/{all.length} →</span></button>}
      <button class={'primary-btn' + (resume.answers.length ? ' ghost' : '')} style={{ marginTop: 8 }} onClick={() => restart(resume.p.runId)}>처음부터 풀기</button>
    </Page>
  );
  const history = setStats.value ? setStats.value.get(s.path) ?? null : undefined;
  const onPhase = (f: boolean) => { finished.current = f; };
  if (!resume && o.mode === 'start' && EXAM_KINDS.includes(s.kind) && all.length > 0)
    return <ExamStart set={o.hid.size ? withoutHidden(s, o.hid) : s} back={{ href: back, label: backLabel }} onStart={(mode) => { setO({ ...o, mode }); window.scrollTo(0, 0); }} />;
  if (typeof o.mode === 'object') return <ExamPlayer key={s.path + s.hash + o.gen} title={s.title} items={all} limitMin={o.mode.limitMin}
    session={{ kind: 'set', subject: s.subject, exam: s.exam, setPath: s.path }} history={history}
    resume={resume?.p.exam ? { ...resume.p, exam: resume.p.exam, answers: resume.answers } : null}
    backLabel={backLabel} onBack={() => navigate(back)} onRestart={restart} onPhase={onPhase} />;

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
  const whole = filter === '전체';
  return <Player key={s.path + s.hash + filter + o.gen} title={whole ? s.title : `${s.title} · ${filter}`} subtitle={s.topic} items={whole && resume ? resume.items : filtered}
    session={session} beforeStart={chips} history={history}
    resume={whole && resume ? { runId: resume.p.runId, startedAt: resume.p.startedAt, savedAt: resume.p.savedAt, answers: resume.answers, jobs: o.jobs } : undefined}
    onRestart={resume ? () => restart(resume.p.runId) : undefined} onPhase={onPhase}
    backLabel={backLabel} onBack={() => navigate(back)} />;
}

/** 숨긴 문항을 뺀 세트(시험 모드 시작 화면의 유형별 수 · 문제 수) */
function withoutHidden(s: SetDetail, hid: Set<string>): SetDetail {
  const items = s.items.filter((it) => !hid.has(it.itemId));
  const typeCounts = { ...s.typeCounts };
  for (const k of Object.keys(typeCounts) as (keyof typeof typeCounts)[]) typeCounts[k] = items.filter((it) => it.type === k).length;
  return { ...s, items, typeCounts, questionCount: items.length };
}

const REVIEW_N = 'quizV2.reviewCount';
/** 마지막에 고른 복습 문항 수. 0 = 전부 */
export const reviewCount = (): number => { const n = lsGet<number>(REVIEW_N, REVIEW_COUNTS[0]); return n === 0 || (REVIEW_COUNTS as readonly number[]).includes(n) ? n : REVIEW_COUNTS[0]; };
export const saveReviewCount = (n: number) => lsSet(REVIEW_N, n);

/** 오늘의 복습: 고른 만큼씩 오래 밀린 것부터. 끝내면 남은 양을 보여 주고 이어서 푼다. n 이 없으면 마지막에 고른 개수 */
export function PlayReview({ subject, exam, n }: { subject: string; exam: Exam; n: number | null }) {
  const count = n ?? reviewCount();
  const [round, setRound] = useState(0);
  const [solved, setSolved] = useState(0);              // 이 화면을 연 뒤 끝낸 복습 문항 수
  const [left, setLeft] = useState<number | null>(null); // 방금 끝낸 뒤 남은 문항 수
  useEffect(() => { setSolved(0); }, [subject, exam]);
  // 복습할 문항이 없으면 서버가 빈 items 를 준다
  const r = useAsync(() => api.reviewBatch(subject, exam, count || undefined), [subject, exam, count, round]);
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
  const onSaved = (res: SessionResult | null) => {
    if (!res?.counted) return;   // 대기열에 둔 기록은 아직 서버에 없어 같은 문항이 또 나온다 → 이어서 단추를 내지 않는다
    setSolved((x) => x + r.data!.items.length);
    api.reviewSummary(subject, exam).then((x) => setLeft(x.due), () => { /* 남은 양을 모르면 안내 없이 */ });
  };
  const nextN = left == null ? 0 : count ? Math.min(count, left) : left;
  return <Player key={r.data.batchId} title={`${subject} 오늘의 복습 · ${r.data.items.length}문항`} subtitle={exam} items={r.data.items}
    session={{ kind: 'review', subject, exam, reviewBatchId: r.data.batchId }} onSaved={onSaved}
    resultTop={left == null ? undefined : <div class="rev-left">
      <div class="r"><span>오늘 복습 <b class="m">{solved}/{solved + left}</b></span><span class="muted">{left ? <><span class="m">{left}</span>문항 남음</> : '모두 끝냈어요'}</span></div>
      <div class="meter"><i style={{ width: `${Math.round(solved / (solved + left) * 100)}%` }} /></div>
      <p class="note">여기서 멈춰도 기록은 남아요.</p>
    </div>}
    next={nextN > 0 ? { label: nextN === left ? `남은 ${nextN}문항 이어서` : `다음 ${nextN}문항 이어서`, go: () => { setLeft(null); setRound((x) => x + 1); window.scrollTo(0, 0); } } : null}
    backLabel={`${subject} ${exam}`} onBack={() => navigate(back)} />;
}

/** 문항 ID 목록을 실제 문항으로 (세트별로 받아서 찾는다) */
/** keepHidden = 숨긴 문항도 돌려준다(오답 분석 목록에 글을 보여 줄 때) */
export async function resolveItems(refs: { itemId: string; setPath: string }[], keepHidden = false): Promise<PlayItem[]> {
  const paths = [...new Set(refs.map((r) => r.setPath))];
  const sets = await Promise.all(paths.map((p) => api.set(p).catch(() => null)));
  const byId = new Map<string, PlayItem>();
  sets.forEach((s) => s?.items.forEach((it) => byId.set(it.itemId, { ...it, setPath: s.path })));
  await loadHidden();
  return refs.map((r) => byId.get(r.itemId)).filter((x): x is PlayItem => !!x && (keepHidden || !isHidden(x.itemId)));   // 숨긴 문항은 다시 풀 목록 · 오답 다시 풀기에서 뺀다
}
