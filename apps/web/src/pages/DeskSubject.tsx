// 데스크톱 과목(시험별) 화면: 위 띠의 분류 탭(일반 문제 · 모의고사 · 기출) + 문제 세트 카드 + 오른쪽 도구 칸
// 세트 배치: 왼쪽 장 목차(고르면 그 장만) + 유형 탭 + 장 → 주제별 카드 격자.
import { useEffect, useState } from 'preact/hooks';
import type { Manifest, SetSummary } from '@quiz/core';
import { hiddenSet } from '../state.ts';
import { navigate, qs, route } from '../lib/router.ts';
import { visibleSubjects, type NavPos } from '../lib/nav.ts';
import { lsGet, lsSet, unitOf, unitSort } from '../lib/util.ts';
import { loadSetStats, lowScore, setStats, solvedCount, statOf } from '../lib/setStats.ts';
import { RulesDownload } from '../components/RulesDownload.tsx';
import { essayOffText, essayOnly, essayStats, essayStatus, hasEssay } from '../lib/essay.ts';
import { live, useLive } from '../lib/live.ts';
import { BattleRoomsCard, SetFaces, StudyingPanel, hotSet } from '../components/Live.tsx';
import { progressList, progressOf } from '../lib/progress.ts';
import { GoingRec, ResumeCard, ReviewBox } from '../components/Resume.tsx';
import { EndlessCard } from '../components/Endless.tsx';
import { hiddenBySet, hiddenCount, loadHidden } from '../lib/hidden.ts';
import { Crumbs, KIND_LABEL, KIND_ORDER, PracticeRetry, ScopePanel, setKindLabel, useSubjectData } from './Explore.tsx';
import { symText } from '../components/SymText.tsx';

const TYPE_ORDER = ['OX', '객관식', '단답', '혼합', '서술형', '계산형'] as const;

/** 카드 제목: 장 · 유형 · 문항 수는 카드가 따로 보여 주므로 제목에서 뺀다 */
function cardTitle(s: SetSummary): string {
  let t = s.title;
  if (s.unit) t = t.replace(new RegExp('^\\s*' + s.unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*'), '');
  t = t.replace(/\s*(OX|O\/X|객관식|단답형?|주관식|서술형?|혼합)\s*\d+\s*문제/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return t || s.title;
}
const byTitle = (a: SetSummary, b: SetSummary) => a.title.localeCompare(b.title, 'ko', { numeric: true });

function SetCard({ s, scopeRev, showTopic = true }: { s: SetSummary; scopeRev?: number; showTopic?: boolean }) {
  const suspects = s.suspectCount ?? 0;
  const oldScope = scopeRev != null && s.scopeRev != null && s.scopeRev < scopeRev;
  const who = s.uploader ? s.uploader.nickname ?? s.uploader.username : null;
  const kind = setKindLabel(s);
  const st = statOf(s.path);
  const loaded = setStats.value != null;
  const going = progressOf(s.path);
  // 서술형만 있는 세트: 채점기가 꺼지면(PC 꺼짐 · 관리자가 멈춤) 카드를 흐리고 기록 줄 자리에 이유를 적는다(시안 A-3)
  const off = essayOnly(s) && essayStatus.value != null && !essayStatus.value.available;
  const es = hasEssay(s) ? essayStats.value?.get(s.path) : undefined;
  const hidN = hiddenBySet.value.get(s.path) ?? 0;
  const inner = <>
      <span class="top">
        <span class={'ty ty-' + TYPE_ORDER.indexOf(kind as typeof TYPE_ORDER[number])}>{kind}</span>
        <span class="n m">{s.questionCount}<small>문제</small>{hidN > 0 && <span class="hid-n" title="내 화면에서 숨긴 문제 수 (풀 때 빠져요)">숨김 {hidN}</span>}</span>
      </span>
      <span class="t">{cardTitle(s)}</span>
      {showTopic && s.topic && s.topic !== cardTitle(s) && <span class="d">{s.topic}</span>}
      {(who || oldScope || suspects > 0) && <span class="ft">
        {who && <span>{who}</span>}
        {oldScope && <span title={`범위 rev ${s.scopeRev} 기준 (현재 rev ${scopeRev})`}>이전 범위 rev {s.scopeRev}</span>}
        {suspects > 0 && <span class="warn">범위 밖 의심 {suspects}</span>}
      </span>}
  </>;
  if (off) return (
    <div class="setcard-off" title={essayOffText(essayStatus.value)}>
      <span class="off-tag"><span class={'dot ' + (essayStatus.value!.enabled ? 'red' : 'gray')} />{essayOffText(essayStatus.value, true)}</span>
      <div class="setcard off" aria-disabled="true">
        <div class="fade">{inner}</div>
        <span class="rec off-msg"><span class="dot gray" />{essayOffText(essayStatus.value)}</span>
      </div>
    </div>
  );
  return (
    <a class={'setcard' + (st || es ? ' solved' : '') + (hotSet(live.value, s.path) ? ' hot' : '')} href={'/q' + qs({ path: s.path })} title={s.title}>
      {inner}
      {hotSet(live.value, s.path) && <span class="rec live-rec"><SetFaces live={live.value} setPath={s.path} /></span>}
      {going ? <GoingRec p={going} /> : essayOnly(s) ? <span class="rec">
        {es
          ? <><span class="tag ok">{es.graded}/{s.questionCount} 채점</span><span class={lowScore(es.total, es.max) ? 'lo' : 'okc'}>서술형 <span class="m">{es.total}/{es.max}</span>점</span></>
          : <span class="tag wait">안 풀었음</span>}
      </span> : loaded && <span class="rec">
        {st
          ? <><span class="tag ok">{st.count}회</span><span class={lowScore(st.lastScore, st.lastTotal) ? 'lo' : 'okc'}>최근 <span class="m">{st.lastScore}/{st.lastTotal}</span></span></>
          : <span class="tag wait">안 풀었음</span>}
      </span>}
    </a>
  );
}

const unitsOf = (list: SetSummary[]) => [...new Set(list.map(unitOf))].sort(unitSort);
const byTopic = (a: SetSummary, b: SetSummary) => (a.topic || '\uffff').localeCompare(b.topic || '\uffff', 'ko', { numeric: true }) || byTitle(a, b);
const ALL = '\0전체';

function Grid({ sets, scopeRev }: { sets: SetSummary[]; scopeRev?: number }) {
  return <div class="cardgrid">{[...sets].sort(byTopic).map((s) => <SetCard key={s.path} s={s} scopeRev={scopeRev} />)}</div>;
}
function UnitHead({ u, sets }: { u: string; sets: SetSummary[] }) {
  const done = solvedCount(sets);
  return <div class="unithead"><span class="u m">{u}</span>
    <span class="c m">{sets.length}세트{setStats.value ? <> · <span class={done === sets.length && done ? 'okc' : ''}>{done}/{sets.length} 풀었음</span></> : null}</span></div>;
}

/** 왼쪽 장 목차(고른 장만 보기, 처음엔 마지막으로 연 장 → 최근에 푼 장 → 첫 장) + 유형 탭 + 카드 격자 */
function SetBrowser({ list, scopeRev, memKey }: { list: SetSummary[]; scopeRev?: number; memKey: string }) {
  const units = unitsOf(list);
  const ofUnit = (u: string) => list.filter((s) => unitOf(s) === u);
  const key = 'quizV2.unit:' + memKey;
  const recentUnit = () => {
    const m = setStats.value; if (!m) return null;
    let best: { u: string; at: number } | null = null;
    for (const s of list) { const st = m.get(s.path); if (st && (!best || st.lastAt > best.at)) best = { u: unitOf(s), at: st.lastAt }; }
    return best?.u ?? null;
  };
  const [pick, setPick] = useState<string | null>(() => lsGet<string | null>(key, null));
  const remembered = pick === ALL || (pick && units.includes(pick)) ? pick : null;
  const unit = remembered ?? recentUnit() ?? units[0];
  const choose = (u: string) => { setPick(u); lsSet(key, u); window.scrollTo({ top: 0 }); };
  const [ty, setTy] = useState<string | null>(null);
  const [todo, setTodo] = useState(false);
  const inUnit = unit === ALL ? list : ofUnit(unit);
  const types = TYPE_ORDER.filter((t) => inUnit.some((s) => setKindLabel(s) === t));
  const filt = (xs: SetSummary[]) => xs.filter((s) => (!ty || !types.includes(ty as typeof TYPE_ORDER[number]) || setKindLabel(s) === ty) && (!todo || !statOf(s.path)));
  const shown = filt(inUnit);
  const ui = units.indexOf(unit);
  const nextU = unit !== ALL && ui >= 0 && ui < units.length - 1 ? units[ui + 1] : null;
  const prevU = unit !== ALL && ui > 0 ? units[ui - 1] : null;
  return (
    <div class="lay-b">
      <nav class="toc" aria-label="장">
        {units.map((u) => {
          const xs = ofUnit(u), done = solvedCount(xs);
          return (
            <button key={u} type="button" class={unit === u ? 'on' : ''} aria-current={unit === u ? 'true' : undefined} onClick={() => choose(u)}>
              <span>{u}</span><span class={'m' + (setStats.value && done === xs.length ? ' okc' : '')}>{setStats.value ? `${done}/${xs.length}` : xs.length}</span>
            </button>
          );
        })}
        <button type="button" class={'all' + (unit === ALL ? ' on' : '')} onClick={() => choose(ALL)}><span>전체 보기</span><span class="m">{list.length}</span></button>
      </nav>
      <div>
        <div class="subtabs" role="tablist">
          <button type="button" class={!ty ? 'on' : ''} onClick={() => setTy(null)}>전체<span class="m">{inUnit.length}</span></button>
          {types.map((t) => (
            <button key={t} type="button" class={ty === t ? 'on' : ''} onClick={() => setTy(t)}>{t}<span class="m">{inUnit.filter((s) => setKindLabel(s) === t).length}</span></button>
          ))}
          {setStats.value && <label class="switch todo"><input type="checkbox" checked={todo} onChange={(e) => setTodo((e.target as HTMLInputElement).checked)} />안 푼 세트만</label>}
        </div>
        {unit === ALL
          ? unitsOf(shown).map((u) => {
            const xs = shown.filter((s) => unitOf(s) === u);
            return <section key={u} class="unitblock"><UnitHead u={u} sets={ofUnit(u)} /><Grid sets={xs} scopeRev={scopeRev} /></section>;
          })
          : <section class="unitblock"><UnitHead u={unit} sets={inUnit} />
            {shown.length ? <Grid sets={shown} scopeRev={scopeRev} /> : <p class="note">{todo ? '이 장은 다 풀었어요.' : '해당하는 세트가 없어요.'}</p>}
          </section>}
        {unit !== ALL && (prevU || nextU) && (
          <div class="unitnav">
            {prevU ? <button type="button" class="btn ghost" onClick={() => choose(prevU)}>← {prevU}</button> : <span />}
            {nextU && <button type="button" class="btn" onClick={() => choose(nextU)}>다음 장 · {nextU} →</button>}
          </div>
        )}
      </div>
    </div>
  );
}

export function DeskSubject({ m, pos }: { m: Manifest; pos: NavPos }) {
  const d = useSubjectData(m, pos);
  const { subject, exam, node, quizSets, vocab, review, practices, scope, ctx } = d;
  const subs = visibleSubjects(m, hiddenSet.value);
  const kinds = KIND_ORDER.filter((k) => quizSets.some((s) => s.kind === k));
  // 고른 분류 탭은 주소(?kind=)에 둔다 — 문제를 풀고 나오거나 뒤로 가도 보던 탭이 열린다
  const kindPick = route.value.query.get('kind');
  const setKind = (k: string) => navigate(location.pathname + qs({ ...Object.fromEntries(route.value.query), kind: k }), true);
  const kind = kindPick && kinds.includes(kindPick as typeof kinds[number]) ? kindPick : kinds[0];
  const list = quizSets.filter((s) => s.kind === kind);
  useEffect(() => { void loadSetStats(); void loadHidden(); }, []);
  const solved = solvedCount(quizSets);
  const hidN = hiddenCount(subject, exam);
  const latest = progressList.value?.find((p) => p.subject === subject && p.exam === exam);
  const lv = useLive();

  return <>
    <section class="phead deskhead subjhead">
      <div class="phead-in">
        <Crumbs pos={pos} subs={subs} />
        <h1>{subject}<span class="aside">{exam}</span></h1>
        <p class="lead"><span class="m">{quizSets.length}</span>세트 · <span class="m">{d.qTotal}</span>문제{d.termN ? <> · 용어 <span class="m">{d.termN}</span>개</> : ''}{setStats.value && quizSets.length > 0 ? <> · 푼 세트 <span class="m">{solved}/{quizSets.length}</span></> : null}</p>
        {kinds.length > 0 && (
          <nav class="tabs" aria-label="분류">
            {kinds.map((k) => (
              <a key={k} href="#" class={k === kind ? 'on' : ''} aria-current={k === kind ? 'true' : undefined}
                onClick={(e) => { e.preventDefault(); setKind(k); }}>
                {KIND_LABEL[k]}<span class="m">{quizSets.filter((s) => s.kind === k).length}</span>
              </a>
            ))}
          </nav>
        )}
      </div>
    </section>
    <div class="page deskhome desksubj">
      <div class="desk-main">
        {!node && <div class="banner warn">이 과목을 찾을 수 없습니다. <a href="/">처음으로</a></div>}
        {d.hidden && <div class="banner warn">숨긴 과목이에요. 홈 목록엔 안 보입니다. <a href="/settings">설정에서 표시</a></div>}
        {list.length > 0 && <SetBrowser key={kind} list={list} scopeRev={scope?.rev} memKey={`${subject}|${exam}|${kind}`} />}
        {!quizSets.length && <p class="note" style={{ paddingTop: 12 }}>아직 문제 세트가 없어요. <a href="/upload">업로드</a>로 올릴 수 있어요.</p>}
      </div>
      <aside class="desk-side">
        {latest && <ResumeCard p={latest} wide />}
        <ReviewBox subject={subject} exam={exam} due={review.data?.due ?? null} error={review.error} wide />
        {quizSets.length > 0 && <EndlessCard subject={subject} exam={exam} />}
        <StudyingPanel live={lv} m={m} subject={subject} exam={exam} />
        {quizSets.length > 0 && <BattleRoomsCard live={lv} subject={subject} exam={exam} />}
        <div class="panel side-card">
          <div class="sec">공부 도구</div>
          <a class="side-row" href={'/analysis' + ctx}><span>오답 분석</span><span class="m">→</span></a>
          <a class="side-row" href={'/vocab' + ctx}><span>단어 암기 테스트</span><span class="m">→</span></a>
          <a class="side-row" href={'/terms' + ctx}><span>용어 확인</span><span class="m">→</span></a>
          {hidN > 0 && <a class="side-row hidden-line" href={'/hidden' + ctx}><span>숨긴 문제</span><span class="m">{hidN}개 →</span></a>}
        </div>
        <div class="panel side-card">
          <div class="sec">연습 도구<span class="m">{practices ? practices.length : ''}</span></div>
          {practices === null && <p class="note">불러오는 중…</p>}
          {practices?.length === 0 && !d.practicesFailed && <p class="note">이 시험에는 연습 도구가 없어요.</p>}
          {practices?.map((p) => (
            <a key={p.id} class="side-row tool" href={'/practice' + qs({ subject, exam, id: p.id })}>
              <span class="tt"><span class="nm2">{symText(p.title)}</span><span class="dd">{symText(p.desc)}</span></span><span class="m">→</span>
            </a>
          ))}
          {d.practicesFailed && <PracticeRetry onRetry={d.retryPractices} />}
        </div>
        {scope && <ScopePanel scope={scope} suspectTotal={d.suspectTotal} />}
        {vocab.length > 0 && (
          <details class="panel side-card vocab-fold">
            <summary class="sec">용어집<span class="m">{vocab.length}개 · 용어 {vocab.reduce((a, s) => a + s.termCount, 0)}</span></summary>
            {vocab.map((s) => <div key={s.path} class="side-row"><span class="nm">{s.title}</span><span class="m">{s.termCount}</span></div>)}
          </details>
        )}
        {node && <RulesDownload subject={subject} exam={exam} />}
      </aside>
    </div>
  </>;
}
