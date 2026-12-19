// 끝없이 풀기: 과목 화면에서 들어가는 칸(컴퓨터 · 휴대폰)과 범위 고르는 창(시안 B안)
import { useEffect, useMemo, useState } from 'preact/hooks';
import { compactKinds, endlessKindLabel, endlessKindsOf, endlessUnitsFor, followUnits, kindIn, type EndlessPool, type EndlessSummary, type Exam } from '@quiz/core';
import { api } from '../api.ts';
import { navigate } from '../lib/router.ts';
import { unitSort } from '../lib/util.ts';
import { agoAt } from '../lib/progress.ts';
import { countRange, ENDLESS_TYPES, endlessUrl, kindsLine, loadLast, loadPool, memOf, type LastRun, type Range } from '../lib/endless.ts';
import { Dialog } from './Dialog.tsx';

function useEndlessSummary(subject: string, exam: Exam) {
  const [s, setS] = useState<EndlessSummary | null>(null);
  useEffect(() => {
    let live = true; setS(null);
    api.endlessSummary(subject, exam).then((x) => { if (live) setS(x); }, () => { /* 숫자 없이도 들어갈 수 있다 */ });
    return () => { live = false; };
  }, [subject, exam]);
  return s;
}
const lastLine = (l: LastRun) => `${l.kinds.length ? kindsLine(l.kinds) + ' · ' : ''}${l.units.length > 3 ? `${l.units.slice(0, 3).join(' · ')} 외 ${l.units.length - 3}개` : l.units.join(' · ')} · ${l.n}문제 · ${agoAt(l.at)}`;

/** 컴퓨터: 과목 화면 오른쪽 칸(오늘의 복습 아래) */
export function EndlessCard({ subject, exam }: { subject: string; exam: Exam }) {
  const s = useEndlessSummary(subject, exam);
  const [open, setOpen] = useState(false);
  const last = loadLast(subject, exam);
  if (s && !s.total) return null;
  return <>
    <div class="endless-card">
      <span class="k">끝없이 풀기</span>
      <span class="v">이 과목 전체 문제를 계속 이어서</span>
      <span class="nums"><span>전체 <b>{s?.total ?? '…'}</b></span><span>안 푼 <b>{s?.todo ?? '…'}</b></span><span>틀린 <b class="ng">{s?.wrong ?? '…'}</b></span></span>
      <button type="button" class="go" onClick={() => setOpen(true)}><span>범위 고르고 시작</span><span class="m">→</span></button>
      {last && <span class="last">지난번 · {lastLine(last)} <a href={endlessUrl(subject, exam, last)}>같은 범위로 다시</a></span>}
    </div>
    {open && <EndlessStart subject={subject} exam={exam} onClose={() => setOpen(false)} />}
  </>;
}

/** 휴대폰: 오늘의 복습 바로 아래 큰 단추 */
export function EndlessButton({ subject, exam }: { subject: string; exam: Exam }) {
  const s = useEndlessSummary(subject, exam);
  const [open, setOpen] = useState(false);
  if (s && !s.total) return null;
  return <>
    <a class="bigbtn endless" href="#" style={{ marginBottom: 12 }} onClick={(e) => { e.preventDefault(); setOpen(true); }}>
      <span><span class="k">끝없이 풀기{s ? <> · 안 푼 <b>{s.todo}</b> · 틀린 <b>{s.wrong}</b></> : ''}</span><span class="v">이 과목 전체 문제 계속 풀기</span></span>
      <span class="arr sage">→</span>
    </a>
    {open && <EndlessStart subject={subject} exam={exam} onClose={() => setOpen(false)} />}
  </>;
}

/** 범위 고르는 창: 분류 · 장 · 유형 칩, '약한 것부터' 스위치. 과목은 지금 보던 과목 */
export function EndlessStart({ subject, exam, onClose }: { subject: string; exam: Exam; onClose: () => void }) {
  const [pool, setPool] = useState<EndlessPool | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { let live = true; loadPool(subject, exam, 0).then((p) => { if (live) setPool(p); }, (e: Error) => { if (live) setErr(e.message); }); return () => { live = false; }; }, [subject, exam]);
  const kinds = useMemo(() => pool ? endlessKindsOf(pool.items) : [], [pool]);
  const unitsOf = (ks: string[]) => pool ? endlessUnitsFor(pool.items, ks).sort(unitSort) : [];
  const types = useMemo(() => pool ? ENDLESS_TYPES.filter((x) => pool.items.some((i) => i.type === x.t)) : [], [pool]);
  const mem = useMemo(() => memOf(pool?.state ?? []), [pool]);
  // 창 안에서는 분류를 늘 펼친 목록으로 들고 있다(전체 = 있는 분류 전부). 시작할 때 전체면 주소에서 뺀다
  const [r, setR] = useState<Range | null>(null);
  // 처음 값: 지난번 범위(지금도 있는 분류 · 장 · 유형만) → 없으면 전체
  useEffect(() => {
    if (!pool) return;
    const last = loadLast(subject, exam);
    const k = last?.kinds.filter((x) => kinds.includes(x)) ?? [];
    const ks = k.length ? k : kinds;
    const avail = unitsOf(ks);
    const u = last?.units.filter((x) => avail.includes(x)) ?? [], t = last?.types.filter((x) => types.some((y) => y.t === x)) ?? [];
    setR({ kinds: ks, units: u.length ? u : avail, types: t.length ? t : types.map((x) => x.t), weak: last?.weak ?? true });
  }, [pool]); // eslint-disable-line react-hooks/exhaustive-deps
  const units = r ? unitsOf(r.kinds) : [];
  const c = pool && r ? countRange(pool.items, mem, r) : null;
  const toggle = (k: 'units' | 'types', v: string) => setR((x) => {
    if (!x) return x;
    const has = x[k].includes(v);
    if (has && x[k].length === 1) return x;   // 하나는 남긴다
    return { ...x, [k]: has ? x[k].filter((y) => y !== v) : [...x[k], v] };
  });
  // 분류를 바꾸면 장도 따라간다: 장을 모두 골라 두었으면 새 분류의 장 모두, 아니면 새 분류에 없는 장은 뺀다
  const setKinds = (next: string[]) => setR((x) => x && ({ ...x, kinds: next, units: followUnits(x.units, unitsOf(x.kinds), unitsOf(next)) }));
  const toggleKind = (v: string) => {
    if (!r) return;
    const has = r.kinds.includes(v);
    if (has && r.kinds.length === 1) return;
    setKinds(has ? r.kinds.filter((y) => y !== v) : kinds.filter((y) => y === v || r.kinds.includes(y)));
  };
  const start = () => { if (r && c?.n) navigate(endlessUrl(subject, exam, { ...r, kinds: compactKinds(r.kinds, kinds) })); };
  const kindN = (k: string) => pool!.items.filter((i) => i.kind === k && (!r || r.types.includes(i.type))).length;
  const unitN = (u: string) => pool!.items.filter((i) => i.unit === u && (!r || (kindIn(i, r.kinds) && r.types.includes(i.type)))).length;
  return (
    <Dialog label="끝없이 풀기" onClose={onClose} cls="edlg">
      <div onKeyDown={(e) => { if (e.key === 'Enter' && !e.isComposing && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); start(); } }}>
        <button type="button" class="close" aria-label="닫기" onClick={onClose}>×</button>
        <h2>끝없이 풀기</h2>
        <p>{subject} · 그만둘 때까지 계속 나와요. 10문제마다 저장돼요.</p>
        {err && <div class="banner err" style={{ marginTop: 12 }}>{err}</div>}
        {!pool && !err && <p class="note" style={{ marginTop: 16 }}>범위를 불러오는 중…</p>}
        {pool && r && c && <>
          <div class="egrp">
            <div class="lab2"><span>분류</span><span class="muted">여러 개 고를 수 있어요</span></div>
            <div class="pick-chips">
              {kinds.map((k) => <button type="button" key={k} class={r.kinds.includes(k) ? 'on' : ''} aria-pressed={r.kinds.includes(k)} onClick={() => toggleKind(k)}>{endlessKindLabel(k)}<span class="m">{kindN(k)}</span></button>)}
              <button type="button" onClick={() => setKinds(kinds)}>전체</button>
            </div>
          </div>
          <div class="egrp">
            <div class="lab2"><span>장</span><span class="muted">여러 개 고를 수 있어요</span></div>
            <div class="pick-chips">
              {units.map((u) => <button type="button" key={u} class={r.units.includes(u) ? 'on' : ''} aria-pressed={r.units.includes(u)} onClick={() => toggle('units', u)}>{u}<span class="m">{unitN(u)}</span></button>)}
              <button type="button" onClick={() => setR({ ...r, units })}>전체</button>
            </div>
          </div>
          <div class="egrp">
            <div class="lab2"><span>유형</span><span class="muted">서술형은 빠져요</span></div>
            <div class="pick-chips">
              {types.map((x) => <button type="button" key={x.t} class={r.types.includes(x.t) ? 'on' : ''} aria-pressed={r.types.includes(x.t)} onClick={() => toggle('types', x.t)}>{x.label}</button>)}
            </div>
          </div>
          <label class="sw">
            <span><span class="t">약한 것부터</span><span class="d">{r.weak ? '안 푼 → 틀린 → 보고 맞힌 → 찍은 문제 먼저, 맞힌 문제는 뒤로' : '기록과 상관없이 모두 섞어서'}</span></span>
            <span class="switch"><input type="checkbox" checked={r.weak} onChange={(e) => setR({ ...r, weak: (e.target as HTMLInputElement).checked })} /></span>
          </label>
          <p class="cnt"><b>{c.n}</b>문항 · 안 푼 <b>{c.new}</b> · 틀린 <b class="ng">{c.wrong}</b>{c.peek > 0 && <> · 보고 맞힌 <b>{c.peek}</b></>} · 찍은 <b>{c.guess}</b></p>
          <button type="button" class="primary-btn split" disabled={!c.n} onClick={start}>시작하기<span class="m">Enter →</span></button>
        </>}
      </div>
    </Dialog>
  );
}
