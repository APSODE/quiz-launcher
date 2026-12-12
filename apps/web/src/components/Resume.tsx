// 이어서 풀기 칸(홈 · 과목 화면) · 세트 카드의 '푸는 중' 줄 · 복습 개수 고르기 (시안 solve-helpers A-1 · A-4 · B-1)
import { useState } from 'preact/hooks';
import type { Exam, ProgressSummary } from '@quiz/core';
import { REVIEW_COUNTS } from '@quiz/core';
import { navigate, qs } from '../lib/router.ts';
import { savedAgo } from '../lib/progress.ts';
import { reviewCount, saveReviewCount } from '../pages/Play.tsx';

const href = (p: ProgressSummary) => '/q' + qs({ path: p.setPath });
const width = (p: ProgressSummary) => ({ width: `${p.total ? Math.round(p.answered / p.total * 100) : 0}%` });
/** 과목 이름으로 시작하는 제목은 과목을 뺀다(앞에 따로 적으므로) */
const short = (p: ProgressSummary) => (p.title.startsWith(p.subject) ? p.title.slice(p.subject.length).trim() : p.title) || p.title;

export function ResumeCard({ p, wide }: { p: ProgressSummary; wide: boolean }) {
  const k = `이어서 ${p.examMode ? '시험 보기' : '풀기'} · ${p.subject}`;
  return wide
    ? <a class="resume" href={href(p)}><span class="k">{k}</span><span class="v">{short(p)}</span><span class="k"><span class="m">{p.answered}/{p.total}</span>까지 풂 · {savedAgo(p.savedAt)}</span><span class="meter"><i style={width(p)} /></span></a>
    : <a class="bigbtn" href={href(p)}><span><span class="k">{k} · <span class="m">{p.answered}/{p.total}</span></span><span class="v">{short(p)}</span></span><span class="arr sage">→</span></a>;
}
/** 홈: 맨 위 칸에 나온 것 말고 풀다 만 세트 */
export function Unfinished({ list, wide }: { list: ProgressSummary[]; wide: boolean }) {
  if (!list.length) return null;
  const shown = list.slice(0, 5);
  return wide
    ? <div class="panel side-card"><div class="sec">풀다 만 세트<span class="m">{list.length}</span></div>
      {shown.map((p) => <a key={p.setPath} class="side-row" href={href(p)} title={p.title}><span class="nm">{p.subject} · {short(p)}</span><span class="m">{p.answered}/{p.total}</span></a>)}</div>
    : <><div class="sec">풀다 만 세트<span class="m">{list.length}</span></div><div class="rows">
      {shown.map((p) => <a key={p.setPath} class="rowlink" href={href(p)}><div><span class="t">{p.subject} · {short(p)}</span><span class="meta"><span class="m">{p.answered}/{p.total}</span>까지 풂 · {savedAgo(p.savedAt)}</span></div><span class="arr">→</span></a>)}</div></>;
}
/** 세트 카드(데스크톱)의 기록 줄 자리 */
export function GoingRec({ p }: { p: ProgressSummary }) {
  return <span class="rec going"><span class="r"><span class="tag going">{p.examMode ? '시험 중' : '푸는 중'}</span><span><span class="m">{p.answered}/{p.total}</span>까지 풂</span></span><span class="meter"><i style={width(p)} /></span></span>;
}
export function GoingMeta({ p }: { p: ProgressSummary }) { return <> · <b>{p.examMode ? '시험 중' : '푸는 중'}</b> · <span class="m">{p.answered}/{p.total}</span>까지 풂</>; }
export function GoingMeter({ p }: { p: ProgressSummary }) { return <span class="meter"><i style={width(p)} /></span>; }

/** 오늘의 복습: 몇 문항 풀지 고르고 시작. 밀린 양보다 많은 개수는 내지 않는다(전부와 같으므로) */
export function ReviewBox({ subject, exam, due, error, wide }: { subject: string; exam: Exam; due: number | null; error: string | null; wide: boolean }) {
  const [n, setN] = useState(reviewCount);
  const opts = REVIEW_COUNTS.filter((x) => due != null && x < due);
  const on = opts.some((x) => x === n) ? n : 0;
  const pick = (x: number) => { setN(x); saveReviewCount(x); };
  const body = due ? <>
    {opts.length > 0 && <div class="count-pick" role="group" aria-label="풀 문항 수">
      {opts.map((x) => <button type="button" key={x} class={on === x ? 'on' : ''} aria-pressed={on === x} onClick={() => pick(x)}>{x}개</button>)}
      <button type="button" class={on === 0 ? 'on' : ''} aria-pressed={on === 0} onClick={() => pick(0)}>전부</button>
    </div>}
    <button type="button" class="go" onClick={() => navigate('/review' + qs({ subject, exam, n: on }))}>{on ? `${on}문항 복습하기` : `${due}문항 모두 복습하기`}</button>
  </> : null;
  const note = error ? '복습 정보를 불러오지 못했습니다' : due == null ? '불러오는 중…' : due ? '오래 밀린 것부터 나와요' : '지금 복습할 문항이 없어요';
  return wide
    ? <div class="resume"><span class="k">오늘의 복습</span><span class="v">{due ?? '…'}<small> 문항{due ? ' 밀림' : ''}</small></span><span class="k">{note}</span>{body}</div>
    : <div class="revbox"><div class="top"><span class="v">오늘의 복습</span><span class="num">{due == null ? '…' : `${due}문항`}</span></div><span class="k">{note}</span>{body}</div>;
}
