// 서술형 문항 풀이 (AI 채점). 시안: ~/.local/share/quiz-tools/mockups/essay-grading-2026-12-04/
// 답 쓰기(B) → 채점 중(C) → 결과(D). 채점기가 꺼지면 흐린 카드(E)와 '건너뛰고 다음'. 미리보기(검수)는 모범답안 · 기준표를 바로 보여 준다.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { EssayJobView, Item } from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { essayOffText, essayStatus, refreshEssayStatus } from '../lib/essay.ts';
import { RichText } from './RichText.tsx';
import { symText } from './SymText.tsx';

/** 문항 하나의 서술형 진행. job = 서버 채점 작업(대기 · 채점 중 · 끝 · 오류) */
export type EssayRun = { kind: 'skipped' } | { kind: 'job'; job: EssayJobView } | { kind: 'preview'; answer: string };

const WAKE_MS = 10_000, MOVE_ON_MS = 15_000;

export const essayScore = (r: EssayRun | undefined) => r?.kind === 'job' && r.job.status === 'done' ? r.job.total ?? 0 : null;

interface Props {
  item: Item;
  preview: boolean;
  run: EssayRun | undefined;
  revealed: boolean;
  input: string;
  onInput: (v: string) => void;
  onJob: (job: EssayJobView) => void;
  /** 결과를 보여 주며 넘어갈 준비(채점 끝 · 기다리지 않고 넘어감 · 미리보기 확인) */
  onReveal: (run: EssayRun, answer: string) => void;
  onSkip: () => void;
  /** 채점 오류 뒤 다시 시도: 작업을 지우고 같은 답으로 다시 보낸다 */
  onReset: () => void;
}

export type EssayActions = ReturnType<typeof useEssayActions>;

/** 채점 받기 · 모르겠음 동작 — 버튼은 Player 하단 버튼 줄(주 버튼 자리)에, 입력 칸은 EssayInput 에 있어 둘이 함께 쓴다 */
export function useEssayActions({ item, preview, run, input, onJob, onReveal }: Pick<Props, 'preview' | 'run' | 'input' | 'onJob' | 'onReveal'> & { item: Item | undefined }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setBusy(false); setErr(''); }, [item?.itemId]);
  const st = essayStatus.value;
  const job = run?.kind === 'job' ? run.job : null;
  const off = !preview && !job && st != null && !st.available;
  const submit = async () => {
    const a = input.trim();
    if (!a || busy || !item) return;
    if (preview) { onReveal({ kind: 'preview', answer: a }, a); return; }
    setBusy(true); setErr('');
    try { onJob(await api.essayGrade(item.itemId, a)); }
    catch (e) { setErr(e instanceof ApiError ? e.message : String(e)); if (e instanceof ApiError && e.status === 503) void refreshEssayStatus(); }
    finally { setBusy(false); }
  };
  const giveup = async () => {
    if (!item) return;
    if (preview) { onReveal({ kind: 'preview', answer: '' }, ''); return; }
    setBusy(true); setErr('');
    try { const j = await api.essayGiveup(item.itemId); onReveal({ kind: 'job', job: j }, ''); }
    catch (e) { setErr(e instanceof ApiError ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return { busy, err, off, job, submit, giveup, canSubmit: !!input.trim() && !busy };
}

/** 주 버튼 자리: 쓰는 중이면 [채점 받기 2/3 | 모르겠음 1/3], 채점기가 꺼졌으면 [건너뛰고 다음], 채점 중이면 없음 */
export function EssayPrimary({ act, preview, onSkip }: { act: EssayActions; preview: boolean; onSkip: () => void }) {
  if (act.job) return null;
  if (act.off) return <button class="primary-btn" onClick={onSkip}>건너뛰고 다음 <span class="m">→</span></button>;
  return (
    <div class="essay-actions">
      <button class="primary-btn" disabled={!act.canSubmit} onClick={act.submit}>{preview ? '모범답안 보기' : act.busy ? '보내는 중…' : '채점 받기'} <span class="m">Ctrl+Enter</span></button>
      <button class="primary-btn ghost" disabled={act.busy} onClick={act.giveup}>모르겠음</button>
    </div>
  );
}

/** 답 쓰기 · 채점 중 · 꺼짐 (정답 확인 전). 버튼은 EssayPrimary */
export function EssayInput({ item, input, onInput, onJob, onReveal, onSkip, onReset, act }: Props & { act: EssayActions }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const { off, job, err, submit } = act;
  const st = essayStatus.value;
  useEffect(() => { if (!off && !job) ref.current?.focus(); }, [item.itemId, off, !!job]);

  if (job) return <EssayGrading job={job} onJob={onJob} onReveal={onReveal} onRetry={() => { onReset(); void submit(); }} onSkip={onSkip} />;
  if (off) return (
    <>
      <div class="panel essay-off pgrow">
        <b>지금은 서술형을 채점할 수 없어요</b>
        <span>{essayOffText(st)}<br />이 문항은 건너뛰고 점수에서 빠져요. 켜지면 이 화면이 저절로 풀 수 있게 바뀌어요.</span>
      </div>
    </>
  );
  return (
    <>
      <div class="panel pgrow short-panel essay-panel">
        <div class="answer-head"><label class="answer-label" for="essay-answer">내 답</label><span class="answer-guide m">{input.trim().length}자 · 2~5문장 권장</span></div>
        <textarea id="essay-answer" ref={ref} class="input essay-input" placeholder="생각한 내용을 문장으로 써 보세요" value={input} maxLength={3000}
          onInput={(e) => onInput((e.target as HTMLTextAreaElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); void submit(); } } }} />
        {item.hint && <details class="essay-hint"><summary>힌트 보기</summary><p>{symText(item.hint)}</p></details>}
        {err && <p class="note warn" style={{ marginTop: 8 }}>{err}</p>}
      </div>
    </>
  );
}

/** 채점 중: 1.2초마다 결과 확인. 10초 넘으면 '모델을 깨우는 중', 15초 넘으면 기다리지 않고 넘어갈 수 있다 */
function EssayGrading({ job, onJob, onReveal, onRetry, onSkip }: { job: EssayJobView; onJob: (j: EssayJobView) => void; onReveal: Props['onReveal']; onRetry: () => void; onSkip: () => void }) {
  const [t, setT] = useState(0);
  const start = useRef(Date.now());
  useEffect(() => {
    if (job.status === 'done') { onReveal({ kind: 'job', job }, job.answer); return; }
    if (job.status === 'error') return;
    const tick = setInterval(() => setT(Date.now() - start.current), 500);
    const poll = setInterval(() => { api.essayJob(job.id).then(onJob, () => { /* 다음 번에 */ }); }, 1200);
    return () => { clearInterval(tick); clearInterval(poll); };
  }, [job.id, job.status]);
  return (
    <>
      <div class="panel essay-mine"><div class="answer-head"><span class="answer-label">내 답</span><span class="answer-guide">제출됨</span></div><p>{job.answer}</p></div>
      {job.status === 'error' ? (
        <div class="panel essay-wait err">
          <div><b>채점하지 못했어요</b><span>{job.error || '잠시 뒤 다시 시도해 주세요.'}</span></div>
          <div class="essay-btns" style={{ marginTop: 0 }}><button class="primary-btn" onClick={onRetry}>다시 시도</button><button class="primary-btn ghost" onClick={onSkip}>건너뛰기</button></div>
        </div>
      ) : (
        <div class="panel essay-wait">
          <span class="spin" aria-hidden="true" />
          <div><b>채점하고 있어요…</b><span>{t > WAKE_MS ? '채점 모델을 깨우는 중이에요 (처음 한 번 30초쯤)' : `기준을 하나씩 확인하는 중 · ${Math.floor(t / 1000)}초`}</span></div>
          {t > MOVE_ON_MS && <button class="linkbtn" onClick={() => onReveal({ kind: 'job', job }, job.answer)}>기다리지 않고 다음으로 (결과는 저장돼요)</button>}
        </div>
      )}
    </>
  );
}

/** 결과(D): 총점 · 총평 · 기준별 판정 · 근거 구절 · 모범답안 · 채점 이의 */
export function EssayResult({ item, run, onJob }: { item: Item; run: EssayRun | undefined; onJob: (j: EssayJobView) => void }) {
  if (!run || run.kind === 'skipped') return <div class="panel essay-off pgrow"><b>건너뛴 문항이에요</b><span>채점기가 꺼져 있어 점수에서 뺐어요.</span></div>;
  if (run.kind === 'preview') return (
    <div class="panel explain-card pgrow">
      <div class="explain-head"><span>모범답안 (미리보기 — AI 채점 안 함)</span>{item.source && <span class="src">출처 {item.source}</span>}</div>
      <div class="explain">{item.modelAnswer ? <RichText text={item.modelAnswer} /> : '(모범답안 없음)'}</div>
      <div class="essay-els">{(item.rubric || []).map((r) => (
        <div class="el" key={r.id}><span class="vd off">{r.id}</span><div><div class="c">{r.criterion}</div>
          {r.accept?.length ? <div class="r">인정: {r.accept.join(' · ')}</div> : null}
          {r.reject?.length ? <div class="r">오답: {r.reject.join(' · ')}</div> : null}</div><div class="pt">{r.points}<small>점</small></div></div>))}
      </div>
      {item.gradingNotes && <p class="note" style={{ marginTop: 10 }}>채점 참고 — {item.gradingNotes}</p>}
    </div>
  );
  const j = run.job;
  if (j.status !== 'done') return (
    <div class="panel essay-wait pgrow"><span class="spin" aria-hidden="true" /><div><b>{j.status === 'error' ? '채점하지 못했어요' : '아직 채점 중이에요'}</b><span>{j.status === 'error' ? j.error : '결과는 저장되고, 세트 결과 화면에서 볼 수 있어요.'}</span></div></div>
  );
  return (
    <>
      <div class="panel essay-result">
        <div class="essay-score"><span class="sc"><b class="m">{j.total}</b><span class="m">/ {j.max}</span></span><p>{j.feedback}</p></div>
        <div class="essay-els">{j.elements.map((e) => (
          <div class="el" key={e.id}>
            <span class={'vd ' + (e.verdict === '맞음' ? 'ok' : e.verdict === '부분' ? 'part' : 'no')}>{e.verdict}</span>
            <div><div class="c">{e.criterion}</div><div class="r">{e.reason}</div>
              {e.quote ? <q>{e.quote}</q> : <q class="none">내 답에서 해당 구절 없음</q>}</div>
            <div class="pt">{e.score}<small>/{e.points}</small></div>
          </div>))}
        </div>
      </div>
      <div class="panel explain-card pgrow">
        <div class="explain-head"><span>모범답안</span>{j.source && <span class="src">출처 {j.source}</span>}</div>
        <div class="explain"><RichText text={j.modelAnswer} /></div>
        <Appeal job={j} onJob={onJob} />
      </div>
    </>
  );
}

function Appeal({ job, onJob }: { job: EssayJobView; onJob: (j: EssayJobView) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const meta = <span>AI 채점{job.model && job.model !== '모르겠음' ? ` · ${job.model}` : ''}{job.sec ? ` · ${job.sec}초` : ''}</span>;
  if (job.model === '모르겠음') return <div class="essay-meta">{meta}</div>;
  if (job.appealStatus) return (
    <div class="essay-meta">{meta}<span>{job.appealStatus === 'open' ? '채점 이의를 보냈어요 — 관리자가 확인해요.' : '채점 이의 처리됨'}{job.adminNote ? ` · 관리자: ${job.adminNote}` : ''}</span></div>
  );
  return (
    <div class="essay-meta">
      {meta}
      {!open ? <button class="linkbtn appeal" onClick={() => setOpen(true)}>판정이 이상하면 채점 이의</button> : (
        <div class="appeal-form">
          <textarea class="input" rows={3} placeholder="어느 기준의 판정이 왜 이상한지 적어 주세요" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
          {err && <p class="note warn">{err}</p>}
          <div class="btn-row">
            <button class="btn" disabled={busy || text.trim().length < 2} onClick={async () => {
              setBusy(true); setErr('');
              try { onJob(await api.essayAppeal(job.id, text.trim())); setOpen(false); }
              catch (e) { setErr(e instanceof ApiError ? e.message : String(e)); }
              finally { setBusy(false); }
            }}>이의 보내기</button>
            <button class="btn ghost" onClick={() => setOpen(false)}>닫기</button>
          </div>
        </div>
      )}
    </div>
  );
}
