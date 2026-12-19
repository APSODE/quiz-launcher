// 끝없이 풀기(/endless?subject=&exam=&k=분류&u=장&t=유형&weak=1): 10문제 묶음마다 결과 화면 없이 저장하고 이어 푼다.
// 그만두면(Esc 포함) 풀던 묶음의 답까지 저장하고 요약을 보여 준다.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { EndlessItem, EndlessPool, Exam, RawAnswer, SessionResult } from '@quiz/core';
import { ENDLESS_FULL_UNIT, endlessUnitsFor, numericText, parseEndlessRange } from '@quiz/core';
import { submitSessionQueued, api, ApiError } from '../api.ts';
import { manifest, toast } from '../state.ts';
import { navigate } from '../lib/router.ts';
import { subjectHome } from '../lib/nav.ts';
import { pct, unitSort } from '../lib/util.ts';
import { usePresence } from '../lib/live.ts';
import { invalidateSetStats } from '../lib/setStats.ts';
import { hiddenNow, isHidden } from '../lib/hidden.ts';
import { addToday, CAT_LABEL, dropPool, EndlessQueue, ENDLESS_TYPES, inRange, kindsLine, loadPool, memOf, saveLast, todayCount, type Bundle, type Cat, type Notice, type Range } from '../lib/endless.ts';
import { Player, Meta, answerText, type EndlessAnswer, type EndlessMode, type PlayItem } from '../components/Player.tsx';
import { Page, Spinner, ErrorBox } from '../components/common.tsx';
import { RichText } from '../components/RichText.tsx';
import { NumericResult, NumericTables } from '../components/Numeric.tsx';
import { symText } from '../components/SymText.tsx';

type SaveState = 'saving' | 'saved' | 'queued' | 'error';
interface BundleRec { oks: boolean[]; state: SaveState; result?: SessionResult | null; error?: string }
interface Stats {
  done: number; ok: number; streak: number; best: number; againN: number; againOk: number; newN: number;
  units: Map<string, { n: number; ok: number }>;
  /** 틀린 문제(문항별): 처음 틀린 전체 번호 · 틀린 횟수 · 마지막 답 */
  wrongs: Map<string, { item: EndlessItem; no: number; times: number; raw: RawAnswer }>;
}
const freshStats = (): Stats => ({ done: 0, ok: 0, streak: 0, best: 0, againN: 0, againOk: 0, newN: 0, units: new Map(), wrongs: new Map() });

/** 예전 주소: 장 없는 모의고사 · 기출이 '기타'였다. 지금 '기타'가 없으면 전 범위 묶음으로 읽는다 */
function oldUnits(units: string[], items: EndlessItem[]): string[] {
  if (!units.includes('기타') || items.some((i) => i.unit === '기타')) return units;
  return [...new Set(units.map((u) => u === '기타' ? ENDLESS_FULL_UNIT : u))];
}
const IcLoop = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" /></svg>;
const IcBook = ({ fill }: { fill: boolean }) => <svg width="18" height="18" viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>;

export function EndlessPage({ subject, exam, query }: { subject: string; exam: Exam; query: URLSearchParams }) {
  const range0 = useMemo(() => parseEndlessRange(query), [query.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [gen, setGen] = useState(0);
  const [pool, setPool] = useState<EndlessPool | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true; setPool(null); setErr(null);
    loadPool(subject, exam, gen ? 0 : 30_000).then((p) => { if (live) setPool(p); }, (e: Error) => { if (live) setErr(e.message); });
    return () => { live = false; };
  }, [subject, exam, gen]);
  const back = subjectHome(manifest.value, subject, exam);
  usePresence({ subject, exam });
  if (err) return <Page><ErrorBox error={err} onRetry={() => setGen((g) => g + 1)} /></Page>;
  if (!pool) return <Spinner text="범위를 불러오는 중…" />;
  // 주소에 분류 · 장 · 유형이 없으면 전체(분류는 빈 목록 = 전체)
  const range: Range = {
    kinds: range0.kinds,
    units: range0.units.length ? oldUnits(range0.units, pool.items) : endlessUnitsFor(pool.items, range0.kinds),
    types: range0.types.length ? range0.types : ENDLESS_TYPES.map((x) => x.t),
    weak: range0.weak,
  };
  const items = pool.items.filter((it) => inRange(it, range) && !isHidden(it.itemId));   // 받아 둔 범위(30초)보다 늦게 숨긴 문항도 뺀다
  if (!items.length) return (
    <Page narrow back={{ href: back, label: `${subject} ${exam}` }} title="고른 범위에 문제가 없어요" lead="분류 · 장 · 유형을 바꿔서 다시 시작해 보세요.">
      <button class="primary-btn" onClick={() => navigate(back)}>{subject} {exam}로 돌아가기</button>
    </Page>
  );
  return <EndlessRun key={gen} subject={subject} exam={exam} pool={pool} items={items} range={range} back={back}
    onAgain={() => { dropPool(); setGen((g) => g + 1); window.scrollTo(0, 0); }} />;
}

function EndlessRun({ subject, exam, pool, items, range, back, onAgain }: { subject: string; exam: Exam; pool: EndlessPool; items: EndlessItem[]; range: Range; back: string; onAgain: () => void }) {
  const q = useRef<EndlessQueue>(null as unknown as EndlessQueue);
  const first = useRef<Bundle>(null as unknown as Bundle);
  if (!q.current) {
    q.current = new EndlessQueue(items, memOf(pool.state), range.weak);
    first.current = q.current.nextBundle();
  }
  const [bundle, setBundle] = useState<Bundle>(first.current);
  const bundleRef = useRef(bundle); bundleRef.current = bundle;
  const [notice, setNotice] = useState<Notice>(q.current.notice);
  const [stats, setStats] = useState<Stats>(freshStats);
  const [cur, setCur] = useState<boolean[]>([]);              // 이번 묶음 정답 여부(확인한 것)
  const [recs, setRecs] = useState<BundleRec[]>([]);
  const [today, setToday] = useState(todayCount);
  const [bigToast, setBigToast] = useState<{ no: number; n: number } | null>(null);
  const [phase, setPhase] = useState<'play' | 'summary' | 'retry'>('play');
  const startedAt = useRef(Date.now());
  const endedAt = useRef(0);
  const recCount = useRef(0);

  const save = (answers: EndlessAnswer[], idx: number) => {
    if (!answers.length) return;
    const t = Date.now();
    void submitSessionQueued({
      clientSessionId: crypto.randomUUID(), kind: 'endless', subject, exam, startedAt: t - 1000, finishedAt: t,
      answers: answers.map((a) => ({ itemId: a.item.itemId, raw: a.raw, ...(a.peek ? { peek: true } : a.guess ? { guess: true } : {}) })),
    }).then((res) => {
      setRecs((rs) => rs.map((r, i) => i === idx ? { ...r, state: res ? 'saved' : 'queued', result: res } : r));
      if (res?.counted) invalidateSetStats();
    }, (e) => {
      setRecs((rs) => rs.map((r, i) => i === idx ? { ...r, state: 'error', error: e instanceof ApiError ? e.message : String(e) } : r));
    });
  };
  const commit = (answers: EndlessAnswer[]) => {
    for (const a of answers) { q.current.guess(a.item.itemId, a.guess); q.current.peek(a.item.itemId, a.peek); }
    const idx = recCount.current++;
    setRecs((rs) => [...rs, { oks: answers.map((a) => a.ok), state: 'saving' }]);
    save(answers, idx);
    return idx;
  };

  const onReveal = (i: number, _item: PlayItem, raw: RawAnswer, ok: boolean) => {
    const b = bundleRef.current, slot = b.slots[i], it = slot.item, g = b.start + i;
    q.current.reveal(it.itemId, ok, g, b.start + b.slots.length);
    setCur((c) => [...c, ok]);
    setToday(addToday(ok));
    setStats((s) => {
      const streak = ok ? s.streak + 1 : 0;
      const u = new Map(s.units), ux = u.get(it.unit) ?? { n: 0, ok: 0 };
      u.set(it.unit, { n: ux.n + 1, ok: ux.ok + (ok ? 1 : 0) });
      const w = new Map(s.wrongs);
      if (!ok) { const x = w.get(it.itemId); w.set(it.itemId, { item: it, no: x?.no ?? g + 1, times: (x?.times ?? 0) + 1, raw }); }
      return {
        ...s, done: s.done + 1, ok: s.ok + (ok ? 1 : 0), streak, best: Math.max(s.best, streak),
        againN: s.againN + (slot.again != null ? 1 : 0), againOk: s.againOk + (slot.again != null && ok ? 1 : 0),
        newN: s.newN + (slot.why === 'new' ? 1 : 0), units: u, wrongs: w,
      };
    });
  };
  const onBundle = (answers: EndlessAnswer[]): PlayItem[] => {
    const idx = commit(answers);
    setBigToast({ no: idx + 1, n: answers.length });
    q.current.drop(hiddenNow());   // 이번 묶음에서 숨긴 문항은 다시 내지 않는다
    const nb = q.current.nextBundle();
    if (!nb.slots.length) {
      // 고른 범위를 풀다가 모두 숨김: 더 낼 문제가 없으니 요약으로
      toast('남은 문제가 없어요 — 고른 범위의 문제를 모두 숨겼어요');
      setBigToast(null);
      endedAt.current = Date.now();
      setPhase('summary');
      window.scrollTo(0, 0);
      return [];
    }
    setNotice(q.current.notice ? q.current.notice : null);
    q.current.notice = null;
    setBundle(nb); setCur([]);
    return nb.slots.map((s) => s.item);
  };
  useEffect(() => { if (!bigToast) return; const t = setTimeout(() => setBigToast(null), 2200); return () => clearTimeout(t); }, [bigToast]);
  useEffect(() => { q.current.notice = null; }, []);
  const onQuit = (answers: EndlessAnswer[]) => {
    if (answers.length) commit(answers);
    endedAt.current = Date.now();
    setPhase('summary');
    window.scrollTo(0, 0);
  };
  // 그만두면 지난 범위로 기억(과목 화면 '같은 범위로 다시')
  useEffect(() => {
    if (phase === 'summary' && stats.done) saveLast(subject, exam, { ...range, weak: range.weak, n: stats.done, at: Date.now() });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = `${subject} · 끝없이 풀기`;
  const unitsLine = (range.kinds.length ? kindsLine(range.kinds) + ' · ' : '') + [...range.units].sort(unitSort).join(' · ') + ' · ' + (range.weak ? '약한 것부터' : '그냥 섞기');

  if (phase === 'retry') {
    const list = [...stats.wrongs.values()].sort((a, b) => a.no - b.no).map((w) => w.item);
    return <Player key="retry" title={`${subject} · 이번에 틀린 문제`} subtitle={exam} items={list}
      session={{ kind: 'endless', subject, exam }} backLabel="끝없이 풀기 요약" onBack={() => setPhase('summary')} />;
  }
  if (phase === 'summary') return <EndlessSummaryView subject={subject} exam={exam} stats={stats} recs={recs} unitsLine={unitsLine}
    minutes={Math.max(1, Math.round((endedAt.current - startedAt.current) / 60_000))} back={back}
    onAgain={onAgain} onRetry={() => { setPhase('retry'); window.scrollTo(0, 0); }} />;

  // ── 풀이 중 ──
  const queue = q.current;
  const acc = pct(today.ok, today.done);
  const head = (i: number, revealed: boolean, ok: boolean) => {
    const slot = bundle.slots[i];
    const hot = stats.streak >= 10;
    const sk = revealed && !ok ? 'broke' : hot ? 'hot' : '';
    const bOk = cur.filter(Boolean).length;
    return <>
      <div class="estat-b">
        <div class={'stk ' + sk}><span class="k">연속 정답</span><span class="v">{stats.streak}{hot && <small>불붙음</small>}</span><span class="sub2">최고 {stats.best}</span></div>
        <div><span class="k">오늘</span><span class="v">{today.done}<small>문제</small></span><span class="sub2">맞음 {today.ok}</span></div>
        <div><span class="k">정답률</span><span class="v">{acc}<small>%</small></span><span class="sub2">이번 묶음 {bOk}/{cur.length}</span></div>
      </div>
      <div class="lapline"><span>한 바퀴</span><span class="bar"><i style={{ width: `${queue.lapSize ? Math.round(queue.lapDone / queue.lapSize * 100) : 0}%` }} /></span><span><b>{queue.lapDone}</b>/{queue.lapSize}</span></div>
      {slot.again != null && <div class="qhead"><span class="again-tag"><IcLoop />다시 나온 문제 · {slot.again}문제 전에 틀림</span></div>}
    </>;
  };
  const rem = queue.remaining(), remN = rem.new + rem.wrong + rem.peek + rem.guess + rem.ok;
  const mixW = (n: number) => `${remN ? (n / remN) * 100 : 0}%`;
  const mix = <>
    <div class="queue-mix" aria-hidden="true"><i class="u" style={{ width: mixW(rem.new) }} /><i class="w" style={{ width: mixW(rem.wrong) }} /><i class="k" style={{ width: mixW(rem.peek) }} /><i class="g" style={{ width: mixW(rem.guess) }} /><i class="o" style={{ width: mixW(rem.ok) }} /></div>
    <div class="queue-legend">
      <span style={{ '--c': 'var(--wait-ink)' }}>안 푼 {rem.new}</span><span style={{ '--c': 'var(--bad-band)' }}>틀린 {rem.wrong}</span>
      <span style={{ '--c': 'var(--peek-band)' }}>보고 맞힌 {rem.peek}</span>
      <span style={{ '--c': '#FFC86B' }}>찍은 {rem.guess}</span><span style={{ '--c': 'var(--sage)' }}>맞힌 {rem.ok}</span>
    </div>
  </>;
  const savedPts = recs.reduce((a, r) => a + (r.result ? r.result.scored + r.result.scoredCorrect : 0), 0);
  const recState = (r: BundleRec) => r.state === 'saving' ? '저장 중' : r.state === 'saved' ? '저장' : r.state === 'queued' ? '대기열' : '저장 안 됨';
  const shownRecs = recs.slice(-6), recBase = recs.length - shownRecs.length;
  const aside = <div class="side-card">
    <div class="rank-head">묶음 기록<span class="m">10문제씩 저장</span></div>
    <div class="bundles">
      {shownRecs.map((r, k) => <div class="row" key={recBase + k}><span>묶음 {recBase + k + 1}</span><span class="dots">{r.oks.map((x, j) => <i key={j} class={x ? '' : 'x'} />)}</span><span class="m">{r.oks.filter(Boolean).length}/{r.oks.length} {recState(r)}</span></div>)}
      <div class="row cur"><span>묶음 {recs.length + 1}</span><span class="dots">{bundle.slots.map((_, k) => <i key={k} class={k < cur.length ? (cur[k] ? '' : 'x') : 'e'} />)}</span><span class="m">{cur.length}/{bundle.slots.length}</span></div>
    </div>
    <div class="rank-sec"><div class="rank-head">이 범위에 남은 것</div>{mix}<p class="rank-note">{remN}문항이 이번 바퀴에 남았어요. 다 돌면 다시 섞어요.</p>
      {queue.weak && <p class="rank-note">약한 것부터: 안 푼 → 지난번 틀림 → <b class="peek-ink">보고 맞힘</b> → 찍어서 맞힘 → 맞힌 문제 순서로 나와요.</p>}</div>
    <div class="rank-sec"><div class="rank-head">열공 점수</div><p class="rank-note">묶음을 저장할 때마다 이번 주 열공 점수에 더해져요. 같은 문제는 하루 한 번만 세요. 보고 맞힌 문제는 문항 수만 세요. 지금까지 <b class="m">+{savedPts}</b></p></div>
    <p class="note" style={{ fontSize: 12, marginTop: 10 }}>단축키 <span class="m">O / X</span> · 보기 번호 · <span class="m">Enter</span> · <span class="m">Esc</span> 그만두기</p>
  </div>;
  const lastRec = recs[recs.length - 1];
  const footer = <p class={'saved-line' + (lastRec?.state === 'saving' ? ' saving' : '')}><span class="dot" />
    {recs.length ? `묶음 ${recs.length}까지 ${lastRec.state === 'saving' ? '저장 중' : lastRec.state === 'saved' ? '저장됨' : lastRec.state === 'queued' ? '대기열에 둠' : '저장 안 됨'}` : '아직 저장한 묶음 없음'} · 이번 묶음 {cur.length}/{bundle.slots.length}</p>;
  const banner = notice && <div class="banner ok lap-banner">
    <span>{notice.kind === 'allok'
      ? <><b>고른 범위 {notice.size}문항을 다 맞혔어요.</b> 이제부터는 기록과 상관없이 섞어서 내요.</>
      : <><b>고른 범위 {notice.size}문항을 한 바퀴 다 풀었어요.</b> 다시 섞어서 이어 갈게요.{queue.weak ? ' 이번 바퀴도 틀린 문제부터 나와요.' : ''}</>}</span>
    <button type="button" onClick={() => setNotice(null)}>닫기</button>
  </div>;
  const mode: EndlessMode = {
    head, aside, banner, footer, backLabel: label,
    tags: (i) => { const s = bundle.slots[i]; return { no: bundle.start + i + 1, why: s.again != null ? null : s.why ? CAT_LABEL[s.why as Cat] : null, peek: s.again == null && s.why === 'peek' }; },
    onReveal, onBundle, onQuit,
  };
  return <>
    <Player key="endless" title={label} subtitle={exam} items={first.current.slots.map((s) => s.item)}
      session={{ kind: 'endless', subject, exam }} backLabel={label} onBack={() => navigate(back)} endless={mode} />
    {bigToast && <div class="ptoast" role="status">묶음 {bigToast.no} 저장 · <b>{bigToast.n}문제</b> 기록했어요</div>}
  </>;
}

function EndlessSummaryView({ subject, exam, stats, recs, unitsLine, minutes, back, onAgain, onRetry }: {
  subject: string; exam: Exam; stats: Stats; recs: BundleRec[]; unitsLine: string; minutes: number; back: string;
  onAgain: () => void; onRetry: () => void;
}) {
  const { done, ok } = stats;
  const p = pct(ok, done);
  const wrongs = [...stats.wrongs.values()].sort((a, b) => a.no - b.no);
  const units = [...stats.units.entries()].sort((a, b) => unitSort(a[0], b[0]));
  const weakest = units.filter(([, x]) => x.n >= 3).map(([u, x]) => ({ u, r: x.ok / x.n })).sort((a, b) => a.r - b.r)[0];
  const grade = !done ? '아직 푼 문제가 없어요.' : p >= 90 ? '아주 잘 했어요.' + (weakest && weakest.r < 0.75 ? ` ${weakest.u}만 조금 더 보면 돼요.` : '')
    : p >= 70 ? '잘 했어요.' + (weakest && weakest.r < 0.75 ? ` ${weakest.u}이 아직 약해요.` : '') : p >= 50 ? '조금 더 복습이 필요해요.' : '개념을 다시 정리해 보세요.';
  const [pinned, setPinned] = useState<Set<string> | null>(null);
  useEffect(() => { api.pins(subject).then((x) => setPinned(new Set(x)), () => setPinned(new Set())); }, [subject]);
  const setPin = async (ids: string[], on: boolean) => {
    try {
      await api.setPins(subject, ids, on);
      setPinned((cur) => { const n = new Set(cur); ids.forEach((id) => on ? n.add(id) : n.delete(id)); return n; });
    } catch (e) { toast((e as Error).message, 'err'); }
  };
  const allPinned = !!pinned && wrongs.length > 0 && wrongs.every((w) => pinned.has(w.item.itemId));
  // 저장 상태
  const saving = recs.filter((r) => r.state === 'saving').length, queued = recs.filter((r) => r.state === 'queued').length, failed = recs.filter((r) => r.state === 'error');
  const lastN = recs.length && recs[recs.length - 1].oks.length < 10 ? recs[recs.length - 1].oks.length : 0;
  const pts = recs.reduce((a, r) => ({ n: a.n + (r.result?.scored ?? 0), c: a.c + (r.result?.scoredCorrect ?? 0) }), { n: 0, c: 0 });
  const againRef = useRef(onAgain); againRef.current = onAgain;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); againRef.current(); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  const rawText = (it: EndlessItem, raw: RawAnswer) => raw == null || raw === '' ? '(안 씀)' : it.type === 'numeric' ? numericText(it, raw) : it.type === 'ox' ? (raw ? 'O' : 'X') : it.type === 'choice' && typeof raw === 'number' && it.choices ? `${raw + 1}. ${it.choices[raw] ?? ''}` : String(raw);
  return (
    <div class="play esummary">
      <section class="pband rband"><div class="pband-in">
        <div class="pbar"><button class="back" onClick={() => navigate(back)}>← {subject} {exam}</button><span class="m">끝없이 풀기 · {minutes}분</span></div>
        <span class="title" style={{ marginTop: 6 }}>{subject} · {unitsLine}</span>
        <div class="rhero">
          <div class="rsum">
            <div class="qhead" style={{ marginTop: 12 }}><span class="big">{done}</span><span class="qmeta" style={{ fontSize: 16, paddingBottom: 6 }}>문제 · 정답률 {p}%</span></div>
            <p class="grade">{grade}</p>
            <div class="rcount"><span class="ok">맞음 <b>{ok}</b></span><span class="ng">틀림 <b>{done - ok}</b></span></div>
            <div class="stat3">
              <span>최고 연속 <b class="s">{stats.best}</b></span>
              <span>다시 나온 문제 <b>{stats.againN}</b>개 중 <b>{stats.againOk}</b>개 맞힘</span>
              <span>안 푼 문제 <b>{stats.newN}</b>개를 새로 풂</span>
            </div>
          </div>
          {units.length > 0 && <div class="uwrap">
            <div class="hd">장별 정답률 · 이번 풀이</div>
            <div class="ubars">{units.map(([u, x]) => { const r = pct(x.ok, x.n); return (
              <div key={u} class={'ubar' + (r < 75 ? ' lo' : '')}><span class="nm">{u}</span><span class="bar"><i style={{ width: r + '%' }} /></span><span class="n"><b>{r}%</b> · {x.ok}/{x.n}</span></div>); })}</div>
          </div>}
        </div>
      </div></section>
      <div class="page rpage">
        <aside class="rside">
          {done > 0 && <div class={'banner ' + (failed.length ? 'err' : queued ? 'warn' : saving ? 'info' : 'ok')}>
            {saving ? <>기록 저장 중… ({recs.length - saving}/{recs.length}묶음)</>
              : failed.length ? <>저장하지 못한 묶음이 있어요: {failed[0].error}</>
              : queued ? <>서버에 연결하지 못해 {queued}묶음을 대기열에 두었어요. 연결되면 자동으로 보냅니다.</>
              : <><b>{recs.length}묶음 {done}문제를 모두 저장했어요.</b>{lastN ? ` 마지막 ${lastN}문제도 그만둘 때 함께 저장했어요.` : ''}</>}
          </div>}
          {done > 0 && <div class="score-note">
            <span class="muted">이번 주 열공 점수에 더해짐</span>
            <div><span class="pt">+{pts.n + pts.c}</span> <span class="muted">문항 {pts.n} + 정답 {pts.c}</span></div>
            <span class="muted">{pts.n < done ? `오늘 이미 푼 ${done - pts.n}문제는 하루 한 번만 세서 빠졌어요. ` : ''}오답 분석 · 복습 일정에도 반영돼요. 리더보드 '푼 문제 수'는 처음 푼 문제만큼 늘어요.</span>
          </div>}
          <div class="panel result-actions">
            <button class="primary-btn split" onClick={onAgain}>같은 범위로 이어 풀기<span class="m">Enter →</span></button>
            {wrongs.length > 0 && <button class="primary-btn ghost" onClick={onRetry}>틀린 {wrongs.length}문제만 다시 풀기</button>}
            <button class="primary-btn ghost" onClick={() => navigate(back)}>과목 화면으로</button>
          </div>
        </aside>
        <div class="rmain">
          {wrongs.length > 0 ? <>
            <div class="wrong-head" style={{ paddingTop: 16 }}>
              <div class="sec">이번에 틀린 문제<span class="m">{wrongs.length}</span></div>
              <button type="button" class={'mark sm' + (allPinned ? ' on' : '')} disabled={!pinned} onClick={() => setPin(wrongs.map((w) => w.item.itemId), !allPinned)}><IcBook fill={allPinned} />{allPinned ? '모두 담음' : '모두 다시 풀 목록에 담기'}</button>
            </div>
            <div class="rows">
              {wrongs.map((w) => { const it = w.item, on = !!pinned?.has(it.itemId); return (
                <div key={it.itemId} class="ritem">
                  <div class="qline"><span class="n ng">{w.no}</span><span class="tx"><RichText text={it.question} />{w.times > 1 && <span class="again-tag">{w.times}번 틀림</span>}</span></div>
                  <div class="det">
                    <span class="meta">{it.unit} · <Meta it={it} /></span>
                    {it.type === 'choice' && it.choices && <span class="muted" style={{ fontSize: 13 }}>{symText(it.choices.map((c, k) => `${k + 1}. ${c}`).join('   '))}</span>}
                    {it.type === 'numeric' ? <><NumericTables q={it} light /><div class="num-res"><NumericResult q={it} raw={w.raw} /></div></> : <div class="ans-row">
                      <span class="ans ok"><span class="k">정답</span><b>{symText(answerText(it))}</b></span>
                      <span class="ans ng"><span class="k">내 답</span><b>{symText(rawText(it, w.raw))}</b></span>
                    </div>}
                    {it.explanation && <span class="ex"><RichText text={it.explanation} /></span>}
                    {it.source && <span class="source-line">출처 {it.source}</span>}
                    <div><button type="button" class={'mark sm' + (on ? ' on' : '')} disabled={!pinned} onClick={() => setPin([it.itemId], !on)}><IcBook fill={on} />{on ? '목록에 담음' : '다시 풀 목록에 담기'}</button></div>
                  </div>
                </div>); })}
            </div>
          </> : <p class="note" style={{ paddingTop: 16 }}>{done ? '이번에 틀린 문제가 없어요.' : '푼 문제가 없어요.'}</p>}
        </div>
      </div>
    </div>
  );
}
