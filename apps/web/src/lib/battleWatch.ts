// 실시간 대결 중계(관전 전용): 웹소켓 /api/battle/ws?watch=<방번호>. 보내는 메시지는 없다(서버가 모두 무시).
// 정답 · 해설 · 고른 답은 서버가 공개할 때 reveal 로만 온다. 참가 연결과 따로라서 같은 계정으로 참가 중이어도 서로 영향이 없다.
import { signal } from '@preact/signals';
import type { BattleEnd, BattleHeld, BattleItemEvent, BattleQuestion, BattleReveal, BattleScore, BattleWatchMsg, BattleWatchView } from '@quiz/core';

export interface WatchUi {
  status: 'idle' | 'connecting' | 'open' | 'down';
  no: string | null;
  room: BattleWatchView | null;
  countdownUntil: number | null;
  /** until = 시간 끝 */
  q: (BattleQuestion & { until: number }) | null;
  submitted: number[];
  reveal: (BattleReveal & { until: number }) | null;
  /** 공개 직전 순위 (순위 이동 애니메이션) */
  prevScores: BattleScore[];
  scores: BattleScore[];
  end: Omit<BattleEnd, 'mine'> | null;
  /** 들어가지 못했거나 중계가 끝난 까닭 */
  out: { code: string; text: string } | null;
  /** D 아이템전: 모두가 들고 있는 아이템 · 이번 문항 사용 알림(누가 무엇을 썼는지만) */
  held: BattleHeld[];
  uses: (BattleItemEvent & { at: number })[];
}
const EMPTY: WatchUi = { status: 'idle', no: null, room: null, countdownUntil: null, q: null, submitted: [], reveal: null, prevScores: [], scores: [], end: null, out: null, held: [], uses: [] };
export const watchUi = signal<WatchUi>(EMPTY);
const set = (p: Partial<WatchUi>) => { watchUi.value = { ...watchUi.value, ...p }; };
/** 서버는 문항 시작 · 공개 · 카운트다운 때 방 모습(watch)을 다시 보내지 않으므로 단계(state)를 여기서 바로 맞춘다 */
const roomAt = (state: BattleWatchView['state']): Pick<WatchUi, 'room'> | Record<string, never> => {
  const r = watchUi.value.room; return r && r.state !== state ? { room: { ...r, state } } : {};
};

let ws: WebSocket | null = null;
let wantNo: string | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let tries = 0;

const FATAL = new Set(['no-room', 'no-watch', 'watch-full']);
const LEFT_TEXT: Record<string, string> = {
  closed: '방이 닫혔어요. 중계가 끝났어요.',
  off: '방장이 중계를 껐어요.',
  restart: '서버가 다시 시작돼서 방이 사라졌어요.',
};

function connect(): void {
  if (!wantNo || (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING))) return;
  if (retry) { clearTimeout(retry); retry = null; }
  if (watchUi.value.status !== 'down') set({ status: 'connecting' });
  const s = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/battle/ws?watch=' + wantNo);
  ws = s;
  s.onopen = () => { if (ws === s) { tries = 0; set({ status: 'open' }); } };
  s.onmessage = (e) => { if (ws === s) { try { onMsg(JSON.parse(String(e.data)) as BattleWatchMsg); } catch (x) { console.warn('[watch]', x); } } };
  s.onclose = () => {
    if (ws !== s) return;
    ws = null;
    if (!wantNo) return;
    set({ status: 'down' });
    tries++;
    retry = setTimeout(connect, Math.min(5000, 1000 * tries));
  };
}

function onMsg(m: BattleWatchMsg): void {
  const cur = watchUi.value;
  switch (m.t) {
    case 'watch': {
      const r = m.room;
      const p: Partial<WatchUi> = { room: r, out: null };
      if (r.game) {
        p.scores = r.game.scores; if (cur.q && cur.q.qi === r.game.qi) p.submitted = r.game.submitted;
        if (r.game.held) p.held = r.game.held;
        if (r.game.uses && r.state === 'question') { const t0 = Date.now(); p.uses = r.game.uses.map((u) => ({ ...u, at: cur.uses.find((x) => x.qi === u.qi && x.userId === u.userId)?.at ?? t0 })); }
      }
      if (r.state === 'waiting') { p.q = null; p.reveal = null; p.countdownUntil = null; p.submitted = []; }
      set(p);
      return;
    }
    case 'countdown':
      set({ ...roomAt('countdown'), countdownUntil: Date.now() + m.ms, end: null, q: null, reveal: null, prevScores: [], scores: [], submitted: [], held: [], uses: [] });
      return;
    case 'question': {
      const room = watchUi.value.room;
      set({ ...roomAt('question'), q: { ...m.q, until: Date.now() + m.q.leftMs }, reveal: null, countdownUntil: null, submitted: room?.game && room.game.qi === m.q.qi ? room.game.submitted : [], uses: cur.uses.filter((u) => u.qi === m.q.qi) });
      return;
    }
    case 'itemUse':
      set({ uses: [...cur.uses.filter((u) => u.qi === m.ev.qi), { ...m.ev, at: Date.now() }], held: m.ev.held });
      return;
    case 'progress':
      if (cur.q && cur.q.qi === m.qi) set({ submitted: m.submitted });
      return;
    case 'reveal': {
      const before = cur.scores.length ? cur.scores : (cur.room?.players ?? []).map((x) => ({ userId: x.id, score: 0, rank: 1, delta: 0, okMs: 0, correct: 0, out: null }));
      set({ ...roomAt('reveal'), reveal: { ...m.r, until: Date.now() + m.r.nextMs }, prevScores: before, scores: m.r.scores, countdownUntil: null, ...(m.r.held ? { held: m.r.held } : {}) });
      return;
    }
    case 'end':
      set({ end: m.end, q: null, reveal: null, countdownUntil: null });
      return;
    case 'left':
      stop();
      set({ ...EMPTY, out: { code: m.reason, text: LEFT_TEXT[m.reason] ?? '중계가 끝났어요.' } });
      return;
    case 'error':
      if (FATAL.has(m.code)) { stop(); set({ ...EMPTY, out: { code: m.code, text: m.code === 'no-room' && cur.room ? '방이 사라졌어요. 서버가 다시 시작됐거나 방이 닫혔어요.' : m.text } }); }
      return;
  }
}

function stop(): void {
  wantNo = null;
  if (retry) { clearTimeout(retry); retry = null; }
  const s = ws; ws = null;
  try { s?.close(); } catch { /* 무시 */ }
}

/** 중계 화면에 들어오면 부른다 (같은 방이면 그대로) */
export function startWatch(no: string): void {
  if (wantNo === no && (ws || retry)) return;
  stop();
  wantNo = no; tries = 0;
  watchUi.value = { ...EMPTY, no, status: 'connecting' };
  connect();
}
/** 중계 화면을 떠날 때 */
export function stopWatch(): void { stop(); watchUi.value = EMPTY; }
