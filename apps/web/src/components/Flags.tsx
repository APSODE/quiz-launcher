// 미리 풀어보기(검수 · 관리자 승인)에서 문항에 '부적절' 표시 → 다 푼 뒤 그 목록을 붙여 반려.
// 반려하기 전까지는 이 브라우저에만 둔다(localStorage, 키 = 미리보기 세트 경로 upload:<파일 id>).
import { useState } from 'preact/hooks';
import type { ItemFlag, ReportType } from '@quiz/core';
import { REPORT_TYPES, REPORT_TYPE_HELP, FLAG_LIMITS } from '@quiz/core';

const KEY = (k: string) => 'quiz.flags.' + k;
export function loadFlags(key: string): ItemFlag[] {
  try { const s = localStorage.getItem(KEY(key)); const v = s ? JSON.parse(s) : []; return Array.isArray(v) ? v : []; } catch { return []; }
}
export function saveFlags(key: string, flags: ItemFlag[]): void {
  try { if (flags.length) localStorage.setItem(KEY(key), JSON.stringify(flags)); else localStorage.removeItem(KEY(key)); } catch { /* 저장 못 해도 화면 상태는 유지 */ }
}
export const clearFlags = (key: string) => saveFlags(key, []);
export const flagKey = (fileId: number) => `upload:${fileId}`;
/** 가장 많이 쓴 유형(반려 표의 대표 유형) */
export function topType(flags: ItemFlag[]): ReportType | null {
  const n = new Map<ReportType, number>();
  flags.forEach((f) => n.set(f.type, (n.get(f.type) ?? 0) + 1));
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** 문항 하나의 표시 버튼 + 펼치면 유형 · 메모 */
export function FlagControl({ flag, onSave, onClear }: { flag: ItemFlag | undefined; onSave: (type: ReportType, note: string) => void; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ReportType>(flag?.type ?? '정답 오류');
  const [note, setNote] = useState(flag?.note ?? '');
  const toggle = () => { if (!open) { setType(flag?.type ?? '정답 오류'); setNote(flag?.note ?? ''); } setOpen(!open); };
  return (
    <div class="flagbox">
      <div class="links">
        <button class={flag ? 'flag-on' : ''} onClick={toggle}>{flag ? `⚑ 부적절 표시됨 · ${flag.type}` : '⚑ 부적절 표시'}</button>
        {flag && !open && <button onClick={onClear}>표시 지우기</button>}
      </div>
      {open && <div class="panel extras-panel">
        <div class="tabs" style={{ marginBottom: 8 }}>
          {REPORT_TYPES.map((t) => <button key={t} class={t === type ? 'on' : ''} onClick={() => setType(t)}>{t}</button>)}
        </div>
        {REPORT_TYPE_HELP[type] && <p class="muted" style={{ fontSize: 12, margin: '0 0 8px' }}>{REPORT_TYPE_HELP[type]}</p>}
        <input class="input" maxLength={FLAG_LIMITS.note} placeholder="메모 (선택) — 예: 보기 2도 맞음" value={note}
          onInput={(e) => setNote((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); onSave(type, note.trim()); setOpen(false); } }} />
        <div class="btn-row" style={{ marginTop: 6 }}>
          <button class="btn sm red" onClick={() => { onSave(type, note.trim()); setOpen(false); }}>{flag ? '고치기' : '표시하기'}</button>
          {flag && <button class="btn sm ghost" onClick={() => { onClear(); setOpen(false); }}>표시 지우기</button>}
          <button class="btn sm ghost" onClick={() => setOpen(false)}>닫기</button>
        </div>
      </div>}
    </div>
  );
}

/** 표시 목록 보기 (반려 사유 · 검수 카드 · 내 제출) */
export function FlagList({ flags, onRemove }: { flags: ItemFlag[]; onRemove?: (itemId: string) => void }) {
  if (!flags.length) return null;
  return (
    <ul class="flag-list">
      {[...flags].sort((a, b) => a.no - b.no).map((f) => (
        <li key={f.itemId}>
          <b class="m">{f.no ? `${f.no}번` : '?'}</b> <span class="flag-type">{f.type}</span>
          {f.note && <span> {f.note}</span>}
          {f.question && <span class="muted"> — {f.question}</span>}
          {onRemove && <button class="linkbtn" style={{ marginLeft: 8 }} onClick={() => onRemove(f.itemId)}>빼기</button>}
        </li>
      ))}
    </ul>
  );
}
