// 계산형(numeric) 문항: 칸 세로 나열 입력 · 칸별 결과 · 분포표 값 줄 (시안 stats-numeric-2026-12-15 A안).
// 답(raw)은 칸 순서 배열: 숫자 칸 = 입력한 글(빈칸 null), 선택 칸 = 고른 보기 글(안 고르면 null).
import { useEffect, useRef } from 'preact/hooks';
import { filledRaw, gradeNumeric, NUMERIC_TOLERANCE, parseNumericInput, type Item, type NumericField, type NumericRaw, type RawAnswer } from '@quiz/core';
import { keyAction, keyHintText, type KeyAct } from '../lib/keys.ts';
import { symText } from './SymText.tsx';

/** 칸 이름 "검정통계량 z" → 이름 '검정통계량' + 기호 'z' (끝 낱말에 한글이 없을 때만 기호로 본다) */
export function splitLabel(label: string): { name: string; sym: string } {
  const m = label.trim().match(/^(.*\S)\s+(\S+)$/);
  return m && !/[가-힣]/.test(m[2]) && /[가-힣]/.test(m[1]) ? { name: m[1], sym: m[2] } : { name: label, sym: '' };
}
const isChoice = (f: NumericField): f is Extract<NumericField, { choices: string[] }> => 'choices' in f;
/** 원래 답 → 칸별 화면 값(숫자 칸 = 글, 선택 칸 = 보기 글 · 안 고름 null) */
export function numVals(q: Pick<Item, 'fields'>, raw: RawAnswer | undefined): (string | null)[] {
  const arr = Array.isArray(raw) ? raw : [];
  return (q.fields || []).map((f, i) => {
    const x = arr[i];
    if (isChoice(f)) return typeof x === 'number' ? f.choices[x] ?? null : typeof x === 'string' && x ? x : null;
    return x == null ? '' : String(x);
  });
}
/** 화면 값 → 저장할 답. 모든 칸이 비었으면 null(안 씀) */
export function numRaw(vals: (string | null)[]): NumericRaw | null {
  const raw = vals.map((v) => v == null || v.trim() === '' ? null : v.trim());
  return filledRaw(raw) ? raw : null;
}
/** 입력 중 정리: 숫자 · 점 · 앞 빼기만 남긴다(쉼표는 소수점으로 — 일부 숫자 자판의 소수점) */
function cleanNum(s: string): string {
  let t = s.replace(/[−–—]/g, '-').replace(/,/g, '.').replace(/[^0-9.-]/g, '');
  const neg = t.startsWith('-');
  t = t.replace(/-/g, '');
  const dot = t.indexOf('.');
  if (dot >= 0) t = t.slice(0, dot + 1) + t.slice(dot + 1).replace(/\./g, '');
  return (neg ? '-' : '') + t;
}

/** 문제 아래 '분포표 값' 줄. light = 밝은 바탕(결과 화면) */
export function NumericTables({ q, light }: { q: Pick<Item, 'type' | 'tables'>; light?: boolean }) {
  if (q.type !== 'numeric' || !q.tables?.length) return null;
  return <div class={'given' + (light ? ' light' : '')}><span class="k">분포표 값</span>
    {q.tables.map((t, i) => <span key={i} class="v">{symText(t.label)} <i>=</i> {t.value}</span>)}</div>;
}

/* Player 의 KeyHint 와 같다(서로 불러오지 않게 여기 둔다) */
function KeyHintText({ act }: { act: KeyAct }) { const t = keyHintText(act); return t ? <span class="key-hint">{t}</span> : null; }

function FieldLabel({ f, forId }: { f: NumericField; forId?: string }) {
  const { name, sym } = splitLabel(f.label);
  const inner = <><b>{symText(name)}</b>{sym && <span class="sym">{symText(sym)}</span>}</>;
  return forId ? <label for={forId}>{inner}</label> : <label>{inner}</label>;
}

/** 보기 번호 단축키(설정에서 바꾼 키 포함) → 보기 자리. 없으면 -1 */
const optOfAct = (act: KeyAct | null) => act && act[0] === 'c' ? +act.slice(1) - 1 : -1;
/** 커서가 칸 밖에 있을 때 보기 번호 단축키를 받을 선택 칸: 아직 안 고른 첫 칸, 다 골랐으면 마지막 선택 칸. 받을 칸이 없으면 null */
export function choiceByKey(q: Pick<Item, 'fields'>, vals: (string | null)[], act: KeyAct): { field: number; opt: number; value: string } | null {
  const opt = optOfAct(act), at = (q.fields || []).map((f, i) => isChoice(f) ? i : -1).filter((i) => i >= 0);
  if (opt < 0 || !at.length) return null;
  const field = at.find((i) => vals[i] == null) ?? at[at.length - 1], f = q.fields![field];
  return isChoice(f) && opt < f.choices.length ? { field, opt, value: f.choices[opt] } : null;
}
/** 고른 보기로 커서를 옮긴다(이어서 Enter · ← → 가 듣게) */
export function focusChoice(field: number, opt: number) {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(`.nf-list [data-f="${field}"][data-opt="${opt}"]`)?.focus());
}

/** 칸 입력. Enter = 다음 칸 · 마지막 칸이면 onDone, 선택 칸은 1 · 2 또는 ← → 로 고른다 */
export function NumericInputs({ q, vals, onChange, onDone, autoFocus = true }: {
  q: Item; vals: (string | null)[]; onChange: (i: number, v: string | null) => void; onDone: () => void; autoFocus?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const fields = q.fields || [], n = fields.length;
  const focusField = (i: number) => {
    const root = box.current; if (!root) return;
    const el = root.querySelector<HTMLElement>(`[data-f="${i}"].picked`) || root.querySelector<HTMLElement>(`[data-f="${i}"]`);
    if (el) { el.focus(); if (el instanceof HTMLInputElement) el.select(); }
  };
  // 첫 빈 숫자 칸에 커서 (문항마다 key 로 새로 그린다)
  useEffect(() => {
    if (!autoFocus) return;
    const k = fields.findIndex((f, i) => !isChoice(f) && !(vals[i] ?? '').trim());
    if (k >= 0) box.current?.querySelector<HTMLInputElement>(`input[data-f="${k}"]`)?.focus({ preventScroll: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const forward = (i: number) => { if (i + 1 < n) focusField(i + 1); else onDone(); };
  return <div class="nf-list" ref={box}>{fields.map((f, i) => {
    const id = `nf-${q.itemId}-${i}`;
    if (isChoice(f)) {
      const pickAt = (k: number) => { onChange(i, f.choices[k]); requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(`[data-f="${i}"][data-opt="${k}"]`)?.focus()); };
      return <div class="nf" key={i}><FieldLabel f={f} />
        <div class="cf-opts" role="radiogroup" aria-label={f.label}>{f.choices.map((c, k) => {
          const on = vals[i] === c;
          return <button type="button" key={k} class={'opt' + (on ? ' picked' : '')} role="radio" aria-checked={on} data-f={i} data-opt={k}
            onClick={() => pickAt(k)}
            onKeyDown={(e) => {
              if (e.isComposing) return;
              if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onChange(i, c); if (i + 1 < n) requestAnimationFrame(() => focusField(i + 1)); else onDone(); return; }
              const byAct = optOfAct(keyAction(e.code));
              const d = byAct >= 0 ? byAct : /^[1-9]$/.test(e.key) ? +e.key - 1 : e.key === 'ArrowRight' ? (k + 1) % f.choices.length : e.key === 'ArrowLeft' ? (k - 1 + f.choices.length) % f.choices.length : -1;
              if (d >= 0 && d < f.choices.length) { e.preventDefault(); e.stopPropagation(); pickAt(d); }
            }}><span>{symText(c)}</span>{k < 6 ? <KeyHintText act={('c' + (k + 1)) as KeyAct} /> : k < 9 && <span class="key-hint">{k + 1}</span>}</button>;
        })}</div></div>;
    }
    return <div class="nf" key={i}><FieldLabel f={f} forId={id} />
      <div class="nbox">
        <input id={id} class="nin" data-f={i} type="text" inputMode="decimal" enterKeyHint={i === n - 1 ? 'done' : 'next'} autoComplete="off" spellcheck={false}
          placeholder="0.00" value={vals[i] ?? ''} maxLength={40}
          onInput={(e) => {
            const el = e.currentTarget, c = cleanNum(el.value);
            if (c !== el.value) { const p = Math.max(0, (el.selectionStart ?? c.length) - (el.value.length - c.length)); el.value = c; try { el.setSelectionRange(p, p); } catch { /* 일부 입력 종류는 못 옮김 */ } }
            onChange(i, c);
          }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); forward(i); } }} />
        <button type="button" class="sign" title="부호 바꾸기(휴대폰 숫자 자판에 − 가 없을 때)" aria-label={`${f.label} 부호 바꾸기`}
          onClick={() => { const v = vals[i] ?? ''; onChange(i, v.startsWith('-') ? v.slice(1) : '-' + v); requestAnimationFrame(() => box.current?.querySelector<HTMLInputElement>(`input[data-f="${i}"]`)?.focus()); }}>±</button>
      </div></div>;
  })}</div>;
}

const fmt2 = (x: number) => (Math.round(x * 100) / 100).toFixed(2);
const fullVal = (x: number) => String(Math.round(x * 10000) / 10000);
const diffText = (d: number) => d < 0.0001 ? '0' : d.toFixed(d < 0.1 ? 4 : 2).replace(/0+$/, '').replace(/\.$/, '');

/** 칸별 결과: 칸 자리에 맞음 · 틀림 · 정답값 · 내 값과 차이. 선택 칸은 보기 두 개에 정답 · 내 답 */
export function NumericResult({ q, raw }: { q: Pick<Item, 'fields'>; raw: RawAnswer | undefined }) {
  const fields = q.fields || [], n = fields.length;
  const vals = numVals(q, raw);
  const oks = gradeNumeric(q, raw ?? null).fields;
  const k = oks.filter(Boolean).length;
  return <>
    <div class="res-sum"><span><b>{n}칸 중 {k}칸 맞음</b>{k < n ? ' · 모든 칸이 맞아야 정답으로 기록돼요' : ''}</span><span>오차 ±{NUMERIC_TOLERANCE} 인정</span></div>
    <div class="nf-list">{fields.map((f, i) => {
      const ok = oks[i], v = vals[i];
      if (isChoice(f)) return <div key={i} class={'nf done ' + (ok ? 'ok' : 'ng')}><FieldLabel f={f} />
        <span /><span class="nst">{ok ? '○ 맞음' : v == null ? '✕ 안 고름' : '✕ 틀림'}</span>
        <div class="cf-opts">{f.choices.map((c, j) => {
          const isAns = c === f.answer, mine = c === v;
          return <button type="button" key={j} disabled class={'opt ' + (isAns ? 'correct' : mine ? 'wrong' : 'dim')}><span>{symText(c)}{isAns ? ' · 정답' : mine ? ' · 내 답' : ''}</span></button>;
        })}</div></div>;
      const empty = !(v ?? '').trim(), x = empty ? null : parseNumericInput(v);
      const exact = fullVal(f.value) !== fmt2(f.value) && Number(fullVal(f.value)) !== Number(fmt2(f.value));
      return <div key={i} class={'nf done ' + (ok ? 'ok' : 'ng')}><FieldLabel f={f} />
        <div class={'nv' + (empty ? ' empty' : '')}>{empty ? '(안 씀)' : v}</div><span class="nst">{ok ? '○ 맞음' : '✕ 틀림'}</span>
        <div class="na">정답 <b>{fmt2(f.value)}</b>{exact && <> <span class="m">({fullVal(f.value)}…)</span></>}{x != null && <> <span class="m">· 차이 {diffText(Math.abs(x - f.value))}</span></>}</div></div>;
    })}</div>
  </>;
}
