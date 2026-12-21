// 실시간 대결 중계 화면 (시안 battle-broadcast-2026-12-21 A안): 교실 TV · 두 번째 모니터에 띄우는 관전 전용 큰 화면.
// 1920×1080 판을 창 크기에 맞춰 통째로 줄여 보인다(스크롤 없음). 보내는 건 없고, 정답 · 해설 · 고른 답은 서버가 공개할 때만 온다.
// 시간 숫자는 Secs 컴포넌트가 스스로 틱하고, 시간 원 · 막대는 CSS 애니메이션이다(Battle.tsx 와 같은 방식).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { BattleReveal, BattleScore, BattleWatchView, BattleQuestion } from '@quiz/core';
import { BATTLE_MODE_INFO, battleScored, type BattleMode } from '@quiz/core';
import { navigate } from '../lib/router.ts';
import { initial } from '../lib/live.ts';
import { startWatch, stopWatch, watchUi, type WatchUi } from '../lib/battleWatch.ts';
import { RichText } from '../components/RichText.tsx';
import { symText } from '../components/SymText.tsx';
import { Spinner } from '../components/common.tsx';
import { Secs, useDrainVars, useNowUntil } from './Battle.tsx';
import { HeldIcons, TimeWait, UseFeed } from './BattleItems.tsx';

const CH = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
const fmt = (n: number) => n.toLocaleString('ko-KR');
const sec1 = (ms: number | null | undefined) => (ms == null ? '' : (ms / 1000).toFixed(1) + '초');
const qnum = (n: number) => (n < 10 ? '0' : '') + n;
const examShort = (e: string) => e.replace('고사', '');
const UNIT: Record<BattleMode, string> = { score: '점', first: '개', survive: '맞힘', item: '점' };
type Pl = BattleWatchView['players'][number];
const BOARD_H = 470;   // 순위판 줄들이 쓸 높이(px, 1080 판 기준)
const RING_C = (2 * Math.PI * 26).toFixed(1);

const Av = ({ nick, cls }: { nick: string; cls?: string }) => <span class={'bc-av' + (cls ? ' ' + cls : '')} aria-hidden="true">{initial(nick)}</span>;

function ansLabel(type: string, v: boolean | number | string | null, choices?: string[], display?: string): string {
  if (type === 'ox') return v === true ? 'O (맞다)' : 'X (아니다)';
  if (type === 'choice' && typeof v === 'number') return `${CH[v] ?? v + 1} ${choices?.[v] ?? ''}`;
  return display ?? String(v ?? '');
}

// ───────── 시간 ─────────
function Ring({ until, dur }: { until: number | null; dur: number }) {
  const vars = useDrainVars(until ?? 0, dur, 5000);
  const run = until != null;
  return (
    <div key={run ? 'r' + until : 'stop'} class={'bc-ring' + (run ? ' run' : ' done')} style={run ? vars : undefined}>
      <svg viewBox="0 0 60 60"><circle class="bgc" cx="30" cy="30" r="26" /><circle class="fgc" cx="30" cy="30" r="26" stroke-dasharray={RING_C} stroke-dashoffset={run ? '0' : RING_C} /></svg>
      <span class="sec2">{run ? <Secs until={until} /> : '공개'}</span>
    </div>
  );
}
function Tbar({ until, dur }: { until: number | null; dur: number }) {
  const vars = useDrainVars(until ?? 0, dur, 5000);
  const run = until != null;
  return <div key={run ? 'b' + until : 'stop'} class={'bc-tbar' + (run ? ' run' : ' done')} style={run ? vars : undefined}><i /></div>;
}
/** 점수가 올라가는 숫자 (이 컴포넌트가 스스로 다시 그린다) */
function CountUp({ from, to, run }: { from: number; to: number; run: boolean }) {
  const [v, setV] = useState(run ? from : to);
  useEffect(() => {
    if (!run || from === to) { setV(to); return; }
    setV(from);
    let raf = 0;
    const t0 = performance.now();
    const f = (t: number) => { const k = Math.min(1, (t - t0) / 1100); setV(Math.round(from + (to - from) * k)); if (k < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [from, to, run]);
  return <>{fmt(v)}</>;
}
function CdNum({ until }: { until: number }) {
  const now = useNowUntil(until, 100);
  return <div class="bc-cdn" key={Math.max(1, Math.ceil((until - now) / 1000))}>{Math.max(1, Math.ceil((until - now) / 1000))}</div>;
}

// ───────── 머리 띠 ─────────
function Segs({ total, qi, done }: { total: number; qi: number; done: boolean }) {
  const a = [];
  for (let i = 0; i < total; i++) a.push(<i key={i} class={i < qi || (i === qi && done) ? 'd' : i === qi ? 'c' : ''} />);
  return <div class="bc-segs">{a}</div>;
}
const TopRow = ({ room, right }: { room: BattleWatchView; right: preact.ComponentChildren }) => {
  const n = room.players.filter((p) => p.conn !== 'gone').length;
  return <div class="bc-top"><span class="bc-live"><i />중계</span><span>방 {room.no} · {BATTLE_MODE_INFO[room.mode].name} · {n}명{room.queue > 0 ? ` · 다음 판 대기 ${room.queue}명` : ''}</span><span class="bc-pg">{right}</span></div>;
};
const aliveOf = (room: BattleWatchView) => room.players.filter((p) => p.out == null && p.conn !== 'gone').length;

function Verdict({ room, q, rv, subN, subTotal, subDots }: { room: BattleWatchView; q: BattleQuestion; rv: BattleReveal | null; subN: number; subTotal: number; subDots: preact.ComponentChildren }) {
  const nick = (id: number | null | undefined) => room.players.find((p) => p.id === id)?.nick ?? '';
  if (!rv) return <div class="bc-vline"><div class="bc-verdict mid">제출 <span class="m">{subN}/{subTotal}명</span> {subDots}</div><div class="bc-vr off">답 내용은 공개할 때까지 숨겨요</div></div>;
  let v;
  if (room.mode === 'first') {
    v = rv.winner != null ? <>● {nick(rv.winner)} 님이 먼저 맞혔어요 <span class="m">{sec1(rv.picks.find((p) => p.userId === rv.winner)?.ms)}</span></>
      : <>● {rv.why === 'allwrong' ? '도전한 사람이 모두 틀렸어요' : '시간 안에 아무도 못 맞혔어요'}</>;
  } else if (room.mode === 'survive') {
    v = rv.tie ? <>● 모두 틀려서 탈락 없음 · 남은 {rv.alive}명</> : rv.out.length ? <>● {rv.out.map(nick).join(' · ')} 님이 탈락했어요 · 남은 {rv.alive}명</> : <>● 탈락 없음 · 남은 {rv.alive}명</>;
  } else {
    const best = rv.picks.filter((p) => p.correct && p.ms != null).sort((a, b) => a.ms! - b.ms!)[0];
    v = best ? <>● {nick(best.userId)} 님이 가장 빨리 맞혔어요 <span class="m">{sec1(best.ms)}</span></> : <>● 맞힌 사람이 없어요</>;
  }
  return <div class="bc-vline"><div class="bc-verdict ok">{v}</div><div class="bc-vr">정답 <b>{symText(ansLabel(q.type, rv.answer, q.choices, rv.display))}</b></div></div>;
}

function Band({ w, room, q, rv }: { w: WatchUi; room: BattleWatchView; q: NonNullable<WatchUi['q']>; rv: WatchUi['reveal'] }) {
  const mode = room.mode;
  const total = q.total;
  const sc = [...w.scores].sort((a, b) => a.rank - b.rank);
  const top = sc[0];
  const topNick = room.players.find((p) => p.id === top?.userId)?.nick ?? '';
  const can = room.players.filter((p) => p.conn !== 'gone' && (mode !== 'survive' || p.out == null || (rv?.out.includes(p.id) ?? false)));
  const subN = can.filter((p) => w.submitted.includes(p.id)).length;
  const dots = <span class="bc-sdots">{can.map((p) => <i key={p.id} class={w.submitted.includes(p.id) ? (mode === 'first' ? 'x' : 'on') : ''} />)}</span>;
  const cat = [q.setTitle, q.category].filter(Boolean).join(' · ');
  const len = q.question.length;
  return (
    <div class={'bc-band' + (rv ? ' reveal' : '')}>
      <TopRow room={room} right={<><b>{q.qi + 1}</b> / {total}</>} />
      <Segs total={total} qi={q.qi} done={!!rv} />
      <div class="bc-bt-main">
        <div><div class="bc-bn"><span>{qnum(q.qi + 1)}</span><small>{({ ox: 'OX', choice: '객관식', short: '단답' })[q.type]}</small></div><div class="bc-bcat">{cat}</div></div>
        <div class="bc-bt-r">
          {mode === 'survive'
            ? <div class="bc-alive"><small>남은 사람</small><b>{rv ? rv.alive : aliveOf(room)}</b><span>/{room.players.filter((p) => p.conn !== 'gone').length}명</span></div>
            : top && <div class="bc-myscore"><small>1위 · {topNick}</small><b>{fmt(mode === 'first' ? top.correct : top.score)}<small>{UNIT[mode]}</small></b></div>}
          <Ring until={rv ? null : q.until} dur={q.limitMs} />
        </div>
      </div>
      <div class={'bc-bq' + (len > 220 ? ' s2' : len > 110 ? ' s1' : '')}><RichText text={q.question} /></div>
      <Verdict room={room} q={q} rv={rv} subN={subN} subTotal={can.length} subDots={dots} />
      {mode === 'item' && !rv && <UseFeed big uses={w.uses.filter((u) => u.qi === q.qi)} nick={(id) => room.players.find((p) => p.id === id)?.nick ?? ''} meId={null} />}
      {mode === 'item' && !rv && <TimeWait uses={w.uses.filter((u) => u.qi === q.qi)} nick={(id) => room.players.find((p) => p.id === id)?.nick ?? ''} meId={null} show={q.until} />}
      <Tbar until={rv ? null : q.until} dur={q.limitMs} />
    </div>
  );
}

// ───────── 보기 · 제출 현황 · 해설 ─────────
function Choices({ q, rv }: { q: BattleQuestion; rv: BattleReveal | null }) {
  if (q.type === 'ox') {
    const cnt = [rv?.picks.filter((p) => p.value === true).length ?? 0, rv?.picks.filter((p) => p.value === false).length ?? 0];
    return <div class="bc-chs ox">{[true, false].map((v, i) => (
      <div key={i} class={'bc-oxb' + (rv ? (rv.answer === v ? ' ok' : ' dim') : '')}><b>{v ? 'O' : 'X'}</b><span>{v ? '맞다' : '아니다'}</span>{rv && <em>{cnt[i]}명</em>}</div>
    ))}</div>;
  }
  if (q.type === 'choice') {
    const cs = q.choices ?? [];
    return <div class={'bc-chs choice' + (cs.length > 4 ? ' many' : '')}>{cs.map((c, i) => (
      <div key={i} class={'bc-chb' + (rv ? (rv.answer === i ? ' ok' : ' dim') : '')}><span class="cn">{i + 1}</span><span class="tx">{symText(c)}</span>{rv && <em>{rv.picks.filter((p) => p.value === i).length}명</em>}</div>
    ))}</div>;
  }
  const okN = rv?.picks.filter((p) => p.correct).length ?? 0;
  return <div class={'bc-short' + (rv ? ' ok' : '')}>{rv ? <><small>정답</small><b>{symText(rv.display)}</b><span>맞힌 사람 {okN}명</span></> : <><b>단답형</b><span>각자 직접 입력하고 있어요. 정답은 공개할 때 나와요.</span></>}</div>;
}
function Submit({ w, room }: { w: WatchUi; room: BattleWatchView }) {
  const mode = room.mode;
  return (
    <div class="bc-panel bc-subc"><div class="bc-ph"><b>제출 현황</b><span>답 내용은 공개 전에 숨겨요</span></div>
      <div class="bc-sub-grid">{room.players.filter((p) => p.conn !== 'gone').map((p) => {
        const out = mode === 'survive' && p.out != null;
        const g = out ? 'out' : w.submitted.includes(p.id) ? (mode === 'first' ? 'locked' : 'in') : p.conn === 'drop' ? 'drop' : 'think';
        return <div key={p.id} class={'bc-sg s-' + g}><Av nick={p.nick} /><span><b>{p.nick}</b><small>{({ in: '제출함', think: '푸는 중…', locked: '틀려서 잠김', out: '탈락', drop: '연결 끊김' })[g]}</small></span></div>;
      })}</div></div>
  );
}
function Explain({ q, rv }: { q: BattleQuestion; rv: BattleReveal }) {
  return (
    <div class="bc-panel bc-exc"><div class="bc-ph"><b>정답 공개 · 해설</b><span>{[q.setTitle, q.category].filter(Boolean).join(' · ')}</span></div>
      <div class="bc-exb"><span class="al">정답</span><b>{symText(ansLabel(q.type, rv.answer, q.choices, rv.display))}</b></div>
      {rv.explanation ? <div class="bc-ex"><RichText text={rv.explanation} /></div> : <p class="bc-ex none">이 문항은 해설이 없어요.</p>}</div>
  );
}

// ───────── 순위판 (행이 이전 → 새 순위로 미끄러짐) ─────────
function Board({ w, room, rv, rowH }: { w: WatchUi; room: BattleWatchView; rv: WatchUi['reveal']; rowH: number }) {
  const mode = room.mode;
  const byId = new Map(room.players.map((p) => [p.id, p]));
  const ord = (sc: BattleScore[]) => [...sc].sort((a, b) => a.rank - b.rank).map((s) => s.userId).filter((id) => byId.has(id));
  const newOrder = ord(w.scores);
  const oldOrder = rv ? ord(w.prevScores) : newOrder;
  const [played, setPlayed] = useState(false);
  useEffect(() => { setPlayed(false); if (!rv) return; const t = setTimeout(() => setPlayed(true), 600); return () => clearTimeout(t); }, [rv?.qi, !!rv]);
  const order = rv && !played ? oldOrder : newOrder;
  const ids = [...new Set([...newOrder, ...oldOrder])];
  const scoreOf = new Map(w.scores.map((s) => [s.userId, s]));
  const prevOf = new Map(w.prevScores.map((s) => [s.userId, s]));
  const SHOW = Math.max(1, Math.floor(BOARD_H / rowH));
  const topOnly = (id: number) => order.indexOf(id) < SHOW;
  return (
    <div class={'bc-board' + (rowH < 56 ? ' dense' : '')} style={{ height: Math.min(ids.length, SHOW) * rowH + 'px' }}>
      {ids.map((id) => {
        const p = byId.get(id)!;
        const s = scoreOf.get(id);
        const pick = rv?.picks.find((x) => x.userId === id);
        const outNow = !!rv && rv.out.includes(id);
        const wasOut = mode === 'survive' && p.out != null && !outNow;
        let sub: string, cls = '';
        if (wasOut) { sub = `탈락 · ${(p.out ?? 0) + 1}번째 문제`; cls = 'out'; }
        else if (p.conn === 'gone') { sub = '기권'; cls = 'out'; }
        else if (rv && pick) {
          if (mode === 'first') { sub = rv.winner === id ? `먼저 맞힘 · ${sec1(pick.ms)}` : pick.value != null ? '틀려서 잠김' : '안 냄'; cls = rv.winner === id ? 'in' : pick.value != null ? 'bad' : ''; }
          else if (mode === 'survive') { sub = outNow ? '틀려서 탈락' : pick.correct ? `정답 · ${sec1(pick.ms)}` : '안 냄'; cls = outNow ? 'bad' : 'in'; }
          else { sub = pick.correct ? `정답 · ${sec1(pick.ms)}` : pick.value != null ? '오답' : '안 냄'; cls = pick.correct ? 'in' : pick.value != null ? 'bad' : ''; }
        } else if (p.conn === 'drop') sub = '연결 끊김';
        else if (w.submitted.includes(id)) { sub = mode === 'first' ? '틀려서 잠김' : '제출함'; cls = mode === 'first' ? 'bad' : 'in'; }
        else sub = rv ? '' : '푸는 중…';
        const mvN = rv && played ? oldOrder.indexOf(id) - newOrder.indexOf(id) : 0;
        const lit = !!rv && played && (mode === 'first' ? rv.winner === id : mode === 'survive' ? false : !!pick?.correct);
        const val = mode === 'first' ? (s?.correct ?? 0) : mode === 'survive' ? (s?.correct ?? 0) : (s?.score ?? 0);
        const from = rv ? (battleScored(mode) ? (prevOf.get(id)?.score ?? 0) : mode === 'first' ? (prevOf.get(id)?.correct ?? 0) : (prevOf.get(id)?.correct ?? 0)) : val;
        const gain = !rv || !pick ? '' : battleScored(mode) ? (pick.points ? '+' + pick.points : '') : mode === 'first' ? (rv.winner === id ? '+1' : '') : (pick.correct ? '+1' : '');
        const rk = s?.rank ?? order.indexOf(id) + 1;
        return (
          <div key={id} class={'bc-rr' + (lit ? ' hi' : '') + (cls === 'out' ? ' dead' : '') + (topOnly(id) ? '' : ' hid')} style={{ top: Math.max(0, order.indexOf(id)) * rowH + 'px', height: rowH - 6 + 'px' }}>
            <span class="rk">{rk}</span><Av nick={p.nick} cls={lit ? 'hi' : ''} />
            <span class="rn"><b>{p.nick}{mode === 'item' && <HeldIcons held={w.held} id={id} />}{mvN > 0 ? <i class="up">▲{mvN}</i> : mvN < 0 ? <i class="dn">▼{-mvN}</i> : null}</b><small class={'sb s-' + cls}>{sub}</small></span>
            <span class="sc"><b class="num"><CountUp from={from} to={val} run={!!rv && played} /></b><small>{UNIT[mode]}</small>{played && gain && <span class="gain">{gain}</span>}</span>
          </div>
        );
      })}
    </div>
  );
}
const RULE: Record<BattleMode, string> = {
  score: '정답 100점 + 빨리 낼수록 최대 50점 더',
  first: '가장 먼저 맞힌 한 명만 100점 · 틀리면 이번 문제에서 잠김',
  survive: '틀리거나 못 내면 탈락 · 끝까지 남은 사람이 위',
  item: '점수는 점수전과 같음 · 맞히면 아이템 상자 · 아이콘은 들고 있는 아이템',
};
function RankPanel({ w, room, rv }: { w: WatchUi; room: BattleWatchView; rv: WatchUi['reveal'] }) {
  const n = Math.max(1, room.players.length);
  const rowH = Math.max(34, Math.min(72, Math.floor(BOARD_H / n)));
  const title = room.mode === 'survive' ? '생존 · 순위' : room.mode === 'first' ? '순위 · 먼저 맞힌 수' : '실시간 순위';
  const extra = n * rowH > BOARD_H ? Math.max(0, n - Math.floor(BOARD_H / rowH)) : 0;
  return (
    <aside class="bc-panel bc-rankp"><div class="bc-ph"><b>{title}</b><span>{rv ? '정답 공개' : '지금까지'}</span></div>
      <Board w={w} room={room} rv={rv} rowH={rowH} />
      <p class="bc-rnote">{RULE[room.mode]}{extra ? ` · 아래 ${extra}명은 줄였어요` : ''}</p></aside>
  );
}

// ───────── 단계별 화면 ─────────
function Game({ w, room }: { w: WatchUi; room: BattleWatchView }) {
  const q = w.q!, rv = w.reveal && w.reveal.qi === q.qi ? w.reveal : null;
  return <>
    <Band w={w} room={room} q={q} rv={rv} />
    <div class="bc-body"><div class="bc-left"><div class="bc-panel bc-chp"><Choices q={q} rv={rv} /></div>{rv ? <Explain q={q} rv={rv} /> : <Submit w={w} room={room} />}</div>
      <RankPanel w={w} room={room} rv={rv} /></div>
  </>;
}
function Wait({ w, room }: { w: WatchUi; room: BattleWatchView }) {
  const act = room.players.filter((p) => p.conn !== 'gone');
  const others = act.filter((p) => !p.host);
  const readyN = others.filter((p) => p.ready).length;
  return <>
    <div class="bc-band wait">
      <TopRow room={room} right={<>총 {room.n}문항</>} />
      <div class="bc-wh"><h1>{room.name}<small>방 {room.no}</small></h1>
        <div class="bc-chips2"><span>{room.subject} · {examShort(room.exam)}</span><span>{room.scopeLabel}</span><span>{room.n}문제</span><span>문항당 {room.sec}초</span><span>방식 · {BATTLE_MODE_INFO[room.mode].name}</span><span>최대 {room.max}명</span></div></div>
    </div>
    <div class="bc-body"><div class="bc-panel bc-cdc">
      {w.countdownUntil ? <><small>곧 시작해요</small><CdNum until={w.countdownUntil} /></> : <><small>방장이 시작하길 기다리는 중</small><div class="bc-cdw">대기 중</div></>}
      <p>{RULE[room.mode]}</p></div>
      <aside class="bc-panel bc-rankp"><div class="bc-ph"><b>참가자</b><span>{act.length}/{room.max}명 · 준비 {readyN}/{others.length}</span></div>
        <div class="bc-wl">{act.slice(0, 8).map((p) => (
          <div key={p.id} class="bc-rr stat"><Av nick={p.nick} /><span class="rn"><b>{p.nick}{p.host && <em class="host">방장</em>}</b></span>
            <span class={'bc-tag' + (p.host || p.ready ? ' ok' : '')}>{p.conn === 'drop' ? '연결 끊김' : p.host ? '시작 담당' : p.ready ? '준비 완료' : '준비 중'}</span></div>
        ))}{act.length > 8 && <p class="bc-rnote">외 {act.length - 8}명</p>}</div></aside></div>
  </>;
}
function Result({ w, room }: { w: WatchUi; room: BattleWatchView }) {
  const end = w.end!;
  const mode = end.mode;
  const rk = end.ranking;
  const pod = (r: typeof rk[number] | undefined, k: number) => r ? (
    <div class={'bc-pod p' + k}><Av nick={r.nick} cls="wh" /><span class="nm">{r.nick}</span>
      <span class="sc">{mode === 'first' ? `${r.correct}개 먼저` : mode === 'survive' ? (r.out == null ? '생존' : `${r.out + 1}번째 탈락`) : fmt(r.score) + '점'}</span><div class="blk">{r.rank}</div></div>
  ) : <div />;
  const rate = (qi: number) => { const q = end.questions[qi]; return Math.round((q.rightN / Math.max(1, end.players)) * 100); };
  const avg = end.questions.length ? Math.round(end.questions.reduce((a, _q, i) => a + rate(i), 0) / end.questions.length) : 0;
  const hardest = end.questions.length ? end.questions.reduce((b, _q, i) => (rate(i) < rate(b) ? i : b), 0) : -1;
  const qRows = end.questions.map((q, i) => ({ q, i, r: rate(i) }));
  const showQ = qRows.length > 10 ? [...qRows].sort((a, b) => a.r - b.r).slice(0, 10).sort((a, b) => a.i - b.i) : qRows;
  const showR = rk.slice(0, 8);
  const note = battleScored(mode) ? '점수 높은 순' : mode === 'first' ? '먼저 맞힌 수 → 맞힌 문항 답 시간 합이 짧은 순' : '생존 → 늦게 탈락한 순 → 맞힌 수';
  return <>
    <div class="bc-band result">
      <TopRow room={room} right={<>{end.total} / {end.total}</>} />
      <div class="bc-rband"><div class="bc-rl"><h1>대결 결과<small>방 {room.no} · {BATTLE_MODE_INFO[mode].name} · {end.total}문제</small></h1>
        <p>{room.subject} · {examShort(room.exam)} · 문항당 {room.sec}초 · {end.players}명</p>
        <div class="bc-podium">{pod(rk[1], 2)}{pod(rk[0], 1)}{pod(rk[2], 3)}</div></div>
        <div class="bc-res-me"><div><span class="k">참가자</span><span class="v">{end.players}<small>명</small></span></div><div><span class="k">문항</span><span class="v">{end.total}<small>개</small></span></div>
          <div class="hot"><span class="k">평균 정답률</span><span class="v">{avg}<small>%</small></span></div>
          {hardest >= 0 && <div><span class="k">가장 어려웠던 문항</span><span class="v">{hardest + 1}<small>번 · {rate(hardest)}%</small></span></div>}</div></div>
    </div>
    <div class="bc-body bc-rbody"><section class="bc-panel bc-rt"><div class="bc-ph"><b>전체 순위</b><span>{note}</span></div>
      <div class="bc-rows">{showR.map((r, i) => (
        <div key={r.userId} class={'bc-tr' + (i === 0 ? ' hi' : '')}><span class="rk">{r.rank}</span><Av nick={r.nick} cls={i === 0 ? 'hi' : ''} /><b class="n">{r.nick}</b>
          <span class="ex">{mode === 'survive' ? (r.out == null ? '끝까지 생존' : `${r.out + 1}번째 탈락`) : mode === 'first' ? `틀림 ${r.wrong}` : `정답 ${r.correct} / ${end.total}`}</span>
          <span class="sc"><b class="num">{fmt(mode === 'survive' ? r.correct : mode === 'first' ? r.correct : r.score)}</b><small>{UNIT[mode]}</small></span></div>
      ))}{rk.length > 8 && <p class="bc-rnote">외 {rk.length - 8}명</p>}</div></section>
      <section class="bc-panel bc-acc"><div class="bc-ph"><b>문항별 정답률</b><span>{qRows.length > 10 ? '정답률 낮은 10문항 · ' : ''}어려웠던 문항은 붉게</span></div>
        <div class="bc-arows">{showQ.map(({ q, i, r }) => (
          <div key={i} class={'bc-ar' + (r <= 40 ? ' hard' : '')}><span class="no">{i + 1}</span><span class="aq">{symText(q.question.replace(/\s+/g, ' '))}</span><span class="abar"><i style={{ width: r + '%' }} /></span><b class="m">{r}%</b></div>
        ))}</div></section></div>
  </>;
}

// ───────── 틀 (화면 맞춤 · 도구 줄) ─────────
function useFit() {
  const [s, setS] = useState(() => Math.min(innerWidth / 1920, innerHeight / 1080));
  useEffect(() => {
    const f = () => setS(Math.min(innerWidth / 1920, innerHeight / 1080));
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  return s;
}
function Notice({ text, onBack }: { text: string; onBack: () => void }) {
  return <div class="bc-plain"><div class="bc-notice"><b>중계를 볼 수 없어요</b><p>{text}</p><button class="btn" onClick={onBack}>대결 로비로</button></div></div>;
}

export function BattleWatchPage({ no }: { no: string }) {
  const w = watchUi.value;
  const scale = useFit();
  const [fz, setFz] = useState(1);
  const [fs, setFs] = useState(!!document.fullscreenElement);
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => { startWatch(no); return () => stopWatch(); }, [no]);
  useEffect(() => {
    // 마우스를 3초 멈추면 도구 줄 · 커서 숨김
    document.body.classList.add('bc-on');
    let t: ReturnType<typeof setTimeout>;
    const wake = () => { document.body.classList.remove('bc-idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('bc-idle'), 3000); };
    const toggle = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); };
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') toggle();
      else if (e.key === '+' || e.key === '=') setFz((x) => Math.min(1.2, +(x + 0.05).toFixed(2)));
      else if (e.key === '-') setFz((x) => Math.max(0.85, +(x - 0.05).toFixed(2)));
    };
    const onFs = () => setFs(!!document.fullscreenElement);
    wake();
    addEventListener('mousemove', wake); addEventListener('mousedown', wake); addEventListener('keydown', key); document.addEventListener('fullscreenchange', onFs);
    return () => {
      clearTimeout(t); document.body.classList.remove('bc-on', 'bc-idle');
      removeEventListener('mousemove', wake); removeEventListener('mousedown', wake); removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);
  const back = () => navigate('/battle');
  const toggleFs = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.(); };
  const room = w.room;
  const phase = useMemo(() => {
    if (!room) return 'none';
    if (w.end && room.state === 'waiting') return 'result';
    if (room.state === 'question' || room.state === 'reveal') return w.q ? 'game' : 'none';
    return 'wait';
  }, [room, w.end, w.q]);
  if (w.out) return <Notice text={w.out.text} onBack={back} />;
  if (!room || phase === 'none') return <div class="bc-plain"><Spinner text={w.status === 'down' ? '연결이 끊겼어요 · 다시 연결하는 중' : '중계 화면을 여는 중…'} /></div>;
  return (
    <div class="bc-stage-box">
      <div ref={stageRef} class={'bc-stage m-' + room.mode + ' ph-' + phase} style={{ transform: `translate(-50%,-50%) scale(${scale})`, '--fz': String(fz) } as Record<string, string>}>
        {phase === 'game' ? <Game w={w} room={room} /> : phase === 'result' ? <Result w={w} room={room} /> : <Wait w={w} room={room} />}
        {w.status === 'down' && <div class="bc-down">연결이 끊겼어요 · 다시 연결하는 중</div>}
        <div class="bc-ctl"><button onClick={toggleFs}>{fs ? '전체화면 끄기' : '전체화면'} <kbd>F</kbd></button><button onClick={() => setFz((x) => Math.max(0.85, +(x - 0.05).toFixed(2)))}>글자 작게</button><button onClick={() => setFz((x) => Math.min(1.2, +(x + 0.05).toFixed(2)))}>글자 크게</button><span class="bc-ctl-note">마우스를 멈추면 이 줄이 사라져요</span><button class="quit" onClick={back}>중계 닫기</button></div>
      </div>
    </div>
  );
}
