// 실시간 대결 (2026-12-18, 시안 battle-2026-12-18 · 방식 A 동시 답 점수전 · 2차: B 먼저 맞히기 · C 생존전)
// 서버(apps/server/src/battle.ts)와 웹(apps/web/src/pages/Battle.tsx)이 같이 쓰는 상수 · 점수 공식 · 메시지 모양.
// 정답 · 인정 답 · 해설은 reveal 전까지 클라이언트로 보내지 않는다(BattleQuestion 에 없음).
import type { Exam } from './types.ts';

export const BATTLE_BASE = 100;          // 맞힘 기본 점수
export const BATTLE_BONUS = 50;          // 남은 시간 보너스 최대
export const BATTLE_REVEAL_MS = 5000;    // 정답 공개 시간
export const BATTLE_COUNTDOWN_MS = 3000; // 시작 전 3 · 2 · 1
export const BATTLE_DROP_MS = 30_000;    // 끊긴 사람을 기다리는 시간(넘으면 중도 퇴장 표시, 경기 끝나기 전엔 다시 받아 줌)
export const BATTLE_SEC = [15, 30, 45, 60, 75, 90] as const;   // 문항당 제한 시간(초): 15초 간격 90초까지
export const BATTLE_MAX_MIN = 2;         // 최대 인원 최소. 최대는 활성 가입자 수(정지 · 삭제 제외)
export const BATTLE_FIRST_LOCK_MS = 2000; // B 먼저 맞히기: 문제가 뜬 뒤 처음 2초는 답을 못 낸다(OX 찍기 막기)
export const BATTLE_FIRST_POINTS = 100;  // B: 먼저 맞힌 한 사람만 100점(보너스 없음)
export const BATTLE_MODES = ['score', 'first', 'survive'] as const;
export type BattleMode = typeof BATTLE_MODES[number];
export const BATTLE_MODE_INFO: Record<BattleMode, { letter: 'A' | 'B' | 'C'; name: string; d: string }> = {
  score: { letter: 'A', name: '동시 답 점수전', d: '모두 답을 내고 시간이 끝나면 공개. 맞히면 100점 + 남은 시간 보너스.' },
  first: { letter: 'B', name: '먼저 맞히기', d: '가장 먼저 맞힌 한 사람만 100점, 맞히는 순간 바로 공개. 기회는 문항당 한 번.' },
  survive: { letter: 'C', name: '생존전', d: '틀리거나 못 내면 탈락, 마지막 한 명이 남을 때까지. 탈락하면 구경해요.' },
};
/** 제한 시간이 15 ~ 90초, 15초 간격인지 */
export const battleSecOk = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 15 && (v as number) <= 90 && (v as number) % 15 === 0;
/** 예상 경기 시간(분): 문항 × (풀이 + 공개 + 1초) */
export const battleEstMin = (n: number, sec: number) => Math.ceil(n * (sec + BATTLE_REVEAL_MS / 1000 + 1) / 60);
export const BATTLE_CHAT_MAX = 80;
export const BATTLE_PICK_MAX = 20;       // 공개 때 남의 단답은 20자까지
export const BATTLE_TYPES = ['ox', 'choice', 'short'] as const;
export type BattleType = typeof BATTLE_TYPES[number];

/** 맞힘: 100 + round(50 × 남은/제한), 틀림 · 못 냄: 0 */
export function battlePoints(correct: boolean, leftMs: number, limitMs: number): number {
  if (!correct) return 0;
  const r = limitMs > 0 ? Math.min(1, Math.max(0, leftMs / limitMs)) : 0;
  return BATTLE_BASE + Math.round(BATTLE_BONUS * r);
}

/** 순위: 점수 높은 순 → 맞힌 문항 답 시간 합 짧은 순 → 그래도 같으면 같은 순위(1, 1, 3 …). 입력 순서는 안정 정렬로 유지 */
export function battleRanks<T extends { score: number; okMs: number }>(ps: T[]): (T & { rank: number })[] {
  return rankBy(ps, (a, b) => b.score - a.score || a.okMs - b.okMs);
}
function rankBy<T>(ps: T[], cmp: (a: T, b: T) => number): (T & { rank: number })[] {
  const s = ps.slice().sort(cmp);
  const out: (T & { rank: number })[] = [];
  s.forEach((p, i) => {
    const prev = out[i - 1];
    const rank = prev && cmp(prev, p) === 0 ? prev.rank : i + 1;
    out.push({ ...p, rank });
  });
  return out;
}
/**
 * 방식별 순위.
 *  - A 점수전: 점수 → 맞힌 문항 답 시간 합
 *  - B 먼저 맞히기: 먼저 맞힌 수 → 맞힌 문항 답 시간 합
 *  - C 생존전: 생존(out = null) 먼저 → 탈락자는 늦게 떨어진 순(out 큰 순) → 맞힌 수 → 답 시간 합
 */
export function battleRanksFor<T extends { score: number; okMs: number; correct: number; out: number | null }>(mode: BattleMode, ps: T[]): (T & { rank: number })[] {
  if (mode === 'first') return rankBy(ps, (a, b) => b.correct - a.correct || a.okMs - b.okMs);
  if (mode === 'survive') {
    const o = (x: T) => (x.out == null ? Infinity : x.out);
    return rankBy(ps, (a, b) => (o(a) === o(b) ? 0 : o(b) > o(a) ? 1 : -1) || b.correct - a.correct || a.okMs - b.okMs);
  }
  return battleRanks(ps);
}

export type BattleScope = { kind: 'all' } | { kind: 'unit'; units: string[] } | { kind: 'set'; paths: string[] };

// ── 출제 성향 (12-19, 시안 battle-mix-2026-12-19) ──
//   무엇을 더 많이(kind) · 얼마나(share %) · 순서(order). 없거나 모르는 값이면 기본(골고루 · 50 · 섞기) — 예전 방 · 클라이언트 호환.
export const BATTLE_MIX_KINDS = ['even', 'wrong', 'new', 'hard'] as const;
export type BattleMixKind = typeof BATTLE_MIX_KINDS[number];
export const BATTLE_MIX_SHARES = [30, 50, 70] as const;
export type BattleMixShare = typeof BATTLE_MIX_SHARES[number];
export const BATTLE_ORDERS = ['shuffle', 'easy', 'hard', 'unit'] as const;
export type BattleOrder = typeof BATTLE_ORDERS[number];
export interface BattleMix { kind: BattleMixKind; share: BattleMixShare }
export const BATTLE_MIX_DEFAULT: BattleMix = { kind: 'even', share: 50 };
export const BATTLE_ORDER_DEFAULT: BattleOrder = 'shuffle';
/** 어려운 문제 · 쉬운/어려운 순서: 첫 풀이가 이만큼 미만인 문항은 오답률을 믿지 않는다(어려운 후보 제외 · 순서는 중간) */
export const BATTLE_HARD_MIN_N = 5;
export const BATTLE_MIX_INFO: Record<BattleMixKind, { name: string; d: string }> = {
  even: { name: '골고루', d: '범위 안에서 고르게 무작위로' },
  wrong: { name: '틀린 문제', d: '방 사람 중 누군가 틀렸거나 찍어서 맞혔거나 다시 풀 목록에 담은 문제 · 틀린 사람이 많을수록 먼저' },
  new: { name: '안 푼 문제', d: '방 사람 아무도 안 풀어 본 문제' },
  hard: { name: '어려운 문제', d: '전체 오답률이 높은 문제 (모든 사용자 기준)' },
};
export const BATTLE_SHARE_LABEL: Record<BattleMixShare, string> = { 30: '조금', 50: '보통', 70: '많이' };
export const BATTLE_ORDER_INFO: Record<BattleOrder, { name: string; d: string; adv: string }> = {
  shuffle: { name: '섞기', d: '나오는 순서를 무작위로 섞어요', adv: '섞어서' },
  easy: { name: '쉬운 것부터', d: '전체 오답률이 낮은 문제부터 나와요', adv: '쉬운 것부터' },
  hard: { name: '어려운 것부터', d: '전체 오답률이 높은 문제부터 나와요', adv: '어려운 것부터' },
  unit: { name: '장 순서대로', d: '장 번호 순서대로 나와요 (같은 장 안은 섞어요)', adv: '장 순서대로' },
};
/** 설정에서 출제 성향 · 순서를 꺼낸다(없거나 틀린 값이면 기본) */
export function battleMixOf(c: { mix?: unknown; order?: unknown } | null | undefined): { mix: BattleMix; order: BattleOrder } {
  const m = (c?.mix ?? null) as Partial<BattleMix> | null;
  const kind = m && (BATTLE_MIX_KINDS as readonly unknown[]).includes(m.kind) ? m.kind! : BATTLE_MIX_DEFAULT.kind;
  const share = m && (BATTLE_MIX_SHARES as readonly unknown[]).includes(m.share) ? m.share! : BATTLE_MIX_DEFAULT.share;
  const order = (BATTLE_ORDERS as readonly unknown[]).includes(c?.order) ? c!.order as BattleOrder : BATTLE_ORDER_DEFAULT;
  return { mix: { kind, share }, order };
}
/** 출제 성향 칩 글자. 기본(골고루 · 섞기)이면 '' */
export function battleMixLabel(c: { mix?: unknown; order?: unknown }): string {
  const { mix, order } = battleMixOf(c);
  if (mix.kind === 'even' && order === 'shuffle') return '';
  return (mix.kind === 'even' ? '골고루' : `${BATTLE_MIX_INFO[mix.kind].name} 많이 · ${BATTLE_SHARE_LABEL[mix.share]}`) + ' · ' + BATTLE_ORDER_INFO[order].name;
}
/** 대기실 한 줄 요약 */
export function battleMixSummary(c: { mix?: unknown; order?: unknown }): string {
  const { mix, order } = battleMixOf(c);
  const o = BATTLE_ORDER_INFO[order].adv;
  if (mix.kind === 'even') return `이번 판은 범위 안에서 고르게 골라 ${o} 내요.`;
  const what = { wrong: '방 사람들이 틀린 문제', new: '방 사람 아무도 안 푼 문제', hard: '전체 오답률이 높은 문제' }[mix.kind];
  return `이번 판은 ${what}를 약 ${mix.share}% 넣고 ${o} 내요.` + (mix.kind === 'hard' ? '' : ' 누가 무엇을 틀렸는지는 안 보여요.');
}
/** 우선 문제 몫: round(n × share%), 적어도 1, n 넘지 않게. 골고루면 0 */
export const battleQuota = (n: number, mix: BattleMix) => (mix.kind === 'even' ? 0 : Math.min(n, Math.max(1, Math.round(n * mix.share / 100))));

export interface BattleConfig {
  subject: string; exam: Exam; scope: BattleScope;
  n: number; sec: number; max: number; mode: BattleMode; visible: boolean;
  /** 중계 화면(관전 전용) 허용. 없으면(옛 설정) 켬 */
  watch: boolean;
  /** 출제 성향 (없으면 골고루 · 50) */
  mix: BattleMix;
  /** 나오는 순서 (없으면 섞기) */
  order: BattleOrder;
}
/** 범위 안 우선 문제 수 (누구 것인지는 없음). people = 센 사람 수 */
export interface BattleMixCount { wrong: number; new: number; hard: number; people: number }
export type BattleState = 'waiting' | 'countdown' | 'question' | 'reveal' | 'ended';

/** 열린 방 목록 한 줄 */
export interface BattleRoomSummary {
  no: string; name: string; host: string; subject: string; exam: Exam; scopeLabel: string;
  n: number; sec: number; max: number; state: BattleState; count: number; faces: string[];
  qi: number; total: number; visible: boolean; mode: BattleMode;
  /** 중계 화면 허용 */
  watch: boolean;
  /** C 생존전 경기 중: 남은 사람 수 */
  alive: number | null;
  /** 로비 꼬리표용 출제 성향(골고루면 없음) */
  mix?: BattleMix;
}
/** 방 만들기 창: 고를 수 있는 범위와 쓸 수 있는 문항 수(내가 숨긴 · 신고 대기 문항 뺀 수) */
export interface BattlePool {
  total: number;
  units: { unit: string; n: number }[];
  sets: { path: string; title: string; unit: string; n: number }[];
  /** 최대 인원 상한 = 활성 가입자 수(정지 · 삭제 제외) */
  users: number;
  /** 출제 성향 미리보기: 세트별 우선 문제 수(sets 와 같은 순서) · 센 사람 수. 개수만 */
  mix?: { sets: Omit<BattleMixCount, 'people'>[]; people: number };
}

export interface BattlePlayerView {
  id: number; nick: string; host: boolean; ready: boolean;
  conn: 'on' | 'drop' | 'gone'; dropUntil: number | null; leftEarly: boolean; me: boolean;
  /** C 생존전: 탈락한 문항(0부터), 생존이면 null */
  out: number | null;
}
export interface BattleChatMsg { from: number | null; nick: string; text: string; at: number; warn?: boolean }

/** 문항(공개 전). 정답 · 인정 답 · 해설 · 힌트 없음 */
export interface BattleQuestion {
  qi: number; total: number; type: BattleType; question: string; category: string; choices?: string[];
  limitMs: number; leftMs: number; setTitle: string;
  /** B 먼저 맞히기: 답을 낼 수 있을 때까지 남은 ms(처음 2초). 다른 방식은 0 */
  lockMs: number;
}
/** spect = C 에서 이미 탈락해 구경한 문항 */
export interface BattlePick { userId: number; value: boolean | number | string | null; ms: number | null; correct: boolean; points: number; spect?: boolean }
/** correct = 맞힌 수(B 는 먼저 맞힌 수), out = C 탈락 문항 */
export interface BattleScore { userId: number; score: number; rank: number; delta: number; okMs: number; correct: number; out: number | null }
export interface BattleReveal {
  qi: number; itemId: string; answer: boolean | number | string; display: string; explanation: string; source: string;
  picks: BattlePick[]; scores: BattleScore[]; nextMs: number; last: boolean;
  /** B: 먼저 맞힌 사람과 공개된 까닭(first 누가 맞힘 · allwrong 연결된 사람이 모두 틀림 · time 시간 끝) */
  winner: number | null; why: 'first' | 'allwrong' | 'time';
  /** C: 이번에 탈락한 사람, 모두 틀려서 탈락 없음, 공개 전 · 뒤 남은 사람 수 */
  out: number[]; tie: boolean; aliveBefore: number; alive: number;
}
/** 내 문항별 결과 (다시 연결 · 결과 화면용). spect = C 에서 구경한 문항 */
export interface BattleMine { qi: number; value: boolean | number | string | null; correct: boolean; points: number; ms: number | null; spect?: boolean }
export interface BattleEnd {
  battleId: number | null;
  mode: BattleMode;
  /** okMs = 맞힌 문항 답 시간 합, okAvgMs = 맞힌 문항 평균 답 시간, wrong = 낸 답이 틀린 수, out = C 탈락 문항 */
  ranking: { userId: number; nick: string; rank: number; score: number; correct: number; avgMs: number | null; leftEarly: boolean; okMs: number; okAvgMs: number | null; wrong: number; out: number | null }[];
  questions: {
    qi: number; itemId: string; subject: string; type: BattleType; question: string; choices?: string[]; answer: boolean | number | string; display: string; rightN: number;
    /** B: 먼저 맞힌 사람 · 시간 · 공개 까닭 */
    winner: number | null; winnerMs: number | null; why: 'first' | 'allwrong' | 'time';
    /** C: 이 문항에서 탈락한 사람 · 모두 틀림 · 이 문항 앞에서 남아 있던 사람 수 */
    out: number[]; tie: boolean; aliveBefore: number;
  }[];
  mine: BattleMine[];
  /** want = 정한 문제 수, total = 실제로 낸 문항 수(C 는 일찍 끝날 수 있음) */
  total: number; players: number; want: number;
}

/** 방 전체 모습 (들어올 때 · 바뀔 때) */
export interface BattleRoomView {
  no: string; name: string; state: BattleState; config: BattleConfig; scopeLabel: string; hostId: number;
  players: BattlePlayerView[]; chat: BattleChatMsg[];
  /** 대기실: 참가자 숨김 · 신고 대기까지 빼고 세니 정한 문제 수보다 모자랄 때 */
  short: { want: number; have: number; hidden: number } | null;
  /** 대기실: 지금 범위에서 방 사람들 기준 우선 문제 수(개수만, 누가 틀렸는지 없음). 경기 중엔 null */
  mixCount: BattleMixCount | null;
  /** 경기 중(또는 다시 연결)일 때 */
  game: null | { qi: number; total: number; scores: BattleScore[]; mine: BattleMine[]; submitted: number[] };
}

export type BattleClientMsg =
  | { t: 'join'; no: string }
  | { t: 'leave' }
  | { t: 'ready'; on: boolean }
  | { t: 'chat'; text: string }
  | { t: 'config'; config: Partial<BattleConfig> }
  | { t: 'kick'; userId: number }
  | { t: 'start' }
  | { t: 'answer'; qi: number; value: boolean | number | string };

export type BattleServerMsg =
  | { t: 'room'; room: BattleRoomView }
  | { t: 'chat'; msg: BattleChatMsg }
  | { t: 'countdown'; ms: number }
  | { t: 'question'; q: BattleQuestion; mine: BattleMine | null }
  | { t: 'progress'; qi: number; submitted: number[] }
  | { t: 'ack'; qi: number }
  | { t: 'reveal'; r: BattleReveal }
  | { t: 'end'; end: BattleEnd }
  | { t: 'left'; reason: 'leave' | 'kick' | 'closed' | 'other-tab' | 'restart' }
  | { t: 'error'; code: string; text: string };

/** 중계(관전 전용) 연결이 받는 방 모습. 참가자 전용 정보(채팅 · 내 답 · 설정 창 값)는 없다 */
export interface BattleWatchView {
  no: string; name: string; state: BattleState; host: string;
  subject: string; exam: Exam; scopeLabel: string; mode: BattleMode; n: number; sec: number; max: number;
  players: { id: number; nick: string; host: boolean; ready: boolean; conn: 'on' | 'drop' | 'gone'; leftEarly: boolean; out: number | null }[];
  /** 경기 중: 점수는 공개가 끝난 문항까지, submitted = 낸 사람(무엇을 골랐는지 없음) */
  game: null | { qi: number; total: number; scores: BattleScore[]; submitted: number[] };
}
/** 중계 연결이 받는 메시지. 정답 · 해설 · 고른 답은 reveal 때 처음 나온다. 보내는 메시지는 없다(보내도 서버가 무시) */
export type BattleWatchMsg =
  | { t: 'watch'; room: BattleWatchView }
  | { t: 'countdown'; ms: number }
  | { t: 'question'; q: BattleQuestion }
  | { t: 'progress'; qi: number; submitted: number[] }
  | { t: 'reveal'; r: BattleReveal }
  | { t: 'end'; end: Omit<BattleEnd, 'mine'> }
  | { t: 'left'; reason: 'closed' | 'off' | 'restart' }
  | { t: 'error'; code: string; text: string };
/** 방 하나에 붙을 수 있는 중계 연결 수 */
export const BATTLE_WATCH_MAX = 50;

/** 단답을 남에게 보여 줄 때 20자까지 */
export const battleClip = (s: string) => ([...s].length > BATTLE_PICK_MAX ? [...s].slice(0, BATTLE_PICK_MAX).join('') + '…' : s);
