// 실시간 대결 화면 (시안 battle-2026-12-18): 로비 → 대기실 → 경기 → 결과. 방식 A 동시 답 점수전 · B 먼저 맞히기 · C 생존전 · D 아이템전(BattleItems.tsx).
// 방 · 경기 상태는 lib/battle.ts(웹소켓). 정답 · 해설은 서버가 공개할 때만 온다. 대결 기록은 열공 점수 · 리더보드에 들어가지 않는다.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  BATTLE_BASE, BATTLE_BONUS, BATTLE_CHAT_MAX, BATTLE_ITEM_INFO, battleScored, BATTLE_MAX_MIN, BATTLE_MODE_INFO, BATTLE_MODES, BATTLE_REVEAL_MS, BATTLE_SEC, BATTLE_DROP_MS, battleEstMin,
  BATTLE_MIX_INFO, BATTLE_MIX_KINDS, BATTLE_MIX_SHARES, BATTLE_ORDER_INFO, BATTLE_ORDERS, BATTLE_SHARE_LABEL, battleMixLabel, battleMixOf, battleMixSummary, battleQuota,
  type BattleConfig, type BattleMixKind, type BattleMixShare, type BattleOrder, type BattleMode, type BattlePool, type BattleRoomSummary, type BattleRoomView, type BattleScope, type BattleScore, type Exam,
} from '@quiz/core';
import { api, ApiError } from '../api.ts';
import { manifest, me, toast } from '../state.ts';
import { navigate, qs } from '../lib/router.ts';
import { battle, bSend, enterRoom, leaveRoom, detachRoom, reconnectNow, type BattleUi } from '../lib/battle.ts';
import { useLive, initial } from '../lib/live.ts';
import { StudyingAll } from '../components/Live.tsx';
import { Spinner } from '../components/common.tsx';
import { Dialog } from '../components/Dialog.tsx';
import { RichText } from '../components/RichText.tsx';
import { symText } from '../components/SymText.tsx';
import { keyAction, keyEventUsable, keyHintText, type KeyAct } from '../lib/keys.ts';
import { BlurVeil, GainStrip, HeldIcons, ItemBar, ItemIcon, TimeWait, UseFeed } from './BattleItems.tsx';

/** 설정의 단축키 글자 (일반 풀이와 같은 표시) */
const KeyHint = ({ act }: { act: KeyAct }) => { const t = keyHintText(act); return t ? <span class="key-hint">{t}</span> : null; };

const fmt = (n: number) => n.toLocaleString('ko-KR');
const sec1 = (ms: number | null | undefined) => (ms == null ? '' : (ms / 1000).toFixed(1) + '초');
const examShort = (e: Exam) => e.replace('고사', '');
const TYPE_LABEL = { ox: 'OX', choice: '객관식', short: '단답' } as const;
const modeName = (m: BattleMode) => BATTLE_MODE_INFO[m].name;
const ModeTag = ({ m }: { m: BattleMode }) => <span class="mtag"><i>{BATTLE_MODE_INFO[m].letter}</i>{modeName(m)}</span>;

function Av({ nick, cls }: { nick: string; cls?: string }) {
  return <span class={'av' + (cls ? ' ' + cls : '')} aria-hidden="true">{initial(nick)}</span>;
}

// ── 시간 표시 ──
// 큰 화면(GameScreen 등)을 틱마다 다시 그리지 않는다. 숫자는 작은 컴포넌트가 자기 상태로 스스로 다시 그리고,
// 시간 원 · 막대는 CSS 애니메이션(남은 시간 = 길이, 지난 시간 = 음수 지연)이라 메인 스레드가 바빠도 줄어든다.

/** until 이 지날 때까지 ms 마다 지금 시각으로 다시 그리기 (그 컴포넌트만) */
export function useNowUntil(until: number, ms = 250): number {
  const [now, setNow] = useState(Date.now);
  const on = until > now;
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [on, until, ms]);
  return now;
}
/** 남은 초 (올림). min 아래로는 안 내려감 */
export function Secs({ until, min = 0 }: { until: number; min?: number }) {
  const now = useNowUntil(until);
  return <>{Math.max(min, Math.ceil((until - now) / 1000))}</>;
}
/** 시각 at 이 되면 한 번 다시 그리게 하기 (2초 잠금 풀림 등) */
function useWakeAt(at: number | null | undefined) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (at == null) return;
    const d = at - Date.now();
    if (d <= 0) return;
    const t = setTimeout(() => setN((x) => x + 1), d + 15);
    return () => clearTimeout(t);
  }, [at]);
}
/** CSS 애니메이션 변수: --dur 전체 길이, --dd 이미 지난 만큼 음수 지연, --hd 남은 hurryMs 가 되는 시각까지 지연.
 *  until 이 바뀌면 요소 key 를 바꿔 애니메이션을 처음부터 다시 건다(지연만 바꾸면 시작 시각이 어긋남). */
export function useDrainVars(until: number, dur: number, hurryMs?: number) {
  return useMemo(() => {
    const left = Math.max(0, Math.min(dur, until - Date.now()));
    return { '--dur': dur + 'ms', '--dd': -(dur - left) + 'ms', '--hd': (hurryMs == null ? 864e5 : left - hurryMs) + 'ms' } as Record<string, string>;
  }, [until, dur, hurryMs]);
}
const RING_C = (2 * Math.PI * 26).toFixed(1);
/** 줄어드는 시간 원. until 이 없으면(공개 등) 멈춘 원 + label */
function TimerRing({ until, dur, hurryMs, label }: { until: number | null; dur: number; hurryMs?: number; label?: ComponentChildren }) {
  const vars = useDrainVars(until ?? 0, dur, hurryMs);
  const run = until != null;
  return (
    <div key={run ? 'r' + until : 'stop'} class={'ring' + (run ? ' run' : ' done')} style={run ? vars : undefined}>
      <svg viewBox="0 0 60 60"><circle class="bgc" cx="30" cy="30" r="26" /><circle class="fgc" cx="30" cy="30" r="26" stroke-dasharray={RING_C} stroke-dashoffset={run ? '0' : RING_C} /></svg>
      <span class="sec2">{run ? <Secs until={until} /> : label}</span>
    </div>
  );
}
/** 줄어드는 막대 (transform: scaleX 라 컴포지터에서 그림). until 이 없으면 빈 막대 */
function TimerBar({ until, dur, hurryMs, cls }: { until: number | null; dur: number; hurryMs?: number; cls: string }) {
  const vars = useDrainVars(until ?? 0, dur, hurryMs);
  const run = until != null;
  return <div key={run ? 'b' + until : 'stop'} class={cls + (run ? ' run' : ' done')} style={run ? vars : undefined}><i /></div>;
}
/** 3 · 2 · 1 (숫자가 바뀔 때마다 pop 애니메이션 다시) */
function Countdown({ until }: { until: number }) {
  const now = useNowUntil(until, 100);
  const left = Math.max(1, Math.ceil((until - now) / 1000));
  return <><div class="cd" key={left}>{left}</div></>;
}

// ───────── 1. 로비 ─────────
export function BattleLobby() {
  const [rooms, setRooms] = useState<BattleRoomSummary[] | null>(null);
  const [filter, setFilter] = useState('');
  const [making, setMaking] = useState(false);
  const [code, setCode] = useState('');
  const live = useLive();
  useEffect(() => {
    let alive = true;
    const load = () => { if (document.visibilityState !== 'hidden') api.battleRooms().then((r) => { if (alive) setRooms(r); }).catch(() => { /* 다음에 */ }); };
    load();
    const t = setInterval(load, 5000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const subjects = [...new Set((rooms ?? []).map((r) => r.subject))];
  const list = (rooms ?? []).filter((r) => !filter || r.subject === filter);
  const join = (e: Event) => {
    e.preventDefault();
    const v = code.trim();
    if (!/^\d{4}$/.test(v)) { toast('방 번호 4자리를 넣어 주세요', 'err'); return; }
    navigate('/battle/' + v);
  };
  const watchCode = () => {
    const v = code.trim();
    if (!/^\d{4}$/.test(v)) { toast('방 번호 4자리를 넣어 주세요', 'err'); return; }
    navigate('/battle/' + v + '/watch');
  };
  return <>
    <section class="phead"><div class="phead-in">
      <h1>실시간 대결</h1>
      <p class="lead">친구들과 같은 문제를 동시에 풀고 겨뤄요. 점수전 · 먼저 맞히기 · 생존전 · 아이템전 중에서 골라요. 대결 기록은 열공 점수에 들어가지 않아요.</p>
    </div></section>
    <div class="page"><div class="deskcols"><div>
      <button class="primary-btn split sage mob-make" onClick={() => setMaking(true)}>새 대결 방 만들기<span class="m m2">→</span></button>
      <div class="lobby-filter">
        <div class="sec">열린 방<span class="m" style={{ marginLeft: 8 }}>{list.length}</span></div>
        {subjects.length > 1 && (
          <div class="pick-chips">
            <button class={!filter ? 'on' : ''} onClick={() => setFilter('')}>전체</button>
            {subjects.map((s) => <button key={s} class={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>{s}</button>)}
          </div>
        )}
      </div>
      {rooms === null && <Spinner />}
      {rooms && !list.length && <p class="room-empty">지금 열린 방이 없어요. 새 방을 만들고 방 번호를 친구에게 알려 주세요.</p>}
      <div class="rows">
        {list.map((r) => {
          const q = r.queue ?? 0, play = r.state !== 'waiting', full = r.count + q >= r.max;
          return (
            <div key={r.no} class={'room-row' + (play ? ' playing' : '')}>
              <div class="rno">{r.no}<small>방 번호</small></div>
              <div class="rinfo"><b>{r.name}</b><span class="d">{r.subject} · {examShort(r.exam)} · {r.scopeLabel}</span>
                <span class="meta"><ModeTag m={r.mode} />{r.mix && BATTLE_MIX_INFO[r.mix.kind] && <span class="mixtag">{BATTLE_MIX_INFO[r.mix.kind].name} 많이</span>}<span><span class="m">{r.n}</span>문제</span><span>문항당 <span class="m">{r.sec}</span>초</span>{play && <span class="pill">경기 중 {r.qi}/{r.total}{r.alive != null ? ` · 남은 ${r.alive}명` : ''}</span>}</span></div>
              <div class="rppl"><span class="avs">{r.faces.slice(0, 4).map((n) => <Av key={n} nick={n} cls="s" />)}</span><span><span class="m">{r.count}</span>/{r.max}명{q > 0 && <span class="bq-n"> · 대기 {q}</span>}</span></div>
              <div class="rbtns">{r.watch !== false && <a class="btn ghost sm" href={'/battle/' + r.no + '/watch'} title="참가하지 않고 큰 화면으로 구경해요">중계 보기</a>}
                {full ? <button class="btn ghost sm" disabled title={play ? '참가자와 다음 판 대기자로 자리가 다 찼어요' : '최대 인원이 다 찼어요'}>꽉 찼어요</button>
                  : play ? <a class="btn sm" href={'/battle/' + r.no} title="이번 판은 구경하고, 끝나면 대기실에서 참가자가 돼요">대기로 들어가기</a>
                  : <a class="btn sm" href={'/battle/' + r.no}>들어가기</a>}</div>
            </div>
          );
        })}
      </div>
      <p class="note" style={{ padding: '4px 4px 0' }}>경기 중인 방은 다음 판 대기로 들어가 이번 판을 구경하다가, 끝나면 참가자가 돼요(대기자도 자리를 차지해요). 방은 아무도 없으면 바로 닫혀요.</p>
    </div><aside>
      <div class="make-card"><span class="k">과목 · 범위 · 방식을 고르고 친구를 부르세요</span><span class="v">새 대결 방 만들기</span>
        <button class="go" onClick={() => setMaking(true)}>방 만들기 <span class="m">→</span></button></div>
      <div class="panel side-card"><div class="side-head">방 번호로 들어가기<span class="m m2">숫자 4자리</span></div>
        <form class="code-join" onSubmit={join}><input class="input m" inputMode="numeric" maxLength={4} placeholder="0000" aria-label="방 번호" value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value.replace(/\D/g, ''))} /><button class="btn">들어가기</button><button type="button" class="btn ghost" onClick={watchCode} title="참가하지 않고 큰 화면으로 구경해요">중계</button></form>
        <p class="note" style={{ marginTop: 8 }}>목록에 숨긴 방도 번호로 들어갈 수 있어요. 경기 중이면 다음 판 대기로 들어가요.</p></div>
      <StudyingAll live={live} m={manifest.value} />
      <RulePanel />
    </aside></div></div>
    {making && <MakeDialog onClose={() => setMaking(false)} onSubmit={async (cfg) => {
      try { const r = await api.battleCreate(cfg); navigate('/battle/' + r.no); }
      catch (e) { toast(e instanceof ApiError ? e.message : '방을 만들지 못했어요.', 'err'); }
    }} />}
  </>;
}

function RulePanel() {
  return (
    <div class="panel side-card"><div class="side-head">방식 3가지<span class="m m2">방 만들 때 골라요</span></div><ul class="rule-list modes3">
      <li><span class="m">A</span><span><strong>동시 답 점수전</strong> — 모두 답을 내고 시간이 끝나면 공개. 맞히면 <b>{BATTLE_BASE}</b>점 + 남은 시간 보너스 최대 <b>{BATTLE_BONUS}</b>점.</span></li>
      <li><span class="m">B</span><span><strong>먼저 맞히기</strong> — 가장 먼저 맞힌 한 사람만 <b>100</b>점, 그 순간 공개. 기회는 문항당 한 번, 틀리면 그 문항은 잠겨요(감점 없음). 문제가 뜨고 2초 뒤부터 답할 수 있어요.</span></li>
      <li><span class="m">C</span><span><strong>생존전</strong> — 틀리거나 못 내면 탈락하고 구경해요. 남은 사람이 모두 틀린 문항은 아무도 탈락하지 않아요. 마지막 한 명이 이겨요.</span></li></ul></div>
  );
}

// 숫자 칸 (−/+ 버튼): 칠 때마다 검사(범위 밖이면 빨간 테두리), 칸을 벗어나거나 Enter 면 범위 안으로 맞추고 이유를 알려 준다
function NumField({ label, unit, value, min, max, disabled, note, onChange }: {
  label: string; unit: string; value: number; min: number; max: number; disabled?: boolean; note?: string;
  onChange: (v: number, note?: string) => void;
}) {
  const [text, setText] = useState(String(value));
  const [bad, setBad] = useState(false);
  useEffect(() => { setText(String(value)); setBad(false); }, [value]);
  const unitWord = unit === '문제' ? '문제라' : '명이라';
  const commit = (cur: string) => {
    const raw = cur.replace(/\D/g, '');
    let v = raw === '' ? value : Number(raw), why: string | undefined;
    if (v > max) { why = `최대 ${fmt(max)}${unitWord} ${fmt(max)}로 맞췄어요`; v = max; }
    else if (v < min) { why = `최소 ${min}${unitWord} ${min}로 맞췄어요`; v = min; }
    setText(String(v)); setBad(false);
    onChange(v, why);
  };
  return <>
    <div class={'numf' + (bad ? ' bad' : '')}>
      <button type="button" class="stp" aria-label={label + ' 하나 줄이기'} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <input class="input m" type="text" inputMode="numeric" autoComplete="off" aria-label={label} disabled={disabled} value={disabled ? '' : text}
        onInput={(e) => {
          const el = e.target as HTMLInputElement;
          const raw = el.value.replace(/\D/g, '');
          if (raw !== el.value) el.value = raw;
          setText(raw);
          const v = Number(raw), ok = raw !== '' && v >= min && v <= max;
          setBad(!ok);
          if (ok) onChange(v);
        }}
        onBlur={(e) => commit((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit((e.target as HTMLInputElement).value); } }} />
      <button type="button" class="stp" aria-label={label + ' 하나 늘리기'} disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      <span class="lim">최대 <b class="m">{fmt(max)}</b>{unit}</span>
    </div>
    {disabled ? <p class="fhint">범위를 먼저 골라 주세요</p>
      : bad ? <p class="fhint err">{min} ~ {fmt(max)} 사이 숫자로 넣어 주세요</p>
      : note ? <p class="fhint fix">{note}</p> : null}
  </>;
}

// 방 만들기 · 설정 바꾸기 창
type Draft = {
  subject: string; exam: Exam; kind: BattleScope['kind']; units: string[]; paths: string[]; n: number; sec: number; max: number; mode: BattleMode; visible: boolean; watch: boolean;
  mix: BattleMixKind; share: BattleMixShare; order: BattleOrder;
};
type MixCnt = { wrong: number; new: number; hard: number };

// 출제 성향 묶음 (시안 battle-mix-2026-12-19): 무엇을 더 많이 · 얼마나 · 순서 + 미리보기 (개수만)
function MixGroup({ d, up, avail, cnt, people }: { d: Draft; up: (p: Partial<Draft>) => void; avail: number | null; cnt: MixCnt | null; people: number }) {
  const even = d.mix === 'even';
  const many = people > 1;
  const word = d.mix === 'wrong' ? (many ? '방 사람들이' : '내가') + ' 틀린 문제' : d.mix === 'new' ? (many ? '방 사람 아무도' : '내가') + ' 안 푼 문제' : '전체 오답률이 높은 문제';
  const ord = <span class="ord">순서: <b class="t">{BATTLE_ORDER_INFO[d.order].name}</b> — {BATTLE_ORDER_INFO[d.order].d}</span>;
  let prev;
  if (!avail) prev = <span>범위를 먼저 골라 주세요</span>;
  else if (even) prev = <><span>범위 안 <b>{fmt(avail)}</b>문항에서 <b>{fmt(d.n)}</b>문제를 고르게 무작위로 골라요.</span>{ord}</>;
  else if (!cnt) prev = <><span>세는 중…</span>{ord}</>;
  else {
    const k = cnt[d.mix as Exclude<BattleMixKind, 'even'>], quota = battleQuota(d.n, { kind: d.mix, share: d.share }), take = Math.min(k, quota);
    prev = <>
      {k === 0 ? <span>이 범위에서 {word}가 아직 없어요 → <b>{fmt(d.n)}</b>문제 모두 무작위로 골라요.</span>
        : <span>이 범위에서 {word} <b>{fmt(k)}</b>개 → 이번 판 <b>{fmt(d.n)}</b>문제 중 약 <b>{fmt(take)}</b>문제</span>}
      {k > 0 && k < quota && <span class="short">{word}가 몫(약 {fmt(quota)}문제)보다 적어요. {fmt(k)}문제를 다 넣고, 모자란 {fmt(quota - k)}자리는 무작위로 채워요.</span>}
      {ord}
      {d.mix !== 'hard' && <span class="who-n">{many ? `지금 방에 있는 ${people}명 기록을 합쳐 셌어요. 시작할 때 다시 세요.` : '지금은 나만 있어서 내 기록으로 셌어요. 사람이 들어오면 시작할 때 다시 세요.'}</span>}
    </>;
  }
  return (
    <div class="egrp mixg"><div class="lab2">출제 성향<span class="muted">누가 무엇을 틀렸는지는 보이지 않아요</span></div>
      <div class="mix-sub">무엇을 더 많이</div>
      <div class="mix-kinds">{BATTLE_MIX_KINDS.map((k) => (
        <button type="button" key={k} class={'mix-opt' + (d.mix === k ? ' on' : '')} aria-pressed={d.mix === k} onClick={() => up({ mix: k })}>
          <span class="t">{BATTLE_MIX_INFO[k].name}{k === 'even' && <i>기본</i>}</span><span class="d">{BATTLE_MIX_INFO[k].d}</span></button>
      ))}</div>
      <p class="pick-desc mix-desc">{BATTLE_MIX_INFO[d.mix].d}</p>
      <div class="mix-sub">얼마나<span class="muted">{even ? '골고루일 땐 고르지 않아요' : `이번 판 문제 중 ${BATTLE_MIX_INFO[d.mix].name} 비율`}</span></div>
      <div class="pick-chips">{BATTLE_MIX_SHARES.map((v) => <button type="button" key={v} class={d.share === v ? 'on' : ''} disabled={even} onClick={() => up({ share: v })}>{BATTLE_SHARE_LABEL[v]} <span class="pct">약 {v}%</span></button>)}</div>
      <div class="mix-sub">순서</div>
      <div class="pick-chips">{BATTLE_ORDERS.map((v) => <button type="button" key={v} class={d.order === v ? 'on' : ''} onClick={() => up({ order: v })}>{BATTLE_ORDER_INFO[v].name}</button>)}</div>
      <div class="mix-prev">{prev}</div>
    </div>
  );
}

function MakeDialog({ initial: init, edit, roomNo, onClose, onSubmit }: { initial?: BattleConfig; edit?: boolean; roomNo?: string; onClose: () => void; onSubmit: (c: BattleConfig) => void | Promise<void> }) {
  const m = manifest.value;
  const subjects = (m?.subjects ?? []).filter((s) => s.exams.length);
  const first = subjects[0];
  const [d, setD] = useState<Draft>(() => ({
    subject: init?.subject ?? first?.subject ?? '', exam: init?.exam ?? first?.exams[first.exams.length - 1] ?? '기말고사',
    kind: init?.scope.kind ?? 'all', units: init?.scope.kind === 'unit' ? init.scope.units : [], paths: init?.scope.kind === 'set' ? init.scope.paths : [],
    n: init?.n ?? 10, sec: init?.sec ?? 15, max: init?.max ?? 8, mode: init?.mode ?? 'score', visible: init?.visible ?? true, watch: init?.watch !== false,
    ...(() => { const x = battleMixOf(init); return { mix: x.mix.kind, share: x.mix.share, order: x.order }; })(),
  }));
  const [notes, setNotes] = useState<{ n?: string; max?: string }>({});
  const [pool, setPool] = useState<BattlePool | null>(null);
  const [busy, setBusy] = useState(false);
  const node = subjects.find((s) => s.subject === d.subject);
  useEffect(() => {
    if (!d.subject) return;
    setPool(null);
    let alive = true;
    api.battlePool(d.subject, d.exam, roomNo).then((p) => { if (alive) setPool(p); }).catch(() => { if (alive) setPool({ total: 0, units: [], sets: [], users: BATTLE_MAX_MIN }); });
    return () => { alive = false; };
  }, [d.subject, d.exam]);
  const up = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setNotes({}); };
  const chips = <T extends string | number>(list: readonly T[], cur: T, label: (v: T) => string, pick: (v: T) => void) => (
    <div class="pick-chips">{list.map((v) => <button type="button" key={String(v)} class={cur === v ? 'on' : ''} onClick={() => pick(v)}>{label(v)}</button>)}</div>
  );
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const avail = !pool ? null : d.kind === 'all' ? pool.total : d.kind === 'unit' ? pool.units.filter((u) => d.units.includes(u.unit)).reduce((a, u) => a + u.n, 0) : pool.sets.filter((s) => d.paths.includes(s.path)).reduce((a, s) => a + s.n, 0);
  const users = Math.max(BATTLE_MAX_MIN, pool?.users ?? d.max);
  // 출제 성향 미리보기: 고른 범위의 세트별 우선 문제 수를 더한다 (개수만)
  const mixCnt: MixCnt | null = !pool?.mix ? null : pool.sets.reduce((a, s, i) => {
    const on = d.kind === 'all' || (d.kind === 'unit' ? d.units.includes(s.unit) : d.paths.includes(s.path));
    const c = pool.mix!.sets[i];
    return on && c ? { wrong: a.wrong + c.wrong, new: a.new + c.new, hard: a.hard + c.hard } : a;
  }, { wrong: 0, new: 0, hard: 0 });
  // 범위를 바꿔 최대가 줄면 넘는 값은 최댓값으로 (가입자 수도 같음)
  useEffect(() => {
    if (avail && d.n > avail) { setD((x) => ({ ...x, n: avail })); setNotes((x) => ({ ...x, n: `범위에 ${fmt(avail)}문항뿐이라 ${fmt(avail)}문제로 맞췄어요` })); }
  }, [avail]);
  useEffect(() => {
    if (pool && d.max > users) { setD((x) => ({ ...x, max: users })); setNotes((x) => ({ ...x, max: `최대 ${users}명이라 ${users}명으로 맞췄어요` })); }
  }, [pool, users]);
  const scope: BattleScope = d.kind === 'all' ? { kind: 'all' } : d.kind === 'unit' ? { kind: 'unit', units: d.units } : { kind: 'set', paths: d.paths };
  const ok = !!d.subject && !!avail && !busy;
  const submit = async () => {
    if (!ok) return;
    setBusy(true);
    try { await onSubmit({ subject: d.subject, exam: d.exam, scope, n: Math.min(d.n, avail!), sec: d.sec, max: Math.min(d.max, users), mode: d.mode, visible: d.visible, watch: d.watch, mix: { kind: d.mix, share: d.share }, order: d.order }); }
    finally { setBusy(false); }
  };
  const est = battleEstMin(d.n, d.sec);
  const hrs = est > 60 ? <span class="warn-t"> (1시간이 넘어요)</span> : null;
  const sum = avail != null ? <span class="m m2 sum">{d.kind === 'all' ? '쓸 수 있는 문항' : '고른 범위에서 쓸 수 있는 문항'} <b>{fmt(avail)}</b>개</span> : null;
  return (
    // 넓은 화면 배치 (시안 battle-create-wide-2026-12-19 C안): 1100px 이상 2단(무엇을 | 어떻게) · 버튼 줄 고정, 1600px 이상 통째로 확대 — battle.css
    <Dialog label={edit ? '설정 바꾸기' : '방 만들기'} onClose={onClose} cls="mkdlg mk2 mk-b mk-c">
      <button class="close" onClick={onClose} aria-label="닫기">×</button>
      <div class="mk-head">
        <h2>{edit ? '대결 설정 바꾸기' : '대결 방 만들기'}</h2>
        <p>{edit ? '바꾸면 모두 준비가 풀려요.' : `만들면 방 번호가 생기고, 방 이름은 "${me.value?.nickname ?? '나'}의 대결 방"이 돼요. 방장이 시작하면 모두 같은 문제를 풀어요.`}</p>
      </div>
      <div class="mk-body">
        <div class="mk-col mk-what">
          <div class="egrp"><div class="lab2">과목</div>{chips(subjects.map((s) => s.subject), d.subject, (v) => v, (v) => {
            const nd = subjects.find((s) => s.subject === v);
            up({ subject: v, exam: nd && !nd.exams.includes(d.exam) ? nd.exams[nd.exams.length - 1] : d.exam, units: [], paths: [] });
          })}</div>
          <div class="egrp"><div class="lab2">시험</div>{chips(node?.exams ?? [d.exam], d.exam, (v) => v, (v) => up({ exam: v, units: [], paths: [] }))}</div>
          <div class="egrp g-scope"><div class="lab2">범위<span class="muted">OX · 객관식 · 단답만 나와요 (서술형 · 연습 · 숨김 · 신고 문항 빼고)</span></div>
            {chips(['all', 'unit', 'set'] as const, d.kind, (v) => ({ all: '과목 전체 무작위', unit: '특정 장', set: '특정 세트' })[v], (v) => up({ kind: v }))}
            {!pool ? <div class="scope-pick">불러오는 중…</div>
              : d.kind === 'all' ? <div class="scope-pick">{examShort(d.exam)} 범위 안 문제 세트에서 무작위로 골라요.{sum}</div>
              : d.kind === 'unit' ? <div class="scope-pick is-list"><div class="scope-list" tabIndex={0} aria-label="장 목록">{pool.units.map((u) => <label key={u.unit}><input type="checkbox" checked={d.units.includes(u.unit)} onChange={() => up({ units: toggle(d.units, u.unit) })} />{u.unit}<span class="m">{u.n}문항</span></label>)}{!pool.units.length && '쓸 수 있는 문항이 없어요.'}</div>{sum}</div>
              : <div class="scope-pick is-list"><div class="scope-list" tabIndex={0} aria-label="세트 목록">{pool.sets.map((s) => <label key={s.path}><input type="checkbox" checked={d.paths.includes(s.path)} onChange={() => up({ paths: toggle(d.paths, s.path) })} />{s.title}<span class="m">{s.n}문항</span></label>)}{!pool.sets.length && '쓸 수 있는 문항이 없어요.'}</div>{sum}</div>}
          </div>
        </div>
        <div class="mk-col mk-how">
          <div class="egrp g-mode"><div class="lab2">방식</div><div class="mode-list">
            {BATTLE_MODES.map((k) => (
              <button type="button" key={k} class={'mode-opt' + (d.mode === k ? ' on' : '')} onClick={() => up({ mode: k })}><span class="dot" /><span><span class="t">{BATTLE_MODE_INFO[k].letter} · {modeName(k)}</span><span class="d">{BATTLE_MODE_INFO[k].d}</span></span>{d.mode === k ? <span class="pill ok">고름</span> : <span />}</button>
            ))}
          </div><p class="pick-desc mode-desc">{BATTLE_MODE_INFO[d.mode].d}</p></div>
          <MixGroup d={d} up={up} avail={avail} cnt={mixCnt} people={pool?.mix?.people ?? 1} />
          <div class="mk-nums">
            <div class="egrp g-n"><div class="lab2">문제 수<span class="muted">1 ~ 고른 범위의 문항 수</span></div>
              <NumField label="문제 수" unit="문제" value={d.n} min={1} max={Math.max(1, avail ?? d.n)} disabled={avail === 0} note={notes.n}
                onChange={(v, why) => { setD((x) => ({ ...x, n: v })); setNotes(why ? { n: why } : {}); }} /></div>
            <div class="egrp g-sec"><div class="lab2">문항당 제한 시간</div>{chips(BATTLE_SEC, d.sec as typeof BATTLE_SEC[number], (v) => v + '초', (v) => up({ sec: v }))}</div>
            <div class="egrp g-max"><div class="lab2">최대 인원<span class="muted">방장 포함 · 가입자 {users}명까지 (정지 · 삭제 계정 빼고)</span></div>
              <NumField label="최대 인원" unit="명" value={d.max} min={BATTLE_MAX_MIN} max={users} note={notes.max}
                onChange={(v, why) => { setD((x) => ({ ...x, max: v })); setNotes(why ? { max: why } : {}); }} /></div>
            <p class="nums-hint">문제 수는 1 ~ 고른 범위의 문항 수 · 최대 인원은 방장 포함, 가입자 {users}명까지 (정지 · 삭제 계정 빼고)</p>
          </div>
          <label class="sw"><span><span class="t">열린 방 목록에 보이기</span><span class="d">끄면 방 번호를 아는 사람만 들어와요</span></span>
            <span class="switch"><input type="checkbox" checked={d.visible} onChange={(e) => up({ visible: (e.target as HTMLInputElement).checked })} /></span></label>
          <label class="sw"><span><span class="t">중계 허용</span><span class="d">켜면 로그인한 누구나 방 번호로 중계 화면(보기만 하는 큰 화면)을 볼 수 있어요. 참가자 수에는 안 들어가요</span></span>
            <span class="switch"><input type="checkbox" checked={d.watch} onChange={(e) => up({ watch: (e.target as HTMLInputElement).checked })} /></span></label>
        </div>
      </div>
      <div class="mk-foot">
        <div class="cnt">{battleScored(d.mode)
          ? <>예상 경기 시간 약 <b>{fmt(est)}</b>분{hrs} · 문항 <b>{fmt(d.n)}</b>개 × (풀이 {d.sec}초 + 공개 {BATTLE_REVEAL_MS / 1000}초)</>
          : d.mode === 'first' ? <>경기 시간 최대 약 <b>{fmt(est)}</b>분{hrs} · 누가 먼저 맞히면 그 문항은 바로 공개돼서 보통 더 짧아요</>
          : <>경기 시간 최대 약 <b>{fmt(est)}</b>분{hrs} · 한 명만 남으면 그 자리에서 끝나요</>}</div>
        <button class="primary-btn split" disabled={!ok} onClick={() => void submit()}>{avail === 0 ? '범위를 골라 주세요' : edit ? '설정 바꾸기' : '방 만들기'}<span class="m m2 mk-lab">{avail ? `${d.subject} · ${examShort(d.exam)} · ${fmt(d.n)}문제 · ${modeName(d.mode)} →` : ''}</span></button>
        <p class="note">시작할 때 참가자가 숨긴 문항까지 빼고 다시 세요. 그래서 모자라면 있는 만큼만 내고 대기실에 알려 드려요.</p>
      </div>
    </Dialog>
  );
}

// ───────── 방 화면 (대기실 · 경기 · 결과) ─────────
export function BattleRoomPage({ no }: { no: string }) {
  useEffect(() => {
    enterRoom(no);
    // 다른 화면으로 가면: 대기실이면 나가기, 경기 중이면 연결만 끊기(30초 안에 돌아오면 이어서)
    return () => { const b = battle.value; if (b.room && b.room.state !== 'waiting' && !b.end) detachRoom(); else leaveRoom(); };
  }, [no]);
  const b = battle.value;
  // 화면 전체를 틱으로 다시 그리지 않는다. 시간 표시는 Secs · TimerRing · TimerBar · Countdown 이 각자 자기 상태로 갱신
  // (@preact/signals 가 shouldComponentUpdate 를 덮어써서, 부모가 다시 그려도 props 가 같으면 자식은 안 다시 그린다).
  if (b.out) return (
    <div class="page"><div class="panel battle-msg">
      <h2>{b.out.code === 'no-room' ? '방을 찾을 수 없어요' : '방에 들어갈 수 없어요'}</h2><p>{b.out.text}</p>
      <div class="acts"><a class="primary-btn" href="/battle">로비로</a></div>
    </div></div>
  );
  if (!b.room) return <Spinner text={b.status === 'down' ? '연결이 끊겨 다시 연결하는 중…' : '방에 들어가는 중…'} />;
  if (b.end) return <ResultScreen b={b} />;
  if (b.q || b.reveal) return <><GameScreen b={b} />{b.status === 'down' && <DropCover since={b.downSince ?? Date.now()} />}</>;
  return <RoomScreen b={b} />;
}

function ChatPanel({ room, cls }: { room: BattleRoomView; cls?: string }) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [room.chat.length]);
  const myId = room.players.find((p) => p.me)?.id;
  const send = (e: Event) => { e.preventDefault(); const v = text.trim(); if (!v) return; if (bSend.chat(v)) setText(''); };
  return (
    <div class={'panel side-card bt-chat' + (cls ? ' ' + cls : '')}><div class="side-head">채팅<span class="m m2">방 안에서만 · 나가면 사라져요</span></div>
      <div class="chat-list" ref={ref}>
        {room.chat.map((m, i) => m.from == null ? <div key={i} class={'msg sys' + (m.warn ? ' warn' : '')}>{m.text}</div>
          : m.from === myId ? <div key={i} class="msg mine"><span class="bub">{m.text}</span></div>
          : <div key={i} class="msg"><Av nick={m.nick} /><div><div class="who2">{m.nick}</div><span class="bub">{m.text}</span></div></div>)}
      </div>
      <form class="chat-in" onSubmit={send}><input class="input" placeholder={room.queued ? '다음 판 대기 중엔 채팅할 수 없어요' : '한마디 남기기'} disabled={room.queued} maxLength={BATTLE_CHAT_MAX} aria-label="채팅" value={text} onInput={(e) => setText((e.target as HTMLInputElement).value)} /><button class="btn sm" disabled={room.queued}>보내기</button></form>
    </div>
  );
}

function ConfChips({ room, onEdit }: { room: BattleRoomView; onEdit?: () => void }) {
  const c = room.config;
  const mixL = battleMixLabel(c);
  return (<>
    <div class="conf-chips"><span>{c.subject} · {examShort(c.exam)}</span><span>{room.scopeLabel}</span><span><span class="m">{c.n}</span>문제{room.short && <> → <span class="m">{room.short.have}</span></>}</span><span>문항당 <span class="m">{c.sec}</span>초</span><span>방식 {BATTLE_MODE_INFO[c.mode].letter} · {modeName(c.mode)}</span><span>최대 <span class="m">{c.max}</span>명</span>{!c.visible && <span>목록에 안 보임</span>}{c.watch === false && <span>중계 안 됨</span>}{mixL && <span class="mixc">{mixL}</span>}
      {onEdit && <button class="edit" onClick={onEdit}>설정 바꾸기</button>}</div>
    {mixL && <p class="mix-sum">{battleMixSummary(c)}</p>}
  </>);
}

function RoomScreen({ b }: { b: BattleUi }) {
  const room = b.room!;
  const [editing, setEditing] = useState(false);
  const meP = room.players.find((p) => p.me);
  const isHost = !!meP && meP.id === room.hostId;
  const host = room.players.find((p) => p.id === room.hostId);
  const active = room.players.filter((p) => p.conn !== 'gone');
  const others = active.filter((p) => p.id !== room.hostId);
  const readyN = others.filter((p) => p.ready).length;
  const all = others.length >= 1 && readyN === others.length && active.every((p) => p.conn === 'on');
  const copy = () => { void navigator.clipboard?.writeText(room.no).then(() => toast(`방 번호 ${room.no} 을 복사했어요`, 'ok'), () => toast(`방 번호는 ${room.no} 이에요`)); };
  // 빈 자리는 8칸까지만 그리고, 최대 인원이 더 크면 "빈 자리 n개 더" 한 칸
  const seats = [];
  const mx = room.config.max;
  for (let i = active.length; i < Math.min(mx, 8); i++) seats.push(<div key={'e' + i} class="seat empty">빈 자리</div>);
  if (mx > 8 && active.length < mx) seats.push(<div key="more" class="seat empty">빈 자리 {mx - Math.max(active.length, 8)}개 더</div>);
  const sh = room.short;
  const total = room.game?.total || room.config.n;
  return <>
    <section class="phead"><div class="phead-in">
      <a class="back" href="/battle">← 로비</a>
      <h1>{room.name}<span class="aside">방 {room.no}</span></h1>
      <div class="room-code"><span class="m m2">방장: {isHost ? '나' : host?.nick ?? '-'} · 대기 중</span><button onClick={copy}>방 번호 복사</button>{room.config.watch !== false && <button onClick={() => { window.open('/battle/' + room.no + '/watch', '_blank'); }} title="교실 TV · 다른 모니터에 띄울 큰 화면(보기만 해요)">중계 화면 열기 (새 창)</button>}</div>
      <ConfChips room={room} onEdit={isHost ? () => setEditing(true) : undefined} />
    </div></section>
    {b.status === 'down' && <div class="drop-bar">연결이 끊겼어요 · 다시 연결하는 중 <button class="btn sm" onClick={reconnectNow}>지금 다시 연결</button></div>}
    <div class="page"><div class="deskcols"><div>
      {sh && <div class="banner warn few-note"><b>문항이 모자라요.</b> {sh.want}문제로 정했지만 {sh.hidden ? <>참가자가 숨긴 문항 {sh.hidden}개를 빼면 </> : null}이 범위에서 낼 수 있는 문항이 <b>{sh.have}</b>개예요. 시작하면 <b>{sh.have}문제</b>만 나와요.{isHost ? ' 범위를 넓히려면 "설정 바꾸기".' : ''}</div>}
      <div class="sec"><span>참가자</span><span class="m m2">{active.length}/{room.config.max}명 · 준비 {readyN}/{others.length}</span></div>
      <div class="seats">
        {active.map((s) => (
          <div key={s.id} class={'seat' + (s.ready || s.id === room.hostId ? ' ready' : '')}>
            {isHost && !s.me && <button class="kick" title="내보내기" onClick={() => bSend.kick(s.id)}>내보내기</button>}
            <Av nick={s.nick} cls={'lg' + (s.me ? ' me' : '')} />
            <span class="nm">{s.nick}{s.me && <span class="tagme">나</span>}{s.id === room.hostId && <span class="host">방장</span>}</span>
            {s.conn === 'drop' ? <span class="pill warn">연결 끊김</span> : s.id === room.hostId ? <span class="pill">시작 담당</span> : s.ready ? <span class="pill ok">준비 완료</span> : <span class="pill off">준비 중</span>}
          </div>
        ))}
        {seats}
      </div>
      {room.queued ? <div class="start-bar"><QueueBand room={room} /><button class="primary-btn ghost" onClick={() => { leaveRoom(); navigate('/battle'); }}>대기 그만두기</button></div> : <div class="start-bar">
        {isHost ? <>
          <button class={'primary-btn split' + (all ? ' sage' : '')} disabled={!all} onClick={() => bSend.start()}>{all ? '시작하기' + (sh ? ` · ${sh.have}문제` : '') : others.length ? '모두 준비하면 시작할 수 있어요' : '친구가 들어오길 기다리는 중'}<span class="m m2">준비 {readyN}/{others.length}명</span></button>
          <p class="note">2명 이상이면 시작할 수 있어요. 시작하면 3초 뒤 첫 문제가 나오고, 그 뒤로는 새로 들어올 수 없어요.</p>
        </> : <>
          <button class={'primary-btn split' + (meP?.ready ? ' ready-on' : '')} onClick={() => bSend.ready(!meP?.ready)}>{meP?.ready ? '준비 완료 — 누르면 취소' : '준비'}<span class="m m2">{meP?.ready ? '방장이 시작하길 기다리는 중' : `준비 ${readyN}/${others.length}명`}</span></button>
          <p class="note">방장({host?.nick ?? '-'})이 시작하면 3초 뒤 첫 문제가 나와요. 경기 중에 나가면 그 판은 기권으로 남아요.</p>
        </>}
      </div>}
    </div><aside><ChatPanel room={room} /></aside></div></div>
    {editing && <MakeDialog edit initial={room.config} roomNo={room.no} onClose={() => setEditing(false)} onSubmit={(c) => { if (bSend.config(c)) setEditing(false); }} />}
    {b.countdownUntil && <div class="bt-cover"><div style={{ textAlign: 'center' }}><Countdown until={b.countdownUntil} />
      <div class="cd-sub">{room.config.subject} · {examShort(room.config.exam)} · {modeName(room.config.mode)} · {total}문제{total < room.config.n ? ` (숨긴 문항 ${room.config.n - total}개 빼고)` : ''} · 문항당 {room.config.sec}초</div></div></div>}
  </>;
}

/** 다음 판 대기자 띠 (경기 중에 들어온 사람: 이번 판은 구경만) */
function QueueBand({ room }: { room: BattleRoomView }) {
  return <div class="bq-band" role="status"><b>다음 판부터 참가해요</b><span>이번 판은 구경만 해요 · 답 · 아이템 · 채팅은 할 수 없어요{room.queue > 1 ? ` · 대기 ${room.queue}명` : ''}</span></div>;
}
const GHOST = { id: -1, nick: '', host: false, ready: false, conn: 'on' as const, dropUntil: null, leftEarly: false, me: true, out: null };

// ───────── 경기 ─────────
type Val = boolean | number | string | null;
function ansText(type: string, v: Val): string {
  if (v == null) return '안 냄';
  if (type === 'ox') return v ? 'O' : 'X';
  if (type === 'choice') return (Number(v) + 1) + '번';
  return String(v);
}
const orderOf = (sc: BattleScore[], ids: number[]) => {
  const pos = new Map(sc.map((s, i) => [s.userId, i]));
  return ids.slice().sort((a, b) => (pos.get(a) ?? 99) - (pos.get(b) ?? 99));
};

function DropWait({ until }: { until: number }) {
  const now = useNowUntil(until);
  return until > now ? <>{` · ${Math.ceil((until - now) / 1000)}초 기다리는 중`}</> : null;
}

function RankRows({ b, ids, h }: { b: BattleUi; ids: number[]; h: number }) {
  const room = b.room!, rv = b.reveal, q = b.q;
  const mode = room.config.mode;
  const scoreOf = new Map(b.scores.map((s) => [s.userId, s]));
  const newOrder = orderOf(b.scores, ids);
  const oldOrder = rv ? orderOf(b.prevScores, ids) : newOrder;
  const [moved, setMoved] = useState(false);
  useEffect(() => { setMoved(false); if (!rv) return; const t = setTimeout(() => setMoved(true), 350); return () => clearTimeout(t); }, [rv?.qi, !!rv]);
  const order = rv && !moved ? oldOrder : newOrder;
  return (
    <div class="lr-list" style={{ height: ids.length * h + 'px' }}>
      {ids.map((id) => {
        const p = room.players.find((x) => x.id === id);
        if (!p) return null;
        const s = scoreOf.get(id);
        const pick = rv?.picks.find((x) => x.userId === id);
        const outNow = !!rv && rv.out.includes(id);
        const isOut = mode === 'survive' && p.out != null;
        const tm = pick?.ms != null ? ' · ' + sec1(pick.ms) : '';
        let st, dl = null, big;
        if (isOut && !outNow) st = <span class="st out">탈락 · {(p.out ?? 0) + 1}번째 문제</span>;
        else if (p.conn === 'gone') st = <span class="st gone">기권</span>;
        else if (p.conn === 'drop') st = <span class="st drop">연결 끊김{p.dropUntil ? <DropWait until={p.dropUntil} /> : null}</span>;
        else if (rv && pick) {
          if (mode === 'first') st = rv.winner === id ? <span class="st first">먼저 맞힘{tm}</span> : pick.value != null ? <span class="st">{ansText(q?.type ?? 'short', pick.value)} · 틀림</span> : <span class="st">안 냄</span>;
          else if (mode === 'survive') st = <span class={'st' + (outNow ? ' outnow' : '')}>{ansText(q?.type ?? 'short', pick.value)}{tm}{outNow ? ' · 이번에 탈락' : ''}</span>;
          else st = <span class="st">{ansText(q?.type ?? 'short', pick.value)}{tm}</span>;
        }
        else if (mode === 'first' && b.submitted.includes(id)) st = <span class="st lock">틀림 · 잠김</span>;
        else st = b.submitted.includes(id) ? <span class="st sub">냈어요</span> : <span class="st">푸는 중…</span>;
        if (mode === 'first') { big = <>{s?.correct ?? 0}<small>개</small></>; if (rv && rv.winner === id) dl = <span class="dl ok">+1</span>; }
        else if (mode === 'survive') { big = <>{s?.correct ?? 0}<small>맞힘</small></>; dl = isOut ? <span class="dl bad">탈락</span> : <span class="dl ok">생존</span>; }
        else { big = fmt(s?.score ?? 0); if (rv && pick) dl = pick.correct ? <span class="dl ok">+{pick.points}</span> : <span class="dl no">0</span>; }
        let mv = null;
        if (rv && moved) { const d = oldOrder.indexOf(id) - newOrder.indexOf(id); if (d > 0) mv = <span class="mv up">▲{d}</span>; else if (d < 0) mv = <span class="mv down">▼{-d}</span>; }
        const rk = s?.rank ?? newOrder.indexOf(id) + 1;
        const lit = rv && moved && (mode === 'first' ? rv.winner === id : pick?.correct);
        return (
          <div key={id} class={'lr-row' + (p.me ? ' me' : '') + (p.conn === 'drop' ? ' dropped' : '') + (p.conn === 'gone' && !isOut ? ' gone' : '') + (isOut ? ' out' : '') + (lit ? ' flash' : '')} style={{ top: order.indexOf(id) * h + 'px' }}>
            <span class={'rk' + (rk === 1 ? ' top' : '')}>{rk}</span><Av nick={p.nick} cls={p.me ? 'me' : ''} />
            <span class="nm2"><b>{p.nick}{p.me ? ' (나)' : ''}{mv}{mode === 'item' && <HeldIcons held={b.held} id={id} />}</b>{st}</span><span class="sc2"><b>{big}</b>{dl}</span>
          </div>
        );
      })}
    </div>
  );
}

function GameScreen({ b }: { b: BattleUi }) {
  const room = b.room!, rv = b.reveal, q = b.q;
  const mode = room.config.mode;
  const now = Date.now();
  const [quit, setQuit] = useState(false);
  const [sheet, setSheet] = useState(false);
  // 다음 판 대기자: players 에 내가 없다 → 빈 자리(GHOST)로 두고 답 · 아이템을 모두 잠근다
  const queued = !!room.queued;
  const meP = room.players.find((p) => p.me) ?? GHOST;
  const nick = (id: number | null | undefined) => room.players.find((p) => p.id === id)?.nick ?? '';
  const ids = room.players.map((p) => p.id);
  const myScore = b.scores.find((s) => s.userId === meP.id);
  const total = q?.total ?? room.game?.total ?? room.config.n;
  const qi = q?.qi ?? rv?.qi ?? 0;
  const type = q?.type ?? 'short';
  const mine = b.myPick?.qi === qi ? b.myPick.value : null;
  const myRv = rv?.picks.find((p) => p.userId === meP.id);
  // C: 탈락자는 구경. 방금 공개에서 떨어진 문항은 '탈락했어요'로 보여 주고 다음 문항부터 구경
  const outNow = !!rv && rv.out.includes(meP.id);
  const spect = mode === 'survive' && meP.out != null && !outNow;
  const alivePs = room.players.filter((p) => p.out == null && p.conn !== 'gone');
  const aliveN = alivePs.length, allN = room.players.length;
  // B: 냈는데 공개 전 = 틀려서 잠김
  const bLock = mode === 'first' && !rv && mine != null && b.acked === qi;
  const early = mode === 'first' && !!q && !rv && now < q.open;
  const locked = queued || mine != null || !!rv || spect || early;
  // B 의 2초 잠금이 풀리는 순간 한 번 다시 그리기
  useWakeAt(early ? q!.open : null);
  const limit = q?.limitMs ?? 1;
  // D 아이템전: 이번 문항 내 효과 (지운 보기 · 힌트 · 흐림 · 방패)
  const itm = mode === 'item' && b.items && b.items.qi === qi ? b.items : null;
  const removed = itm && !rv ? itm.removed : [];
  const need = room.players.filter((p) => p.conn !== 'gone' && (mode !== 'survive' || p.out == null));
  const activeN = need.length;
  const subN = b.submitted.filter((id) => need.some((p) => p.id === id)).length;
  const [short, setShort] = useState('');
  useEffect(() => { setShort(''); }, [qi]);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (type === 'short' && !locked) inputRef.current?.focus(); }, [qi, type, locked]);
  const submit = (v: boolean | number | string) => { if (!q || locked || Date.now() >= q.until) return; bSend.answer(q.qi, v); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 일반 풀이와 같은 규칙: 설정에서 정한 키(키 위치 기준이라 한글 입력 상태 · 숫자패드 · 화살표도 됨)
      if (!q || locked || !keyEventUsable(e)) return;
      const act = keyAction(e.code, mode === 'item'); if (!act) return;
      if (act === 'i1' || act === 'i2') { e.preventDefault(); bSend.item(act === 'i1' ? 0 : 1); }
      else if (q.type === 'ox' && (act === 'o' || act === 'x')) { e.preventDefault(); submit(act === 'o'); }
      else if (q.type === 'choice' && act[0] === 'c') { const i = +act.slice(1) - 1; if (i < (q.choices?.length ?? 0) && !removed.includes(i)) { e.preventDefault(); submit(i); } }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  const pickers = (v: Val) => (rv ? rv.picks.filter((p) => p.value === v) : []);
  const mobileIds = useMemo(() => { const o = orderOf(b.scores, ids); const top = o.slice(0, 3); if (!top.includes(meP.id) && !queued) top.push(meP.id); return top; }, [b.scores, ids.join(','), meP.id, queued]);
  const myRank = myScore?.rank ?? 1;

  // 머리 숫자 · 휴대폰 알약 · 판정 줄 (방식별)
  let head, pill, verdict = null;
  if (mode === 'first') {
    head = <div class="myscore"><span>먼저 맞힘 · {myRank}위</span><b>{myScore?.correct ?? 0}<small>개</small></b><span class="gain">{rv && rv.winner === meP.id ? '+1' : ''}</span></div>;
    pill = <><span class="rk">{myRank}위</span><span class="n">{myScore?.correct ?? 0}</span>개</>;
    if (!rv) { if (bLock) verdict = <div class="verdict-line ng">틀렸어요 · 이 문제는 잠겼어요</div>; }
    else if (rv.winner === meP.id) verdict = <div class="verdict-line ok">내가 먼저 맞혔어요 <span class="m">+100</span></div>;
    else if (myRv?.value != null) verdict = <div class="verdict-line ng">틀렸어요 · 0점</div>;
    else verdict = rv.winner != null ? <div class="verdict-line mid">{nick(rv.winner)} 님이 먼저 맞혔어요</div> : <div class="verdict-line mid">아무도 못 맞혔어요</div>;
  } else if (mode === 'survive') {
    const iAlive = meP.out == null;
    head = <div class="myscore"><span>남은 사람</span><b>{aliveN}<small>/{allN}명</small></b><span class={'gain' + (iAlive ? '' : ' off')}>{iAlive ? '나 생존' : '나 구경 중'}</span></div>;
    pill = <><span class="rk">남은 {aliveN}/{allN}</span>{iAlive ? <span class="n">생존</span> : '구경 중'}</>;
    if (spect) verdict = <div class="verdict-line off">구경 중 · {(meP.out ?? 0) + 1}번째 문제에서 탈락했어요</div>;
    else if (rv && myRv) verdict = myRv.correct ? <div class="verdict-line ok">맞혔어요 · 살아남았어요</div>
      : outNow ? <div class="verdict-line ng">{myRv.value == null ? '못 냈어요' : '틀렸어요'} · 탈락했어요. 이제 구경해요</div>
      : <div class="verdict-line mid">틀렸지만 남은 사람이 모두 틀려서 살아남았어요</div>;
  } else {
    head = <div class="myscore"><span>내 점수 · {myRank}위</span><b>{fmt(myScore?.score ?? 0)}</b><span class="gain">{rv && myRv?.points ? '+' + myRv.points : ''}</span></div>;
    pill = <><span class="rk">{myRank}위</span><span class="n">{fmt(myScore?.score ?? 0)}</span>점</>;
    const dbl = myRv?.item === 'double';
    if (rv && myRv) verdict = myRv.correct ? (dbl ? <div class="verdict-line ok">맞혔어요 · 두 배 <span class="m">+{myRv.points}</span></div> : <div class="verdict-line ok">맞혔어요 <span class="m">+{BATTLE_BASE} · 보너스 +{myRv.points - BATTLE_BASE}</span></div>)
      : myRv.value == null ? <div class="verdict-line ng">시간이 끝났어요 · 0점</div> : <div class="verdict-line ng">틀렸어요 · 0점{dbl ? ' (두 배여도 감점은 없어요)' : ''}</div>;
    else if (!rv && itm?.blocked) verdict = <div class="verdict-line ok">방패로 흐림 공격을 막았어요</div>;
  }

  if (queued) {
    head = <div class="myscore"><span>다음 판 대기</span><b>구경<small> 중</small></b><span class="gain off">{room.queue > 1 ? `대기 ${room.queue}명` : ''}</span></div>;
    pill = <><span class="rk">대기</span>구경 중</>;
    verdict = null;
  }

  let answer;
  if (type === 'ox') {
    const btn = (val: boolean, ch: string, word: string) => {
      let c = 'ox-btn';
      const isMine = mine === val || myRv?.value === val;
      if (rv) c += val === rv.answer ? ' correct' : isMine ? ' wrong' : ' dim';
      else if (bLock && mine === val) c += ' wrong';
      else if (locked && mine === val) c += ' mine-lock';
      else if (spect || queued) c += ' dim';
      const who = pickers(val);
      const sub = rv ? (who.length ? `${who.length}명${isMine ? ' · 나' : ''}` : '아무도 안 고름') : bLock ? (mine === val ? '틀림 · 잠김' : '') : spect || early || queued ? '' : locked ? (mine === val ? '낸 답' : '') : <KeyHint act={val ? 'o' : 'x'} />;
      return <button class={c} disabled={locked} onClick={() => submit(val)}><span class="big-ox">{ch}</span><span class="ox-word">{word}</span><span class="sub">{sub}</span></button>;
    };
    answer = <div class="panel pgrow"><div class="ox-grid">{btn(true, 'O', '맞다')}{btn(false, 'X', '아니다')}</div></div>;
  } else if (type === 'choice') {
    answer = <div class="rows choices pgrow">{(q?.choices ?? []).map((t, i) => {
      let c = 'choice';
      if (rv) c += i === rv.answer ? ' correct' : (mine === i || myRv?.value === i) ? ' wrong' : ' dim';
      else if (bLock && mine === i) c += ' wrong';
      else if (locked && mine === i) c += ' mine-lock';
      else if (spect || queued) c += ' dim';
      const gone = removed.includes(i);
      if (gone) c += ' bi-gone';
      const who = pickers(i);
      const tg = rv ? (who.length ? <span class="tg2">{who.length}명</span> : null) : bLock ? (mine === i ? <span class="tg2 ng">틀림</span> : null) : spect || early || queued ? null : locked ? (mine === i ? <span class="tg2">낸 답</span> : null) : i < 6 ? <KeyHint act={('c' + (i + 1)) as KeyAct} /> : null;
      return <button key={i} class={c} disabled={locked || gone} title={gone ? '반 지우기로 지운 보기' : undefined} onClick={() => submit(i)}><span class="num">{i + 1}</span><span class="tx">{symText(t)}</span>{gone ? <span class="tg2">지움</span> : tg}</button>;
    })}</div>;
  } else if (rv) {
    const okk = mode === 'first' ? rv.winner === meP.id : !!myRv?.correct;
    const my = queued ? '대기 · 구경' : myRv?.spect ? '구경 중' : mine != null ? String(mine) : myRv?.value != null ? String(myRv.value) : '안 냄';
    answer = <div class="panel ans-cards"><div class="ans-card ok"><span class="k">정답</span><b>{rv.display}</b></div>
      <div class={'ans-card ' + (okk ? 'ok' : myRv?.value != null ? 'ng' : 'skip')}><span class="k">내 답</span><b>{my}</b></div></div>;
  } else {
    const guide = queued ? '다음 판 대기 · 구경만 해요' : spect ? '구경 중 · 답을 낼 수 없어요' : early ? '2초 뒤에 답할 수 있어요' : bLock ? '틀렸어요 · 다시 낼 수 없어요' : locked ? '냈어요 · 바꿀 수 없어요' : mode === 'first' ? 'Enter 로 내기 · 기회는 한 번' : 'Enter 로 내기 · 한 번만 낼 수 있어요';
    answer = <div class={'panel short-panel' + (bLock ? ' b-lock' : '')}><div class="answer-head"><label class="answer-label" for="short-in">답 쓰기</label><span class="answer-guide">{guide}</span></div>
      <form class="short-row" onSubmit={(e) => { e.preventDefault(); const v = short.trim(); if (v) submit(v); }}>
        <input ref={inputRef} class="input short1" id="short-in" autoComplete="off" placeholder={queued ? '다음 판부터 참가해요' : spect ? '구경 중' : '여기에 답'} maxLength={200} disabled={(locked && !early) || spect || queued} value={mine != null ? String(mine) : short} onInput={(e) => setShort((e.target as HTMLInputElement).value)} />
        <button class="btn" disabled={locked}>{queued ? '대기 중' : spect ? '구경 중' : bLock ? '틀림' : mine != null ? '냈음' : early ? '2초 뒤' : '내기'}</button></form>
      <p class="lock-note">띄어쓰기 · 대소문자는 상관없어요. 비슷한 표현은 서버가 인정 답 목록으로 채점해요.</p></div>;
  }

  const sdots = <span class="sdots">{need.map((p) => <i key={p.id} class={b.submitted.includes(p.id) ? (mode === 'first' ? 'x' : 'on') : p.conn === 'drop' ? 'drop' : ''} />)}</span>;
  const cnt = <span class="cnt2">{sdots}<span class="m">{subN}<small>/{activeN}명</small></span></span>;
  let status;
  if (rv) {
    const pickRow = (id: number, right: ComponentChildren) => {
      const p = room.players.find((x) => x.id === id), pk = rv.picks.find((x) => x.userId === id);
      if (!p || !pk) return null;
      const ok = mode === 'first' ? rv.winner === id : pk.correct;
      return <div key={id} class="pick-row"><Av nick={p.nick} cls={p.me ? 'me' : ''} /><span class={'a' + (ok ? '' : pk.value != null || rv.out.includes(id) ? ' ng' : ' skip')}>{p.me ? '나' : p.nick} · <b>{ansText(type, p.me && mine != null ? mine : pk.value)}</b></span><span class="tm2">{sec1(pk.ms)}</span>{right}</div>;
    };
    let headTxt, strip = null, picks;
    if (mode === 'first') {
      const W = rv.winner != null ? room.players.find((p) => p.id === rv.winner) : undefined;
      const wPick = rv.picks.find((p) => p.userId === rv.winner);
      headTxt = '정답 공개 · ' + (W ? '먼저 맞힘 ' + W.nick : rv.why === 'allwrong' ? '모두 틀려서 바로 공개' : '시간 끝 · 아무도 못 맞힘');
      strip = W ? <div class={'first-strip' + (W.me ? ' me' : '')}><Av nick={W.nick} cls={W.me ? 'me' : ''} /><span class="t">{W.me ? '내가 먼저 맞혔어요!' : <><b>{W.nick}</b> 님이 먼저 맞혔어요</>}</span><span class="m">{sec1(wPick?.ms)}</span><span class="pts">+100</span></div>
        : <div class="first-strip none"><span class="t">{rv.why === 'allwrong' ? '도전한 사람이 모두 틀려서 바로 공개했어요' : '시간 안에 아무도 못 맞혔어요'}</span><span class="pts">점수 없음</span></div>;
      const k = (id: number) => { const pk = rv.picks.find((x) => x.userId === id); return rv.winner === id ? 0 : pk?.value != null ? 1 : 2; };
      const ms = (id: number) => rv.picks.find((x) => x.userId === id)?.ms ?? 0;
      picks = ids.slice().sort((a, c) => k(a) - k(c) || ms(a) - ms(c)).map((id) => pickRow(id, rv.winner === id ? <span class="pt ok">+100</span> : <span class="pt no">{k(id) === 1 ? '틀림' : '안 냄'}</span>));
    } else if (mode === 'survive') {
      const playing = rv.picks.filter((p) => !p.spect).map((p) => p.userId);
      const okN = rv.picks.filter((p) => !p.spect && p.correct).length, spectN = rv.picks.length - playing.length;
      headTxt = `정답 공개 · 남은 ${rv.aliveBefore}명 중 맞힌 사람 ${okN}명`;
      strip = rv.tie ? <div class="out-strip tie"><span class="t">남은 {rv.aliveBefore}명이 모두 틀려서 이번 문제는 <b>아무도 탈락하지 않아요</b></span></div>
        : rv.out.length ? <div class="out-strip"><span class="k">이번에 탈락</span><span class="ppl">{rv.out.map((id) => { const p = room.players.find((x) => x.id === id); return <span key={id} class="o"><Av nick={p?.nick ?? ''} cls={p?.me ? 'me' : ''} />{p?.me ? '나' : p?.nick}</span>; })}</span><span class="m">남은 {rv.alive}/{allN}명</span></div>
        : <div class="out-strip safe"><span class="t">모두 맞혀서 이번엔 탈락 없음</span><span class="m">남은 {rv.alive}/{allN}명</span></div>;
      if (rv.last && rv.alive === 1) {
        const Wn = alivePs[0];
        if (Wn) strip = <>{strip}<div class="first-strip"><Av nick={Wn.nick} cls={Wn.me ? 'me' : ''} /><span class="t"><b>{Wn.me ? '내가' : Wn.nick + ' 님이'}</b> 혼자 남았어요 · 우승</span></div></>;
      }
      const ok = (id: number) => (rv.picks.find((x) => x.userId === id)?.correct ? 0 : 1);
      const ms = (id: number) => rv.picks.find((x) => x.userId === id)?.ms ?? 99999;
      picks = <>{playing.sort((a, c) => ok(a) - ok(c) || ms(a) - ms(c)).map((id) => pickRow(id, !ok(id) ? <span class="pt ok">생존</span> : rv.out.includes(id) ? <span class="pt bad">탈락</span> : <span class="pt no">생존</span>))}
        {spectN > 0 && <div class="pick-row spect-row"><span /><span class="a skip">구경 중 {spectN}명 · 앞에서 탈락</span><span /><span /></div>}</>;
    } else {
      const rightN = rv.picks.filter((p) => p.correct).length;
      headTxt = `정답 공개 · 맞힌 사람 ${rightN}/${rv.picks.length}`;
      if (mode === 'item' && rv.gain && !rv.last) strip = <GainStrip gain={rv.gain} nick={(id) => nick(id)} meId={meP.id} />;
      picks = orderOf(b.scores, ids).map((id) => { const pk = rv.picks.find((x) => x.userId === id); return pickRow(id, <span class={'pt ' + (pk?.correct ? 'ok' : 'no')}>{pk?.item && <span title={BATTLE_ITEM_INFO[pk.item].name}><ItemIcon kind={pk.item} sm /> </span>}{pk?.correct ? '+' + pk.points : '0'}</span>); });
    }
    status = <div class="panel reveal-card"><div class="reveal-head"><span>{headTxt}</span><span class="m m2">{rv.source || q?.setTitle || ''}</span></div>
      {strip}
      {type !== 'short' && <div class="my-answer" style={{ marginBottom: 6 }}><span class="k">정답</span><b>{symText(rv.display)}</b></div>}
      {rv.explanation && <p class="explain"><RichText text={rv.explanation} /></p>}
      <div class="picks">{picks}</div>
      <div class="m-rank"><div class="rank-head"><span>순위 변화</span><span class="m m2">1~3위 · 나</span></div><RankRows b={b} ids={mobileIds} h={44} /></div>
      <div class="next-line"><span>{rv.last ? '결과 보기까지' : '다음 문제까지'} <b><Secs until={rv.until} /></b>초</span><TimerBar cls="meter" until={rv.until} dur={BATTLE_REVEAL_MS} /></div></div>;
  } else if (queued) {
    status = <div class="wait-card spect"><span class="eye" aria-hidden="true">대기</span><span><span class="t">다음 판 대기 중이에요 · 이번 판은 구경만 해요</span><span class="s">정답과 고른 답은 공개 때 보여요. 이번 판이 끝나면 대기실에서 참가자가 돼요.</span></span>{cnt}</div>;
  } else if (spect) {
    status = <div class="wait-card spect"><span class="eye" aria-hidden="true">구경</span><span><span class="t">구경 중이에요 · 답은 낼 수 없어요</span><span class="s">{(meP.out ?? 0) + 1}번째 문제에서 탈락했어요. 문제와 정답 공개는 끝까지 볼 수 있어요.</span></span>{cnt}</div>;
  } else if (bLock) {
    status = <div class="wait-card locked"><span class="bt-spin" aria-hidden="true" /><span><span class="t">틀렸어요 · 다른 사람을 기다리는 중</span><span class="s">이 문제는 다시 낼 수 없어요. 누가 맞히거나 시간이 끝나면 공개돼요. 감점은 없어요.</span></span>{cnt}</div>;
  } else if (mine != null) {
    status = <div class="wait-card"><span class="bt-spin" aria-hidden="true" /><span><span class="t">답을 냈어요 · 다른 사람을 기다리는 중</span><span class="s">{mode === 'survive' ? '남은 사람이 모두 내거나 시간이 끝나면 공개돼요' : '모두 내거나 시간이 끝나면 정답이 공개돼요'}</span></span>{cnt}</div>;
  } else {
    const kb = type === 'ox' ? `${keyHintText('o') || 'O'} · ${keyHintText('x') || 'X'} 키로 바로 낼 수 있어요` : type === 'choice' ? '번호 단축키로 바로 낼 수 있어요' : '';
    const tip = early ? <span class="mode-tip early-tip"><Secs until={q!.open} min={1} />초 뒤에 답할 수 있어요</span>
      : mode === 'first' ? <span class="mode-tip">기회는 한 번 · 먼저 맞히면 바로 공개</span> : mode === 'survive' ? <span class="mode-tip">틀리거나 못 내면 탈락</span> : null;
    status = <div class="lock-note" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px', marginTop: 10 }}><span class="kbd-txt">{kb}</span>{tip}<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>{mode === 'first' ? '틀림' : '제출'} {sdots}<b class="m">{subN}<small>/{activeN}명</small></b></span></div>;
  }

  const rule = mode === 'first' ? <>가장 먼저 맞힌 한 사람만 <b>100</b>점(시간 보너스 없음). 문항당 기회 한 번, 틀리면 그 문항은 잠겨요. 순위는 먼저 맞힌 수 → 맞힌 문항 답 시간 합.</>
    : mode === 'survive' ? <>틀리거나 못 내면 탈락. 남은 사람이 모두 틀린 문항은 아무도 탈락하지 않아요. 순위는 생존 → 늦게 탈락한 순 → 맞힌 수 → 답 시간 합.</>
    : mode === 'item' ? <>점수는 점수전과 같아요. 맞히면 상자 1개(최대 2칸). 답을 내기 전에 문항당 하나 쓸 수 있어요(<b>{keyHintText('i1') || 'Q'}</b> · <b>{keyHintText('i2') || 'W'}</b>). 아래 순위일수록 좋은 아이템이 잘 나와요.</>
    : <>맞히면 <b>{BATTLE_BASE}</b> + 남은 시간 보너스(최대 <b>{BATTLE_BONUS}</b>). 틀리거나 못 내면 0. 점수가 같으면 답 낸 시간 합이 짧은 사람이 앞.</>;
  const subCnt = rv ? '정답 공개' : mode === 'first' ? `틀림 ${subN} · 도전 중 ${activeN - subN}` : mode === 'survive' ? `남은 ${aliveN}/${allN} · 제출 ${subN}/${activeN}` : `제출 ${subN}/${activeN}`;
  const segCls = (i: number) => {
    const h = b.hist[i];
    if (h && (i < qi || (i === qi && rv))) return h.correct && (mode !== 'first' || h.points > 0) ? 'd' : h.spect ? 's' : mode === 'first' && h.value == null ? 'o' : 'x';
    return i === qi ? 'c' : '';
  };

  return <>
    <section class={'pband mode-' + BATTLE_MODE_INFO[mode].letter + (spect ? ' spect' : '')}><div class="pband-in">
      <div class="pbar"><button class="back" onClick={() => setQuit(true)}>← 나가기</button><span class="gbar-mid">방 {room.no} · {modeName(mode)} · {mode === 'survive' ? `남은 ${aliveN}/${allN}명` : `${room.players.filter((p) => p.conn !== 'gone').length}명`}</span><span class="m">{qi + 1} / {total}</span></div>
      <div class="seg bt-seg">{Array.from({ length: total }, (_, i) => <span key={i} class={segCls(i)} />)}</div>
      <div class="qhead"><span class="big">{String(qi + 1).padStart(2, '0')}</span><span class="qmeta">{TYPE_LABEL[type]}</span>
        <div class="timer-wrap">{head}
          <TimerRing until={rv || !q ? null : q.until} dur={limit} hurryMs={5000} label="공개" /></div></div>
      <div class="qtags has-pill"><span>{q?.category ?? ''}</span><button class="g-pill" onClick={() => setSheet(true)}>{pill}</button></div>
      <div class="q">{q ? <RichText text={q.question} /> : '정답 공개 중…'}</div>{verdict}
      {itm?.hint && <div class="bi-hint"><ItemIcon kind="hint" sm /><span class="k">힌트</span><span><RichText text={itm.hint} /></span></div>}
      {mode === 'item' && !rv && <UseFeed uses={b.uses.filter((u) => u.qi === qi)} nick={nick} meId={meP.id} />}
      <TimerBar cls="tbar" until={rv || !q ? null : q.until} dur={limit} hurryMs={5000} />
    </div></section>
    <div class="pwrap"><div class="pmain"><div class="pbody">
      {queued && <QueueBand room={room} />}
      {mode === 'item' && !queued && <ItemBar b={b} type={type} answered={mine != null} hasHint={!!q?.hasHint} />}
      {answer}{status}
      {mode === 'item' && !rv && q && !queued && <TimeWait uses={b.uses.filter((u) => u.qi === qi)} nick={nick} meId={meP.id} show={mine != null ? 0 : q.until} />}</div></div>
      <aside class="paside"><div class="side-card live-rank"><div class="rank-head"><span>{mode === 'first' ? '순위 · 먼저 맞힌 수' : mode === 'survive' ? '생존 · 순위' : '순위'}</span><span class="m m2">{subCnt}</span></div>
        <RankRows b={b} ids={ids} h={48} />
        {room.queue > 0 && <div class="bq-wait">다음 판 대기 <b class="m">{room.queue}</b>명</div>}
        <div class="score-rule">{rule}</div></div></aside></div>
    {itm && itm.blurMs > 0 && !rv && <BlurVeil until={itm.at + itm.blurMs} />}
    {quit && queued && <Dialog label="대기 그만두기" onClose={() => setQuit(false)}><h2>다음 판 대기를 그만둘까요?</h2><p>나가면 잡아 둔 자리가 비어요. 경기 중이면 다시 들어와도 대기로 들어가요.</p>
      <div class="acts"><button class="primary-btn" onClick={() => setQuit(false)}>계속 구경하기</button><button class="primary-btn ghost" onClick={() => { leaveRoom(); navigate('/battle'); }}>나가기</button></div></Dialog>}
    {quit && !queued && <Dialog label="대결에서 나가기" onClose={() => setQuit(false)}><h2>대결에서 나갈까요?</h2><p>나가면 이번 판은 기권으로 남고, 다시 들어올 수 없어요.{mode === 'survive' ? ' 생존전에선 지금 문제에서 탈락한 것으로 쳐요.' : ' 지금까지 점수는 결과에 남아요.'}</p>
      <div class="acts"><button class="primary-btn" onClick={() => setQuit(false)}>계속 풀기</button><button class="primary-btn ghost" onClick={() => { leaveRoom(); navigate('/battle'); }}>나가기</button></div></Dialog>}
    {sheet && <div class="rank-sheet-wrap" onClick={(e) => { if (e.target === e.currentTarget) setSheet(false); }}><div class="rank-sheet"><div class="grab" /><div class="rank-head"><span>지금 순위</span><span class="m m2">{qi + 1}/{total}번째 문제</span></div>
      <RankRows b={b} ids={ids} h={48} /><button class="rank-sheet-close" onClick={() => setSheet(false)}>닫기</button></div></div>}
  </>;
}

function DropCover({ since }: { since: number }) {
  return (
    <div class="bt-cover" role="alertdialog" aria-label="연결 끊김"><div class="drop-card">
      <TimerRing until={since + BATTLE_DROP_MS} dur={BATTLE_DROP_MS} />
      <h2>연결이 끊겼어요</h2><p>다시 연결하는 중이에요. 와이파이 · 데이터를 확인해 주세요.</p>
      <div class="rules2">· <b>30초 안에</b> 돌아오면 그대로 이어서 풀어요. 지금까지 점수는 그대로예요.<br />· 끊긴 동안 지나간 문항은 0점이에요.<br />· 30초가 넘으면 결과에 <b>중도 퇴장</b>으로 남지만, 경기가 끝나기 전에 돌아오면 남은 문항부터 이어서 풀 수 있어요.</div>
      <div class="acts"><button class="primary-btn" onClick={reconnectNow}>지금 다시 연결</button><button class="primary-btn ghost" onClick={() => { detachRoom(); navigate('/battle'); }}>로비로 나가기</button></div>
    </div></div>
  );
}

// ───────── 결과 ─────────
function ResultScreen({ b }: { b: BattleUi }) {
  const end = b.end!, room = b.room!;
  const mode = end.mode ?? 'score';
  const meId = room.players.find((p) => p.me)?.id ?? me.value?.id;
  const nickOf = (id: number | null) => (id === meId ? '나' : end.ranking.find((r) => r.userId === id)?.nick ?? '');
  const mineBy = new Map(end.mine.map((x) => [x.qi, x]));
  const myRow = end.ranking.find((r) => r.userId === meId);
  // 다음 판 대기로 구경만 한 판: 내 기록 · 틀린 문제 칸 없이 결과만
  const watched = !myRow;
  const okOf = (qi: number) => { const h = mineBy.get(qi); return mode === 'first' ? (h?.points ?? 0) > 0 : !!h?.correct; };
  const wrong = end.questions.filter((q) => !okOf(q.qi));
  // 모든 방식에서 답 낸(틀린) 문제만 미리 체크(안 냄 · 구경은 체크 없이). 이미 다시 풀 목록에 있는 문제는 고를 수 없게
  const preChecked = (qi: number) => mineBy.get(qi)?.value != null;
  const [picked, setPicked] = useState<Set<string>>(() => new Set(wrong.filter((q) => preChecked(q.qi)).map((q) => q.itemId)));
  const [pinned, setPinned] = useState<Set<string>>(() => new Set());
  const [sent, setSent] = useState(0);   // 넣은 개수 (0 = 아직)
  const [busy, setBusy] = useState(false);
  const c = room.config;
  const pinSubject = end.questions[0]?.subject ?? c.subject;
  useEffect(() => {
    let alive = true;
    api.pins(pinSubject).then((ids) => {
      if (!alive) return;
      const s = new Set(ids);
      setPinned(s);
      setPicked((p) => new Set([...p].filter((id) => !s.has(id))));
    }).catch(() => { /* 못 불러오면 모두 고를 수 있게 둔다 */ });
    return () => { alive = false; };
  }, [end.battleId, pinSubject]);
  const choosable = wrong.filter((q) => !pinned.has(q.itemId));
  const dupN = wrong.length - choosable.length;
  const allOn = choosable.length > 0 && choosable.every((q) => picked.has(q.itemId));
  const toggleAll = () => setPicked(allOn ? new Set() : new Set(choosable.map((q) => q.itemId)));
  const myOk = end.mine.filter((x) => okOf(x.qi)).length;
  const myMs = end.mine.filter((x) => x.ms != null);
  const avg = myMs.length ? (myMs.reduce((a, x) => a + x.ms!, 0) / myMs.length / 1000).toFixed(1) : '-';
  const s1 = (ms: number | null) => (ms == null ? '-' : (ms / 1000).toFixed(1) + '초');
  const fate = (r: typeof end.ranking[number]) => (r.out == null ? '생존' : `${r.out + 1}번째 탈락`);
  const podSc = (r: typeof end.ranking[number]) => (mode === 'first' ? `${r.correct}개 먼저` : mode === 'survive' ? fate(r) : fmt(r.score) + '점');
  const pod = (r: typeof end.ranking[number] | undefined, k: number) => r
    ? <div class={'pod p' + k + (r.userId === meId ? ' me' : '')}><Av nick={r.nick} /><span class="nm">{r.nick}</span><span class="sc">{podSc(r)}</span><div class="blk">{r.rank}</div></div>
    : <div />;
  const send = async () => {
    const ids = [...picked].filter((id) => !pinned.has(id));
    if (!ids.length) return;
    setBusy(true);
    try { await api.setPins(pinSubject, ids, true); setSent(ids.length); toast(`다시 풀 목록에 ${ids.length}개를 넣었어요`, 'ok'); }
    catch (e) { toast(e instanceof ApiError ? e.message : '넣지 못했어요.', 'err'); }
    finally { setBusy(false); }
  };
  const aliveL = end.ranking.filter((r) => r.out == null);
  const earlyEnd = mode === 'survive' && aliveL.length <= 1 && end.total < end.want;
  const endNote = mode === 'survive' ? (aliveL.length === 1 ? `${aliveL[0].userId === meId ? '내가' : aliveL[0].nick + ' 님이'} 혼자 남아 ${end.total}번째 문제에서 끝났어요` : aliveL.length > 1 ? `문제가 다 떨어져서 ${aliveL.length}명 공동 생존 · 순위는 맞힌 수 → 답 시간 합` : '') : '';
  const rankNote = battleScored(mode) ? '점수 같으면 답 시간 합이 짧은 순' : mode === 'first' ? '먼저 맞힌 수 → 맞힌 문항 답 시간 합이 짧은 순' : '생존 → 늦게 탈락한 순 → 맞힌 수 → 답 시간 합';
  const cols = mode === 'first' ? ['먼저 맞힘', '틀림', '평균 맞힌 시간'] : mode === 'survive' ? ['결과', '맞힘', '답 시간 합'] : mode === 'item' ? ['점수', '맞힘', '평균 답 시간', '아이템'] : ['점수', '맞힘', '평균 답 시간'];
  const cells = (r: typeof end.ranking[number]) => mode === 'first'
    ? [<><b>{r.correct}</b>개 · {fmt(r.score)}점</>, r.wrong, s1(r.okAvgMs)]
    : mode === 'survive'
      ? [r.out == null ? <span class="pill ok">생존</span> : <span class="pill off">{r.out + 1}번째 탈락</span>, `${r.correct}/${r.out == null ? end.total : r.out + 1}`, ((r.okMs ?? 0) / 1000).toFixed(1) + '초']
      : [<b>{fmt(r.score)}</b>, `${r.correct}/${end.total}`, r.avgMs != null ? (r.avgMs / 1000).toFixed(1) + '초' : '-', ...(mode === 'item' ? [`${r.used ?? 0}번 씀`] : [])];
  let meBox;
  if (mode === 'first') meBox = <><div class="hot"><span class="k">내 순위</span><span class="v">{myRow?.rank ?? '-'}<small>위 / {end.ranking.length}명</small></span></div>
    <div><span class="k">먼저 맞힘</span><span class="v">{myRow?.correct ?? 0}<small>개 / {end.total}</small></span></div>
    <div><span class="k">틀림</span><span class="v">{myRow?.wrong ?? 0}<small>개</small></span></div>
    <div><span class="k">평균 맞힌 시간</span><span class="v">{myRow?.okAvgMs != null ? (myRow.okAvgMs / 1000).toFixed(1) : '-'}<small>초</small></span></div></>;
  else if (mode === 'survive') meBox = <><div class="hot"><span class="k">내 순위</span><span class="v">{myRow?.rank ?? '-'}<small>위 / {end.ranking.length}명</small></span></div>
    <div><span class="k">결과</span><span class="v">{myRow?.out == null ? '생존' : <>{myRow.out + 1}<small>번째 탈락</small></>}</span></div>
    <div><span class="k">맞힘</span><span class="v">{myRow?.correct ?? 0}<small>개</small></span></div>
    <div><span class="k">버틴 문항</span><span class="v">{myRow?.out == null ? end.total : myRow.out}<small>개</small></span></div></>;
  else meBox = <><div class="hot"><span class="k">내 순위</span><span class="v">{myRow?.rank ?? '-'}<small>위 / {end.ranking.length}명</small></span></div>
    <div><span class="k">점수</span><span class="v">{fmt(myRow?.score ?? 0)}</span></div>
    <div><span class="k">맞힘</span><span class="v">{myOk}<small>/ {end.total}</small></span></div>
    <div><span class="k">평균 답 시간</span><span class="v">{avg}<small>초</small></span></div></>;
  return <>
    <section class="phead"><div class="phead-in">
      <a class="back" href="/battle">← 로비</a>
      <h1>대결 결과<span class="aside">방 {room.no} · {modeName(mode)} · {earlyEnd ? `${end.want}문제 중 ${end.total}번째에서 끝` : `${end.total}문제`}</span></h1>
      <p class="lead">{c.subject} · {examShort(c.exam)} · {room.scopeLabel} · 문항당 {c.sec}초 · {end.players}명{endNote && <><br /><b class="end-note">{endNote}</b></>}
        {mode === 'item' && myRow && <><br /><span class="bi-res">아이템 <b>{myRow.used ?? 0}</b>번 사용 · 상자 <b>{myRow.got ?? 0}</b>개 받음</span></>}</p>
      <div class="podium">{pod(end.ranking[1], 2)}{pod(end.ranking[0], 1)}{pod(end.ranking[2], 3)}</div>
      {watched ? <div class="bq-band"><b>구경한 판이에요</b><span>대기실로 가면 다음 판부터 참가해요</span></div> : <div class="res-me">{meBox}</div>}
    </div></section>
    <div class="page"><div class="deskcols"><div>
      <div class="sec">전체 순위<span class="m m2">{rankNote}</span></div>
      <div class="table-wrap"><table class={'table rtable mode-' + BATTLE_MODE_INFO[mode].letter}><thead><tr><th class="n" style={{ width: 56 }}>순위</th><th>닉네임</th>{cols.map((x) => <th key={x} class="n">{x}</th>)}</tr></thead><tbody>
        {end.ranking.map((r) => (
          <tr key={r.userId} class={(r.userId === meId ? 'me' : '') + (mode === 'survive' && r.out != null ? ' out' : '')}><td class="n" style={{ fontWeight: r.rank <= 3 ? 600 : 500 }}>{r.rank}</td>
            <td><span class="avx"><Av nick={r.nick} cls={'md' + (r.userId === meId ? ' me' : '')} /><b>{r.nick}</b>{r.userId === meId && <span class="muted">나</span>}{r.leftEarly && <span class="muted">중도 퇴장</span>}</span></td>
            {cells(r).map((x, i) => <td key={i} class="n">{x}</td>)}</tr>
        ))}
      </tbody></table></div>
      <div class="sec">문항별 결과<span class="m m2">{mode === 'first' ? '오른쪽: 먼저 맞힌 사람' : mode === 'survive' ? '오른쪽: 그 문항에서 탈락한 사람' : '해설은 다시 풀 목록에서'}</span></div>
      <div class="rows">{end.questions.map((q) => {
        const h = mineBy.get(q.qi);
        const ok = okOf(q.qi);
        const ansT = q.type === 'short' ? q.display : ansText(q.type, q.answer);
        let mine, rr, noCls;
        if (mode === 'first') {
          mine = ok ? <> · <span class="okt">내가 먼저 맞힘</span></> : h?.value != null ? <> · 내 답 <s class="my">{ansText(q.type, h.value)}</s></> : ' · 안 냄';
          rr = q.winner != null ? <><b>{nickOf(q.winner)}</b>{sec1(q.winnerMs)}</> : <><b>-</b>{q.why === 'allwrong' ? '모두 틀림' : '못 맞힘'}</>;
          noCls = ok ? 'ok' : h?.value != null ? 'ng' : 'skip';
        } else if (mode === 'survive') {
          mine = h?.spect ? <> · <span class="skip">구경</span></> : ok ? '' : <> · 내 답 <s class="my">{ansText(q.type, h?.value ?? null)}</s>{q.out.includes(meId ?? -1) ? ' · 탈락' : ''}</>;
          rr = q.tie ? <><b>탈락 없음</b>모두 틀림</> : q.out.length ? <><b>{q.out.map(nickOf).join(' · ')}</b>탈락</> : <><b>탈락 없음</b>{q.aliveBefore}명 생존</>;
          noCls = ok ? 'ok' : h?.spect ? 'skip' : 'ng';
        } else {
          mine = ok ? '' : <> · 내 답 <s class="my">{ansText(q.type, h?.value ?? null)}</s></>;
          rr = <><b>{ok ? '+' + h!.points : '0'}</b>{q.rightN}/{end.players}명 맞힘</>;
          noCls = ok ? 'ok' : 'ng';
        }
        return <div key={q.qi} class="res-q"><span class={'no ' + noCls}>{q.qi + 1}</span><div><div class="qt">{q.question}</div>
          <div class="qa">{TYPE_LABEL[q.type]} · 정답 <b>{ansT}</b>{mine}</div></div>
          <div class="rr">{rr}</div></div>;
      })}</div>
    </div><aside>
      {watched ? null : wrong.length > 0 ? (
        <div class={'panel side-card wrong-box' + (sent ? ' sent' : '')}><div class="side-head"><span>{battleScored(mode) ? '틀린 문제' : '틀리거나 못 낸 문제'} {wrong.length}개</span>
            {choosable.length > 0 && <button type="button" class="wb-all" onClick={toggleAll}>{allOn ? '모두 해제' : '모두 선택'}</button>}</div>
          <p class="wb-note">답 낸 문제만 골라 뒀어요.{dupN ? ` 이미 다시 풀 목록에 있는 ${dupN}개는 빼요.` : ''}</p>
          {wrong.map((q) => {
            const h = mineBy.get(q.qi);
            const tail = !preChecked(q.qi) && <span class="muted"> ({h?.spect ? '구경' : '안 냄'})</span>;
            if (pinned.has(q.itemId)) return <div key={q.qi} class="wq dup"><span class="ck-dup" aria-hidden="true">✓</span><span><b class="m">{q.qi + 1}</b> {q.question}{tail} <span class="dup-tag">이미 담음</span></span></div>;
            return <label key={q.qi} class={'wq' + (sent && picked.has(q.itemId) ? ' in' : '')}><input type="checkbox" disabled={!!sent} checked={picked.has(q.itemId)} onChange={() => { const s = new Set(picked); if (s.has(q.itemId)) s.delete(q.itemId); else s.add(q.itemId); setPicked(s); }} /><span><b class="m">{q.qi + 1}</b> {q.question}{tail} <span class="new-tag">담음</span></span></label>;
          })}
          <button class="primary-btn split" disabled={!!sent || busy || !picked.size} onClick={() => void send()}>{sent ? '넣었어요' : picked.size ? '다시 풀 목록에 넣기' : '넣을 문제를 골라 주세요'}<span class="m m2">{sent ? `${sent}개 ✓` : `${picked.size}개 →`}</span></button>
          <div class="banner ok done-line" style={{ margin: '10px 0 0', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><span>{sent}개를 넣었어요. 오답 분석 화면의 다시 풀 목록에 있어요.</span><a href={'/analysis' + qs({ subject: c.subject, exam: c.exam })}>바로 보기</a></div>
        </div>
      ) : <div class="panel side-card"><div class="side-head">틀린 문제 없음</div><p class="note">모두 맞혔어요!</p></div>}
      <div class="panel side-card res-acts"><button class="primary-btn sage" onClick={bSend.dismissEnd}>{watched ? '대기실로 — 다음 판 참가' : '같은 방에서 한 판 더'}</button><a class="primary-btn ghost" href="/battle">로비로</a>
        <p class="note">한 판 더를 누르면 대기실로 돌아가요. 방장이 범위 · 방식을 바꿀 수 있어요. 대결 기록은 열공 점수 · 리더보드에 들어가지 않아요.</p></div>
      <ChatPanel room={room} cls="result-chat" />
    </aside></div></div>
  </>;
}
