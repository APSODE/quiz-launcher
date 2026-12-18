// 실시간 대결 화면 (시안 battle-2026-12-18): 로비 → 대기실 → 경기 → 결과. 방식은 A(동시 답 점수전)만, B · C 는 준비 중.
// 방 · 경기 상태는 lib/battle.ts(웹소켓). 정답 · 해설은 서버가 공개할 때만 온다. 대결 기록은 열공 점수 · 리더보드에 들어가지 않는다.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  BATTLE_BASE, BATTLE_BONUS, BATTLE_CHAT_MAX, BATTLE_MAX, BATTLE_N, BATTLE_REVEAL_MS, BATTLE_SEC, BATTLE_DROP_MS,
  type BattleConfig, type BattlePool, type BattleRoomSummary, type BattleRoomView, type BattleScope, type BattleScore, type Exam,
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

const fmt = (n: number) => n.toLocaleString('ko-KR');
const sec1 = (ms: number | null | undefined) => (ms == null ? '' : (ms / 1000).toFixed(1) + '초');
const examShort = (e: Exam) => e.replace('고사', '');
const TYPE_LABEL = { ox: 'OX', choice: '객관식', short: '단답' } as const;

function Av({ nick, cls }: { nick: string; cls?: string }) {
  return <span class={'av' + (cls ? ' ' + cls : '')} aria-hidden="true">{initial(nick)}</span>;
}

/** 100ms 마다 다시 그리기 (타이머 · 남은 시간) */
function useTick(on: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setN((x) => x + 1), 100);
    return () => clearInterval(t);
  }, [on]);
  return n;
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
  return <>
    <section class="phead"><div class="phead-in">
      <h1>실시간 대결</h1>
      <p class="lead">친구들과 같은 문제를 동시에 풀고 점수로 겨뤄요. 정답은 시간이 끝나야 공개되고, 대결 기록은 열공 점수에 들어가지 않아요.</p>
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
          const play = r.state !== 'waiting', full = r.count >= r.max;
          return (
            <div key={r.no} class={'room-row' + (play ? ' playing' : '')}>
              <div class="rno">{r.no}<small>방 번호</small></div>
              <div class="rinfo"><b>{r.name}</b><span class="d">{r.subject} · {examShort(r.exam)} · {r.scopeLabel}</span>
                <span class="meta"><span><span class="m">{r.n}</span>문제</span><span>문항당 <span class="m">{r.sec}</span>초</span><span>동시 답 점수전</span>{play && <span class="pill">경기 중 {r.qi}/{r.total}</span>}</span></div>
              <div class="rppl"><span class="avs">{r.faces.slice(0, 4).map((n) => <Av key={n} nick={n} cls="s" />)}</span><span><span class="m">{r.count}</span>/{r.max}명</span></div>
              {play ? <button class="btn ghost sm" disabled>경기 중</button> : full ? <button class="btn ghost sm" disabled>꽉 찼어요</button> : <a class="btn sm" href={'/battle/' + r.no}>들어가기</a>}
            </div>
          );
        })}
      </div>
      <p class="note" style={{ padding: '4px 4px 0' }}>경기 중인 방은 끝나고 대기실로 돌아오면 들어갈 수 있어요. 방은 아무도 없으면 바로 닫혀요.</p>
    </div><aside>
      <div class="make-card"><span class="k">과목 · 범위 · 문제 수를 고르고 친구를 부르세요</span><span class="v">새 대결 방 만들기</span>
        <button class="go" onClick={() => setMaking(true)}>방 만들기 <span class="m">→</span></button></div>
      <div class="panel side-card"><div class="side-head">방 번호로 들어가기<span class="m m2">숫자 4자리</span></div>
        <form class="code-join" onSubmit={join}><input class="input m" inputMode="numeric" maxLength={4} placeholder="0000" aria-label="방 번호" value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value.replace(/\D/g, ''))} /><button class="btn">들어가기</button></form>
        <p class="note" style={{ marginTop: 8 }}>목록에 숨긴 방도 번호로 들어갈 수 있어요.</p></div>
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
    <div class="panel side-card"><div class="side-head">점수 내는 법<span class="m m2">A · 동시 답 점수전</span></div><ul class="rule-list">
      <li><span class="m">1</span><span>모두 같은 문제를 같은 시간에 풀어요. 답은 <strong>한 번</strong>만 낼 수 있어요.</span></li>
      <li><span class="m">2</span><span>맞히면 <b>{BATTLE_BASE}</b>점 + 남은 시간 보너스 최대 <b>{BATTLE_BONUS}</b>점.</span></li>
      <li><span class="m">3</span><span>시간이 끝나면 정답과 모두의 답이 공개되고 순위가 바뀌어요.</span></li>
      <li><span class="m">4</span><span>점수가 같으면 답을 낸 시간의 합이 짧은 사람이 앞서요.</span></li></ul></div>
  );
}

// 방 만들기 · 설정 바꾸기 창
type Draft = { subject: string; exam: Exam; kind: BattleScope['kind']; units: string[]; paths: string[]; n: number; sec: number; max: number; visible: boolean };
function MakeDialog({ initial: init, edit, onClose, onSubmit }: { initial?: BattleConfig; edit?: boolean; onClose: () => void; onSubmit: (c: BattleConfig) => void | Promise<void> }) {
  const m = manifest.value;
  const subjects = (m?.subjects ?? []).filter((s) => s.exams.length);
  const first = subjects[0];
  const [d, setD] = useState<Draft>(() => ({
    subject: init?.subject ?? first?.subject ?? '', exam: init?.exam ?? first?.exams[first.exams.length - 1] ?? '기말고사',
    kind: init?.scope.kind ?? 'all', units: init?.scope.kind === 'unit' ? init.scope.units : [], paths: init?.scope.kind === 'set' ? init.scope.paths : [],
    n: init?.n ?? 10, sec: init?.sec ?? 15, max: init?.max ?? 8, visible: init?.visible ?? true,
  }));
  const [pool, setPool] = useState<BattlePool | null>(null);
  const [busy, setBusy] = useState(false);
  const node = subjects.find((s) => s.subject === d.subject);
  useEffect(() => {
    if (!d.subject) return;
    setPool(null);
    let alive = true;
    api.battlePool(d.subject, d.exam).then((p) => { if (alive) setPool(p); }).catch(() => { if (alive) setPool({ total: 0, units: [], sets: [] }); });
    return () => { alive = false; };
  }, [d.subject, d.exam]);
  const up = (p: Partial<Draft>) => setD({ ...d, ...p });
  const chips = <T extends string | number>(list: readonly T[], cur: T, label: (v: T) => string, pick: (v: T) => void) => (
    <div class="pick-chips">{list.map((v) => <button type="button" key={String(v)} class={cur === v ? 'on' : ''} onClick={() => pick(v)}>{label(v)}</button>)}</div>
  );
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const avail = !pool ? null : d.kind === 'all' ? pool.total : d.kind === 'unit' ? pool.units.filter((u) => d.units.includes(u.unit)).reduce((a, u) => a + u.n, 0) : pool.sets.filter((s) => d.paths.includes(s.path)).reduce((a, s) => a + s.n, 0);
  const scope: BattleScope = d.kind === 'all' ? { kind: 'all' } : d.kind === 'unit' ? { kind: 'unit', units: d.units } : { kind: 'set', paths: d.paths };
  const ok = !!d.subject && !!avail && !busy;
  const submit = async () => {
    if (!ok) return;
    setBusy(true);
    try { await onSubmit({ subject: d.subject, exam: d.exam, scope, n: d.n, sec: d.sec, max: d.max, mode: 'score', visible: d.visible }); }
    finally { setBusy(false); }
  };
  return (
    <Dialog label={edit ? '설정 바꾸기' : '방 만들기'} onClose={onClose} cls="mkdlg">
      <button class="close" onClick={onClose} aria-label="닫기">×</button>
      <h2>{edit ? '대결 설정 바꾸기' : '대결 방 만들기'}</h2>
      <p>{edit ? '바꾸면 모두 준비가 풀려요.' : '만들면 방 번호가 생겨요. 방장이 시작하면 모두 같은 문제를 풀어요.'}</p>
      <div class="egrp"><div class="lab2">과목</div>{chips(subjects.map((s) => s.subject), d.subject, (v) => v, (v) => {
        const nd = subjects.find((s) => s.subject === v);
        up({ subject: v, exam: nd && !nd.exams.includes(d.exam) ? nd.exams[nd.exams.length - 1] : d.exam, units: [], paths: [] });
      })}</div>
      <div class="egrp"><div class="lab2">시험</div>{chips(node?.exams ?? [d.exam], d.exam, (v) => v, (v) => up({ exam: v, units: [], paths: [] }))}</div>
      <div class="egrp"><div class="lab2">범위<span class="muted">OX · 객관식 · 단답만 나와요 (서술형 · 연습 · 숨김 · 신고 문항 빼고)</span></div>
        {chips(['all', 'unit', 'set'] as const, d.kind, (v) => ({ all: '과목 전체 무작위', unit: '특정 장', set: '특정 세트' })[v], (v) => up({ kind: v }))}
        {!pool ? <div class="scope-pick">불러오는 중…</div>
          : d.kind === 'all' ? <div class="scope-pick">{examShort(d.exam)} 범위 안 문제 세트에서 무작위로 골라요.<span class="m m2" style={{ display: 'block', margin: '4px 0 0' }}>쓸 수 있는 문항 {pool.total}개</span></div>
          : d.kind === 'unit' ? <div class="scope-pick">{pool.units.map((u) => <label key={u.unit}><input type="checkbox" checked={d.units.includes(u.unit)} onChange={() => up({ units: toggle(d.units, u.unit) })} />{u.unit}<span class="m">{u.n}문항</span></label>)}{!pool.units.length && '쓸 수 있는 문항이 없어요.'}</div>
          : <div class="scope-pick">{pool.sets.map((s) => <label key={s.path}><input type="checkbox" checked={d.paths.includes(s.path)} onChange={() => up({ paths: toggle(d.paths, s.path) })} />{s.title}<span class="m">{s.n}문항</span></label>)}{!pool.sets.length && '쓸 수 있는 문항이 없어요.'}</div>}
      </div>
      <div class="egrp"><div class="lab2">문제 수{avail != null && avail < d.n && avail > 0 ? <span class="muted">범위에 {avail}문항뿐이라 {avail}문제만 나와요</span> : null}</div>{chips(BATTLE_N, d.n as typeof BATTLE_N[number], (v) => v + '문제', (v) => up({ n: v }))}</div>
      <div class="egrp"><div class="lab2">문항당 제한 시간</div>{chips(BATTLE_SEC, d.sec as typeof BATTLE_SEC[number], (v) => v + '초', (v) => up({ sec: v }))}</div>
      <div class="egrp"><div class="lab2">최대 인원<span class="muted">방장 포함</span></div>{chips(BATTLE_MAX, d.max as typeof BATTLE_MAX[number], (v) => v + '명', (v) => up({ max: v }))}</div>
      <div class="egrp"><div class="lab2">방식</div><div class="mode-list">
        <button type="button" class="mode-opt on"><span class="dot" /><span><span class="t">A · 동시 답 점수전</span><span class="d">모두 답을 내고 시간이 끝나면 공개. 맞히면 100점 + 남은 시간 보너스.</span></span><span class="pill ok">고름</span></button>
        <button type="button" class="mode-opt" disabled><span class="dot" /><span><span class="t">B · 먼저 맞히기</span><span class="d">가장 먼저 맞힌 한 사람만 점수.</span></span><span class="pill off">준비 중</span></button>
        <button type="button" class="mode-opt" disabled><span class="dot" /><span><span class="t">C · 생존전</span><span class="d">틀리면 탈락, 마지막까지 남는 사람이 승리.</span></span><span class="pill off">준비 중</span></button>
      </div></div>
      <label class="sw"><span><span class="t">열린 방 목록에 보이기</span><span class="d">끄면 방 번호를 아는 사람만 들어와요</span></span>
        <span class="switch"><input type="checkbox" checked={d.visible} onChange={(e) => up({ visible: (e.target as HTMLInputElement).checked })} /></span></label>
      <div class="cnt">예상 경기 시간 약 <b>{Math.ceil(d.n * (d.sec + BATTLE_REVEAL_MS / 1000 + 1) / 60)}</b>분 · 문항 <b>{d.n}</b>개 × (풀이 {d.sec}초 + 공개 {BATTLE_REVEAL_MS / 1000}초)</div>
      <button class="primary-btn split" disabled={!ok} onClick={() => void submit()}>{edit ? '설정 바꾸기' : '방 만들기'}<span class="m m2">{d.subject} · {examShort(d.exam)} · {d.n}문제 →</span></button>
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
  const ticking = !!(b.q || b.reveal || b.countdownUntil || b.status === 'down' || b.room?.players.some((p) => p.conn === 'drop'));
  useTick(ticking);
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
    <div class={'panel side-card chat' + (cls ? ' ' + cls : '')}><div class="side-head">채팅<span class="m m2">방 안에서만 · 나가면 사라져요</span></div>
      <div class="chat-list" ref={ref}>
        {room.chat.map((m, i) => m.from == null ? <div key={i} class="msg sys">{m.text}</div>
          : m.from === myId ? <div key={i} class="msg mine"><span class="bub">{m.text}</span></div>
          : <div key={i} class="msg"><Av nick={m.nick} /><div><div class="who2">{m.nick}</div><span class="bub">{m.text}</span></div></div>)}
      </div>
      <form class="chat-in" onSubmit={send}><input class="input" placeholder="한마디 남기기" maxLength={BATTLE_CHAT_MAX} aria-label="채팅" value={text} onInput={(e) => setText((e.target as HTMLInputElement).value)} /><button class="btn sm">보내기</button></form>
    </div>
  );
}

function ConfChips({ room, onEdit }: { room: BattleRoomView; onEdit?: () => void }) {
  const c = room.config;
  return (
    <div class="conf-chips"><span>{c.subject} · {examShort(c.exam)}</span><span>{room.scopeLabel}</span><span><span class="m">{c.n}</span>문제</span><span>문항당 <span class="m">{c.sec}</span>초</span><span>동시 답 점수전</span><span>최대 <span class="m">{c.max}</span>명</span>{!c.visible && <span>목록에 안 보임</span>}
      {onEdit && <button class="edit" onClick={onEdit}>설정 바꾸기</button>}</div>
  );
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
  const left = b.countdownUntil ? Math.max(1, Math.ceil((b.countdownUntil - Date.now()) / 1000)) : 0;
  const seats = [];
  for (let i = active.length; i < room.config.max; i++) seats.push(<div key={'e' + i} class="seat empty">빈 자리</div>);
  return <>
    <section class="phead"><div class="phead-in">
      <a class="back" href="/battle">← 로비</a>
      <h1>{room.name}<span class="aside">방 {room.no}</span></h1>
      <div class="room-code"><span class="m m2">방장: {isHost ? '나' : host?.nick ?? '-'} · 대기 중</span><button onClick={copy}>방 번호 복사</button></div>
      <ConfChips room={room} onEdit={isHost ? () => setEditing(true) : undefined} />
    </div></section>
    {b.status === 'down' && <div class="drop-bar">연결이 끊겼어요 · 다시 연결하는 중 <button class="btn sm" onClick={reconnectNow}>지금 다시 연결</button></div>}
    <div class="page"><div class="deskcols"><div>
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
      <div class="start-bar">
        {isHost ? <>
          <button class={'primary-btn split' + (all ? ' sage' : '')} disabled={!all} onClick={() => bSend.start()}>{all ? '시작하기' : others.length ? '모두 준비하면 시작할 수 있어요' : '친구가 들어오길 기다리는 중'}<span class="m m2">준비 {readyN}/{others.length}명</span></button>
          <p class="note">2명 이상이면 시작할 수 있어요. 시작하면 3초 뒤 첫 문제가 나오고, 그 뒤로는 새로 들어올 수 없어요.</p>
        </> : <>
          <button class={'primary-btn split' + (meP?.ready ? ' ready-on' : '')} onClick={() => bSend.ready(!meP?.ready)}>{meP?.ready ? '준비 완료 — 누르면 취소' : '준비'}<span class="m m2">{meP?.ready ? '방장이 시작하길 기다리는 중' : `준비 ${readyN}/${others.length}명`}</span></button>
          <p class="note">방장({host?.nick ?? '-'})이 시작하면 3초 뒤 첫 문제가 나와요. 경기 중에 나가면 그 판은 기권으로 남아요.</p>
        </>}
      </div>
    </div><aside><ChatPanel room={room} /></aside></div></div>
    {editing && <MakeDialog edit initial={room.config} onClose={() => setEditing(false)} onSubmit={(c) => { if (bSend.config(c)) setEditing(false); }} />}
    {b.countdownUntil && <div class="cover"><div style={{ textAlign: 'center' }}><div class="cd" key={left}>{left}</div>
      <div class="cd-sub">{room.config.subject} · {examShort(room.config.exam)} · {room.config.n}문제 · 문항당 {room.config.sec}초</div></div></div>}
  </>;
}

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

function RankRows({ b, ids, h, now }: { b: BattleUi; ids: number[]; h: number; now: number }) {
  const room = b.room!, rv = b.reveal, q = b.q;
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
        let st, dl = null;
        if (p.conn === 'gone') st = <span class="st gone">기권</span>;
        else if (p.conn === 'drop') st = <span class="st drop">연결 끊김{p.dropUntil && p.dropUntil > now ? ` · ${Math.ceil((p.dropUntil - now) / 1000)}초 기다리는 중` : ''}</span>;
        else if (rv && pick) { st = <span class="st">{ansText(q?.type ?? 'short', pick.value)}{pick.ms != null ? ' · ' + sec1(pick.ms) : ''}</span>; dl = pick.correct ? <span class="dl ok">+{pick.points}</span> : <span class="dl no">0</span>; }
        else st = b.submitted.includes(id) ? <span class="st sub">냈어요</span> : <span class="st">푸는 중…</span>;
        let mv = null;
        if (rv && moved) { const d = oldOrder.indexOf(id) - newOrder.indexOf(id); if (d > 0) mv = <span class="mv up">▲{d}</span>; else if (d < 0) mv = <span class="mv down">▼{-d}</span>; }
        const rk = s?.rank ?? newOrder.indexOf(id) + 1;
        return (
          <div key={id} class={'lr-row' + (p.me ? ' me' : '') + (p.conn === 'drop' ? ' dropped' : '') + (p.conn === 'gone' ? ' gone' : '') + (rv && moved && pick?.correct ? ' flash' : '')} style={{ top: order.indexOf(id) * h + 'px' }}>
            <span class={'rk' + (rk === 1 ? ' top' : '')}>{rk}</span><Av nick={p.nick} cls={p.me ? 'me' : ''} />
            <span class="nm2"><b>{p.nick}{p.me ? ' (나)' : ''}{mv}</b>{st}</span><span class="sc2"><b>{fmt(s?.score ?? 0)}</b>{dl}</span>
          </div>
        );
      })}
    </div>
  );
}

function GameScreen({ b }: { b: BattleUi }) {
  const room = b.room!, rv = b.reveal, q = b.q;
  const now = Date.now();
  const [quit, setQuit] = useState(false);
  const [sheet, setSheet] = useState(false);
  const meP = room.players.find((p) => p.me)!;
  const ids = room.players.map((p) => p.id);
  const myScore = b.scores.find((s) => s.userId === meP.id);
  const total = q?.total ?? room.game?.total ?? room.config.n;
  const qi = q?.qi ?? rv?.qi ?? 0;
  const type = q?.type ?? 'short';
  const mine = b.myPick?.qi === qi ? b.myPick.value : null;
  const myRv = rv?.picks.find((p) => p.userId === meP.id);
  const locked = mine != null || !!rv;
  const limit = q?.limitMs ?? 1;
  const leftMs = q ? Math.max(0, q.until - now) : 0;
  const pct = rv ? 0 : leftMs / limit;
  const hurry = !rv && leftMs <= 5000;
  const activeN = room.players.filter((p) => p.conn !== 'gone').length;
  const subN = b.submitted.length;
  const [short, setShort] = useState('');
  useEffect(() => { setShort(''); }, [qi]);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (type === 'short' && !locked) inputRef.current?.focus(); }, [qi, type, locked]);
  const submit = (v: boolean | number | string) => { if (!q || locked || leftMs <= 0) return; bSend.answer(q.qi, v); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || locked || e.ctrlKey || e.metaKey || e.altKey) return;
      const tg = (e.target as HTMLElement).tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (q.type === 'ox' && (k === 'o' || k === 'x')) { e.preventDefault(); submit(k === 'o'); }
      if (q.type === 'choice' && /^[1-9]$/.test(k) && +k <= (q.choices?.length ?? 0)) { e.preventDefault(); submit(+k - 1); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  const pickers = (v: Val) => (rv ? rv.picks.filter((p) => p.value === v) : []);
  const mobileIds = useMemo(() => { const o = orderOf(b.scores, ids); const top = o.slice(0, 3); if (!top.includes(meP.id)) top.push(meP.id); return top; }, [b.scores, ids.join(','), meP.id]);
  const C = 2 * Math.PI * 26;
  const myRank = myScore?.rank ?? 1;
  let verdict = null;
  if (rv && myRv) verdict = myRv.correct ? <div class="verdict-line ok">맞혔어요 <span class="m">+{BATTLE_BASE} · 보너스 +{myRv.points - BATTLE_BASE}</span></div>
    : myRv.value == null ? <div class="verdict-line ng">시간이 끝났어요 · 0점</div> : <div class="verdict-line ng">틀렸어요 · 0점</div>;

  let answer;
  if (type === 'ox') {
    const btn = (val: boolean, ch: string, word: string) => {
      let c = 'ox-btn';
      if (rv) c += val === rv.answer ? ' correct' : mine === val || myRv?.value === val ? ' wrong' : ' dim';
      else if (locked && mine === val) c += ' mine-lock';
      const who = pickers(val), isMine = mine === val || myRv?.value === val;
      const sub = rv ? (who.length ? `${who.length}명${isMine ? ' · 나' : ''}` : '아무도 안 고름') : locked ? (mine === val ? '낸 답' : '') : <span class="key-hint">{ch}</span>;
      return <button class={c} disabled={locked} onClick={() => submit(val)}><span class="big-ox">{ch}</span><span class="ox-word">{word}</span><span class="sub">{sub}</span></button>;
    };
    answer = <div class="panel pgrow"><div class="ox-grid">{btn(true, 'O', '맞다')}{btn(false, 'X', '아니다')}</div></div>;
  } else if (type === 'choice') {
    answer = <div class="rows choices pgrow">{(q?.choices ?? []).map((t, i) => {
      let c = 'choice';
      if (rv) c += i === rv.answer ? ' correct' : (mine === i || myRv?.value === i) ? ' wrong' : ' dim';
      else if (locked && mine === i) c += ' mine-lock';
      const who = pickers(i);
      const tg = rv ? (who.length ? <span class="tg2">{who.length}명</span> : null) : locked ? (mine === i ? <span class="tg2">낸 답</span> : null) : i < 9 ? <span class="key-hint">{i + 1}</span> : null;
      return <button key={i} class={c} disabled={locked} onClick={() => submit(i)}><span class="num">{i + 1}</span><span class="tx">{symText(t)}</span>{tg}</button>;
    })}</div>;
  } else if (rv) {
    const okk = !!myRv?.correct;
    answer = <div class="panel ans-cards"><div class="ans-card ok"><span class="k">정답</span><b>{rv.display}</b></div>
      <div class={'ans-card ' + (okk ? 'ok' : 'ng')}><span class="k">내 답</span><b>{mine != null ? String(mine) : myRv?.value != null ? String(myRv.value) : '못 냄'}</b></div></div>;
  } else {
    answer = <div class="panel short-panel"><div class="answer-head"><label class="answer-label" for="short-in">답 쓰기</label><span class="answer-guide">{locked ? '냈어요 · 바꿀 수 없어요' : 'Enter 로 내기 · 한 번만 낼 수 있어요'}</span></div>
      <form class="short-row" onSubmit={(e) => { e.preventDefault(); const v = short.trim(); if (v) submit(v); }}>
        <input ref={inputRef} class="input short1" id="short-in" autoComplete="off" placeholder="여기에 답" maxLength={200} disabled={locked} value={locked && mine != null ? String(mine) : short} onInput={(e) => setShort((e.target as HTMLInputElement).value)} />
        <button class="btn" disabled={locked}>{locked ? '냈음' : '내기'}</button></form>
      <p class="lock-note">띄어쓰기 · 대소문자는 상관없어요. 비슷한 표현은 서버가 인정 답 목록으로 채점해요.</p></div>;
  }

  const sdots = <span class="sdots">{room.players.filter((p) => p.conn !== 'gone').map((p) => <i key={p.id} class={b.submitted.includes(p.id) ? 'on' : p.conn === 'drop' ? 'drop' : ''} />)}</span>;
  let status;
  if (rv) {
    const rightN = rv.picks.filter((p) => p.correct).length;
    const order = orderOf(b.scores, ids);
    const nextLeft = Math.max(0, rv.until - now);
    status = <div class="panel reveal-card"><div class="reveal-head"><span>정답 공개 · 맞힌 사람 {rightN}/{rv.picks.length}</span><span class="m m2">{rv.source || q?.setTitle || ''}</span></div>
      {type !== 'short' && <div class="my-answer" style={{ marginBottom: 6 }}><span class="k">정답</span><b>{symText(rv.display)}</b></div>}
      {rv.explanation && <p class="explain"><RichText text={rv.explanation} /></p>}
      <div class="picks">{order.map((id) => {
        const p = room.players.find((x) => x.id === id)!, pk = rv.picks.find((x) => x.userId === id);
        if (!p || !pk) return null;
        return <div key={id} class="pick-row"><Av nick={p.nick} cls={p.me ? 'me' : ''} /><span class={'a' + (pk.correct ? '' : ' ng')}>{p.me ? '나' : p.nick} · <b>{ansText(type, p.me && mine != null ? mine : pk.value)}</b></span><span class="tm2">{sec1(pk.ms)}</span><span class={'pt ' + (pk.correct ? 'ok' : 'no')}>{pk.correct ? '+' + pk.points : '0'}</span></div>;
      })}</div>
      <div class="m-rank"><div class="rank-head"><span>순위 변화</span><span class="m m2">1~3위 · 나</span></div><RankRows b={b} ids={mobileIds} h={44} now={now} /></div>
      <div class="next-line"><span>{rv.last ? '결과 보기까지' : '다음 문제까지'} <b>{Math.ceil(nextLeft / 1000)}</b>초</span><span class="meter"><i style={{ width: (nextLeft / BATTLE_REVEAL_MS) * 100 + '%' }} /></span></div></div>;
  } else if (locked) {
    status = <div class="wait-card"><span class="spin" aria-hidden="true" /><span><span class="t">답을 냈어요 · 다른 사람을 기다리는 중</span><span class="s">모두 내거나 시간이 끝나면 정답이 공개돼요</span></span>
      <span class="cnt2">{sdots}<span class="m">{subN}<small>/{activeN}명</small></span></span></div>;
  } else {
    const kb = type === 'ox' ? 'O · X 키로 바로 낼 수 있어요' : type === 'choice' ? '숫자 키로 바로 낼 수 있어요' : '';
    status = <div class="lock-note" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px 12px', marginTop: 10 }}><span class="kbd-txt">{kb}</span><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>제출 {sdots}<b class="m">{subN}<small>/{activeN}명</small></b></span></div>;
  }

  return <>
    <section class="pband"><div class="pband-in">
      <div class="pbar"><button class="back" onClick={() => setQuit(true)}>← 나가기</button><span class="gbar-mid">방 {room.no} · 동시 답 점수전 · {activeN}명</span><span class="m">{qi + 1} / {total}</span></div>
      <div class="seg">{Array.from({ length: total }, (_, i) => { const h = b.hist[i]; return <span key={i} class={h && (i < qi || (i === qi && rv)) ? (h.correct ? 'd' : 'x') : i === qi ? 'c' : ''} />; })}</div>
      <div class="qhead"><span class="big">{String(qi + 1).padStart(2, '0')}</span><span class="qmeta">{TYPE_LABEL[type]}</span>
        <div class="timer-wrap"><div class="myscore"><span>내 점수 · {myRank}위</span><b>{fmt(myScore?.score ?? 0)}</b><span class="gain">{rv && myRv?.points ? '+' + myRv.points : ''}</span></div>
          <div class={'ring' + (rv ? ' done' : hurry ? ' hurry' : '')}><svg viewBox="0 0 60 60"><circle class="bgc" cx="30" cy="30" r="26" /><circle class="fgc" cx="30" cy="30" r="26" stroke-dasharray={C.toFixed(1)} stroke-dashoffset={(C * (1 - pct)).toFixed(1)} /></svg><span class="sec2">{rv ? '공개' : Math.ceil(leftMs / 1000)}</span></div></div></div>
      <div class="qtags has-pill"><span>{q?.category ?? ''}</span><button class="g-pill" onClick={() => setSheet(true)}><span class="rk">{myRank}위</span><span class="n">{fmt(myScore?.score ?? 0)}</span>점</button></div>
      <div class="q">{q ? <RichText text={q.question} /> : '정답 공개 중…'}</div>{verdict}
      <div class={'tbar' + (hurry ? ' hurry' : '')}><i style={{ width: pct * 100 + '%' }} /></div>
    </div></section>
    <div class="pwrap"><div class="pmain"><div class="pbody">{answer}{status}</div></div>
      <aside class="paside"><div class="side-card live-rank"><div class="rank-head"><span>순위</span><span class="m m2">{rv ? '정답 공개' : `제출 ${subN}/${activeN}`}</span></div>
        <RankRows b={b} ids={ids} h={48} now={now} />
        <div class="score-rule">맞히면 <b>{BATTLE_BASE}</b> + 남은 시간 보너스(최대 <b>{BATTLE_BONUS}</b>). 틀리거나 못 내면 0. 점수가 같으면 답 낸 시간 합이 짧은 사람이 앞.</div></div></aside></div>
    {quit && <Dialog label="대결에서 나가기" onClose={() => setQuit(false)}><h2>대결에서 나갈까요?</h2><p>나가면 이번 판은 기권으로 남고, 다시 들어올 수 없어요. 지금까지 점수는 결과에 남아요.</p>
      <div class="acts"><button class="primary-btn" onClick={() => setQuit(false)}>계속 풀기</button><button class="primary-btn ghost" onClick={() => { leaveRoom(); navigate('/battle'); }}>나가기</button></div></Dialog>}
    {sheet && <div class="rank-sheet-wrap" onClick={(e) => { if (e.target === e.currentTarget) setSheet(false); }}><div class="rank-sheet"><div class="grab" /><div class="rank-head"><span>지금 순위</span><span class="m m2">{qi + 1}/{total}번째 문제</span></div>
      <RankRows b={b} ids={ids} h={48} now={now} /><button class="rank-sheet-close" onClick={() => setSheet(false)}>닫기</button></div></div>}
  </>;
}

function DropCover({ since }: { since: number }) {
  const left = Math.max(0, since + BATTLE_DROP_MS - Date.now());
  const C = 163.4;
  return (
    <div class="cover" role="alertdialog" aria-label="연결 끊김"><div class="drop-card">
      <div class="ring"><svg viewBox="0 0 60 60"><circle class="bgc" cx="30" cy="30" r="26" /><circle class="fgc" cx="30" cy="30" r="26" stroke-dasharray="163.4" stroke-dashoffset={(C * (1 - left / BATTLE_DROP_MS)).toFixed(1)} /></svg><span class="sec2">{Math.ceil(left / 1000)}</span></div>
      <h2>연결이 끊겼어요</h2><p>다시 연결하는 중이에요. 와이파이 · 데이터를 확인해 주세요.</p>
      <div class="rules2">· <b>30초 안에</b> 돌아오면 그대로 이어서 풀어요. 지금까지 점수는 그대로예요.<br />· 끊긴 동안 지나간 문항은 0점이에요.<br />· 30초가 넘으면 결과에 <b>중도 퇴장</b>으로 남지만, 경기가 끝나기 전에 돌아오면 남은 문항부터 이어서 풀 수 있어요.</div>
      <div class="acts"><button class="primary-btn" onClick={reconnectNow}>지금 다시 연결</button><button class="primary-btn ghost" onClick={() => { detachRoom(); navigate('/battle'); }}>로비로 나가기</button></div>
    </div></div>
  );
}

// ───────── 결과 ─────────
function ResultScreen({ b }: { b: BattleUi }) {
  const end = b.end!, room = b.room!;
  const meId = room.players.find((p) => p.me)?.id ?? me.value?.id;
  const mineBy = new Map(end.mine.map((x) => [x.qi, x]));
  const myRow = end.ranking.find((r) => r.userId === meId);
  const wrong = end.questions.filter((q) => !mineBy.get(q.qi)?.correct);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(wrong.map((q) => q.itemId)));
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const c = room.config;
  const myOk = end.mine.filter((x) => x.correct).length;
  const myMs = end.mine.filter((x) => x.ms != null);
  const avg = myMs.length ? (myMs.reduce((a, x) => a + x.ms!, 0) / myMs.length / 1000).toFixed(1) : '-';
  const pod = (r: typeof end.ranking[number] | undefined, k: number) => r
    ? <div class={'pod p' + k + (r.userId === meId ? ' me' : '')}><Av nick={r.nick} /><span class="nm">{r.nick}</span><span class="sc">{fmt(r.score)}점</span><div class="blk">{r.rank}</div></div>
    : <div />;
  const send = async () => {
    const ids = [...picked];
    if (!ids.length) return;
    setBusy(true);
    try { await api.setPins(end.questions[0]?.subject ?? c.subject, ids, true); setSent(true); toast(`다시 풀 목록에 ${ids.length}개를 넣었어요`, 'ok'); }
    catch (e) { toast(e instanceof ApiError ? e.message : '넣지 못했어요.', 'err'); }
    finally { setBusy(false); }
  };
  return <>
    <section class="phead"><div class="phead-in">
      <a class="back" href="/battle">← 로비</a>
      <h1>대결 결과<span class="aside">방 {room.no} · {end.total}문제</span></h1>
      <p class="lead">{c.subject} · {examShort(c.exam)} · {room.scopeLabel} · 문항당 {c.sec}초 · {end.players}명</p>
      <div class="podium">{pod(end.ranking[1], 2)}{pod(end.ranking[0], 1)}{pod(end.ranking[2], 3)}</div>
      <div class="res-me"><div class="hot"><span class="k">내 순위</span><span class="v">{myRow?.rank ?? '-'}<small>위 / {end.ranking.length}명</small></span></div>
        <div><span class="k">점수</span><span class="v">{fmt(myRow?.score ?? 0)}</span></div>
        <div><span class="k">맞힘</span><span class="v">{myOk}<small>/ {end.total}</small></span></div>
        <div><span class="k">평균 답 시간</span><span class="v">{avg}<small>초</small></span></div></div>
    </div></section>
    <div class="page"><div class="deskcols"><div>
      <div class="sec">전체 순위<span class="m m2">점수 같으면 답 시간 합이 짧은 순</span></div>
      <div class="table-wrap"><table class="table rtable"><thead><tr><th class="n" style={{ width: 56 }}>순위</th><th>닉네임</th><th class="n">점수</th><th class="n">맞힘</th><th class="n">평균 답 시간</th></tr></thead><tbody>
        {end.ranking.map((r) => (
          <tr key={r.userId} class={r.userId === meId ? 'me' : ''}><td class="n" style={{ fontWeight: r.rank <= 3 ? 600 : 500 }}>{r.rank}</td>
            <td><span class="avx"><Av nick={r.nick} cls={'md' + (r.userId === meId ? ' me' : '')} /><b>{r.nick}</b>{r.userId === meId && <span class="muted">나</span>}{r.leftEarly && <span class="muted">중도 퇴장</span>}</span></td>
            <td class="n"><b>{fmt(r.score)}</b></td><td class="n">{r.correct}/{end.total}</td><td class="n">{r.avgMs != null ? (r.avgMs / 1000).toFixed(1) + '초' : '-'}</td></tr>
        ))}
      </tbody></table></div>
      <div class="sec">문항별 내 결과<span class="m m2">해설은 다시 풀 목록에서</span></div>
      <div class="rows">{end.questions.map((q) => {
        const h = mineBy.get(q.qi);
        return <div key={q.qi} class="res-q"><span class={'no ' + (h?.correct ? 'ok' : 'ng')}>{q.qi + 1}</span><div><div class="qt">{q.question}</div>
          <div class="qa">{TYPE_LABEL[q.type]} · 정답 <b>{q.type === 'short' ? q.display : ansText(q.type, q.answer)}</b>{h?.correct ? '' : <> · 내 답 <s class="my">{ansText(q.type, h?.value ?? null)}</s></>}</div></div>
          <div class="rr"><b>{h?.correct ? '+' + h.points : '0'}</b>{q.rightN}/{end.players}명 맞힘</div></div>;
      })}</div>
    </div><aside>
      {wrong.length > 0 ? (
        <div class={'panel side-card wrong-box' + (sent ? ' sent' : '')}><div class="side-head">틀린 문제 {wrong.length}개<span class="m m2">다시 풀 목록으로</span></div>
          {wrong.map((q) => <label key={q.qi} class="wq"><input type="checkbox" disabled={sent} checked={picked.has(q.itemId)} onChange={() => { const s = new Set(picked); if (s.has(q.itemId)) s.delete(q.itemId); else s.add(q.itemId); setPicked(s); }} /><span><b class="m">{q.qi + 1}</b> {q.question}</span></label>)}
          <button class="primary-btn split" disabled={sent || busy || !picked.size} onClick={() => void send()}>{sent ? '넣었어요' : '다시 풀 목록에 넣기'}<span class="m m2">{picked.size}개 {sent ? '✓' : '→'}</span></button>
          <div class="banner ok done-line" style={{ margin: '10px 0 0', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><span>넣었어요. 오답 분석 화면의 다시 풀 목록에 있어요.</span><a href={'/analysis' + qs({ subject: c.subject, exam: c.exam })}>바로 보기</a></div>
        </div>
      ) : <div class="panel side-card"><div class="side-head">틀린 문제 없음</div><p class="note">모두 맞혔어요!</p></div>}
      <div class="panel side-card res-acts"><button class="primary-btn sage" onClick={bSend.dismissEnd}>같은 방에서 한 판 더</button><a class="primary-btn ghost" href="/battle">로비로</a>
        <p class="note">한 판 더를 누르면 대기실로 돌아가요. 방장이 범위를 바꿀 수 있어요. 대결 기록은 열공 점수 · 리더보드에 들어가지 않아요.</p></div>
      <ChatPanel room={room} cls="result-chat" />
    </aside></div></div>
  </>;
}
