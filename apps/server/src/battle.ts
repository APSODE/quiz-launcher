// 실시간 대결 (2026-12-18, 시안 battle-2026-12-18 · 방식 A 동시 답 점수전 · 2차: B 먼저 맞히기 · C 생존전)
//   - B(first): 문항당 기회 한 번, 틀리면 잠김(감점 없음). 서버가 받은 순서로 처음 맞힌 한 사람만 100점 → 바로 공개.
//     처음 2초는 답을 받지 않는다. 연결된 사람이 모두 틀리거나 시간이 끝나면 공개.
//   - C(survive): 공개 때 남은 사람 중 틀림 · 못 냄(끊긴 사람 포함) → 탈락. 남은 사람이 모두 틀리면 아무도 탈락 안 함.
//     한 명 남으면 끝, 문제가 다 떨어지면 공동 생존. 탈락자는 구경(답은 서버가 거부).
//
// 브라우저 ⇄ 웹소켓 /api/battle/ws ⇄ 이 서버. 방 목록 · 만들기는 HTTP(/api/battle/rooms).
//   - 방 상태는 서버 메모리(BattleHub)에만 둔다. 재배포하면 열린 방은 사라지고, 끝난 판만 DB(battles · battle_players · battle_answers)에 남는다.
//   - 연결: 로그인 쿠키 + Origin = PUBLIC_ORIGIN 확인(shell.ts 와 같은 방식). 사람마다 연결 하나(새 탭이 열리면 앞 연결을 닫는다).
//   - 시간은 서버가 잰다(받은 시각 기준). 정답 · 인정 답 · 해설은 reveal 전까지 보내지 않고, 힌트는 아예 보내지 않는다.
//   - 대결 답은 session_answers · 열공 점수 · 리더보드 · 첫 풀이 기록 · 복습 카드에 넣지 않는다.
//   - 상태: waiting → countdown(3초) → question(제한 시간) → reveal(5초) → … → 끝(결과 저장 뒤 바로 waiting 으로 돌아감)
//   - 끊김: 30초 동안 '연결 끊김'으로 기다리고, 넘으면 중도 퇴장 표시. 경기 끝나기 전엔 다시 들어오면 받아 준다(지나간 문항 0점).
//     직접 '나가기'는 기권(그 판엔 다시 못 들어옴).
// D 아이템전(12-21): 점수는 점수전과 같고, 맞히면 공개 때 상자(최대 2칸). 쓰기('item')는 문항당 하나 · 답 내기 전에만, 서버가 모두 검사한다.
//   - 반 지우기의 지운 보기 · 힌트 내용은 쓴 사람에게만('items'). 다른 참가자 · 중계에는 누가 무엇을 썼는지만('itemUse').
//   - 시간 더: 사람마다 마감이 달라진다(deadline + extraMs). 공개 = 연결된 사람이 모두 냈거나 각자 마감이 모두 지났을 때.
//   - 흐림: 쓸 때 1위(내가 1위면 2위)에게 다음 문항 처음 3초. 대상이 방패를 들고 있으면 그 자리에서 방패를 하나 쓰고 막는다.
// 중계(관전 전용, 12-21): 웹소켓 /api/battle/ws?watch=<방번호> — 참가자 연결과 따로(같은 사람의 참가 연결을 닫지 않음).
//   - 방 설정 watch 가 꺼진 방은 거부, 방당 BATTLE_WATCH_MAX 명까지. 참가자 인원 · 준비 · 시작 · 모두 냈으면 공개 · 생존 판정 어디에도 들어가지 않고,
//     참가자에게 가는 메시지에 중계 정보(수 · 이름)가 없다. 중계 연결이 보내는 메시지는 모두 무시.
//   - 공개 전엔 문제 · 보기 · 시간 · 제출 여부 · 점수만. 정답 · 해설 · 고른 답은 reveal 때 참가자와 같은 내용이 나간다.
// 다음 판 대기자(12-21): 경기 중(countdown · question · reveal)인 방에 join 하면 거부하지 않고 r.queue 에 넣는다.
//   - r.players 와 따로라 이번 판의 점수 · 순위 · 모두 냈으면 공개 · 생존 판정 · 아이템 · 대결 기록(DB) 어디에도 안 들어간다.
//   - 받는 것은 중계와 같은 공개 규칙: 방 모습(view, queued 표시) · 카운트다운 · 문항(watchQ, 내 답 없음) · 제출 현황 · 공개 · 아이템 사용 알림 · 결과(mine 없음).
//     answer · item · ready · start · chat · config · kick 은 거부(queued). leave 만 받는다(대기 그만두기).
//   - 자리 예약: 참가자(기권 제외) + 대기자 ≤ 최대 인원. 끊기면 30초(dropMs) 자리를 잡아 두고, 그 안에 다시 들어오면 대기 그대로.
//   - 경기가 끝나면(finish) 결과를 보낸 뒤 대기자를 준비 꺼진 일반 참가자로 옮긴다(대기실 waiting 에선 r.queue 가 늘 비어 있음).
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { randomInt } from 'node:crypto';
import { Hono } from 'hono';
import { WebSocketServer, WebSocket } from 'ws';
import {
  BATTLE_CHAT_MAX, BATTLE_COUNTDOWN_MS, BATTLE_DROP_MS, BATTLE_FIRST_LOCK_MS, BATTLE_FIRST_POINTS, BATTLE_MAX_MIN, BATTLE_MODES, BATTLE_WATCH_MAX, BATTLE_REVEAL_MS, BATTLE_TYPES, EXAMS,
  BATTLE_HARD_MIN_N, BATTLE_ITEM_BLUR_MS, BATTLE_ITEM_SLOTS, BATTLE_ITEM_TIME_SEC, battleClip, battleItemTier, battleRollItem, battleScored,
  type BattleHeld, type BattleItemEvent, type BattleItemKind, type BattleItemMe, battleMixLabel, battleMixOf, battlePoints, battleQuota, battleRanksFor, battleSecOk, gradeAnswer, type BattleMode,
  type BattleMix, type BattleMixCount, type BattleOrder,
  type BattleChatMsg, type BattleConfig, type BattleEnd, type BattleMine, type BattlePool, type BattleQuestion, type BattleReveal,
  type BattleRoomSummary, type BattleRoomView, type BattleWatchMsg, type BattleWatchView, type BattleScope, type BattleScore, type BattleServerMsg, type BattleState, type BattleType,
  type Exam, type Item, type LiveBattleRoom,
} from '@quiz/core';
import type { AppContext } from './context.ts';
import { all, get, run, tx } from './db.ts';
import { hiddenIds } from './hidden.ts';
import { requireUser, userFromCookieHeader, type Env } from './auth.ts';
import { body, fail, now } from './util.ts';

const MAX_MSG = 4 * 1024;
const PING_MS = 25_000;
const CHAT_KEEP = 50;
const MAX_ROOMS = 100;

export interface BattleOpts {
  secMs: number;        // 설정의 '1초'가 실제로 몇 ms 인지 (테스트에서 줄임)
  countdownMs: number;
  revealMs: number;
  dropMs: number;       // 경기 중 끊긴 사람을 '연결 끊김'으로 기다리는 시간
  waitDropMs: number;   // 대기실에서 끊긴 사람 자리를 비우기까지
  idleMs: number;       // 대기실 무활동이면 닫기
  emptyMs: number;      // 아무도 없는 방(만들고 안 들어옴)을 지우기까지
  chatGapMs: number;    // 채팅 1초 1회
  sweepMs: number;
  firstLockMs: number;  // B: 처음 답을 막는 시간
  blurMs: number;       // D: 흐림 길이
}
export const DEFAULT_BATTLE_OPTS: BattleOpts = {
  secMs: 1000, countdownMs: BATTLE_COUNTDOWN_MS, revealMs: BATTLE_REVEAL_MS, dropMs: BATTLE_DROP_MS,
  waitDropMs: 30_000, idleMs: 10 * 60_000, emptyMs: 60_000, chatGapMs: 1000, sweepMs: 15_000, firstLockMs: BATTLE_FIRST_LOCK_MS,
  blurMs: BATTLE_ITEM_BLUR_MS,
};

type Send = (m: BattleServerMsg) => void;
type Value = boolean | number | string;
interface Ans { value: Value | null; ms: number | null; correct: boolean; points: number; spect?: boolean }
interface Player {
  id: number; nick: string; joinedAt: number; ready: boolean;
  conn: 'on' | 'drop' | 'gone'; dropAt: number | null; leftEarly: boolean;
  client: Client | null; score: number; okMs: number; correct: number; answers: Map<number, Ans>;
  lastChat: number; timer: ReturnType<typeof setTimeout> | null;
  /** C: 탈락한 문항(0부터), 생존이면 null */
  out: number | null;
  /** D: 칸(빈칸 null) · 받은 상자 수 · 쓴 수 · 이번 문항 효과 · 다음 문항에 걸릴 흐림(건 사람) */
  slots: (BattleItemKind | null)[]; got: number; usedN: number; iq: ItemQ; pendingBlur: number | null;
}
/** D: 이번 문항 아이템 효과 (문항마다 새로) */
interface ItemQ { used: BattleItemKind | null; double: boolean; removed: number[]; hint: string | null; extraMs: number; blurBy: number | null; blocked: boolean }
const noIQ = (): ItemQ => ({ used: null, double: false, removed: [], hint: null, extraMs: 0, blurBy: null, blocked: false });
const emptySlots = (): (BattleItemKind | null)[] => Array.from({ length: BATTLE_ITEM_SLOTS }, () => null);
/** 다음 판 대기자 (경기 중에 들어온 사람, r.players 와 따로) */
interface Queued { id: number; nick: string; joinedAt: number; client: Client | null; conn: 'on' | 'drop'; timer: ReturnType<typeof setTimeout> | null }
/** 문항마다 공개 때 정해진 것 (결과 화면용) */
interface QLog { winner: number | null; winnerMs: number | null; why: 'first' | 'allwrong' | 'time'; out: number[]; tie: boolean; aliveBefore: number }
/** id = 별칭을 따라간 최종 ID, unit = 세트의 장(없으면 '기타') */
interface QItem { item: Item; setTitle: string; subject: string; id: string; unit: string }
interface Room {
  no: string; name: string; hostId: number; config: BattleConfig; state: BattleState;
  players: Map<number, Player>; chat: BattleChatMsg[]; kicked: Set<number>;
  /** 다음 판 대기자 (경기 중에만 있음, 끝나면 참가자로 옮김) */
  queue: Map<number, Queued>;
  items: QItem[]; qi: number; qStart: number; deadline: number; limitMs: number; phaseEnd: number;
  timer: ReturnType<typeof setTimeout> | null; lastActive: number; startedAt: number; lastReveal: BattleReveal | null;
  /** B: 이번 문항 먼저 맞힌 사람, 답을 받기 시작하는 시각 */
  winner: number | null; openAt: number;
  qlog: QLog[];
  /** 대기실: 참가자 숨김까지 빼고 센 쓸 수 있는 문항 수 (have) · 숨김 빼기 전 (base) */
  have: number; base: number;
  /** 대기실: 지금 범위에서 방 사람들 기준 우선 문제 수 (개수만) */
  mixCount: BattleMixCount | null;
  /** 중계 연결 · 마지막 결과(다음 판 시작 때까지, 늦게 온 중계용) */
  watchers: Set<Watcher>; lastEnd: Omit<BattleEnd, 'mine'> | null;
  /** D: 이번 문항 아이템 사용 알림 (다시 연결 · 늦게 온 중계용) */
  uses: BattleItemEvent[];
}

/** 중계 연결 하나 (관전 전용) */
export interface Watcher { userId: number; send: (m: BattleWatchMsg) => void; close: () => void; roomNo: string | null }

/** 연결 하나 (웹소켓 또는 테스트용 가짜) */
export interface Client { userId: number; nick: string; send: Send; close: () => void; roomNo: string | null }

const err = (code: string, text: string): BattleServerMsg => ({ t: 'error', code, text });

/** 문항이 대결에 쓸 수 있는 모양인지 (ox · choice · short, 정답이 제대로 있는 것) */
export function battleUsable(q: Item): q is Item & { type: BattleType } {
  if (!(BATTLE_TYPES as readonly string[]).includes(q.type)) return false;
  if (q.type === 'ox') return typeof q.answer === 'boolean';
  if (q.type === 'choice') return !!q.choices && q.choices.length >= 2 && Number.isInteger(q.answerIndex) && q.answerIndex! >= 0 && q.answerIndex! < q.choices.length;
  return !!q.answers && q.answers.some((a) => typeof a === 'string' && a.trim() !== '');
}

/** 신고 대기(처리 전) 문항 ID (별칭 해소) */
function reportedIds(app: AppContext): Set<string> {
  return new Set(all<{ item_id: string }>(app.db, "SELECT item_id FROM reports WHERE status = 'open'").map((r) => app.resolve(r.item_id)));
}

const inScope = (s: BattleScope, set: { path: string; unit: string }) =>
  s.kind === 'all' || (s.kind === 'unit' && s.units.includes(set.unit || '기타')) || (s.kind === 'set' && s.paths.includes(set.path));

/** 범위 안에서 쓸 수 있는 문항 (숨김 · 신고 대기 · 서술형 · 계산형 · 단어집 제외) */
export function battleItems(app: AppContext, subject: string, exam: Exam, scope: BattleScope, exclude: Set<string>): QItem[] {
  const out: QItem[] = [];
  const seen = new Set<string>();
  for (const s of app.content.data.sets.values()) {
    const sm = s.summary;
    if (sm.subject.normalize('NFC') !== subject || sm.exam !== exam || sm.kind === '단어집') continue;
    if (!inScope(scope, sm)) continue;
    for (const it of s.items) {
      const id = app.resolve(it.itemId);
      if (seen.has(id) || exclude.has(id) || !battleUsable(it)) continue;
      seen.add(id);
      out.push({ item: it, setTitle: sm.title, subject, id, unit: sm.unit || '기타' });
    }
  }
  return out;
}

/**
 * 방 만들기 창: 장 · 세트별 쓸 수 있는 문항 수.
 * people = 출제 성향 미리보기에서 기록을 합칠 사람들(방 만들 때는 나만, 설정 바꾸기 창은 방 사람들). 세트별 개수만 돌려준다.
 */
export function battlePool(app: AppContext, userId: number, subject: string, exam: Exam, people: number[] = [userId]): BattlePool {
  const ex = new Set([...hiddenIds(app, userId), ...reportedIds(app)]);
  const md = battleMixData(app, people, subject, exam);
  const units = new Map<string, number>();
  const sets: { s: BattlePool['sets'][number]; mx: Omit<BattleMixCount, 'people'> }[] = [];
  let total = 0;
  for (const s of app.content.data.sets.values()) {
    const sm = s.summary;
    if (sm.subject.normalize('NFC') !== subject || sm.exam !== exam || sm.kind === '단어집') continue;
    const its = battleItems(app, subject, exam, { kind: 'set', paths: [sm.path] }, ex);
    const n = its.length;
    if (!n) continue;
    total += n;
    const u = sm.unit || '기타';
    units.set(u, (units.get(u) ?? 0) + n);
    sets.push({ s: { path: sm.path, title: sm.title, unit: u, n }, mx: mixCountOf(its, md) });
  }
  sets.sort(({ s: a }, { s: b }) => a.unit.localeCompare(b.unit, 'ko', { numeric: true }) || a.title.localeCompare(b.title, 'ko', { numeric: true }));
  return {
    total, units: [...units].map(([unit, n]) => ({ unit, n })).sort((a, b) => a.unit.localeCompare(b.unit, 'ko', { numeric: true })),
    sets: sets.map((x) => x.s), users: battleUserCap(app),
    mix: { sets: sets.map((x) => x.mx), people: people.length },
  };
}

// ── 출제 성향 (12-19) ──
/** 우선 문제를 고르는 데 쓰는 기록. wrong = 문항별 틀린 사람 수, seen = 누군가 푼 문항, rates = 첫 풀이 오답률(풀이 5회 이상만) */
export interface BattleMixData { wrong: Map<string, number>; seen: Set<string>; rates: Map<string, number> }
/**
 * 사람들의 기록을 합친다 (대결 기록 battle_answers 는 넣지 않음).
 *  - 틀린 문제: 사람마다 일반 풀이의 마지막 답이 틀림 · 찍어서 맞힘 · 보고 맞힘(끝없이 풀기와 같은 방식) 이거나 다시 풀 목록에 담은 문제. 문항별로 그런 사람 수
 *  - 푼 문제: 누구든 일반 풀이 기록이 있는 문제
 *  - 오답률: 모든 사용자 첫 풀이(item_first_attempts) 기준, 풀이 5회 미만은 뺀다
 */
export function battleMixData(app: AppContext, userIds: number[], subject: string, exam: Exam): BattleMixData {
  const ids = [...new Set(userIds)].filter((x) => Number.isInteger(x));
  const wrong = new Map<string, number>(), seen = new Set<string>(), rates = new Map<string, number>();
  for (const [id, s] of app.firstAttemptStats()) if (s.n >= BATTLE_HARD_MIN_N) rates.set(id, (s.n - s.correct) / s.n);
  if (!ids.length) return { wrong, seen, rates };
  const ph = ids.map(() => '?').join(', ');
  const last = new Map<number, Map<string, boolean>>();   // 사람 → 문항 → 마지막 답이 '틀림(찍어서 맞힘 포함)'
  for (const r of all<{ user_id: number; item_id: string; correct: number; guessed: number }>(app.db,
    `SELECT s.user_id, a.item_id, a.correct, a.guessed FROM session_answers a JOIN quiz_sessions s ON s.id = a.session_id
     WHERE s.user_id IN (${ph}) AND s.subject = ? AND s.exam = ? ORDER BY s.finished_at, a.session_id, a.seq`, ...ids, subject, exam)) {
    const id = app.resolve(r.item_id);
    seen.add(id);
    let m = last.get(r.user_id);
    if (!m) { m = new Map(); last.set(r.user_id, m); }
    m.set(id, !r.correct || !!r.guessed);   // guessed 1 찍었어요 · 2 보고 풀었어요 모두 틀린 문제로
  }
  const bad = new Map<number, Set<string>>(ids.map((u) => [u, new Set<string>()]));
  for (const [u, m] of last) for (const [id, b] of m) if (b) bad.get(u)!.add(id);
  for (const r of all<{ user_id: number; item_id: string }>(app.db, `SELECT user_id, item_id FROM pinned_items WHERE user_id IN (${ph}) AND subject = ?`, ...ids, subject)) {
    bad.get(r.user_id)?.add(app.resolve(r.item_id));
  }
  for (const set of bad.values()) for (const id of set) wrong.set(id, (wrong.get(id) ?? 0) + 1);
  return { wrong, seen, rates };
}
/** 문항별 우선 점수(높을수록 먼저). 후보가 아닌 문항은 없음 */
export function battleMixPrio(kind: BattleMix['kind'], pool: { id: string }[], d: BattleMixData): Map<string, number> {
  const m = new Map<string, number>();
  if (kind === 'even') return m;
  for (const x of pool) {
    if (kind === 'wrong') { const w = d.wrong.get(x.id); if (w) m.set(x.id, w); }
    else if (kind === 'new') { if (!d.seen.has(x.id)) m.set(x.id, 1); }
    else { const r = d.rates.get(x.id); if (r != null && r > 0) m.set(x.id, r); }   // 어려운 문제: 풀이 5회 이상 · 틀린 사람이 있는 것
  }
  return m;
}
function mixCountOf(pool: { id: string }[], d: BattleMixData): Omit<BattleMixCount, 'people'> {
  return { wrong: battleMixPrio('wrong', pool, d).size, new: battleMixPrio('new', pool, d).size, hard: battleMixPrio('hard', pool, d).size };
}

/**
 * 이번 판 문항 고르기 (중복 없이 최대 n개).
 *  - 골고루: 범위에서 무작위
 *  - 그 밖: 몫 = round(n × share%)(적어도 1)만큼 우선 문제에서 점수 높은 순(같으면 무작위), 남은 자리는 나머지 전체에서 무작위
 *  - 순서: shuffle 섞기 · easy 오답률 낮은 → 높은 · hard 그 반대(오답률 모르는 문항은 중간) · unit 장 순서(같은 장 안은 섞기)
 */
export function pickBattleItems<T extends { id: string; unit: string }>(pool: T[], n: number, mix: BattleMix, order: BattleOrder, prio: Map<string, number>, rates: Map<string, number>): T[] {
  const mixed = shuffle(pool.slice());
  let chosen: T[];
  const quota = battleQuota(n, mix);
  if (!quota) chosen = mixed.slice(0, n);
  else {
    const take = mixed.filter((x) => prio.has(x.id)).sort((a, b) => prio.get(b.id)! - prio.get(a.id)!).slice(0, quota);   // 섞은 뒤 안정 정렬 = 같은 점수는 무작위
    const used = new Set(take);
    chosen = [...take, ...mixed.filter((x) => !used.has(x)).slice(0, n - take.length)];
  }
  return orderBattleItems(chosen, order, rates);
}
export function orderBattleItems<T extends { id: string; unit: string }>(items: T[], order: BattleOrder, rates: Map<string, number>): T[] {
  const a = shuffle(items.slice());
  if (order === 'unit') return a.sort((x, y) => x.unit.localeCompare(y.unit, 'ko', { numeric: true }));
  if (order === 'easy' || order === 'hard') {
    const known = a.map((x) => rates.get(x.id)).filter((r): r is number => r != null).sort((x, y) => x - y);
    const mid = known.length ? known[Math.floor((known.length - 1) / 2)] : 0;
    const r = (x: T) => rates.get(x.id) ?? mid;
    return a.sort((x, y) => (order === 'easy' ? r(x) - r(y) : r(y) - r(x)));
  }
  return a;
}

/** 최대 인원 상한 = 활성 가입자 수(정지 · 삭제 제외), 적어도 2 */
export function battleUserCap(app: AppContext): number {
  return Math.max(BATTLE_MAX_MIN, get<{ n: number }>(app.db, "SELECT COUNT(*) AS n FROM users WHERE status = 'active'")!.n);
}

/**
 * 설정 검사 (base 가 있으면 바꾼 것만 덮어쓴다). 틀리면 문구를 던진다.
 *  - n: 1 이상 정수(범위 문항 수로 줄이는 것은 fitN 에서), max: 2 이상 정수(가입자 수를 넘으면 가입자 수로 맞춤), sec: 15 ~ 90초 15초 간격
 *  - notes: 맞춘 까닭(창과 같은 문구)
 */
export function cleanConfig(app: AppContext, b: Record<string, unknown>, base?: BattleConfig, notes: string[] = []): BattleConfig {
  const pick = <T>(k: string, ok: (v: unknown) => boolean, def: T | undefined, msg: string): T => {
    const v = k in b ? b[k] : def;
    if (v === undefined || !ok(v)) throw new Error(msg);
    return v as T;
  };
  const subject = (pick<string>('subject', (v) => typeof v === 'string' && v.length <= 100, base?.subject, '과목을 골라 주세요.')).normalize('NFC');
  const exam = pick<Exam>('exam', (v) => EXAMS.includes(v as Exam), base?.exam, '시험을 골라 주세요.');
  const hasSets = [...app.content.data.sets.values()].some((s) => s.summary.subject.normalize('NFC') === subject && s.summary.exam === exam && s.summary.kind !== '단어집');
  if (!hasSets) throw new Error('이 과목 · 시험에는 문제 세트가 없어요.');
  const strs = (v: unknown) => Array.isArray(v) && v.length >= 1 && v.length <= 60 && v.every((x) => typeof x === 'string' && x.length <= 400);
  const scope = pick<BattleScope>('scope', (v) => {
    const s = v as BattleScope;
    if (!s || typeof s !== 'object') return false;
    if (s.kind === 'all') return true;
    if (s.kind === 'unit') return strs(s.units);
    if (s.kind === 'set') return strs(s.paths);
    return false;
  }, base?.scope, '범위를 골라 주세요.');
  const cleanScope: BattleScope = scope.kind === 'all' ? { kind: 'all' } : scope.kind === 'unit' ? { kind: 'unit', units: [...new Set(scope.units.map((u) => u.normalize('NFC')))] } : { kind: 'set', paths: [...new Set(scope.paths.map((p) => p.normalize('NFC')))] };
  const n = pick<number>('n', (v) => Number.isInteger(v) && (v as number) >= 1, base?.n ?? 10, '문제 수는 1 이상 숫자로 넣어 주세요.');
  const sec = pick<number>('sec', battleSecOk, base?.sec ?? 15, '제한 시간은 15 · 30 · 45 · 60 · 75 · 90초 중 하나예요.');
  const cap = battleUserCap(app);
  let max = pick<number>('max', (v) => Number.isInteger(v) && (v as number) >= BATTLE_MAX_MIN, base?.max ?? Math.min(8, cap), `최대 인원은 ${BATTLE_MAX_MIN} ~ ${cap} 사이 숫자로 넣어 주세요.`);
  if (max > cap) { notes.push(`최대 ${cap}명이라 ${cap}명으로 맞췄어요.`); max = cap; }
  const mode = pick<BattleMode>('mode', (v) => (BATTLE_MODES as readonly string[]).includes(v as string), base?.mode ?? 'score', '방식은 점수전 · 먼저 맞히기 · 생존전 · 아이템전 중 하나예요.');
  const visible = pick<boolean>('visible', (v) => typeof v === 'boolean', base?.visible ?? true, 'visible 은 참 · 거짓이에요.');
  const watch = pick<boolean>('watch', (v) => typeof v === 'boolean', base?.watch ?? true, 'watch 는 참 · 거짓이에요.');
  // 출제 성향 · 순서: 보낸 값이 틀리면 기본값(예전 클라이언트는 안 보냄 → 지금 값 유지)
  const { mix, order } = battleMixOf({ mix: 'mix' in b ? b.mix : base?.mix, order: 'order' in b ? b.order : base?.order });
  return { subject, exam, scope: cleanScope, n, sec, max, mode, visible, watch, mix, order };
}

/** 문제 수를 범위의 쓸 수 있는 문항 수(avail)로 줄인다. 0 이면 문구를 던진다 */
export function fitN(cfg: BattleConfig, avail: number, notes: string[] = []): BattleConfig {
  if (!avail) throw new Error('이 범위에는 대결에 쓸 수 있는 문항(OX · 객관식 · 단답)이 없어요.');
  if (cfg.n <= avail) return cfg;
  notes.push(`범위에 ${avail}문항뿐이라 ${avail}문제로 맞췄어요.`);
  return { ...cfg, n: avail };
}

export function scopeLabel(app: AppContext, s: BattleScope): string {
  const more = (xs: string[]) => (xs.length <= 2 ? xs.join(' · ') : `${xs.slice(0, 2).join(' · ')} 외 ${xs.length - 2}개`);
  if (s.kind === 'all') return '과목 전체 무작위';
  if (s.kind === 'unit') return more(s.units);
  return more(s.paths.map((p) => app.content.data.sets.get(p)?.summary.title ?? p.split('/').pop() ?? p));
}

export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 답 형식 검사: OX = 참/거짓, 객관식 = 0-기반 번호, 단답 = 1~200자 글. 아니면 null */
function cleanValue(q: Item, v: unknown): Value | null {
  if (q.type === 'ox') return typeof v === 'boolean' ? v : null;
  if (q.type === 'choice') return Number.isInteger(v) && (v as number) >= 0 && (v as number) < (q.choices?.length ?? 0) ? (v as number) : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s && s.length <= 200 ? s : null;
}
const answerOf = (q: Item): Value => (q.type === 'ox' ? q.answer as boolean : q.type === 'choice' ? q.answerIndex! : (q.displayAnswer || q.answers![0]));
const displayOf = (q: Item): string => (q.type === 'ox' ? (q.answer ? 'O' : 'X') : q.type === 'choice' ? `${q.answerIndex! + 1}번 · ${q.choices![q.answerIndex!]}` : (q.displayAnswer || q.answers![0]));

export class BattleHub {
  rooms = new Map<string, Room>();
  clients = new Map<number, Client>();
  opts: BattleOpts;
  private app: AppContext;
  private sweeper: ReturnType<typeof setInterval>;

  constructor(app: AppContext, opts: Partial<BattleOpts> = {}) {
    this.app = app;
    this.opts = { ...DEFAULT_BATTLE_OPTS, ...opts };
    this.sweeper = setInterval(() => this.sweep(), this.opts.sweepMs);
    this.sweeper.unref?.();
  }
  stop(): void {
    clearInterval(this.sweeper);
    for (const r of this.rooms.values()) { if (r.timer) clearTimeout(r.timer); for (const p of r.players.values()) if (p.timer) clearTimeout(p.timer); for (const q of r.queue.values()) if (q.timer) clearTimeout(q.timer); }
  }

  // ── 방 만들기 · 목록 ──
  create(userId: number, nick: string, b: Record<string, unknown>): string {
    let config: BattleConfig;
    const notes: string[] = [];
    const ex = new Set([...hiddenIds(this.app, userId), ...reportedIds(this.app)]);
    try {
      config = cleanConfig(this.app, b, undefined, notes);
      config = fitN(config, battleItems(this.app, config.subject, config.exam, config.scope, ex).length, notes);
    } catch (e) { fail(400, (e as Error).message); }
    if (this.rooms.size >= MAX_ROOMS) fail(503, '열린 방이 너무 많아요. 잠시 뒤에 다시 해 주세요.');
    let no = '';
    for (let i = 0; i < 200 && (!no || this.rooms.has(no)); i++) no = String(randomInt(1000, 10000));
    if (this.rooms.has(no)) fail(503, '방 번호를 만들지 못했어요. 다시 해 주세요.');
    const t = now();
    this.rooms.set(no, {
      no, name: `${nick}의 대결 방`, hostId: userId, config, state: 'waiting', players: new Map(), queue: new Map(),
      chat: [{ from: null, nick: '', text: `방을 만들었어요. 방 번호 ${no} 을 친구에게 알려 주세요.`, at: t }, ...notes.map((text) => ({ from: null, nick: '', text, at: t }))],
      kicked: new Set(), items: [], qi: 0, qStart: 0, deadline: 0, limitMs: 0, phaseEnd: 0, timer: null, lastActive: t, startedAt: 0, lastReveal: null,
      winner: null, openAt: 0, qlog: [], have: config.n, base: config.n, mixCount: null, watchers: new Set(), lastEnd: null, uses: [],
    });
    return no;
  }

  summary(r: Room): BattleRoomSummary {
    const ps = [...r.players.values()].filter((p) => p.conn !== 'gone');
    return {
      no: r.no, name: r.name, host: r.players.get(r.hostId)?.nick ?? '', subject: r.config.subject, exam: r.config.exam, scopeLabel: scopeLabel(this.app, r.config.scope),
      n: r.config.n, sec: r.config.sec, max: r.config.max, state: r.state, count: ps.length, queue: r.queue.size, faces: ps.map((p) => p.nick).slice(0, 8),
      qi: r.state === 'waiting' ? 0 : r.qi + 1, total: r.items.length || r.config.n, visible: r.config.visible, mode: r.config.mode, watch: r.config.watch !== false,
      alive: r.config.mode === 'survive' && r.state !== 'waiting' ? this.alive(r).length : null,
      ...(r.config.mix.kind !== 'even' ? { mix: { ...r.config.mix } } : {}),
    };
  }
  list(): BattleRoomSummary[] {
    return [...this.rooms.values()].filter((r) => r.config.visible && r.players.size > 0).map((r) => this.summary(r))
      .sort((a, b) => Number(a.state !== 'waiting') - Number(b.state !== 'waiting') || b.count - a.count || a.no.localeCompare(b.no));
  }
  liveRooms(): LiveBattleRoom[] {
    return this.list().map((r) => ({ no: r.no, subject: r.subject, exam: r.exam, playing: r.state !== 'waiting', count: r.count, max: r.max }));
  }
  /** 지금 공부 중: 대결 방에 있는 사람(끊긴 사람 포함, 기권한 사람 제외) */
  presence(): Map<number, { subject: string; exam: Exam; since: number; battle: { roomNo: string; qi: number; total: number; players: number } }> {
    const m = new Map<number, { subject: string; exam: Exam; since: number; battle: { roomNo: string; qi: number; total: number; players: number } }>();
    for (const r of this.rooms.values()) {
      const ps = [...r.players.values()].filter((p) => p.conn !== 'gone');
      for (const p of ps) m.set(p.id, { subject: r.config.subject, exam: r.config.exam, since: p.joinedAt, battle: { roomNo: r.no, qi: r.state === 'waiting' ? 0 : r.qi + 1, total: r.items.length || r.config.n, players: ps.length } });
    }
    return m;
  }

  // ── 연결 ──
  /** 새 연결. 같은 사람의 앞 연결은 닫는다(방 자리는 그대로 이어받음) */
  open(c: Client): void {
    const prev = this.clients.get(c.userId);
    if (prev && prev !== c) {
      try { prev.send({ t: 'left', reason: 'other-tab' }); prev.close(); } catch { /* 무시 */ }
      this.clients.delete(c.userId);
      this.drop(prev);
    }
    this.clients.set(c.userId, c);
  }

  closed(c: Client): void {
    if (this.clients.get(c.userId) !== c) return;   // 새 탭이 이미 자리를 차지했다
    this.clients.delete(c.userId);
    this.drop(c);
  }

  /** 연결이 끊긴 사람: 대기실이면 30초 뒤 자리 비움, 경기 중이면 '연결 끊김'(30초 넘으면 중도 퇴장 표시) */
  private drop(c: Client): void {
    const r = c.roomNo ? this.rooms.get(c.roomNo) : undefined;
    const p = r?.players.get(c.userId);
    const qd = r?.queue.get(c.userId);
    c.roomNo = null;
    if (r && qd && qd.client === c) {
      // 대기자: 30초 자리를 잡아 두고, 넘으면 목록에서 빼서 자리 반환 (그사이 경기가 끝나 참가자가 됐으면 finish 가 타이머를 바꾼다)
      qd.client = null; qd.conn = 'drop';
      if (qd.timer) clearTimeout(qd.timer);
      qd.timer = setTimeout(() => { qd.timer = null; if (qd.conn === 'drop' && r.queue.get(qd.id) === qd) this.unqueue(r, qd, null); }, this.opts.dropMs);
      this.broadcastRoom(r);
      return;
    }
    if (!r || !p || p.client !== c) return;
    p.client = null;
    if (p.conn === 'gone') return;
    p.conn = 'drop'; p.dropAt = now();
    if (p.timer) clearTimeout(p.timer);
    if (r.state === 'waiting') {
      p.timer = setTimeout(() => { p.timer = null; if (p.conn === 'drop' && r.state === 'waiting' && this.rooms.get(r.no) === r) this.removePlayer(r, p, `${p.nick} 님의 연결이 끊겨 자리를 비웠어요.`); }, this.opts.waitDropMs);
    } else {
      p.timer = setTimeout(() => { p.timer = null; if (p.conn === 'drop') { p.leftEarly = true; this.broadcastRoom(r); } }, this.opts.dropMs);
      if (r.state === 'question') this.maybeAllIn(r);
    }
    this.broadcastRoom(r);
  }

  message(c: Client, raw: unknown): void {
    if (this.clients.get(c.userId) !== c) return;
    const m = raw as Record<string, unknown>;
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join') { if (typeof m.no === 'string' && /^\d{4}$/.test(m.no)) this.join(c, m.no); else c.send(err('bad', '방 번호 4자리를 넣어 주세요.')); return; }
    const r = c.roomNo ? this.rooms.get(c.roomNo) : undefined;
    const qd = r?.queue.get(c.userId);
    if (r && qd && qd.client === c) {
      // 대기자: 나가기(대기 그만두기)만 받고 나머지는 거부
      if (m.t === 'leave') { c.roomNo = null; c.send({ t: 'left', reason: 'leave' }); qd.client = null; this.unqueue(r, qd, `${qd.nick} 님이 대기를 그만뒀어요.`); return; }
      if (m.t === 'chat') { c.send(err('chat-closed', '경기 중에는 채팅을 할 수 없어요. 다음 판 대기 중이에요.')); return; }
      c.send(err('queued', '다음 판 대기 중이에요. 이번 판이 끝나면 참가할 수 있어요.'));
      return;
    }
    const p = r?.players.get(c.userId);
    if (!r || !p || p.client !== c) { c.send(err('no-room', '방에 들어가 있지 않아요.')); return; }
    r.lastActive = now();
    switch (m.t) {
      case 'leave': return this.leave(r, p);
      case 'ready':
        if (r.state !== 'waiting' || p.id === r.hostId) return;
        p.ready = m.on === true; this.broadcastRoom(r); return;
      case 'chat': return this.chat(r, p, m.text);
      case 'config': return this.configure(r, p, m.config);
      case 'kick': return this.kick(r, p, m.userId);
      case 'start': return this.start(r, p);
      case 'answer': return this.answer(r, p, m.qi, m.value);
      case 'item': return this.useItem(r, p, m.qi, m.slot);
      default: c.send(err('bad', '알 수 없는 요청이에요.'));
    }
  }

  // ── 방 안 ──
  private join(c: Client, no: string): void {
    const r = this.rooms.get(no);
    if (!r) { c.send(err('no-room', '없는 방이에요. 방이 닫혔거나 번호가 틀렸어요.')); return; }
    if (c.roomNo && c.roomNo !== no) {
      const old = this.rooms.get(c.roomNo), op = old?.players.get(c.userId), oq = old?.queue.get(c.userId);
      if (old && op) this.leave(old, op, true);
      else if (old && oq) { oq.client = null; this.unqueue(old, oq, `${oq.nick} 님이 대기를 그만뒀어요.`); }
      c.roomNo = null;
    }
    const p = r.players.get(c.userId);
    if (p) {
      if (p.conn === 'gone') { c.send(err('forfeit', '이번 판은 기권했어요. 경기가 끝나면 다시 들어올 수 있어요.')); return; }
      if (p.client && p.client !== c) { try { p.client.send({ t: 'left', reason: 'other-tab' }); p.client.close(); } catch { /* 무시 */ } }
      const wasDrop = p.conn === 'drop';
      p.client = c; p.conn = 'on'; p.dropAt = null; p.leftEarly = false;
      if (p.timer) { clearTimeout(p.timer); p.timer = null; }
      c.roomNo = no; r.lastActive = now();
      if (wasDrop && r.state !== 'waiting') this.sys(r, `${p.nick} 님이 다시 연결됐어요.`, false);
      this.broadcastRoom(r);
      this.catchUp(r, p);
      return;
    }
    const qd = r.queue.get(c.userId);
    if (qd) {
      // 대기자 다시 연결 (또는 새 탭): 대기 그대로
      if (qd.client && qd.client !== c) { try { qd.client.send({ t: 'left', reason: 'other-tab' }); qd.client.close(); } catch { /* 무시 */ } }
      qd.client = c; qd.conn = 'on';
      if (qd.timer) { clearTimeout(qd.timer); qd.timer = null; }
      c.roomNo = no;
      this.broadcastRoom(r);
      this.catchUpQueued(r, qd);
      return;
    }
    if (r.kicked.has(c.userId)) { c.send(err('kicked', '방장이 내보낸 방에는 다시 들어갈 수 없어요.')); return; }
    // 대기자도 자리를 차지한다(예약): 참가자(기권 제외) + 대기자 ≤ 최대 인원
    if (this.active(r).length + r.queue.size >= r.config.max) { c.send(err('full', r.state === 'waiting' ? '방이 꽉 찼어요.' : '방이 꽉 찼어요. 다음 판 대기 자리도 없어요.')); return; }
    if (r.state !== 'waiting') {
      // 경기 중: 다음 판 대기자로 받는다 (이번 판엔 참가하지 않음)
      const q: Queued = { id: c.userId, nick: c.nick, joinedAt: now(), client: c, conn: 'on', timer: null };
      r.queue.set(c.userId, q);
      c.roomNo = no;
      this.sys(r, `${c.nick} 님이 다음 판 대기로 들어왔어요.`, false);
      this.broadcastRoom(r);
      this.catchUpQueued(r, q);
      return;
    }
    const t = now();
    r.players.set(c.userId, { id: c.userId, nick: c.nick, joinedAt: t, ready: false, conn: 'on', dropAt: null, leftEarly: false, client: c, score: 0, okMs: 0, correct: 0, answers: new Map(), lastChat: 0, timer: null, out: null, slots: emptySlots(), got: 0, usedN: 0, iq: noIQ(), pendingBlur: null });
    c.roomNo = no; r.lastActive = t;
    if (!r.players.has(r.hostId)) r.hostId = c.userId;   // 만든 사람이 아직 안 들어왔거나 나갔으면 처음 들어온 사람이 방장
    this.sys(r, `${c.nick} 님이 들어왔어요.`, false);
    this.recount(r);
    this.broadcastRoom(r);
  }

  private active(r: Room): Player[] { return [...r.players.values()].filter((p) => p.conn !== 'gone'); }
  /** 대기자를 목록에서 빼고 자리 반환 */
  private unqueue(r: Room, q: Queued, text: string | null): void {
    if (q.timer) { clearTimeout(q.timer); q.timer = null; }
    if (q.client) q.client.roomNo = null;
    r.queue.delete(q.id);
    if (text) this.sys(r, text, false);
    this.broadcastRoom(r);
  }
  /** 대기자에게 지금 경기 상황 (중계와 같은 공개 규칙: 공개 전엔 정답 · 고른 답 없음) */
  private catchUpQueued(r: Room, q: Queued): void {
    const c = q.client!;
    if (r.state === 'countdown') c.send({ t: 'countdown', ms: Math.max(0, r.phaseEnd - now()) });
    else if (r.state === 'question') c.send({ t: 'question', q: this.watchQ(r), mine: null });
    else if (r.state === 'reveal' && r.lastReveal) { c.send({ t: 'question', q: this.watchQ(r), mine: null }); c.send({ t: 'reveal', r: { ...r.lastReveal, nextMs: Math.max(0, r.phaseEnd - now()) } }); }
  }
  /** C: 아직 탈락하지 않은 사람(끊긴 사람 포함, 기권은 탈락으로 침) */
  private alive(r: Room): Player[] { return [...r.players.values()].filter((p) => p.out == null && p.conn !== 'gone'); }
  /** 이번 문항에 답을 낼 수 있는 사람: C 에선 생존자만 */
  private canAnswer(r: Room, p: Player): boolean { return r.config.mode !== 'survive' || p.out == null; }

  /** 대기실: 참가자 숨김 · 신고 대기를 빼고 다시 세서, 문제 수보다 모자라면 미리 알린다 */
  private recount(r: Room): void {
    if (r.state !== 'waiting') return;
    const c = r.config;
    const had = r.have;
    r.base = battleItems(this.app, c.subject, c.exam, c.scope, reportedIds(this.app)).length;
    const pool = battleItems(this.app, c.subject, c.exam, c.scope, this.excluded(r));
    r.have = pool.length;
    // 출제 성향 미리보기: 지금 방 사람들 기록을 합친 우선 문제 수 (개수만)
    const people = this.active(r).map((p) => p.id);
    r.mixCount = { ...mixCountOf(pool, battleMixData(this.app, people, c.subject, c.exam)), people: people.length };
    if (r.have < c.n && r.have > 0 && (had >= c.n || had !== r.have)) {
      const hid = Math.max(0, r.base - r.have);
      this.sysWarn(r, hid ? `참가자가 숨긴 문항 ${hid}개를 빼면 이 범위는 ${r.have}문항이에요. 시작하면 ${r.have}문제만 나와요.` : `이 범위는 ${r.have}문항이라 시작하면 ${r.have}문제만 나와요.`);
    }
  }

  /** 나가기: 대기실이면 자리 비우기, 경기 중이면 기권 */
  private leave(r: Room, p: Player, quiet = false): void {
    const c = p.client;
    if (c) { c.roomNo = null; if (!quiet) c.send({ t: 'left', reason: 'leave' }); }
    p.client = null;
    if (r.state === 'waiting') { this.removePlayer(r, p, `${p.nick} 님이 나갔어요.`); return; }
    if (p.timer) { clearTimeout(p.timer); p.timer = null; }
    p.conn = 'gone'; p.leftEarly = true;
    if (r.config.mode === 'survive' && p.out == null) p.out = r.qi;   // 생존전 기권 = 그 문항에서 탈락
    this.sys(r, `${p.nick} 님이 기권했어요.`, false);
    if (p.id === r.hostId) this.passHost(r);
    if (!this.active(r).length) { this.finish(r); return; }
    if (r.config.mode === 'survive' && !this.alive(r).length) { this.finish(r); return; }   // 남은 사람이 모두 기권
    this.broadcastRoom(r);
    if (r.state === 'question') this.maybeAllIn(r);
  }

  private removePlayer(r: Room, p: Player, text: string): void {
    if (p.timer) { clearTimeout(p.timer); p.timer = null; }
    if (p.client) p.client.roomNo = null;
    r.players.delete(p.id);
    if (!r.players.size) { this.close(r, null); return; }
    if (p.id === r.hostId) this.passHost(r);
    this.sys(r, text, false);
    this.recount(r);
    this.broadcastRoom(r);
  }

  private passHost(r: Room): void {
    const next = this.active(r).sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (!next) return;
    r.hostId = next.id; next.ready = false;
    this.sys(r, `${next.nick} 님이 새 방장이에요.`, false);
  }

  private close(r: Room, reason: 'closed' | 'restart' | null): void {
    if (r.timer) clearTimeout(r.timer);
    for (const p of r.players.values()) {
      if (p.timer) clearTimeout(p.timer);
      if (p.client) { p.client.roomNo = null; if (reason) p.client.send({ t: 'left', reason }); }
    }
    for (const q of r.queue.values()) {
      if (q.timer) clearTimeout(q.timer);
      if (q.client) { q.client.roomNo = null; q.client.send({ t: 'left', reason: reason ?? 'closed' }); }
    }
    r.queue.clear();
    this.dropWatchers(r, reason === 'restart' ? 'restart' : 'closed');
    this.rooms.delete(r.no);
  }

  private sysWarn(r: Room, text: string): void {
    const msg: BattleChatMsg = { from: null, nick: '', text, at: now(), warn: true };
    r.chat.push(msg); if (r.chat.length > CHAT_KEEP) r.chat.splice(0, r.chat.length - CHAT_KEEP);
  }
  private sys(r: Room, text: string, send = true): void {
    const msg: BattleChatMsg = { from: null, nick: '', text, at: now() };
    r.chat.push(msg); if (r.chat.length > CHAT_KEEP) r.chat.splice(0, r.chat.length - CHAT_KEEP);
    if (send) this.broadcast(r, { t: 'chat', msg });
  }

  private chat(r: Room, p: Player, text: unknown): void {
    const c = p.client!;
    if (r.state !== 'waiting') { c.send(err('chat-closed', '경기 중에는 채팅을 할 수 없어요.')); return; }
    if (typeof text !== 'string' || !text.trim()) return;
    const s = text.trim();
    if ([...s].length > BATTLE_CHAT_MAX) { c.send(err('chat-long', `채팅은 ${BATTLE_CHAT_MAX}자까지예요.`)); return; }
    const t = now();
    if (t - p.lastChat < this.opts.chatGapMs) { c.send(err('chat-fast', '조금 천천히 보내 주세요.')); return; }
    p.lastChat = t;
    const msg: BattleChatMsg = { from: p.id, nick: p.nick, text: s, at: t };
    r.chat.push(msg); if (r.chat.length > CHAT_KEEP) r.chat.splice(0, r.chat.length - CHAT_KEEP);
    this.broadcast(r, { t: 'chat', msg });
  }

  private configure(r: Room, p: Player, cfg: unknown): void {
    const c = p.client!;
    if (p.id !== r.hostId) { c.send(err('not-host', '방장만 설정을 바꿀 수 있어요.')); return; }
    if (r.state !== 'waiting') { c.send(err('playing', '경기 중에는 설정을 바꿀 수 없어요.')); return; }
    if (!cfg || typeof cfg !== 'object') return;
    let next: BattleConfig;
    const notes: string[] = [];
    try {
      next = cleanConfig(this.app, cfg as Record<string, unknown>, r.config, notes);
      // 문제 수 상한은 방장 기준(방장 숨김 · 신고 대기 제외) — 창과 같은 숫자. 참가자 숨김은 시작 때 빼고 대기실에 미리 알린다
      next = fitN(next, battleItems(this.app, next.subject, next.exam, next.scope, new Set([...hiddenIds(this.app, p.id), ...reportedIds(this.app)])).length, notes);
    } catch (e) { c.send(err('bad-config', (e as Error).message)); return; }
    if (next.max < this.active(r).length) { c.send(err('bad-config', `지금 ${this.active(r).length}명이 있어서 최대 인원을 더 줄일 수 없어요.`)); return; }
    const mixBefore = battleMixLabel(r.config), mixNow = battleMixLabel(next);
    r.config = next;
    if (next.watch === false) this.dropWatchers(r, 'off');
    for (const x of r.players.values()) x.ready = false;
    this.sys(r, `방장이 설정을 바꿨어요${mixNow !== mixBefore ? ` — 출제 성향: ${mixNow || '골고루 · 섞기'}` : ''}. 다시 준비해 주세요.`, false);
    for (const t of notes) this.sys(r, t, false);
    r.have = next.n;
    this.recount(r);
    this.broadcastRoom(r);
  }

  private kick(r: Room, p: Player, userId: unknown): void {
    const c = p.client!;
    if (p.id !== r.hostId || r.state !== 'waiting') { c.send(err('not-host', '대기실에서 방장만 내보낼 수 있어요.')); return; }
    const target = typeof userId === 'number' ? r.players.get(userId) : undefined;
    if (!target || target.id === p.id) return;
    r.kicked.add(target.id);
    const tc = target.client;
    if (tc) { tc.roomNo = null; tc.send({ t: 'left', reason: 'kick' }); }
    target.client = null;
    this.removePlayer(r, target, `${target.nick} 님을 내보냈어요.`);
  }

  private excluded(r: Room): Set<string> {
    const ex = reportedIds(this.app);
    for (const p of r.players.values()) for (const id of hiddenIds(this.app, p.id)) ex.add(id);
    return ex;
  }

  private start(r: Room, p: Player): void {
    const c = p.client!;
    if (p.id !== r.hostId) { c.send(err('not-host', '방장만 시작할 수 있어요.')); return; }
    if (r.state !== 'waiting') return;
    for (const x of [...r.players.values()]) if (x.conn !== 'on') this.removePlayer(r, x, `${x.nick} 님의 연결이 끊겨 자리를 비웠어요.`);
    if (!this.rooms.has(r.no)) return;
    const ps = this.active(r);
    if (ps.length < 2) { c.send(err('few', '2명 이상이면 시작할 수 있어요.')); return; }
    if (ps.some((x) => x.id !== r.hostId && !x.ready)) { c.send(err('not-ready', '모두 준비하면 시작할 수 있어요.')); return; }
    const pool = battleItems(this.app, r.config.subject, r.config.exam, r.config.scope, this.excluded(r));
    if (!pool.length) { c.send(err('no-items', '이 범위에 낼 수 있는 문항이 없어요(참가자가 숨긴 · 신고 대기 문항 제외).')); return; }
    // 출제 성향: 시작하는 지금 참가자(연결된 사람) 기록을 합쳐 우선 문제를 고른다
    const md = battleMixData(this.app, ps.map((x) => x.id), r.config.subject, r.config.exam);
    r.items = pickBattleItems(pool, r.config.n, r.config.mix, r.config.order, battleMixPrio(r.config.mix.kind, pool, md), md.rates);
    if (r.items.length < r.config.n) {
      const hid = Math.max(0, battleItems(this.app, r.config.subject, r.config.exam, r.config.scope, reportedIds(this.app)).length - pool.length);
      this.sysWarn(r, hid ? `숨긴 문항을 빼니 ${pool.length}문항뿐이라 ${pool.length}문제만 나와요.` : `이 범위는 ${pool.length}문항뿐이라 ${pool.length}문제만 나와요.`);
    }
    for (const x of ps) { x.score = 0; x.okMs = 0; x.correct = 0; x.answers = new Map(); x.leftEarly = false; x.out = null; x.slots = emptySlots(); x.got = 0; x.usedN = 0; x.iq = noIQ(); x.pendingBlur = null; }
    r.state = 'countdown'; r.qi = 0; r.startedAt = now(); r.lastReveal = null; r.qlog = []; r.winner = null; r.lastEnd = null; r.uses = [];
    r.phaseEnd = now() + this.opts.countdownMs;
    this.broadcastRoom(r);
    this.broadcast(r, { t: 'countdown', ms: this.opts.countdownMs });
    r.timer = setTimeout(() => this.ask(r, 0), this.opts.countdownMs);
  }

  private questionMsg(r: Room, p: Player): BattleServerMsg {
    const q = r.items[r.qi];
    const it = q.item;
    const bq: BattleQuestion = {
      qi: r.qi, total: r.items.length, type: it.type as BattleType, question: it.question, category: it.category,
      ...(it.type === 'choice' ? { choices: it.choices!.slice() } : {}),
      limitMs: r.limitMs + p.iq.extraMs, leftMs: Math.max(0, this.deadlineOf(r, p) - now()), setTitle: q.setTitle,
      lockMs: r.config.mode === 'first' ? Math.max(0, r.openAt - now()) : 0,
      ...(r.config.mode === 'item' ? { hasHint: !!(it.hint ?? '').trim() } : {}),
    };
    const a = p.answers.get(r.qi);
    return { t: 'question', q: bq, mine: a ? { qi: r.qi, ...a } : null };
  }

  private ask(r: Room, i: number): void {
    if (this.rooms.get(r.no) !== r) return;
    r.timer = null;
    r.state = 'question'; r.qi = i; r.lastReveal = null; r.winner = null;
    r.limitMs = r.config.sec * this.opts.secMs;
    r.qStart = now(); r.deadline = r.qStart + r.limitMs; r.phaseEnd = r.deadline;
    r.openAt = r.config.mode === 'first' ? r.qStart + this.opts.firstLockMs : r.qStart;
    r.uses = [];
    const items = r.config.mode === 'item';
    // D: 이번 문항 효과를 새로 · 지난 문항에 걸린 흐림을 이번 문항에
    for (const p of r.players.values()) { p.iq = noIQ(); if (items && p.pendingBlur != null) { p.iq.blurBy = p.pendingBlur; } p.pendingBlur = null; }
    for (const p of r.players.values()) if (p.client && p.conn === 'on') { p.client.send(this.questionMsg(r, p)); if (items) p.client.send({ t: 'items', me: this.itemMe(r, p) }); }
    this.queueSend(r, { t: 'question', q: this.watchQ(r), mine: null });
    this.watchSend(r, this.watchQuestion(r));
    r.timer = setTimeout(() => this.onDeadline(r), r.limitMs);
  }

  /** 이 사람의 마감 (D 시간 더로 늘어남) */
  private deadlineOf(r: Room, p: Player): number { return r.deadline + p.iq.extraMs; }
  /** 기본 마감이 지났을 때: 아직 안 낸 연결된 사람 중 마감이 남은 사람(시간 더)이 있으면 그때까지 기다린다 */
  private onDeadline(r: Room): void {
    if (r.state !== 'question' || this.rooms.get(r.no) !== r) return;
    r.timer = null;
    const t = now();
    const late = [...r.players.values()].filter((p) => p.conn === 'on' && this.canAnswer(r, p) && !p.answers.has(r.qi)).map((p) => this.deadlineOf(r, p)).filter((d) => d > t);
    if (late.length) { r.timer = setTimeout(() => this.onDeadline(r), Math.max(...late) - t + 1); return; }
    this.reveal(r);
  }

  // ── D 아이템전 ──
  private held(r: Room): BattleHeld[] { return [...r.players.values()].map((p) => ({ userId: p.id, items: p.slots.slice() })); }
  itemMe(r: Room, p: Player): BattleItemMe {
    const q = p.iq;
    return {
      qi: r.qi, slots: p.slots.slice(), used: q.used, double: q.double, removed: q.removed.slice(), hint: q.hint,
      extraMs: q.extraMs, leftMs: Math.max(0, this.deadlineOf(r, p) - now()), limitMs: r.limitMs + q.extraMs,
      blurMs: q.blurBy != null && r.state === 'question' ? Math.max(0, r.qStart + this.opts.blurMs - now()) : 0, blurBy: q.blurBy, blocked: q.blocked,
    };
  }
  private useItem(r: Room, p: Player, qi: unknown, slot: unknown): void {
    const c = p.client!;
    const no = (text: string) => c.send(err('item', text));
    if (r.config.mode !== 'item') { c.send(err('no-item', '아이템은 아이템전에서만 쓸 수 있어요.')); return; }
    if (r.state !== 'question' || qi !== r.qi) { no('이 문제는 이미 끝났어요.'); return; }
    if (p.answers.has(r.qi)) { no('답을 낸 뒤에는 아이템을 쓸 수 없어요.'); return; }
    if (now() > this.deadlineOf(r, p)) { no('시간이 끝났어요.'); return; }
    if (p.iq.used) { no('아이템은 문항당 하나만 쓸 수 있어요.'); return; }
    if (!Number.isInteger(slot) || (slot as number) < 0 || (slot as number) >= BATTLE_ITEM_SLOTS) { no('없는 칸이에요.'); return; }
    const kind = p.slots[slot as number];
    if (!kind) { no('그 칸에는 아이템이 없어요.'); return; }
    if (kind === 'shield') { no('방패는 들고 있으면 흐림을 자동으로 막아요. 따로 쓰지 않아요.'); return; }
    const it = r.items[r.qi].item;
    if (kind === 'halve' && it.type !== 'choice') { no('반 지우기는 객관식에서만 쓸 수 있어요.'); return; }
    if (kind === 'hint' && !(it.hint ?? '').trim()) { no('이 문제는 힌트가 없어요.'); return; }
    let target: Player | undefined;
    if (kind === 'blur') {
      const id = this.scores(r).find((s) => s.userId !== p.id && r.players.get(s.userId)?.conn !== 'gone')?.userId;
      target = id != null ? r.players.get(id) : undefined;
      if (!target) { no('흐림을 걸 사람이 없어요.'); return; }
    }
    p.slots[slot as number] = null; p.iq.used = kind; p.usedN++;
    let blocked = false;
    if (kind === 'double') p.iq.double = true;
    else if (kind === 'halve') {
      const wrongIdx = it.choices!.map((_, i) => i).filter((i) => i !== it.answerIndex);
      p.iq.removed = shuffle(wrongIdx).slice(0, it.choices!.length <= 3 ? 1 : 2).sort((a, b) => a - b);
    } else if (kind === 'time') p.iq.extraMs += BATTLE_ITEM_TIME_SEC * this.opts.secMs;
    else if (kind === 'hint') p.iq.hint = it.hint!.trim();
    else if (kind === 'blur' && target) {
      const si = target.slots.indexOf('shield');
      if (si >= 0) { target.slots[si] = null; target.iq.blocked = true; blocked = true; }
      else target.pendingBlur = p.id;
    }
    const ev: BattleItemEvent = {
      qi: r.qi, userId: p.id, kind, target: target?.id ?? null, blocked,
      leftMs: kind === 'time' ? Math.max(0, this.deadlineOf(r, p) - now()) : null, held: this.held(r),
    };
    r.uses.push(ev);
    c.send({ t: 'items', me: this.itemMe(r, p) });
    if (blocked && target?.client && target.conn === 'on') target.client.send({ t: 'items', me: this.itemMe(r, target) });
    this.broadcast(r, { t: 'itemUse', ev });
  }
  /** D: 공개 때 맞힌 사람에게 상자. 칸이 꽉 차면 가장 먼저 얻은 아이템을 버린다(12-21 사용자 지시). 순위가 낮을수록 좋은 아이템
   *  칸은 받을 때마다 앞으로 당겨 채우므로 앞칸일수록 먼저 얻은 아이템이다. */
  private giveBoxes(r: Room, scores: BattleScore[]): { userId: number; kind: BattleItemKind; dropped?: BattleItemKind }[] {
    const gain: { userId: number; kind: BattleItemKind; dropped?: BattleItemKind }[] = [];
    const allTied = scores.every((s) => s.rank === scores[0]?.rank);
    for (const s of scores) {
      const p = r.players.get(s.userId);
      if (!p || p.conn === 'gone' || !p.answers.get(r.qi)?.correct) continue;
      const kind = battleRollItem(battleItemTier(s.rank, scores.length, allTied), randomInt(1_000_000) / 1_000_000);
      const list = p.slots.filter((k): k is BattleItemKind => k != null);
      const dropped = list.length >= BATTLE_ITEM_SLOTS ? list.shift() : undefined;
      list.push(kind);
      p.slots = [...list, ...emptySlots()].slice(0, BATTLE_ITEM_SLOTS); p.got++;
      gain.push({ userId: p.id, kind, ...(dropped ? { dropped } : {}) });
    }
    return gain;
  }

  private answer(r: Room, p: Player, qi: unknown, value: unknown): void {
    const c = p.client!;
    if (r.state !== 'question' || qi !== r.qi) { c.send(err('late', '이미 마감된 문제예요.')); return; }
    if (!this.canAnswer(r, p)) { c.send(err('spectator', '탈락해서 구경 중이에요. 답은 낼 수 없어요.')); return; }
    if (p.answers.has(r.qi)) { c.send(err('twice', '답은 한 번만 낼 수 있어요.')); return; }
    const t = now();
    const dl = this.deadlineOf(r, p);
    if (t > dl) { c.send(err('late', '시간이 끝났어요.')); return; }
    if (t < r.openAt) { c.send(err('early', '2초 뒤에 답할 수 있어요.')); return; }
    const it = r.items[r.qi].item;
    const v = cleanValue(it, value);
    if (v === null) { c.send(err('bad', '답 형식이 맞지 않아요.')); return; }
    const correct = gradeAnswer(it, v);
    const ms = t - r.qStart;
    if (r.config.mode === 'first') {
      // 서버가 받은 순서: 처음 맞힌 사람만 100점, 그 자리에서 공개. 틀리면 그 문항은 잠김(감점 없음)
      const win = correct && r.winner == null;
      p.answers.set(r.qi, { value: v, ms, correct, points: win ? BATTLE_FIRST_POINTS : 0 });
      if (win) { r.winner = p.id; this.reveal(r); return; }   // 맞힌 사람에겐 ack 대신 바로 공개
      c.send({ t: 'ack', qi: r.qi });                           // B 에서 ack 만 오면 = 틀려서 잠김
    } else {
      // A · D: 100 + 남은 시간 보너스(D 시간 더면 늘어난 제한 시간 기준, 최대치는 같음) · D 두 배면 2배(틀리면 0)
      const pts = battleScored(r.config.mode) ? battlePoints(correct, dl - t, r.limitMs + p.iq.extraMs) * (p.iq.double ? 2 : 1) : 0;
      p.answers.set(r.qi, { value: v, ms, correct, points: pts });
      c.send({ t: 'ack', qi: r.qi });
    }
    this.broadcast(r, { t: 'progress', qi: r.qi, submitted: this.submitted(r) });
    this.maybeAllIn(r);
  }

  private submitted(r: Room): number[] { return [...r.players.values()].filter((p) => p.answers.has(r.qi) && !p.answers.get(r.qi)!.spect).map((p) => p.id); }

  /** 답을 내야 하는 연결된 사람(끊김 · 기권 · C 탈락자 제외)이 모두 냈으면 바로 공개 */
  private maybeAllIn(r: Room): void {
    if (r.state !== 'question') return;
    const on = [...r.players.values()].filter((p) => p.conn === 'on' && this.canAnswer(r, p));
    // D: 시간 더를 쓴 사람이 있으면 기본 마감이 지난 사람(이미 못 냄)은 기다리지 않는다
    const t = now();
    const done = (p: Player) => p.answers.has(r.qi) || (r.config.mode === 'item' && t > this.deadlineOf(r, p));
    if (on.length && on.every(done)) this.reveal(r);
  }

  private ranked<T extends { score: number; okMs: number; correct: number; out: number | null }>(r: Room, ps: T[]): (T & { rank: number })[] {
    return battleRanksFor(r.config.mode, ps);
  }
  private scores(r: Room, delta?: Map<number, number>): BattleScore[] {
    return this.ranked(r, [...r.players.values()].map((p) => ({ userId: p.id, score: p.score, okMs: p.okMs, correct: p.correct, out: p.out, delta: delta?.get(p.id) ?? 0 })));
  }

  private reveal(r: Room): void {
    if (r.state !== 'question' || this.rooms.get(r.no) !== r) return;
    if (r.timer) { clearTimeout(r.timer); r.timer = null; }
    const it = r.items[r.qi].item;
    const mode = r.config.mode;
    const delta = new Map<number, number>();
    const picks: BattleReveal['picks'] = [];
    // B: 공개 까닭 (누가 맞힘 / 연결된 사람이 모두 냄 = 모두 틀림 / 시간 끝)
    const why: BattleReveal['why'] = r.winner != null ? 'first'
      : (() => { const on = [...r.players.values()].filter((p) => p.conn === 'on'); return on.length && on.every((p) => p.answers.has(r.qi)) ? 'allwrong' : 'time'; })();
    const aliveBefore = this.alive(r);
    for (const p of r.players.values()) {
      let a = p.answers.get(r.qi);
      if (!a) { a = { value: null, ms: null, correct: false, points: 0, ...(this.canAnswer(r, p) ? {} : { spect: true }) }; p.answers.set(r.qi, a); }
      // B: 점수 · 맞힌 수는 먼저 맞힌 사람만 (늦은 정답은 서버가 이미 거절해서 저장 안 됨)
      const scored = mode === 'first' ? r.winner === p.id : a.correct;
      p.score += a.points;
      if (scored) { p.correct++; p.okMs += a.ms ?? 0; }
      delta.set(p.id, a.points);
      picks.push({ userId: p.id, value: typeof a.value === 'string' ? battleClip(a.value) : a.value, ms: a.ms, correct: a.correct, points: a.points, ...(a.spect ? { spect: true } : {}), ...(mode === 'item' && p.iq.used ? { item: p.iq.used } : {}) });
    }
    // C: 남은 사람 중 틀림 · 못 냄 → 탈락. 모두 그러면 아무도 탈락 안 함
    let out: number[] = [], tie = false;
    if (mode === 'survive') {
      const bad = aliveBefore.filter((p) => !p.answers.get(r.qi)?.correct);
      tie = bad.length > 0 && bad.length === aliveBefore.length;
      if (!tie) for (const p of bad) { p.out = r.qi; out.push(p.id); }
      if (out.length) this.sys(r, `${out.map((id) => r.players.get(id)!.nick).join(' · ')} 님이 ${r.qi + 1}번째 문제에서 탈락했어요.`, false);
    }
    const aliveN = this.alive(r).length;
    const last = r.qi + 1 >= r.items.length || (mode === 'survive' && aliveN <= 1);
    const wp = r.winner != null ? r.players.get(r.winner) : undefined;
    r.qlog[r.qi] = { winner: r.winner, winnerMs: wp?.answers.get(r.qi)?.ms ?? null, why, out, tie, aliveBefore: aliveBefore.length };
    r.state = 'reveal'; r.phaseEnd = now() + this.opts.revealMs;
    const scores = this.scores(r, delta);
    const gain = mode === 'item' && !last ? this.giveBoxes(r, scores) : null;   // 마지막 문항엔 상자를 주지 않음(쓸 곳이 없음)
    r.lastReveal = {
      qi: r.qi, itemId: this.app.resolve(it.itemId), answer: answerOf(it), display: displayOf(it), explanation: it.explanation ?? '', source: it.source ?? '',
      picks, scores, nextMs: this.opts.revealMs, last,
      winner: r.winner, why, out, tie, aliveBefore: aliveBefore.length, alive: aliveN,
      ...(mode === 'item' ? { gain: gain ?? [], held: this.held(r) } : {}),
    };
    this.broadcast(r, { t: 'reveal', r: r.lastReveal });
    if (out.length) this.broadcastRoom(r);   // C: 탈락 표시(players[].out)를 바로 반영
    r.timer = setTimeout(() => (last ? this.finish(r) : this.ask(r, r.qi + 1)), this.opts.revealMs);
  }

  /** 다시 연결한 사람에게 지금 상황 보내기 */
  private catchUp(r: Room, p: Player): void {
    const c = p.client!;
    if (r.state === 'countdown') c.send({ t: 'countdown', ms: Math.max(0, r.phaseEnd - now()) });
    else if (r.state === 'question') { c.send(this.questionMsg(r, p)); if (r.config.mode === 'item') c.send({ t: 'items', me: this.itemMe(r, p) }); }
    else if (r.state === 'reveal' && r.lastReveal) { c.send(this.questionMsg(r, p)); if (r.config.mode === 'item') c.send({ t: 'items', me: this.itemMe(r, p) }); c.send({ t: 'reveal', r: { ...r.lastReveal, nextMs: Math.max(0, r.phaseEnd - now()) } }); }   // 문제 글도 같이
  }

  private mine(r: Room, p: Player): BattleMine[] {
    return [...p.answers].map(([qi, a]) => ({ qi, ...a }));
  }

  private finish(r: Room): void {
    if (this.rooms.get(r.no) !== r) return;
    if (r.timer) { clearTimeout(r.timer); r.timer = null; }
    const asked = r.state === 'question' || r.state === 'reveal' ? (r.state === 'reveal' ? r.qi + 1 : r.qi) : r.state === 'countdown' ? 0 : r.items.length;
    const items = r.items.slice(0, Math.max(asked, 0));
    const wasQuestion = r.state === 'question';   // 중계에는 공개 안 된 문항(정답)을 빼고 보낸다
    r.state = 'ended';
    const players = [...r.players.values()];
    const ranks = this.ranked(r, players.map((p) => ({ p, score: p.score, okMs: p.okMs, correct: p.correct, out: p.out })));
    const t = now();
    let battleId: number | null = null;
    if (items.length) {
      battleId = tx(this.app.db, () => {
        const id = run(this.app.db, `INSERT INTO battles (room_no, host_id, subject, exam, scope, mode, n, sec, started_at, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          r.no, r.hostId, r.config.subject, r.config.exam, JSON.stringify(r.config.scope), r.config.mode, items.length, r.config.sec, r.startedAt, t).id;
        for (const x of ranks) {
          run(this.app.db, 'INSERT INTO battle_players (battle_id, user_id, rank, score, correct, left_early, out_qi) VALUES (?, ?, ?, ?, ?, ?, ?)', id, x.p.id, x.rank, x.p.score, x.p.correct, x.p.leftEarly ? 1 : 0, x.p.out);
          items.forEach((q, qi) => {
            const a = x.p.answers.get(qi);
            run(this.app.db, 'INSERT INTO battle_answers (battle_id, qi, item_id, user_id, value, correct, ms, points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              id, qi, this.app.resolve(q.item.itemId), x.p.id, a && a.value !== null ? JSON.stringify(a.value) : null, a?.correct ? 1 : 0, a?.ms ?? null, a?.points ?? 0);
          });
        }
        return id;
      });
    }
    const end: Omit<BattleEnd, 'mine'> = {
      battleId, mode: r.config.mode,
      ranking: ranks.map((x) => {
        const ms = [...x.p.answers.values()].filter((a) => a.ms != null).map((a) => a.ms!);
        const wrong = [...x.p.answers.values()].filter((a) => a.value != null && !a.correct).length;
        return {
          userId: x.p.id, nick: x.p.nick, rank: x.rank, score: x.p.score, correct: x.p.correct, avgMs: ms.length ? Math.round(ms.reduce((s, v) => s + v, 0) / ms.length) : null, leftEarly: x.p.leftEarly,
          okMs: x.p.okMs, okAvgMs: x.p.correct ? Math.round(x.p.okMs / x.p.correct) : null, wrong, out: x.p.out,
          ...(r.config.mode === 'item' ? { used: x.p.usedN, got: x.p.got } : {}),
        };
      }),
      questions: items.map((q, qi) => {
        const lg = r.qlog[qi] ?? { winner: null, winnerMs: null, why: 'time' as const, out: [], tie: false, aliveBefore: 0 };
        return {
          qi, itemId: this.app.resolve(q.item.itemId), subject: q.subject, type: q.item.type as BattleType, question: q.item.question,
          ...(q.item.type === 'choice' ? { choices: q.item.choices!.slice() } : {}),
          answer: answerOf(q.item), display: displayOf(q.item), rightN: players.filter((p) => p.answers.get(qi)?.correct).length,
          winner: lg.winner, winnerMs: lg.winnerMs, why: lg.why, out: lg.out, tie: lg.tie, aliveBefore: lg.aliveBefore,
        };
      }),
      total: items.length, players: players.length, want: r.config.n,
    };
    for (const p of players) if (p.client && p.conn === 'on') p.client.send({ t: 'end', end: { ...end, mine: this.mine(r, p) } });
    r.lastEnd = wasQuestion ? { ...end, questions: end.questions.slice(0, -1), total: Math.max(0, end.total - 1) } : end;
    this.watchSend(r, { t: 'end', end: r.lastEnd });
    // 대기자: 중계와 같은 결과(공개 안 된 문항 빼고, 내 답 없음)
    this.queueSend(r, { t: 'end', end: { ...r.lastEnd, mine: [] } });
    // 결과를 보낸 뒤 바로 대기실로. 기권한 사람은 빠지고, 끊긴 사람은 대기실 규칙(30초 뒤 자리 비움)으로
    for (const p of players) {
      if (p.conn === 'gone') { r.players.delete(p.id); continue; }
      p.ready = false; p.leftEarly = false; p.score = 0; p.okMs = 0; p.correct = 0; p.answers = new Map(); p.out = null;
      p.slots = emptySlots(); p.got = 0; p.usedN = 0; p.iq = noIQ(); p.pendingBlur = null;
      if (p.conn === 'drop') {
        if (p.timer) clearTimeout(p.timer);
        p.timer = setTimeout(() => { p.timer = null; if (p.conn === 'drop' && r.state === 'waiting' && this.rooms.get(r.no) === r) this.removePlayer(r, p, `${p.nick} 님의 연결이 끊겨 자리를 비웠어요.`); }, this.opts.waitDropMs);
      }
    }
    r.state = 'waiting'; r.items = []; r.qi = 0; r.lastReveal = null; r.lastActive = t; r.winner = null; r.qlog = []; r.uses = [];
    // 다음 판 대기자 → 준비 꺼진 일반 참가자 (끊겨 있던 대기자는 대기실 규칙으로 30초)
    for (const q of [...r.queue.values()].sort((a, b) => a.joinedAt - b.joinedAt)) {
      if (q.timer) { clearTimeout(q.timer); q.timer = null; }
      const p: Player = { id: q.id, nick: q.nick, joinedAt: q.joinedAt, ready: false, conn: q.conn, dropAt: q.conn === 'drop' ? t : null, leftEarly: false, client: q.client, score: 0, okMs: 0, correct: 0, answers: new Map(), lastChat: 0, timer: null, out: null, slots: emptySlots(), got: 0, usedN: 0, iq: noIQ(), pendingBlur: null };
      r.players.set(q.id, p);
      if (p.conn === 'drop') p.timer = setTimeout(() => { p.timer = null; if (p.conn === 'drop' && r.state === 'waiting' && this.rooms.get(r.no) === r) this.removePlayer(r, p, `${p.nick} 님의 연결이 끊겨 자리를 비웠어요.`); }, this.opts.waitDropMs);
      this.sys(r, `대기하던 ${q.nick} 님이 참가자가 됐어요.`, false);
    }
    r.queue.clear();
    if (!this.active(r).some((p) => p.conn === 'on')) { this.close(r, null); return; }
    if (!r.players.has(r.hostId)) this.passHost(r);
    r.have = r.config.n; this.recount(r);
    this.broadcastRoom(r);
  }

  // ── 보내기 ──
  view(r: Room, me: number): BattleRoomView {
    const inGame = r.state !== 'waiting';
    const p = r.players.get(me);
    return {
      no: r.no, name: r.name, state: r.state, config: r.config, scopeLabel: scopeLabel(this.app, r.config.scope), hostId: r.hostId,
      queue: r.queue.size, ...(r.queue.has(me) ? { queued: true } : {}),
      players: [...r.players.values()].map((x) => ({
        id: x.id, nick: x.nick, host: x.id === r.hostId, ready: x.ready, conn: x.conn,
        dropUntil: x.conn === 'drop' && x.dropAt != null ? x.dropAt + (inGame ? this.opts.dropMs : this.opts.waitDropMs) : null, leftEarly: x.leftEarly, me: x.id === me,
        // 탈락은 공개 때 정해지므로, 공개 중인 문항의 탈락도 그대로 보인다
        out: x.out,
      })),
      chat: r.chat.slice(-CHAT_KEEP),
      short: r.state === 'waiting' && r.have < r.config.n && r.have > 0 ? { want: r.config.n, have: r.have, hidden: Math.max(0, r.base - r.have) } : null,
      mixCount: r.state === 'waiting' ? r.mixCount : null,
      game: inGame ? {
        qi: r.qi, total: r.items.length, scores: r.state === 'reveal' && r.lastReveal ? r.lastReveal.scores : this.scores(r),
        mine: p ? this.mine(r, p).filter((a) => a.qi < r.qi || r.state === 'reveal') : [], submitted: r.state === 'question' ? this.submitted(r) : [],
        ...(r.config.mode === 'item' ? { held: this.held(r), uses: r.state === 'question' ? r.uses.slice() : [] } : {}),
      } : null,
    };
  }
  private broadcastRoom(r: Room): void {
    for (const p of r.players.values()) if (p.client) p.client.send({ t: 'room', room: this.view(r, p.id) });
    for (const q of r.queue.values()) if (q.client) q.client.send({ t: 'room', room: this.view(r, q.id) });
    this.watchSend(r, { t: 'watch', room: this.watchView(r) });
  }
  private broadcast(r: Room, m: BattleServerMsg): void {
    for (const p of r.players.values()) if (p.client) p.client.send(m);
    // 중계: 공개 때 참가자와 같은 내용이 나가는 reveal · 시작 카운트다운 · 제출 현황만 (그 밖의 메시지는 참가자 전용)
    if (m.t === 'reveal' || m.t === 'countdown' || m.t === 'progress' || m.t === 'itemUse') { this.watchSend(r, m); this.queueSend(r, m); }
    else if (m.t === 'chat') this.queueSend(r, m);   // 시스템 · 대기실 채팅 글(공개 정보)
  }
  /** 다음 판 대기자에게 (중계와 같은 공개 규칙의 메시지만 넘긴다) */
  private queueSend(r: Room, m: BattleServerMsg): void {
    for (const q of r.queue.values()) if (q.client) { try { q.client.send(m); } catch { /* 무시 */ } }
  }

  // ── 중계 (관전 전용) ──
  private watchSend(r: Room, m: BattleWatchMsg): void {
    for (const w of r.watchers) { try { w.send(m); } catch { /* 무시 */ } }
  }
  private dropWatchers(r: Room, reason: 'closed' | 'off' | 'restart'): void {
    for (const w of [...r.watchers]) {
      try { w.send({ t: 'left', reason }); w.close(); } catch { /* 무시 */ }
      w.roomNo = null;
    }
    r.watchers.clear();
  }
  /** 중계용 문항 메시지: 문제 · 보기 · 시간만 (참가자 문항 메시지와 같은 BattleQuestion, 내 답 없음) */
  private watchQuestion(r: Room): BattleWatchMsg { return { t: 'question', q: this.watchQ(r) }; }
  /** 공개 전 문항(중계 · 대기자 공용): 문제 · 보기 · 시간만, 정답 · 해설 · 힌트 없음 */
  private watchQ(r: Room): BattleQuestion {
    const it = r.items[r.qi].item;
    return {
      qi: r.qi, total: r.items.length, type: it.type as BattleType, question: it.question, category: it.category,
      ...(it.type === 'choice' ? { choices: it.choices!.slice() } : {}),
      limitMs: r.limitMs, leftMs: Math.max(0, r.deadline - now()), setTitle: r.items[r.qi].setTitle,
      lockMs: r.config.mode === 'first' ? Math.max(0, r.openAt - now()) : 0,
    };
  }
  watchView(r: Room): BattleWatchView {
    const inGame = r.state !== 'waiting';
    return {
      no: r.no, name: r.name, state: r.state, host: r.players.get(r.hostId)?.nick ?? '', queue: r.queue.size,
      subject: r.config.subject, exam: r.config.exam, scopeLabel: scopeLabel(this.app, r.config.scope), mode: r.config.mode, n: r.config.n, sec: r.config.sec, max: r.config.max,
      players: [...r.players.values()].map((x) => ({ id: x.id, nick: x.nick, host: x.id === r.hostId, ready: x.ready, conn: x.conn, leftEarly: x.leftEarly, out: x.out })),
      game: inGame ? {
        qi: r.qi, total: r.items.length, scores: r.state === 'reveal' && r.lastReveal ? r.lastReveal.scores : this.scores(r),
        submitted: r.state === 'question' ? this.submitted(r) : [],
        ...(r.config.mode === 'item' ? { held: this.held(r), uses: r.state === 'question' ? r.uses.slice() : [] } : {}),
      } : null,
    };
  }
  /** 중계 연결 붙이기. 거부하면 문구를 보내고 false */
  watch(w: Watcher, no: string): boolean {
    const r = this.rooms.get(no);
    if (!r) { w.send({ t: 'error', code: 'no-room', text: '없는 방이에요. 방이 닫혔거나 번호가 틀렸어요.' }); return false; }
    if (r.config.watch === false) { w.send({ t: 'error', code: 'no-watch', text: '이 방은 중계를 허용하지 않아요.' }); return false; }
    if (r.watchers.size >= BATTLE_WATCH_MAX) { w.send({ t: 'error', code: 'watch-full', text: '중계 화면이 너무 많이 열려 있어요.' }); return false; }
    r.watchers.add(w); w.roomNo = no;
    w.send({ t: 'watch', room: this.watchView(r) });
    // 지금 단계를 한 번 (공개 전엔 정답 없음: 공개 중일 때만 reveal)
    if (r.state === 'countdown') w.send({ t: 'countdown', ms: Math.max(0, r.phaseEnd - now()) });
    else if (r.state === 'question') w.send(this.watchQuestion(r));
    else if (r.state === 'reveal' && r.lastReveal) { w.send(this.watchQuestion(r)); w.send({ t: 'reveal', r: { ...r.lastReveal, nextMs: Math.max(0, r.phaseEnd - now()) } }); }
    else if (r.state === 'waiting' && r.lastEnd) w.send({ t: 'end', end: r.lastEnd });
    return true;
  }
  unwatch(w: Watcher): void {
    const r = w.roomNo ? this.rooms.get(w.roomNo) : undefined;
    r?.watchers.delete(w);
    w.roomNo = null;
  }
  /** 중계 연결이 보내는 메시지: 무엇이든 무시 */
  watchMessage(_w: Watcher, _raw: unknown): void { /* 관전 전용 */ }

  private sweep(): void {
    const t = now();
    for (const r of [...this.rooms.values()]) {
      if (r.state !== 'waiting') continue;
      if (!r.players.size && t - r.lastActive > this.opts.emptyMs) { this.dropWatchers(r, 'closed'); this.rooms.delete(r.no); continue; }
      if (r.players.size && t - r.lastActive > this.opts.idleMs) { this.sys(r, '10분 동안 움직임이 없어 방을 닫았어요.'); this.close(r, 'closed'); }
    }
  }
}

const hubs = new WeakMap<AppContext, BattleHub>();
export function battleHub(app: AppContext): BattleHub {
  let h = hubs.get(app);
  if (!h) { h = new BattleHub(app); hubs.set(app, h); }
  return h;
}
/** 테스트: 짧은 시간으로 바꾼 허브 */
export function setBattleHub(app: AppContext, h: BattleHub): void { hubs.get(app)?.stop(); hubs.set(app, h); }

/** node http 서버의 upgrade 에서 /api/battle/ws 를 받는다 (index.ts 에서 한 번). 다른 경로는 건드리지 않는다(shell.ts 가 처리) */
export function attachBattle(server: Server, app: AppContext): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG, perMessageDeflate: false });
  const alive = new WeakMap<WebSocket, boolean>();
  const timer = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.get(ws)) { ws.terminate(); continue; }
      alive.set(ws, false);
      try { ws.ping(); } catch { /* 무시 */ }
    }
  }, PING_MS);
  timer.unref();
  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = (req.url || '').split('?')[0];
    if (path !== '/api/battle/ws') return;
    const watchNo = new URL(req.url || '', 'http://x').searchParams.get('watch');
    const deny = (code: number, msg: string) => { socket.write(`HTTP/1.1 ${code} ${msg}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); socket.destroy(); };
    if (req.headers.origin !== app.config.publicOrigin) return deny(403, 'Forbidden');      // 다른 사이트에서 쿠키로 여는 것 차단
    const u = userFromCookieHeader(app, req.headers.cookie);
    if (!u) return deny(401, 'Unauthorized');
    wss.handleUpgrade(req, socket, head, (ws) => {
      alive.set(ws, true); ws.on('pong', () => alive.set(ws, true));
      const hub = battleHub(app);
      if (watchNo !== null) {
        // 중계(관전 전용): 참가 연결과 따로. 사람당 연결 수 제한 없음(방 상한만), 받는 메시지는 모두 무시
        const w: Watcher = {
          userId: u.id, roomNo: null,
          send: (m) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); },
          close: () => { try { ws.close(1000, 'closed'); } catch { /* 무시 */ } },
        };
        if (!/^\d{4}$/.test(watchNo) || !hub.watch(w, watchNo)) { setTimeout(() => w.close(), 50); return; }
        ws.on('message', (raw, isBinary) => { if (!isBinary) hub.watchMessage(w, null); });
        ws.on('close', () => hub.unwatch(w));
        return;
      }
      const c: Client = {
        userId: u.id, nick: u.nickname, roomNo: null,
        send: (m) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); },
        close: () => { try { ws.close(1000, 'closed'); } catch { /* 무시 */ } },
      };
      hub.open(c);
      ws.on('message', (raw, isBinary) => {
        if (isBinary) return;
        let m: unknown;
        try { m = JSON.parse(raw.toString()); } catch { return; }
        try { hub.message(c, m); } catch (e) { console.error('[battle]', e); c.send(err('server', '서버 오류가 났어요.')); }
      });
      ws.on('close', () => hub.closed(c));
    });
  });
}

export function battleRoutes(): Hono<Env> {
  const r = new Hono<Env>();
  r.get('/battle/rooms', (c) => { requireUser(c); return c.json(battleHub(c.get('app')).list()); });
  r.get('/battle/rooms/:no', (c) => {
    requireUser(c);
    const hub = battleHub(c.get('app'));
    const room = hub.rooms.get(c.req.param('no'));
    if (!room) fail(404, '없는 방이에요.');
    return c.json(hub.summary(room));
  });
  r.post('/battle/rooms', async (c) => {
    const u = requireUser(c);
    const no = battleHub(c.get('app')).create(u.id, u.nickname, await body(c));
    return c.json({ no });
  });
  r.get('/battle/pool', (c) => {
    const u = requireUser(c);
    const subject = (c.req.query('subject') ?? '').normalize('NFC'), exam = c.req.query('exam') as Exam;
    if (!subject || !EXAMS.includes(exam)) fail(400, 'subject · exam 이 필요합니다.');
    // 설정 바꾸기 창: 내가 들어가 있는 방이면 방 사람들 기록을 합쳐 센다 (개수만)
    const room = battleHub(c.get('app')).rooms.get(c.req.query('room') ?? '');
    const people = room && room.players.get(u.id) && room.players.get(u.id)!.conn !== 'gone'
      ? [...room.players.values()].filter((p) => p.conn !== 'gone').map((p) => p.id) : [u.id];
    return c.json(battlePool(c.get('app'), u.id, subject, exam, people));
  });
  return r;
}
