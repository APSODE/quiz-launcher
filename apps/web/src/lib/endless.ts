// 끝없이 풀기: 범위 고르기 · 출제 차례(묶음 만들기) · 지난 범위 기억.
// 차례: '약한 것부터'면 안 푼 → 틀린 → 보고 맞힌 → 찍은 → 맞힌(각 무리 안은 섞음), 끄면 전부 섞음.
// 틀린 문제는 5~10문제 뒤에 다시 내되 반드시 다음 묶음으로 넘긴다(한 묶음 = 한 세션, 서버가 같은 문항 ID 를 한 세션에 한 번만 받으므로).
import { ENDLESS_BUNDLE, endlessKindLabel, endlessRangeQuery, inEndlessRange, type EndlessItem, type EndlessRange, type EndlessItemState, type EndlessPool, type Exam, type QuestionType } from '@quiz/core';
import { api } from '../api.ts';
import { lsGet, lsSet } from './util.ts';

export type Cat = 'new' | 'wrong' | 'peek' | 'guess' | 'ok';
export const CAT_LABEL: Record<Cat, string> = { new: '안 푼 문제', wrong: '지난번 틀림', peek: '보고 맞힘', guess: '찍어서 맞힘', ok: '맞힌 문제' };
/** 약한 것부터 내는 차례 */
export const CAT_ORDER: Cat[] = ['new', 'wrong', 'peek', 'guess', 'ok'];
export const ENDLESS_TYPES: { t: Exclude<QuestionType, 'essay'>; label: string }[] = [{ t: 'ox', label: 'OX' }, { t: 'choice', label: '객관식' }, { t: 'short', label: '단답' }, { t: 'numeric', label: '계산형' }];

export interface Mem { n: number; lastOk: boolean; guessed: boolean; peeked: boolean }
export const catOf = (m: Mem | undefined): Cat => !m || !m.n ? 'new' : !m.lastOk ? 'wrong' : m.peeked ? 'peek' : m.guessed ? 'guess' : 'ok';
export function memOf(state: EndlessItemState[]): Map<string, Mem> {
  return new Map(state.map((s) => [s.itemId, { n: s.n, lastOk: s.lastOk, guessed: s.guessed, peeked: !!s.peeked }]));
}

/** kinds 가 비었으면 모든 분류(예전 주소 · 기록 하위 호환) */
export type Range = EndlessRange;
export const inRange = (it: EndlessItem, r: Pick<Range, 'kinds' | 'units' | 'types'>) => inEndlessRange(it, r);
export function countRange(items: EndlessItem[], mem: Map<string, Mem>, r: Pick<Range, 'kinds' | 'units' | 'types'>) {
  const c = { n: 0, new: 0, wrong: 0, peek: 0, guess: 0, ok: 0 };
  for (const it of items) if (inRange(it, r)) { c.n++; c[catOf(mem.get(it.itemId))]++; }
  return c;
}
/** 범위 줄에 붙이는 분류 이름(전체면 빈 문자열) */
export const kindsLine = (kinds: string[] | undefined) => kinds?.length ? kinds.map(endlessKindLabel).join(' · ') : '';

/** 주소: /endless?subject=&exam=&k=분류&u=장&u=장&t=ox&weak=1 (k 가 없으면 모든 분류) */
export function endlessUrl(subject: string, exam: Exam, r: Range): string {
  return '/endless?' + endlessRangeQuery(new URLSearchParams({ subject, exam }), { ...r, kinds: r.kinds ?? [] }).toString();
}

// ── 지난번 범위 (이 브라우저) ──
export interface LastRun extends Range { n: number; at: number }
const lastKey = (subject: string, exam: Exam) => `quizV2.endlessLast:${subject}|${exam}`;
/** 분류가 없는 예전 기록은 모든 분류로 본다 */
export function loadLast(subject: string, exam: Exam): LastRun | null {
  const v = lsGet<(Omit<LastRun, 'kinds'> & { kinds?: string[] }) | null>(lastKey(subject, exam), null);
  return v ? { ...v, kinds: Array.isArray(v.kinds) ? v.kinds : [] } : null;
}
export const saveLast = (subject: string, exam: Exam, v: LastRun) => lsSet(lastKey(subject, exam), v);

// ── 오늘 푼 수 (이 브라우저, 한국 시간 날짜) ──
const TODAY = 'quizV2.endlessToday';
const kstDay = (t = Date.now()) => Math.floor((t + 9 * 3_600_000) / 86_400_000);
export function todayCount(): { done: number; ok: number } {
  const v = lsGet<{ day: number; done: number; ok: number } | null>(TODAY, null);
  return v && v.day === kstDay() ? { done: v.done, ok: v.ok } : { done: 0, ok: 0 };
}
export function addToday(ok: boolean): { done: number; ok: number } {
  const c = todayCount(), n = { done: c.done + 1, ok: c.ok + (ok ? 1 : 0) };
  lsSet(TODAY, { day: kstDay(), ...n });
  return n;
}

// ── 범위 받기: 시작 창에서 받은 것을 곧바로 여는 풀이 화면이 다시 쓴다 ──
let cache: { key: string; at: number; pool: EndlessPool } | null = null;
export async function loadPool(subject: string, exam: Exam, maxAgeMs = 30_000): Promise<EndlessPool> {
  const key = subject + '|' + exam;
  if (cache && cache.key === key && Date.now() - cache.at < maxAgeMs) return cache.pool;
  const pool = await api.endlessPool(subject, exam);
  cache = { key, at: Date.now(), pool };
  return pool;
}
export const dropPool = () => { cache = null; };

// ── 출제 차례 ──
function shuffle<T>(a: T[], rnd: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export interface Slot { item: EndlessItem; why: Cat | null; /** 다시 나온 문제: 몇 문제 전에 틀렸는지 */ again: number | null }
export interface Bundle { start: number; slots: Slot[] }
export type Notice = { kind: 'lap' | 'allok'; at: number; size: number } | null;

export class EndlessQueue {
  readonly items: EndlessItem[];
  readonly byId: Map<string, EndlessItem>;
  readonly mem: Map<string, Mem>;
  weak: boolean;
  lap: string[] = [];
  lapSize = 0;
  lapDone = 0;
  laps = 0;
  /** 다시 낼 문제: at = 낼 전체 위치(0부터), wrongAt = 틀린 위치 */
  reasks: { id: string; at: number; wrongAt: number }[] = [];
  /** 다음에 채울 전체 위치 */
  pos = 0;
  notice: Notice = null;
  /** 풀다가 숨긴 문항(나만 숨기기): 다음 묶음부터 내지 않는다 */
  dropped = new Set<string>();
  private rnd: () => number;

  constructor(items: EndlessItem[], mem: Map<string, Mem>, weak: boolean, rnd: () => number = Math.random) {
    this.items = items; this.mem = mem; this.weak = weak; this.rnd = rnd;
    this.byId = new Map(items.map((i) => [i.itemId, i]));
  }
  cat(id: string): Cat { return catOf(this.mem.get(id)); }

  /** 새 바퀴. keep = 아직 안 낸 앞 바퀴의 남은 문제(아주 작은 범위에서 한 묶음을 채우려고 이어 붙일 때) */
  private startLap(keep: string[] = []): void {
    const left = new Set(keep);
    const ids = this.items.map((i) => i.itemId).filter((id) => !left.has(id) && !this.dropped.has(id));
    const first = this.laps === 0;
    if (this.weak && ids.every((id) => this.cat(id) === 'ok')) {
      // 약한 것부터: 고른 범위를 다 맞혔으면 그냥 섞기로
      this.weak = false;
      this.notice = { kind: 'allok', at: this.pos, size: ids.length };
    } else if (!first) this.notice = { kind: 'lap', at: this.pos, size: ids.length };
    if (this.weak) {
      const by: Record<Cat, string[]> = { new: [], wrong: [], peek: [], guess: [], ok: [] };
      for (const id of ids) by[this.cat(id)].push(id);
      this.lap = CAT_ORDER.flatMap((c) => shuffle(by[c], this.rnd));
    } else this.lap = shuffle(ids, this.rnd);
    this.lap = [...keep, ...this.lap];
    this.lapSize = this.lap.length; this.lapDone = 0; this.laps++;
  }
  /** 이번 바퀴에서 다음 문제: 이 묶음에 이미 있는 것은 건너뛰고, 다시 낼 차례가 잡힌 문제는 그때 내므로 바퀴에서 뺀다 */
  private fromLap(used: Set<string>): string | null {
    const pending = new Set(this.reasks.map((r) => r.id));
    for (let guard = 0; guard < 3; guard++) {
      if (!this.lap.length) this.startLap();
      let i = 0;
      while (i < this.lap.length) {
        const id = this.lap[i];
        if (pending.has(id)) { this.lap.splice(i, 1); this.lapDone++; continue; }
        if (!used.has(id)) { this.lap.splice(i, 1); this.lapDone++; return id; }
        i++;
      }
      // 남은 것이 모두 이 묶음에 있음(아주 작은 범위): 다음 바퀴를 뒤에 이어 붙인다
      if (this.lap.length) this.startLap(this.lap);
    }
    return null;
  }

  /** 숨긴 문항을 차례 · 다시 낼 문제에서 뺀다 */
  drop(ids: Iterable<string>): void {
    for (const id of ids) if (this.byId.has(id)) this.dropped.add(id);
    if (!this.dropped.size) return;
    this.lap = this.lap.filter((id) => !this.dropped.has(id));
    this.reasks = this.reasks.filter((r) => !this.dropped.has(r.id));
  }

  /** 다음 묶음(최대 10문제, 같은 문항은 한 번만) */
  nextBundle(): Bundle {
    if (!this.lap.length && !this.laps) this.startLap();
    const size = Math.min(ENDLESS_BUNDLE, this.items.length - this.dropped.size);
    const start = this.pos, slots: Slot[] = [], used = new Set<string>();
    for (let k = 0; k < size; k++) {
      const g = start + k;
      const ri = this.reasks.findIndex((r) => r.at <= g && !used.has(r.id));
      if (ri >= 0) {
        const r = this.reasks.splice(ri, 1)[0];
        used.add(r.id);
        slots.push({ item: this.byId.get(r.id)!, why: null, again: g - r.wrongAt });
        continue;
      }
      const picked = this.fromLap(used);
      if (picked == null) {
        // 남은 다시 낼 문제를 앞당겨 채운다
        const r2 = this.reasks.findIndex((r) => !used.has(r.id));
        if (r2 < 0) break;
        const r = this.reasks.splice(r2, 1)[0];
        used.add(r.id);
        slots.push({ item: this.byId.get(r.id)!, why: null, again: g - r.wrongAt });
        continue;
      }
      used.add(picked);
      slots.push({ item: this.byId.get(picked)!, why: this.cat(picked), again: null });
    }
    this.pos = start + slots.length;
    return { start, slots };
  }

  /** 정답 확인: g = 전체 위치, bundleEnd = 이 묶음 다음 위치. 틀리면 5~10문제 뒤(다음 묶음 안)에 다시 */
  reveal(id: string, ok: boolean, g: number, bundleEnd: number): void {
    const m = this.mem.get(id) ?? { n: 0, lastOk: false, guessed: false, peeked: false };
    this.mem.set(id, { n: m.n + 1, lastOk: ok, guessed: false, peeked: false });
    if (ok) return;
    const d = Math.max(5 + Math.floor(this.rnd() * 6), bundleEnd - g);
    this.reasks = this.reasks.filter((r) => r.id !== id);
    this.reasks.push({ id, at: g + d, wrongAt: g });
    this.reasks.sort((a, b) => a.at - b.at);
  }
  /** 찍었어요 표시는 다음 문제로 넘어갈 때 정해진다 */
  guess(id: string, on: boolean): void { const m = this.mem.get(id); if (m && m.lastOk) m.guessed = on; }
  /** 보고 풀었어요 표시도 다음 문제로 넘어갈 때 정해진다 */
  peek(id: string, on: boolean): void { const m = this.mem.get(id); if (m && m.lastOk) m.peeked = on; }

  /** 이번 바퀴에 남은 것 (무리별) */
  remaining(): Record<Cat, number> {
    const c: Record<Cat, number> = { new: 0, wrong: 0, peek: 0, guess: 0, ok: 0 };
    for (const id of this.lap) c[this.cat(id)]++;
    return c;
  }
}
