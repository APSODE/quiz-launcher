// 검수 대기: 대기 중인 업로드 세트를 미리 풀어 보고 승인 · 반려 투표 (설계 8.3)
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ItemFlag, ReportType, ReviewFileView, SetDetail, UploadVoteTally } from '@quiz/core';
import { REPORT_TYPES, REPORT_TYPE_HELP } from '@quiz/core';
import { api } from '../api.ts';
import { loadManifest, me, toast } from '../state.ts';
import { navigate } from '../lib/router.ts';
import { fmtDate } from '../lib/util.ts';
import { Page, Spinner, ErrorBox, useAsync, Pill } from '../components/common.tsx';
import { Player } from '../components/Player.tsx';
import { CheckResultView } from './Social.tsx';
import { FlagList, clearFlags, flagKey, loadFlags, saveFlags, topType } from '../components/Flags.tsx';

// 공통 항목. '지엽적이지 않은가'의 구체 목록은 출제규칙.json avoid(전역) · 시험 범위 avoid 에서 온다(카드마다)
const CHECKLIST = [
  '정답 · 해설이 정확한가',
  '시험 범위 안인가',
  '지엽적이지 않은가 (아래 "내지 말 것")',
  '기존 문제와 중복이 아닌가',
  '질문이 답을 알려 주지 않는가',
];
const FALLBACK_AVOID = ['단축키 · 메뉴 위치', '과제 전용 명령어', '참고자료', '제출 · 감점 조건', '운영 정보'];

/** 찬성 · 반대 / 투표권자(과반 기준) */
export function VoteProgress({ v }: { v: UploadVoteTally }) {
  const need = v.voters ? Math.floor(v.voters / 2) + 1 : 0;
  return (
    <span class="btn-row" style={{ display: 'inline-flex', gap: 6 }}>
      <Pill tone="ok">찬성 {v.approve}</Pill><Pill tone="err">반대 {v.reject}</Pill>
      <span class="muted">{v.voters == null ? '투표 도입 전 제출' : v.voters === 0 ? '투표권자 0명 → 관리자 판단' : `투표권자 ${v.voters}명 · 과반 ${need}표`}</span>
      {v.decidedBy && <span class="muted">결정: {v.decidedBy}</span>}
      {v.needsAdmin && <Pill tone="off">판단 필요</Pill>}
    </span>
  );
}

export function ReviewPage() {
  const r = useAsync(() => api.reviews(), []);
  const [preview, setPreview] = useState<{ d: SetDetail; f: ReviewFileView } | null>(null);
  const [rejectFor, setRejectFor] = useState<number | null>(null);   // 결과 화면에서 '반려하기' 누른 파일 → 카드의 반려 칸을 열어 둔다
  const globalAvoid = r.data?.[0]?.avoid.global ?? [];
  if (preview) {
    const { d, f } = preview;
    return <Player key={d.path} title={'[검수 중] ' + d.title} subtitle={`${d.subject} · 찬성 ${f.vote.approve} · 반대 ${f.vote.reject}`} items={d.items.map((it) => ({ ...it, setPath: d.path }))} session={null} backLabel="검수 목록으로" onBack={() => setPreview(null)}
      flagging={!f.mine ? { storageKey: flagKey(f.id), rejectLabel: '이 표시로 반려 투표하러 가기', onReject: () => { setRejectFor(f.id); setPreview(null); } }
        // 내 세트는 투표를 못 하지만 관리자면 표시해 두고 승인 메뉴에서 반려(표시는 같은 키로 이 브라우저에 남음)
        : me.value?.role === 'admin' ? { storageKey: flagKey(f.id), rejectLabel: '관리자 승인에서 반려하러 가기', onReject: () => navigate('/admin/uploads') }
        : undefined} />;
  }
  const open = async (f: ReviewFileView) => { try { setPreview({ d: await api.reviewPreview(f.uploadId, f.id), f }); } catch (e) { toast((e as Error).message, 'err'); } };
  return (
    <Page title="검수 대기" lead="올라온 세트를 풀어 보고 승인 · 반려에 투표하세요. 검수 중 풀이는 기록 · 난이도 통계에 들어가지 않습니다.">
      <div class="deskcols">
        <div>
          {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <div class="banner">검수 대기 중인 세트가 없습니다.</div> : <>
            <div class="sec">대기 중<span class="m">{r.data.length}</span></div>
            <div class="cardcols">
              {r.data.map((f) => <ReviewCard key={f.id} f={f} startReject={rejectFor === f.id} onOpen={() => { setRejectFor(null); void open(f); }} onDone={() => { setRejectFor(null); r.reload(); }} />)}
            </div>
          </>}
        </div>
        <aside>
          <div class="panel">
            <div class="sec" style={{ paddingTop: 0 }}>결정 방식</div>
            <ul class="note" style={{ lineHeight: 1.7, paddingLeft: 18, margin: 0 }}>
              <li>업로드 때 최근 14일 활동자(올린 사람 제외)의 과반이 승인하면 반영, 과반이 반려하면 반려</li>
              <li>관리자는 언제든 직접 승인 · 반려할 수 있음</li>
              <li>7일 안에 결정되지 않으면 관리자가 판단</li>
            </ul>
          </div>
          <div class="panel">
            <div class="sec" style={{ paddingTop: 0 }}>검수 체크리스트</div>
            <ul class="note" style={{ lineHeight: 1.7, paddingLeft: 18, margin: 0 }}>{CHECKLIST.map((x) => <li key={x}>{x}</li>)}</ul>
            <div class="muted" style={{ marginTop: 8 }}><b>내지 말 것 (출제 규칙)</b></div>
            <ul class="note" style={{ lineHeight: 1.7, paddingLeft: 18, margin: 0 }}>{(globalAvoid.length ? globalAvoid : FALLBACK_AVOID).map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </aside>
      </div>
    </Page>
  );
}

function ReviewCard({ f, startReject, onOpen, onDone }: { f: ReviewFileView; startReject: boolean; onOpen: () => void; onDone: () => void }) {
  // 표시 목록: 이 브라우저에 남은 것(풀어 보기에서 표시) → 없으면 내가 전에 낸 반려 표의 것
  const [flags, setFlags] = useState<ItemFlag[]>(() => { const l = loadFlags(flagKey(f.id)); return l.length ? l : f.myVote?.flags ?? []; });
  const [rejecting, setRejecting] = useState(startReject);
  const [type, setType] = useState<ReportType>(topType(flags) ?? f.myVote?.reasonType ?? '정답 오류');
  const [text, setText] = useState(f.myVote?.reason ?? '');
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (startReject) boxRef.current?.scrollIntoView({ block: 'center' }); }, [startReject]);
  const removeFlag = (id: string) => { const n = flags.filter((x) => x.itemId !== id); setFlags(n); saveFlags(flagKey(f.id), n); };
  const editFlag = (id: string, t: ReportType, note: string) => { const n = flags.map((x) => x.itemId === id ? { ...x, type: t, note } : x); setFlags(n); saveFlags(flagKey(f.id), n); };
  const send = async (approve: boolean) => {
    if (approve && flags.length && !confirm(`부적절 표시한 문제가 ${flags.length}개 있어요. 그래도 승인할까요?`)) return;
    setBusy(true);
    try {
      const res = await api.vote(f.uploadId, f.id, approve ? { approve } : { approve, reasonType: type, reason: text.trim(), flags });
      clearFlags(flagKey(f.id));
      if (res.decided === 'approved') { toast('과반 승인으로 반영되었습니다.', 'ok'); void loadManifest(true); }
      else if (res.decided === 'rejected') toast('과반 반려로 반려되었습니다.', 'ok');
      else if (res.error) toast('과반 승인이지만 반영 실패: ' + res.error, 'err');
      else toast('투표했습니다.', 'ok');
      setRejecting(false); onDone();
    } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  return (
    <CheckResultView r={f}>
      <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 12 }}>
        <div class="btn-row">
          <span class="muted">{f.uploader.nickname} · <span class="m">{fmtDate(f.createdAt)}</span></span>
          <VoteProgress v={f.vote} />
        </div>
        {f.avoid.exam.length > 0 && <div class="muted" style={{ marginTop: 4 }}>이 시험에서 내지 말 것: {f.avoid.exam.join(' · ')}</div>}
        {f.reasons.length > 0 && <ul class="msg-list">{f.reasons.map((x, i) => <li key={i} class="warn"><b>{x.type}</b> {x.body}{x.flags.length > 0 && <FlagList flags={x.flags} />}</li>)}</ul>}
        <div class="btn-row" style={{ marginTop: 6 }}>
          <button class="btn sm" onClick={onOpen}>풀어 보기</button>
          {f.mine ? <span class="muted">내가 올린 세트는 투표할 수 없습니다.</span> : <>
            <button class={'btn sm ' + (f.myVote?.approve === true ? 'green' : 'ghost')} disabled={busy} onClick={() => send(true)}>{f.myVote?.approve === true ? '✓ 승인' : '승인'}</button>
            <button class={'btn sm ' + (f.myVote?.approve === false ? 'red' : 'ghost')} disabled={busy} onClick={() => setRejecting(!rejecting)}>{f.myVote?.approve === false ? '✕ 반려' : '반려…'}</button>
            {f.myVote && <span class="muted">내 표: {f.myVote.approve ? '승인' : `반려 (${f.myVote.reasonType})`} · 바꿀 수 있음</span>}
          </>}
        </div>
        {!rejecting && flags.length > 0 && !f.mine && <div class="muted" style={{ marginTop: 6 }}>부적절 표시 {flags.length}문제 — 반려할 때 함께 보냅니다.</div>}
        {rejecting && (
          <div ref={boxRef} style={{ marginTop: 12 }}>
            {flags.length > 0 && <div class="panel flag-summary" style={{ marginBottom: 10 }}>
              <div class="muted"><b>부적절 표시 {flags.length}문제</b> (함께 보냄)</div>
              <FlagList flags={flags} onRemove={removeFlag} onEdit={editFlag} />
            </div>}
            <div class="muted" style={{ marginBottom: 6 }}>대표 사유{flags.length ? ' (표시에서 가장 많은 유형으로 골라 둠)' : ''}</div>
            <div class="tabs" style={{ marginBottom: 10 }}>
              {REPORT_TYPES.map((t) => <button key={t} class={t === type ? 'on' : ''} onClick={() => setType(t)}>{t}</button>)}
            </div>
            {REPORT_TYPE_HELP[type] && <p class="muted" style={{ fontSize: 12, margin: '0 0 8px' }}>{REPORT_TYPE_HELP[type]}</p>}
            <textarea class="input" maxLength={500} placeholder={flags.length ? '전체 의견 (선택, 500자)' : '설명 (선택, 500자)'} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
            <div class="btn-row" style={{ marginTop: 6 }}>
              <button class="btn sm red" disabled={busy} onClick={() => send(false)}>{f.myVote?.approve === false ? '고친 내용으로 다시 투표' : '반려에 투표'}</button>
              <button class="btn sm ghost" onClick={() => setRejecting(false)}>취소</button>
            </div>
          </div>
        )}
      </div>
    </CheckResultView>
  );
}
