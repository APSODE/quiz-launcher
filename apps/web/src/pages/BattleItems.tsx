// 실시간 대결 D · 아이템전 화면 조각 (12-21): 아이템 아이콘 · 내 아이템 2칸 · 흐림 가림막 · 사용 알림 · 시간 더 기다림 · 상자 받음.
// 지급 · 효과 · 점수는 모두 서버가 정한다. 여기서는 받은 상태를 그리고, 쓰기 요청(bSend.item)만 보낸다.
// 시간 따라 바뀌는 것(흐림 3초 · 기다리는 초)은 이 파일의 작은 컴포넌트가 스스로 다시 그린다(큰 화면은 그대로).
import { useEffect, useState } from 'preact/hooks';
import { BATTLE_ITEM_INFO, BATTLE_ITEM_TIME_SEC, type BattleHeld, type BattleItemEvent, type BattleItemKind, type BattleType } from '@quiz/core';
import { bSend, type BattleUi } from '../lib/battle.ts';
import { keyHintText } from '../lib/keys.ts';

/** 아이템 아이콘: 글자 배지 (흐림 = 공격, 방패 = 보유 효과) */
export function ItemIcon({ kind, sm }: { kind: BattleItemKind; sm?: boolean }) {
  const info = BATTLE_ITEM_INFO[kind];
  return <span class={'bi-ic bi-k-' + kind + (sm ? ' sm' : '')} aria-hidden="true">{info.g}</span>;
}

/** 순위 줄 · 중계: 들고 있는 아이템 (작게) */
export function HeldIcons({ held, id }: { held: BattleHeld[]; id: number }) {
  const h = held.find((x) => x.userId === id);
  const ks = (h?.items ?? []).filter((k): k is BattleItemKind => !!k);
  if (!ks.length) return null;
  return <span class="bi-held" title={'들고 있는 아이템: ' + ks.map((k) => BATTLE_ITEM_INFO[k].name).join(' · ')}>{ks.map((k, i) => <ItemIcon key={i} kind={k} sm />)}</span>;
}

/** 지금 시각을 ms 마다 (until 까지만) */
function useTick(until: number, ms = 200): number {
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

/** 내 아이템 2칸. 쓸 수 없으면 흐리게 + 까닭(툴팁 · 작은 글) */
export function ItemBar({ b, type, answered, hasHint }: { b: BattleUi; type: BattleType; answered: boolean; hasHint: boolean }) {
  const it = b.items, q = b.q, rv = b.reveal;
  const live = !!q && !rv && !!it && it.qi === q.qi;
  // 내 마감이 지나면 한 번 다시 그려 '시간이 끝났어요'로
  const now = useTick(live ? q!.until : 0, 500);
  const slots = it?.slots ?? [null, null];
  const why = (k: BattleItemKind | null): string | null => {
    if (!k) return '맞히면 상자를 받아요';
    if (k === 'shield') return '들고 있으면 흐림 공격을 한 번 자동으로 막아요';
    if (!live) return '문제가 나오면 쓸 수 있어요';
    if (answered) return '답을 낸 뒤에는 못 써요';
    if (it!.used) return '아이템은 문항당 하나만 써요';
    if (now >= q!.until) return '시간이 끝났어요';
    if (k === 'halve' && type !== 'choice') return '객관식에서만 쓸 수 있어요';
    if (k === 'hint' && !hasHint) return '이 문제는 힌트가 없어요';
    return null;
  };
  return (
    <div class="bi-bar" aria-label="내 아이템">
      {slots.map((k, i) => {
        const w = why(k);
        const key = keyHintText(i === 0 ? 'i1' : 'i2');
        return (
          <button key={i} type="button" class={'bi-slot' + (k ? '' : ' empty') + (w ? ' off' : '') + (k === 'shield' ? ' passive' : '')} disabled={!!w}
            title={k ? `${BATTLE_ITEM_INFO[k].name} — ${w ?? BATTLE_ITEM_INFO[k].d}` : w ?? ''} onClick={() => bSend.item(i)}>
            {k ? <ItemIcon kind={k} /> : <span class="bi-ic none" aria-hidden="true" />}
            <span class="bi-tx"><b>{k ? BATTLE_ITEM_INFO[k].name : '빈칸'}</b><small>{w ?? (k ? BATTLE_ITEM_INFO[k].d : '')}</small></span>
            {key && <span class="key-hint">{key}</span>}
          </button>
        );
      })}
      {it && it.used && <span class="bi-used">이번 문제: <b>{BATTLE_ITEM_INFO[it.used].name}</b>{it.double ? ' · 맞히면 2배' : it.extraMs ? ` · +${BATTLE_ITEM_TIME_SEC}초` : ''}</span>}
    </div>
  );
}

/** 흐림 공격을 받은 처음 3초: 화면 위 가림막 (클릭은 통과) */
export function BlurVeil({ until }: { until: number }) {
  const now = useTick(until, 100);
  if (now >= until) return null;
  return <div key={until} class="bi-veil" role="status" style={{ '--bi-left': Math.max(0, until - now) + 'ms' } as Record<string, string>}><span>흐림 공격을 받았어요 · {Math.ceil((until - now) / 1000)}초</span></div>;
}

type Use = BattleItemEvent & { at: number };
/** 이번 문항 아이템 사용 알림 띠 (누가 무엇을 썼는지만) */
export function UseFeed({ uses, nick, meId, big }: { uses: Use[]; nick: (id: number | null) => string; meId: number | null; big?: boolean }) {
  if (!uses.length) return null;
  const who = (id: number | null) => (id != null && id === meId ? '나' : nick(id) + ' 님');
  return (
    <div class={'bi-feed' + (big ? ' big' : '')} aria-live="polite">
      {uses.map((u, i) => {
        const tgt = u.kind === 'blur' ? <> → {who(u.target)}{u.blocked ? <em class="ok"> · 방패로 막음</em> : <em> · 다음 문제 3초</em>}</> : null;
        return <span key={i} class={'bi-chip' + (u.userId === meId ? ' me' : '') + (u.kind === 'blur' ? ' atk' : '')}><ItemIcon kind={u.kind} sm /><b>{who(u.userId)}</b>{BATTLE_ITEM_INFO[u.kind].name}{u.kind === 'time' ? ` +${BATTLE_ITEM_TIME_SEC}초` : ''}{tgt}</span>;
      })}
    </div>
  );
}

/** 시간 더를 쓴 다른 사람 때문에 공개가 늦어질 때: '○○ 님 시간 더 사용 · 기다리는 중 n초' */
export function TimeWait({ uses, nick, meId, show }: { uses: Use[]; nick: (id: number | null) => string; meId: number | null; show: number }) {
  const ts = uses.filter((u) => u.kind === 'time' && u.userId !== meId && u.leftMs != null).map((u) => ({ id: u.userId, until: u.at + u.leftMs! }));
  const end = ts.length ? Math.max(...ts.map((x) => x.until)) : 0;
  const now = useTick(Math.max(end, show), 250);
  const left = ts.filter((x) => x.until > now);
  if (now < show || !left.length) return null;
  return <div class="bi-wait"><span class="bt-spin" aria-hidden="true" />{left.map((x) => nick(x.id) + ' 님').join(' · ')} 시간 더 사용 · 기다리는 중 <b><span class="m">{Math.ceil((Math.max(...left.map((x) => x.until)) - now) / 1000)}</span>초</b></div>;
}

/** 공개: 받은 상자 */
export function GainStrip({ gain, nick, meId }: { gain: { userId: number; kind: BattleItemKind; dropped?: BattleItemKind }[]; nick: (id: number) => string; meId: number | null }) {
  if (!gain.length) return <div class="bi-gain none"><span class="k">상자</span><span>이번엔 받은 사람이 없어요 (맞혀야 받아요)</span></div>;
  const sorted = gain.slice().sort((a, c) => Number(c.userId === meId) - Number(a.userId === meId));
  return (
    <div class="bi-gain"><span class="k">상자</span>
      {sorted.map((g) => <span key={g.userId} class={'g' + (g.userId === meId ? ' me' : '')}><b>{g.userId === meId ? '나' : nick(g.userId)}</b> +상자: <ItemIcon kind={g.kind} sm />{BATTLE_ITEM_INFO[g.kind].name}{g.dropped && <small class="drop"> · {BATTLE_ITEM_INFO[g.dropped].name} 버림</small>}</span>)}
    </div>
  );
}
