// 실전 시험 모드 (시안 solve-helpers C). 시작 화면(C-1) → 풀기(C-2) → 제출 확인(C-3) · 시간 끝(C-4) → 결과는 Player 의 결과 화면(C-5).
// 푸는 동안에는 정답 · 맞음/틀림 · 힌트 · 댓글을 보여 주지 않는다. 채점은 제출한 뒤 Player 가 한다.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ExamProgress, RawAnswer, SetDetail, SetProgress, SetStat } from '@quiz/core';
import { EXAM_LIMITS, EXAM_LIMIT_DEFAULT, filledRaw, itemPrint } from '@quiz/core';
import { enterUsable, keyAction, keyEventUsable, type KeyAct } from '../lib/keys.ts';
import { flushProgress, savedAgo, saveProgress } from '../lib/progress.ts';
import { KIND, KeyHint, Meta, pad2, Player, RestartDialog, type PlayItem, type SessionCtx } from './Player.tsx';
import { Page } from './common.tsx';
import { Dialog } from './Dialog.tsx';
import { RichText } from './RichText.tsx';
import { choiceByKey, focusChoice, NumericInputs, NumericTables, numRaw, numVals } from './Numeric.tsx';
import { symText } from './SymText.tsx';

/** C-1: 풀이 방식 · 제한 시간 고르기 */
export function ExamStart({ set, back, onStart }: { set: SetDetail; back: { href: string; label: string }; onStart: (mode: 'normal' | { limitMin: number }) => void }) {
  const [exam, setExam] = useState(true);
  const [min, setMin] = useState<number>(EXAM_LIMIT_DEFAULT);
  const types = (['ox', 'choice', 'short', 'numeric', 'essay'] as const).filter((t) => set.typeCounts[t] > 0);
  return (
    <Page narrow back={back} title={set.title} lead={<>{types.map((t) => <span key={t}>{KIND[t]} <span class="m">{set.typeCounts[t]}</span> · </span>)}<span class="m">{set.items.length}</span>문제</>}>
      <div class="modes" role="group" aria-label="풀이 방식">
        <button class={'mode' + (exam ? '' : ' on')} aria-pressed={!exam} onClick={() => setExam(false)}><b>일반 풀이</b><span>한 문제마다 정답과 해설을 바로 봐요.</span></button>
        <button class={'mode' + (exam ? ' on' : '')} aria-pressed={exam} onClick={() => setExam(true)}><b>시험 모드</b><span>시간 안에 모두 풀고 마지막에 한 번에 채점해요. 힌트와 정답은 안 보여요.</span></button>
      </div>
      {exam && <div class="panel" style={{ marginTop: 12 }}>
        <span class="lab2">제한 시간</span>
        <div class="count-pick" role="group" aria-label="제한 시간">{EXAM_LIMITS.map((n) => <button key={n} class={n === min ? 'on' : ''} aria-pressed={n === min} onClick={() => setMin(n)}>{n ? `${n}분` : '없음'}</button>)}</div>
        <p class="note" style={{ marginTop: 10 }}>기록은 일반 풀이와 똑같이 리더보드 · 복습에 반영돼요.{set.typeCounts.essay > 0 && ' 서술형은 시험 중에는 답만 적고, 제출할 때 한꺼번에 채점을 맡겨요.'}</p>
      </div>}
      <button class="primary-btn" style={{ marginTop: 12 }} onClick={() => onStart(exam ? { limitMin: min } : 'normal')}>{exam ? '시험 시작' : '풀기 시작'}</button>
    </Page>
  );
}

interface Props {
  title: string;
  items: PlayItem[];
  session: SessionCtx & { setPath: string };
  backLabel: string;
  onBack: () => void;
  history?: SetStat | null;
  /** 새 시험이면 제한 시간만, 이어서 풀면 저장된 기록(지금 세트에 그대로인 답만) */
  limitMin: number;
  resume: (SetProgress & { exam: ExamProgress }) | null;
  /** 풀던 기록을 지우고 시작 화면으로 */
  onRestart: (runId: string) => void;
  onPhase?: (finished: boolean) => void;
}
const IconEye = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
const mmss = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
const minSec = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return (s >= 60 ? `${Math.floor(s / 60)}분 ` : '') + `${s % 60}초`; };
/** 이만큼 남으면 시계를 주황으로 */
const LOW_MS = 5 * 60_000;

export function ExamPlayer({ title, items, session, backLabel, onBack, history, limitMin, resume, onRestart, onPhase }: Props) {
  const [meta] = useState(() => ({ runId: resume?.runId ?? crypto.randomUUID(), startedAt: resume?.startedAt ?? Date.now() }));
  const limitMs = limitMin * 60_000;
  const [ans, setAns] = useState<Record<string, RawAnswer>>(() => Object.fromEntries((resume?.answers ?? []).map((a) => [a.itemId, a.raw])));
  const [later, setLater] = useState<string[]>(resume?.exam.later ?? []);
  const [i, setI] = useState(() => Math.max(0, items.findIndex((x) => x.itemId === resume?.exam.cur)));
  const [overOk, setOverOk] = useState(resume?.exam.overOk ?? false);
  const [dlg, setDlg] = useState<'' | 'submit' | 'over' | 'restart'>('');
  const [sheet, setSheet] = useState(false);
  const [moved, setMoved] = useState(false);       // 이어서 열었다는 안내는 첫 움직임까지만
  const [done, setDone] = useState<{ raws: RawAnswer[]; used: number } | null>(null);

  // 시간: 화면을 열어 둔 동안만 잰다(닫아 두면 멈춤). 시간이 끝나 묻는 동안에도 멈춘다
  const clock = useRef({ base: resume?.exam.usedMs ?? 0, from: Date.now() as number | null });
  const usedNow = () => { const c = clock.current, u = c.base + (c.from == null ? 0 : Date.now() - c.from); return limitMs && !overRef.current ? Math.min(u, limitMs) : u; };
  const overRef = useRef(overOk); overRef.current = overOk;
  const [used, setUsed] = useState(() => resume?.exam.usedMs ?? 0);

  const q = items[i], v = ans[q.itemId] ?? null, last = i === items.length - 1;
  const has = (k: number) => filledRaw(ans[items[k].itemId]);
  const empty = items.map((_, k) => k).filter((k) => !has(k));
  const answered = items.length - empty.length;

  // ── 저장: 답 · 표시 · 자리는 바뀔 때, 쓴 시간은 5초마다 이 브라우저에 · 30초마다 서버에
  const doneRef = useRef(false);
  const state = useRef({ ans, later, i }); state.current = { ans, later, i };
  const lastAt = useRef(resume?.savedAt);   // 시계만 흐른 저장은 이 시각 그대로
  const save = (wait: number, tick = false) => {
    if (doneRef.current) return;
    const s = state.current;
    lastAt.current = saveProgress({
      setPath: session.setPath, runId: meta.runId, startedAt: meta.startedAt,
      answers: items.filter((x) => filledRaw(s.ans[x.itemId])).map((x) => ({ itemId: x.itemId, raw: s.ans[x.itemId], print: itemPrint(x) })),
      exam: { limitMin, usedMs: Math.round(usedNow()), overOk: overRef.current, later: s.later, cur: items[s.i].itemId },
    }, wait, tick ? lastAt.current : undefined);
  };
  const saveRef = useRef(save); saveRef.current = save;
  const opened = useRef(!!resume);           // 이어서 열기만 한 것은 바뀐 것이 아니다
  useEffect(() => { if (opened.current) { opened.current = false; return; } save(700); }, [ans, later, i, overOk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (doneRef.current) return;
      const u = usedNow(); setUsed(u);
      if (limitMs && !overRef.current && u >= limitMs) {
        if (clock.current.from != null) { clock.current = { base: limitMs, from: null }; setSheet(false); setDlg('over'); saveRef.current(0, true); }
        return;
      }
      if (++n % 30 === 0) saveRef.current(0, true); else if (n % 5 === 0) saveRef.current(-1, true);
    }, 1000);
    const leave = () => { if (doneRef.current) return; saveRef.current(-1, true); flushProgress(session.setPath); };
    const hide = () => { if (document.visibilityState === 'hidden') leave(); };
    window.addEventListener('pagehide', leave); document.addEventListener('visibilitychange', hide);
    return () => { clearInterval(t); window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', hide); leave(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 누른 단추의 포커스를 놓는다 → 이어서 누르는 Enter 가 그 단추가 아니라 '다음'이 되게
  const go = (k: number) => { (document.activeElement as HTMLElement | null)?.blur?.(); setI(Math.max(0, Math.min(items.length - 1, k))); setSheet(false); setMoved(true); window.scrollTo(0, 0); };
  const set = (raw: RawAnswer) => { setMoved(true); setAns((m) => ({ ...m, [items[state.current.i].itemId]: raw })); };
  const toggle = (raw: RawAnswer) => { const id = items[state.current.i].itemId; set(state.current.ans[id] === raw ? null : raw); };
  const forward = () => { if (state.current.i >= items.length - 1) { setSheet(false); setDlg('submit'); } else go(state.current.i + 1); };
  const submit = () => {
    const u = usedNow();
    doneRef.current = true;
    setDlg(''); window.scrollTo(0, 0);
    setDone({ raws: items.map((x) => filledRaw(ans[x.itemId]) ? ans[x.itemId] : null), used: u });
  };
  const more = () => { overRef.current = true; clock.current = { base: limitMs, from: Date.now() }; setOverOk(true); setDlg(''); };

  // 단축키는 일반 풀이와 같다: O · X · 보기 번호로 고르고 Enter 로 다음
  const block = useRef(false); block.current = !!dlg || sheet || !!done;
  const fwd = useRef(forward); fwd.current = forward;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (block.current) { if (e.key === 'Escape') setSheet(false); return; }
      if (e.key === 'Enter') { if (enterUsable(e)) { e.preventDefault(); fwd.current(); } return; }
      if (!keyEventUsable(e)) return;
      const cur = items[state.current.i], act = keyAction(e.code);
      if (!act) return;
      if (cur.type === 'ox' && (act === 'o' || act === 'x')) { e.preventDefault(); toggle(act === 'o'); }
      else if (cur.type === 'choice' && act[0] === 'c') { const k = +act.slice(1) - 1; if (cur.choices && k < cur.choices.length) { e.preventDefault(); toggle(k); } }
      else if (cur.type === 'numeric') {
        const vals = numVals(cur, state.current.ans[cur.itemId]), c = choiceByKey(cur, vals, act);
        if (c) { e.preventDefault(); vals[c.field] = c.value; set(numRaw(vals)); focusChoice(c.field, c.opt); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const text = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (q.type === 'short' || q.type === 'essay') text.current?.focus({ preventScroll: true }); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (done) {
    const over = limitMs ? Math.max(0, done.used - limitMs) : 0;
    return <Player title={title} items={items} session={session} backLabel={backLabel} onBack={onBack} history={history} onPhase={onPhase}
      exam={{
        runId: meta.runId, startedAt: meta.startedAt, raws: done.raws, onAgain: () => onRestart(meta.runId),
        note: limitMs ? <>걸린 시간 <span class="m">{minSec(done.used)}</span> / {limitMin}분{over >= 1000 && <> · <b class="over">{minSec(over)} 넘김</b></>}</> : <>걸린 시간 <span class="m">{minSec(done.used)}</span> · 제한 시간 없음</>,
      }} />;
  }

  const over = limitMs > 0 && overOk, left = limitMs - used;
  const clockText = !limitMs ? mmss(used) : over ? '+' + mmss(used - limitMs) : mmss(Math.ceil(left / 1000) * 1000);
  const clockName = !limitMs ? '쓴 시간' : over ? '넘긴 시간' : '남은 시간';
  const low = limitMs > 0 && left < LOW_MS ? ' low' : '';
  const isLater = later.includes(q.itemId);
  const grid = (inDialog = false) => <div class="numgrid">{items.map((x, k) => {
    const l = later.includes(x.itemId);
    return <button type="button" key={k} class={(k === i && !inDialog ? 'c' : has(k) ? 'a' : '') + (l ? ' l' : '')} aria-label={`${k + 1}번 ${has(k) ? '답함' : '안 품'}${l ? ' · 나중에 볼 문제' : ''}`} onClick={() => { setDlg(''); go(k); }}>{k + 1}</button>;
  })}</div>;
  const legend = <p class="note" style={{ fontSize: 12, marginTop: 8 }}>검정 지금 · 회색 답함 · 흰색 안 품 · 빨간 점 나중에 볼 문제</p>;
  const typed = typeof v === 'string' ? v : '';

  return (
    <div class="play">
      <section class="pband"><div class="pband-in">
        <div class="pbar"><button class="back" onClick={onBack}>← {backLabel}</button><span class="m">{clockName} <span class={'clock' + low}>{clockText}</span></span></div>
        <div class={'seg' + (items.length > 40 ? ' dense' : '')}>{items.map((_, k) => <span key={k} class={k === i ? 'c' : has(k) ? 'a' : ''} />)}</div>
        <div class="qhead">
          <span class="big">{pad2(i + 1)}</span><span class="qmeta">/ {pad2(items.length)} · {KIND[q.type]}</span>
          <button type="button" class="no-btn" onClick={() => setSheet(true)}>번호 · <span class="m">{answered}/{items.length}</span> 답함</button>
        </div>
        <div class="qtags"><Meta it={q} /></div>
        <div class="q" role="heading" aria-level={1}><RichText text={q.question} /></div>
        <NumericTables q={q} />
      </div></section>
      <div class="pwrap">
        <div class="pmain">
          {resume && !moved && <div class="banner ok resline">
            <span><b>보던 시험을 이어서 열었어요.</b> {savedAgo(resume.savedAt)}까지 {answered}문항에 답했어요.</span>
            <span class="links"><button onClick={() => setDlg('restart')}>처음부터 풀기</button></span>
          </div>}
          <div class="pbody">
            {q.type === 'ox' ? <div class="panel pgrow"><div class="ox-grid">{[true, false].map((x) => (
              <button key={String(x)} class={'ox-btn' + (v === x ? ' picked' : '')} aria-pressed={v === x} onClick={(e) => { if (e.detail > 0) e.currentTarget.blur(); toggle(x); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); forward(); } }}>
                <span class="big-ox">{x ? 'O' : 'X'}</span><span class="sub">{v === x ? '고름 — 바꿀 수 있어요' : <KeyHint act={x ? 'o' : 'x'} />}</span></button>))}</div></div>
            : q.type === 'numeric' ? <div class="panel pgrow short-panel num-panel">
              <div class="answer-head"><span class="answer-label">답<span class="m">{q.fields?.length ?? 0}칸</span></span><span class="answer-guide">숫자로 · 오차 ±0.01까지 맞음 · 모든 칸이 맞아야 정답</span></div>
              <NumericInputs key={q.itemId} q={q} vals={numVals(q, v)} onDone={forward}
                onChange={(k, x) => { const vals = numVals(q, state.current.ans[q.itemId]); vals[k] = x; set(numRaw(vals)); }} />
            </div>
            : q.type === 'choice' ? <div class="rows choices pgrow">{(q.choices || []).map((c, k) => (
              <button key={k} class={'choice' + (v === k ? ' picked' : '')} aria-pressed={v === k} onClick={(e) => { if (e.detail > 0) e.currentTarget.blur(); toggle(k); }}>
                <span class="num">{k + 1}</span><span class="tx">{symText(c)}</span><span class="tg">{v === k ? '고름' : k < 6 ? <KeyHint act={('c' + (k + 1)) as KeyAct} /> : null}</span></button>))}</div>
            : <div class={'panel pgrow short-panel' + (q.type === 'essay' ? ' essay-panel' : '')}>
              <div class="answer-head"><label class="answer-label" for="exam-answer">{q.type === 'essay' ? '내 답' : '답'}</label>
                <span class="answer-guide">{q.type === 'essay' ? `${typed.trim().length}자 · 채점은 제출한 뒤에` : '띄어쓰기는 구분 · 대소문자는 상관없어요'}</span></div>
              <textarea key={q.itemId} id="exam-answer" ref={text} class={'input ' + (q.type === 'essay' ? 'essay-input' : 'short-input')} maxLength={q.type === 'essay' ? 3000 : 1000}
                placeholder={q.type === 'essay' ? '생각한 내용을 문장으로 써 보세요' : '답을 입력하세요'} value={typed}
                onInput={(e) => set((e.target as HTMLTextAreaElement).value)}
                onKeyDown={(e) => { if (q.type === 'short' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.stopPropagation(); forward(); } }} />
            </div>}
          </div>
          <div class="pfoot">
            <span class="kbd-note">답은 제출하기 전까지 언제든 바꿀 수 있어요{q.type === 'essay' ? '' : q.type === 'numeric' ? ` · Enter 다음 칸 · 마지막 칸에서 Enter ${last ? '제출' : '다음 문제'}` : last ? ' · Enter 제출' : ' · Enter 다음'}</span>
            <div class="extras"><div class="action-bar">
              <button class="primary-btn split" onClick={forward}>{last ? '답안 제출하기' : '다음 문제'}<span class="m">{last ? '→' : `${pad2(i + 2)} →`}</span></button>
              <button class="side-btn" disabled={i === 0} onClick={() => go(i - 1)}>← 이전</button>
              <button class={'side-btn' + (isLater ? ' later' : '')} aria-pressed={isLater} onClick={(e) => { if (e.detail > 0) e.currentTarget.blur(); setLater((l) => isLater ? l.filter((x) => x !== q.itemId) : [...l, q.itemId]); }}><IconEye />{isLater ? '표시함' : '나중에'}</button>
            </div></div>
          </div>
        </div>
        <aside class="paside"><div class="side-card">
          <div class="rank-head">{clockName}</div>
          <div class={'bigclock' + low}>{clockText}</div>
          <div class="rank-sec"><div class="rank-head">문항<span class="m">{answered}/{items.length} 답함</span></div>{grid()}{legend}</div>
          <button class="btn" style={{ width: '100%', marginTop: 14 }} onClick={() => setDlg('submit')}>답안 제출하기</button>
        </div></aside>
      </div>
      {sheet && <div class="rank-sheet-wrap" onClick={() => setSheet(false)}>
        <div class="rank-sheet" role="dialog" aria-modal="true" aria-label="문항 번호" onClick={(e) => e.stopPropagation()}>
          <div class="grab" aria-hidden="true" />
          <div class="rank-head">문항<span class="m">{answered}/{items.length} 답함</span></div>{grid()}{legend}
          <button class="primary-btn" style={{ marginTop: 14 }} onClick={() => { setSheet(false); setDlg('submit'); }}>답안 제출하기</button>
          <button type="button" class="rank-sheet-close" onClick={() => setSheet(false)}>닫기</button>
        </div>
      </div>}
      {dlg === 'submit' && <Dialog label="답안 제출" onClose={() => setDlg('')}>
        <h2>{empty.length ? `안 푼 문제가 ${empty.length}개 있어요` : '답안을 제출할까요?'}</h2>
        <p>{empty.length ? '번호를 누르면 그 문제로 가요. 그대로 제출하면 안 푼 문제는 오답으로 채점해요.' : '모든 문제에 답했어요. 제출하면 더 고칠 수 없어요.'}</p>
        {(empty.length > 0 || later.length > 0) && <>{grid(true)}<p style={{ fontSize: 12 }}>흰색 안 품 · 빨간 점 나중에 볼 문제</p></>}
        <div class="acts"><button class="primary-btn" onClick={() => setDlg('')}>더 풀기</button><button class="primary-btn ghost" onClick={submit}>제출하고 채점하기</button></div>
      </Dialog>}
      {dlg === 'over' && <Dialog label="시간 끝">
        <h2>시간이 끝났어요</h2>
        <p>{empty.length ? `지금 채점하면 안 푼 ${empty.length}문제는 오답이 돼요. ` : '모든 문제에 답했어요. '}더 풀면 넘긴 시간이 결과에 함께 남아요.</p>
        <div class="acts"><button class="primary-btn" onClick={submit}>지금 채점하기</button><button class="primary-btn ghost" onClick={more}>시간 넘겨 계속 풀기</button></div>
      </Dialog>}
      {dlg === 'restart' && <RestartDialog n={answered} onKeep={() => setDlg('')} onWipe={() => { doneRef.current = true; onRestart(meta.runId); }} />}
    </div>
  );
}
