// 실시간 대결: 웹소켓 /api/battle/ws 하나로 방 · 경기 상태를 받는다. 시간은 서버가 재고, 화면은 받은 남은 시간으로 그린다.
// 끊기면 1~5초 간격으로 다시 연결해 같은 방에 다시 들어간다(서버가 30초 기다림, 경기 끝나기 전엔 늦어도 받아 줌).
import { signal } from '@preact/signals';
import type {
  BattleConfig, BattleEnd, BattleHeld, BattleItemEvent, BattleItemMe, BattleMine, BattleQuestion, BattleReveal, BattleRoomView, BattleScore, BattleServerMsg,
} from '@quiz/core';
import { toast } from '../state.ts';

export interface BattleUi {
  status: 'idle' | 'connecting' | 'open' | 'down';
  no: string | null;
  room: BattleRoomView | null;
  countdownUntil: number | null;
  /** until = 시간 끝, open = 답을 낼 수 있는 시각(B 는 처음 2초 잠금) */
  q: (BattleQuestion & { until: number; open: number }) | null;
  /** 서버가 받아 준 문항 (B 에서 ack 만 오고 공개가 안 되면 = 틀려서 잠김) */
  acked: number | null;
  /** 이번 문항에 내가 낸 답 (보냈음 · 서버 확인 전 포함) */
  myPick: { qi: number; value: boolean | number | string } | null;
  submitted: number[];
  reveal: (BattleReveal & { until: number }) | null;
  /** 공개 직전 순위 (순위 이동 애니메이션) */
  prevScores: BattleScore[];
  scores: BattleScore[];
  hist: Record<number, BattleMine>;
  end: BattleEnd | null;
  /** 들어가지 못했거나 방에서 나가게 된 까닭 */
  out: { code: string; text: string } | null;
  downSince: number | null;
  /** D 아이템전: 내 아이템 · 이번 문항 효과(나에게만), 모두가 들고 있는 아이템, 이번 문항 사용 알림. at = 받은 시각(흐림 남은 시간 계산) */
  items: (BattleItemMe & { at: number }) | null;
  held: BattleHeld[];
  uses: (BattleItemEvent & { at: number })[];
}
const EMPTY: BattleUi = {
  status: 'idle', no: null, room: null, countdownUntil: null, q: null, acked: null, myPick: null, submitted: [], reveal: null,
  prevScores: [], scores: [], hist: {}, end: null, out: null, downSince: null, items: null, held: [], uses: [],
};
export const battle = signal<BattleUi>(EMPTY);
const set = (p: Partial<BattleUi>) => { battle.value = { ...battle.value, ...p }; };

let ws: WebSocket | null = null;
let wantNo: string | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let tries = 0;
let joined = false;

const OUT_TEXT: Record<string, string> = {
  'other-tab': '다른 탭(또는 기기)에서 대결을 열어서 여기 연결은 닫았어요.',
  kick: '방장이 방에서 내보냈어요.',
  closed: '방이 닫혔어요.',
  restart: '서버가 다시 시작돼서 방이 사라졌어요.',
};
const JOIN_ERRORS = new Set(['no-room', 'forfeit', 'playing', 'full', 'kicked']);

function url(): string { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/battle/ws'; }

function connect(): void {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  if (retry) { clearTimeout(retry); retry = null; }
  if (battle.value.status !== 'down') set({ status: 'connecting' });
  const s = new WebSocket(url());
  ws = s;
  s.onopen = () => {
    if (ws !== s) return;
    tries = 0;
    set({ status: 'open' });
    if (wantNo) s.send(JSON.stringify({ t: 'join', no: wantNo }));
  };
  s.onmessage = (e) => { if (ws === s) { try { onMsg(JSON.parse(String(e.data)) as BattleServerMsg); } catch (x) { console.warn('[battle]', x); } } };
  s.onclose = () => {
    if (ws !== s) return;
    ws = null;
    if (!wantNo) { set({ status: 'idle' }); return; }
    const was = battle.value;
    set({ status: 'down', downSince: was.downSince ?? Date.now() });
    tries++;
    retry = setTimeout(connect, Math.min(5000, 1000 * tries));
  };
}

function send(m: unknown): boolean {
  if (!ws || ws.readyState !== WebSocket.OPEN) { toast('연결이 끊겨 있어요. 다시 연결하는 중이에요.', 'err'); return false; }
  ws.send(JSON.stringify(m));
  return true;
}

const mineMap = (ms: BattleMine[]) => Object.fromEntries(ms.map((m) => [m.qi, m])) as Record<number, BattleMine>;

function onMsg(m: BattleServerMsg): void {
  const cur = battle.value;
  switch (m.t) {
    case 'room': {
      joined = true;
      const r = m.room;
      const p: Partial<BattleUi> = { room: r, downSince: null, out: null };
      if (r.game) {
        p.scores = r.game.scores; p.hist = { ...cur.hist, ...mineMap(r.game.mine) };
        if (r.game.held) p.held = r.game.held;
        if (r.game.uses && r.state === 'question') { const t0 = Date.now(); p.uses = r.game.uses.map((u) => ({ ...u, at: cur.uses.find((x) => x.qi === u.qi && x.userId === u.userId)?.at ?? t0 })); }
      }
      if (r.state === 'waiting') { p.q = null; p.reveal = null; p.countdownUntil = null; p.myPick = null; p.submitted = []; }
      set(p);
      return;
    }
    case 'chat': {
      if (!cur.room) return;
      set({ room: { ...cur.room, chat: [...cur.room.chat, m.msg].slice(-50) } });
      return;
    }
    case 'countdown':
      set({ countdownUntil: Date.now() + m.ms, end: null, hist: {}, q: null, reveal: null, myPick: null, prevScores: [], scores: [], items: null, held: [], uses: [] });
      return;
    case 'question': {
      const t0 = Date.now();
      const q = { ...m.q, until: t0 + m.q.leftMs, open: t0 + (m.q.lockMs ?? 0) };
      const same = cur.q?.qi === m.q.qi;
      set({
        ...(same ? {} : { uses: cur.uses.filter((u) => u.qi === m.q.qi), items: cur.items && cur.items.qi === m.q.qi ? cur.items : null }),
        q, reveal: null, countdownUntil: null, acked: m.mine && m.mine.value !== null ? m.q.qi : null,
        myPick: m.mine && m.mine.value !== null ? { qi: m.q.qi, value: m.mine.value } : null,
        submitted: cur.room?.game && cur.room.game.qi === m.q.qi ? cur.room.game.submitted : [],
      });
      return;
    }
    case 'progress':
      if (cur.q && cur.q.qi === m.qi) set({ submitted: m.submitted });
      return;
    case 'ack': set({ acked: m.qi }); return;
    case 'items': {
      const t0 = Date.now();
      const p: Partial<BattleUi> = { items: { ...m.me, at: t0 } };
      // 시간 더: 내 마감 · 제한 시간을 늘린다 (시간 원은 until 이 바뀌면 새로 그린다)
      if (cur.q && cur.q.qi === m.me.qi && !cur.reveal && cur.q.limitMs !== m.me.limitMs) p.q = { ...cur.q, until: t0 + m.me.leftMs, limitMs: m.me.limitMs };
      set(p);
      return;
    }
    case 'itemUse':
      set({ uses: [...cur.uses.filter((u) => u.qi === m.ev.qi), { ...m.ev, at: Date.now() }], held: m.ev.held });
      return;
    case 'reveal': {
      const meId = cur.room?.players.find((x) => x.me)?.id;
      const mine = m.r.picks.find((x) => x.userId === meId);
      const hist = { ...cur.hist };
      if (mine) hist[m.r.qi] = { qi: m.r.qi, value: cur.myPick?.qi === m.r.qi ? cur.myPick.value : mine.value, correct: mine.correct, points: mine.points, ms: mine.ms, ...(mine.spect ? { spect: true } : {}) };
      // 첫 공개 전엔 점수가 없으니 들어온 순서(모두 0점)를 이전 순위로
      const before = cur.scores.length ? cur.scores : (cur.room?.players ?? []).map((x) => ({ userId: x.id, score: 0, rank: 1, delta: 0, okMs: 0, correct: 0, out: null }));
      set({ reveal: { ...m.r, until: Date.now() + m.r.nextMs }, prevScores: before, scores: m.r.scores, hist, countdownUntil: null, ...(m.r.held ? { held: m.r.held } : {}) });
      return;
    }
    case 'end':
      set({ end: m.end, q: null, reveal: null, myPick: null, countdownUntil: null });
      return;
    case 'left':
      if (m.reason === 'leave') return;
      stopWanting();
      if (cur.end) { set({ status: 'idle' }); return; }   // 결과를 보고 있으면 결과는 그대로 둔다
      set({ ...EMPTY, out: { code: m.reason, text: OUT_TEXT[m.reason] ?? '방에서 나왔어요.' } });
      return;
    case 'error':
      if (JOIN_ERRORS.has(m.code)) {
        // 방에 들어가지 못함 (또는 다시 연결했더니 방이 사라짐)
        const lost = m.code === 'no-room' && !!cur.room;
        stopWanting();
        set({ ...EMPTY, out: { code: m.code, text: lost ? '방이 사라졌어요. 서버가 다시 시작됐거나 방이 닫혔어요.' : m.text } });
        return;
      }
      if (m.code === 'late' || m.code === 'twice' || m.code === 'bad' || m.code === 'early' || m.code === 'spectator') set({ myPick: cur.myPick && m.code === 'twice' ? cur.myPick : null });
      if (m.code === 'late') return;   // B: 거의 동시에 맞힌 두 번째 사람 — 공개 화면만 보이면 된다
      toast(m.text, 'err');
      return;
  }
}

function stopWanting(): void {
  wantNo = null; joined = false;
  if (retry) { clearTimeout(retry); retry = null; }
  const s = ws; ws = null;
  try { s?.close(); } catch { /* 무시 */ }
}

/** 방 화면에 들어오면 부른다 (같은 방이면 그대로) */
export function enterRoom(no: string): void {
  if (wantNo === no && (ws || retry)) return;
  if (wantNo && wantNo !== no) stopWanting();
  wantNo = no; joined = false;
  set({ ...EMPTY, no, status: 'connecting' });
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'join', no }));
  else connect();
}
/** 직접 나가기 (경기 중이면 기권) */
export function leaveRoom(): void {
  if (ws && ws.readyState === WebSocket.OPEN && wantNo) ws.send(JSON.stringify({ t: 'leave' }));
  stopWanting();
  battle.value = EMPTY;
}
/** 나가지 않고 연결만 끊기 (경기 중 다른 화면으로 갈 때: 서버는 '연결 끊김'으로 기다린다) */
export function detachRoom(): void {
  stopWanting();
  battle.value = EMPTY;
}
/** 끊겼을 때 '지금 다시 연결' */
export function reconnectNow(): void { if (wantNo) { tries = 0; connect(); } }

export const bSend = {
  ready: (on: boolean) => send({ t: 'ready', on }),
  chat: (text: string) => send({ t: 'chat', text }),
  config: (config: Partial<BattleConfig>) => send({ t: 'config', config }),
  kick: (userId: number) => send({ t: 'kick', userId }),
  start: () => send({ t: 'start' }),
  answer: (qi: number, value: boolean | number | string) => {
    const cur = battle.value;
    if (!cur.q || cur.q.qi !== qi || cur.myPick?.qi === qi || cur.reveal || Date.now() < cur.q.open) return;
    if (send({ t: 'answer', qi, value })) set({ myPick: { qi, value }, submitted: [...new Set([...cur.submitted, cur.room?.players.find((p) => p.me)?.id ?? -1])] });
  },
  /** D: 아이템 쓰기 (칸 0 · 1). 쓸 수 있는지는 서버가 다시 검사 */
  item: (slot: number) => {
    const cur = battle.value;
    if (!cur.q || cur.reveal || cur.myPick?.qi === cur.q.qi || !cur.items || cur.items.qi !== cur.q.qi || cur.items.used || !cur.items.slots[slot]) return;
    send({ t: 'item', qi: cur.q.qi, slot });
  },
  dismissEnd: () => set({ end: null, hist: {} }),
};

/** 경기 화면(문항 · 공개)이면 위 메뉴를 숨긴다 */
export const battlePlaying = (b: BattleUi) => !b.end && !!b.room && (b.room.state === 'question' || b.room.state === 'reveal' || !!b.q || !!b.reveal);
