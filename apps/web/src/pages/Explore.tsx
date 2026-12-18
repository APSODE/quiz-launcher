// 탐색 (홈): 학년 → 학기 → 시험 → 과목 (설계 10.4) + 과목(시험별) 화면
import { useEffect, useState } from 'preact/hooks';
import type { Exam, ExamScope, SetSummary, SubjectNode, Manifest, HomeSummary } from '@quiz/core';
import { DEFAULT_DIFFICULTY_MIX, DIFFICULTIES, EXAMS } from '@quiz/core';
import { manifest, manifestError, hiddenSet, loadManifest } from '../state.ts';
import { navigate, qs } from '../lib/router.ts';
import { autoSkip, crumbs, explorePath, nextLevel, visibleSubjects, type NavPos, findSubject, parseExplore, gradeLabel, semLabel, subjectHome } from '../lib/nav.ts';
import { lsGet, lsSet, unitOf, unitSort } from '../lib/util.ts';
import { Page, Spinner, ErrorBox, useAsync } from '../components/common.tsx';
import { api } from '../api.ts';
import { RulesDownload } from '../components/RulesDownload.tsx';
import { ensureLegacyLoaded, legacyLoadFailed, practicesFor, type PracticeModule } from '../legacy/runtime.ts';
import { DeskSubject } from './DeskSubject.tsx';
import { useLive } from '../lib/live.ts';
import { BattleRoomsCard, LiveInline, LiveLine, StudyingPanel, WeekPanel, WeekTopLine, nowIn } from '../components/Live.tsx';
import { loadSetStats, lowScore, setStats, solvedCount, statOf } from '../lib/setStats.ts';
import { loadProgressList, progressList, progressOf } from '../lib/progress.ts';
import { GoingMeta, GoingMeter, ResumeCard, ReviewBox, Unfinished } from '../components/Resume.tsx';
import { EndlessButton } from '../components/Endless.tsx';
import { essayOffText, essayOnly, essayStats, essayStatus, hasEssay, loadEssayStats, watchEssayStatus } from '../lib/essay.ts';
import { hiddenBySet, hiddenCount, loadHidden } from '../lib/hidden.ts';
import { symText } from '../components/SymText.tsx';

const LAST_KEY = 'quizV2.lastSubject';
interface LastLoc { path: string; label: string }

export function Crumbs({ pos, subs }: { pos: NavPos; subs: SubjectNode[] }) {
  const list = crumbs(pos);
  return (
    <nav class="crumbs">
      {list.map((c, i) => {
        const lastOne = i === list.length - 1;
        const skips = !lastOne && i > 0 && JSON.stringify(autoSkip(subs, c.pos).pos) !== JSON.stringify(c.pos);
        return (
          <span key={i} style={{ display: 'contents' }}>
            {i > 0 && <span class="sep">›</span>}
            {lastOne ? <span class="cur">{c.label}</span> : skips ? <span class="skip" title="선택지가 하나뿐이라 건너뛴 단계">{c.label}</span> : <a href={explorePath(c.pos)}>{c.label}</a>}
          </span>
        );
      })}
    </nav>
  );
}

export function Explore({ pos }: { pos: NavPos }) {
  const m = manifest.value;
  useEffect(() => { void loadManifest(); void loadProgressList(); }, [JSON.stringify(pos)]);
  if (!m) return manifestError.value ? <Page><ErrorBox error={manifestError.value} onRetry={() => loadManifest(true)} /></Page> : <Spinner />;
  if (pos.subject && pos.exam) return <Subject m={m} pos={pos} />;
  return <ExploreHome m={m} pos={pos} />;
}

/** 넓은 화면(861px 이상)인가 */
export function useWide(): boolean {
  const q = '(min-width: 861px)';
  const [wide, setWide] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q), f = () => setWide(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return wide;
}

/** 데스크톱은 한 화면 대시보드(학기 · 시험 탭 + 과목 표), 모바일은 단계별 줄 목록 */
function ExploreHome({ m, pos }: { m: Manifest; pos: NavPos }) {
  return useWide() ? <DeskHome m={m} pos={pos} /> : <ExploreLevels m={m} pos={pos} />;
}

// ───────── 데스크톱 홈 (B안) ─────────
interface Term_ { grade: number | null; semester?: 1 | 2 }
const termKey = (t: Term_) => `${t.grade}-${t.semester ?? ''}`;
const termLabel = (t: Term_) => t.grade == null ? gradeLabel(null) : `${gradeLabel(t.grade)} ${semLabel(t.semester!)}`;
const inTerm = (s: SubjectNode, t: Term_) => s.grade === t.grade && (t.grade == null || s.semester === t.semester);

function lastPos(): NavPos | null {
  const last = lsGet<LastLoc | null>(LAST_KEY, null);
  if (!last) return null;
  try { return parseExplore(last.path.split('/').filter(Boolean).map(decodeURIComponent)); } catch { return null; }
}

/** 홈에 보일 풀다 만 세트(숨긴 과목 빼고, 최근 순) */
const homeProgress = () => (progressList.value ?? []).filter((p) => !hiddenSet.value.has(p.subject));

/** "오늘" · "어제" · "N일 전" · "MM.DD" */
function ago(t: number): string {
  const day = (x: number) => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const n = Math.round((day(Date.now()) - day(t)) / 86400000);
  if (n <= 0) return '오늘';
  if (n === 1) return '어제';
  if (n < 7) return `${n}일 전`;
  const d = new Date(t);
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function DeskHome({ m, pos }: { m: Manifest; pos: NavPos }) {
  const subs = visibleSubjects(m, hiddenSet.value);
  const home = useAsync(() => api.home(), []);
  const lv = useLive();
  useEffect(() => { void loadSetStats(); }, []);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => { if (!(e.target as Element).closest?.('.term-pick')) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('click', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  }, [menu]);

  // 학기 목록 (최신 먼저, 미분류는 맨 뒤)
  const terms: Term_[] = [];
  for (const s of subs) {
    const t: Term_ = { grade: s.grade, semester: s.grade == null ? undefined : (s.semester ?? undefined) };
    if (t.grade != null && !t.semester) continue;
    if (!terms.some((x) => termKey(x) === termKey(t))) terms.push(t);
  }
  terms.sort((a, b) => a.grade == null ? 1 : b.grade == null ? -1 : b.grade - a.grade || (b.semester ?? 0) - (a.semester ?? 0));
  const last = lastPos();
  const lastInfo = lsGet<LastLoc | null>(LAST_KEY, null);
  const pick = (p: NavPos | null | undefined) => p && p.grade !== undefined ? terms.find((t) => t.grade === p.grade && (p.grade == null || !p.semester || t.semester === p.semester)) : undefined;
  const term = pick(pos) ?? pick(last) ?? terms[0];

  if (!term) {
    return <Page title="문제 실행기">
      <div class="banner">보이는 과목이 없습니다. {m.subjects.length ? <><a href="/settings">설정</a>에서 숨긴 과목을 다시 표시할 수 있어요.</> : '아직 콘텐츠가 없습니다.'}</div>
    </Page>;
  }
  const termSubs = subs.filter((s) => inTerm(s, term));
  const exams = EXAMS.filter((e) => termSubs.some((s) => s.exams.includes(e)));
  // 기본 시험: 주소 → 마지막으로 본 시험 → 문제 세트가 있는 가장 늦은 시험
  const hasSets = (e: Exam) => m.sets.some((x) => x.exam === e && x.kind !== '단어집' && x.questionCount > 0 && termSubs.some((n) => n.subject === x.subject));
  const exam: Exam = pos.exam && exams.includes(pos.exam) ? pos.exam
    : last?.exam && exams.includes(last.exam) && pick(last) === term ? last.exam
    : [...exams].reverse().find(hasSets) ?? exams[exams.length - 1];
  const list = termSubs.filter((s) => s.exams.includes(exam)).sort((a, b) => a.subject.localeCompare(b.subject, 'ko'));
  const tPos: NavPos = { grade: term.grade, semester: term.semester };

  const going = homeProgress();
  const h = home.data;
  const dueOf = (subject: string) => h?.due.find((x) => x.subject === subject && x.exam === exam)?.due ?? 0;
  const lastOf = (subject: string) => h?.last.find((x) => x.subject === subject && x.exam === exam)?.at;
  const dueList = list.map((s) => ({ s, n: dueOf(s.subject) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const dueTotal = dueList.reduce((a, x) => a + x.n, 0);
  const recentLink = (r: HomeSummary['recent'][number]) => r.kind === 'set' && r.setPath && r.title ? '/q' + qs({ path: r.setPath }) : subjectHome(m, r.subject, r.exam);

  return <>
    <section class="phead deskhead">
      <div class="phead-in">
        <span class="term m">{termLabel(term)}</span>
        <nav class="tabs" aria-label="시험">
          {exams.map((e) => (
            <a key={e} href={explorePath({ ...tPos, exam: e })} class={e === exam ? 'on' : ''} aria-current={e === exam ? 'page' : undefined}>
              {e}<span class="m">{termSubs.filter((s) => s.exams.includes(e)).length}</span>
            </a>
          ))}
          {terms.length > 1 && (
            <span class="term-pick">
              <button type="button" aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu(!menu)}>다른 학기 <span aria-hidden="true">▾</span></button>
              {menu && (
                <div class="term-menu" role="menu">
                  {terms.map((t) => (
                    <a key={termKey(t)} role="menuitem" href={explorePath({ grade: t.grade, semester: t.semester })} class={termKey(t) === termKey(term) ? 'on' : ''}>
                      <span>{termLabel(t)}</span><span class="m">{subs.filter((s) => inTerm(s, t)).length}</span>
                    </a>
                  ))}
                </div>
              )}
            </span>
          )}
        </nav>
      </div>
    </section>
    <div class="page deskhome">
      <div class="desk-main">
        <div class="sec">과목<span class="m">{list.length}</span></div>
        <div class="subjcards">
          {list.map((node) => {
            const sets = m.sets.filter((x) => x.subject === node.subject && x.exam === exam);
            const qsets = sets.filter((x) => x.kind !== '단어집');
            const qn = qsets.reduce((a, x) => a + x.questionCount, 0);
            const tn = sets.reduce((a, x) => a + x.termCount, 0);
            const href = explorePath({ ...tPos, exam, subject: node.subject });
            const due = dueOf(node.subject), at = lastOf(node.subject);
            const done = solvedCount(qsets), pct = qsets.length ? Math.round(done / qsets.length * 100) : 0;
            return (
              <div key={node.subject} class="subjcard">
                <a class="cover" href={href} aria-label={`${node.subject} 열기`} />
                <div class="hd"><span class="nm">{node.subject}</span>
                  {due > 0 && <a class="tag ok" href={'/review' + qs({ subject: node.subject, exam })}>복습 {due}</a>}</div>
                <div class="nums"><span><b class="m">{qsets.length}</b>세트</span><span><b class="m">{qn}</b>문제</span><span><b class="m">{tn || 0}</b>용어</span></div>
                <LiveLine live={lv} subject={node.subject} exam={exam} />
                <div class="ft">
                  <div class="meter"><i style={{ width: pct + '%' }} /></div>
                  <div class="meta"><span>푼 세트 <span class="m">{setStats.value ? `${done}/${qsets.length}` : '…'}</span></span><span>{at ? ago(at) : '아직 안 풀었음'}</span></div>
                </div>
              </div>
            );
          })}
        </div>
        {!list.length && <p class="note">이 학기 {exam}에는 보이는 과목이 없어요.</p>}
        {hiddenSet.value.size > 0 && <p class="note" style={{ padding: '4px 4px 0' }}>숨긴 과목 {hiddenSet.value.size}개는 여기 안 보여요. <a href="/settings">설정</a>에서 다시 표시할 수 있어요.</p>}
      </div>
      <aside class="desk-side">
        {going[0] ? <ResumeCard p={going[0]} wide /> : lastInfo && (
          <a class="resume" href={lastInfo.path}>
            <span class="k">이어서</span>
            <span class="v">{findSubject(m, last?.subject ?? '')?.subject ?? lastInfo.label}</span>
            {last?.exam && <span class="k">{last.grade == null ? '미분류' : `${last.grade}학년 ${last.semester}학기`} · {last.exam}</span>}
          </a>
        )}
        <Unfinished list={going.slice(1)} wide />
        <WeekPanel live={lv} />
        <div class="panel side-card">
          <div class="sec">오늘의 복습<span class="m">{h ? `${dueTotal}문항` : ''}</span></div>
          {home.error && <p class="err-text">복습 정보를 불러오지 못했습니다.</p>}
          {h && !dueList.length && <p class="note">지금 복습할 문항이 없어요.</p>}
          {dueList.map(({ s, n }) => (
            <a key={s.subject} class="side-row" href={'/review' + qs({ subject: s.subject, exam })}><span>{s.subject}</span><span class="m ok-ink">{n}</span></a>
          ))}
        </div>
        <div class="panel side-card">
          <div class="sec">최근 기록</div>
          {h && !h.recent.length && <p class="note">아직 푼 기록이 없어요.</p>}
          {h?.recent.map((r, i) => (
            <a key={i} class="side-row" href={recentLink(r)}>
              <span class="nm">{r.subject} · {r.kind === 'review' ? '복습' : r.kind === 'endless' ? '끝없이 풀기' : (r.title?.startsWith(r.subject) ? r.title.slice(r.subject.length).trim() : r.title) || '골라 풀기'}</span>
              <span class={'m' + (r.total && r.score / r.total < 0.5 ? ' bad' : '')}>{r.score}/{r.total}</span>
            </a>
          ))}
        </div>
      </aside>
    </div>
  </>;
}

function ExploreLevels({ m, pos }: { m: Manifest; pos: NavPos }) {
  const subs = visibleSubjects(m, hiddenSet.value);
  const { pos: target } = autoSkip(subs, pos);
  const changed = JSON.stringify(target) !== JSON.stringify(pos);
  useEffect(() => { if (changed) navigate(explorePath(target), true); }, [changed, JSON.stringify(target)]);
  useEffect(() => { void loadSetStats(); }, []);
  const live = useLive();
  if (changed) return <Spinner />;
  const lv = nextLevel(subs, pos);
  const last = lsGet<LastLoc | null>(LAST_KEY, null);
  const going = homeProgress();
  const heading = !lv ? '' : lv.kind === 'grade' ? '학년을 고르세요' : lv.kind === 'semester' ? '학기를 고르세요' : lv.kind === 'exam' ? '시험을 고르세요' : '과목을 고르세요';
  return (
    <Page crumbs={<Crumbs pos={pos} subs={subs} />} title={lv && lv.options.length > 0 ? heading : '문제 실행기'}
      lead={lv && lv.options.length > 0 ? '선택지가 하나뿐인 단계는 자동으로 건너뜁니다. 회색은 건너뛴 단계.' : undefined}>
      <WeekTopLine live={live} />
      {going[0] ? <ResumeCard p={going[0]} wide={false} /> : last && <a class="bigbtn" href={last.path}><span><span class="k">이어서</span><span class="v">{last.label}</span></span><span class="arr">→</span></a>}
      <Unfinished list={going.slice(1)} wide={false} />
      {!subs.length && <div class="banner">보이는 과목이 없습니다. {m.subjects.length ? <><a href="/settings">설정</a>에서 숨긴 과목을 다시 표시할 수 있어요.</> : '아직 콘텐츠가 없습니다.'}</div>}
      {lv && lv.options.length > 0 && <>
        <div class="sec">{lv.kind === 'grade' ? '학년' : lv.kind === 'semester' ? '학기' : lv.kind === 'exam' ? '시험' : '과목'}<span class="m">{lv.options.length}</span></div>
        <div class="rows">
          {lv.options.map((o) => {
            const sets = o.node ? m.sets.filter((s) => s.subject === o.node!.subject && s.exam === pos.exam && s.kind !== '단어집') : [];
            const qn = sets.reduce((a, s) => a + s.questionCount, 0);
            const tn = o.node ? m.sets.filter((s) => s.subject === o.node!.subject && s.exam === pos.exam).reduce((a, s) => a + s.termCount, 0) : 0;
            return (
              <a key={o.label} class="rowlink" href={explorePath(o.pos)}>
                <div><span class="t lg">{o.label}</span><span class="meta">{o.node
                  ? <><span class="m">{sets.length}</span>세트 · <span class="m">{qn}</span>문제{tn ? <> · 용어 <span class="m">{tn}</span>개</> : ''}{setStats.value && sets.length ? <> · <span class={solvedCount(sets) === sets.length ? 'okc' : ''}>푼 세트 <span class="m">{solvedCount(sets)}/{sets.length}</span></span></> : null}{pos.exam && <LiveInline n={nowIn(live, o.node.subject, pos.exam).length} />}</>
                  : <>과목 <span class="m">{o.count}</span>개</>}</span></div>
                <span class="arr">→</span>
              </a>
            );
          })}
        </div>
        {hiddenSet.value.size > 0 && <p class="note" style={{ padding: '10px 4px 0' }}>숨긴 과목 {hiddenSet.value.size}개는 여기 안 보여요. <a href="/settings">설정</a>에서 다시 표시할 수 있어요.</p>}
      </>}
      {lv && lv.options.length === 0 && subs.length > 0 && <div class="banner warn">이 위치에는 보이는 과목이 없습니다. <a href="/">처음으로</a></div>}
    </Page>
  );
}

export function setKindLabel(s: SetSummary): string {
  const t = s.typeCounts, kinds = (['ox', 'choice', 'short', 'essay', 'numeric'] as const).filter((k) => (t[k] ?? 0) > 0);
  if (kinds.length > 1) return '혼합';
  return kinds[0] === 'ox' ? 'OX' : kinds[0] === 'choice' ? '객관식' : kinds[0] === 'essay' ? '서술형' : kinds[0] === 'numeric' ? '계산형' : '단답';
}

function SetRow({ s, scopeRev, live }: { s: SetSummary; scopeRev?: number; live: ReturnType<typeof useLive> }) {
  const suspects = s.suspectCount ?? 0;
  const oldScope = scopeRev != null && s.scopeRev != null && s.scopeRev < scopeRev;
  const who = s.uploader ? s.uploader.nickname ?? s.uploader.username : null;
  const st = statOf(s.path);
  const going = progressOf(s.path);
  const off = essayOnly(s) && essayStatus.value != null && !essayStatus.value.available;
  const es = hasEssay(s) ? essayStats.value?.get(s.path) : undefined;
  const hidN = hiddenBySet.value.get(s.path) ?? 0;
  if (off) return (
    <div class="rowlink row-off" aria-disabled="true" title={essayOffText(essayStatus.value)}>
      <div>
        <span class="t fade">{s.title}</span>
        <span class="meta"><span class="off-tag"><span class={'dot ' + (essayStatus.value!.enabled ? 'red' : 'gray')} />{essayOffText(essayStatus.value, true)}</span> {essayOffText(essayStatus.value)}</span>
      </div>
    </div>
  );
  return (
    <a class="rowlink" href={'/q' + qs({ path: s.path })}>
      <div>
        <span class="t">{s.title}</span>
        {s.topic && <span class="d">{s.topic}</span>}
        <span class="meta">
          {setKindLabel(s)} · <span class="m">{s.questionCount}</span>문제{hidN > 0 && <span class="hid-n" title="내 화면에서 숨긴 문제 수 (풀 때 빠져요)">숨김 {hidN}</span>}{who ? ` · 올린 사람 ${who}` : ''}
          {oldScope && <span title={`이 세트는 범위 rev ${s.scopeRev} 기준으로 출제됐습니다 (현재 rev ${scopeRev})`}> · 이전 범위 기준(rev {s.scopeRev})</span>}
          {suspects > 0 && <span class="warn"> · 범위 밖 의심 {suspects}</span>}
          {going ? <GoingMeta p={going} /> : essayOnly(s) ? (es ? <> · <b class="okc">{es.graded}/{s.questionCount} 채점</b> · <span class={lowScore(es.total, es.max) ? 'lo' : 'okc'}>서술형 <span class="m">{es.total}/{es.max}</span>점</span></> : <> · <span class="faint">안 풀었음</span></>)
          : setStats.value && (st
            ? <> · <b class="okc">{st.count}회</b> · <span class={lowScore(st.lastScore, st.lastTotal) ? 'lo' : 'okc'}>최근 <span class="m">{st.lastScore}/{st.lastTotal}</span></span></>
            : <> · <span class="faint">안 풀었음</span></>)}
          <LiveInline n={live?.now.filter((p) => p.setPath === s.path).length ?? 0} text="푸는 중" />
        </span>
        {going && <GoingMeter p={going} />}
      </div>
      <span class="arr">→</span>
    </a>
  );
}

/** 연습 메뉴 파일 일부를 못 받았을 때 (서버가 느리거나 끊김) */
export function PracticeRetry({ onRetry }: { onRetry: () => void }) {
  return <p class="note warn" style={{ padding: '10px 0' }}>연습 메뉴 일부를 불러오지 못했어요. <button type="button" class="linkbtn" onClick={onRetry}>다시 시도</button></p>;
}

export const KIND_ORDER = ['개념익히기', '일반문제', '모의고사', '기출'] as const;
export const KIND_LABEL: Record<typeof KIND_ORDER[number], string> = { 개념익히기: '개념 익히기', 일반문제: '일반 문제', 모의고사: '모의고사', 기출: '기출' };

/** 이번 시험 범위 (과목목록 scope) — 접어 두는 패널 */
export function ScopePanel({ scope, suspectTotal }: { scope: ExamScope; suspectTotal: number }) {
  const mix = { ...DEFAULT_DIFFICULTY_MIX, ...(scope.difficultyMix || {}) };
  return (
    <details class="panel" style={{ marginTop: 10 }}>
      <summary class="scope-head">
        <span>이번 시험 범위{suspectTotal > 0 && <span class="warn" style={{ fontWeight: 700, fontSize: 13 }}> · 범위 밖 의심 {suspectTotal}</span>}</span>
        <span class="m">rev {scope.rev}{scope.updatedAt ? ` · ${scope.updatedAt}` : ''} · 펼치기</span>
      </summary>
      <div class="scope-body">
        {scope.units.length > 0 && <div><span class="lab">단원</span><span class="m" style={{ fontWeight: 600 }}>{scope.units.join(' · ')}</span></div>}
        {scope.include.length > 0 && <div><span class="lab">포함</span><ul>{scope.include.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        {scope.exclude.length > 0 && <div><span class="lab">제외</span><ul>{scope.exclude.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        {scope.avoid?.length ? <div><span class="lab">내지 말 것 (이 시험)</span><ul>{scope.avoid.map((x, i) => <li key={i}>{x}</li>)}</ul></div> : null}
        {scope.trend && <div><span class="lab">출제 경향</span>{scope.trend}</div>}
        <div><span class="lab">난이도 비율</span><span class="m">{DIFFICULTIES.map((d) => `${d} ${mix[d] ?? 0}`).join(' : ')}</span></div>
        {scope.note && <div class="muted" style={{ fontSize: 13 }}>메모 — {scope.note}</div>}
        {suspectTotal > 0 && <div class="warn"><b>범위 밖 의심 {suspectTotal}문항</b> — 아래 세트 줄의 주황 표시를 확인하세요.</div>}
      </div>
    </details>
  );
}

/** 과목(시험별) 화면이 쓰는 데이터 — 모바일 · 데스크톱 공통 */
export function useSubjectData(m: Manifest, pos: NavPos) {
  const subject = pos.subject!, exam = pos.exam as Exam;
  const node = findSubject(m, subject);
  const sets = m.sets.filter((s) => s.subject === subject && s.exam === exam);
  const quizSets = sets.filter((s) => s.kind !== '단어집' && s.questionCount > 0);
  const vocab = sets.filter((s) => s.kind === '단어집');
  const label = `${node?.grade == null ? '미분류' : `${node.grade}학년 ${node.semester}학기`} ${exam} ${subject}`;
  useEffect(() => { if (node) lsSet(LAST_KEY, { path: explorePath(pos), label } satisfies LastLoc); }, [subject, exam]);
  const review = useAsync(() => api.reviewSummary(subject, exam), [subject, exam]);
  // 서술형 세트가 있으면 채점기 상태를 30초마다 확인(꺼지면 카드가 흐려지고, 켜지면 저절로 돌아옴) · 내 서술형 점수
  const anyEssay = quizSets.some(hasEssay);
  useEffect(() => { if (!anyEssay) return; loadEssayStats(); return watchEssayStatus(); }, [anyEssay, subject, exam]);
  const [practices, setPractices] = useState<PracticeModule[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let alive = true;
    ensureLegacyLoaded(m).then(
      () => { if (alive) { setPractices(practicesFor(subject, exam)); setFailed(legacyLoadFailed()); } },
      () => { if (alive) { setPractices([]); setFailed(true); } });
    return () => { alive = false; };
  }, [subject, exam, m.contentVersion, tries]);
  return {
    subject, exam, node, sets, quizSets, vocab, review, practices, practicesFailed: failed,
    retryPractices: () => { setPractices(null); setTries((n) => n + 1); },
    hidden: hiddenSet.value.has(subject),
    termN: sets.reduce((a, s) => a + s.termCount, 0),
    qTotal: quizSets.reduce((a, s) => a + s.questionCount, 0),
    scope: node?.scope?.[exam],
    suspectTotal: quizSets.reduce((a, s) => a + (s.suspectCount ?? 0), 0),
    ctx: qs({ subject, exam }),
  };
}

function Subject({ m, pos }: { m: Manifest; pos: NavPos }) {
  return useWide() ? <DeskSubject m={m} pos={pos} /> : <MobileSubject m={m} pos={pos} />;
}

function MobileSubject({ m, pos }: { m: Manifest; pos: NavPos }) {
  const d = useSubjectData(m, pos);
  useEffect(() => { void loadSetStats(); void loadHidden(); }, []);
  const live = useLive();
  const { subject, exam, node, hidden, sets, quizSets, termN, review, practices, scope, suspectTotal, ctx } = d;
  const subs = visibleSubjects(m, hiddenSet.value);
  const qTotal = quizSets.reduce((a, s) => a + s.questionCount, 0);
  const latest = progressList.value?.find((p) => p.subject === subject && p.exam === exam);
  return (
    <Page crumbs={<Crumbs pos={pos} subs={subs} />} title={<>{subject}<span class="aside">{exam}</span></>}
      lead={<><span class="m">{quizSets.length}</span>세트 · <span class="m">{qTotal}</span>문제{termN ? <> · 용어 <span class="m">{termN}</span>개</> : ''}{setStats.value && quizSets.length ? <> · 푼 세트 <span class="m">{solvedCount(quizSets)}/{quizSets.length}</span></> : null}</>}>
      {!node && <div class="banner warn">이 과목을 찾을 수 없습니다. <a href="/">처음으로</a></div>}
      {hidden && <div class="banner warn">숨긴 과목이에요. 홈 목록엔 안 보입니다. <a href="/settings">설정에서 표시</a></div>}

      {latest && <ResumeCard p={latest} wide={false} />}
      <ReviewBox subject={subject} exam={exam} due={review.data?.due ?? null} error={review.error} wide={false} />
      {quizSets.length > 0 && <EndlessButton subject={subject} exam={exam} />}
      <StudyingPanel live={live} m={m} subject={subject} exam={exam} fold />
      {quizSets.length > 0 && <BattleRoomsCard live={live} subject={subject} exam={exam} />}
      <div class="rows">
        <a class="rowlink" href={'/analysis' + ctx}><div><span class="t">오답 분석</span><span class="d">장별 · 범위별 오답률, 자주 틀린 문제, 다시 풀 목록</span></div><span class="arr">→</span></a>
        <a class="rowlink" href={'/vocab' + ctx}><div><span class="t">단어 암기 테스트</span><span class="d">용어집으로 객관식 · 주관식 · 나열하기</span></div><span class="arr">→</span></a>
        <a class="rowlink" href={'/terms' + ctx}><div><span class="t">용어 확인</span><span class="d">이 시험 용어집에 있는 말인지 확인</span></div><span class="arr">→</span></a>
        {hiddenCount(subject, exam) > 0 && <a class="rowlink hidden-line" href={'/hidden' + ctx}><div><span class="t">숨긴 문제 {hiddenCount(subject, exam)}개</span><span class="d">내 화면에서만 뺀 문제 · 되돌리기</span></div><span class="arr">→</span></a>}
        {practices?.map((p) => (
          <a key={p.id} class="rowlink" href={'/practice' + qs({ subject, exam, id: p.id })}><div><span class="t">{p.title}</span><span class="d">연습 메뉴 · {symText(p.desc)}</span></div><span class="arr">→</span></a>
        ))}
        {d.practicesFailed && <PracticeRetry onRetry={d.retryPractices} />}
      </div>

      {scope && <ScopePanel scope={scope} suspectTotal={suspectTotal} />}
      {node && <RulesDownload subject={subject} exam={exam} />}

      {KIND_ORDER.map((kind) => {
        const list = quizSets.filter((s) => s.kind === kind);
        if (!list.length) return null;
        const units = [...new Set(list.map(unitOf))].sort(unitSort);
        const showUnits = !(units.length === 1 && units[0] === '기타');
        return (
          <section key={kind}>
            <div class="sec" style={{ marginTop: 8 }}>{KIND_LABEL[kind]}<span class="m">{list.length}세트</span></div>
            {units.map((u) => (
              <div key={u}>
                {showUnits && <span class="unit-label">{u}</span>}
                <div class="rows">
                  {list.filter((s) => unitOf(s) === u).sort((a, b) => a.title.localeCompare(b.title, 'ko', { numeric: true })).map((s) => <SetRow key={s.path} s={s} scopeRev={scope?.rev} live={live} />)}
                </div>
              </div>
            ))}
          </section>
        );
      })}
      {!quizSets.length && <p class="note" style={{ paddingTop: 12 }}>아직 문제 세트가 없어요. <a href="/upload">업로드</a>로 올릴 수 있어요.</p>}
      {sets.some((s) => s.kind === '단어집') && <>
        <div class="sec">용어집<span class="m">{sets.filter((s) => s.kind === '단어집').length}</span></div>
        <div class="rows">
          {sets.filter((s) => s.kind === '단어집').map((s) => (
            <div key={s.path} class="rowlink" style={{ cursor: 'default' }}><div><span>{s.title} <span class="m muted">· 용어 {s.termCount}개{s.uploader ? ` · 올린 사람 ${s.uploader.nickname ?? s.uploader.username}` : ''}</span></span></div><span /></div>
          ))}
        </div>
      </>}
    </Page>
  );
}
