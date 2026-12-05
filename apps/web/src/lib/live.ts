// 지금 공부 중 · 이번 주 열공: 현황은 30초마다 받아 오고(화면이 보일 때만), 풀이 화면은 30초마다 접속 신호를 보낸다
import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import type { Exam, LiveSummary } from '@quiz/core';
import { api } from '../api.ts';

const EVERY = 30_000;
export const live = signal<LiveSummary | null>(null);
let timer: ReturnType<typeof setInterval> | null = null;
let users = 0;

async function refresh() {
  try { live.value = await api.live(); }
  catch { /* 서버 연결 실패: 마지막 값을 둔다 */ }
}
const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };

/** 홈 · 과목 화면에서 부른다 */
export function useLive(): LiveSummary | null {
  useEffect(() => {
    users++;
    if (!timer) {
      void refresh();
      timer = setInterval(() => { if (document.visibilityState !== 'hidden') void refresh(); }, EVERY);
      document.addEventListener('visibilitychange', onVisible);
    }
    return () => {
      users--;
      if (users <= 0 && timer) { clearInterval(timer); timer = null; users = 0; document.removeEventListener('visibilitychange', onVisible); }
    };
  }, []);
  return live.value;
}

/** 풀이 화면: 화면이 보이는 동안 30초마다 신호. 다른 탭으로 가면 멈추고(서버가 90초 뒤 뺌), 나가면 바로 뺀다 */
export function usePresence(target: { setPath: string } | { subject: string; exam: Exam } | null): void {
  const key = target ? JSON.stringify(target) : '';
  useEffect(() => {
    if (!target) return;
    const send = () => { if (document.visibilityState !== 'hidden') api.livePing(target).catch(() => { /* 신호 실패는 무시 */ }); };
    send();
    const t = setInterval(send, EVERY);
    const vis = () => { if (document.visibilityState === 'visible') send(); };
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
      api.liveLeave().catch(() => { /* 무시: 90초 뒤 저절로 빠짐 */ });
    };
  }, [key]);
}

/** 이름 첫 글자 (얼굴 동그라미) */
export const initial = (nick: string) => [...nick.trim()][0] ?? '?';

/** "방금" · "N분째" · "N시간 M분째" */
export function sinceText(t: number, at = Date.now()): string {
  const m = Math.floor((at - t) / 60_000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분째`;
  return `${Math.floor(m / 60)}시간 ${m % 60}분째`;
}
/** "N분 전" · "N시간 전" */
export function agoText(t: number, at = Date.now()): string {
  const m = Math.floor((at - t) / 60_000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  return `${Math.floor(m / 60)}시간 전`;
}
