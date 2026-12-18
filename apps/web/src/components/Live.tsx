// 지금 공부 중 · 이번 주 열공 (시안 live-study D · E)
import type { Exam, LivePresence, LiveSummary, Manifest } from '@quiz/core';
import { qs } from '../lib/router.ts';
import { agoText, initial, sinceText } from '../lib/live.ts';

const SHOW_TOP = 3;
const STREAK_POINTS_TEXT = '푼 문항 1점 + 맞힌 문항 1점 + 연속 공부(하루 한 세트 이상) 하루당 10점';

export const nowIn = (l: LiveSummary | null, subject: string, exam: Exam): LivePresence[] =>
  l ? l.now.filter((p) => p.subject === subject && p.exam === exam) : [];

/** 홈 과목 카드 한 줄: "● N명 지금 풀이 중" / 없으면 흐리게 */
export function LiveLine({ live, subject, exam }: { live: LiveSummary | null; subject: string; exam: Exam }) {
  if (!live) return null;
  const n = nowIn(live, subject, exam).length;
  return n
    ? <div class="liveline"><span class="pulse" aria-hidden="true" />{n}명 지금 풀이 중</div>
    : <div class="liveline none">지금 푸는 사람 없음</div>;
}

/** 모바일 과목 줄 · 세트 줄에 붙이는 짧은 표시 */
export function LiveInline({ n, text = '풀이 중' }: { n: number; text?: string }) {
  if (!n) return null;
  return <> · <span class="live"><span class="pulse" aria-hidden="true" />{n}명 {text}</span></>;
}

function Av({ nick, on, small, idle }: { nick: string; on?: boolean; small?: boolean; idle?: boolean }) {
  return <span class={'av' + (small ? ' s' : '') + (idle ? ' idle' : '')} aria-hidden="true">{initial(nick)}{on && <span class="on" />}</span>;
}

/** 세트 카드: 지금 이 세트를 푸는 사람 얼굴 */
export function SetFaces({ live, setPath }: { live: LiveSummary | null; setPath: string }) {
  const ps = live?.now.filter((p) => p.setPath === setPath) ?? [];
  if (!ps.length) return null;
  return (
    <span class="faces" title={ps.map((p) => p.nickname).join(' · ') + ' 푸는 중'}>
      <span class="avs">{ps.slice(0, 3).map((p) => <Av key={p.nickname} nick={p.nickname} small />)}</span>{ps.length}명 푸는 중
    </span>
  );
}
export const hotSet = (live: LiveSummary | null, setPath: string) => !!live?.now.some((p) => p.setPath === setPath);

/** 홈 오른쪽 칸: 이번 주 열공 (3위까지 + 내 자리) */
export function WeekPanel({ live }: { live: LiveSummary | null }) {
  const rows = live?.week.filter((r) => r.score > 0) ?? [];
  const meIdx = live ? live.week.findIndex((r) => r.me) : -1;
  const me = meIdx >= 0 ? live!.week[meIdx] : null;
  const top = rows.slice(0, SHOW_TOP);
  const first = rows[0];
  return (
    <div class="panel side-card rank">
      <div class="sec">이번 주 열공<span class="m">점수</span></div>
      {!live && <p class="note">불러오는 중…</p>}
      {live && !rows.length && <p class="note">이번 주에 푼 사람이 아직 없어요. 첫 세트를 풀어 보세요!</p>}
      {top.map((r, i) => (
        <div key={r.nickname} class={'row' + (r.me ? ' me' : '')}>
          <span class="rk m">{i + 1}</span>
          <span class="who"><Av nick={r.nickname} on={r.online} />
            <span class="tt"><span><span class={'n' + (i === 0 ? ' crown' : '')}>{r.me ? `${r.nickname} (나)` : r.nickname}</span>{r.streak > 1 && <span class="streak">연속 {r.streak}일</span>}</span>
              <span class="s">문항 {r.items} · 정답 {r.correct}</span></span></span>
          <span class="m sc">{r.score}</span>
        </div>
      ))}
      {me && meIdx >= SHOW_TOP && (
        <div class="row me">
          <span class="rk m">{meIdx + 1}</span>
          <span class="who"><Av nick={me.nickname} />
            <span class="tt"><span><span class="n">나</span>{me.streak > 1 && <span class="streak">연속 {me.streak}일</span>}</span>
              <span class="s">{first ? `1등까지 ${first.score - me.score}점` : ''}</span></span></span>
          <span class="m sc">{me.score}</span>
        </div>
      )}
      <p class="note">{STREAK_POINTS_TEXT} · 월요일 0시에 새로 시작{rows.some((r) => r.online) ? ' · 초록 점 = 지금 풀이 중' : ''}</p>
    </div>
  );
}

/** 모바일 홈 맨 위 한 줄: 이번 주 열공 1위 */
export function WeekTopLine({ live }: { live: LiveSummary | null }) {
  const r = live?.week.find((x) => x.score > 0);
  if (!r) return null;
  return <div class="liveline weektop"><span>이번 주 열공 1위 <b>{r.nickname}</b>{r.streak > 1 && <span class="streak">연속 {r.streak}일</span>}</span><span class="m">{r.score}점</span></div>;
}

const setLabel = (m: Manifest, p: LivePresence) => {
  if (!p.setPath) return '오늘의 복습';
  const s = m.sets.find((x) => x.path === p.setPath);
  if (!s) return '문제 세트';
  return s.unit && !s.title.startsWith(s.unit) ? `${s.unit} · ${s.title}` : s.title;
};
const hrefOf = (p: LivePresence) => p.battle ? '/battle/' + p.battle.roomNo : p.setPath ? '/q' + qs({ path: p.setPath }) : '/review' + qs({ subject: p.subject, exam: p.exam });
const examShort = (e: Exam) => e.replace('고사', '');

/** 지금 공부 중 한 줄. 대결 방에 있으면 '대결 중' 꼬리표 + 방 번호 · 진행 */
function PresenceRow({ p, m, all }: { p: LivePresence; m: Manifest; all?: boolean }) {
  if (p.battle) {
    const b = p.battle;
    return (
      <a class="side-row live-row duel" href={hrefOf(p)}>
        <span class="who"><Av nick={p.nickname} on /><span class="tt"><span><span class="n">{p.nickname}</span><span class="duel-tag">대결 중</span></span>
          <span class="s"><b>방 {b.roomNo}</b>{all ? ` · ${p.subject} ${examShort(p.exam)}` : ''} · {b.players}명</span></span></span>
        <span class="tm m">{b.qi ? `${b.qi}/${b.total}` : '대기실'}</span>
      </a>
    );
  }
  return (
    <a class="side-row live-row" href={hrefOf(p)}>
      <span class="who"><Av nick={p.nickname} on /><span class="tt"><span class="n">{p.nickname}</span><span class="s">{all ? `${p.subject} · ` : ''}{setLabel(m, p)}</span></span></span>
      <span class="tm m">{sinceText(p.since)}</span>
    </a>
  );
}

/** 대결 로비 오른쪽 칸: 모든 과목의 지금 공부 중 (대결 중 표시) */
export function StudyingAll({ live, m }: { live: LiveSummary | null; m: Manifest | null }) {
  if (!live || !m) return null;
  const ps = [...live.now].sort((a, b) => Number(!!b.battle) - Number(!!a.battle) || a.since - b.since);
  return (
    <div class="panel side-card studying">
      <div class="sec">{ps.length ? <span class="live"><span class="pulse" aria-hidden="true" />지금 공부 중</span> : <span>지금 공부 중</span>}<span class="m">{ps.length}명</span></div>
      {ps.map((p) => <PresenceRow key={p.nickname} p={p} m={m} all />)}
      {!ps.length && <p class="note">지금 공부 중인 친구가 없어요.</p>}
      <p class="note ex">대결 중인 줄을 누르면 그 방으로 가요(경기 중이면 끝날 때까지 기다려야 해요). 대결로 푼 문항은 열공 점수에 들어가지 않아요.</p>
    </div>
  );
}

/** 과목 화면 오른쪽 칸: 이 과목 · 시험의 열린 대결 방 수 */
export function BattleRoomsCard({ live, subject, exam }: { live: LiveSummary | null; subject: string; exam: Exam }) {
  const rooms = live?.battles?.filter((r) => r.subject === subject && r.exam === exam) ?? [];
  const open = rooms.filter((r) => !r.playing && r.count < r.max).length;
  return (
    <a class="panel side-card battle-card" href="/battle" style={{ textDecoration: 'none', color: 'inherit' }}>
      <span><span class="t">{rooms.length ? <>대결 방 <span class="m">{rooms.length}</span>개 열림</> : '실시간 대결'}</span>
        <span class="d">{rooms.length ? (open ? `${open}개는 지금 들어갈 수 있어요` : '모두 경기 중이거나 꽉 찼어요') : '친구와 같은 문제를 동시에 풀고 겨뤄요 · 점수전 · 먼저 맞히기 · 생존전'}</span></span>
      <span class="m">→</span>
    </a>
  );
}

/** 과목 화면: 지금 공부 중(이름 · 푸는 세트 · 몇 분째) + 오늘 풀었지만 지금은 나간 사람 */
export function StudyingPanel({ live, m, subject, exam, fold }: { live: LiveSummary | null; m: Manifest; subject: string; exam: Exam; fold?: boolean }) {
  if (!live) return null;
  const ps = nowIn(live, subject, exam);
  const today = live.today.filter((x) => x.subject === subject && x.exam === exam);
  const rows = <>
    {ps.map((p) => <PresenceRow key={p.nickname} p={p} m={m} />)}
    {today.map((x) => (
      <div key={'t' + x.nickname} class="side-row live-row idle">
        <span class="who"><Av nick={x.nickname} idle /><span class="tt"><span class="n">{x.nickname}</span><span class="s">오늘 풀었음 · {agoText(x.at)}</span></span></span>
        <span class="tm m">{x.items}문항</span>
      </div>
    ))}
    {!ps.length && !today.length && <p class="note">지금 이 과목을 푸는 친구가 없어요.</p>}
  </>;
  const head = <>{ps.length ? <span class="live"><span class="pulse" aria-hidden="true" />지금 공부 중</span> : <span>지금 공부 중</span>}<span class="m">{ps.length}명</span></>;
  if (fold) return (
    <details class="panel side-card studying">
      <summary class="sec">{ps.length ? <span class="live"><span class="pulse" aria-hidden="true" />지금 공부 중 {ps.length}명</span> : <span>지금 공부 중 0명</span>}<span class="m">펼치기 ▾</span></summary>
      {ps.length > 0 && <div class="fold-faces"><span class="avs">{ps.slice(0, 5).map((p) => <Av key={p.nickname} nick={p.nickname} small />)}</span><span class="s">{ps.map((p) => p.nickname).join(' · ')}</span></div>}
      <div class="fold-body">{rows}</div>
    </details>
  );
  return <div class="panel side-card studying"><div class="sec">{head}</div>{rows}</div>;
}
