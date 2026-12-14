// 나만 숨기기: 이유 칩 · 관리자에게도 신고 · 메모 창, 숨긴 뒤 '되돌리기' 알림 (풀이 화면 버튼 줄 · 결과 화면 · 오답 분석 공통)
import { useState } from 'preact/hooks';
import { HIDE_NOTE_MAX, HIDE_REASONS, HIDE_REPORT_TYPE, type HideReason } from '@quiz/core';
import { toast } from '../state.ts';
import { hideItem, hiddenItems, restoreHidden } from '../lib/hidden.ts';

export const IconHide = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.2M6.6 6.6C4.4 8 2.8 10.1 2 12c1 2.5 5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
</svg>;

export function HideForm({ itemId, onDone }: { itemId: string; onDone: () => void }) {
  const [reason, setReason] = useState<HideReason | null>(null);
  const [report, setReport] = useState(true);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const rep = reason ? HIDE_REPORT_TYPE[reason] : HIDE_REPORT_TYPE['범위 밖'];
  const send = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      const r = await hideItem({ itemId, reason, note: note.trim(), report: report && !!HIDE_REPORT_TYPE[reason] });
      if (r.reportId) toast('숨기고 관리자에게 신고했어요. "내 신고"에서 처리 결과를 볼 수 있어요.', 'ok');
      onDone();
    } catch (e) { toast((e as Error).message, 'err'); }
    finally { setBusy(false); }
  };
  return (
    <div class="hide-form">
      <p class="hide-q">이 문제를 내 화면에서 숨길까요?</p>
      <p class="hide-lead">세트 풀이 · 오늘의 복습 · 끝없이 풀기 · 다시 풀 목록 · 시험 모드에서 빠져요. 다른 사람에게는 그대로 보이고, 과목 화면의 '숨긴 문제'에서 언제든 되돌릴 수 있어요.</p>
      <div class="hide-reasons" role="radiogroup" aria-label="숨기는 이유">
        {HIDE_REASONS.map((r) => <button type="button" key={r} role="radio" aria-checked={reason === r} class={'hchip' + (reason === r ? ' on' : '')} onClick={() => setReason(r)}>{r}</button>)}
      </div>
      <label class={'hide-report' + (rep ? '' : ' off')}>
        <input type="checkbox" checked={!!rep && report} disabled={!rep} onChange={(e) => setReport((e.target as HTMLInputElement).checked)} />
        <span>관리자에게도 신고{rep && reason ? <span class="muted"> (신고 유형: {rep})</span> : null}
          <span class="sub">{rep ? '같은 문항을 여러 사람이 숨기면 관리자가 고치거나 뺄 수 있어요.' : "'그냥 싫음'은 신고하지 않아요."}</span></span>
      </label>
      <textarea class="input" maxLength={HIDE_NOTE_MAX} placeholder="메모 (선택, 나만 봄 · 신고하면 신고 설명으로도 보내요)" value={note} onInput={(e) => setNote((e.target as HTMLTextAreaElement).value)} />
      <div class="btn-row">
        <button type="button" class="btn sm" disabled={!reason || busy} onClick={send}>숨기기</button>
        <button type="button" class="btn sm ghost" onClick={onDone}>취소</button>
      </div>
    </div>
  );
}

/** 숨긴 문항 아래 알림. 되돌리면 사라진다 */
export function HideDone({ itemId }: { itemId: string }) {
  const h = hiddenItems.value?.get(itemId);
  const [busy, setBusy] = useState(false);
  if (!h) return null;
  const undo = async () => {
    setBusy(true);
    try { await restoreHidden([itemId]); toast('되돌렸어요. 다음 풀이부터 다시 나와요.', 'ok'); }
    catch (e) { toast((e as Error).message, 'err'); }
    finally { setBusy(false); }
  };
  return (
    <div class="hide-done" role="status">
      <span><b>숨겼어요.</b> 다음부터 이 문제는 내 화면에 안 나와요{h.reported ? ' · 관리자에게 신고했어요' : ''}.</span>
      <span class="links"><button type="button" disabled={busy} onClick={undo}>되돌리기</button></span>
    </div>
  );
}
