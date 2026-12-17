// 리더보드 · 업로드 · 내 제출 · 내 신고
import { useState } from 'preact/hooks';
import type { FileCheckResult, UploadView, CheckMessage } from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { FlagList } from '../components/Flags.tsx';
import { manifest, me, toast } from '../state.ts';
import { fmtDate } from '../lib/util.ts';
import { Page, Spinner, ErrorBox, useAsync, Pill } from '../components/common.tsx';
import { RulesDownload } from '../components/RulesDownload.tsx';
import { VoteProgress } from './Review.tsx';
import { MyPluginUploads, UploadTabs } from './PluginUpload.tsx';

export function LeaderboardPage() {
  const r = useAsync(() => api.leaderboard(), []);
  const [sort, setSort] = useState<'solved' | 'accuracy'>('solved');
  const rows = [...(r.data || [])].sort((a, b) => sort === 'solved'
    ? b.solved - a.solved || b.accuracy - a.accuracy
    : b.accuracy - a.accuracy || b.solved - a.solved);
  return (
    <Page title="리더보드" lead="세트를 끝까지 푼 기록(복습 포함)만 셉니다. 푼 문제 수 = 서로 다른 문항 수, 정답률 = 맞힌 횟수 / 전체 풀이 횟수.">
      <div class="tabs" style={{ marginTop: 4 }}>
        <button class={sort === 'solved' ? 'on' : ''} onClick={() => setSort('solved')}>푼 문제 수</button>
        <button class={sort === 'accuracy' ? 'on' : ''} onClick={() => setSort('accuracy')}>정답률</button>
      </div>
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !rows.length ? <div class="banner">아직 기록이 없습니다.</div> : (
        <div class="table-wrap"><table class="table">
          <thead><tr><th class="n" style={{ width: 56 }}>순위</th><th>닉네임</th><th class="n">푼 문제</th><th class="n">정답률</th><th class="n">풀이</th></tr></thead>
          <tbody>{rows.map((x, i) => (
            <tr key={x.nickname} class={x.nickname === me.value?.nickname ? 'me' : ''}>
              <td class="n" style={{ fontWeight: i < 3 ? 600 : 500 }}>{String(i + 1).padStart(2, '0')}</td><td><b>{x.nickname}</b></td><td class="n">{x.solved}</td>
              <td class="n">{(x.accuracy * 100).toFixed(1)}% <span class="muted">({x.correct}/{x.attempts})</span></td><td class="n">{x.attempts}</td>
            </tr>))}</tbody>
        </table></div>
      )}
    </Page>
  );
}

export function Messages({ list }: { list: CheckMessage[] }) {
  if (!list.length) return null;
  return <ul class="msg-list">{list.map((m, i) => <li key={i} class={m.level}><b>{m.level === 'error' ? '오류' : '경고'} · {m.where}</b> {m.message}</li>)}</ul>;
}
/** 교체 업로드: 원본 세트와 비교 (그대로 · 바뀜 · 새로 · 빠짐) */
function ReplaceDiffView({ d }: { d: NonNullable<FileCheckResult['replace']> }) {
  const label = { changed: '바뀜', added: '새로', removed: '빠짐' } as const;
  return (
    <details style={{ marginTop: 6 }}>
      <summary class="m">기존 세트 교체: <span class="path">{d.path}</span> — 그대로 {d.kept} · 바뀜 {d.changed} · 새로 {d.added} · 빠짐 {d.removed}</summary>
      {d.changes.length > 0 && <ul class="msg-list">{d.changes.map((c, i) => (
        <li key={i} class={c.kind === 'removed' ? 'error' : c.kind === 'added' ? '' : 'warn'}>
          <b>{label[c.kind]} · {c.kind === 'removed' ? `원본 ${c.no}번` : `${c.no}번`}</b>{' '}
          {c.kind === 'changed' ? (c.before === c.after ? <>{c.after} <span class="muted">(질문 글은 같고 답 · 해설 등이 바뀜)</span></> : <><s class="muted">{c.before}</s> → {c.after}</>) : (c.after ?? c.before)}
        </li>
      ))}</ul>}
    </details>
  );
}
export function CheckResultView({ r, children }: { r: FileCheckResult; children?: preact.ComponentChildren }) {
  const errs = r.messages.filter((m) => m.level === 'error').length, warns = r.messages.length - errs;
  return (
    <div class="panel">
      <div class="btn-row">
        <b>{r.name}</b>
        {r.ok ? <Pill tone="ok">통과</Pill> : <Pill tone="err">오류 {errs}</Pill>}
        {warns > 0 && <Pill tone="warn">경고 {warns}</Pill>}
        {r.newSubject && <Pill tone="off">새 과목 ({r.newSubject.grade}학년 {r.newSubject.semester}학기)</Pill>}
        {r.replace && <Pill tone="blue">교체</Pill>}
      </div>
      {r.subject && <div class="muted m" style={{ marginTop: 6 }}>{r.subject} · {r.exam} · {r.kind} · {r.title} · 문제 {r.questionCount ?? 0} · 용어 {r.termCount ?? 0}</div>}
      {r.replace && <ReplaceDiffView d={r.replace} />}
      <Messages list={r.messages} />
      {children}
    </div>
  );
}

const EXAMPLE = {
  meta: { subject: '운영체제', exam: '기말고사', kind: '일반문제', title: '스케줄링 OX 3문제', unit: '4장', topic: '선점 · 비선점' },
  questions: [
    { category: '스케줄링', question: 'FCFS는 선점형 스케줄링이다.', answer: false, explanation: 'FCFS는 비선점형이다.' },
    { category: '교착상태', question: '교착상태의 필요조건이 아닌 것은?', choices: ['상호 배제', '점유와 대기', '선점', '환형 대기'], answer: 2, explanation: '필요조건은 비선점이다.' },
    { category: '스케줄링', question: '작업시간이 가장 짧은 프로세스를 먼저 실행하는 비선점 스케줄링은?', answers: ['SJF', '최단 작업 우선', '최단작업우선'], displayAnswer: 'SJF', hint: 'Shortest …', explanation: 'SJF는 평균 대기시간이 가장 짧다.' },
  ],
  terms: [{ terms: ['SJF', '최단 작업 우선'], group: '4장', desc: '작업시간이 가장 짧은 프로세스를 먼저 실행하는 비선점 스케줄링' }],
};

export function UploadPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<FileCheckResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<UploadView | null>(null);
  const m = manifest.value;
  const pick = async (list: FileList | null) => {
    const fs = [...(list || [])];
    setFiles(fs); setResults(null); setDone(null);
    if (!fs.length) return;
    setBusy(true);
    try { setResults(await api.checkUploads(fs)); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  const submit = async () => {
    setBusy(true);
    try { const r = await api.submitUploads(files); setResults(r.results); setDone(r.upload); toast('제출했습니다. 사용자 투표 과반 또는 관리자 승인으로 반영됩니다.', 'ok'); }
    catch (e) {
      if (e instanceof ApiError && e.body && typeof e.body === 'object' && 'results' in (e.body as object)) setResults((e.body as { results: FileCheckResult[] }).results);
      toast((e as Error).message, 'err');
    } finally { setBusy(false); }
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(EXAMPLE, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '예시_문제세트.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  const allOk = !!results && results.length > 0 && results.every((r) => r.ok);
  return (
    <Page title="업로드" extra={<UploadTabs on="set" />} lead={<>JSON 파일 하나 = 세트 하나. 여러 파일을 한 번에 올릴 수 있습니다. 검사를 통과한 제출은 <a href="/uploads/review">검수 대기</a>에서 사용자 투표 과반(또는 관리자 승인)을 받으면 레포에 커밋되어 모두에게 보입니다.</>}>
      <div class="deskcols"><div>
      <div class="sec">1 · 파일 고르기</div>
      <div class="panel">
        <input type="file" accept=".json,application/json" multiple onChange={(e) => pick((e.target as HTMLInputElement).files)} />
        <div class="btn-row" style={{ marginTop: 10 }}>
          <button class="btn ghost sm" onClick={download}>예시 JSON 내려받기</button>
          <a class="btn ghost sm" href="/my/uploads">내 제출 보기</a>
        </div>
        <div class="btn-row" style={{ marginTop: 6 }}><RulesDownload /></div>
      </div>
      {busy && <Spinner text="검사 중…" />}
      {results && <>
        <div class="sec">2 · 검사 결과<span class="m">{results.filter((r) => r.ok).length}/{results.length} 통과</span></div>
        {results.map((r, i) => <CheckResultView key={i} r={r} />)}
        {!done && <div class="btn-row">
          <button class="primary-btn split" style={{ maxWidth: 420 }} disabled={!allOk || busy} onClick={submit}>제출하기<span class="m">파일 {files.length}개 →</span></button>
          {!allOk && <span class="err-text">오류가 있는 파일이 있으면 제출할 수 없습니다. 고친 뒤 다시 골라 주세요.</span>}
        </div>}
        {done && <div class="banner ok"><b>제출 #{done.id} 접수.</b> <a href="/my/uploads">내 제출</a>에서 진행 상태를 볼 수 있어요.</div>}
      </>}
      </div><aside>
      <div class="sec">형식 안내</div>
      <div class="panel">
        <ul class="note" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
          <li><code>meta.subject</code>(과목) · <code>meta.exam</code>(중간고사 | 기말고사) · <code>meta.kind</code>(개념익히기 | 일반문제 | 모의고사 | 기출 | 단어집) · <code>meta.title</code> 필수. <code>unit</code> · <code>topic</code> 선택.</li>
          <li>처음 보는 과목이면 <code>meta.grade</code>(학년) · <code>meta.semester</code>(1 | 2) 필수. 과목명은 기존 과목과 한 글자도 다르지 않게 쓰세요.</li>
          <li>문항: OX는 <code>answer: true/false</code>, 객관식은 <code>choices</code> + <code>answer</code>(0부터 세는 번호), 단답은 <code>answers</code>(인정 표기 전부). <code>explanation</code> 권장.</li>
          <li><code>id</code> · <code>uploader</code> · <code>practice</code> 필드는 쓰지 않습니다(서버가 붙임). 모르는 필드는 오류입니다.</li>
        </ul>
        {m && <><div class="muted" style={{ marginTop: 10 }}><b>지금 있는 과목</b></div>
          <div class="btn-row" style={{ marginTop: 4 }}>{m.subjects.map((s) => <Pill key={s.subject}>{s.subject} {s.grade != null ? `· ${s.grade}학년 ${s.semester}학기` : '· 미분류'}</Pill>)}</div></>}
      </div>
      </aside></div>
    </Page>
  );
}

function statusPill(s: string) {
  return s === 'approved' || s === 'done' ? <Pill tone="ok">{s === 'done' ? '처리 완료' : '승인'}</Pill>
    : s === 'rejected' ? <Pill tone="err">반려</Pill>
      : s === 'cancelled' ? <Pill tone="off">취소</Pill> : <Pill>대기</Pill>;
}
export { statusPill };

function UploadBlock({ u, onCancel }: { u: UploadView; onCancel: (id: number) => void }) {
  const n = (st: string) => u.files.filter((f) => f.status === st).length;
  const rejected = n('rejected');
  return (
    <details class="panel upblock" open={u.status === 'pending' || rejected > 0}>
      <summary>
        <b class="m">#{u.id}</b>{statusPill(u.status)}
        <span class="sum">파일 <span class="m">{u.files.length}</span>{n('approved') ? <> · 승인 <span class="m">{n('approved')}</span></> : null}{rejected ? <> · <span class="lo">반려 <span class="m">{rejected}</span></span></> : null}{n('pending') ? <> · 대기 <span class="m">{n('pending')}</span></> : null}</span>
        <span class="muted m">{fmtDate(u.createdAt)}</span>
        {u.commitSha && <span class="muted m">커밋 {u.commitSha.slice(0, 8)}</span>}
        {u.status === 'pending' && <button class="btn sm ghost" onClick={(e) => { e.preventDefault(); onCancel(u.id); }}>취소</button>}
      </summary>
      <div class="table-wrap" style={{ margin: 0, boxShadow: 'none', borderRadius: 0 }}><table class="table upfiles">
        <colgroup><col style={{ width: '30%' }} /><col style={{ width: '76px' }} /><col style={{ width: '30%' }} /><col /></colgroup>
        <thead><tr><th>파일</th><th>상태</th><th>세트</th><th>투표 · 반영</th></tr></thead>
        <tbody>{u.files.map((f) => [
          <tr key={f.id}>
            <td class="fname">{f.name}</td>
            <td>{statusPill(f.status)}</td>
            <td>{f.title}{f.replace && <> <Pill tone="blue">교체</Pill></>}<div class="path">{f.subject} · {f.exam}{f.kind ? ` · ${f.kind}` : ''}</div></td>
            <td>{f.status === 'pending' && f.vote ? <VoteProgress v={f.vote} />
              : f.vote?.decidedBy ? <span class="muted">결정: {f.vote.decidedBy}{f.vote.approve + f.vote.reject > 0 ? ` · 찬성 ${f.vote.approve} · 반대 ${f.vote.reject}` : ''}</span> : null}
              {f.targetPath && <div class="path">{f.targetPath}</div>}</td>
          </tr>,
          (f.rejectReason || f.rejectFlags?.length > 0) && <tr key={f.id + 'r'} class="sub"><td colSpan={4}>
            {f.rejectReason && <div class="err-text">반려 사유: {f.rejectReason}</div>}
            {f.rejectFlags?.length > 0 && <FlagList flags={f.rejectFlags} />}
          </td></tr>,
        ])}</tbody>
      </table></div>
    </details>
  );
}

export function MyUploadsPage() {
  const r = useAsync(() => api.myUploads(), []);
  const cancel = async (id: number) => {
    if (!confirm('이 제출을 취소할까요?')) return;
    try { await api.cancelUpload(id); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const files = (r.data ?? []).flatMap((u) => u.files);
  const cnt = (st: string) => files.filter((f) => f.status === st).length;
  return (
    <Page title="내 제출" lead={<>업로드한 문제 세트 · 플러그인의 진행 상태입니다. 처리가 끝난 제출은 접혀 있어요. <a href="/upload">새로 올리기</a></>}>
      <div class="deskcols">
        <div>
          <div class="sec">문제 세트<span class="m">{r.data ? `${r.data.length}건` : ''}</span></div>
          {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <div class="banner">제출한 것이 없습니다.</div> :
            r.data.map((u) => <UploadBlock key={u.id} u={u} onCancel={cancel} />)}
        </div>
        <aside>
          {r.data && r.data.length > 0 && <div class="panel">
            <div class="sec" style={{ paddingTop: 0 }}>올린 세트 파일<span class="m">{files.length}</span></div>
            <div class="upstats"><div><b class="okc">{cnt('approved')}</b>승인</div><div><b>{cnt('pending')}</b>대기</div><div><b class={cnt('rejected') ? 'lo' : ''}>{cnt('rejected')}</b>반려</div></div>
          </div>}
          <div class="sec">플러그인 · 연습 데이터</div>
          <MyPluginUploads />
        </aside>
      </div>
    </Page>
  );
}

export function MyReportsPage() {
  const r = useAsync(() => api.myReports(), []);
  return (
    <Page title="내 신고" lead="신고한 문항과 처리 결과입니다.">
      <div style={{ height: 8 }} />
      {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : !r.data?.length ? <div class="banner">신고한 문항이 없습니다.</div> :
        <div class="cardcols">{r.data.map((x) => (
          <div key={x.id} class="panel">
            <div class="btn-row">
              {x.status === 'open' ? <Pill>처리 대기</Pill> : x.status === 'resolved' ? <Pill tone="ok">처리함</Pill> : <Pill tone="off">기각</Pill>}
              <b style={{ fontSize: 13 }}>{x.type}</b>
              <span class="muted m">{fmtDate(x.createdAt)}</span></div>
            <div style={{ marginTop: 8, whiteSpace: 'pre-wrap', fontSize: 14 }}><b>{x.snapshot.question}</b></div>
            <div class="muted m">{x.snapshot.setPath}</div>
            {x.body && <div style={{ fontSize: 13, marginTop: 4 }}>내 설명: {x.body}</div>}
            {x.adminNote && <div class="ok-text" style={{ marginTop: 4 }}>운영자 메모: {x.adminNote}</div>}
          </div>
        ))}</div>}
    </Page>
  );
}

