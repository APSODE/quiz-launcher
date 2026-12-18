// A2 진법 · 비트 보기 — IP(점 표기) 또는 숫자(10진 · 0x · 0b)를 비트 칸으로 펼친다. '/n' 이나 마스크를 같이 넣으면 네트워크 · 호스트 비트를 색으로 나눈다.
// 정답 값(네트워크 주소 · 브로드캐스트 · 호스트 수)은 기본으로 보여 주지 않는다(12-18 결정). 설정에서 '풀이 확인 접기'를 고르면 접힌 상자 안에만 둔다.
// AND 연습: IP 줄 · 마스크 줄 아래 빈 칸 줄을 손으로 채우고 맞는지 본다. 계산은 @quiz/core ipbits.ts.
import { useEffect, useRef, useState } from 'preact/hooks';
import { ipBin4, ipBytesFor, ipFmtNum, ipMask, ipParseBits, ipParseMaskLine, ipStr, ipSubnetInfo } from '@quiz/core';
import { putOrCopy, type ToolApi } from './api.ts';

const PLACE = [128, 64, 32, 16, 8, 4, 2, 1];
const GEAR = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;

// 정답 숨김 방식: 'none' = 계산 결과 없음(기본) · 'fold' = 풀이 확인 접기(C안)
const PREF_KEY = 'cnt-bits-reveal';
type Reveal = 'none' | 'fold';
const getPref = (): Reveal => { try { return localStorage.getItem(PREF_KEY) === 'fold' ? 'fold' : 'none'; } catch { return 'none'; } };
const setPref = (v: Reveal) => { try { localStorage.setItem(PREF_KEY, v); } catch { /* 저장 불가 환경 */ } };
const empty32 = (): (0 | 1 | null)[] => Array(32).fill(null);

const Cell = ({ bit, cls, ...rest }: { bit: string | number; cls: string; [k: string]: unknown }) =>
  <button type="button" class={'cnt-bits-c ' + cls} {...rest}>{bit}</button>;
const PlaceRow = () => <div class="cnt-bits-row cnt-bits-place" aria-hidden="true"><span class="cnt-bits-rl" />
  <span class="cnt-bits-cells">{PLACE.map((v, i) => <span key={v} class={'cnt-bits-pv' + (i === 4 ? ' gap' : '')}>{v}</span>)}</span><span class="cnt-bits-dec" /></div>;

export function BitsPanel({ api }: { api: ToolApi }) {
  const [mode, setMode] = useState<'view' | 'and'>('view');
  const [text, setText] = useState('192.168.10.77/26');
  const [maskText, setMaskText] = useState('');      // AND 줄 마스크 (비면 첫 줄의 /n 을 씀)
  const [fill, setFill] = useState(empty32);
  const [checked, setChecked] = useState(false);
  const [reveal, setReveal] = useState<Reveal>(getPref);
  const [gear, setGear] = useState(false);
  const out = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);     // 다시 그린 뒤 커서를 줄 칸 (선택자)
  useEffect(() => {
    if (!focusNext.current) return;
    (out.current?.querySelector(focusNext.current) as HTMLElement | null)?.focus();
    focusNext.current = null;
  });

  const resetFill = () => { setFill(empty32()); setChecked(false); };
  const put = (t: string) => putOrCopy(api, t);

  const p = ipParseBits(text);
  let n: number | null = 'kind' in p && p.kind === 'ip' ? p.n : null, maskErr: string | null = null;
  if (mode === 'and' && 'kind' in p && p.kind === 'ip' && maskText.trim()) {
    const m = ipParseMaskLine(maskText);
    if (m == null) maskErr = "마스크는 '/26' 또는 1이 앞에서부터 이어진 '255.255.255.192' 꼴로 써 주세요.";
    else n = m;
  }

  // 뒤집은 값을 입력 칸에 되돌려 쓰기 (뒤쪽 /n · 마스크는 그대로)
  const flipIp = (gi: number) => {
    if (!('kind' in p) || p.kind !== 'ip') return;
    const ip = (p.ip ^ (2 ** (31 - gi))) >>> 0;
    const m = text.trim().match(/^\d{1,3}(?:\.\d{1,3}){3}(.*)$/);
    setText(ipStr(ip) + (m ? m[1] : '')); setChecked(false);
    focusNext.current = `[data-flip="${gi}"]`;
  };
  const flipNum = (k: number) => {
    if (!('kind' in p) || p.kind !== 'num') return;
    const bit = 2 ** k, v = Math.floor(p.val / bit) % 2 ? p.val - bit : p.val + bit;
    setText(ipFmtNum(v, p.base)); focusNext.current = `[data-nflip="${k}"]`;
  };
  const setFillAt = (gi: number, v: 0 | 1 | null, next: number) => {
    setFill((f) => { const g = f.slice(); g[gi] = v; return g; }); setChecked(false);
    focusNext.current = `[data-fill="${next}"]`;
  };
  const fillKey = (gi: number) => (e: KeyboardEvent) => {
    if (e.key === '0' || e.key === '1') { e.preventDefault(); setFillAt(gi, +e.key as 0 | 1, Math.min(31, gi + 1)); }
    else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); setFillAt(gi, null, Math.max(0, e.key === 'Backspace' ? gi - 1 : gi)); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const k = e.key === 'ArrowRight' ? Math.min(31, gi + 1) : Math.max(0, gi - 1);
      (out.current?.querySelector(`[data-fill="${k}"]`) as HTMLElement | null)?.focus();
    }
  };

  function viewIp(ip: number) {
    const rows = [0, 1, 2, 3].map((o) => {
      const byte = (ip >>> (24 - o * 8)) & 255;
      return <div class="cnt-bits-row" key={o}><span class="cnt-bits-rl">{o + 1}옥텟</span><span class="cnt-bits-cells">{PLACE.map((pv, i) => {
        const gi = o * 8 + i, b = byte & pv ? 1 : 0;
        const side = n == null ? '' : gi < n ? 'net' : 'host';
        return <Cell key={i} bit={b} cls={`${side}${i === 4 ? ' gap' : ''}${b ? ' one' : ''}`} data-flip={gi} aria-label={`${o + 1}번째 옥텟 ${pv} 자리 ${b}, 눌러서 뒤집기`} onClick={() => flipIp(gi)} />;
      })}</span><span class="cnt-bits-dec">{byte}</span></div>;
    });
    const info = n != null && reveal === 'fold' ? ipSubnetInfo(ip, n) : null;
    return <>
      <div class="cnt-bits-grid"><PlaceRow />{rows}</div>
      {n == null
        ? <div class="cnt-bits-legend">칸을 누르면 0 · 1 이 뒤집힙니다.</div>
        : <div class="cnt-bits-legend"><span class="it"><span class="sw net" />네트워크 {n}비트</span><span class="it"><span class="sw host" />호스트 {32 - n}비트</span><span class="it">· 칸을 누르면 뒤집힙니다.</span></div>}
      <div class="cnt-bits-line"><span class="cnt-bits-k">점 표기</span><b class="cnt-bits-v">{ipStr(ip)}</b>
        <button type="button" class="cnt-bits-put" onClick={() => put(ipStr(ip))}>답 칸에 넣기</button></div>
      {n != null && <div class="cnt-bits-line"><span class="cnt-bits-k">마스크 /{n}</span><b class="cnt-bits-v">{ipStr(ipMask(n))}</b>
        <button type="button" class="cnt-bits-put" onClick={() => put(ipStr(ipMask(n!)))}>답 칸에 넣기</button></div>}
      {info && <details class="cnt-bits-reveal"><summary>풀이 확인 <small>먼저 손으로 풀어 보세요</small></summary>
        {([['네트워크 주소', ipStr(info.net)], ['브로드캐스트', ipStr(info.bc)],
          ['첫 호스트', info.first == null ? '—' : ipStr(info.first)], ['마지막 호스트', info.last == null ? '—' : ipStr(info.last)],
          ['호스트 수', `${info.hosts.toLocaleString()} (2^${32 - n!} − 2)`]] as const).map(([k, v]) =>
          <div class="cnt-bits-line" key={k}><span class="cnt-bits-k">{k}</span><b class="cnt-bits-v">{v}</b>
            {/^\d+\.\d+/.test(v) && <button type="button" class="cnt-bits-put" onClick={() => put(v)}>넣기</button>}</div>)}
      </details>}
    </>;
  }

  function viewNum(val: number) {
    const nb = ipBytesFor(val);
    const rows = Array.from({ length: nb }, (_, k) => {
      const sh = (nb - 1 - k) * 8, byte = Math.floor(val / 2 ** sh) & 255;
      return <div class="cnt-bits-row" key={k}><span class="cnt-bits-rl" title="비트 자리 (오른쪽 끝이 0번)">{sh + 7}~{sh}</span><span class="cnt-bits-cells">{PLACE.map((pv, i) => {
        const b = byte & pv ? 1 : 0;
        return <Cell key={i} bit={b} cls={`${i === 4 ? 'gap' : ''}${b ? ' one' : ''}`} data-nflip={sh + 7 - i} aria-label={`2의 ${sh + 7 - i}제곱 자리 ${b}, 눌러서 뒤집기`} onClick={() => flipNum(sh + 7 - i)} />;
      })}</span><span class="cnt-bits-dec">{byte}</span></div>;
    });
    const hex = '0x' + val.toString(16).toUpperCase();
    const lines: [string, string, string][] = [['2진', '0b' + ipBin4(val, nb * 8), '0b' + val.toString(2)], ['10진', val.toLocaleString(), String(val)], ['16진', hex, hex]];
    return <>
      <div class="cnt-bits-grid"><PlaceRow />{rows}</div>
      <div class="cnt-bits-legend">{nb > 1 ? '위 줄일수록 큰 자리입니다(한 줄 = 8비트, 아래 줄 × 256). ' : ''}칸을 누르면 뒤집힙니다.</div>
      {lines.map(([k, show, raw]) => <div class="cnt-bits-line" key={k}><span class="cnt-bits-k">{k}</span><b class="cnt-bits-v">{show}</b>
        <button type="button" class="cnt-bits-put" onClick={() => put(raw)}>넣기</button></div>)}
    </>;
  }

  function viewAnd(ip: number) {
    if (n == null) return <p class="cnt-bits-note">AND 연습은 마스크가 필요합니다. 위 칸 끝에 <code>/26</code> 을 붙이거나 아래 마스크 줄에 넣어 주세요.</p>;
    const nn = n, m = ipMask(nn), want = (ip & m) >>> 0;
    let wrong = 0, filled = 0;
    const blocks = [0, 1, 2, 3].map((o) => {
      const ib = (ip >>> (24 - o * 8)) & 255, mb = (m >>> (24 - o * 8)) & 255, wb = (want >>> (24 - o * 8)) & 255;
      let octFull = true, octVal = 0;
      const r3 = PLACE.map((pv, i) => {
        const gi = o * 8 + i, v = fill[gi];
        if (v == null) octFull = false; else { filled++; octVal += v ? pv : 0; }
        let s = v == null ? 'blank' : '';
        if (checked && v != null) { const ok = v === (wb & pv ? 1 : 0); s += ok ? ' ok' : ' bad'; if (!ok) wrong++; }
        return <Cell key={i} bit={v == null ? '·' : v} cls={`fill ${s}${i === 4 ? ' gap' : ''}${v ? ' one' : ''}`} data-fill={gi}
          aria-label={`AND 결과 ${o + 1}옥텟 ${pv} 자리, ${v == null ? '비어 있음' : v}`}
          onClick={() => setFillAt(gi, v == null ? 0 : v === 0 ? 1 : 0, gi)} onKeyDown={fillKey(gi)} />;   // 빈칸 → 0 → 1 → 0 …
      });
      return <div class="cnt-bits-oct" key={o}>
        <div class="cnt-bits-row"><span class="cnt-bits-rl">IP</span><span class="cnt-bits-cells">{PLACE.map((pv, i) =>
          <Cell key={i} bit={ib & pv ? 1 : 0} cls={`${i === 4 ? 'gap' : ''}${ib & pv ? ' one' : ''}`} data-flip={o * 8 + i} aria-label={`IP ${o + 1}옥텟 ${pv} 자리`} onClick={() => flipIp(o * 8 + i)} />)}</span><span class="cnt-bits-dec">{ib}</span></div>
        <div class="cnt-bits-row"><span class="cnt-bits-rl">마스크</span><span class="cnt-bits-cells">{PLACE.map((pv, i) =>
          <span key={i} class={`cnt-bits-c ro ${o * 8 + i < nn ? 'net' : 'host'}${i === 4 ? ' gap' : ''}`}>{mb & pv ? 1 : 0}</span>)}</span><span class="cnt-bits-dec">{mb}</span></div>
        <div class="cnt-bits-row and"><span class="cnt-bits-rl">AND</span><span class="cnt-bits-cells">{r3}</span><span class="cnt-bits-dec">{octFull ? octVal : '?'}</span></div>
      </div>;
    });
    const all = fill.every((v) => v != null);
    const dotted = all ? [0, 1, 2, 3].map((o) => fill.slice(o * 8, o * 8 + 8).reduce<number>((a, v, i) => a + (v ? PLACE[i] : 0), 0)).join('.') : null;
    return <>
      {maskErr && <p class="cnt-bits-msg bad">{maskErr}</p>}
      <div class="cnt-bits-help">AND 줄 칸을 눌러 0 · 1 을 채우세요. 칸에 커서가 있으면 키보드 <kbd>0</kbd> <kbd>1</kbd> 로 채우고 다음 칸으로 갑니다(Backspace 지우기).</div>
      <div class="cnt-bits-grid and"><PlaceRow />{blocks}</div>
      <div class="cnt-bits-acts">
        <button type="button" class="cnt-bits-btn pri" onClick={() => setChecked(true)}>맞는지 보기</button>
        <button type="button" class="cnt-bits-btn" onClick={resetFill}>지우기</button>
        {dotted && <button type="button" class="cnt-bits-btn" onClick={() => put(dotted)}>{dotted} 답 칸에 넣기</button>}
      </div>
      {checked && (wrong ? <p class="cnt-bits-msg bad">{wrong}칸이 다릅니다. 빨간 칸을 다시 보세요. (1 AND 1 = 1, 나머지는 0)</p>
        : filled < 32 ? <p class="cnt-bits-msg">채운 {filled}칸은 모두 맞습니다. 나머지도 채워 보세요.</p>
          : <p class="cnt-bits-msg ok">32칸 모두 맞습니다.</p>)}
    </>;
  }

  let body;
  if ('empty' in p) body = <p class="cnt-bits-note">위 칸에 IP 나 숫자를 넣어 보세요.</p>;
  else if ('err' in p) body = <p class="cnt-bits-msg bad">{p.err}</p>;
  else if (mode === 'and') body = p.kind === 'ip' ? viewAnd(p.ip) : <p class="cnt-bits-note">AND 연습은 IP 주소로 합니다. 위 칸에 IP 를 넣어 주세요.</p>;
  else body = p.kind === 'ip' ? viewIp(p.ip) : viewNum(p.val);

  return <div class="cnt-bits">
    <div class="cnt-bits-top">
      <div class="cnt-bits-seg" role="tablist" aria-label="보기 방식">
        {(['view', 'and'] as const).map((m) => <button type="button" key={m} role="tab" aria-selected={mode === m} class={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m === 'view' ? '비트 보기' : 'AND 연습'}</button>)}
      </div>
      <button type="button" class={'cnt-bits-gear' + (gear ? ' on' : '')} aria-label="설정" aria-expanded={gear} title="설정" onClick={() => setGear(!gear)}>{GEAR}</button>
    </div>
    {gear && <div class="cnt-bits-set">
      <div class="cnt-bits-set-h">계산 결과(네트워크 주소 · 브로드캐스트 · 호스트 수)</div>
      <div class="cnt-bits-seg sm" aria-label="계산 결과 보기">
        {(['none', 'fold'] as const).map((r) => <button type="button" key={r} class={reveal === r ? 'on' : ''} onClick={() => { setReveal(r); setPref(r); }}>{r === 'none' ? '숨김 (기본)' : '풀이 확인 접기'}</button>)}
      </div>
      <p class="cnt-bits-note">연습이 되도록 기본은 비트만 보여 드립니다. 다 풀고 맞춰 볼 때만 '접어 두기'를 써 보세요.</p>
    </div>}
    <label class="cnt-bits-lbl" for="cnt-bits-in">IP 또는 숫자</label>
    <input id="cnt-bits-in" class="cnt-bits-in" type="text" autoComplete="off" spellcheck={false} data-autofocus value={text}
      placeholder="192.168.10.77/26 · 200 · 0xC8 · 0b1100" onInput={(e) => { setText((e.target as HTMLInputElement).value); resetFill(); }} />
    <div class="cnt-bits-help">뒤에 <code>/26</code> 이나 <code>255.255.255.192</code> 를 붙이면 네트워크 비트와 호스트 비트를 색으로 나눠 보여 드립니다.</div>
    {mode === 'and' && <div class="cnt-bits-andmask">
      <label class="cnt-bits-lbl" for="cnt-bits-mk">마스크 (AND 할 두 번째 줄)</label>
      <input id="cnt-bits-mk" class="cnt-bits-in" type="text" autoComplete="off" spellcheck={false} value={maskText}
        placeholder={'kind' in p && p.kind === 'ip' && p.n != null ? `비우면 /${p.n} 을 씁니다` : '/26 또는 255.255.255.192'}
        onInput={(e) => { setMaskText((e.target as HTMLInputElement).value); resetFill(); }} />
    </div>}
    <div class="cnt-bits-out" aria-live="polite" ref={out}>{body}</div>
  </div>;
}
