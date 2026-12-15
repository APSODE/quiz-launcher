// 관리자: 많이 숨긴 문항 — HOT_HIDE_MIN 명 이상이 '나만 숨기기'한 문항. 누가 숨겼는지는 보여 주지 않는다
import { useState } from 'preact/hooks';
import { HOT_HIDE_MIN } from '@quiz/core';
import { api } from '../../api.ts';
import { fmtDate } from '../../lib/util.ts';
import { ErrorBox, Spinner, useAsync } from '../../components/common.tsx';
import { hasCode, plainLead } from '../../components/RichText.tsx';
import { symText } from '../../components/SymText.tsx';

export function HiddenAdmin() {
  const r = useAsync(() => api.admin.hidden(), []);
  const [subj, setSubj] = useState('');
  if (r.loading) return <Spinner />;
  if (r.error || !r.data) return <ErrorBox error={r.error || '불러오지 못했습니다.'} onRetry={r.reload} />;
  const subjects = [...new Set(r.data.map((x) => x.subject))].sort();
  const shown = r.data.filter((x) => !subj || x.subject === subj);
  return (
    <>
      <p class="note" style={{ marginBottom: 10 }}>{HOT_HIDE_MIN}명 이상이 '나만 숨기기'한 문항이에요. 숨긴 사람이 많은 순. 이름은 보이지 않고 이유 · 메모만 모아 보여요. 함께 낸 신고는 신고 탭에서 처리하세요.</p>
      {subjects.length > 1 && <div class="tabs" style={{ marginBottom: 8 }}>
        <button class={!subj ? 'on' : ''} onClick={() => setSubj('')}>전체<span class="m">{r.data.length}</span></button>
        {subjects.map((s) => <button key={s} class={subj === s ? 'on' : ''} onClick={() => setSubj(s)}>{s}<span class="m">{r.data!.filter((x) => x.subject === s).length}</span></button>)}
      </div>}
      {!shown.length ? <div class="banner info">아직 {HOT_HIDE_MIN}명 이상이 숨긴 문항이 없어요.</div> :
        <div class="panel hot-hide" style={{ padding: 0 }}>
          {shown.map((h) => (
            <div key={h.itemId} class="hh">
              <div class="cnt"><b>{h.users}</b><span>명 숨김</span></div>
              <div class="q">{hasCode(h.question) ? <>{symText(plainLead(h.question))} <span class="muted">[코드]</span></> : symText(h.question)}</div>
              <div class="path">{h.subject} {h.exam} · {h.setTitle}{h.no ? ` · ${h.no}번` : ''} · <span class="m">{h.setPath}</span>{h.gone ? ' · 지금은 없는 문항' : ''} · 마지막 {fmtDate(h.lastAt)}</div>
              <div class="dist">{h.reasons.map((x) => <span key={x.reason}>{x.reason}<b>{x.n}</b></span>)}{h.reported > 0 && <span>신고 함께<b>{h.reported}</b></span>}</div>
              {h.notes.length > 0 && <div class="memos">메모 — {h.notes.join(' / ')}</div>}
            </div>
          ))}
        </div>}
    </>
  );
}
