// 관리자 → AI 채점 (최고 관리자만): 서술형 채점 켜기/끄기 · 채점기 상태 · 최근 채점과 이의 (시안 F)
import { useEffect, useState } from 'preact/hooks';
import type { EssayAdminView, EssayJobView, GpuSample, GpuView } from '@quiz/core';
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
      <GpuPanel />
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

// ── 그래픽카드 (시안 gpu-monitor 안 2) ──
const RANGES: [number, string][] = [[1, '1분'], [5, '5분'], [10, '10분'], [30, '30분'], [120, '2시간']];
const HOT_C = 83;
const gb = (mib: number) => (mib / 1024).toFixed(1);
const bgb = (b: number) => (b / 1024 ** 3).toFixed(1);
const fmt = (x: number | null | undefined, d = 0) => (x == null ? '—' : x.toLocaleString('ko-KR', { maximumFractionDigits: d }));
const left = (t: number) => { const s = Math.max(0, Math.round((t - Date.now()) / 1000)); return s < 60 ? `${s}초` : `${Math.round(s / 60)}분`; };

function Spark({ hist, k, color, min = 0, max, range }: { hist: GpuSample[]; k: keyof GpuSample; color: string; min?: number; max: number; range: number }) {
  const W = 240, H = 38, end = Date.now(), from = end - range * 60_000;
  const pts = hist.filter((x) => x[k] != null).map((x) => [((x.t - from) / (end - from)) * W, H - 2 - Math.max(0, Math.min(1, ((x[k] as number) - min) / (max - min || 1))) * (H - 4)]);
  if (pts.length < 2) return <svg class="gpu-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" />;
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <svg class="gpu-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L${pts[pts.length - 1][0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H}Z`} fill={color} opacity=".12" />
      <path d={line} fill="none" stroke={color} stroke-width="1.6" vector-effect="non-scaling-stroke" />
    </svg>
  );
}

function GpuPanel() {
  const [range, setRange] = useState(30);
  const r = useAsync(() => api.admin.essayGpu(range), [range]);
  useEffect(() => { const t = setInterval(r.reload, 5_000); return () => clearInterval(t); }, [range]); // eslint-disable-line react-hooks/exhaustive-deps
  const v: GpuView | null = r.data ?? null;
  if (!v) return r.error ? <div class="panel" style={{ marginTop: 12 }}><ErrorBox error={r.error} onRetry={r.reload} /></div> : null;
  if (v.at == null) return (
    <div class="panel" style={{ marginTop: 12 }}>
      <h3 class="essay-st" style={{ marginTop: 0 }}><span class="dot gray" />그래픽카드</h3>
      <p class="note" style={{ marginTop: 8 }}>그래픽카드 상태를 아직 받지 못했어요. 집 PC의 <span class="m">essay-grader</span> 컨테이너를 <span class="m">--gpus all</span>로 띄웠는지 확인하세요 (tools/essay-grader/README.md). 서버를 다시 시작한 직후라면 몇 초 뒤에 나타나요.</p>
    </div>
  );
  const stale = !v.online || Date.now() - v.at > 60_000;
  const c = v.cur!, H = v.hist;
  const peak = (k: keyof GpuSample) => { const xs = H.map((x) => x[k]).filter((x): x is number => x != null); return xs.length ? Math.max(...xs) : null; };
  // ollama /api/ps 의 size_vram 은 틀릴 때가 있어(gemma4:31b 가 2.5GB 로 나옴) nvidia-smi 로 잰 프로세스 값을 먼저 쓴다
  const modelVram = v.models.length ? v.ollamaMem ?? v.models.reduce((a, m) => a + (m.vram ?? 0), 0) / 1024 ** 2 : 0; // MiB
  const used = c.mem ?? 0, total = v.memTotal ?? 0, other = Math.max(0, used - modelVram);
  const pct = (x: number) => (total ? Math.min(100, (x / total) * 100) : 0);
  const offload = v.models.filter((m) => m.size && m.vram != null && m.vram < m.size * 0.99);
  const state = stale ? <Pill tone="err">신호 없음</Pill> : v.grading ? <Pill tone="warn">채점 중</Pill> : <Pill>쉬는 중</Pill>;
  const tiles: { label: string; k: keyof GpuSample; unit: string; color: string; max: number; min?: number; side: string }[] = [
    { label: 'GPU 사용률', k: 'util', unit: '%', color: '#3E8A60', max: 100, side: `최고 ${fmt(peak('util'))}%` },
    { label: '온도', k: 'temp', unit: '℃', color: '#D99A1E', min: 30, max: 90, side: `최고 ${fmt(peak('temp'))}℃` },
    { label: '전력', k: 'power', unit: 'W', color: '#4B3F78', max: v.powerLimit || 600, side: v.powerLimit ? `한도 ${fmt(v.powerLimit)}W` : '' },
    { label: '팬', k: 'fan', unit: '%', color: '#71706C', max: 100, side: c.clock != null ? `클럭 ${fmt(c.clock)} MHz` : '' },
  ];
  return (
    <div class={'panel gpu-panel' + (stale ? ' stale' : '')} style={{ marginTop: 12 }}>
      <div class="gpu-head">
        <span class={'dot ' + (stale ? 'red' : 'green')} /><span class="name">그래픽카드</span><span class="sub m">{v.name ?? ''}</span>{state}
        <div class="gpu-range" role="group" aria-label="그래프 구간">
          {RANGES.map(([m, l]) => <button key={m} class={m === range ? 'on' : ''} aria-pressed={m === range} onClick={() => setRange(m)}>{l}</button>)}
        </div>
      </div>
      {stale && <div class="gpu-banner">채점기 신호가 끊겨 <b class="m">{hm(v.at)}</b>({ago(v.at)}) 마지막 값을 보여 주고 있어요.</div>}
      {!stale && (c.temp ?? 0) >= HOT_C && <div class="gpu-alert">⚠ 온도가 {fmt(c.temp)}℃예요. 채점이 느려질 수 있어요. 집 PC 통풍을 확인하세요.</div>}
      {!stale && offload.map((m) => <div class="gpu-alert" key={m.name}>⚠ VRAM이 모자라 {m.name} 의 {Math.round((1 - m.vram! / m.size!) * 100)}%가 CPU 메모리에서 돌고 있어요(채점이 몇 배 느림). 다른 프로그램({gb(other)}GB)을 닫아 주세요.</div>)}
      <div class="gpu-dim">
        <div class="gpu-tiles">
          {tiles.map((t) => (
            <div class="gpu-tile" key={t.k}>
              <div class="k">{t.label}<span class="m">{t.side}</span></div>
              <div class="n">{fmt(c[t.k] as number | null)}<small>{t.unit}</small></div>
              <Spark hist={H} k={t.k} color={stale ? '#8E8C87' : t.color} min={t.min} max={t.max} range={v.range} />
            </div>
          ))}
        </div>
        <div class="gpu-vram">
          <div class="lbl"><span>VRAM</span><span class="m">{gb(used)} / {gb(total)} GB</span></div>
          <div class="stack"><i style={{ width: pct(modelVram) + '%', background: '#4B3F78' }} /><i style={{ width: pct(other) + '%', background: '#9C8FD0' }} /></div>
          <div class="legend">
            {v.models.length ? v.models.map((m, i) => <span key={m.name}><b style={{ background: '#4B3F78' }} />{m.name}{v.models.length === 1 ? ` ${gb(modelVram)}GB` : v.ollamaMem == null ? ` ${bgb(m.vram ?? 0)}GB` : i === 0 ? ` 외 합계 ${gb(modelVram)}GB` : ''}{m.expiresAt ? <> · <span class="m">{left(m.expiresAt)} 후 내려감</span></> : null}</span>)
              : <span><b style={{ background: '#4B3F78' }} />채점 모델 내려가 있음 · 첫 채점 느림</span>}
            <span><b style={{ background: '#9C8FD0' }} />다른 프로그램 {gb(other)}GB</span>
            <span><b class="free" />빈 공간 {gb(Math.max(0, total - used))}GB</span>
          </div>
        </div>
      </div>
      <div class="gpu-foot">{v.driver && <span>드라이버 <span class="m">{v.driver}</span></span>}<span class="r">2초마다 측정 · 5초마다 새로고침</span></div>
    </div>
  );
}
