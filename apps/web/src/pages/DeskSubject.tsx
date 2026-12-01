// 데스크톱 과목(시험별) 화면: 위 띠의 분류 탭(일반 문제 · 모의고사 · 기출) + 문제 세트 카드 + 오른쪽 도구 칸
// 세트 배치: 왼쪽 장 목차(고르면 그 장만) + 유형 탭 + 장 → 주제별 카드 격자.
import { useState } from 'preact/hooks';
import type { Manifest, SetSummary } from '@quiz/core';
import { hiddenSet } from '../state.ts';
import { qs } from '../lib/router.ts';
import { visibleSubjects, type NavPos } from '../lib/nav.ts';
import { unitSort } from '../lib/util.ts';
import { RulesDownload } from '../components/RulesDownload.tsx';
import { Crumbs, KIND_ORDER, PracticeRetry, ScopePanel, setKindLabel, useSubjectData } from './Explore.tsx';

const KIND_LABEL: Record<string, string> = { 일반문제: '일반 문제', 모의고사: '모의고사', 기출: '기출' };
const TYPE_ORDER = ['OX', '객관식', '단답', '혼합'] as const;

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
  return (
    <a class="setcard" href={'/q' + qs({ path: s.path })} title={s.title}>
      <span class="top">
        <span class={'ty ty-' + TYPE_ORDER.indexOf(kind as typeof TYPE_ORDER[number])}>{kind}</span>
        <span class="n m">{s.questionCount}<small>문제</small></span>
      </span>
      <span class="t">{cardTitle(s)}</span>
      {showTopic && s.topic && s.topic !== cardTitle(s) && <span class="d">{s.topic}</span>}
      <span class="ft">
        {who && <span>{who}</span>}
        {oldScope && <span title={`범위 rev ${s.scopeRev} 기준 (현재 rev ${scopeRev})`}>이전 범위 rev {s.scopeRev}</span>}
        {suspects > 0 && <span class="warn">범위 밖 의심 {suspects}</span>}
      </span>
    </a>
  );
}

const unitsOf = (list: SetSummary[]) => [...new Set(list.map((s) => s.unit || '기타'))].sort(unitSort);
const unitId = (u: string) => 'u-' + encodeURIComponent(u).replace(/%/g, '');

/** 한 장 안의 세트를 주제별로 묶어 카드 격자로 (주제가 하나뿐이면 묶음 이름 없이) */
function TopicGroups({ sets, scopeRev }: { sets: SetSummary[]; scopeRev?: number }) {
  const topics = [...new Set(sets.map((s) => s.topic || ''))];
  if (topics.length < 2) return <div class="cardgrid">{[...sets].sort(byTitle).map((s) => <SetCard key={s.path} s={s} scopeRev={scopeRev} />)}</div>;
  topics.sort((a, b) => !a ? 1 : !b ? -1 : a.localeCompare(b, 'ko', { numeric: true }));
  return <>{topics.map((t) => {
    const ts = sets.filter((s) => (s.topic || '') === t).sort(byTitle);
    return (
      <div key={t} class="topicgrp">
        <div class="topichead"><span>{t || '그 밖의 세트'}</span><span class="m">{ts.length}</span></div>
        <div class="cardgrid">{ts.map((s) => <SetCard key={s.path} s={s} scopeRev={scopeRev} showTopic={false} />)}</div>
      </div>
    );
  })}</>;
}

/** 왼쪽 장 목차(고르면 그 장만) + 유형 탭 + 카드 격자 */
function SetBrowser({ list, scopeRev }: { list: SetSummary[]; scopeRev?: number }) {
  const units = unitsOf(list);
  const [unit, setUnit] = useState<string | null>(null);
  const [ty, setTy] = useState<string | null>(null);
  const inUnit = unit && units.includes(unit) ? list.filter((s) => (s.unit || '기타') === unit) : list;
  const types = TYPE_ORDER.filter((t) => inUnit.some((s) => setKindLabel(s) === t));
  const shown = (ty && types.includes(ty as typeof TYPE_ORDER[number]) ? inUnit.filter((s) => setKindLabel(s) === ty) : inUnit);
  return (
    <div class="lay-b">
      <nav class="toc" aria-label="장">
        <button type="button" class={!unit ? 'on' : ''} onClick={() => setUnit(null)}><span>전체</span><span class="m">{list.length}</span></button>
        {units.map((u) => (
          <button key={u} type="button" class={unit === u ? 'on' : ''} onClick={() => setUnit(u)}>
            <span>{u}</span><span class="m">{list.filter((s) => (s.unit || '기타') === u).length}</span>
          </button>
        ))}
      </nav>
      <div>
        <div class="subtabs" role="tablist">
          <button type="button" class={!ty ? 'on' : ''} onClick={() => setTy(null)}>전체<span class="m">{inUnit.length}</span></button>
          {types.map((t) => (
            <button key={t} type="button" class={ty === t ? 'on' : ''} onClick={() => setTy(t)}>{t}<span class="m">{inUnit.filter((s) => setKindLabel(s) === t).length}</span></button>
          ))}
        </div>
        {unit
          ? <TopicGroups sets={shown} scopeRev={scopeRev} />
          : unitsOf(shown).map((u) => (
            <section key={u} class="unitblock">
              <div class="unithead"><span class="u m">{u}</span><span class="c m">{shown.filter((s) => (s.unit || '기타') === u).length}세트</span></div>
              <TopicGroups sets={shown.filter((s) => (s.unit || '기타') === u)} scopeRev={scopeRev} />
            </section>
          ))}
      </div>
    </div>
  );
}

export function DeskSubject({ m, pos }: { m: Manifest; pos: NavPos }) {
  const d = useSubjectData(m, pos);
  const { subject, exam, node, quizSets, vocab, review, practices, scope, ctx } = d;
  const subs = visibleSubjects(m, hiddenSet.value);
  const kinds = KIND_ORDER.filter((k) => quizSets.some((s) => s.kind === k));
  const [kindPick, setKind] = useState<string | null>(null);
  const kind = kindPick && kinds.includes(kindPick as typeof kinds[number]) ? kindPick : kinds[0];
  const list = quizSets.filter((s) => s.kind === kind);

  return <>
    <section class="phead deskhead subjhead">
      <div class="phead-in">
        <Crumbs pos={pos} subs={subs} />
        <h1>{subject}<span class="aside">{exam}</span></h1>
        <p class="lead m">{quizSets.length}세트 · {d.qTotal}문제{d.termN ? ` · 용어 ${d.termN}개` : ''}</p>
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
        {list.length > 0 && <SetBrowser key={kind} list={list} scopeRev={scope?.rev} />}
        {!quizSets.length && <p class="note" style={{ paddingTop: 12 }}>아직 문제 세트가 없어요. <a href="/upload">업로드</a>로 올릴 수 있어요.</p>}
      </div>
      <aside class="desk-side">
        <a class="resume" href={'/review' + ctx}>
          <span class="k">오늘의 복습</span>
          <span class="v">{review.data ? <>{review.data.due}<small> 문항</small></> : review.error ? '불러오지 못함' : '…'}</span>
          <span class="k">복습할 때가 된 문항을 골라 줘요</span>
        </a>
        <div class="panel side-card">
          <div class="sec">공부 도구</div>
          <a class="side-row" href={'/analysis' + ctx}><span>오답 분석</span><span class="m">→</span></a>
          <a class="side-row" href={'/vocab' + ctx}><span>단어 암기 테스트</span><span class="m">→</span></a>
          <a class="side-row" href={'/terms' + ctx}><span>용어 확인</span><span class="m">→</span></a>
        </div>
        <div class="panel side-card">
          <div class="sec">연습 도구<span class="m">{practices ? practices.length : ''}</span></div>
          {practices === null && <p class="note">불러오는 중…</p>}
          {practices?.length === 0 && !d.practicesFailed && <p class="note">이 시험에는 연습 도구가 없어요.</p>}
          {practices?.map((p) => (
            <a key={p.id} class="side-row tool" href={'/practice' + qs({ subject, exam, id: p.id })}>
              <span class="tt"><span class="nm2">{p.title}</span><span class="dd">{p.desc}</span></span><span class="m">→</span>
            </a>
          ))}
          {d.practicesFailed && <PracticeRetry onRetry={d.retryPractices} />}
        </div>
        {scope && <ScopePanel scope={scope} suspectTotal={d.suspectTotal} />}
        {vocab.length > 0 && (
          <div class="panel side-card">
            <div class="sec">용어집<span class="m">{vocab.length}</span></div>
            {vocab.map((s) => <div key={s.path} class="side-row"><span class="nm">{s.title}</span><span class="m">{s.termCount}</span></div>)}
          </div>
        )}
        {node && <RulesDownload subject={subject} exam={exam} />}
      </aside>
    </div>
  </>;
}
