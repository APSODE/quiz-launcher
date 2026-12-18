// A3 마스크 · 블록 표 — /8 ~ /30 표(마스크 · 블록 크기 · 주소 수 · 호스트 수), 클래스 A~E 표, 2의 거듭제곱 표.
// 찾기 칸: '/26' · 마스크 · 'IP/n' 은 그 줄을, 숫자만 넣으면 '호스트 N대 이상 되는 가장 작은 서브넷' 줄을 강조(VLSM 에서 큰 서브넷부터 정할 때).
// 근거: 강의 추가3 IP 주소 p.13~16(클래스 표 · 호스트 수 2^n − 2), p.26~32(서브넷 마스크 표). 칸을 누르면 답 칸에 넣기(없으면 복사).
import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ipBlock, ipHosts, ipMask, ipMaskQuery, ipSize, ipStr } from '@quiz/core';
import { putOrCopy, type ToolApi } from './api.ts';

const CLASSES = [
  { c: 'A', bits: ['0', 'xxx xxxx'], range: '0 ~ 127', mask: '255.0.0.0', n: 8, use: '일반 (0 · 127 은 특수 용도)' },
  { c: 'B', bits: ['10', 'xx xxxx'], range: '128 ~ 191', mask: '255.255.0.0', n: 16, use: '일반' },
  { c: 'C', bits: ['110', 'x xxxx'], range: '192 ~ 223', mask: '255.255.255.0', n: 24, use: '일반' },
  { c: 'D', bits: ['1110', ' xxxx'], range: '224 ~ 239', mask: '—', n: null, use: '멀티캐스트' },
  { c: 'E', bits: ['1111', ' xxxx'], range: '240 ~ 255', mask: '—', n: null, use: '실험용' },
];
const CIRC = ['①', '②', '③', '④'];
type Tab = 'mask' | 'class' | 'pow';

export function MasksPanel({ api }: { api: ToolApi }) {
  const [tab, setTab] = useState<Tab>('mask');
  const [q, setQ] = useState('');
  const tw = useRef<HTMLDivElement>(null);
  const apiRef = useRef(api); apiRef.current = api;
  const put = (t: string) => putOrCopy(apiRef.current, t);
  // 칸 단추 (컴포넌트가 매번 새로 만들어지지 않게 한 번만 정의)
  const Cb = useMemo(() => ({ val, label, children, cls }: { val: string; label?: string; children: ComponentChildren; cls?: string }) =>
    <button type="button" class={'cnt-masks-cb' + (cls ? ' ' + cls : '')} title={`${label ?? val} — 누르면 답 칸에 넣기`} onClick={() => putOrCopy(apiRef.current, val)}>{children}</button>, []);

  const r = ipMaskQuery(q);
  let hit: number | null = null, msg = null;
  if ('err' in r) msg = <p class="cnt-masks-msg bad">{r.err}</p>;
  else if ('hosts' in r) {
    if (r.hosts <= 0) msg = <p class="cnt-masks-msg">호스트는 1대 이상으로 넣어 주세요.</p>;
    else if (r.n == null) msg = <p class="cnt-masks-msg bad">호스트 {r.hosts.toLocaleString()}대는 /8 로도 모자랍니다.</p>;
    else { hit = r.n; msg = <p class="cnt-masks-msg">호스트 <b>{r.hosts.toLocaleString()}대</b> 이상 담는 가장 작은 줄을 강조했습니다. 바로 위 줄은 호스트 수가 모자랍니다.</p>; }
  } else if ('n' in r) {
    if (r.n < 8 || r.n > 30) msg = <p class="cnt-masks-msg">/{r.n} 은 표(/8 ~ /30) 밖입니다.</p>;
    else hit = r.n;
  }
  // 강조한 줄을 표 가운데로
  useEffect(() => {
    const box = tw.current, row = box?.querySelector('tr.hit') as HTMLElement | null;
    if (box && row) box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2 + row.offsetHeight / 2;
  }, [hit, tab]);

  const rows = [];
  for (let n = 8; n <= 30; n++) {
    const mk = ipStr(ipMask(n)), b = ipBlock(n), sz = ipSize(n), h = ipHosts(n);
    rows.push(<tr key={n} class={(n === hit ? 'hit' : '') + (n % 8 === 0 ? ' edge' : '')} data-n={n}>
      <td><Cb val={'/' + n}>/{n}</Cb></td>
      <td class="mk"><Cb val={mk}>{mk.split('.').map((v, i) => <Fragment key={i}>{i > 0 && '.'}{i === b.octet - 1 ? <b>{v}</b> : <span>{v}</span>}</Fragment>)}</Cb></td>
      <td><Cb val={String(b.size)} label={`블록 ${b.size} (${b.octet}번째 옥텟)`}>{b.size}<small>{CIRC[b.octet - 1]}</small></Cb></td>
      <td class="ah"><Cb val={String(sz)} label={`주소 ${sz}개`} cls="sz">2<sup>{32 - n}</sup> = {sz.toLocaleString()}</Cb><Cb val={String(h)} label={`호스트 ${h}대`} cls="hs">{h.toLocaleString()}</Cb></td>
    </tr>);
  }

  return <div class="cnt-masks">
    <div class="cnt-masks-seg" role="tablist" aria-label="표 고르기">
      {([['mask', '마스크 표'], ['class', '클래스'], ['pow', '2ⁿ 표']] as const).map(([id, name]) =>
        <button type="button" key={id} role="tab" aria-selected={tab === id} class={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{name}</button>)}
    </div>
    <div class="cnt-masks-body">
      {tab === 'mask' && <>
        <label class="cnt-masks-lbl" for="cnt-masks-q">찾기</label>
        <input id="cnt-masks-q" class="cnt-masks-in" type="text" autoComplete="off" spellcheck={false} data-autofocus value={q}
          placeholder="/26 · 255.255.255.224 · 62(호스트 수)" onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <div class="cnt-masks-help">숫자만 넣으면 <b>호스트 N대 이상</b> 되는 가장 작은 서브넷을 찾습니다. VLSM 은 호스트가 많은 서브넷부터 정하세요.</div>
        <div class="cnt-masks-msgs">{msg}</div>
        <div class="cnt-masks-tw" ref={tw}>
          <table class="cnt-masks-t">
            <thead><tr><th>프리픽스</th><th>마스크</th><th title="마지막으로 바뀌는 옥텟에서 256 − 마스크 값">블록</th><th title="위: 주소 수 2^h · 아래: 호스트 수 2^h − 2 (네트워크 · 브로드캐스트 주소 2개 뺌)">주소 수<br /><b>호스트 수</b></th></tr></thead>
            <tbody>{rows}</tbody>
          </table>
        </div>
        <p class="cnt-masks-note">블록 = 마지막으로 바뀌는 옥텟(<b>굵은 숫자</b>, ①~④ 번째)에서 256 − 마스크 값 · 오른쪽 칸 위는 주소 수 2<sup>h</sup>, 아래 굵은 값은 호스트 수 2<sup>h</sup> − 2 (Network ID · Broadcast 주소 2개는 할당 불가). 칸을 누르면 답 칸에 들어갑니다.</p>
      </>}
      {tab === 'class' && <>
        <p class="cnt-masks-help">Classful(클래스 기반) 주소 — 첫 바이트(첫 옥텟)의 앞쪽 비트로 클래스가 정해집니다.</p>
        <div class="cnt-masks-tw">
          <table class="cnt-masks-t cls">
            <thead><tr><th>클래스</th><th>첫 바이트 (2진)</th><th>범위</th><th>기본 마스크</th></tr></thead>
            <tbody>{CLASSES.map((c) => <tr key={c.c}>
              <td><b>{c.c}</b></td>
              <td class="mono"><b>{c.bits[0]}</b>{c.bits[1]}</td>
              <td><Cb val={c.range.replace(/\s/g, '')}>{c.range}</Cb></td>
              <td>{c.n ? <Cb val={c.mask}>{c.mask}<small>/{c.n}</small></Cb> : <span class="cnt-masks-use">{c.use}</span>}</td></tr>)}
            </tbody>
          </table>
        </div>
        <ul class="cnt-masks-list">
          <li>A · B · C 는 일반 컴퓨터 할당용, D 는 멀티캐스트, E 는 실험용입니다.</li>
          <li>A 의 첫 바이트 0 과 127(루프백)은 일반 주소로 쓰지 않습니다.</li>
          <li>Host ID 비트가 h 개면 쓸 수 있는 호스트는 2<sup>h</sup> − 2 개입니다.</li>
        </ul>
        <p class="cnt-masks-src">근거: 강의 8장 IP 주소 p.13~16</p>
      </>}
      {tab === 'pow' && <>
        <p class="cnt-masks-help">호스트 비트 h 개 → 주소 2<sup>h</sup> 개, 호스트 2<sup>h</sup> − 2 대. 칸을 누르면 값(2<sup>h</sup>)이 답 칸에 들어갑니다.</p>
        <div class="cnt-masks-pows">{Array.from({ length: 17 }, (_, k) => {
          const v = 2 ** k;
          return <button type="button" key={k} class="cnt-masks-pow" title={`2^${k} = ${v} — 누르면 답 칸에 넣기`} onClick={() => put(String(v))}>
            <span class="e">2<sup>{k}</sup></span><b>{v.toLocaleString()}</b>{k >= 2 && <span class="m">−2 = {(v - 2).toLocaleString()}</span>}</button>;
        })}</div>
      </>}
    </div>
  </div>;
}
