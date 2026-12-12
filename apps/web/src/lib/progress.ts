// 이어서 풀기: 풀던 기록을 서버에 두고(기기끼리 이어짐), 끊겨도 막히지 않게 이 브라우저에도 같이 둔다.
// 브라우저 키는 사용자마다 따로라 같은 브라우저에서 다른 사람이 로그인해도 남의 기록이 보이지 않는다.
import { signal } from '@preact/signals';
import type { ProgressState, ProgressSummary, SetProgress } from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { me } from '../state.ts';
import { agoText } from './live.ts';
import { lsGet, lsSet } from './util.ts';

/** p = null 이면 지웠거나 끝낸 기록. dirty = 아직 서버에 못 보냄 */
interface Local { p: SetProgress | null; runId: string; savedAt: number; dirty: boolean }
const PREFIX = () => `quizV2.progress:${me.value?.id ?? 0}:`;
const keyOf = (path: string) => PREFIX() + path.normalize('NFC');
const readLocal = (path: string) => lsGet<Local | null>(keyOf(path), null);
const dropLocal = (path: string) => { try { localStorage.removeItem(keyOf(path)); } catch { /* 저장 불가 환경 */ } };
/** 이 화면에서 마지막으로 본 저장 시각. 기기 시계가 늦어도 다음 저장이 더 새것이 되게 */
const seen = new Map<string, number>();
const nextAt = (path: string) => { const t = Math.max(Date.now(), (seen.get(keyOf(path)) ?? 0) + 1, (readLocal(path)?.savedAt ?? 0) + 1); seen.set(keyOf(path), t); return t; };
/** 다시 보내도 소용없는 오류(형식 오류 · 세트 삭제) */
const hopeless = (e: unknown) => e instanceof ApiError && e.status >= 400 && e.status < 500 && ![401, 408, 409, 429].includes(e.status);

/** 마지막으로 알던 서버 저장 시각과 이 화면이 보낸 시각들. 다른 기기의 저장을 모르고 덮지 않기 위한 것 */
const base = new Map<string, number>(), sent = new Set<string>();
/** 다른 기기가 먼저 저장해 이 화면의 저장이 거절됨 → 풀이 화면이 새로 불러온다 */
export const progressConflict = signal<{ path: string; n: number } | null>(null);

const timers = new Map<string, ReturnType<typeof setTimeout>>();
async function push(path: string, keepalive = false): Promise<void> {
  const key = keyOf(path), l = readLocal(path);
  const t = timers.get(key); if (t) { clearTimeout(t); timers.delete(key); }
  if (!l?.dirty) return;
  const done = () => { const c = readLocal(path); if (c && keyOf(path) === key && c.savedAt === l.savedAt) { if (c.p) lsSet(key, { ...c, dirty: false }); else dropLocal(path); } };
  try {
    const userId = me.value?.id ?? 0, b = base.get(key);
    sent.add(`${key}:${l.savedAt}`); base.set(key, l.savedAt);
    if (!l.p) { await api.clearProgress({ userId, setPath: path.normalize('NFC'), runId: l.runId, savedAt: l.savedAt }); done(); return; }
    const r = await api.saveProgress({ ...l.p, userId, ...(b != null ? { base: b } : {}) }, keepalive);
    done();
    if (r.saved || sent.has(`${key}:${r.savedAt}`)) return;
    if (r.conflict) { progressConflict.value = { path, n: (progressConflict.value?.n ?? 0) + 1 }; return; }
    // 이 기기의 시계가 늦어 거절됨 → 서버 시각보다 뒤로 맞춰 한 번 더
    const c = readLocal(path);
    if (c?.p && c.runId === l.runId && r.savedAt >= c.savedAt) { seen.set(key, r.savedAt); saveProgress(c.p); }
  } catch (e) { if (hopeless(e)) done(); /* 그 밖: 다음 저장 · 다시 연결될 때 보낸다 */ }
}
/** 저장: 브라우저에는 바로, 서버에는 wait 뒤에(글자 입력처럼 잦은 변경을 모아서). wait < 0 이면 브라우저에만.
 *  at = 답은 그대로고 시험 시계만 흐른 저장(그 화면의 마지막 저장 시각을 그대로 쓴다 → 다른 기기에서 푼 답보다 새것이 되지 않는다). 저장 시각을 돌려준다 */
export function saveProgress(p: Omit<SetProgress, 'savedAt'>, wait = 0, at?: number): number {
  const key = keyOf(p.setPath);
  if (at != null && at < (seen.get(key) ?? 0)) return at;   // 이미 더 새 기록을 불러왔다
  const savedAt = at ?? nextAt(p.setPath);
  lsSet(key, { p: { ...p, savedAt }, runId: p.runId, savedAt, dirty: true } satisfies Local);
  progressStale = true;
  if (wait < 0) return savedAt;
  const t = timers.get(key); if (t) clearTimeout(t);
  timers.set(key, setTimeout(() => void push(p.setPath), wait));
  return savedAt;
}
/** 그 풀이(runId)의 기록만 지운다. 그사이 새로 시작한 풀이가 있으면 건드리지 않는다 */
export function clearProgress(setPath: string, runId: string): Promise<void> {
  const cur = readLocal(setPath);
  if (cur?.p && cur.runId !== runId) return api.clearProgress({ userId: me.value?.id ?? 0, setPath, runId, savedAt: Date.now() }).then(() => undefined, () => undefined);
  const savedAt = nextAt(setPath);
  lsSet(keyOf(setPath), { p: null, runId, savedAt, dirty: true } satisfies Local);
  progressStale = true;
  if (progressList.value) progressList.value = progressList.value.filter((x) => x.setPath !== setPath);
  return push(setPath);
}
/** 화면을 떠날 때: 기다리던 저장을 바로 보낸다 */
export function flushProgress(path: string): void { void push(path, true); }

const localKeys = () => { const out: string[] = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(PREFIX())) out.push(k.slice(PREFIX().length)); } } catch { /* 저장 불가 환경 */ } return out; };
async function pushAll(): Promise<void> { await Promise.all(localKeys().filter((p) => readLocal(p)?.dirty).map((p) => push(p))); }
window.addEventListener('online', () => { if (me.value) void pushAll(); });

const within = <T,>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('시간 초과')), ms))]);
/** 세트를 열 때: 서버와 브라우저 중 더 최근 것. 서버에 못 닿으면 브라우저 것 */
export async function loadProgress(path: string): Promise<SetProgress | null> {
  const local = readLocal(path);
  let st: ProgressState;
  try { st = await within(api.progress(path), 6000); } catch { return local?.p ?? null; }
  const serverAt = st.progress?.savedAt ?? st.cleared?.savedAt ?? 0;
  seen.set(keyOf(path), Math.max(serverAt, local?.savedAt ?? 0));
  base.set(keyOf(path), serverAt);
  if (!local) return st.progress;
  // 다른 기기에서 끝냈거나 지운 바로 그 풀이면 브라우저 것이 새것이어도 되살리지 않는다
  if (local.p && st.cleared?.runId === local.runId) { dropLocal(path); return null; }
  if (local.savedAt > serverAt && local.dirty) { void push(path); return local.p ?? (st.progress && st.progress.runId !== local.runId ? st.progress : null); }
  dropLocal(path);
  // 답은 같고 시계만 이 브라우저가 앞섬
  const mine = local.p?.exam, theirs = st.progress;
  if (mine && theirs?.exam && theirs.runId === local.runId && local.savedAt === serverAt) return { ...theirs, exam: { ...theirs.exam, usedMs: Math.max(mine.usedMs, theirs.exam.usedMs) } };
  return theirs;
}
/** 다른 기기에서 더 풀었는가 (화면으로 돌아왔을 때) */
export async function newerElsewhere(path: string): Promise<boolean> {
  const local = readLocal(path);
  try {
    const st = await api.progress(path);
    if (st.progress) return st.progress.savedAt > (seen.get(keyOf(path)) ?? 0);
    return !!local?.p && st.cleared?.runId === local.runId;
  } catch { return false; }
}

// ── 풀다 만 세트 목록 (홈 · 과목 화면) ──
export const progressList = signal<ProgressSummary[] | null>(null);
let owner = 0, progressStale = true;
export async function loadProgressList(): Promise<void> {
  const id = me.value?.id ?? 0;
  if (owner !== id) { progressList.value = null; owner = id; }
  if (!progressStale && progressList.value) { void api.progressList().then((l) => { if (owner === id) progressList.value = l; }, () => { /* 마지막 값을 둔다 */ }); return; }
  try {
    await pushAll();
    const l = await api.progressList();
    if (owner === id) { progressList.value = l; progressStale = false; }
  } catch { /* 연결 실패: 마지막 값을 둔다 */ }
}
export const progressOf = (path: string): ProgressSummary | undefined => progressList.value?.find((x) => x.setPath === path);
/** "방금 풀던" · "25분 전에 풀던" · "어제 풀던" */
export const agoAt = (t: number) => { const s = savedAgo(t); return s.endsWith('전') ? s + '에' : s; };
/** "방금" · "N분 전" · "N시간 전" · "어제" · "N일 전" */
export function savedAgo(t: number): string {
  const h = (Date.now() - t) / 3600_000;
  if (h < 24) return agoText(t);
  const d = Math.floor(h / 24);
  return d === 1 ? '어제' : `${d}일 전`;
}
