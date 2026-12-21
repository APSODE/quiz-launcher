// 설정: 닉네임 · 비밀번호, API 토큰(출제 도구), 과목 표시(10.4), 단축키
import { useEffect, useState } from 'preact/hooks';
import type { SubjectNode } from '@quiz/core';
import { api } from '../api.ts';
import { me, manifest, prefs, hiddenSet, loadManifest, toast } from '../state.ts';
import { gradeLabel, semLabel } from '../lib/nav.ts';
import { KEY_ACTIONS, KEY_BLOCKED, KEY_DEFAULT, keyMap, keyName, saveKeys, type KeyAct } from '../lib/keys.ts';
import { Page, Spinner, ErrorBox, Pill, useAsync, copyText } from '../components/common.tsx';
import { fmtDate } from '../lib/util.ts';

export function SettingsPage() {
  useEffect(() => { void loadManifest(); }, []);
  return (
    <Page title="설정" lead={<><span class="m">{me.value?.username}</span> · {me.value?.superAdmin ? '최고 관리자' : me.value?.role === 'admin' ? '관리자' : '멤버'} — 계정 · 과목 표시는 서버에, 단축키는 이 기기에 저장됩니다.</>}>
      <div class="settings-cols">
        <div><SubjectPrefs /></div>
        <div><Profile /><ApiTokens /></div>
        <div><KeySettings /></div>
      </div>
    </Page>
  );
}

function Profile() {
  const u = me.value!;
  const [nick, setNick] = useState(u.nickname);
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const saveNick = async () => {
    const n = nick.trim();
    if (n.length < 2 || n.length > 16) return toast('닉네임은 2~16자입니다.', 'err');
    try { me.value = await api.updateMe({ nickname: n }); toast('닉네임을 바꿨습니다.', 'ok'); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const savePw = async () => {
    if (pw.length < 8) return toast('비밀번호는 8자 이상입니다.', 'err');
    if (pw !== pw2) return toast('비밀번호 확인이 다릅니다.', 'err');
    try { me.value = await api.updateMe({ password: pw, currentPassword: cur }); setCur(''); setPw(''); setPw2(''); toast('비밀번호를 바꿨습니다.', 'ok'); } catch (e) { toast((e as Error).message, 'err'); }
  };
  return (
    <><div class="sec">계정</div><div class="panel">
      <label class="field"><span>닉네임 <span class="muted" style={{ fontWeight: 400 }}>리더보드에 보임</span></span>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}><input class="input" style={{ flex: 1, width: 'auto' }} value={nick} onInput={(e) => setNick((e.target as HTMLInputElement).value)} /><button class="btn" onClick={saveNick}>저장</button></div></label>
      <label class="field"><span>현재 비밀번호</span><input class="input" type="password" autoComplete="current-password" value={cur} onInput={(e) => setCur((e.target as HTMLInputElement).value)} /></label>
      <label class="field"><span>새 비밀번호 <span class="muted" style={{ fontWeight: 400 }}>8자 이상</span></span><input class="input" type="password" autoComplete="new-password" value={pw} onInput={(e) => setPw((e.target as HTMLInputElement).value)} /></label>
      <label class="field"><span>새 비밀번호 확인</span><input class="input" type="password" autoComplete="new-password" value={pw2} onInput={(e) => setPw2((e.target as HTMLInputElement).value)} /></label>
      <button class="btn ghost" onClick={savePw}>비밀번호 바꾸기</button>
    </div></>
  );
}

const TOKEN_MAX_DAYS = 90;
const ADMIN_TOKEN_MAX_DAYS = 30;
const TOKEN_MAX_ACTIVE = 5;

/** 출제 도구(묶음)용 개인 API 토큰: 발급할 때 만료일(1~90일) 지정, 원문은 발급 직후 한 번만 보임 */
function ApiTokens() {
  const r = useAsync(() => api.tokens(), []);
  const isAdmin = me.value?.role === 'admin';
  const [name, setName] = useState(''); const [days, setDays] = useState(TOKEN_MAX_DAYS);
  const [scope, setScope] = useState<'quiz' | 'admin'>('quiz');
  const maxDays = scope === 'admin' ? ADMIN_TOKEN_MAX_DAYS : TOKEN_MAX_DAYS;
  const [made, setMade] = useState<{ name: string; token: string; scope: 'quiz' | 'admin' } | null>(null);
  const active = (r.data || []).filter((t) => !t.expired).length;
  const pickScope = (s: 'quiz' | 'admin') => { setScope(s); setDays(s === 'admin' ? ADMIN_TOKEN_MAX_DAYS : TOKEN_MAX_DAYS); };
  const create = async () => {
    const n = name.trim();
    if (!n) return toast('토큰 이름을 적으세요. (예: 노트북)', 'err');
    if (!Number.isInteger(days) || days < 1 || days > maxDays) return toast(`만료일은 1~${maxDays}일입니다.`, 'err');
    try { const t = await api.createToken(n, days, scope); setMade({ name: t.name, token: t.token, scope: t.scope }); setName(''); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const remove = async (id: number, n: string) => {
    if (!confirm(`'${n}' 토큰을 폐기할까요? 이 토큰을 쓰는 출제 도구는 바로 막힙니다.`)) return;
    try { await api.deleteToken(id); if (made) setMade(null); r.reload(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  return (
    <>
      <div class="sec">API 토큰 <span class="muted" style={{ fontWeight: 400 }}>출제 도구용</span></div>
      <p class="note" style={{ padding: '0 4px 10px' }}>출제 도구가 이 계정으로 출제 규칙 · 시험 범위를 받고 업로드 검사를 할 때 씁니다. 풀이 기록 · 업로드 제출 · 웹 관리 화면 기능은 토큰으로 할 수 없어요. 환경 변수 <code>QUIZ_API_TOKEN</code>에 넣거나 <code>~/.config/quiz-tools/config.json</code>의 <code>token</code>에 적으세요.</p>
      <div class="panel">
        <div class="btn-row" style={{ flexWrap: 'wrap' }}>
          <input class="input" style={{ flex: 1, minWidth: 140, width: 'auto' }} placeholder="이름 (예: 노트북)" maxLength={40} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          {isAdmin && <select class="input" style={{ width: 'auto' }} aria-label="토큰 종류" value={scope} onChange={(e) => pickScope((e.target as HTMLSelectElement).value as 'quiz' | 'admin')}>
            <option value="quiz">출제용</option><option value="admin">관리자 도구용</option>
          </select>}
          <label class="muted">만료 <input class="input" type="number" min={1} max={maxDays} style={{ width: 70, display: 'inline-block', padding: '4px 8px' }} value={days} onInput={(e) => setDays(Math.trunc(+(e.target as HTMLInputElement).value) || 1)} />일</label>
          <button class="btn" disabled={active >= TOKEN_MAX_ACTIVE} onClick={create}>발급</button>
        </div>
        <p class="note" style={{ marginTop: 6 }}>만료는 최대 {TOKEN_MAX_DAYS}일{isAdmin ? `(관리자 도구용은 ${ADMIN_TOKEN_MAX_DAYS}일)` : ''}, 무기한 없음. 유효한 토큰은 {TOKEN_MAX_ACTIVE}개까지. 지금 {active}개.</p>
        {isAdmin && scope === 'admin' && <p class="note" style={{ marginTop: 4 }}>관리자 도구용 토큰은 출제용 기능에 더해 scope-feedback · quality-feedback 이 신고 · 반려를 읽고 시험 범위 · 출제 규칙을 <b>저장</b>할 수 있어요. <code>config.json</code>의 <code>admin_token</code>(또는 <code>QUIZ_ADMIN_TOKEN</code>)에 적으세요.</p>}
        {made && <div class="banner info" style={{ marginTop: 10, wordBreak: 'break-all' }}>
          '{made.name}' {made.scope === 'admin' ? '관리자 도구용 ' : ''}토큰 — <b>지금만 볼 수 있어요.</b> 바로 복사해 두세요.<br /><code>{made.token}</code>{' '}
          <button class="mini" onClick={async () => toast((await copyText(made.token)) ? '복사했습니다.' : '복사하지 못했습니다.', 'info')}>복사</button>
        </div>}
        {r.loading ? <Spinner /> : r.error ? <ErrorBox error={r.error} onRetry={r.reload} /> : (r.data || []).length > 0 && (
          <div style={{ marginTop: 10 }}>{(r.data || []).map((t) => (
            <div key={t.id} class="pref-row" style={{ borderTop: '1px solid var(--line)', gap: 10 }}>
              <span style={{ minWidth: 0 }}>
                <b>{t.name}</b> {t.scope === 'admin' && <Pill>관리자</Pill>} <span class="m muted">…{t.hint}</span><br />
                <span class="muted" style={{ fontSize: 12 }}>{t.expired ? <Pill>만료</Pill> : `만료 ${fmtDate(t.expiresAt).slice(0, 10)}`} · {t.lastUsedAt ? `마지막 사용 ${fmtDate(t.lastUsedAt).slice(0, 10)}` : '안 씀'}</span>
              </span>
              <button class="btn sm ghost" style={{ flexShrink: 0 }} onClick={() => remove(t.id, t.name)}>{t.expired ? '지우기' : '폐기'}</button>
            </div>
          ))}</div>
        )}
      </div>
    </>
  );
}

function SubjectPrefs() {
  const m = manifest.value;
  if (!m) return <Spinner />;
  const hidden = hiddenSet.value;
  const groups = new Map<string, { label: string; list: SubjectNode[]; order: number }>();
  m.subjects.forEach((s) => {
    const key = s.grade == null ? 'x' : `${s.grade}-${s.semester}`;
    const label = s.grade == null ? '미분류' : `${gradeLabel(s.grade)} ${semLabel(s.semester ?? 1)}`;
    if (!groups.has(key)) groups.set(key, { label, list: [], order: s.grade == null ? 999 : s.grade * 10 + (s.semester ?? 0) });
    groups.get(key)!.list.push(s);
  });
  const save = async (changes: { subject: string; hidden: boolean }[]) => {
    const old = prefs.value;
    const map = new Map(old.map((p) => [p.subject, p.hidden]));
    changes.forEach((c) => map.set(c.subject, c.hidden));
    prefs.value = [...map].map(([subject, h]) => ({ subject, hidden: h }));
    try {
      // 응답이 전체 목록이든 바뀐 것만이든 합쳐서 반영
      const res = await api.setPrefs(changes);
      const merged = new Map(prefs.value.map((p) => [p.subject, p.hidden]));
      res.forEach((p) => merged.set(p.subject, p.hidden));
      prefs.value = [...merged].map(([subject, h]) => ({ subject, hidden: h }));
    } catch (e) { prefs.value = old; toast((e as Error).message, 'err'); }
  };
  return (
    <>
      <div class="sec">과목 표시</div>
      <p class="note" style={{ padding: '0 4px 10px' }}>끈 과목은 홈 목록에서 빠져요. 리더보드와 기록에는 영향 없음. 새 과목은 처음엔 켜져 있어요.</p>
      {[...groups.values()].sort((a, b) => a.order - b.order).map((g) => (
        <div key={g.label} class="panel" style={{ paddingTop: 12, paddingBottom: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingBottom: 4 }}>
            <b style={{ fontSize: 13 }}>{g.label}</b>
            <span class="links">
              <button onClick={() => save(g.list.map((s) => ({ subject: s.subject, hidden: false })))}>전부 표시</button>
              <button onClick={() => save(g.list.map((s) => ({ subject: s.subject, hidden: true })))}>전부 숨김</button>
            </span>
          </div>
          {g.list.sort((a, b) => a.subject.localeCompare(b.subject, 'ko')).map((s) => (
            <label key={s.subject} class="pref-row" style={{ cursor: 'pointer', borderTop: '1px solid var(--line)' }}>
              <span style={hidden.has(s.subject) ? { color: 'var(--sub)' } : undefined}>{s.subject} <span class="m muted">{s.exams.join(' · ')}</span></span>
              <span class="switch"><input type="checkbox" role="switch" aria-label={`${s.subject} 표시`} checked={!hidden.has(s.subject)} onChange={(e) => save([{ subject: s.subject, hidden: !(e.target as HTMLInputElement).checked }])} /></span>
            </label>
          ))}
        </div>
      ))}
    </>
  );
}

function KeySettings() {
  const [draft, setDraft] = useState<Record<KeyAct, string[]>>(() => JSON.parse(JSON.stringify(keyMap.value)));
  const [wait, setWait] = useState<KeyAct | null>(null);
  const [warn, setWarn] = useState('');
  useEffect(() => {
    if (!wait) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation();
      if (e.code === 'Escape') { setWait(null); return; }
      const code = e.code;
      if (!code || KEY_BLOCKED.includes(code)) { setWarn(keyName(code || e.key) + ' 키는 지정할 수 없습니다. (Enter는 다음 문제 진행 전용)'); return; }
      const other = KEY_ACTIONS.find((a) => a.id !== wait && (draft[a.id] || []).includes(code));
      if (other) { setWarn(`${keyName(code)} 키는 이미 "${other.label}"에 지정되어 있습니다. 먼저 거기서 지우세요.`); setWait(null); return; }
      const n = { ...draft, [wait]: draft[wait].includes(code) ? draft[wait] : [...draft[wait], code] };
      setDraft(n); setWait(null); setWarn('');
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [wait, draft]);
  return (
    <>
      <div class="sec">정답 고르기 단축키</div>
      <p class="note" style={{ padding: '0 4px 10px' }}>키 위치 기준이라 한/영 상태와 상관없어요. Enter는 다음으로 넘어가기 전용. 대결 아이템 키는 실시간 대결 아이템전에서만 써요.</p>
      <div class="panel">
      <div class="legacy-practice">
        {KEY_ACTIONS.map((a) => (
          <div key={a.id} class="key-row">
            <span class="lbl">{a.label}</span>
            {draft[a.id].map((c, i) => <span key={c} class="key-chip">{keyName(c)}<button aria-label={`${keyName(c)} 키 빼기`} onClick={() => setDraft({ ...draft, [a.id]: draft[a.id].filter((_, j) => j !== i) })}>✕</button></span>)}
            <button class={'key-add' + (wait === a.id ? ' wait' : '')} onClick={() => setWait(wait === a.id ? null : a.id)}>{wait === a.id ? '키를 누르세요…' : '+ 추가'}</button>
          </div>
        ))}
        <div class="key-warn">{warn}</div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button class="primary-btn" style={{ flex: 1 }} onClick={() => { saveKeys(draft); toast('단축키를 저장했습니다.', 'ok'); }}>저장</button>
        <button class="btn ghost" style={{ minHeight: 56 }} onClick={() => setDraft(JSON.parse(JSON.stringify(KEY_DEFAULT)))}>기본값으로</button>
      </div>
      </div>
    </>
  );
}
