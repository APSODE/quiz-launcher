// 문제 풀이 화면 (기존 실행기 renderPlayer · renderResult 동작을 옮김).
// 세트를 끝까지 풀었을 때만 세션을 보낸다(설계 5.1). session 이 null 이면 미리보기(기록 안 함).
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Exam, Item, ItemFlag, RankInfo, RawAnswer, ReportType, SessionKind, SessionResult, SetStat } from '@quiz/core';
import { invalidateSetStats } from '../lib/setStats.ts';
import { FLAG_LIMITS, DIFFICULTY_MIN_SOLVERS } from '@quiz/core';
import { gradeAnswer, gradeNumeric, itemPrint, numericText, type ProgressAnswer } from '@quiz/core';
import { choiceByKey, focusChoice, NumericInputs, NumericResult, NumericTables, numRaw, numVals } from './Numeric.tsx';
import { submitSessionQueued, api, ApiError } from '../api.ts';
import { pct } from '../lib/util.ts';
import { keyAction, keyEventUsable, enterUsable, keyHintText, type KeyAct } from '../lib/keys.ts';
import { ItemActionBar, ItemExtras } from './ItemExtras.tsx';
import { DifficultyBadge, ScopeBadge } from './DifficultyBadge.tsx';
import { toast } from '../state.ts';
import { FlagControl, FlagList, loadFlags, saveFlags } from './Flags.tsx';
import { EssayInput, EssayPrimary, EssayResult, essayScore, useEssayActions, type EssayRun } from './Essay.tsx';
import { RichText, hasCode, plainLead } from './RichText.tsx';
import { essayOffText, essayStatus, loadEssayStats, watchEssayStatus } from '../lib/essay.ts';
import type { EssayJobView } from '@quiz/core';
import { agoAt, clearProgress, saveProgress } from '../lib/progress.ts';
import { Dialog } from './Dialog.tsx';
import { AskChat, AskSheet, IconAsk, useWide } from './AskChat.tsx';
import { isHidden } from '../lib/hidden.ts';
import { symText } from './SymText.tsx';

export type PlayItem = Item & { setPath: string };
export interface SessionCtx { kind: SessionKind; subject: string; exam: Exam; setPath?: string; reviewBatchId?: number }
/** 끝없이 풀기: 확인한 답 하나 */
export interface EndlessAnswer { item: PlayItem; raw: RawAnswer; ok: boolean; guess: boolean; peek: boolean }
/** 끝없이 풀기 모드: 결과 화면 없이 묶음(items)을 다 풀면 onBundle 로 답을 넘기고 다음 묶음을 받아 이어 간다.
 *  기록 저장 · 출제 차례 · 숫자는 부르는 쪽(EndlessPlay)이 맡고, Player 는 문항 풀이 화면만 그린다 */
export interface EndlessMode {
  /** 띠의 '그만두기' 줄 아래(숫자 칸 · 한 바퀴 줄 · 다시 나온 문제 표시). i = 이번 묶음 안 번호 */
  head: (i: number, revealed: boolean, ok: boolean) => preact.ComponentChildren;
  /** 문항 줄: 전체 번호 · 왜 나왔는지(안 푼 문제 등, 다시 나온 문제면 null) · 보고 맞힌 문제라 나왔는지(색) */
  tags: (i: number) => { no: number; why: string | null; peek?: boolean };
  aside: preact.ComponentChildren;
  /** 본문 위 안내(한 바퀴 다 돎 등) · 휴대폰에서 아래에 보일 저장 줄 */
  banner?: preact.ComponentChildren;
  footer?: preact.ComponentChildren;
  backLabel: string;
  onReveal: (i: number, item: PlayItem, raw: RawAnswer, ok: boolean) => void;
  /** 묶음을 다 풀었을 때: 답(찍었어요 · 보고 풀었어요 포함)을 넘기고 다음 묶음을 받는다 */
  onBundle: (answers: EndlessAnswer[]) => PlayItem[];
  /** 그만두기(Esc 포함): 이번 묶음에서 확인한 답까지 넘긴다 */
  onQuit: (answers: EndlessAnswer[]) => void;
}

interface Props {
  title: string;
  subtitle?: string;
  items: PlayItem[];
  session: SessionCtx | null;
  backLabel?: string;
  onBack: () => void;
  /** 첫 문제에 답하기 전에만 카드 위에 보이는 영역(예: 난이도 필터) */
  beforeStart?: preact.ComponentChildren;
  /** 미리 풀어보기에서 문항 '부적절' 표시 켜기: 표시는 storageKey 로 이 브라우저에 저장, 결과 화면의 반려 버튼이 onReject(표시 목록) */
  flagging?: { storageKey: string; rejectLabel: string; onReject: (flags: ItemFlag[]) => void };
  /** 이 세트의 내 이전 풀이 기록(세트 풀이일 때). null = 아직 안 풀었음, undefined = 모름 */
  history?: SetStat | null;
  /** 이어서 풀기: items 는 이미 푼 문항이 앞에 오게 정렬돼 있고, answers 는 그 앞부분의 답(같은 순서) */
  resume?: { runId: string; startedAt: number; savedAt: number; answers: ProgressAnswer[]; jobs: Map<string, EssayJobView> };
  /** '처음부터 풀기': 풀던 기록을 지우고 새로 연다 */
  onRestart?: () => void;
  /** 시험 모드로 다 푼 답안: 열자마자 채점 · 기록하고 결과 화면부터 보여 준다. note = 걸린 시간 줄 */
  exam?: { runId: string; startedAt: number; raws: RawAnswer[]; note: preact.ComponentChildren; onAgain: () => void };
  /** 결과 화면 단추 묶음 맨 위(복습 진행) · '다시 풀기' 대신 쓸 주 단추(다음 N문항) */
  resultTop?: preact.ComponentChildren;
  next?: { label: string; go: () => void } | null;
  /** 이 풀이의 기록을 저장했을 때 (대기열에 넣었으면 null) */
  onSaved?: (r: SessionResult | null) => void;
  /** 풀이 중 ↔ 결과 화면 */
  onPhase?: (finished: boolean) => void;
  /** 끝없이 풀기 (session.kind = 'endless') */
  endless?: EndlessMode;
}

interface Run { items: PlayItem[]; session: SessionCtx | null; label: string; startedAt: number; id: string; hist?: SetStat | null; /** 시험 모드로 푼 답안 */ exam?: boolean }
interface St { idx: number; raws: RawAnswer[]; oks: boolean[]; revealed: boolean; selected: RawAnswer; input: string; /** 계산형: 칸별 입력(칸 순서) */ nums: (string | null)[]; showHint: boolean; finished: boolean; /** '찍었어요' 표시한 자리(items 순서) */ guessed: number[];
  /** '보고 풀었어요' 표시한 자리(답 내기 전에도 켤 수 있음, 찍었어요와 둘 중 하나만). 맞힌 답에서만 기록에 남는다 */ peeked: number[] }
const fresh = (): St => ({ idx: 0, raws: [], oks: [], revealed: false, selected: null, input: '', nums: [], showHint: false, finished: false, guessed: [], peeked: [] });
type MarkKind = 'guess' | 'peek';
/** 저장 · 제출할 표시 (보고 풀었어요가 우선. 틀린 답의 표시는 서버가 버린다) */
const markOf = (s: St, i: number): { peek?: true; guess?: true } => s.peeked.includes(i) ? { peek: true } : s.guessed.includes(i) ? { guess: true } : {};
type Resume = NonNullable<Props['resume']>;
/** 이어서 풀기: 마지막으로 확인한 다음 문항부터. 다 확인해 두고 나갔으면 마지막 문항의 해설부터 */
function resumed(items: PlayItem[], r: Resume): St {
  const raws = r.answers.map((a) => a.raw), n = raws.length, end = n >= items.length;
  const last = end ? raws[n - 1] : null;
  return { ...fresh(), idx: end ? n - 1 : n, raws, oks: raws.map((x, i) => gradeAnswer(items[i], x)), revealed: end, selected: last, input: typeof last === 'string' ? last : '', guessed: r.answers.flatMap((a, i) => a.guess && !a.peek ? [i] : []), peeked: r.answers.flatMap((a, i) => a.peek ? [i] : []) };
}
function resumedEssays(r: Resume): Record<number, EssayRun> {
  const m: Record<number, EssayRun> = {};
  r.answers.forEach((a, i) => { const job = r.jobs.get(a.itemId); if (job) m[i] = { kind: 'job', job }; else if (a.skipped) m[i] = { kind: 'skipped' }; });
  return m;
}

export function KeyHint({ act }: { act: KeyAct }) { const t = keyHintText(act); return t ? <span class="key-hint">{t}</span> : null; }
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const KIND: Record<Item['type'], string> = { ox: 'OX', choice: '객관식', short: '단답', essay: '서술형', numeric: '계산형' };
/** 분류 · 난이도 · 범위 밖 의심 (띠 위 · 결과 줄에서 같은 모양) */
export function Meta({ it }: { it: Item }) {
  return <>{it.category}{' · '}<DifficultyBadge item={it} />{it.outOfScope?.length ? <>{' · '}<ScopeBadge reasons={it.outOfScope} /></> : null}</>;
}

export function answerText(q: Item): string {
  if (q.type === 'ox') return q.answer ? 'O' : 'X';
  if (q.type === 'choice') return q.answerIndex != null && q.answerIndex >= 0 && q.choices ? `${q.answerIndex + 1}. ${q.choices[q.answerIndex]}` : '(정답 오류)';
  if (q.type === 'numeric') return numericText(q);
  return (q.answers && q.answers[0]) || '';
}
export function rawText(q: Item, raw: RawAnswer): string {
  if (q.type === 'numeric') return raw == null ? '(미입력)' : numericText(q, raw);
  if (raw === null || raw === undefined || raw === '') return '(미입력)';
  if (q.type === 'ox') return raw ? 'O' : 'X';
  if (q.type === 'choice' && typeof raw === 'number' && q.choices) return `${raw + 1}. ${q.choices[raw] ?? ''}`;
  if (q.type === 'essay') return String(raw);
  return String(raw);
}

/** 오른쪽 카드 아래 칸: 다음 순위까지 몇 문제. 리더보드 = 서로 다른 문항을 몇 개 풀었는지(끝까지 푼 세트 · 복습만) */
/** 이번 풀이에서 새로 푼 문항 수(plus) · 아직 안 푼 새 문항 수(more) */
function rankProgress(info: RankInfo, items: PlayItem[], answered: number) {
  const unseen = new Set(info.newItemIds);
  const done = new Set<string>(), left = new Set<string>();
  items.forEach((it, i) => { if (unseen.has(it.itemId)) (i < answered ? done : left).add(it.itemId); });
  for (const id of done) left.delete(id);
  return { plus: done.size, more: left.size };
}

/** 휴대폰 전용 알약: 오른쪽 카드가 숨겨지는 폭에서만 보임(CSS). 누르면 RankPanel 을 아래 시트로 */
function RankPill({ info, items, answered, kind, small, onOpen }: { info: RankInfo; items: PlayItem[]; answered: number; kind: SessionKind; small?: boolean; onOpen: () => void }) {
  const { plus } = rankProgress(info, items, answered);
  const { me, ahead, behind } = info;
  let cls = '', rk = '—', text: preact.ComponentChildren;
  if (kind === 'partial') { cls = ' off'; text = <span>순위 미반영</span>; }
  else if (!me) { cls = ' off'; text = <b>끝내면 순위 등록</b>; }
  else if (!ahead) { rk = '1위'; text = behind ? <b>2위와 <span class="n">{me.solved + plus - behind.solved}</span> 차이</b> : <b>1위</b>; }
  else {
    rk = `${me.rank}위`;
    const rest = Math.max(0, ahead.solved - me.solved + 1 - plus);
    if (rest === 0) { cls = ' hot win'; text = <b>끝내면 {ahead.rank}위</b>; }
    else { if (rest <= 3) cls = ' hot'; text = <b>{ahead.rank}위까지 <span class="n">{rest}</span>{rest <= 3 ? '!' : ''}</b>; }
  }
  return <button type="button" class={'rank-pill' + cls + (small ? ' sm' : '')} aria-label="리더보드 순위 안내 열기" onClick={onOpen}>
    <span class="rk">{rk}</span>{text}<span class="chev" aria-hidden="true">›</span>
  </button>;
}

function RankPanel({ info, items, answered, kind }: { info: RankInfo; items: PlayItem[]; answered: number; kind: SessionKind }) {
  const { plus, more } = rankProgress(info, items, answered);
  const when = kind === 'review' ? '복습을 끝내면 반영' : kind === 'endless' ? '끝내면 반영 · 같은 문제는 하루 한 번만 세요' : '세트를 끝내면 반영';
  const head = <div class="rank-head">리더보드<a href="/leaderboard">전체 보기</a></div>;
  if (kind === 'partial') return <div class="rank-sec">{head}<p class="rank-note">일부 문제만 푸는 중이라 이 풀이는 순위에 들어가지 않아요. 세트 전체를 풀거나 복습을 끝내야 반영돼요.</p></div>;
  const { me, ahead, behind } = info;
  const mine = (me?.solved ?? 0) + plus;
  let big: preact.ComponentChildren, bar = 0, foot = '';
  if (!me) {
    big = <span class="rank-big">끝내면 리더보드에 올라요</span>;
  } else if (!ahead) {
    big = <><span class="rank-big">1위</span>{behind && <span class="rank-sub">2위와 <b class="m">{mine - behind.solved}</b>문제 차이</span>}</>;
    bar = 1;
  } else {
    const need = ahead.solved - me.solved + 1, rest = Math.max(0, need - plus);
    big = rest > 0
      ? <><span class="rank-big">{ahead.rank}위까지</span><b class="rank-num m">{rest}</b><span class="rank-unit">문제</span></>
      : <span class="rank-big">끝까지 풀면 {ahead.rank}위</span>;
    bar = Math.min(1, plus / need);
    foot = rest === 0 ? '' : more >= rest ? `아직 안 푼 문항이 ${more}개 남았어요. 끝까지 풀면 ${ahead.rank}위가 돼요.`
      : more > 0 ? `남은 새 문항 ${more}개를 다 풀어도 ${rest - more}문제가 더 필요해요.` : '';
  }
  if (!plus && !more) foot = '이 풀이는 모두 이미 푼 문항이라 푼 문제 수는 그대로예요.';
  const row = (r: { rank: number; nickname: string; solved: number }, isMe = false) => (
    <div class={'rank-row' + (isMe ? ' me' : '')} key={r.rank}>
      <span class="m">{pad2(r.rank)}</span>{isMe ? <b>나</b> : <span class="nick">{r.nickname}</span>}
      <span class="m">{isMe ? <><b>{r.solved}</b>{plus > 0 && <span class="plus"> +{plus}</span>}</> : r.solved}</span>
    </div>);
  return (
    <div class="rank-sec">
      {head}
      <div class="rank-line">{big}</div>
      {me && <div class="rank-bar" aria-hidden="true"><span style={{ width: `${Math.round(bar * 100)}%` }} /></div>}
      <p class="rank-note">{plus > 0 ? <>이번 풀이 새 문항 <b class="m plus">+{plus}</b> · {when}</> : me ? when : `${kind === 'review' ? '복습을' : '세트를'} 끝까지 풀면 푼 문제 수가 기록돼요.`}</p>
      {me && <div class="rank-ladder">{ahead && row(ahead)}{row(me, true)}{behind && row(behind)}</div>}
      {foot && <p class="rank-note">{foot}</p>}
    </div>
  );
}

export function Player({ title, subtitle, items, session, backLabel, onBack, beforeStart, flagging, history, resume, onRestart, exam, resultTop, next: nextUp, onSaved, onPhase, endless }: Props) {
  const endlessRef = useRef(endless); endlessRef.current = endless;
  const [run, setRun] = useState<Run>(() => ({
    items, session, label: exam ? title + ' · 시험 모드' : title, startedAt: exam?.startedAt ?? resume?.startedAt ?? Date.now(), id: exam?.runId ?? resume?.runId ?? crypto.randomUUID(), hist: history, exam: !!exam,
  }));
  const historyRef = useRef(history); historyRef.current = history;
  // 기록을 늦게 받았으면 풀기 시작 전 값으로 고정 (저장 뒤 새 기록과 비교하지 않게)
  useEffect(() => { if (history !== undefined && runRef.current.hist === undefined && !stRef.current.raws.length) setRun((r) => ({ ...r, hist: history })); }, [history]);
  const [st, setSt] = useState<St>(() => exam ? { ...fresh(), idx: items.length - 1, raws: exam.raws, oks: items.map((it, i) => gradeAnswer(it, exam.raws[i])), revealed: true, finished: true }
    : resume ? resumed(items, resume) : fresh());
  const [askRestart, setAskRestart] = useState(false);
  const askRef = useRef(false); askRef.current = askRestart;
  const [rank, setRank] = useState<RankInfo | null>(null);
  const [rankSheet, setRankSheet] = useState(false);
  const rankSheetRef = useRef(false); rankSheetRef.current = rankSheet;
  // AI에게 물어보기: 열어 둔 문항 번호. 풀이 화면은 지금 문항, 결과 화면은 고른 문항
  const [askAt, setAskAt] = useState<number | null>(null);
  const askAtRef = useRef<number | null>(null); askAtRef.current = askAt;
  const wide = useWide(), wideRef = useRef(wide); wideRef.current = wide;
  useEffect(() => { setAskAt(null); }, [run.id, st.idx, st.finished]);
  useEffect(() => {
    setRank(null); setRankSheet(false);
    if (!run.session || endlessRef.current) return;   // 끝없이 풀기는 순위 안내 대신 묶음 기록을 보여 준다
    let live = true;
    api.rank(run.items.map((it) => it.itemId)).then((r) => { if (live) setRank(r); }, () => { /* 순위 안내는 없어도 풀이에 지장 없음 */ });
    return () => { live = false; };
  }, [run.id]);
  const [saved, setSaved] = useState<{ state: 'idle' | 'saving' | 'saved' | 'queued' | 'error'; result?: SessionResult; error?: string }>({ state: 'idle' });
  const [pinned, setPinned] = useState<Set<string> | null>(null);   // null = 목록을 받는 중
  useEffect(() => {
    if (!session) return;
    let live = true;
    api.pins(session.subject).then((p) => { if (live) setPinned(new Set(p)); }, () => { if (live) setPinned(new Set()); });
    return () => { live = false; };
  }, [session?.subject]);
  // 서술형: 문항 번호(이번 풀이 안) → 진행. 서술형 점수는 객관식 점수와 따로 센다(리더보드 · 정답률에 안 들어감)
  const [essays, setEssays] = useState<Record<number, EssayRun>>(() => resume ? resumedEssays(resume) : {});
  const hasEssays = run.items.some((it) => it.type === 'essay');
  useEffect(() => (hasEssays && run.session ? watchEssayStatus() : undefined), [hasEssays, !!run.session]);
  const setEssayJob = (i: number) => (job: EssayJobView) => setEssays((m) => ({ ...m, [i]: { kind: 'job', job } }));
  const stRef = useRef(st); stRef.current = st;
  const runRef = useRef(run); runRef.current = run;
  const essaysRef = useRef(essays); essaysRef.current = essays;
  const shortRef = useRef<HTMLTextAreaElement>(null);
  const [flags, setFlagsState] = useState<ItemFlag[]>(() => flagging ? loadFlags(flagging.storageKey) : []);
  const flagOf = (itemId: string) => flags.find((f) => f.itemId === itemId);
  const writeFlags = (next: ItemFlag[]) => { setFlagsState(next); if (flagging) saveFlags(flagging.storageKey, next); };
  // 번호는 세트 원래 순서(틀린 문제만 다시 풀어도 같은 번호)
  const setFlag = (it: PlayItem, type: ReportType, note: string) => writeFlags([
    ...flags.filter((f) => f.itemId !== it.itemId),
    { itemId: it.itemId, no: items.findIndex((x) => x.itemId === it.itemId) + 1, question: it.question.slice(0, FLAG_LIMITS.question), type, note },
  ].sort((a, b) => a.no - b.no));
  const editFlag = (itemId: string, type: ReportType, note: string) => writeFlags(flags.map((f) => f.itemId === itemId ? { ...f, type, note } : f));
  const clearFlag = (itemId: string) => writeFlags(flags.filter((f) => f.itemId !== itemId));
  const flagCtl = (it: PlayItem) => flagging
    ? <FlagControl key={'fl' + it.itemId} flag={flagOf(it.itemId)} onSave={(t, n) => setFlag(it, t, n)} onClear={() => clearFlag(it.itemId)} />
    : null;
  const flaggedIds = new Set(flags.map((f) => f.itemId));

  const total = run.items.length;
  const q = run.items[st.idx];

  useEffect(() => { onPhase?.(st.finished); }, [st.finished]); // eslint-disable-line react-hooks/exhaustive-deps
  // 이어서 풀기: 세트 전체 풀이에서 답을 확인할 때마다 저장. 미리보기 · 부분 풀이 · 복습은 저장하지 않는다
  const keep = run.session?.kind === 'set' && !run.exam && !st.finished ? run.session.setPath : undefined;
  const mark = `${run.id}:${st.raws.length}:${st.guessed.join()}:${st.peeked.join()}`;
  const savedMark = useRef(resume ? mark : '');
  useEffect(() => {
    if (!keep || !st.raws.length || savedMark.current === mark) return;
    savedMark.current = mark;
    saveProgress({
      setPath: keep, runId: run.id, startedAt: run.startedAt,
      answers: st.raws.map((raw, i) => {
        const it = run.items[i], er = essaysRef.current[i];
        return { itemId: it.itemId, raw, print: itemPrint(it), ...markOf(st, i), ...(er?.kind === 'job' ? { essayJob: er.job.id } : er?.kind === 'skipped' ? { skipped: true } : {}) };
      }),
    });
  }, [keep, mark]); // eslint-disable-line react-hooks/exhaustive-deps
  // 시험 모드 답안: 열자마자 한 번 채점을 맡기고 기록한다
  const examSent = useRef(false);
  useEffect(() => {
    if (!exam || examSent.current) return;
    examSent.current = true;
    void finish(stRef.current);
    void gradeEssays();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const gradeEssays = async () => {
    const list = runRef.current.items.map((it, i) => ({ it, i })).filter(({ it }) => it.type === 'essay');
    let off = 0;
    for (const { it, i } of list) {
      const ans = String(stRef.current.raws[i] ?? '').trim();
      try { const job = ans ? await api.essayGrade(it.itemId, ans) : await api.essayGiveup(it.itemId); setEssayJob(i)(job); }
      catch { off++; setEssays((m) => ({ ...m, [i]: { kind: 'skipped' } })); }
    }
    if (off) toast(`서술형 ${off}문항은 지금 채점할 수 없어 점수에서 뺐어요.`, 'info');
    loadEssayStats();
  };
  /** 찍었어요(맞힌 문항에서만) · 보고 풀었어요(답 내기 전에도): 둘 중 하나만, 다시 누르면 꺼짐 */
  const toggleMark = (kind: MarkKind) => {
    const s = stRef.current, i = s.idx, on = (kind === 'guess' ? s.guessed : s.peeked).includes(i);
    const guessed = s.guessed.filter((x) => x !== i), peeked = s.peeked.filter((x) => x !== i);
    if (!on) (kind === 'guess' ? guessed : peeked).push(i);
    setSt({ ...s, guessed, peeked });
  };

  const answer = (raw: RawAnswer) => {
    const s = stRef.current, cur = runRef.current.items[s.idx];
    if (s.revealed || s.finished || !cur) return;
    const ok = gradeAnswer(cur, raw);
    setSt({ ...s, revealed: true, selected: raw, raws: [...s.raws, raw], oks: [...s.oks, ok] });
    endlessRef.current?.onReveal(s.idx, cur, raw, ok);
  };
  /** 끝없이 풀기: 이번 묶음에서 확인한 답 */
  const endlessAnswers = (s: St): EndlessAnswer[] => runRef.current.items.slice(0, s.raws.length)
    .map((item, i) => ({ item, raw: s.raws[i] ?? null, ok: !!s.oks[i], guess: !!s.oks[i] && s.guessed.includes(i) && !s.peeked.includes(i), peek: !!s.oks[i] && s.peeked.includes(i) }));
  const quit = () => { const e = endlessRef.current; if (e) e.onQuit(endlessAnswers(stRef.current)); };
  /** OX: 고르기만 (채점은 확인 때). 같은 쪽을 다시 누르면 고름 취소 */
  const pick = (v: boolean) => {
    const s = stRef.current;
    if (s.revealed || s.finished) return;
    setSt({ ...s, selected: s.selected === v ? null : v });
  };
  /** 정답 확인 · 제출 — 안 고르거나 비워 둬도 된다(오답 처리) */
  const confirm = () => {
    const s = stRef.current, cur = runRef.current.items[s.idx];
    if (s.revealed || s.finished || !cur) return;
    if (cur.type === 'ox') answer(s.selected);
    else if (cur.type === 'choice') answer(null);
    else if (cur.type === 'short') answer(s.input.trim() ? s.input : null);
    else if (cur.type === 'numeric') answer(numRaw(numVals(cur, s.nums)));
  };
  /** 서술형: 결과를 보여 줄 준비(채점 끝 · 모르겠음 · 기다리지 않고 넘어감 · 미리보기) */
  const essayReveal = (er: EssayRun, ans: string) => {
    const i = stRef.current.idx;
    setEssays((m) => ({ ...m, [i]: er }));
    answer(ans || null);
  };
  /** 서술형 건너뛰기(채점기 꺼짐): 점수에서 빼고 바로 다음 문항 */
  const skipEssay = () => {
    const s = stRef.current;
    if (s.revealed || s.finished) return;
    setEssays((m) => ({ ...m, [s.idx]: { kind: 'skipped' } }));
    const raws = [...s.raws, null], oks = [...s.oks, false], idx = s.idx + 1;
    if (idx >= runRef.current.items.length) { const ns = { ...s, raws, oks, revealed: true, finished: true }; setSt(ns); finish(ns); }
    else setSt({ ...s, raws, oks, idx, revealed: false, selected: null, input: '', nums: [], showHint: false });
  };
  const next = () => {
    const s = stRef.current;
    if (!s.revealed) return;
    const idx = s.idx + 1;
    const e = endlessRef.current;
    if (idx >= runRef.current.items.length && e) {
      // 끝없이 풀기: 결과 화면 없이 다음 묶음으로
      const list = e.onBundle(endlessAnswers(s));
      if (!list.length) return;   // 남은 문항 없음(모두 숨김): onBundle 이 요약으로 넘긴다
      setRun((r) => ({ ...r, items: list, startedAt: Date.now(), id: crypto.randomUUID() }));
      setSt(fresh());
      window.scrollTo(0, 0);
    } else if (idx >= runRef.current.items.length) { setSt({ ...s, finished: true }); finish(s); }
    else setSt({ ...s, idx, revealed: false, selected: null, input: '', nums: [], showHint: false });
  };
  const finish = async (s: St) => {
    const r = runRef.current;
    if (!r.session) return;
    if (r.items.some((it) => it.type === 'essay')) loadEssayStats();
    // 끝낸 풀이의 이어서 풀기 기록은 세션을 보냈거나 대기열에 둔 뒤에 지운다
    const clear = () => { if (r.session?.kind === 'set' && r.session.setPath) void clearProgress(r.session.setPath, r.id); };
    if (!r.items.some((it) => it.type !== 'essay')) { setSaved({ state: 'idle' }); clear(); return; }   // 서술형만: 풀이 기록 대신 채점 기록만 남는다
    setSaved({ state: 'saving' });
    try {
      const res = await submitSessionQueued({
        clientSessionId: r.id, kind: r.session.kind, subject: r.session.subject, exam: r.session.exam,
        setPath: r.session.kind === 'set' ? r.session.setPath : undefined,
        reviewBatchId: r.session.kind === 'review' ? r.session.reviewBatchId : undefined,
        startedAt: r.startedAt, finishedAt: Date.now(),
        answers: r.items.map((it, i) => ({ itemId: it.itemId, raw: s.raws[i] ?? null, ...markOf(s, i) })),
      });
      setSaved(res ? { state: 'saved', result: res } : { state: 'queued' });
      if (res?.counted && r.session.kind === 'set') invalidateSetStats();
      onSaved?.(res);
    } catch (e) {
      setSaved({ state: 'error', error: e instanceof ApiError ? e.message : String(e) });
    }
    clear();
    api.pins(r.session.subject).then((p) => setPinned(new Set(p)), () => { /* 무시 */ });
  };
  const restart = (all: PlayItem[], kind: SessionKind, label: string) => {
    const base = runRef.current.session;
    const list = base ? all.filter((it) => !isHidden(it.itemId)) : all;   // 이번 풀이에서 숨긴 문제는 다시 풀 때 뺀다
    if (!list.length) { toast('남은 문제를 모두 숨겼어요.', 'info'); return; }
    setRun({ items: list, session: base ? { kind, subject: base.subject, exam: base.exam, setPath: kind === 'set' ? base.setPath : undefined } : null, label, startedAt: Date.now(), id: crypto.randomUUID(), hist: historyRef.current });
    setSt(fresh()); setSaved({ state: 'idle' }); setEssays({});
    window.scrollTo(0, 0);
  };
  const restartSame = () => {
    const r = runRef.current;
    // 세트는 다시 다 풀면 다시 반영된다. 복습 · 부분 풀이를 다시 풀면 부분 풀이(partial)로 기록
    restart(r.items, r.session?.kind === 'set' ? 'set' : 'partial', r.label);
  };
  /** 틀린 문제만 다시 풀기: 틀린 문제 · 보고 맞힌 문제 · 만점이 아닌 서술형 */
  const retryList = (r: Run, s: St, es: Record<number, EssayRun>) => r.items.filter((it, i) => it.type === 'essay'
    ? (es[i]?.kind !== 'job' || (essayScore(es[i]) ?? 0) < (it.points ?? 0)) : !s.oks[i] || s.peeked.includes(i));
  const retryWrong = () => {
    const r = runRef.current;
    const wrong = retryList(r, stRef.current, essaysRef.current);
    if (wrong.length) restart(wrong, 'partial', r.label + ' · 틀린 문제');
  };
  const togglePin = async (itemId: string) => {
    const r = runRef.current; if (!r.session) return;
    const on = !pinned?.has(itemId);
    try {
      await api.setPins(r.session.subject, [itemId], on);
      setPinned((cur) => { const n = new Set(cur); if (on) n.add(itemId); else n.delete(itemId); return n; });
    } catch (e) { toast((e as Error).message, 'err'); }
  };

  /** 결과 화면의 주 단추(Enter): 다음 복습 · 시험 다시 보기 · 다시 풀기 */
  const again = () => nextUp ? nextUp.go() : run.exam && exam ? exam.onAgain() : restartSame();
  const againRef = useRef(again); againRef.current = again;

  // 단축키 · Enter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = stRef.current, cur = runRef.current.items[s.idx];
      if (rankSheetRef.current) { if (e.key === 'Escape') { e.preventDefault(); setRankSheet(false); } return; }
      if (askRef.current) return;
      if (askAtRef.current != null) {
        if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); setAskAt(null); return; }
        if (!wideRef.current) return;   // 아래 시트가 화면을 덮고 있는 동안
      }
      if (e.key === 'Escape' && endlessRef.current && !e.isComposing) { e.preventDefault(); quit(); return; }
      if (e.key === 'Enter') {
        if (!enterUsable(e)) return;
        if (s.finished) { e.preventDefault(); againRef.current(); }
        else if (s.revealed) { e.preventDefault(); next(); }
        else if (cur && (cur.type === 'short' || cur.type === 'ox' || cur.type === 'numeric')) { e.preventDefault(); confirm(); }
        return;
      }
      if (!keyEventUsable(e) || s.finished || s.revealed || !cur) return;
      const act = keyAction(e.code); if (!act) return;
      if (cur.type === 'ox' && (act === 'o' || act === 'x')) { e.preventDefault(); pick(act === 'o'); }
      else if (cur.type === 'choice' && act[0] === 'c') { const i = +act.slice(1) - 1; if (cur.choices && i < cur.choices.length) { e.preventDefault(); answer(i); } }
      else if (cur.type === 'numeric') {
        const nums = numVals(cur, s.nums), c = choiceByKey(cur, nums, act);
        if (c) { e.preventDefault(); nums[c.field] = c.value; setSt({ ...s, nums }); focusChoice(c.field, c.opt); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (q && q.type === 'short' && !st.revealed) shortRef.current?.focus(); }, [st.idx, st.revealed, run]); // eslint-disable-line

  // 서술형 합계: 채점 끝난 점수 / (건너뛴 문항을 뺀) 만점
  const essayIdx = run.items.map((it, i) => it.type === 'essay' ? i : -1).filter((i) => i >= 0);
  const essaySum = essayIdx.reduce((a, i) => a + (essayScore(essays[i]) ?? 0), 0);
  const essayMaxSum = essayIdx.reduce((a, i) => a + (essays[i]?.kind === 'skipped' ? 0 : run.items[i].points ?? 0), 0);
  const essaySkipped = essayIdx.filter((i) => essays[i]?.kind === 'skipped').length;
  const essayPending = essayIdx.filter((i) => { const e = essays[i]; return e?.kind === 'job' && (e.job.status === 'pending' || e.job.status === 'grading'); });
  const objTotal = total - essayIdx.length;

  // 결과 화면에서 아직 채점 중인 서술형을 2초마다 확인
  useEffect(() => {
    if (!st.finished || !essayPending.length) return;
    const t = setInterval(() => {
      for (const i of essayPending) { const e = essaysRef.current[i]; if (e?.kind === 'job') api.essayJob(e.job.id).then(setEssayJob(i), () => { /* 다음 번에 */ }); }
    }, 2000);
    return () => clearInterval(t);
  }, [st.finished, essayPending.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  // 훅이라 조기 반환(문항 없음 · 결과 화면) 앞에서 부른다
  const essayAct = useEssayActions({ item: q, preview: !run.session, run: essays[st.idx], input: st.input, onJob: setEssayJob(st.idx), onReveal: essayReveal });

  if (!total) return (
    <div class="page narrow" style={{ paddingTop: 40 }}>
      <div class="panel"><p style={{ marginBottom: 12 }}>문항이 없습니다.</p><button class="primary-btn" onClick={onBack}>돌아가기</button></div>
    </div>
  );

  const back = <button class="back" onClick={onBack}>← {backLabel || '돌아가기'}</button>;
  const titleLine = run.label + (subtitle ? ' — ' + subtitle : '');
  // 세트를 처음부터 다 풀 때만: 몇 번째 풀이인지 · 지난번 점수
  const hist = run.hist !== undefined ? run.hist : history;
  const fullSet = run.session?.kind === 'set' && hist !== undefined;
  const histLine = fullSet;

  if (st.finished) {
    const score = st.oks.filter(Boolean).length;
    const onlyEssay = objTotal === 0;
    const p = onlyEssay ? pct(essaySum, essayMaxSum) : pct(score, objTotal);
    const wrongN = st.oks.filter((x, i) => !x && run.items[i].type !== 'essay').length;
    const isPeek = (i: number) => !!st.oks[i] && st.peeked.includes(i) && run.items[i].type !== 'essay';
    const peekN = run.items.filter((_, i) => isPeek(i)).length;
    const grade = wrongN === 0 ? '전부 맞혔어요.' : p >= 70 ? (peekN ? `잘 했어요. 틀린 ${wrongN}문제와 보고 맞힌 ${peekN}문제만 다시 보면 돼요.` : `잘 했어요. 틀린 ${wrongN}문제만 다시 보면 돼요.`) : p >= 50 ? '조금 더 복습이 필요해요.' : '개념을 다시 정리해 보세요.';
    const idx = run.items.map((it, i) => ({ it, i }));
    const wrongs = idx.filter(({ it, i }) => !st.oks[i] && it.type !== 'essay');
    const peeks = idx.filter(({ i }) => isPeek(i));
    const rights = idx.filter(({ it, i }) => st.oks[i] && it.type !== 'essay' && !isPeek(i));
    const retryN = retryList(run, st, essays).length;
    const essayRows = idx.filter(({ it }) => it.type === 'essay');
    const detail = (it: PlayItem, i: number) => it.type === 'essay' ? (
      <div class="det">
        <span class="meta"><Meta it={it} /></span>
        {st.raws[i] != null && <div class="essay-mine"><span class="k">내 답</span><p>{String(st.raws[i])}</p></div>}
        <EssayResult item={it} run={essays[i]} onJob={setEssayJob(i)} />
        <ItemExtras itemId={it.itemId} setPath={it.setPath} disabled={!run.session} />
      </div>
    ) : (
      <div class="det">
        <span class="meta"><Meta it={it} />{st.guessed.includes(i) && st.oks[i] && !isPeek(i) ? ' · 찍었어요' : ''}{isPeek(i) ? <>{' · '}<span class="peek-tag">보고 맞힘</span></> : null}</span>
        {it.type === 'choice' && it.choices && <span class="muted" style={{ fontSize: 13 }}>{symText(it.choices.map((c, k) => `${k + 1}. ${c}`).join('   '))}</span>}
        {it.type === 'numeric' ? <><NumericTables q={it} light /><div class="num-res"><NumericResult q={it} raw={st.raws[i]} /></div></> : <div class="ans-row">
          <span class={'ans ' + (isPeek(i) ? 'pk' : 'ok')}><span class="k">정답</span><b>{symText(answerText(it))}</b></span>
          {!st.oks[i] && <span class="ans ng"><span class="k">내 답</span><b>{symText(rawText(it, st.raws[i]) || '(안 씀)')}</b></span>}
        </div>}
        {it.explanation && <span class="ex"><RichText text={it.explanation} /></span>}
        {it.source && <span class="source-line">출처 {it.source}</span>}
        {flagCtl(it)}
        <ItemExtras itemId={it.itemId} setPath={it.setPath} disabled={!run.session}
          lead={run.session ? <>
            <button class={askAt === i ? 'on' : ''} aria-expanded={askAt === i} disabled={saved.state === 'saving'} onClick={() => setAskAt(askAt === i ? null : i)}>{askAt === i ? 'AI 닫기' : 'AI에게 물어보기'}</button>
            <button class={pinned?.has(it.itemId) ? 'on' : ''} onClick={() => togglePin(it.itemId)}>{pinned?.has(it.itemId) ? '다시 풀 목록에서 빼기' : '다시 풀 목록에 넣기'}</button>
          </> : null} />
        {askAt === i && run.session && (wide
          ? <AskChat key={i} itemId={it.itemId} raw={st.raws[i] ?? null} onClose={() => setAskAt(null)} />
          : <AskSheet onClose={() => setAskAt(null)}><AskChat key={i} itemId={it.itemId} raw={st.raws[i] ?? null} onClose={() => setAskAt(null)} /></AskSheet>)}
      </div>
    );
    // 번호 칸 → 그 문항으로 (맞힌 문항은 펼침)
    const jump = (i: number) => {
      const el = document.getElementById('r-' + i);
      if (!el) return;
      if (el instanceof HTMLDetailsElement) el.open = true;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    };
    return (
      <div class="play">
        <section class="pband rband"><div class="pband-in">
          <div class="pbar">{back}<span class="m">결과</span></div>
          <span class="title" style={{ marginTop: 6 }}>{titleLine}</span>
          <div class="rhero">
            <div class="rsum">
              {onlyEssay
                ? <div class="qhead" style={{ marginTop: 12 }}><span class="big">{essaySum}</span><span class="qmeta" style={{ fontSize: 16, paddingBottom: 6 }}>/ {essayMaxSum}점 · 서술형</span></div>
                : <div class="qhead" style={{ marginTop: 12 }}><span class="big">{score}</span><span class="qmeta" style={{ fontSize: 16, paddingBottom: 6 }}>/ {objTotal} · {p}점</span></div>}
              {onlyEssay ? <p class="grade">{essayPending.length ? `아직 ${essayPending.length}문항을 채점하고 있어요.` : '기준마다 판정과 모범답안을 확인해 보세요.'}</p> : <p class="grade">{grade}</p>}
              {!onlyEssay && essayIdx.length > 0 && <p class="rhist">서술형 <b class="m">{essaySum}/{essayMaxSum}</b>점{essaySkipped ? ` · 건너뜀 ${essaySkipped}문항(만점에서 뺌)` : ''}{essayPending.length ? ` · 채점 중 ${essayPending.length}` : ''} · 순위 · 정답률에는 안 들어가요</p>}
              {fullSet && saved.state === 'saved' && saved.result?.counted && !saved.result.duplicate && (() => {
                const r = saved.result!, h = hist;
                const best = h ? h.bestScore / (h.bestTotal || 1) : -1, now = r.score / (r.total || 1);
                return <p class="rhist">{!h ? <>첫 풀이 기록이에요.</>
                  : now > best ? <><b class="up">최고 기록 갱신</b> · 이전 최고 <span class="m">{h.bestScore}/{h.bestTotal}</span> · {h.count + 1}번째 풀이</>
                  : <>{h.count + 1}번째 풀이 · 지난번 <span class="m">{h.lastScore}/{h.lastTotal}</span> · 최고 <span class="m">{h.bestScore}/{h.bestTotal}</span></>}</p>;
              })()}
              {run.exam && exam && <p class="rhist">{exam.note}</p>}
              {!onlyEssay && <div class="rcount"><span class="ok">맞음 <b>{objTotal - wrongN - peekN}</b></span>{peekN > 0 && <span class="pk">보고 맞힘 <b>{peekN}</b></span>}<span class="ng">틀림 <b>{wrongN}</b></span></div>}
            </div>
            <div class="rgrid-wrap">
              <div class="rgrid">{st.oks.map((a, i) => { const es = run.items[i].type === 'essay'; return <button type="button" key={i} title={`${i + 1}번 ${es ? '서술형' : isPeek(i) ? '보고 맞힘' : a ? '맞음' : '틀림'} — 눌러서 보기`} class={(es ? (essays[i]?.kind === 'skipped' ? 'es off' : 'es') : isPeek(i) ? 'k' : a ? '' : 'ng') + (flaggedIds.has(run.items[i].itemId) ? ' fl' : '')} onClick={() => jump(i)}>{i + 1}</button>; })}</div>
              <span class="rgrid-hint">번호를 누르면 그 문제로 이동</span>
            </div>
          </div>
        </div></section>
        <div class="page rpage">
          <aside class="rside">
          {run.session ? (
            onlyEssay ? <div class="banner ok"><b>채점 기록을 저장했어요.</b> 서술형 점수는 리더보드 · 정답률 · 복습에 들어가지 않아요.</div> :
            <div class={'banner ' + (saved.state === 'error' ? 'err' : saved.state === 'queued' ? 'warn' : saved.state === 'saved' ? 'ok' : 'info')}>
              {saved.state === 'saving' && '기록 저장 중…'}
              {saved.state === 'saved' && (saved.result?.duplicate ? '이미 저장된 기록입니다.' : saved.result?.counted ? <><b>기록을 저장했어요.</b> 리더보드 · 복습에 반영됩니다.</> : <><b>기록을 저장했어요.</b> 부분 풀이라 오답 분석에만 반영됩니다.</>)}
              {saved.state === 'queued' && '서버에 연결하지 못해 기록을 대기열에 두었어요. 연결되면 자동으로 보냅니다.'}
              {saved.state === 'error' && <>기록이 저장되지 않았습니다: {saved.error}</>}
              {saved.state === 'saved' && saved.result && saved.result.score !== score && <div class="muted">서버 채점: {saved.result.score} / {saved.result.total}</div>}
            </div>
          ) : <div class="banner warn">미리보기 — 기록하지 않습니다.</div>}
          {flagging && (
            <div class="panel flag-summary">
              <div class="sec" style={{ paddingTop: 0 }}>부적절 표시<span class="m">{flags.length}</span></div>
              {flags.length
                ? <FlagList flags={flags} onRemove={clearFlag} onEdit={editFlag} />
                : <p class="muted">표시한 문제가 없어요. 아래 문항마다 "⚑ 부적절 표시"로 남길 수 있어요.</p>}
              {flags.length > 0 && <div class="btn-row" style={{ marginTop: 10 }}>
                <button class="btn red" onClick={() => flagging.onReject(flags)}>{flagging.rejectLabel} ({flags.length}문항)</button>
              </div>}
            </div>
          )}
          {run.session && run.items.some((it) => isHidden(it.itemId)) && <p class="note" style={{ padding: '4px 4px 10px' }}>숨긴 문제는 다음 풀이부터 빠져요. 이번 점수는 그대로예요.</p>}
          <div class="panel result-actions">
            {resultTop}
            {nextUp ? <button class="primary-btn split" onClick={again}>{nextUp.label}<span class="m">Enter →</span></button>
              : <button class="primary-btn" onClick={again}>{run.exam ? '시험 다시 보기' : '다시 풀기'} <span class="m">Enter</span></button>}
            {retryN > 0 && <button class="primary-btn ghost split" onClick={retryWrong}>틀린 문제만 다시 풀기<span class="m">{retryN}</span></button>}
            {retryN > 0 && peekN > 0 && <p class="retry-note">보고 맞힌 {peekN}문제도 같이 풀어요.</p>}
          </div>
          </aside>
          <div class="rmain">
          {wrongs.length > 0 && <>
            <div class="sec">틀린 문제<span class="m">{wrongs.length}</span></div>
            <div class="rows">
              {wrongs.map(({ it, i }) => (
                <div key={it.itemId + i} id={'r-' + i} class={'ritem' + (isHidden(it.itemId) ? ' is-hidden' : '')}>
                  <div class="qline"><span class="n ng">{i + 1}</span><span class="tx"><RichText text={it.question} /></span></div>
                  {detail(it, i)}
                </div>
              ))}
            </div>
          </>}
          {peeks.length > 0 && <>
            <div class="sec">보고 맞힌 문제<span class="sub-note">점수에는 들어가요 · 복습에는 틀린 문제처럼 나와요</span><span class="m">{peeks.length}</span></div>
            <div class="rows">
              {peeks.map(({ it, i }) => (
                <div key={it.itemId + i} id={'r-' + i} class={'ritem' + (isHidden(it.itemId) ? ' is-hidden' : '')}>
                  <div class="qline"><span class="n pk">{i + 1}</span><span class="tx"><RichText text={it.question} /></span></div>
                  {detail(it, i)}
                </div>
              ))}
            </div>
          </>}
          {essayRows.length > 0 && <>
            <div class="sec">서술형<span class="m">{essaySum}/{essayMaxSum}점</span></div>
            <div class="rows">
              {essayRows.map(({ it, i }) => (
                <div key={it.itemId + i} id={'r-' + i} class={'ritem' + (isHidden(it.itemId) ? ' is-hidden' : '')}>
                  <div class="qline"><span class="n es">{i + 1}</span><span class="tx">{it.question.split('\n')[0]}</span>
                    <span class="m essay-pts">{essays[i]?.kind === 'skipped' ? '건너뜀' : essayScore(essays[i]) != null ? `${essayScore(essays[i])}/${it.points}` : '채점 중'}</span></div>
                  {detail(it, i)}
                </div>
              ))}
            </div>
          </>}
          {rights.length > 0 && <>
            <div class="sec">맞힌 문제<span class="m">{rights.length}</span></div>
            <div class="rows">
              {rights.map(({ it, i }) => (
                <details key={it.itemId + i} id={'r-' + i} class={'ritem' + (isHidden(it.itemId) ? ' is-hidden' : '')}>
                  <summary><div class="qline"><span class="n">{i + 1}</span><span class="tx">{hasCode(it.question) ? <>{symText(plainLead(it.question))} <span class="muted">[코드]</span></> : symText(it.question)}</span><span class="open">펼치기</span></div></summary>
                  {detail(it, i)}
                </details>
              ))}
            </div>
          </>}
          </div>
        </div>
      </div>
    );
  }

  const ok = st.revealed ? st.oks[st.idx] : false;
  const last = st.idx + 1 >= total;
  const score = st.oks.filter(Boolean).length;
  const cellCls = (i: number) => {
    if (i === st.idx) return 'c';
    if (run.items[i].type === 'essay') return essays[i]?.kind === 'skipped' ? 'o' : i < st.oks.length ? 'p' : '';
    return i < st.oks.length ? (st.oks[i] ? (st.peeked.includes(i) ? 'k' : 'd') : 'x') : '';
  };
  const isEssay = q.type === 'essay';
  const peeked = st.peeked.includes(st.idx), guessed = !peeked && st.guessed.includes(st.idx), pinnedNow = !!pinned?.has(q.itemId);
  // 찍었어요 · 보고 풀었어요를 남길 수 있는 풀이(기록하는 풀이 중 부분 풀이 · 서술형 제외)
  const canMark = !!run.session && run.session.kind !== 'partial' && !isEssay;
  // 마우스 · 손가락으로 눌렀으면 포커스를 놓는다 → 바로 이어서 Enter 로 다음 문제
  const release = (e: MouseEvent) => { if (e.detail > 0) (e.currentTarget as HTMLElement).blur(); };
  const er = essays[st.idx];
  const erScore = essayScore(er);
  // 정답 확인 뒤 해설 카드: 데스크톱에서는 남은 높이를 채운다(H안). 단답은 인정하는 답, 모든 유형에 첫 풀이 정답률
  const asking = askAt === st.idx && st.revealed && !!run.session && !isEssay;
  const askChat = asking ? <AskChat key={q.itemId} itemId={q.itemId} raw={st.raws[st.idx] ?? null} onClose={() => setAskAt(null)} /> : null;
  const peekBtn = (sm: boolean) => <button type="button" class={'mark peek' + (sm ? ' sm' : '') + (peeked ? ' on' : '')} aria-pressed={peeked} onClick={(e) => { release(e); toggleMark('peek'); }}><IconOpenBook />보고 풀었어요</button>;
  const peekBefore = canMark && peeked ? <span class="mark-note peek-note">답을 내면 맞아도 <b>보고 맞힘</b>으로 기록돼요.</span> : null;
  const alts = q.type === 'short' ? [...new Set((q.answers || []).map((a) => String(a).trim()).filter(Boolean))] : [];
  const firstN = q.stats?.n ?? 0, firstRate = firstN ? Math.round(((q.stats?.correct ?? 0) / firstN) * 100) : 0;
  const explain = (
    <div class="panel explain-card pgrow">
      <div class="explain-head"><span>해설</span>{q.source && <span class="src">출처 {q.source}</span>}</div>
      <div class="explain">{q.explanation ? <RichText text={q.explanation} /> : '해설이 없는 문항이에요.'}</div>
      {alts.length > 1 && <div class="alt-answers"><span class="k">인정하는 답</span><div class="chips">{alts.map((a) => <span key={a}>{a}</span>)}</div></div>}
      <div class="first-stat">{firstN >= DIFFICULTY_MIN_SOLVERS
        ? <><span>처음 푼 사람 정답률</span><span class="bar" aria-hidden="true"><span style={{ width: firstRate + '%' }} /></span><b class="m">{firstRate}%</b><span class="m">· {firstN}명</span></>
        : <span>처음 푼 사람 정답률은 {DIFFICULTY_MIN_SOLVERS}명 이상 풀면 보여 줘요{firstN ? ` (지금 ${firstN}명)` : ''}</span>}</div>
      {run.session && <div class="mark-row">
        {ok && canMark && <button type="button" class={'mark' + (guessed ? ' on' : '')} aria-pressed={guessed} onClick={(e) => { release(e); toggleMark('guess'); }}><IconDice />찍었어요</button>}
        {canMark && peekBtn(false)}
        <button type="button" class={'mark' + (pinnedNow ? ' on' : '')} aria-pressed={pinnedNow} disabled={!pinned} onClick={(e) => { release(e); void togglePin(q.itemId); }}><IconBook fill={pinnedNow} />{pinnedNow ? '목록에 담음' : '다시 풀 목록에 담기'}</button>
        <button type="button" class={'mark' + (asking ? ' on' : '')} aria-expanded={asking} onClick={(e) => { release(e); setAskAt(asking ? null : st.idx); }}><IconAsk />AI에게 물어보기</button>
        {ok && guessed && <span class="mark-note">{endless ? '점수는 그대로예요. 다음 바퀴에 틀린 문제처럼 앞쪽에 나와요.' : '점수는 그대로예요. 복습에는 틀린 문제처럼 빨리 다시 나와요.'}</span>}
        {canMark && peeked && <span class="mark-note peek-note">{!ok ? '이미 틀린 문제로 기록돼요.' : endless ? '점수에는 문항 수만 들어가요. 다음 바퀴에 틀린 문제처럼 가장 먼저 다시 나와요.' : '점수에는 문항 수만 들어가요. 복습 · 끝없이 풀기에는 틀린 문제처럼 가장 먼저 다시 나와요.'}</span>}
        {!ok && endless && <span class="mark-note">이 문제는 5~10문제 뒤에 한 번 더 나와요.</span>}
      </div>}
    </div>
  );

  // 단답 · 객관식: 답을 내기 전 힌트. 힌트가 없는 문항도 자리는 보여 준다(메뉴가 사라진 것처럼 보이지 않게)
  const hintText = String(q.hint ?? '').trim();
  const bulb = <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z" /></svg>;
  // 답 내기 전 '보고 풀었어요'는 힌트 줄 오른쪽(작은 단추)
  const hintBox = <div class={'hint-box' + (canMark ? ' with-peek' : '')}>
    {hintText
      ? <button class="linkbtn hint-btn" onClick={() => setSt({ ...st, showHint: !st.showHint })}>{bulb}<span>{st.showHint ? '힌트 닫기' : '힌트 보기'}</span></button>
      : <button class="linkbtn" disabled title="이 문항에는 힌트가 없어요">힌트 없음</button>}
    {canMark && peekBtn(true)}
    {hintText && st.showHint && <p class="hint-note">{symText(hintText)}</p>}
    {peekBefore}
  </div>;

  let body: preact.ComponentChildren;
  if (isEssay) {
    body = !st.revealed
      ? <EssayInput item={q} preview={!run.session} run={er} revealed={st.revealed} input={st.input}
          onInput={(v) => setSt({ ...stRef.current, input: v })} onJob={setEssayJob(st.idx)} onReveal={essayReveal} onSkip={skipEssay} act={essayAct}
          onReset={() => setEssays((m) => { const n = { ...m }; delete n[st.idx]; return n; })} />
      : <EssayResult item={q} run={er} onJob={setEssayJob(st.idx)} />;
  } else if (q.type === 'ox') {
    const cls = (v: boolean) => {
      if (!st.revealed) return 'ox-btn' + (st.selected === v ? ' picked' : '');
      if (q.answer === v) return 'ox-btn correct';
      if (st.selected === v) return 'ox-btn wrong';
      return 'ox-btn dim';
    };
    const sub = (v: boolean) => st.revealed
      ? <span class="sub">{q.answer === v ? (st.selected === v ? '정답 · 내 답' : '정답') : st.selected === v ? '내 답' : ' '}</span>
      : <span class="sub">{st.selected === v ? '고름 — 바꿀 수 있어요' : <KeyHint act={v ? 'o' : 'x'} />}</span>;
    // O/X 버튼에 포커스가 있어도 Enter 는 '정답 확인' (스페이스는 고르기)
    const oxEnter = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); confirm(); } };
    body = <>
      <div class={'panel' + (st.revealed ? '' : ' pgrow')}><div class="ox-grid">
        <button class={cls(true)} disabled={st.revealed} aria-pressed={!st.revealed && st.selected === true} onClick={() => pick(true)} onKeyDown={oxEnter}><span class="big-ox">O</span><span class="ox-word">맞다</span>{sub(true)}</button>
        <button class={cls(false)} disabled={st.revealed} aria-pressed={!st.revealed && st.selected === false} onClick={() => pick(false)} onKeyDown={oxEnter}><span class="big-ox">X</span><span class="ox-word">틀리다</span>{sub(false)}</button>
      </div></div>
      {!st.revealed && canMark && <div class="panel"><div class="hint-box with-peek">{peekBtn(true)}{peekBefore}</div></div>}
      {st.revealed && explain}
    </>;
  } else if (q.type === 'choice') {
    body = <>
      <div class={'rows choices' + (st.revealed ? '' : ' pgrow')}>
        {(q.choices || []).map((c, i) => {
          const isAns = i === q.answerIndex, mine = i === st.selected;
          let cls = 'choice';
          if (st.revealed) cls += isAns ? ' correct' : mine ? ' wrong' : ' dim';
          const tg = st.revealed ? (isAns && mine ? '정답 · 내 답' : isAns ? '정답' : mine ? '내 답' : '') : '';
          return <button key={i} class={cls} disabled={st.revealed} onClick={() => answer(i)}>
            <span class="num">{i + 1}</span>
            <span class="tx">{st.revealed && isAns ? <span class="hl">{symText(c)}</span> : symText(c)}</span>
            <span class="tg">{st.revealed ? tg : i < 6 ? <KeyHint act={('c' + (i + 1)) as KeyAct} /> : null}</span>
          </button>;
        })}
      </div>
      {!st.revealed && <div class="panel">{hintBox}</div>}
      {st.revealed && explain}
    </>;
  } else if (q.type === 'numeric') {
    const n = q.fields?.length ?? 0;
    body = !st.revealed ? <>
      <div class="panel pgrow short-panel num-panel">
        <div class="answer-head"><span class="answer-label">답<span class="m">{n}칸</span></span><span class="answer-guide">숫자로 · 오차 ±0.01까지 맞음 · 모든 칸이 맞아야 정답</span></div>
        <NumericInputs key={run.id + ':' + st.idx} q={q} vals={numVals(q, st.nums)} onDone={confirm}
          onChange={(k, v) => { const s = stRef.current, nums = numVals(q, s.nums); nums[k] = v; setSt({ ...s, nums }); }} />
        {hintBox}
      </div>
    </> : <>
      <div class="panel num-panel"><NumericResult q={q} raw={st.raws[st.idx]} /></div>
      {explain}
    </>;
  } else if (!st.revealed) {
    body = <>
      <div class="panel pgrow short-panel">
        <div class="answer-head"><label class="answer-label" for="short-answer">답</label><span class="answer-guide">띄어쓰기는 구분 · 대소문자는 상관없어요</span></div>
        <textarea id="short-answer" ref={shortRef} class="input short-input" placeholder="답을 입력하세요" value={st.input}
          onInput={(e) => setSt({ ...stRef.current, input: (e.target as HTMLTextAreaElement).value })}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.stopPropagation(); confirm(); } }} />
        {hintBox}
      </div>
    </>;
  } else {
    body = <>
      <div class="panel ans-cards">
        <div class="ans-card ok"><span class="k">정답</span><b>{symText(answerText(q))}</b></div>
        <div class={'ans-card ' + (ok ? 'ok' : 'ng')}><span class="k">내 답 · {ok ? '맞음' : '틀림'}</span><b>{st.input.trim() || '(안 씀)'}</b></div>
      </div>
      {explain}
    </>;
  }

  const pill = run.session && rank && !endless
    ? (small: boolean) => <RankPill info={rank} items={run.items} answered={st.oks.length} kind={run.session!.kind} small={small} onOpen={() => setRankSheet(true)} />
    : null;

  const numOk = q.type === 'numeric' && st.revealed ? gradeNumeric(q, st.raws[st.idx] ?? null).fields : null;
  const verdict = st.revealed && !isEssay ? <span class={'verdict ' + (ok ? 'ok' : 'ng')}>{ok ? <>○ 맞음{peeked && <span class="vtag">보고 맞힘</span>}</> : numOk ? `✕ 틀림 · ${numOk.length}칸 중 ${numOk.filter(Boolean).length}칸` : st.raws[st.idx] == null ? `✕ 틀림 · 답 안 ${q.type === 'short' ? '씀' : '고름'}` : '✕ 틀림'}</span> : null;
  const etags = endless?.tags(st.idx);
  const band = endless ? (
      <section class="pband"><div class="pband-in">
        <div class="pbar"><button class="back" onClick={quit}>← {endless.backLabel}</button><button type="button" class="quit-btn" onClick={quit}>그만두기</button></div>
        {endless.head(st.idx, st.revealed, ok)}
        <div class="qtags">{pad2(etags!.no)}번째 · {KIND[q.type]} · <Meta it={q} />{etags!.why ? <>{' · '}<span class={etags!.peek ? 'why-peek' : undefined}>{etags!.why}</span></> : ''}</div>
        <div class="q" role="heading" aria-level={1}><RichText text={q.question} /></div>
        <NumericTables q={q} />
        {verdict && <div class="qhead" style={{ marginTop: 8 }}>{verdict}</div>}
      </div></section>
  ) : null;

  return (
    <div class="play">
      {band ?? <section class="pband"><div class="pband-in">
        <div class="pbar">{back}<span class="m">{score}점 · {st.oks.length}/{total} 완료</span></div>
        <div class={'seg' + (total > 40 ? ' dense' : '')}>{run.items.map((_, i) => <span key={i} class={cellCls(i)} />)}</div>
        <div class="qhead">
          <span class="big">{pad2(st.idx + 1)}</span><span class="qmeta">/ {pad2(total)} · {KIND[q.type]}</span>
          {pill && !st.revealed && pill(false)}
          {st.revealed && isEssay && <span class="verdict es">{er?.kind === 'preview' ? '모범답안' : erScore != null ? `${erScore} / ${q.points ?? 0}점` : '채점 중'}</span>}
          {verdict}
        </div>
        {histLine && st.idx === 0 && !st.revealed && <div class="phist">{hist
          ? <><span class="tag">{hist.count + 1}번째 풀이</span><span>지난번 <b class="m">{hist.lastScore}/{hist.lastTotal}</b></span><span>최고 <b class="m">{hist.bestScore}/{hist.bestTotal}</b></span></>
          : <span class="tag new">첫 풀이</span>}</div>}
        <div class={'qtags' + (pill && st.revealed ? ' has-pill' : '')}>{pill && st.revealed
          ? <><span><Meta it={q} /></span>{pill(true)}</>
          : <>{st.idx === 0 && !st.revealed ? <span style={{ fontFamily: 'var(--sans)' }}>{titleLine} · </span> : null}<Meta it={q} /></>}</div>
        <div class="q" role="heading" aria-level={1}><RichText text={q.question} /></div>
        <NumericTables q={q} />
      </div></section>}
      <div class="pwrap">
        <div class="pmain">
          {endless?.banner}
          {resume && run.id === resume.runId && onRestart && !st.revealed && st.raws.length === resume.answers.length && <div class="banner ok resline">
            <span><b>{st.raws.length}번까지 푼 데서 이어서 열었어요.</b> {agoAt(resume.savedAt)} 풀던 기록이에요.</span>
            <span class="links"><button onClick={() => setAskRestart(true)}>처음부터 풀기</button></span>
          </div>}
          {beforeStart && st.idx === 0 && !st.revealed && run.items === items && beforeStart}
          <div class="pbody">{body}</div>
          <div class="pfoot">
            <span class="kbd-note">{endless ? (st.revealed ? 'Enter 다음 · Esc 그만두기' : q.type === 'choice' ? '보기를 누르면 바로 채점돼요 · Esc 그만두기' : q.type === 'numeric' ? 'Enter 다음 칸 · 마지막 칸에서 Enter 제출 · Esc 그만두기' : 'Enter 정답 확인 · Esc 그만두기') : st.revealed ? 'Enter 다음'
              : isEssay ? (run.session && essayStatus.value && !essayStatus.value.available && !er ? essayOffText(essayStatus.value) : 'Ctrl+Enter 채점 받기 · Enter 줄바꿈 · 서술형 점수는 순위 · 정답률에 안 들어가요')
              : q.type === 'short' ? 'Enter 제출 · Shift+Enter 줄바꿈 (비워 두고 제출하면 오답)'
              : q.type === 'numeric' ? 'Enter 다음 칸 · 마지막 칸에서 Enter 제출 · 빈 칸은 틀림'
              : q.type === 'ox' ? (st.selected == null ? 'O · X 고르기 · Enter 정답 확인 (안 고르고 확인하면 오답)' : 'Enter 정답 확인 · 다른 쪽을 눌러 바꾸기')
              : '보기를 누르면 바로 채점돼요 · 모르면 정답 확인(오답 처리)'}</span>
            <ItemActionBar itemId={q.itemId} setPath={q.setPath} disabled={!run.session} commentsLocked={!st.revealed}
              flag={flagging ? { flag: flagOf(q.itemId), onSave: (t, n) => setFlag(q, t, n), onClear: () => clearFlag(q.itemId) } : undefined}
              primary={st.revealed
                ? endless ? <button class="primary-btn split" onClick={next}>다음 문제<span class="m">Enter →</span></button>
                : <button class="primary-btn split" onClick={next}>{last ? '결과 보기' : '다음 문제'}<span class="m">{last ? 'Enter →' : `${pad2(st.idx + 2)} →`}</span></button>
                : isEssay ? <EssayPrimary act={essayAct} preview={!run.session} onSkip={skipEssay} />
                : q.type === 'short' || q.type === 'numeric' ? <button class="primary-btn" onClick={confirm}>제출 <span class="m">Enter</span></button>
                : q.type === 'ox' ? <button class="primary-btn" onClick={confirm}>정답 확인 <span class="m">Enter</span></button>
                : <button class="primary-btn" onClick={confirm}>정답 확인 <span class="m">오답 처리</span></button>} />
          </div>
          {endless && !wide && endless.footer}
        </div>
        <aside class={'paside' + (asking && wide ? ' asking' : '')}>
          {asking && wide ? askChat : endless ? endless.aside : <div class="side-card">
            <div class="rank-head">문항<span class="m">{total}</span></div>
            <div class="numgrid">{run.items.map((it, i) => <span key={i} class={cellCls(i) + (flaggedIds.has(it.itemId) ? ' fl' : '')}>{i + 1}</span>)}</div>
            <p class="note" style={{ fontSize: 12, marginTop: 8 }}>검정 지금 · 초록 맞음 · 주황 틀림{run.session && run.session.kind !== 'partial' ? <>{' · '}<span class="legend-peek">보라 보고 맞힘</span></> : ''}{hasEssays ? ' · 보라 서술형 · 빗금 건너뜀' : ''}{flagging ? ' · 빨간 점 부적절 표시' : ''}<br />{run.items.some((it) => it.type === 'numeric') && <>계산형은 모든 칸이 맞아야 초록이에요<br /></>}단축키 보기 번호 · <span class="m">O / X</span> · <span class="m">Enter</span> — <a href="/settings">설정에서 바꾸기</a></p>
            {hasEssays && run.session && <div class="rank-sec">
              <div class="rank-head">AI 채점</div>
              <div class="essay-st">{essayStatus.value == null ? <><span class="dot gray" />확인 중</> : essayStatus.value.available ? <><span class="dot green" />채점기 켜짐</> : <><span class={'dot ' + (essayStatus.value.enabled ? 'red' : 'gray')} />{essayOffText(essayStatus.value, true)}</>}</div>
              <p class="rank-note">{essayIdx.length ? <>서술형 <b class="m">{essaySum}/{essayMaxSum}</b>점 · </> : null}보통 몇 초 안에 끝나요. 서술형 점수는 리더보드 · 정답률에 들어가지 않아요.</p>
            </div>}
            {run.session && rank && objTotal > 0 && <RankPanel info={rank} items={run.items} answered={st.oks.length} kind={run.session.kind} />}
          </div>}
        </aside>
      </div>
      {askRestart && onRestart && <RestartDialog n={st.raws.length} onKeep={() => setAskRestart(false)} onWipe={onRestart} />}
      {asking && !wide && <AskSheet onClose={() => setAskAt(null)}>{askChat}</AskSheet>}
      {rankSheet && run.session && rank && <div class="rank-sheet-wrap" onClick={() => setRankSheet(false)}>
        <div class="rank-sheet" role="dialog" aria-modal="true" aria-label="리더보드 순위 안내" onClick={(e) => e.stopPropagation()}>
          <div class="grab" aria-hidden="true" />
          <RankPanel info={rank} items={run.items} answered={st.oks.length} kind={run.session.kind} />
          <button type="button" class="rank-sheet-close" onClick={() => setRankSheet(false)}>닫기</button>
        </div>
      </div>}
    </div>
  );
}

const ic = (path: preact.ComponentChildren, fill = false) => <svg width="18" height="18" viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>;
const IconDice = () => ic(<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 9h.01M15 15h.01M12 12h.01" /></>);
const IconBook = ({ fill }: { fill: boolean }) => ic(<path d="M6 3h12v18l-6-4-6 4z" />, fill);
/** 책 펼침: 자료 · 노트를 보고 풀었다 */
const IconOpenBook = () => ic(<><path d="M3 5.5C5.5 4.5 8.5 4.6 12 6.5c3.5-1.9 6.5-2 9-1v13c-2.5-1-5.5-.9-9 1-3.5-1.9-6.5-2-9-1z" /><path d="M12 6.5v13" /></>);

/** 처음부터 풀기 전 확인 (일반 풀이 · 시험 모드 공통) */
export function RestartDialog({ n, onKeep, onWipe }: { n: number; onKeep: () => void; onWipe: () => void }) {
  return <Dialog label="처음부터 풀기" onClose={onKeep}>
    <h2>처음부터 다시 풀까요?</h2>
    <p>{n ? `풀어 둔 ${n}문항의 답은 지워져요.` : '지금까지 쓴 시간이 지워져요.'}</p>
    <div class="acts"><button class="primary-btn" onClick={onKeep}>이어서 풀기</button><button class="primary-btn ghost" onClick={onWipe}>지우고 처음부터</button></div>
  </Dialog>;
}
