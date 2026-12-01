// 플러그인 · 연습 데이터 업로드 (관리자 승인만) · 내 제출 목록
import { useState } from 'preact/hooks';
import type { PluginCheckResult, PluginUploadView } from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { manifest, toast } from '../state.ts';
import { fmtDate, lsGet, lsSet } from '../lib/util.ts';
import { Page, Spinner, ErrorBox, useAsync, Pill } from '../components/common.tsx';
import { Messages, statusPill } from './Social.tsx';

/** 업로드 화면 위 띠의 탭: 문제 세트 | 플러그인 · 연습 데이터 */
export function UploadTabs({ on }: { on: 'set' | 'plugin' }) {
  return <nav class="tabs"><a href="/upload" class={on === 'set' ? 'on' : ''}>문제 세트</a><a href="/upload/plugin" class={on === 'plugin' ? 'on' : ''}>플러그인 · 연습 데이터</a></nav>;
}

const PRACTICE_EXAMPLE = {
  meta: { practice: 'webexam', folder: '실전시험', title: '실전 시험지 — 08 표' },
  cats: [{ id: 'table', name: '08 표' }],
  items: [
    { cat: 'table', type: 'pick2', q: '표에서 셀을 합칠 때 쓰는 속성을 2개 고르시오.', choices: ['colspan', 'cellspan', 'rowspan', 'merge', 'span'], ans: [0, 2], explain: 'colspan = 가로, rowspan = 세로.' },
  ],
};
const SUBJECT_KEY = 'quizV2.pluginUploadSubject';

export function PluginCheckView({ r }: { r: PluginCheckResult }) {
  const errs = r.messages.filter((m) => m.level === 'error').length, warns = r.messages.length - errs;
  return (
    <div class="panel">
      <div class="btn-row">
        <b>{r.name}</b>
        {r.ok ? <Pill tone="ok">통과</Pill> : <Pill tone="err">오류 {errs}</Pill>}
        {warns > 0 && <Pill tone="warn">경고 {warns}</Pill>}
        {r.kind && <Pill tone="off">{r.kind === 'plugin' ? '플러그인' : '연습 데이터'}</Pill>}
        {r.replaces && <Pill tone="warn">기존 파일 교체</Pill>}
      </div>
      {r.targetPath && <div class="muted m" style={{ marginTop: 6 }}>반영 위치: {r.targetPath}{r.practice ? ` · 연습 ${r.practice}` : ''}{r.itemCount != null ? ` · 문항 ${r.itemCount}` : ''}</div>}
      <Messages list={r.messages} />
    </div>
  );
}

export function PluginUploadPage() {
  const m = manifest.value;
  const subjects = (m?.subjects ?? []).map((s) => s.subject);
  const [subject, setSubject] = useState<string>(() => lsGet<string>(SUBJECT_KEY, ''));
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<PluginCheckResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<PluginUploadView[] | null>(null);
  const check = async (subj: string, fs: File[]) => {
    setResults(null); setDone(null);
    if (!fs.length || !subj) return;
    setBusy(true);
    try { setResults(await api.checkPluginUploads(subj, fs)); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  const pickSubject = (s: string) => { setSubject(s); lsSet(SUBJECT_KEY, s); void check(s, files); };
  const pick = (list: FileList | null) => { const fs = [...(list || [])]; setFiles(fs); void check(subject, fs); };
  const submit = async () => {
    setBusy(true);
    try { const r = await api.submitPluginUploads(subject, files); setResults(r.results); setDone(r.uploads); toast('제출했습니다. 관리자가 코드를 확인하고 승인하면 반영됩니다.', 'ok'); }
    catch (e) {
      if (e instanceof ApiError && e.body && typeof e.body === 'object' && 'results' in (e.body as object)) setResults((e.body as { results: PluginCheckResult[] }).results);
      toast((e as Error).message, 'err');
    } finally { setBusy(false); }
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(PRACTICE_EXAMPLE, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '1_예시_연습데이터.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  const allOk = !!results && results.length > 0 && results.every((r) => r.ok);
  const subjOk = subjects.includes(subject);
  return (
    <Page title="업로드" extra={<UploadTabs on="plugin" />}
      lead={<>연습 메뉴 플러그인(<code>.js</code>)과 연습 문항 데이터(<code>.json</code>)를 올립니다. 플러그인은 사이트에서 그대로 실행되는 코드라 <b>사용자 투표 없이 관리자가 코드를 읽고 승인해야</b> 레포에 반영됩니다.</>}>
      <div class="deskcols"><div>
      <div class="sec">1 · 과목 고르기</div>
      <div class="panel">
        <select class="input" value={subjOk ? subject : ''} onChange={(e) => pickSubject((e.target as HTMLSelectElement).value)}>
          <option value="" disabled>과목 선택</option>
          {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div class="note" style={{ marginTop: 6 }}>플러그인은 이미 있는 과목에만 올릴 수 있습니다. 새 과목은 문제 세트를 먼저 올려 만드세요.</div>
      </div>
      <div class="sec">2 · 파일 고르기</div>
      <div class="panel">
        <input type="file" accept=".js,.json,text/javascript,application/json" multiple disabled={!subjOk} onChange={(e) => pick((e.target as HTMLInputElement).files)} />
        <div class="btn-row" style={{ marginTop: 10 }}>
          <button class="btn ghost sm" onClick={download}>예시 연습 데이터 JSON 내려받기</button>
          <a class="btn ghost sm" href="/my/uploads">내 제출 보기</a>
        </div>
      </div>
      {busy && <Spinner text="검사 중…" />}
      {results && <>
        <div class="sec">3 · 검사 결과<span class="m">{results.filter((r) => r.ok).length}/{results.length} 통과</span></div>
        {results.map((r, i) => <PluginCheckView key={i} r={r} />)}
        {!done && <div class="btn-row">
          <button class="primary-btn split" style={{ maxWidth: 420 }} disabled={!allOk || busy} onClick={submit}>제출하기<span class="m">파일 {files.length}개 →</span></button>
          {!allOk && <span class="err-text">오류가 있는 파일이 있으면 제출할 수 없습니다. 고친 뒤 다시 골라 주세요.</span>}
        </div>}
        {done && <div class="banner ok"><b>제출 {done.map((d) => '#' + d.id).join(' · ')} 접수.</b> <a href="/my/uploads">내 제출</a>에서 진행 상태를 볼 수 있어요.</div>}
      </>}
      </div><aside>
      <div class="sec">형식 안내</div>
      <div class="panel">
        <ul class="note" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
          <li>파일 이름은 <code>번호_이름.js</code> · <code>번호_이름.json</code> (예: <code>8_페이징.js</code>). 번호 순서대로 불러옵니다. 같은 이름이면 기존 파일을 바꿉니다.</li>
          <li><b>플러그인</b>: <code>플러그인/&lt;과목&gt;/</code>에 그대로 들어갑니다. <code>registerPractice(&#123; id, subject, title, desc, icon, mount, validate … &#125;)</code>로 연습을 등록하세요. 쓸 수 있는 전역은 <code>quiz_format_spec.md</code> 9장. 네트워크 · 저장소 · 쿠키 · 동적 코드 실행은 승인되지 않습니다.</li>
          <li><b>연습 데이터</b>: <code>&#123; "meta": &#123; "practice": "연습 id", "folder": "폴더(선택)", "title": "제목(선택)" &#125;, "cats": [&#123; "id", "name" &#125;], "items": [ … ] &#125;</code>. 서버가 <code>&lt;과목&gt;/연습/&lt;폴더&gt;/번호_이름.jsx</code>로 바꿔 넣습니다. 폴더를 안 쓰면 같은 연습의 기존 폴더(없으면 연습 id)를 씁니다. 문항 필드는 해당 플러그인 머리 주석을 보세요. JSON이라 함수(<code>check: v =&gt; …</code>)는 쓸 수 없습니다.</li>
          <li>승인할 때 레포 검사 도구가 플러그인의 <code>validate</code>로 문항을 하나씩 검사합니다. 검사에서 막히면 반영되지 않습니다.</li>
        </ul>
      </div>
      </aside></div>
    </Page>
  );
}

export function MyPluginUploads() {
  const r = useAsync(() => api.myPluginUploads(), []);
  const cancel = async (id: number) => {
    if (!confirm('이 제출을 취소할까요?')) return;
    try { await api.cancelPluginUpload(id); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  if (r.loading) return <Spinner />;
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />;
  if (!r.data?.length) return <div class="banner">제출한 플러그인 · 연습 데이터가 없습니다.</div>;
  return <>{r.data.map((u) => (
    <div key={u.id} class="panel">
      <div class="btn-row"><b class="m">#{u.id}</b>{statusPill(u.status)}<span>{u.name}</span>
        <span class="muted">{u.subject} · {u.kind === 'plugin' ? '플러그인' : '연습 데이터'}</span><span class="muted m">{fmtDate(u.createdAt)}</span>
        {u.commitSha && <span class="muted m">커밋 {u.commitSha.slice(0, 8)}</span>}
        {u.status === 'pending' && <button class="btn sm ghost" onClick={() => cancel(u.id)}>취소</button>}</div>
      {u.rejectReason && <div class="err-text">반려 사유: {u.rejectReason}</div>}
      {u.targetPath && <div class="muted">반영 위치: {u.targetPath}</div>}
    </div>
  ))}</>;
}
