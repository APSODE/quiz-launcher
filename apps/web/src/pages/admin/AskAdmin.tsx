// 관리자 → AI 질문 (최고 관리자만): 켜기/끄기 · 지금 상태와 실패 이유 · 신고된 답 · 직접 질문 권한
import { useEffect, useState } from 'preact/hooks';
import type { AskAdminView, AskReportView } from '@quiz/core';
import { api } from '../../api.ts';
import { ErrorBox, Pill, Spinner, useAsync } from '../../components/common.tsx';
import { RichText } from '../../components/RichText.tsx';
import { AskText } from '../../components/AskText.tsx';
import { toast } from '../../state.ts';
import { fmtDate } from '../../lib/util.ts';

const REASON: Record<string, string> = {
  login: '로그인 만료 — 컨테이너에서 다시 로그인해야 해요', limit: '사용 한도를 다 씀', blocked: 'IP 차단', refused: '답 대신 오류 안내 문장이 옴', empty: '빈 답', cut: '답이 중간에 끊김',
  short: '답이 너무 짧음', long: '답이 너무 김', lang: '한국어가 아닌 답', timeout: '시간 초과', failed: '명령 실행 실패',
};
const STATE: Record<AskAdminView['status']['state'], [string, string]> = {
  on: ['green', '물어볼 수 있음'], busy: ['green', '출제 도구가 끝나기를 기다리는 중'], rest: ['red', '잇따라 실패해 쉬는 중'], stopped: ['red', '멈춤 — 고친 뒤 다시 켜야 해요'], offline: ['red', '연결 프로그램 꺼짐'], off: ['gray', '관리자가 끔'],
};
const ago = (t: number | null) => {
  if (!t) return '없음';
  const s = Math.round((Date.now() - t) / 1000);
  return s < 60 ? `${s}초 전` : s < 3600 ? `${Math.round(s / 60)}분 전` : s < 86400 ? `${Math.round(s / 3600)}시간 전` : fmtDate(t);
};
const clock = (t: number) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

export function AskAdmin() {
  const r = useAsync(() => api.admin.ask(), []);
  const [find, setFind] = useState('');
  useEffect(() => { const t = setInterval(r.reload, 15_000); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (r.loading && !r.data) return <Spinner />;
  if (!r.data) return <ErrorBox error={r.error || '불러오지 못했습니다.'} onRetry={r.reload} />;
  const v = r.data, [dot, label] = STATE[v.status.state];
  const act = async (f: () => Promise<unknown>, done: string) => { try { await f(); toast(done, 'ok'); } catch (e) { toast((e as Error).message, 'err'); } r.reload(); };
  const users = v.users.filter((u) => !find.trim() || (u.nickname + ' ' + u.username).toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <>
      {r.error && <ErrorBox error={r.error} onRetry={r.reload} />}
      <div class="ask-admin-cols">
        <div class="panel">
          <div class="essay-admin-sw">
            <div><h3 style={{ marginBottom: 2 }}>AI에게 물어보기</h3>
              <p class="muted" style={{ fontSize: 13 }}>끄면 새로 물어볼 수 없어요. 저장된 답은 계속 보여요.</p></div>
            <label class="switch"><input type="checkbox" role="switch" aria-label="AI에게 물어보기" checked={v.enabled} onChange={(e) => { const on = (e.target as HTMLInputElement).checked; void act(() => api.admin.setAsk(on), on ? 'AI 질문을 켰어요.' : 'AI 질문을 껐어요.'); }} /></label>
          </div>
          <p class="muted essay-admin-foot">저장된 답 <span class="m">{v.saved}</span>개 · 기다리는 질문 <span class="m">{v.pending}</span>건
            {v.updatedAt ? <><br />마지막 변경 {fmtDate(v.updatedAt)} · {v.updatedBy}</> : null}</p>
        </div>
        <div class="panel">
          <h3 class="essay-st" style={{ marginTop: 0 }}><span class={'dot ' + dot} />{label}</h3>
          <dl class="kv essay-kv">
            <dt>마지막 신호</dt><dd class="m">{ago(v.lastSeen)}{v.host ? ` · ${v.host}` : ''}</dd>
            {v.status.until && <><dt>다시 시도</dt><dd class="m">{clock(v.status.until)}</dd></>}
            <dt>최근 하루</dt><dd>성공 <span class="m">{v.ok24}</span> · 실패 <span class="m">{v.bad24}</span>{v.avgSec != null ? <> · 평균 <span class="m">{v.avgSec}</span>초</> : null}</dd>
            <dt>마지막 실패</dt><dd>{v.lastError ? <>{REASON[v.lastError.reason] ?? v.lastError.reason} <span class="muted">· {ago(v.lastError.at)}{v.fails ? ` · 잇따라 ${v.fails}번` : ''}</span></> : '없음'}</dd>
          </dl>
          {(v.status.state === 'rest' || v.status.state === 'stopped') && <button class="btn" style={{ marginTop: 10 }} onClick={() => act(api.admin.askResume, '다시 켰어요. 다음 질문부터 바로 시도해요.')}>{v.status.state === 'rest' ? '바로 다시 시도' : '다시 켜기'}</button>}
          {v.status.state === 'offline' && <p class="note" style={{ marginTop: 8 }}>집 PC에서 <span class="m">ask-relay</span> 서비스가 돌고 있는지 확인하세요 (tools/ask-relay/README.md).</p>}
        </div>
      </div>
      <div class="panel" style={{ marginTop: 12 }}>
        <h3>이상하다고 한 답 <span class="m">{v.reports.length}</span></h3>
        {v.reports.length === 0 ? <p class="muted">신고된 답이 없어요.</p> : v.reports.map((x) => <Report key={x.id} x={x} act={act} />)}
      </div>
      <div class="panel" style={{ marginTop: 12 }}>
        <h3>직접 질문 권한</h3>
        <p class="muted" style={{ fontSize: 13, marginBottom: 8 }}>켠 사람에게만 질문을 직접 쓰는 칸이 보여요. 나머지는 정해진 버튼만 쓸 수 있어요.</p>
        {v.users.length > 12 && <input class="input" style={{ marginBottom: 8 }} placeholder="닉네임 · 아이디로 찾기" aria-label="사용자 찾기" value={find} onInput={(e) => setFind((e.target as HTMLInputElement).value)} />}
        <div class="ask-users">{users.map((u) => <label key={u.id} class="switch"><span>{u.nickname} <span class="muted m">{u.username}</span> {u.superAdmin && <Pill tone="off">항상 켜짐</Pill>}</span>
          <input type="checkbox" role="switch" aria-label={`${u.nickname} 직접 질문`} checked={u.canOwn} disabled={u.superAdmin}
            onChange={(e) => { const on = (e.target as HTMLInputElement).checked; void act(() => api.admin.askUser(u.id, on), `${u.nickname} 님의 직접 질문을 ${on ? '켰어요' : '껐어요'}.`); }} /></label>)}</div>
      </div>
    </>
  );
}

function Report({ x, act }: { x: AskReportView; act: (f: () => Promise<unknown>, done: string) => Promise<void> }) {
  return <div class="ask-rep">
    <p class="muted" style={{ fontSize: 13 }}>{x.subject} · {fmtDate(x.createdAt)} · 알린 사람 {x.reporters.join(', ')}</p>
    <div class="ask-q"><RichText text={x.item} /></div>
    <p>{x.own ? '직접 질문: ' : ''}<b>{x.question}</b>{x.wrong ? <> <span class="muted">(낸 답: {x.wrong})</span></> : null}</p>
    <div class="ask-a"><AskText text={x.answer} /></div>
    <div class="btn-row">
      {!x.own && <button class="btn sm" onClick={() => act(() => api.admin.askAnswer(x.id, 'again'), '지우고 다시 만들어 달라고 했어요.')}>다시 만들기</button>}
      <button class="btn sm ghost" onClick={() => act(() => api.admin.askAnswer(x.id, 'delete'), '답을 지웠어요.')}>지우기</button>
      <button class="btn sm ghost" onClick={() => act(() => api.admin.askAnswer(x.id, 'keep'), '문제없음으로 두었어요.')}>문제없음</button>
    </div>
  </div>;
}
