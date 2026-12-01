// 관리자: 플러그인 · 연습 데이터 업로드 승인. 코드를 읽고 승인해야 하므로 일괄 승인은 없다.
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../api.ts';
import { loadManifest, toast } from '../../state.ts';
import { fmtDate } from '../../lib/util.ts';
import { Spinner, ErrorBox, useAsync, Pill } from '../../components/common.tsx';
import { statusPill } from '../Social.tsx';
import { PluginCheckView } from '../PluginUpload.tsx';

export function PluginUploads() {
  const [status, setStatus] = useState('pending');
  const [open, setOpen] = useState<number | null>(null);
  const r = useAsync(() => api.admin.pluginUploads(status), [status]);
  if (open != null) return <PluginDetail id={open} onClose={() => { setOpen(null); r.reload(); }} />;
  return (
    <>
      <div class="banner">플러그인은 모든 사용자의 브라우저에서 로그인한 상태로 실행됩니다. 코드를 끝까지 읽고 승인하세요. 승인하면 서버의 검사 도구(pre-commit)도 이 코드를 실행합니다.</div>
      <div class="tabs" style={{ marginTop: 8 }}>
        {[['pending', '대기'], ['approved', '승인'], ['rejected', '반려'], ['cancelled', '취소'], ['', '전체']].map(([k, l]) => <button key={k} class={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>)}
      </div>
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <div class="banner info">해당하는 제출이 없습니다.</div> : (
        <div class="table-wrap"><table class="table">
          <thead><tr><th>#</th><th>올린 사람</th><th>파일</th><th>상태</th><th>시각</th><th /></tr></thead>
          <tbody>{r.data.map((u) => (
            <tr key={u.id}><td>{u.id}</td><td>{u.user.nickname} <span class="muted">({u.user.username})</span></td>
              <td><div>{u.subject} · {u.name} <Pill tone="off">{u.kind === 'plugin' ? '플러그인' : '연습 데이터'}</Pill>{u.replaces && <> <Pill tone="warn">교체</Pill></>}</div>
                {u.messages.some((m) => m.where === '관리자 확인') && <div class="err-text">확인 필요 코드 있음</div>}</td>
              <td>{statusPill(u.status)}</td><td>{fmtDate(u.createdAt)}</td>
              <td><button class="btn sm" onClick={() => setOpen(u.id)}>열기</button></td></tr>))}</tbody>
        </table></div>
      )}
    </>
  );
}

function PluginDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const r = useAsync(() => api.admin.pluginUpload(id), [id]);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; commitSha?: string; hookOutput?: string; error?: string } | null>(null);
  const wait = async () => {
    setBusy(true);
    for (;;) {
      let st;
      try { st = await api.admin.decidePluginStatus(id); } catch { await new Promise((ok) => setTimeout(ok, 5000)); continue; }
      if (!st.running) {
        setBusy(false);
        if (st.result) { setResult(st.result); if (st.result.ok) toast('반영했습니다.', 'ok'); void loadManifest(true); r.reload(); }
        return;
      }
      await new Promise((ok) => setTimeout(ok, 3000));
    }
  };
  useEffect(() => { api.admin.decidePluginStatus(id).then((st) => { if (st.running) void wait(); }).catch(() => {}); }, [id]);
  const decide = async (approve: boolean) => {
    if (approve && !confirm('코드를 끝까지 읽었나요? 승인하면 레포에 커밋되고 모든 사용자의 브라우저에서 실행됩니다.')) return;
    setBusy(true); setResult(null);
    try {
      const d = await api.admin.decidePlugin(id, approve, approve ? undefined : reason.trim());
      if (d.queued) { void wait(); return; }
      setBusy(false);
      setResult({ ok: !!d.ok, commitSha: d.commitSha, hookOutput: d.hookOutput, error: d.error });
      if (d.ok) { toast(approve ? '반영했습니다.' : '반려했습니다.', 'ok'); void loadManifest(true); } else toast(d.error || '실패', 'err');
      r.reload();
    } catch (e) { setBusy(false); toast((e as Error).message, 'err'); }
  };
  if (r.loading) return <Spinner />;
  if (r.error || !r.data) return <ErrorBox error={r.error ?? '없음'} onRetry={r.reload} />;
  const d = r.data;
  const pending = d.status === 'pending';
  return (
    <>
      <div class="btn-row"><button class="btn ghost sm" onClick={onClose}>← 목록</button>
        <b>#{d.id}</b>{statusPill(d.status)}<span class="muted">{d.user.nickname} ({d.user.username}) · {fmtDate(d.createdAt)}</span>
        {d.decidedBy && <span class="muted">결정: {d.decidedBy}</span>}{d.commitSha && <span class="muted m">커밋 {d.commitSha.slice(0, 10)}</span>}</div>
      {pending && <div class="sec">지금 콘텐츠 기준 다시 검사</div>}
      <PluginCheckView r={d} />
      {d.rejectReason && <div class="err-text">반려 사유: {d.rejectReason}</div>}
      <div class="sec">{d.kind === 'plugin' ? '코드' : '올린 JSON'}<span class="m">{d.content.length.toLocaleString()}자</span></div>
      <pre class="out" style={{ maxHeight: 640 }}>{d.content}</pre>
      {d.output && <><div class="sec">커밋될 .jsx</div><pre class="out" style={{ maxHeight: 400 }}>{d.output}</pre></>}
      {d.current != null && <details style={{ marginTop: 8 }}><summary class="muted">지금 레포에 있는 파일 (바뀌기 전)</summary><pre class="out" style={{ maxHeight: 400 }}>{d.current}</pre></details>}
      {pending && (
        <div class="panel" style={{ marginTop: 12 }}>
          <div class="btn-row">
            <button class="btn green" disabled={busy || !d.ok} onClick={() => decide(true)}>{busy ? '반영 중…' : '승인 · 커밋'}</button>
            <input class="input" style={{ flex: 1, minWidth: 200, width: 'auto' }} placeholder="반려 사유" value={reason} onInput={(e) => setReason((e.target as HTMLInputElement).value)} />
            <button class="btn red" disabled={busy || !reason.trim()} onClick={() => decide(false)}>반려</button>
          </div>
          {!d.ok && <div class="err-text" style={{ marginTop: 6 }}>다시 검사에서 오류가 있어 승인할 수 없습니다.</div>}
        </div>
      )}
      {result && <div class={'banner ' + (result.ok ? 'ok' : 'err')} style={{ marginTop: 10 }}>
        {result.ok ? `처리 완료${result.commitSha ? ` · 커밋 ${result.commitSha.slice(0, 10)}` : ''}` : `실패: ${result.error || '알 수 없음'}`}
        {result.hookOutput && <pre class="out" style={{ marginTop: 8 }}>{result.hookOutput}</pre>}
      </div>}
    </>
  );
}
