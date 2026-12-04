// 관리자 → AI 채점 (최고 관리자만): 서술형 채점 켜기/끄기 · 채점기 상태 · 최근 채점과 이의 (시안 F)
import { useEffect, useState } from 'preact/hooks';
import type { EssayAdminView, EssayJobView } from '@quiz/core';
import { api, ApiError } from '../../api.ts';
import { ErrorBox, Pill, Spinner, useAsync } from '../../components/common.tsx';
import { toast } from '../../state.ts';
import { RichText, plainLead } from '../../components/RichText.tsx';

const ago = (t: number | null) => {
  if (!t) return '없음';
  const s = Math.round((Date.now() - t) / 1000);
  return s < 60 ? `${s}초 전` : s < 3600 ? `${Math.round(s / 60)}분 전` : `${Math.round(s / 3600)}시간 전`;
};
const hm = (t: number) => { const d = new Date(t); return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

export function EssayAdmin() {
  const r = useAsync(() => api.admin.essay(), []);
  useEffect(() => { const t = setInterval(r.reload, 15_000); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<number | null>(null);
  if (r.loading && !r.data) return <Spinner />;
  if (r.error || !r.data) return <ErrorBox error={r.error || '불러오지 못했습니다.'} onRetry={r.reload} />;
  const v: EssayAdminView = r.data;
  const toggle = async (on: boolean) => {
    try { await api.admin.setEssay(on); toast(on ? 'AI 채점을 켰어요.' : 'AI 채점을 멈췄어요. 서술형 문제가 흐려져요.', 'ok'); r.reload(); }
    catch (e) { toast((e as Error).message, 'err'); }
  };
  return (
    <>
      <div class="essay-admin-cols">
        <div class="panel">
          <div class="essay-admin-sw">
            <div><h3 style={{ marginBottom: 2 }}>AI 서술형 채점</h3>
              <p class="muted" style={{ fontSize: 13 }}>끄면 모든 서술형 문제가 비활성으로 바뀌어요. 이미 낸 답은 '채점 대기'로 남았다가 켜면 채점돼요.</p></div>
            <label class="switch"><input type="checkbox" role="switch" aria-label="AI 서술형 채점" checked={v.enabled} onChange={(e) => toggle((e.target as HTMLInputElement).checked)} /></label>
          </div>
          <p class="muted essay-admin-foot">적용 과목 <b>{v.subjects.join(' · ')}</b> · 서술형 문항 <span class="m">{v.essayItems}</span>개
            {v.updatedAt ? <><br />마지막 변경 <span class="m">{hm(v.updatedAt)}</span> · {v.updatedBy}</> : null}</p>
        </div>
        <div class="panel">
          <h3 class="essay-st" style={{ marginTop: 0 }}><span class={'dot ' + (v.online ? 'green' : 'red')} />{v.online ? '채점기 연결됨' : '채점기 꺼짐'}{v.online && !v.enabled ? ' (채점 멈춤)' : ''}</h3>
          <dl class="kv essay-kv">
            <dt>마지막 신호</dt><dd class="m">{ago(v.lastSeen)}{v.host ? ` · ${v.host}` : ''}</dd>
            <dt>모델</dt><dd class="m">{v.model ?? '—'} {v.loaded === true ? <Pill tone="ok">메모리에 올라감</Pill> : v.loaded === false ? <Pill tone="off">내려가 있음(첫 채점 느림)</Pill> : null}</dd>
            <dt>대기 작업</dt><dd class="m">{v.pending} <span class="muted">· 오늘 채점 {v.today}건{v.avgSec != null ? ` · 평균 ${v.avgSec}초` : ''}</span></dd>
            <dt>이의</dt><dd class="m">{v.openAppeals}건 {v.openAppeals ? <Pill tone="err">확인 필요</Pill> : null}</dd>
          </dl>
          {!v.online && <p class="note" style={{ marginTop: 8 }}>집 PC에서 <span class="m">essay-grader</span> 컨테이너와 ollama가 돌고 있는지 확인하세요 (tools/essay-grader/README.md).</p>}
        </div>
      </div>
      <div class="panel" style={{ marginTop: 12 }}>
        <h3>최근 채점 · 이의</h3>
        {v.recent.length === 0 ? <p class="muted">아직 채점 기록이 없어요.</p> : (
          <div class="table-wrap"><table class="table">
            <thead><tr><th>시각</th><th>사용자</th><th>문항</th><th>점수</th><th>시간</th><th>상태</th><th /></tr></thead>
            <tbody>{v.recent.map((j) => <>
              <tr key={j.id}>
                <td class="m">{hm(j.createdAt)}</td><td>{j.nickname}</td><td title={j.question}>{plainLead(j.question).slice(0, 40)}</td>
                <td class="m">{j.total != null ? `${j.total}/${j.max}` : '—'}</td><td class="m">{j.sec ? `${j.sec}s` : '—'}</td>
                <td>{j.appealStatus === 'open' ? <Pill tone="err">이의</Pill> : j.status === 'done' ? <Pill tone="ok">{j.model === '모르겠음' ? '모르겠음' : '완료'}</Pill>
                  : j.status === 'error' ? <Pill tone="warn">오류</Pill> : <Pill tone="off">{j.status === 'grading' ? '채점 중' : '채점 대기'}</Pill>}</td>
                <td style={{ textAlign: 'right' }}><button class="linkbtn" onClick={() => setOpen(open === j.id ? null : j.id)}>{open === j.id ? '닫기' : '보기'}</button></td>
              </tr>
              {open === j.id && <tr key={j.id + 'd'}><td colSpan={7}><JobDetail job={j} onChange={r.reload} /></td></tr>}
            </>)}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}

function JobDetail({ job, onChange }: { job: EssayJobView & { question: string }; onChange: () => void }) {
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(job.elements.map((e) => [e.id, e.score])));
  const [note, setNote] = useState(job.adminNote ?? '');
  const [busy, setBusy] = useState(false);
  const act = async (f: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try { await f(); toast(msg, 'ok'); onChange(); }
    catch (e) { toast(e instanceof ApiError ? e.message : String(e), 'err'); }
    finally { setBusy(false); }
  };
  return (
    <div class="essay-admin-detail">
      <div class="explain"><b>문항</b> <RichText text={job.question} /></div>
      <p><b>답</b> <span class="pre">{job.answer || '(모르겠음)'}</span></p>
      {job.appeal && <p class="warn"><b>이의</b> {job.appeal}</p>}
      {job.error && <p class="muted">채점기 메모: {job.error}</p>}
      {job.elements.length > 0 && <div class="essay-els">{job.elements.map((e) => (
        <div class="el" key={e.id}>
          <span class={'vd ' + (e.verdict === '맞음' ? 'ok' : e.verdict === '부분' ? 'part' : 'no')}>{e.verdict}</span>
          <div><div class="c">{e.id} · {e.criterion}</div><div class="r">{e.reason}</div>{e.quote && <q>{e.quote}</q>}</div>
          <div class="pt"><input class="input m" type="number" min={0} max={e.points} value={scores[e.id]} style={{ width: 52, minHeight: 32, padding: '0 6px' }}
            onInput={(x) => setScores({ ...scores, [e.id]: Math.max(0, Math.min(e.points, Number((x.target as HTMLInputElement).value) || 0)) })} /><small>/{e.points}</small></div>
        </div>))}</div>}
      <textarea class="input" rows={2} placeholder="학생에게 보일 관리자 메모(선택)" value={note} onInput={(e) => setNote((e.target as HTMLTextAreaElement).value)} style={{ marginTop: 8 }} />
      <div class="btn-row" style={{ marginTop: 8 }}>
        {job.status === 'done' && <button class="btn" disabled={busy} onClick={() => act(() => api.admin.updateEssay(job.id, { scores, note, resolve: true }), '점수 · 메모를 저장했어요.')}>점수 고치기{job.appealStatus === 'open' ? ' · 이의 처리' : ''}</button>}
        {job.appealStatus === 'open' && <button class="btn ghost" disabled={busy} onClick={() => act(() => api.admin.updateEssay(job.id, { note, resolve: true }), '이의를 처리했어요.')}>그대로 두고 이의 닫기</button>}
        <button class="btn ghost" disabled={busy} onClick={() => act(() => api.admin.regradeEssay(job.id), '다시 채점 대기열에 넣었어요.')}>다시 채점</button>
      </div>
    </div>
  );
}
