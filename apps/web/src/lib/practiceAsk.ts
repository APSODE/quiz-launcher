// 연습 메뉴 AI에게 물어보기 (2026-12-17, 시안 A): 지금 연습 메뉴의 대화와 바로 앞 문제 대화만 이 탭에 들고 있는다.
// 답은 서버에도 저장 · 공유하지 않는다(연습 숫자가 매번 달라서). 다음 문제로 넘어가면(화면 지문 sig 가 바뀌면) 새 대화.
import { signal } from '@preact/signals';
import { ASK_LABELS, PRACTICE_ASK_MAX_CONTEXT, type AskJobView, type AskStatus, type PracticeAskKind } from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { toast } from '../state.ts';
import { sameProblem, type PracticeSnapshot } from './practiceContext.ts';

export type PKind = PracticeAskKind | 'own';
export interface PTurn { uid: number; kind: PKind; question: string; at: number; job: AskJobView | null; fail: string | null }
export interface Conv { sig: string; turns: PTurn[] }
export interface PState {
  key: string;               // 과목/메뉴 id
  cur: Conv;
  prev: Conv | null;         // 바로 앞 문제 대화 (잠깐 다시 볼 수 있게)
  moved: boolean;            // 방금 다음 문제로 넘어가 새 대화가 됐다
  status: AskStatus | null;
  error: string | null;
}
export interface PMeta { practice: string; subject: string; title: string }

const empty = (key: string): PState => ({ key, cur: { sig: '', turns: [] }, prev: null, moved: false, status: null, error: null });
export const pAsk = signal<PState>(empty(''));
/** 대화 창이 열려 있는가 (닫혀 있을 때 답이 오면 알려 준다) */
export const pOpen = { current: false };
let uid = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

const set = (f: (s: PState) => PState) => { pAsk.value = f(pAsk.value); };
const mapTurns = (s: PState, f: (t: PTurn) => PTurn): PState => ({ ...s, cur: { ...s.cur, turns: s.cur.turns.map(f) }, prev: s.prev && { ...s.prev, turns: s.prev.turns.map(f) } });
const patchTurn = (id: number, p: Partial<PTurn>) => set((s) => mapTurns(s, (t) => t.uid === id ? { ...t, ...p } : t));
const live = (t: PTurn) => t.job?.status === 'pending' || t.job?.status === 'working';

/** 다른 연습 메뉴로 오면 대화를 비운다 */
export function enterPractice(key: string): void { if (pAsk.value.key !== key) pAsk.value = empty(key); }

/** 지금 화면의 지문을 알린다. 바뀌었고 대화가 있었으면 그 대화를 '앞 문제'로 넘기고 새 대화 */
export function noteSig(sig: string): void {
  const s = pAsk.value;
  if (s.cur.sig === sig) return;
  // 같은 문제(채점 · 풀이가 붙었을 뿐)면 지문만 새로
  if (!s.cur.sig || !s.cur.turns.length || sameProblem(s.cur.sig, sig)) { set((x) => ({ ...x, cur: { ...x.cur, sig } })); return; }
  set((x) => ({ ...x, prev: x.cur, cur: { sig, turns: [] }, moved: true }));
}

export async function loadStatus(): Promise<void> {
  try { const status = await api.askStatus(); set((s) => ({ ...s, status, error: null })); }
  catch (e) { set((s) => ({ ...s, error: (e as Error).message || '서버에 연결하지 못했어요.' })); }
}

/** 보낼 글: 맨 앞에 어느 메뉴인지 한 줄 */
export const contextOf = (m: PMeta, snap: PracticeSnapshot) =>
  `[연습 메뉴] ${m.subject} · ${m.title}\n${snap.text}`.slice(0, PRACTICE_ASK_MAX_CONTEXT);

export async function sendPractice(m: PMeta, snap: PracticeSnapshot, kind: PKind, question = ''): Promise<void> {
  noteSig(snap.sig);
  const prev = pAsk.value.cur.turns.filter((x) => x.job?.status === 'done').map((x) => x.job!.id).slice(-4);
  const turn: PTurn = { uid: ++uid, kind, question: kind === 'own' ? question : ASK_LABELS[kind], at: Date.now(), job: null, fail: null };
  set((s) => ({ ...s, moved: false, cur: { ...s.cur, turns: [...s.cur.turns, turn] } }));
  try {
    const job = await api.askPractice({ ...m, graded: snap.graded, context: contextOf(m, snap), kind, ...(kind === 'own' ? { question } : {}), prev });
    patchTurn(turn.uid, { job }); schedule();
  } catch (e) {
    patchTurn(turn.uid, { fail: e instanceof ApiError ? e.message : '서버에 연결하지 못했어요.' });
    if (e instanceof ApiError && (e.status === 503 || e.status === 403)) void loadStatus();
  }
}
/** 실패한 질문을 그 자리에서 빼고 지금 화면으로 다시 보낸다 */
export function retryPractice(m: PMeta, snap: PracticeSnapshot, t: PTurn): void {
  set((s) => ({ ...s, cur: { ...s.cur, turns: s.cur.turns.filter((x) => x.uid !== t.uid) } }));
  void sendPractice(m, snap, t.kind, t.question);
}

/** 기다리는 답 확인: 1.5초마다, 오래 걸리는 것만 남으면 4초마다 */
function schedule() {
  if (timer) return;
  const all = () => { const s = pAsk.value; return [...s.cur.turns, ...(s.prev?.turns ?? [])].filter(live); };
  const ages = all().map((x) => Date.now() - x.at);
  if (!ages.length) return;
  timer = setTimeout(async () => {
    await Promise.all(all().map(async (x) => {
      try {
        const job = await api.askJob(x.job!.id);
        patchTurn(x.uid, { job });
        if (job.status === 'done' && !pOpen.current) toast(`"${x.question.slice(0, 20)}" 답이 왔어요. AI에게 물어보기를 열면 볼 수 있어요.`, 'ok');
        if (job.status === 'error') void loadStatus();
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) patchTurn(x.uid, { job: null, fail: e.message });
      }
    }));
    timer = null; schedule();
  }, Math.min(...ages) > 30_000 ? 4000 : 1500);
}
