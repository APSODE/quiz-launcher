// A1 컴네 계산기 — 운영체제 계산기(PracticeCalc.tsx)를 컴네용으로 바꾼 것. 식 계산은 @quiz/core cnCalcEval.
// 키보드: Enter 계산 · Shift+Enter 답 칸에 넣고 돌아가기 · ↑↓ 기록 · Esc 닫기 · Delete 식 지우기 (` 열기 · 닫기는 틀이 맡음)
// 단위 줄(k · M · G · Ki · Mi)은 접어 둘 수 있다(768px 화면에서 창이 스크롤 없이 들어가게, 12-18 결정). 기록은 연습 화면을 떠나면 지운다.
import { useEffect, useRef, useState } from 'preact/hooks';
import { cnCalcBases, cnCalcEval, cnCalcFmt } from '@quiz/core';
import { lsGet, lsSet } from '../../lib/util.ts';
import type { CnTopic } from '../../lib/cnToolsData.ts';
import type { ToolApi } from './api.ts';

const BKSP = <svg width="20" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="지우기"><path d="M8 2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-6-7 6-7Z" /><path d="m11 6 6 6M17 6l-6 6" /></svg>;
// [보이는 글자, 넣을 글자(null = 동작 키), 종류, 설명]
type Key = [string, string | null, string, string?];
const KEYS: Key[] = [
  ['7', '7', ''], ['8', '8', ''], ['9', '9', ''], ['÷', '÷', 'op'], ['⌫', null, 'fn', '한 글자 지우기 (Backspace)'],
  ['4', '4', ''], ['5', '5', ''], ['6', '6', ''], ['×', '×', 'op'], ['(', '(', 'op'],
  ['1', '1', ''], ['2', '2', ''], ['3', '3', ''], ['−', '−', 'op'], [')', ')', 'op'],
  ['0', '0', ''], ['.', '.', ''], ['^', '^', 'op', '거듭제곱'], ['+', '+', 'op'], ['=', null, 'eq', '계산 (Enter)'],
  ['2^', '2^', 'fn', '2의 거듭제곱 — 서브넷 크기 · 호스트 수'], ['log2', 'log2(', 'fn', '비트 수 — log2(64) = 6'], ['mod', ' mod ', 'fn', '나머지 — 17 mod 5 = 2'], ['버림', '버림(', 'fn', '소수 버림 — 버림(3.7) = 3'], ['올림', '올림(', 'fn', '소수 올림 — 단편 개수 등'],
  ['÷8', '÷8', 'fn', '바이트 ↔ 8바이트 단위(Offset) · 비트 → 바이트'], ['10⁸÷', '10^8÷', 'fn', 'OSPF 비용 = 10^8 ÷ 대역폭(bps)'], ['0x', '0x', 'fn', '16진수 입력'], ['0b', '0b', 'fn', '2진수 입력'], ['C', null, 'fn', '식 지우기 (Delete)'],
];
const UNIT_KEYS: Key[] = [['k', 'k', 'u', '×1000'], ['M', 'M', 'u', '×1000²'], ['G', 'G', 'u', '×1000³'], ['Ki', 'Ki', 'u', '×1024'], ['Mi', 'Mi', 'u', '×1024²']];
// 연습 메뉴마다 자주 쓰는 키를 살짝 표시
const HOT: Record<CnTopic, string[]> = { subnet: ['2^', 'log2', '0b', 'mod'], routing: ['10⁸÷', 'M', 'G'], rtt: ['×', '÷'], frag: ['÷8', '올림', '버림'],
  encoding: ['÷', '2^', 'log2'], arp: [], crc: ['0b', 'mod'], nat: [], csma: ['2^', '×', '+'], other: [] };
const UNITS_KEY = 'cnt-calc-units';
const plain = (r: string) => r.replace(/,/g, '');
const tryEval = (e: string): number | null => { try { return cnCalcEval(e); } catch { return null; } };

export function CalcPanel({ api, wide }: { api: ToolApi; wide: boolean }) {
  const [hist, setHist] = useState<{ e: string; r: string }[]>([]);
  const [expr, setExpr] = useState('');
  const [units, setUnits] = useState(() => lsGet<boolean>(UNITS_KEY, false));
  const inp = useRef<HTMLInputElement>(null), histEl = useRef<HTMLDivElement>(null);
  const st = useRef({ fresh: false, hi: -1, hist: [] as { e: string; r: string }[] });
  st.current.hist = hist;
  useEffect(() => { if (histEl.current) histEl.current.scrollTop = 1e6; }, [hist.length]);

  const setVal = (v: string) => { const i = inp.current; if (i) i.value = v; setExpr(v); };
  function commit(): string | null {
    const i = inp.current; if (!i) return null;
    const v = tryEval(i.value); if (v == null) return null;
    const r = cnCalcFmt(v);
    setHist((h) => [...h, { e: i.value.trim(), r }].slice(-50));
    setVal(plain(r)); st.current.fresh = true; st.current.hi = -1;
    return plain(r);
  }
  function put() {
    const i = inp.current; if (!i) return;
    if (tryEval(i.value) == null) { api.toast(i.value.trim() ? '식을 끝까지 써 주세요' : '먼저 식을 써 주세요', 'err'); return; }
    const v = commit()!;
    if (api.insert(v)) { api.close(); api.toast(`${v} 을(를) 답 칸에 넣었어요`, 'ok'); }
    else api.toast('먼저 답 칸을 한 번 눌러 주세요', 'err');
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    const s = st.current, H = s.hist;
    if (e.key === 'Escape') { e.preventDefault(); api.close(); }
    else if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); put(); }
    else if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); if (!H.length) return;
      s.hi = e.key === 'ArrowUp' ? (s.hi < 0 ? H.length - 1 : Math.max(0, s.hi - 1)) : (s.hi < 0 ? -1 : s.hi + 1);
      if (s.hi >= H.length) s.hi = -1;
      setVal(s.hi < 0 ? '' : H[s.hi].e); s.fresh = false;
    } else if (e.key === 'Delete') { e.preventDefault(); setVal(''); s.fresh = false; }
    else if (s.fresh && e.key.length === 1) {   // 계산 직후: 숫자를 치면 새 식, 연산자를 치면 결과에 이어서
      if (/[0-9.(√]/.test(e.key)) inp.current!.value = '';
      s.fresh = false;
    }
  };
  const onInput = () => {
    const i = inp.current!; const p = i.selectionStart ?? i.value.length;
    const v = i.value.replace(/\*/g, '×').replace(/\//g, '÷');
    if (v !== i.value) { i.value = v; i.setSelectionRange(p, p); }
    setExpr(i.value);
  };
  const press = (k: Key) => {
    const i = inp.current!; st.current.fresh = false;
    if (k[0] === '=') commit();
    else if (k[0] === 'C') setVal('');
    else if (k[0] === '⌫') setVal(i.value.slice(0, -1));
    else setVal(i.value + (k[1] ?? k[0]));
    if (wide) i.focus();
  };
  const copy = () => {
    const v = tryEval(expr); if (v == null) { api.toast('복사할 결과가 없어요', 'err'); return; }
    navigator.clipboard?.writeText(plain(cnCalcFmt(v))).then(() => api.toast('결과를 복사했어요', 'ok'), () => api.toast('복사하지 못했어요', 'err'));
  };
  const toggleUnits = () => { const u = !units; setUnits(u); lsSet(UNITS_KEY, u); };

  const v = expr.trim() ? tryEval(expr) : undefined;
  const bases = v != null ? cnCalcBases(Math.round(v * 1e6) / 1e6) : null;
  const hot = HOT[api.topic] ?? [];
  const keyBtn = (k: Key, n: number) => <button type="button" key={n} class={k[2] + (hot.includes(k[0]) ? ' hot' : '')} title={k[3]} onClick={() => press(k)}>{k[0] === '⌫' ? BKSP : k[0]}</button>;
  return <div class="cnt-calc">
    <div class="cnt-calc-screen">
      <div class="cnt-calc-hist" role="list" aria-label="계산 기록" ref={histEl}>{hist.map((h, k) =>
        <button type="button" role="listitem" key={k} onClick={() => { setVal((inp.current?.value ?? '') + plain(h.r)); st.current.fresh = false; inp.current?.focus(); }}>
          <span>{h.e} =</span><b>{h.r}</b></button>)}</div>
      <input class="cnt-calc-in" ref={inp} data-autofocus spellcheck={false} autoComplete="off" inputMode="decimal" aria-label="계산식" placeholder="예) 10^8 ÷ 100M" onKeyDown={onKey} onInput={onInput} />
      <div class={'cnt-calc-out' + (v === null ? ' err' : '')} aria-live="polite">{v === null ? '식을 끝까지 써 주세요' : v != null ? '= ' + cnCalcFmt(v) : ''}</div>
      <div class="cnt-calc-bases">{bases && <>{bases.bin && <span><i>2진</i> {bases.bin}</span>}<span><i>16진</i> {bases.hex}</span></>}</div>
    </div>
    <div class="cnt-calc-keys">{KEYS.map(keyBtn)}{units && UNIT_KEYS.map((k, n) => keyBtn(k, 100 + n))}</div>
    <button type="button" class="cnt-calc-ufold" aria-expanded={units} onClick={toggleUnits}>
      <span class="cnt-calc-ufold-t">단위 키 <b>k · M · G · Ki · Mi</b></span><span class="cnt-calc-ufold-a">{units ? '접기 ▴' : '펼치기 ▾'}</span></button>
    {units && <p class="cnt-calc-unit"><b>k · M · G</b> 는 1000배(대역폭 bps), <b>Ki · Mi · Gi</b> 는 1024배입니다. 대문자 K 도 1000배로 칩니다.</p>}
    <div class="cnt-calc-put">
      <button type="button" class="btn ghost cnt-calc-copy" onClick={copy}>결과 복사</button>
      <button type="button" class="btn cnt-calc-into" onClick={put}>답 칸에 넣기{wide && <> <kbd>⇧↵</kbd></>}</button>
    </div>
    {wide
      ? <div class="cnt-calc-help"><span><kbd>Enter</kbd> 계산</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> 답 칸에 넣고 돌아가기</span><span><kbd>↑</kbd><kbd>↓</kbd> 기록</span><span><kbd>Esc</kbd> 닫기</span></div>
      : <p class="cnt-calc-help">'답 칸에 넣기'는 마지막으로 누른 답 칸에 결과를 넣습니다.</p>}
  </div>;
}
