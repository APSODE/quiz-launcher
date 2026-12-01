// 탐색 (홈): 학년 → 학기 → 시험 → 과목 (설계 10.4) + 과목(시험별) 화면
import { useEffect, useState } from 'preact/hooks';
import type { Exam, ExamScope, SetSummary, SubjectNode, Manifest } from '@quiz/core';
import { DEFAULT_DIFFICULTY_MIX, DIFFICULTIES } from '@quiz/core';
import { manifest, manifestError, hiddenSet, loadManifest } from '../state.ts';
import { navigate, qs } from '../lib/router.ts';
import { autoSkip, crumbs, explorePath, nextLevel, visibleSubjects, type NavPos, findSubject } from '../lib/nav.ts';
import { lsGet, lsSet, unitSort } from '../lib/util.ts';
import { Page, Spinner, ErrorBox, useAsync } from '../components/common.tsx';
import { api } from '../api.ts';
import { RulesDownload } from '../components/RulesDownload.tsx';
import { ensureLegacyLoaded, practicesFor, type PracticeModule } from '../legacy/runtime.ts';

const LAST_KEY = 'quizV2.lastSubject';
interface LastLoc { path: string; label: string }

function Crumbs({ pos, subs }: { pos: NavPos; subs: SubjectNode[] }) {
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
  useEffect(() => { void loadManifest(); }, [JSON.stringify(pos)]);
  if (!m) return manifestError.value ? <Page><ErrorBox error={manifestError.value} onRetry={() => loadManifest(true)} /></Page> : <Spinner />;
  if (pos.subject && pos.exam) return <Subject m={m} pos={pos} />;
  return <ExploreLevels m={m} pos={pos} />;
}

function ExploreLevels({ m, pos }: { m: Manifest; pos: NavPos }) {
  const subs = visibleSubjects(m, hiddenSet.value);
  const { pos: target } = autoSkip(subs, pos);
  const changed = JSON.stringify(target) !== JSON.stringify(pos);
  useEffect(() => { if (changed) navigate(explorePath(target), true); }, [changed, JSON.stringify(target)]);
  if (changed) return <Spinner />;
  const lv = nextLevel(subs, pos);
  const last = lsGet<LastLoc | null>(LAST_KEY, null);
  const heading = !lv ? '' : lv.kind === 'grade' ? '학년을 고르세요' : lv.kind === 'semester' ? '학기를 고르세요' : lv.kind === 'exam' ? '시험을 고르세요' : '과목을 고르세요';
  return (
    <Page crumbs={<Crumbs pos={pos} subs={subs} />} title={lv && lv.options.length > 0 ? heading : '문제 실행기'}
      lead={lv && lv.options.length > 0 ? '선택지가 하나뿐인 단계는 자동으로 건너뜁니다. 회색은 건너뛴 단계.' : undefined}>
      {last && <a class="bigbtn" href={last.path}><span><span class="k">이어서</span><span class="v">{last.label}</span></span><span class="arr">→</span></a>}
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
                <div><span class="t big">{o.label}</span><span class="meta">{o.node ? `${sets.length}세트 · ${qn}문제${tn ? ` · 용어 ${tn}개` : ''}` : `과목 ${o.count}개`}</span></div>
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

function setKindLabel(s: SetSummary): string {
  const t = s.typeCounts, kinds = (['ox', 'choice', 'short'] as const).filter((k) => t[k] > 0);
  if (kinds.length > 1) return '혼합';
  return kinds[0] === 'ox' ? 'OX' : kinds[0] === 'choice' ? '객관식' : '단답';
}

function SetRow({ s, scopeRev }: { s: SetSummary; scopeRev?: number }) {
  const suspects = s.suspectCount ?? 0;
  const oldScope = scopeRev != null && s.scopeRev != null && s.scopeRev < scopeRev;
  const who = s.uploader ? s.uploader.nickname ?? s.uploader.username : null;
  return (
    <a class="rowlink" href={'/q' + qs({ path: s.path })}>
      <div>
        <span class="t">{s.title}</span>
        {s.topic && <span class="d">{s.topic}</span>}
        <span class="meta">
          {setKindLabel(s)} · {s.questionCount}문제{who ? ` · 올린 사람 ${who}` : ''}
          {oldScope && <span title={`이 세트는 범위 rev ${s.scopeRev} 기준으로 출제됐습니다 (현재 rev ${scopeRev})`}> · 이전 범위 기준(rev {s.scopeRev})</span>}
          {suspects > 0 && <span class="warn"> · 범위 밖 의심 {suspects}</span>}
        </span>
      </div>
      <span class="arr">→</span>
    </a>
  );
}

const KIND_ORDER = ['일반문제', '모의고사', '기출'] as const;

/** 이번 시험 범위 (과목목록 scope) — 접어 두는 패널 */
function ScopePanel({ scope, suspectTotal }: { scope: ExamScope; suspectTotal: number }) {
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

function Subject({ m, pos }: { m: Manifest; pos: NavPos }) {
  const subject = pos.subject!, exam = pos.exam as Exam;
  const node = findSubject(m, subject);
  const hidden = hiddenSet.value.has(subject);
  const sets = m.sets.filter((s) => s.subject === subject && s.exam === exam);
  const quizSets = sets.filter((s) => s.kind !== '단어집' && s.questionCount > 0);
  const termN = sets.reduce((a, s) => a + s.termCount, 0);
  const label = `${node?.grade == null ? '미분류' : `${node.grade}학년 ${node.semester}학기`} ${exam} ${subject}`;
  useEffect(() => { if (node) lsSet(LAST_KEY, { path: explorePath(pos), label } satisfies LastLoc); }, [subject, exam]);
  const review = useAsync(() => api.reviewSummary(subject, exam), [subject, exam]);
  const [practices, setPractices] = useState<PracticeModule[] | null>(null);
  useEffect(() => {
    let alive = true;
    ensureLegacyLoaded(m).then(() => { if (alive) setPractices(practicesFor(subject, exam)); }, () => { if (alive) setPractices([]); });
    return () => { alive = false; };
  }, [subject, exam, m.contentVersion]);
  const subs = visibleSubjects(m, hiddenSet.value);
  const ctx = qs({ subject, exam });
  const scope = node?.scope?.[exam];
  const suspectTotal = quizSets.reduce((a, s) => a + (s.suspectCount ?? 0), 0);

  const qTotal = quizSets.reduce((a, s) => a + s.questionCount, 0);
  return (
    <Page crumbs={<Crumbs pos={pos} subs={subs} />} title={<>{subject}<span class="aside">{exam}</span></>}
      lead={<span class="m">{quizSets.length}세트 · {qTotal}문제{termN ? ` · 용어 ${termN}개` : ''}</span>}>
      {!node && <div class="banner warn">이 과목을 찾을 수 없습니다. <a href="/">처음으로</a></div>}
      {hidden && <div class="banner warn">숨긴 과목이에요. 홈 목록엔 안 보입니다. <a href="/settings">설정에서 표시</a></div>}

      <a class="bigbtn" href={'/review' + ctx}>
        <span><span class="v" style={{ fontSize: 16 }}>오늘의 복습</span><span class="k">{review.error ? '복습 정보를 불러오지 못했습니다' : '복습할 때가 된 문항을 골라 줘요'}</span></span>
        <span class="arr sage">{review.data ? `${review.data.due} →` : '→'}</span>
      </a>
      <div class="rows">
        <a class="rowlink" href={'/analysis' + ctx}><div><span class="t">오답 분석</span><span class="d">장별 · 범위별 오답률, 자주 틀린 문제, 다시 풀 목록</span></div><span class="arr">→</span></a>
        <a class="rowlink" href={'/vocab' + ctx}><div><span class="t">단어 암기 테스트</span><span class="d">용어집으로 객관식 · 주관식 · 나열하기</span></div><span class="arr">→</span></a>
        <a class="rowlink" href={'/terms' + ctx}><div><span class="t">용어 확인</span><span class="d">이 시험 용어집에 있는 말인지 확인</span></div><span class="arr">→</span></a>
        {practices?.map((p) => (
          <a key={p.id} class="rowlink" href={'/practice' + qs({ subject, exam, id: p.id })}><div><span class="t">{p.title}</span><span class="d">연습 메뉴 · {p.desc}</span></div><span class="arr">→</span></a>
        ))}
      </div>

      {scope && <ScopePanel scope={scope} suspectTotal={suspectTotal} />}
      {node && <RulesDownload subject={subject} exam={exam} />}

      {KIND_ORDER.map((kind) => {
        const list = quizSets.filter((s) => s.kind === kind);
        if (!list.length) return null;
        const units = [...new Set(list.map((s) => s.unit || '기타'))].sort(unitSort);
        const showUnits = !(units.length === 1 && units[0] === '기타');
        return (
          <section key={kind}>
            <div class="sec" style={{ marginTop: 8 }}>{kind === '일반문제' ? '일반 문제' : kind}<span class="m">{list.length}세트</span></div>
            {units.map((u) => (
              <div key={u}>
                {showUnits && <span class="unit-label">{u}</span>}
                <div class="rows">
                  {list.filter((s) => (s.unit || '기타') === u).sort((a, b) => a.title.localeCompare(b.title, 'ko', { numeric: true })).map((s) => <SetRow key={s.path} s={s} scopeRev={scope?.rev} />)}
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
