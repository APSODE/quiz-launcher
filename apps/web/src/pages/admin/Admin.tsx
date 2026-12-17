// 관리자: 업로드 승인 · 신고 · 별칭 후보 · 시험 범위 · 초대 링크 · 계정 · 콘텐츠
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Difficulty, Exam, ExamScope, ExamScopeInput, ItemFlag, ReportType, ReportView, RulesSaveResult, ScopePreview, ScopeSaveResult, SetDetail, UploadView } from '@quiz/core';
import { DEFAULT_DIFFICULTY_MIX, DIFFICULTIES, EXAMS, validateExamScope } from '@quiz/core';
import { api, ApiError } from '../../api.ts';
import { me, toast, loadManifest, manifest } from '../../state.ts';
import { route, qs, navigate } from '../../lib/router.ts';
import { fmtDate, unitSort } from '../../lib/util.ts';
import { Page, Spinner, ErrorBox, useAsync, Pill, absUrl, copyText } from '../../components/common.tsx';
import { signal } from '@preact/signals';
import { Player } from '../../components/Player.tsx';
import { FlagList, clearFlags, flagKey, loadFlags, saveFlags } from '../../components/Flags.tsx';
import { CheckResultView, statusPill } from '../Social.tsx';
import { VoteProgress } from '../Review.tsx';
import { PluginUploads } from './PluginUploads.tsx';
import { EssayAdmin } from './EssayAdmin.tsx';
import { AskAdmin } from './AskAdmin.tsx';
import { HiddenAdmin } from './HiddenAdmin.tsx';

const TABS = [
  ['uploads', '업로드 승인'], ['plugins', '플러그인 승인'], ['reports', '신고'], ['hidden', '많이 숨긴 문항'], ['aliases', '별칭 후보'], ['scope', '시험 범위'], ['invites', '초대 링크'], ['users', '계정'], ['content', '콘텐츠'],
] as const;

/** 승인 메뉴의 미리 풀어보기 화면 (UploadDetail 이 채움) */
const adminPlayer = signal<preact.VNode | null>(null);

export function AdminPage({ tab }: { tab: string }) {
  if (me.value?.role !== 'admin') return <Page><div class="banner err">관리자만 볼 수 있습니다.</div></Page>;
  // AI 채점 · AI 질문 탭은 최고 관리자에게만
  const tabs: (readonly [string, string])[] = [...TABS, ...(me.value?.superAdmin ? [['essay', 'AI 채점'] as const, ['ask', 'AI 질문'] as const] : [])];
  const t = tabs.some(([k]) => k === tab) ? tab : 'uploads';
  // 미리 풀어보기는 일반 풀이처럼 관리자 머리 · 틀 밖에 그린다(틀은 숨기기만 해서 승인 결정 상태는 유지)
  const player = adminPlayer.value;
  return (<>
    {player}
    <div style={player ? { display: 'none' } : undefined}>
    <Page title="관리자" extra={<nav class="tabs">{tabs.map(([k, l]) => <a key={k} href={'/admin/' + k} class={t === k ? 'on' : ''}>{l}</a>)}</nav>}>
      <div style={{ height: 8 }} />
      {t === 'uploads' && <Uploads />}
      {t === 'plugins' && <PluginUploads />}
      {t === 'reports' && <Reports />}
      {t === 'hidden' && <HiddenAdmin />}
      {t === 'aliases' && <Aliases />}
      {t === 'scope' && <><RulesEditor /><ScopeEditor /></>}
      {t === 'invites' && <Invites />}
      {t === 'users' && <Users />}
      {t === 'content' && <Content />}
      {t === 'essay' && <EssayAdmin />}
      {t === 'ask' && <AskAdmin />}
    </Page>
    </div>
  </>);
}

function Uploads() {
  const [status, setStatus] = useState('pending');
  const [open, setOpen] = useState<number | null>(null);
  const r = useAsync(() => api.admin.uploads(status), [status]);
  // 제출 단위 일괄 결정: 제출마다 대기 파일 전부를 승인/반려 → 결정 확정 시 제출 하나씩 차례로 반영(제출마다 커밋 하나)
  const [bulk, setBulk] = useState<Record<number, boolean>>({});
  const [bulkReason, setBulkReason] = useState('');
  const [bulkBusy, setBulkBusy] = useState<string | null>(null);
  const [bulkLog, setBulkLog] = useState<{ id: number; ok: boolean; text: string }[]>([]);
  if (open != null) return <UploadDetail id={open} onClose={() => { setOpen(null); r.reload(); }} />;
  const pendingUps = (r.data ?? []).filter((u) => u.status === 'pending' && u.files.some((f) => f.status === 'pending'));
  const chosen = pendingUps.filter((u) => bulk[u.id] != null);
  const needReason = chosen.some((u) => bulk[u.id] === false);
  const bulkReady = chosen.length > 0 && (!needReason || bulkReason.trim() !== '');
  const setAllUps = (approve: boolean) => setBulk(Object.fromEntries(pendingUps.map((u) => [u.id, approve])));
  const toggle = (uid: number, approve: boolean) => { const n = { ...bulk }; if (n[uid] === approve) delete n[uid]; else n[uid] = approve; setBulk(n); };
  const runBulk = async () => {
    const log: { id: number; ok: boolean; text: string }[] = [];
    setBulkLog([]);
    for (const [i, u] of chosen.entries()) {
      setBulkBusy(`#${u.id} 반영 중 (${i + 1}/${chosen.length})…`);
      const approve = bulk[u.id];
      let res: { ok?: boolean; commitSha?: string; error?: string } | undefined;
      try {
        const d = await api.admin.decide(u.id, u.files.filter((f) => f.status === 'pending').map((f) => ({ id: f.id, approve, reason: approve ? undefined : bulkReason.trim() })));
        res = d;
        while (res && (res as { queued?: boolean }).queued) {
          await new Promise((ok) => setTimeout(ok, 3000));
          const st = await api.admin.decideStatus(u.id).catch(() => ({ running: true } as { running: boolean; result?: typeof res }));
          if (!st.running) res = st.result ?? { ok: true };
        }
      } catch (e) { res = { ok: false, error: (e as Error).message }; }
      log.push({ id: u.id, ok: !!res?.ok, text: res?.ok ? (approve ? `승인${res.commitSha ? ` · 커밋 ${res.commitSha.slice(0, 10)}` : ''}` : '반려') : `실패: ${res?.error || '알 수 없음'}` });
      setBulkLog([...log]);
    }
    setBulkBusy(null); setBulk({}); setBulkReason('');
    void loadManifest(true); r.reload();
    toast(`일괄 처리 끝: 성공 ${log.filter((x) => x.ok).length} · 실패 ${log.filter((x) => !x.ok).length}`, log.every((x) => x.ok) ? 'ok' : 'err');
  };
  return (
    <>
      <Attention onOpen={setOpen} />
      <div class="tabs" style={{ marginTop: 8 }}>
        {[['pending', '대기'], ['done', '처리 완료'], ['cancelled', '취소'], ['', '전체']].map(([k, l]) => <button key={k} class={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>)}
      </div>
      {pendingUps.length > 0 && (
        <div class="panel" style={{ marginBottom: 12 }}>
          <div class="btn-row">
            <span class="muted">대기 제출 {pendingUps.length}건 한 번에:</span>
            <button class={'btn sm ' + (pendingUps.every((u) => bulk[u.id] === true) ? 'green' : 'ghost')} disabled={!!bulkBusy} onClick={() => setAllUps(true)}>모두 승인</button>
            <button class={'btn sm ' + (pendingUps.every((u) => bulk[u.id] === false) ? 'red' : 'ghost')} disabled={!!bulkBusy} onClick={() => setAllUps(false)}>모두 반려</button>
            {chosen.length > 0 && <button class="btn sm ghost" disabled={!!bulkBusy} onClick={() => setBulk({})}>선택 해제</button>}
            {needReason && <input class="input" style={{ flex: 1, minWidth: 200, width: 'auto' }} placeholder="반려 사유 (필수, 반려한 제출 전체에 적용)" value={bulkReason} onInput={(e) => setBulkReason((e.target as HTMLInputElement).value)} />}
          </div>
          {chosen.length > 0 && (
            <button class="btn" style={{ marginTop: 10 }} disabled={!bulkReady || !!bulkBusy} onClick={runBulk}>
              {bulkBusy ?? `결정 확정 — 제출 ${chosen.length}건 반영 (승인 ${chosen.filter((u) => bulk[u.id]).length} · 반려 ${chosen.filter((u) => !bulk[u.id]).length}, 제출마다 커밋 하나)`}
            </button>
          )}
          {bulkLog.length > 0 && <div style={{ marginTop: 8 }}>{bulkLog.map((x) => <div key={x.id} class={x.ok ? 'muted' : 'err-text'}>#{x.id} {x.ok ? '완료' : '실패'} · {x.text}</div>)}</div>}
        </div>
      )}
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <div class="banner info">해당하는 제출이 없습니다.</div> : (
        <div class="table-wrap"><table class="table">
          <thead><tr><th>#</th><th>올린 사람</th><th>파일</th><th>상태</th><th>시각</th><th /></tr></thead>
          <tbody>{r.data.map((u) => (
            <tr key={u.id}><td>{u.id}</td><td>{u.user.nickname} <span class="muted">({u.user.username})</span></td>
              <td>{u.files.map((f) => <div key={f.id}>{f.subject} · {f.title} {f.newSubject && <Pill tone="blue">새 과목</Pill>}</div>)}</td>
              <td>{statusPill(u.status)}</td><td>{fmtDate(u.createdAt)}</td>
              <td><div class="btn-row" style={{ flexWrap: 'nowrap' }}>
                <button class="btn sm" onClick={() => setOpen(u.id)}>열기</button>
                {pendingUps.includes(u) && <>
                  <button class={'btn sm ' + (bulk[u.id] === true ? 'green' : 'ghost')} disabled={!!bulkBusy} onClick={() => toggle(u.id, true)}>승인</button>
                  <button class={'btn sm ' + (bulk[u.id] === false ? 'red' : 'ghost')} disabled={!!bulkBusy} onClick={() => toggle(u.id, false)}>반려</button>
                </>}
              </div></td></tr>))}</tbody>
        </table></div>
      )}
    </>
  );
}

/** 판단 필요: 투표로 결정되지 않는 세트(스냅샷 0 · 7일 경과 · 과반 승인인데 반영 실패) */
function Attention({ onOpen }: { onOpen: (id: number) => void }) {
  const r = useAsync(() => api.admin.attention(), []);
  if (r.loading || r.error || !r.data?.length) return null;
  return (
    <div class="panel">
      <h3>판단 필요 <span class="m muted">{r.data.length}</span></h3>
      {r.data.map((f) => (
        <div key={f.id} class="btn-row" style={{ marginTop: 6 }}>
          <b>#{f.uploadId}</b><span>{f.subject} · {f.title}</span><span class="muted">{f.uploader.nickname} · {fmtDate(f.createdAt)}</span>
          <VoteProgress v={f.vote} />
          <button class="btn sm" onClick={() => onOpen(f.uploadId)}>열기</button>
        </div>
      ))}
    </div>
  );
}

function UploadDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const r = useAsync(() => api.admin.upload(id), [id]);
  type Dec = { approve: boolean | null; reason: string; flags: ItemFlag[] };
  const [dec, setDec] = useState<Record<number, Dec>>({});
  const [preview, setPreview] = useState<{ d: SetDetail; fid: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; commitSha?: string; hookOutput?: string; error?: string } | null>(null);
  // 반영(커밋 · push)은 서버 백그라운드 작업 — 끝날 때까지 상태를 물어본다(프록시 100초 제한 회피). 화면을 다시 열어도 진행 중이면 이어서 기다린다
  const waitDecide = async () => {
    setBusy(true);
    for (;;) {
      let st;
      try { st = await api.admin.decideStatus(id); } catch { await new Promise((ok) => setTimeout(ok, 5000)); continue; }
      if (!st.running) {
        setBusy(false);
        if (st.result) { setResult(st.result); if (st.result.ok) toast('처리했습니다.', 'ok'); void loadManifest(true); r.reload(); }
        return;
      }
      await new Promise((ok) => setTimeout(ok, 3000));
    }
  };
  useEffect(() => { api.admin.decideStatus(id).then((st) => { if (st.running) void waitDecide(); }).catch(() => {}); }, [id]);
  // 표시 목록은 이 브라우저(localStorage)에 남아 있다 → 고른 결정이 없으면 그걸 보여 준다
  const setD = (fid: number, v: Partial<Dec>) => setDec((cur) => ({ ...cur, [fid]: { approve: null, reason: '', flags: loadFlags(flagKey(fid)), ...(cur[fid] as Dec | undefined), ...v } }));
  const flagsOf = (fid: number) => dec[fid]?.flags ?? loadFlags(flagKey(fid));
  // 미리보기 Player 는 AdminPage 가 틀 밖에 그린다(adminPlayer). 이 컴포넌트는 숨겨진 채로 남아 결정 상태를 지킨다
  useEffect(() => {
    if (!preview) { adminPlayer.value = null; return; }
    const { d, fid } = preview;
    const pendingFile = r.data?.files.find((x) => x.id === fid)?.status === 'pending';
    adminPlayer.value = <Player key={d.path} title={'[미리보기] ' + d.title} subtitle={d.subject} items={d.items.map((it) => ({ ...it, setPath: d.path }))} session={null} backLabel="제출로 돌아가기" onBack={() => setPreview(null)}
      flagging={pendingFile ? { storageKey: flagKey(fid), rejectLabel: '이 표시로 반려 준비', onReject: (flags) => { setD(fid, { approve: false, flags }); setPreview(null); } } : undefined} />;
    window.scrollTo(0, 0);
  }, [preview]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { adminPlayer.value = null; }, []);
  if (r.loading) return <Spinner />;
  if (r.error || !r.data) return <ErrorBox error={r.error || '없음'} onRetry={r.reload} />;
  const u: UploadView = r.data;
  const pending = u.files.filter((f) => f.status === 'pending');
  const ready = pending.length > 0 && pending.every((f) => dec[f.id]?.approve != null && (dec[f.id].approve || dec[f.id].reason.trim() || dec[f.id].flags.length));
  const setAll = (approve: boolean) => setDec(Object.fromEntries(pending.map((f) => [f.id, { reason: dec[f.id]?.reason ?? '', flags: flagsOf(f.id), approve }])));
  const removeFlag = (fid: number, itemId: string) => { const n = flagsOf(fid).filter((x) => x.itemId !== itemId); saveFlags(flagKey(fid), n); setD(fid, { flags: n }); };
  const editFlag = (fid: number, itemId: string, type: ReportType, note: string) => { const n = flagsOf(fid).map((x) => x.itemId === itemId ? { ...x, type, note } : x); saveFlags(flagKey(fid), n); setD(fid, { flags: n }); };
  const rejectedPending = pending.filter((f) => dec[f.id]?.approve === false);
  const setAllReason = (reason: string) => setDec({ ...dec, ...Object.fromEntries(rejectedPending.map((f) => [f.id, { ...dec[f.id], reason }])) });
  const openPreview = async (fid: number) => { try { setPreview({ d: await api.admin.preview(id, fid), fid }); } catch (e) { toast((e as Error).message, 'err'); } };
  const revive = async (fid: number) => { try { await api.admin.revive(id, fid); toast('다시 대기로 돌렸습니다(표 초기화).', 'ok'); r.reload(); } catch (e) { toast((e as Error).message, 'err'); } };
  const decide = async () => {
    const flaggedApprove = pending.filter((f) => dec[f.id].approve && flagsOf(f.id).length);
    if (flaggedApprove.length && !confirm(`부적절 표시가 있는 세트 ${flaggedApprove.length}개를 승인합니다. 계속할까요?`)) return;
    setBusy(true); setResult(null);
    try {
      const res = await api.admin.decide(id, pending.map((f) => ({ id: f.id, approve: !!dec[f.id].approve, reason: dec[f.id].approve ? undefined : dec[f.id].reason.trim(), flags: dec[f.id].approve ? undefined : dec[f.id].flags })));
      if (res.ok || res.queued) pending.forEach((f) => clearFlags(flagKey(f.id)));
      if (res.queued) { await waitDecide(); return; }
      setResult({ ok: !!res.ok, commitSha: res.commitSha, hookOutput: res.hookOutput, error: res.error }); setBusy(false);
      if (res.ok) toast('처리했습니다.', 'ok');
      void loadManifest(true); r.reload();
    } catch (e) { setResult({ ok: false, error: (e as Error).message }); setBusy(false); }
  };
  return (
    <>
      <button class="btn ghost sm" onClick={onClose}>← 목록</button>
      <h2 style={{ fontSize: 17, margin: '12px 0 4px' }}>제출 #{u.id} {statusPill(u.status)}</h2>
      <p class="muted" style={{ marginBottom: 12 }}>{u.user.nickname} ({u.user.username}) · {fmtDate(u.createdAt)}{u.commitSha ? ` · 커밋 ${u.commitSha.slice(0, 10)}` : ''}</p>
      {pending.length > 1 && (
        <div class="btn-row" style={{ marginBottom: 16 }}>
          <span class="muted">대기 {pending.length}개 한 번에:</span>
          <button class={'btn sm ' + (pending.every((f) => dec[f.id]?.approve === true) ? 'green' : 'ghost')} onClick={() => setAll(true)}>모두 승인</button>
          <button class={'btn sm ' + (pending.every((f) => dec[f.id]?.approve === false) ? 'red' : 'ghost')} onClick={() => setAll(false)}>모두 반려</button>
          {rejectedPending.length > 0 && <input class="input" style={{ flex: 1, minWidth: 200, width: 'auto' }} placeholder={`반려 사유 일괄 입력 (반려 ${rejectedPending.length}개에 적용)`} onInput={(e) => setAllReason((e.target as HTMLInputElement).value)} />}
        </div>
      )}
      {u.files.map((f) => (
        <div key={f.id}>
          <CheckResultView r={f} />
          <div class="btn-row" style={{ margin: '-6px 0 16px' }}>
            {statusPill(f.status)}
            <button class="btn sm ghost" onClick={() => openPreview(f.id)}>미리보기로 풀어 보기</button>
            {f.vote && <VoteProgress v={f.vote} />}
            {f.status === 'rejected' && u.status !== 'cancelled' && <button class="btn sm ghost" onClick={() => revive(f.id)}>↩ 되살리기</button>}
            {f.status === 'pending' ? <>
              <button class={'btn sm ' + (dec[f.id]?.approve === true ? 'green' : 'ghost')} onClick={() => setD(f.id, { approve: true })}>승인</button>
              <button class={'btn sm ' + (dec[f.id]?.approve === false ? 'red' : 'ghost')} onClick={() => setD(f.id, { approve: false })}>반려</button>
              {dec[f.id]?.approve === false && <input class="input" style={{ flex: 1, minWidth: 200, width: 'auto' }} placeholder={dec[f.id].flags.length ? `전체 의견 (선택 — 표시 ${dec[f.id].flags.length}문제가 함께 감)` : '반려 사유 (필수)'} value={dec[f.id].reason} onInput={(e) => setD(f.id, { reason: (e.target as HTMLInputElement).value })} />}
            </> : <>
              {f.rejectReason && <span class="err-text">사유: {f.rejectReason}</span>}
              {f.targetPath && <span class="muted">{f.targetPath}</span>}
            </>}
          </div>
          {f.status === 'pending' && flagsOf(f.id).length > 0 && (
            <div class="panel flag-summary" style={{ margin: '-6px 0 16px' }}>
              <div class="muted"><b>부적절 표시 {flagsOf(f.id).length}문제</b>{dec[f.id]?.approve === false ? ' — 반려 사유에 함께 들어갑니다' : ' — 반려를 고르면 사유에 함께 들어갑니다'}</div>
              <FlagList flags={flagsOf(f.id)} onRemove={(itemId) => removeFlag(f.id, itemId)} onEdit={(itemId, t, n) => editFlag(f.id, itemId, t, n)} />
            </div>
          )}
          {f.status === 'rejected' && f.rejectFlags.length > 0 && <div style={{ margin: '-6px 0 16px' }}><FlagList flags={f.rejectFlags} /></div>}
        </div>
      ))}
      {pending.length > 0 && <button class="btn" disabled={!ready || busy} onClick={decide}>{busy ? '처리 중 (커밋 · push)…' : '결정 확정 — 승인한 파일을 커밋 하나로 반영'}</button>}
      {result && (
        <div class={'banner ' + (result.ok ? 'info' : 'err')} style={{ marginTop: 12 }}>
          {result.ok ? `반영했습니다${result.commitSha ? ` (커밋 ${result.commitSha.slice(0, 10)})` : ''}.` : `실패: ${result.error || '알 수 없는 오류'}`}
          {result.hookOutput && <pre class="out" style={{ marginTop: 8 }}>{result.hookOutput}</pre>}
        </div>
      )}
    </>
  );
}

/** '범위 밖' · '지엽적 문제' · '출제 방향 다름' 신고 → 시험 범위 탭 링크 (과목 = 경로 첫 칸, 시험 = 매니페스트의 세트) */
function scopeLinkFor(x: ReportView): string | null {
  if (x.type !== '범위 밖' && x.type !== '지엽적 문제' && x.type !== '출제 방향 다름') return null;
  const set = manifest.value?.sets.find((s) => s.path === x.snapshot.setPath);
  const subject = set?.subject ?? x.snapshot.setPath.split('/')[0];
  return '/admin/scope' + qs({ subject, exam: set?.exam });
}

function Reports() {
  const [status, setStatus] = useState('open');
  const r = useAsync(() => api.admin.reports(status), [status]);
  useEffect(() => { void loadManifest(); }, []);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [typeF, setTypeF] = useState('');
  const [bulkNote, setBulkNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setSel(new Set()); setTypeF(''); }, [status]);
  const act = async (id: number, st: 'resolved' | 'dismissed') => {
    try { await api.admin.updateReport(id, st, notes[id] || ''); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const types = [...new Set((r.data ?? []).map((x) => x.type))];
  const shown = (r.data ?? []).filter((x) => !typeF || x.type === typeF);
  const openShown = shown.filter((x) => x.status === 'open');
  const selShown = openShown.filter((x) => sel.has(x.id));
  const allOn = openShown.length > 0 && selShown.length === openShown.length;
  const toggle = (id: number) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
  const toggleAll = () => { const n = new Set(sel); openShown.forEach((x) => allOn ? n.delete(x.id) : n.add(x.id)); setSel(n); };
  const bulk = async (st: 'resolved' | 'dismissed') => {
    const ids = selShown.map((x) => x.id);
    if (!ids.length || busy) return;
    if (!confirm(`선택한 신고 ${ids.length}개를 ${st === 'resolved' ? '처리함' : '기각'}으로 바꿀까요?`)) return;
    setBusy(true);
    try {
      const own: Record<number, string> = {};
      ids.forEach((id) => { if (notes[id]?.trim()) own[id] = notes[id]; });
      const res = await api.admin.bulkReports(ids, st, bulkNote, own);
      toast(`${res.updated}개 ${st === 'resolved' ? '처리함' : '기각'}`, 'ok');
      setSel(new Set()); setBulkNote(''); r.reload();
    } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  return (
    <>
      <div class="tabs" style={{ marginTop: 8 }}>
        {[['open', '열림'], ['resolved', '처리함'], ['dismissed', '기각'], ['', '전체']].map(([k, l]) => <button key={k} class={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>)}
      </div>
      {types.length > 1 && (
        <div class="btn-row" style={{ marginTop: 8 }}>
          <button class={'btn sm ' + (typeF === '' ? '' : 'ghost')} onClick={() => setTypeF('')}>전체 유형 {r.data?.length}</button>
          {types.map((t) => <button key={t} class={'btn sm ' + (typeF === t ? '' : 'ghost')} onClick={() => setTypeF(t)}>{t} {r.data!.filter((x) => x.type === t).length}</button>)}
        </div>
      )}
      {openShown.length > 0 && (
        <div class="panel" style={{ position: 'sticky', top: 0, zIndex: 2 }}>
          <div class="btn-row">
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}><input type="checkbox" checked={allOn} onChange={toggleAll} />보이는 열린 신고 전체 선택</label>
            <span class="muted">{selShown.length}개 선택</span>
            <input class="input" style={{ flex: 1, minWidth: 180, width: 'auto' }} placeholder="공통 메모 (개별 메모가 있으면 그게 우선, 신고한 사람에게 보임)" value={bulkNote} onInput={(e) => setBulkNote((e.target as HTMLInputElement).value)} />
            <button class="btn sm green" disabled={!selShown.length || busy} onClick={() => bulk('resolved')}>선택 일괄 처리함</button>
            <button class="btn sm ghost" disabled={!selShown.length || busy} onClick={() => bulk('dismissed')}>선택 일괄 기각</button>
          </div>
        </div>
      )}
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !shown.length ? <div class="banner info">해당하는 신고가 없습니다.</div> :
        shown.map((x) => (
          <div key={x.id} class="panel">
            <div class="btn-row">{x.status === 'open' && <input type="checkbox" checked={sel.has(x.id)} onChange={() => toggle(x.id)} aria-label="선택" />}<b style={{ fontSize: 13 }}>{x.type}</b><b>{x.reporter}</b><span class="muted">{fmtDate(x.createdAt)}</span><span class="muted">{x.itemId}</span>{scopeLinkFor(x) && <a class="btn sm ghost" href={scopeLinkFor(x)!}>시험 범위 보기</a>}</div>
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 13, marginTop: 6 }}><b>{x.snapshot.question}</b></div>
            <div class="muted">정답: {JSON.stringify(x.snapshot.answer)} · {x.snapshot.setPath}</div>
            {x.snapshot.explanation && <div class="muted">해설: {x.snapshot.explanation}</div>}
            {x.body && <div style={{ fontSize: 13, marginTop: 4 }}>설명: {x.body}</div>}
            {x.status === 'open' ? (
              <div class="btn-row" style={{ marginTop: 8 }}>
                <input class="input" style={{ flex: 1, minWidth: 200, width: 'auto' }} placeholder="메모 (신고한 사람에게 보임)" value={notes[x.id] || ''} onInput={(e) => setNotes({ ...notes, [x.id]: (e.target as HTMLInputElement).value })} />
                <button class="btn sm green" onClick={() => act(x.id, 'resolved')}>처리함</button>
                <button class="btn sm ghost" onClick={() => act(x.id, 'dismissed')}>기각</button>
              </div>
            ) : <div class="muted" style={{ marginTop: 6 }}>{x.status === 'resolved' ? '처리함' : '기각'} · {fmtDate(x.resolvedAt)} {x.adminNote ? '· ' + x.adminNote : ''}</div>}
          </div>
        ))}
      <p class="muted">문항 수정은 git(GENERATE.md 흐름)으로 하고, 고친 뒤 생기는 별칭 후보를 "별칭 후보" 탭에서 확정하세요.</p>
    </>
  );
}

function Aliases() {
  const r = useAsync(() => api.admin.aliases(), []);
  const act = async (id: number, confirm: boolean) => { try { await api.admin.decideAlias(id, confirm); r.reload(); } catch (e) { toast((e as Error).message, 'err'); } };
  return r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <div class="banner info">별칭 후보가 없습니다.</div> : (
    <>{r.data.map((a) => (
      <div key={a.id} class="panel">
        <div class="btn-row"><span class="muted">{a.setPath}</span><Pill tone="blue">유사도 {Math.round(a.similarity * 100)}%</Pill>{a.status !== 'open' && <Pill>{a.status === 'confirmed' ? '확정' : '무시'}</Pill>}</div>
        <div style={{ fontSize: 13, marginTop: 6 }}><span class="err-text">옛</span> {a.oldQuestion} <span class="muted">({a.oldId})</span></div>
        <div style={{ fontSize: 13, marginTop: 2 }}><span class="ok-text">새</span> {a.newQuestion} <span class="muted">({a.newId})</span></div>
        {a.status === 'open' && <div class="btn-row" style={{ marginTop: 8 }}><button class="btn sm green" onClick={() => act(a.id, true)}>같은 문항으로 확정</button><button class="btn sm ghost" onClick={() => act(a.id, false)}>다른 문항 (무시)</button></div>}
      </div>
    ))}</>
  );
}

// ── 시험 범위 ──
interface ScopeForm { units: string[]; excludedUnits: string[]; include: string; exclude: string; avoid: string; pitfalls: string; trend: string; mix: Record<Difficulty, number>; note: string }
/** 장 단원: '3장' · '10 장' · '07 JavaScript'(번호로 시작하는 장 제목). 나머지(모의고사 · 기출 · 중간고사 대비 …)는 수동 분류 */
const isChapterUnit = (u: string) => /^\d+\s*장(\s|$)/.test(u) || /^\d{1,2}\s+\S/.test(u);
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
function formFrom(sc: ExamScope | undefined): ScopeForm {
  return {
    units: sc?.units ?? [], excludedUnits: sc?.excludedUnits ?? [], include: (sc?.include ?? []).join('\n'), exclude: (sc?.exclude ?? []).join('\n'), avoid: (sc?.avoid ?? []).join('\n'), pitfalls: (sc?.pitfalls ?? []).join('\n'),
    trend: sc?.trend ?? '', mix: { ...DEFAULT_DIFFICULTY_MIX, ...(sc?.difficultyMix || {}) }, note: sc?.note ?? '',
  };
}
function inputFrom(f: ScopeForm): ExamScopeInput {
  const mixDefault = DIFFICULTIES.every((d) => f.mix[d] === DEFAULT_DIFFICULTY_MIX[d]);
  return {
    units: f.units, include: lines(f.include), exclude: lines(f.exclude),
    ...(f.excludedUnits.length ? { excludedUnits: f.excludedUnits.filter((u) => !f.units.includes(u)) } : {}),
    ...(lines(f.avoid).length ? { avoid: lines(f.avoid) } : {}),
    ...(lines(f.pitfalls).length ? { pitfalls: lines(f.pitfalls) } : {}),
    ...(f.trend.trim() ? { trend: f.trend.trim() } : {}),
    ...(mixDefault ? {} : { difficultyMix: { ...f.mix } }),
    ...(f.note.trim() ? { note: f.note.trim() } : {}),
  };
}

/** 붙여넣은 JSON → 범위 (ExamScopeInput, 또는 {subject, exam, scope} 감싼 형태). rev · updatedAt 은 무시 */
function parseScopeJson(text: string, subjects: string[]): { scope: ExamScope; subject?: string; exam?: Exam } | { errors: string[] } {
  let v: unknown;
  try { v = JSON.parse(text); } catch (e) { return { errors: ['JSON 문법 오류: ' + (e as Error).message] }; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { errors: ['객체여야 합니다'] };
  let o = v as Record<string, unknown>;
  let subject: string | undefined, exam: Exam | undefined;
  if ('scope' in o && o.scope && typeof o.scope === 'object' && !Array.isArray(o.scope)) {
    const errors: string[] = [];
    if (o.subject !== undefined) {
      if (typeof o.subject !== 'string' || !subjects.includes(o.subject.normalize('NFC'))) errors.push(`과목 '${String(o.subject)}' 이 매니페스트에 없습니다`);
      else subject = o.subject.normalize('NFC');
    }
    if (o.exam !== undefined) {
      if (!EXAMS.includes(o.exam as Exam)) errors.push(`시험 '${String(o.exam)}' 을 모릅니다 (${EXAMS.join(' · ')})`);
      else exam = o.exam as Exam;
    }
    if (errors.length) return { errors };
    o = o.scope as Record<string, unknown>;
  }
  const { rev: _r, updatedAt: _u, ...rest } = o;
  const res = validateExamScope(rest, { requireRev: false });
  return res.scope ? { scope: res.scope, subject, exam } : { errors: res.errors };
}

function ScopeEditor() {
  useEffect(() => { void loadManifest(true); }, []);
  const m = manifest.value;
  const query = route.value.query;
  const subjects = (m?.subjects ?? []).map((s) => s.subject).sort((a, b) => a.localeCompare(b, 'ko'));
  const subject = query.get('subject') || subjects[0] || '';
  const examQ = query.get('exam');
  const exam: Exam = EXAMS.includes(examQ as Exam) ? (examQ as Exam) : '기말고사';
  const node = m?.subjects.find((s) => s.subject === subject);
  const current = node?.scope?.[exam];
  const curRev = current?.rev ?? 0;

  const [form, setForm] = useState<ScopeForm>(() => formFrom(current));
  const [baseRev, setBaseRev] = useState(curRev);
  const [newUnit, setNewUnit] = useState('');
  const [preview, setPreview] = useState<ScopePreview | null>(null);
  const [busy, setBusy] = useState<'' | 'preview' | 'save'>('');
  const [result, setResult] = useState<(ScopeSaveResult & { conflict?: boolean }) | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [jsonErrors, setJsonErrors] = useState<string[]>([]);
  // JSON 이 다른 과목 · 시험을 가리키면 이동한 뒤 채운다 (이동 후 불러오기가 덮지 않도록 보류)
  const pending = useRef<{ subject: string; exam: Exam; form: ScopeForm } | null>(null);
  const loadFromManifest = () => {
    const p = pending.current;
    pending.current = null;
    setForm(p && p.subject === subject && p.exam === exam ? p.form : formFrom(current));
    setBaseRev(curRev); setPreview(null); setResult(null);
  };
  // 과목 · 시험을 바꾸거나 매니페스트가 처음 도착하면 저장된 범위를 불러온다 (편집 중에는 자동으로 덮지 않음)
  useEffect(loadFromManifest, [subject, exam, !!m]);

  if (!m) return <Spinner />;
  if (!subjects.length) return <div class="banner info">과목이 없습니다.</div>;
  const go = (sub: string, ex: Exam) => navigate('/admin/scope' + qs({ subject: sub, exam: ex }), true);
  const manifestUnits = [...new Set(m.sets.filter((s) => s.subject === subject && s.exam === exam && s.unit).map((s) => s.unit))];
  const allUnits = [...new Set([...manifestUnits, ...form.units, ...form.excludedUnits])].sort(unitSort);
  const set = (v: Partial<ScopeForm>) => { setForm({ ...form, ...v }); setPreview(null); };
  const chapterUnits = allUnits.filter(isChapterUnit);
  const otherUnits = allUnits.filter((u) => !isChapterUnit(u));
  const excluded = form.excludedUnits;
  const unclassified = otherUnits.filter((u) => !form.units.includes(u) && !excluded.includes(u));
  const unitSets = (u: string) => m.sets.filter((s) => s.subject === subject && s.exam === exam && s.unit === u);
  const classify = (u: string, include: boolean) => {
    set({
      units: include ? [...new Set([...form.units, u])].sort(unitSort) : form.units.filter((x) => x !== u),
      excludedUnits: include ? excluded.filter((x) => x !== u) : [...new Set([...excluded, u])].sort(unitSort),
    });
  };
  const toggleUnit = (u: string) => set({ units: form.units.includes(u) ? form.units.filter((x) => x !== u) : [...form.units, u].sort(unitSort) });
  const addUnit = () => { const u = newUnit.trim(); if (u && !form.units.includes(u)) set({ units: [...form.units, u].sort(unitSort), excludedUnits: form.excludedUnits.filter((x) => x !== u) }); setNewUnit(''); };

  const fillFromJson = () => {
    const r = parseScopeJson(jsonText, subjects);
    if ('errors' in r) { setJsonErrors(r.errors); return; }
    setJsonErrors([]);
    const f = formFrom(r.scope);
    const sub = r.subject ?? subject, ex = r.exam ?? exam;
    if (sub !== subject || ex !== exam) { pending.current = { subject: sub, exam: ex, form: f }; go(sub, ex); }
    else set(f);
    toast(`입력란을 채웠습니다 (${sub} · ${ex}). 미리보기 · 저장은 직접 누르세요.`, 'ok');
  };

  const runPreview = async () => {
    setBusy('preview');
    try { setPreview(await api.admin.scopePreview({ subject, exam, scope: inputFrom(form) })); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(''); }
  };
  const save = async () => {
    if (unclassified.length && !confirm(`분류하지 않은 장 외 단원이 있습니다:\n${unclassified.map((u) => `· ${u} (${unitSets(u).reduce((n, s) => n + s.questionCount, 0)}문항)`).join('\n')}\n\n이 단원의 세트는 전부 범위 밖 의심으로 표시됩니다. 그래도 저장할까요?`)) return;
    setBusy('save'); setResult(null);
    try {
      const res = await api.admin.saveScope({ subject, exam, scope: inputFrom(form), baseRev });
      setResult(res);
      if (res.ok) { toast('범위를 저장했습니다.', 'ok'); if (res.rev != null) setBaseRev(res.rev); void loadManifest(true); }
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setResult({ ok: false, conflict: true, error: '다른 사람이 먼저 범위를 수정했습니다. 새로고침해서 최신 범위를 확인한 뒤 다시 편집하세요.' });
      else setResult({ ok: false, error: (e as Error).message });
    } finally { setBusy(''); }
  };
  const stale = curRev > baseRev;   // 저장 직후 매니페스트가 늦게 오는 동안(curRev < baseRev)은 경고 안 함

  return (
    <>
      <div class="btn-row" style={{ marginBottom: 10 }}>
        <select class="input" style={{ width: 'auto' }} value={subject} onChange={(e) => go((e.target as HTMLSelectElement).value, exam)}>
          {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {EXAMS.map((ex) => <button key={ex} class={'mini' + (exam === ex ? ' on' : '')} onClick={() => go(subject, ex)}>{ex}</button>)}
        <span class="muted">{current ? `현재 rev ${current.rev}${current.updatedAt ? ' · ' + current.updatedAt : ''}` : '저장된 범위 없음'}</span>
      </div>
      {stale && (
        <div class="banner warn">서버의 범위가 rev {curRev}(으)로 바뀌었습니다 (편집 기준 rev {baseRev}).{' '}
          <button class="mini" onClick={loadFromManifest}>최신 범위 불러오기 (편집 내용 버림)</button>
        </div>
      )}
      <details class="panel" style={{ marginBottom: 10 }}>
        <summary class="scope-head"><span>JSON 붙여넣기</span><span class="m">펼치기</span></summary>
        <p class="muted" style={{ fontSize: 12, margin: '6px 0' }}>scope-feedback apply 가 출력한 범위 JSON (units · excludedUnits · include · exclude · avoid · pitfalls · trend · difficultyMix · note) 또는 {'{subject, exam, scope}'} 형태. rev · updatedAt 은 무시합니다. 입력란만 채우고 저장하지 않습니다.</p>
        <textarea class="input" style={{ minHeight: 120, fontFamily: 'monospace', fontSize: 12 }} value={jsonText}
          onInput={(e) => { setJsonText((e.target as HTMLTextAreaElement).value); setJsonErrors([]); }} placeholder='{"units":["8장"],"include":[],"exclude":[]}' />
        {jsonErrors.length > 0 && <ul class="err-text" style={{ margin: '6px 0 0 18px', fontSize: 13 }}>{jsonErrors.map((x, i) => <li key={i}>{x}</li>)}</ul>}
        <div class="btn-row" style={{ marginTop: 6 }}><button class="btn sm" disabled={!jsonText.trim()} onClick={fillFromJson}>입력란에 채우기</button></div>
      </details>
      <div class="panel">
        <div class="field"><span>장 단원 (META.unit 과 정확히 일치 · 단원을 하나도 고르지 않으면 단원 판정 안 함)</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
            {chapterUnits.map((u) => (
              <label key={u} style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.units.includes(u)} onChange={() => toggleUnit(u)} />{u}
                {!manifestUnits.includes(u) && <span class="muted">(세트 없음)</span>}
              </label>
            ))}
            {!chapterUnits.length && <span class="muted">이 시험에는 장 단원 세트가 없습니다.</span>}
          </div>
        </div>
        <div class="field"><span>장 외 단원 — 수동 분류 {unclassified.length > 0 && <Pill tone="warn">미분류 {unclassified.length}</Pill>}</span>
          <p class="muted" style={{ fontSize: 12, margin: '2px 0 6px' }}>모의고사 · 기출 · 시험 대비처럼 장이 아닌 단원은 자동으로 판단하지 않습니다. 단원마다 포함 / 제외를 직접 고르세요. 포함하면 범위 단원에 들어가고, 제외하거나 고르지 않으면 그 단원의 세트는 전부 범위 밖 의심이 됩니다.</p>
          {!otherUnits.length && <span class="muted">장 외 단원이 없습니다.</span>}
          {otherUnits.map((u) => {
            const inc = form.units.includes(u), exc = !inc && excluded.includes(u), sets = unitSets(u);
            return (
              <div key={u} style={{ padding: '6px 8px', marginBottom: 4, borderRadius: 6, border: '1px solid ' + (inc || exc ? '#e2e8f0' : '#fde68a'), background: inc || exc ? undefined : '#fffbeb' }}>
                <div class="btn-row" style={{ gap: 12 }}>
                  <b style={{ fontSize: 13 }}>{u}</b>
                  {!inc && !exc && <Pill tone="warn">미분류</Pill>}
                  <label style={{ fontSize: 13, cursor: 'pointer' }}><input type="radio" name={'unit-' + u} checked={inc} onChange={() => classify(u, true)} /> 포함</label>
                  <label style={{ fontSize: 13, cursor: 'pointer' }}><input type="radio" name={'unit-' + u} checked={exc} onChange={() => classify(u, false)} /> 제외</label>
                  {!manifestUnits.includes(u) && <span class="muted">(세트 없음)</span>}
                </div>
                {sets.length > 0 && (
                  <div class="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    {sets.map((st) => `${st.title} (${st.questionCount}문항)`).join(' · ')}
                  </div>
                )}
              </div>
            );
          })}
          <div class="btn-row" style={{ marginTop: 6 }}>
            <input class="input" style={{ width: 160, padding: '4px 8px' }} placeholder="단원 직접 추가" value={newUnit}
              onInput={(e) => setNewUnit((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') addUnit(); }} />
            <button class="mini" onClick={addUnit} disabled={!newUnit.trim()}>추가</button>
          </div>
        </div>
        <label class="field"><span>포함 (한 줄에 하나 · 표시용)</span>
          <textarea class="input" value={form.include} onInput={(e) => set({ include: (e.target as HTMLTextAreaElement).value })} placeholder="8장 가상 메모리: 페이지 교체까지" /></label>
        <label class="field"><span>제외 키워드 (한 줄에 하나 · 분류 · 주제 · 문제에 들어 있으면 범위 밖 의심)</span>
          <textarea class="input" value={form.exclude} onInput={(e) => set({ exclude: (e.target as HTMLTextAreaElement).value })} placeholder="세그멘테이션 하드웨어" /></label>
        <label class="field"><span>내지 말 것 — 이 시험 추가 · 예외 (한 줄에 하나 · 출제 규칙 md 에만 쓰임, 판정 안 함)</span>
          <textarea class="input" value={form.avoid} onInput={(e) => set({ avoid: (e.target as HTMLTextAreaElement).value })} placeholder="리눅스 명령어 옵션 암기 — 실습 시간에만 다룸" /></label>
        <label class="field"><span>자주 지적된 실수 — 이 시험 (한 줄에 하나 · quality-feedback 승인 문장 · 출제 규칙 md 에만 쓰임)</span>
          <textarea class="input" value={form.pitfalls} onInput={(e) => set({ pitfalls: (e.target as HTMLTextAreaElement).value })} placeholder="계산 문제는 단위와 반올림 자리를 질문에 적는다" /></label>
        <label class="field"><span>출제 경향</span>
          <input class="input" value={form.trend} onInput={(e) => set({ trend: (e.target as HTMLInputElement).value })} placeholder="EAT · 페이지 교체 계산 비중 큼" /></label>
        <div class="field"><span>난이도 비율 (기본 3 : 5 : 2)</span>
          <div class="btn-row">
            {DIFFICULTIES.map((d) => (
              <label key={d} class="muted">{d} <input class="input" type="number" min={0} style={{ width: 64, display: 'inline-block', padding: '4px 8px' }} value={form.mix[d]}
                onInput={(e) => set({ mix: { ...form.mix, [d]: Math.max(0, +(e.target as HTMLInputElement).value || 0) } })} /></label>
            ))}
          </div>
        </div>
        <label class="field"><span>메모</span>
          <input class="input" value={form.note} onInput={(e) => set({ note: (e.target as HTMLInputElement).value })} placeholder="11/18 공지 기준" /></label>
        <div class="btn-row">
          <button class="btn ghost" disabled={!!busy} onClick={runPreview}>{busy === 'preview' ? '계산 중…' : '미리보기 (범위 밖 의심 계산)'}</button>
          <button class="btn" disabled={!!busy} onClick={save}>{busy === 'save' ? '저장 중 (커밋 · push)…' : `저장 (커밋 · push → rev ${baseRev + 1})`}</button>
        </div>
      </div>
      {result && (
        <div class={'banner ' + (result.ok ? 'info' : 'err')} style={{ marginTop: 12 }}>
          {result.ok
            ? `저장했습니다${result.rev != null ? ` (rev ${result.rev})` : ''}${result.commitSha ? ` · 커밋 ${result.commitSha.slice(0, 10)}` : ''}${result.suspectCount != null ? ` · 범위 밖 의심 ${result.suspectCount}문항` : ''}.`
            : `실패: ${result.error || '알 수 없는 오류'}`}
          {result.conflict && <> <button class="mini" onClick={() => { void loadManifest(true); }}>새로고침</button></>}
          {result.hookOutput && <pre class="out" style={{ marginTop: 8 }}>{result.hookOutput}</pre>}
        </div>
      )}
      {preview && (
        <div class="panel" style={{ marginTop: 12 }}>
          <h3>미리보기: 범위 밖 의심 {preview.suspectCount}문항</h3>
          {!preview.sets.length && <p class="muted">의심 문항이 없습니다.</p>}
          {preview.sets.map((st) => (
            <div key={st.path} style={{ marginTop: 10 }}>
              <div><b>{st.title}</b> <span class="muted">{st.path} · {st.suspects.length}문항</span></div>
              <ul class="msg-list">
                {st.suspects.map((x) => <li key={x.itemId} class="warn">{x.question} <span class="muted">— {x.reasons.join(', ')}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ── 전역 출제 규칙 (출제규칙.json · 모든 과목 · 시험의 "내지 말 것") ──
function RulesEditor() {
  const r = useAsync(() => api.admin.rules(), []);
  const [avoid, setAvoid] = useState(''), [pitfalls, setPitfalls] = useState(''), [note, setNote] = useState('');
  const [baseRev, setBaseRev] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<(RulesSaveResult & { conflict?: boolean }) | null>(null);
  const fill = () => { if (r.data) { setAvoid(r.data.avoid.join('\n')); setPitfalls((r.data.pitfalls ?? []).join('\n')); setNote(r.data.note ?? ''); setBaseRev(r.data.rev); setResult(null); } };
  useEffect(fill, [r.data]);
  const save = async () => {
    setBusy(true); setResult(null);
    try {
      const res = await api.admin.saveRules({ rules: { avoid: lines(avoid), ...(lines(pitfalls).length ? { pitfalls: lines(pitfalls) } : {}), ...(note.trim() ? { note: note.trim() } : {}) }, baseRev });
      setResult(res);
      if (res.ok) { toast('출제 규칙을 저장했습니다.', 'ok'); if (res.rev != null) setBaseRev(res.rev); }
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setResult({ ok: false, conflict: true, error: '다른 곳에서 출제 규칙이 바뀌었습니다. 다시 불러온 뒤 편집하세요.' });
      else setResult({ ok: false, error: (e as Error).message });
    } finally { setBusy(false); }
  };
  return (
    <details class="panel" style={{ marginBottom: 10 }}>
      <summary class="scope-head" style={{ justifyContent: 'flex-start' }}>전역 출제 규칙 — 내지 말 것 · 자주 지적된 실수 <span class="m">{r.data ? (r.data.rev ? `(rev ${r.data.rev}${r.data.updatedAt ? ' · ' + r.data.updatedAt : ''})` : '(없음)') : ''}</span></summary>
      {r.error && <ErrorBox error={r.error} onRetry={r.reload} />}
      {r.data && <>
        <p class="muted" style={{ fontSize: 12, margin: '6px 0' }}>모든 과목 · 시험에 적용되는 "이런 문제는 내지 말 것" 목록. "출제 규칙 받기" md 에 들어가고, 업로드의 meta.rulesRev 가 지금 rev 보다 낮으면 경고합니다. 시험별 추가 · 예외는 아래 범위 편집의 "내지 말 것" 칸에 적으세요.</p>
        <label class="field"><span>내지 말 것 (한 줄에 하나 · "유형 — 설명 · 예" 형식 권장)</span>
          <textarea class="input" style={{ minHeight: 120 }} value={avoid} onInput={(e) => setAvoid((e.target as HTMLTextAreaElement).value)} placeholder="단축키 · 메뉴 위치 등 도구 조작법 — 예: VS Code 단축키" /></label>
        <label class="field"><span>자주 지적된 실수 (한 줄에 하나 · 신고 · 반려에서 반복된 작성 실수, quality-feedback 이 후보를 만듦)</span>
          <textarea class="input" style={{ minHeight: 90 }} value={pitfalls} onInput={(e) => setPitfalls((e.target as HTMLTextAreaElement).value)} placeholder="오답 보기는 정답과 같은 범주로 — 예: 프로토콜 이름을 묻는데 장비 이름을 섞지 않기" /></label>
        <label class="field"><span>메모 (md 의 "내지 말 것" 끝에 붙음)</span>
          <input class="input" value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
        <div class="btn-row">
          <button class="btn" disabled={busy} onClick={save}>{busy ? '저장 중 (커밋 · push)…' : `저장 (커밋 · push → rev ${baseRev + 1})`}</button>
          <button class="btn ghost" disabled={busy} onClick={r.reload}>다시 불러오기</button>
        </div>
        {result && (
          <div class={'banner ' + (result.ok ? 'info' : 'err')} style={{ marginTop: 12 }}>
            {result.ok ? `저장했습니다${result.rev != null ? ` (rev ${result.rev})` : ''}${result.commitSha ? ` · 커밋 ${result.commitSha.slice(0, 10)}` : ''}.` : `실패: ${result.error || '알 수 없는 오류'}`}
            {result.hookOutput && <pre class="out" style={{ marginTop: 8 }}>{result.hookOutput}</pre>}
          </div>
        )}
      </>}
    </details>
  );
}

function Invites() {
  const r = useAsync(() => api.admin.invites(), []);
  const [days, setDays] = useState(7); const [uses, setUses] = useState(20);
  const [made, setMade] = useState<string | null>(null);
  const create = async () => {
    try { const inv = await api.admin.createInvite(days, uses); setMade(inv.url ? absUrl(inv.url) : null); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const revoke = async (id: number) => { if (!confirm('이 초대 링크를 폐기할까요?')) return; try { await api.admin.revokeInvite(id); r.reload(); } catch (e) { toast((e as Error).message, 'err'); } };
  return (
    <>
      <div class="panel">
        <h3>새 초대 링크</h3>
        <div class="btn-row">
          <label class="muted">만료 <input class="input" type="number" min={1} style={{ width: 70, display: 'inline-block', padding: '4px 8px' }} value={days} onInput={(e) => setDays(+(e.target as HTMLInputElement).value || 1)} />일</label>
          <label class="muted">최대 <input class="input" type="number" min={1} style={{ width: 70, display: 'inline-block', padding: '4px 8px' }} value={uses} onInput={(e) => setUses(+(e.target as HTMLInputElement).value || 1)} />명</label>
          <button class="btn" onClick={create}>만들기</button>
        </div>
        {made && <div class="banner info" style={{ marginTop: 10 }}>링크(지금만 볼 수 있음): <code>{made}</code> <button class="mini" onClick={async () => toast((await copyText(made)) ? '복사했습니다.' : '복사하지 못했습니다.', 'info')}>복사</button></div>}
      </div>
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : (
        <div class="table-wrap"><table class="table">
          <thead><tr><th>#</th><th>만든 시각</th><th>만료</th><th>사용</th><th>상태</th><th /></tr></thead>
          <tbody>{(r.data || []).map((i) => {
            const expired = i.expiresAt < Date.now();
            return <tr key={i.id}><td>{i.id}</td><td>{fmtDate(i.createdAt)}</td><td>{fmtDate(i.expiresAt)}</td><td>{i.usedCount} / {i.maxUses}</td>
              <td>{i.revoked ? <Pill>폐기</Pill> : expired ? <Pill>만료</Pill> : i.usedCount >= i.maxUses ? <Pill>소진</Pill> : <Pill tone="ok">사용 가능</Pill>}</td>
              <td>{!i.revoked && !expired && <button class="btn sm ghost" onClick={() => revoke(i.id)}>폐기</button>}</td></tr>;
          })}</tbody>
        </table></div>
      )}
    </>
  );
}

function Users() {
  const r = useAsync(() => api.admin.users(), []);
  const [link, setLink] = useState<{ user: string; url: string } | null>(null);
  const setStatus = async (id: number, status: 'active' | 'suspended') => { try { await api.admin.setUserStatus(id, status); r.reload(); } catch (e) { toast((e as Error).message, 'err'); } };
  const promote = async (id: number, nickname: string) => {
    if (!confirm(`${nickname} 님을 관리자로 임명할까요? 관리자는 업로드 승인 · 범위 · 규칙 편집 · 사용자 관리를 할 수 있고, 되돌리는 기능은 없습니다.`)) return;
    try { await api.admin.promoteAdmin(id); toast(`${nickname} 님을 관리자로 임명했습니다.`, 'info'); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const isSuper = !!me.value?.superAdmin;
  const remove = async (id: number, username: string, nickname: string) => {
    const typed = prompt(`${nickname}(${username}) 계정을 지웁니다. 되돌릴 수 없습니다.\n\n풀이 기록 · 복습 카드 등 개인 기록은 모두 지워지고, 댓글 · 신고 · 업로드 기록은 '삭제된 사용자'로 남습니다.\n확인하려면 아이디(${username})를 입력하세요.`)?.trim();
    if (typed == null || typed === '') return;
    if (typed !== username) { toast('아이디가 맞지 않아 지우지 않았습니다.', 'err'); return; }
    try { await api.admin.deleteUser(id, typed); toast(`${nickname} 계정을 지웠습니다.`, 'info'); r.reload(); void loadManifest(true); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const rename = async (id: number, nickname: string) => {
    const n = prompt(`${nickname} 님의 새 닉네임 (2~16자)`, nickname)?.trim();
    if (!n || n === nickname) return;
    try {
      await api.admin.setNickname(id, n);
      if (me.value?.id === id) me.value = { ...me.value, nickname: n };
      toast(`닉네임을 ${n}(으)로 바꿨습니다.`, 'ok'); r.reload(); void loadManifest(true);
    } catch (e) { toast((e as Error).message, 'err'); }
  };
  const reset = async (id: number, user: string) => { try { const x = await api.admin.resetLink(id); setLink({ user, url: absUrl(x.url) }); } catch (e) { toast((e as Error).message, 'err'); } };
  return (
    <>
      {link && <div class="banner info">{link.user} 재설정 링크(1회용, 24시간): <code>{link.url}</code> <button class="mini" onClick={async () => toast((await copyText(link.url)) ? '복사했습니다.' : '복사하지 못했습니다.', 'info')}>복사</button></div>}
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : (
        <div class="table-wrap"><table class="table">
          <thead><tr><th>아이디</th><th>닉네임</th><th>권한</th><th>상태</th><th>가입</th><th /></tr></thead>
          <tbody>{(r.data || []).map((u) => (
            <tr key={u.id}><td>{u.username}</td><td>{u.nickname}</td><td>{u.superAdmin ? <Pill tone="blue">최고 관리자</Pill> : u.role === 'admin' ? <Pill tone="blue">관리자</Pill> : '회원'}</td>
              <td>{u.status === 'active' ? <Pill tone="ok">활성</Pill> : <Pill tone="err">정지</Pill>}</td><td>{fmtDate(u.createdAt)}</td>
              <td class="btn-row">
                {isSuper && !u.superAdmin && (u.status === 'active'
                  ? <button class="btn sm ghost" onClick={() => setStatus(u.id, 'suspended')}>정지</button>
                  : <button class="btn sm ghost" onClick={() => setStatus(u.id, 'active')}>해제</button>)}
                {isSuper && !u.superAdmin && u.status === 'suspended' && <button class="btn sm red" onClick={() => remove(u.id, u.username, u.nickname)}>삭제</button>}
                {isSuper && <button class="btn sm ghost" onClick={() => rename(u.id, u.nickname)}>닉네임 변경</button>}
                {isSuper && u.role !== 'admin' && u.status === 'active' && <button class="btn sm ghost" onClick={() => promote(u.id, u.nickname)}>관리자로 임명</button>}
                <button class="btn sm ghost" onClick={() => reset(u.id, u.username)}>재설정 링크</button>
              </td></tr>))}</tbody>
        </table></div>
      )}
    </>
  );
}

function Content() {
  const r = useAsync(() => api.admin.contentStatus(), []);
  const [busy, setBusy] = useState(false);
  const reload = async () => {
    setBusy(true);
    try { await api.admin.reload(); toast('콘텐츠를 새로 읽었습니다.', 'ok'); r.reload(); void loadManifest(true); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  const s = r.data;
  return (
    <>
      <button class="btn" disabled={busy} onClick={reload}>콘텐츠 새로고침 (git pull)</button>
      <p class="muted" style={{ margin: '6px 0 14px' }}>보통은 GitHub webhook 으로 자동 반영됩니다. webhook 이 실패했을 때 쓰세요.</p>
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : s && (
        <div class="panel">
          <div>현재 커밋 <code>{s.head}</code></div>
          <div>contentVersion <code>{s.contentVersion}</code></div>
          <div style={{ marginTop: 6 }}>마지막 webhook: {s.lastWebhook ? `${fmtDate(s.lastWebhook.at)} · ${s.lastWebhook.result} (${s.lastWebhook.delivery})` : '없음'}</div>
          {s.pullWarning && <div class="banner err" style={{ marginTop: 10 }}>pull 실패 ({fmtDate(s.pullWarning.at)})<pre class="out" style={{ marginTop: 6 }}>{s.pullWarning.output}</pre></div>}
          {s.loadErrors.length > 0 && <div class="banner warn" style={{ marginTop: 10 }}>읽지 못한 파일 {s.loadErrors.length}개<ul class="msg-list">{s.loadErrors.map((e) => <li key={e.path} class="warn">{e.path} — {e.error}</li>)}</ul></div>}
        </div>
      )}
    </>
  );
}
