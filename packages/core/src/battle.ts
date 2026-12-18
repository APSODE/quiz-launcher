// 실시간 대결 (2026-12-18, 시안 battle-2026-12-18 · 방식 A 동시 답 점수전)
// 서버(apps/server/src/battle.ts)와 웹(apps/web/src/pages/Battle.tsx)이 같이 쓰는 상수 · 점수 공식 · 메시지 모양.
// 정답 · 인정 답 · 해설은 reveal 전까지 클라이언트로 보내지 않는다(BattleQuestion 에 없음).
import type { Exam } from './types.ts';

export const BATTLE_BASE = 100;          // 맞힘 기본 점수
export const BATTLE_BONUS = 50;          // 남은 시간 보너스 최대
export const BATTLE_REVEAL_MS = 5000;    // 정답 공개 시간
export const BATTLE_COUNTDOWN_MS = 3000; // 시작 전 3 · 2 · 1
export const BATTLE_DROP_MS = 30_000;    // 끊긴 사람을 기다리는 시간(넘으면 중도 퇴장 표시, 경기 끝나기 전엔 다시 받아 줌)
export const BATTLE_N = [10, 15, 20] as const;
export const BATTLE_SEC = [10, 15, 20] as const;
export const BATTLE_MAX = [2, 4, 6, 8] as const;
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
  const s = ps.slice().sort((a, b) => b.score - a.score || a.okMs - b.okMs);
  const out: (T & { rank: number })[] = [];
  s.forEach((p, i) => {
    const prev = out[i - 1];
    const rank = prev && prev.score === p.score && prev.okMs === p.okMs ? prev.rank : i + 1;
    out.push({ ...p, rank });
  });
  return out;
}

export type BattleScope = { kind: 'all' } | { kind: 'unit'; units: string[] } | { kind: 'set'; paths: string[] };
export interface BattleConfig {
  subject: string; exam: Exam; scope: BattleScope;
  n: number; sec: number; max: number; mode: 'score'; visible: boolean;
}
export type BattleState = 'waiting' | 'countdown' | 'question' | 'reveal' | 'ended';

/** 열린 방 목록 한 줄 */
export interface BattleRoomSummary {
  no: string; name: string; host: string; subject: string; exam: Exam; scopeLabel: string;
  n: number; sec: number; max: number; state: BattleState; count: number; faces: string[];
  qi: number; total: number; visible: boolean;
}
/** 방 만들기 창: 고를 수 있는 범위와 쓸 수 있는 문항 수(내가 숨긴 · 신고 대기 문항 뺀 수) */
export interface BattlePool {
  total: number;
  units: { unit: string; n: number }[];
  sets: { path: string; title: string; unit: string; n: number }[];
}

export interface BattlePlayerView {
  id: number; nick: string; host: boolean; ready: boolean;
  conn: 'on' | 'drop' | 'gone'; dropUntil: number | null; leftEarly: boolean; me: boolean;
}
export interface BattleChatMsg { from: number | null; nick: string; text: string; at: number }

/** 문항(공개 전). 정답 · 인정 답 · 해설 · 힌트 없음 */
export interface BattleQuestion {
  qi: number; total: number; type: BattleType; question: string; category: string; choices?: string[];
  limitMs: number; leftMs: number; setTitle: string;
}
export interface BattlePick { userId: number; value: boolean | number | string | null; ms: number | null; correct: boolean; points: number }
export interface BattleScore { userId: number; score: number; rank: number; delta: number; okMs: number }
export interface BattleReveal {
  qi: number; itemId: string; answer: boolean | number | string; display: string; explanation: string; source: string;
  picks: BattlePick[]; scores: BattleScore[]; nextMs: number; last: boolean;
}
/** 내 문항별 결과 (다시 연결 · 결과 화면용) */
export interface BattleMine { qi: number; value: boolean | number | string | null; correct: boolean; points: number; ms: number | null }
export interface BattleEnd {
  battleId: number | null;
  ranking: { userId: number; nick: string; rank: number; score: number; correct: number; avgMs: number | null; leftEarly: boolean }[];
  questions: { qi: number; itemId: string; subject: string; type: BattleType; question: string; choices?: string[]; answer: boolean | number | string; display: string; rightN: number }[];
  mine: BattleMine[];
  total: number; players: number;
}

/** 방 전체 모습 (들어올 때 · 바뀔 때) */
export interface BattleRoomView {
  no: string; name: string; state: BattleState; config: BattleConfig; scopeLabel: string; hostId: number;
  players: BattlePlayerView[]; chat: BattleChatMsg[];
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

/** 단답을 남에게 보여 줄 때 20자까지 */
export const battleClip = (s: string) => ([...s].length > BATTLE_PICK_MAX ? [...s].slice(0, BATTLE_PICK_MAX).join('') + '…' : s);
