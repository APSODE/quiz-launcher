// AI에게 물어보기: 문항(+ 낸 답)마다 주고받은 말을 이 탭에 들고 있는다. 다음 문제로 넘어가도 답은 계속 받아 둔다
import { signal } from '@preact/signals';
import { ASK_LABELS, type AskItemView, type AskJobView, type AskKind, type RawAnswer } from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { toast } from '../state.ts';

export interface Turn { uid: number; kind: AskKind; question: string; at: number; job: AskJobView | null; /** 보내지 못한 이유 */ fail: string | null }
export interface Thread { itemId: string; raw: RawAnswer; turns: Turn[]; view: AskItemView | null; error: string | null }

export const askKey = (itemId: string, raw: RawAnswer) => itemId + '\u0001' + JSON.stringify(raw ?? null);
export const threads = signal<Record<string, Thread>>({});
/** 지금 화면에 열려 있는 대화 (닫혀 있는 대화에 답이 오면 알려 준다) */
export const openKey = { current: null as string | null };
let uid = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

const patch = (key: string, f: (t: Thread) => Thread) => { const t = threads.value[key]; if (t) threads.value = { ...threads.value, [key]: f(t) }; };
const patchTurn = (key: string, id: number, p: Partial<Turn>) => patch(key, (t) => ({ ...t, turns: t.turns.map((x) => x.uid === id ? { ...x, ...p } : x) }));
const live = (x: Turn) => x.job?.status === 'pending' || x.job?.status === 'working';
const turnOf = (j: AskJobView): Turn => ({ uid: ++uid, kind: j.kind, question: j.question, at: Date.now(), job: j, fail: null });

/** 버튼 목록 · 상태를 받는다. 처음 열 때는 전에 직접 물어본 것도 불러온다 */
export async function loadThread(itemId: string, raw: RawAnswer, retry = true): Promise<void> {
  const key = askKey(itemId, raw);
  if (!threads.value[key]) threads.value = { ...threads.value, [key]: { itemId, raw, turns: [], view: null, error: null } };
  try {
    const view = await api.askItem(itemId, raw);
    patch(key, (t) => {
      const have = new Set(t.turns.map((x) => x.job?.id));
      return { ...t, view, error: null, turns: t.view ? t.turns : [...view.own.filter((j) => !have.has(j.id)).map(turnOf), ...t.turns] };
    });
    schedule();
  } catch (e) {
    // 시험 모드를 막 끝냈으면 풀던 기록이 지워지는 중일 수 있다: 한 번만 더
    if (retry && e instanceof ApiError && e.status === 409) { await new Promise((r) => setTimeout(r, 1500)); return loadThread(itemId, raw, false); }
    patch(key, (t) => ({ ...t, error: (e as Error).message || '서버에 연결하지 못했어요.' }));
  }
}

export async function sendAsk(itemId: string, raw: RawAnswer, kind: AskKind, question = ''): Promise<void> {
  const key = askKey(itemId, raw), t = threads.value[key];
  if (!t) return;
  const prev = t.turns.filter((x) => x.job?.status === 'done').map((x) => x.job!.id).slice(-4);
  const turn: Turn = { uid: ++uid, kind, question: kind === 'own' ? question : ASK_LABELS[kind], at: Date.now(), job: null, fail: null };
  patch(key, (x) => ({ ...x, turns: [...x.turns, turn] }));
  try {
    const job = await api.ask({ itemId, raw, kind, ...(kind === 'own' ? { question, prev } : {}) });
    patchTurn(key, turn.uid, { job }); schedule();
  } catch (e) {
    patchTurn(key, turn.uid, { fail: e instanceof ApiError ? e.message : '서버에 연결하지 못했어요.' });
    if (e instanceof ApiError && (e.status === 503 || e.status === 403)) void loadThread(itemId, raw);
  }
}
/** 실패한 질문을 그 자리에서 빼고 다시 보낸다 */
export function retryAsk(itemId: string, raw: RawAnswer, turn: Turn): void {
  patch(askKey(itemId, raw), (t) => ({ ...t, turns: t.turns.filter((x) => x.uid !== turn.uid) }));
  void sendAsk(itemId, raw, turn.kind, turn.question);
}
export async function reportAsk(itemId: string, raw: RawAnswer, turn: Turn): Promise<void> {
  try { patchTurn(askKey(itemId, raw), turn.uid, { job: await api.askReport(turn.job!.id) }); }
  catch (e) { toast((e as Error).message, 'err'); }
}

/** 기다리는 답 확인: 1.5초마다, 오래 걸리는 것만 남으면 4초마다 */
function schedule() {
  if (timer) return;
  const ages = Object.values(threads.value).flatMap((t) => t.turns.filter(live).map((x) => Date.now() - x.at));
  if (!ages.length) return;
  timer = setTimeout(async () => {
    const todo = Object.entries(threads.value).flatMap(([key, t]) => t.turns.filter(live).map((x) => ({ key, x })));
    await Promise.all(todo.map(async ({ key, x }) => {
      try {
        const job = await api.askJob(x.job!.id);
        patchTurn(key, x.uid, { job });
        if (job.status === 'done' && openKey.current !== key) toast(`"${x.question.slice(0, 20)}" 답이 왔어요. 그 문항에서 볼 수 있어요.`, 'ok');
        if (job.status === 'error' && openKey.current === key) void loadThread(threads.value[key].itemId, threads.value[key].raw);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) patchTurn(key, x.uid, { job: null, fail: e.message });
        /* 나머지(연결 끊김 등)는 다음 번에 */
      }
    }));
    timer = null; schedule();
  }, Math.min(...ages) > 30_000 ? 4000 : 1500);
}
