// 문항별 신고 · 댓글 (설계 9장). 결과 화면은 ItemExtras(글자 링크), 풀이 화면은 ItemActionBar(버튼 줄).
import { useEffect, useState } from 'preact/hooks';
import type { CommentView, ItemFlag, ReportType } from '@quiz/core';
import { REPORT_TYPES, REPORT_TYPE_HELP } from '@quiz/core';
import { api } from '../api.ts';
import { toast } from '../state.ts';
import { fmtDate } from '../lib/util.ts';
import { FlagForm } from './Flags.tsx';
import { HideDone, HideForm, IconHide } from './Hide.tsx';
import { isHidden } from '../lib/hidden.ts';

const IconComment = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>;
const IconFlag = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></svg>;

export interface FlagCtl { flag: ItemFlag | undefined; onSave: (type: ReportType, note: string) => void; onClear: () => void }

/** 풀이 화면 버튼 줄: [주 버튼(제출 · 정답 확인 · 다음)] [댓글] [신고] [숨기기] — 댓글은 채점 전엔 잠금(정답이 보일 수 있어서), 숨기기는 답을 확인한 뒤에만.
 *  미리 풀어보기(검수 · 관리자 승인)는 기록 세션이 없어(disabled) 댓글 · 신고 대신 같은 자리에 [부적절 표시](flag) */
export function ItemActionBar({ itemId, setPath, disabled, primary, commentsLocked, flag }: { itemId: string; setPath: string; disabled?: boolean; primary: preact.ComponentChildren | null; commentsLocked?: boolean; flag?: FlagCtl }) {
  const [mode, setMode] = useState<'none' | 'report' | 'comments' | 'flag' | 'hide'>('none');
  useEffect(() => { setMode('none'); }, [itemId]);
  useEffect(() => { if (commentsLocked && (mode === 'comments' || mode === 'hide')) setMode('none'); }, [commentsLocked]); // eslint-disable-line react-hooks/exhaustive-deps
  const hid = isHidden(itemId);
  return (
    <div class="extras">
      <div class="action-bar">
        {primary ?? <span class="action-bar-gap" aria-hidden="true" />}
        {!disabled && <>
          <button type="button" class={'side-btn' + (mode === 'comments' ? ' on' : '')} disabled={commentsLocked}
            title={commentsLocked ? '답을 확인하면 열려요 (정답이 보일 수 있어서)' : undefined}
            onClick={() => setMode(mode === 'comments' ? 'none' : 'comments')}><IconComment />{mode === 'comments' ? '댓글 닫기' : '댓글'}</button>
          <button type="button" class={'side-btn' + (mode === 'report' ? ' on' : '')} onClick={() => setMode(mode === 'report' ? 'none' : 'report')}><IconFlag />{mode === 'report' ? '신고 닫기' : '신고'}</button>
          {!commentsLocked && <button type="button" class={'side-btn' + (mode === 'hide' ? ' on' : hid ? ' hid' : '')} disabled={hid} aria-expanded={mode === 'hide'}
            title={hid ? '숨긴 문제예요. 아래에서 되돌릴 수 있어요.' : '내 화면에서만 이 문제를 숨겨요'}
            onClick={() => setMode(mode === 'hide' ? 'none' : 'hide')}><IconHide />{mode === 'hide' ? '닫기' : hid ? '숨김' : '숨기기'}</button>}
        </>}
        {flag && <button type="button" class={'side-btn' + (mode === 'flag' ? ' on' : flag.flag ? ' flagged' : '')} onClick={() => setMode(mode === 'flag' ? 'none' : 'flag')}>
          <IconFlag />{mode === 'flag' ? '표시 닫기' : flag.flag ? `부적절 · ${flag.flag.type}` : '부적절 표시'}</button>}
      </div>
      {mode !== 'none' && <div class="panel extras-panel">
        {mode === 'flag' && flag && <FlagForm key={itemId} flag={flag.flag} onSave={flag.onSave} onClear={flag.onClear} onClose={() => setMode('none')} />}
        {mode === 'report' && <ReportForm itemId={itemId} setPath={setPath} onDone={() => setMode('none')} />}
        {mode === 'comments' && <Comments itemId={itemId} />}
        {mode === 'hide' && <HideForm itemId={itemId} onDone={() => setMode('none')} />}
      </div>}
      {!disabled && hid && mode === 'none' && <HideDone itemId={itemId} />}
    </div>
  );
}

export function ItemExtras({ itemId, setPath, disabled, lead }: { itemId: string; setPath: string; disabled?: boolean; lead?: preact.ComponentChildren }) {
  const [mode, setMode] = useState<'none' | 'report' | 'comments' | 'hide'>('none');
  if (disabled) return lead ? <div class="links">{lead}</div> : null;
  const hid = isHidden(itemId);
  return (
    <div class="extras">
      <div class="links">
        {lead}
        <button class={mode === 'comments' ? 'on' : ''} onClick={() => setMode(mode === 'comments' ? 'none' : 'comments')}>{mode === 'comments' ? '댓글 닫기' : '댓글'}</button>
        <button class={mode === 'report' ? 'on' : ''} onClick={() => setMode(mode === 'report' ? 'none' : 'report')}>{mode === 'report' ? '신고 닫기' : '신고'}</button>
        <button class={mode === 'hide' ? 'on' : ''} disabled={hid} aria-expanded={mode === 'hide'} onClick={() => setMode(mode === 'hide' ? 'none' : 'hide')}>{hid ? '숨김' : mode === 'hide' ? '숨기기 닫기' : '숨기기'}</button>
      </div>
      {mode !== 'none' && <div class="panel extras-panel">
        {mode === 'report' && <ReportForm itemId={itemId} setPath={setPath} onDone={() => setMode('none')} />}
        {mode === 'comments' && <Comments itemId={itemId} />}
        {mode === 'hide' && <HideForm itemId={itemId} onDone={() => setMode('none')} />}
      </div>}
      {hid && mode === 'none' && <HideDone itemId={itemId} />}
    </div>
  );
}

function ReportForm({ itemId, setPath, onDone }: { itemId: string; setPath: string; onDone: () => void }) {
  const [type, setType] = useState<ReportType>('정답 오류');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try { await api.report({ itemId, type, body: body.trim(), setPath }); toast('신고했습니다. "내 신고"에서 처리 결과를 볼 수 있어요.', 'ok'); onDone(); }
    catch (e) { toast((e as Error).message, 'err'); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <div class="tabs" style={{ marginBottom: 10 }}>
        {REPORT_TYPES.map((t) => <button key={t} class={t === type ? 'on' : ''} onClick={() => setType(t)}>{t}</button>)}
      </div>
      {REPORT_TYPE_HELP[type] && <p class="muted" style={{ fontSize: 12, margin: '0 0 8px' }}>예: {REPORT_TYPE_HELP[type]}</p>}
      <textarea class="input" maxLength={1000} placeholder="설명 (선택, 1000자)" value={body} onInput={(e) => setBody((e.target as HTMLTextAreaElement).value)} />
      <div class="btn-row" style={{ marginTop: 6 }}>
        <button class="btn sm" disabled={busy} onClick={send}>신고하기</button>
        <button class="btn sm ghost" onClick={onDone}>취소</button>
      </div>
    </div>
  );
}

function Comments({ itemId }: { itemId: string }) {
  const [list, setList] = useState<CommentView[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [edit, setEdit] = useState<{ id: number; body: string } | null>(null);
  const load = () => api.comments(itemId).then(setList, (e: Error) => setErr(e.message));
  useEffect(() => { void load(); }, [itemId]); // eslint-disable-line react-hooks/exhaustive-deps
  const add = async () => {
    const b = text.trim(); if (!b) return;
    try { await api.addComment(itemId, b); setText(''); void load(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const save = async () => {
    if (!edit) return;
    try { await api.editComment(edit.id, edit.body.trim()); setEdit(null); void load(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const del = async (id: number) => {
    if (!confirm('댓글을 지울까요?')) return;
    try { await api.deleteComment(id); void load(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  return (
    <div>
      {err && <div class="err-text">{err}</div>}
      {list === null && !err && <div class="muted">불러오는 중…</div>}
      {list && list.length === 0 && <div class="muted">아직 댓글이 없습니다.</div>}
      {list && list.map((c) => (
        <div key={c.id} class="comment">
          <div class="who">{c.nickname} <span class="muted">· {fmtDate(c.createdAt)}{c.updatedAt ? ' (수정됨)' : ''}</span>
            {c.mine && edit?.id !== c.id && <span class="links" style={{ gap: '0 12px', fontWeight: 400 }}>
              <button onClick={() => setEdit({ id: c.id, body: c.body })}>수정</button>
              <button onClick={() => del(c.id)}>삭제</button>
            </span>}
          </div>
          {edit?.id === c.id
            ? <div><textarea class="input" maxLength={1000} value={edit.body} onInput={(e) => setEdit({ id: c.id, body: (e.target as HTMLTextAreaElement).value })} />
                <div class="btn-row" style={{ marginTop: 4 }}><button class="btn sm" onClick={save}>저장</button><button class="btn sm ghost" onClick={() => setEdit(null)}>취소</button></div></div>
            : <div class="body">{c.body}</div>}
        </div>
      ))}
      <div style={{ marginTop: 10 }}>
        <textarea class="input" maxLength={1000} placeholder="댓글 (1000자)" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
        <button class="btn sm" style={{ marginTop: 8 }} onClick={add}>댓글 달기</button>
      </div>
    </div>
  );
}
