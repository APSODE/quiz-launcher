// A5 연습장 표 — 표를 손으로 채우며 푸는 문제(VLSM · 라우팅 테이블 · RIP 갱신 · 단편화)용 빈 표.
// 계산은 하지 않는다(정답을 대신 내지 않음). 칸 하나를 골라 문제의 답 칸에 넣을 수만 있다.
// 적은 내용은 이 연습 화면을 떠나면 지운다(도구 상자가 내려가면 상태도 사라짐, 저장 안 함).
import { useEffect, useRef, useState } from 'preact/hooks';
import { SCRATCH_BY_TOPIC, SCRATCH_ORDER, SCRATCH_TPLS, type ScratchTplId } from '../../lib/cnToolsData.ts';
import type { ToolApi } from './api.ts';

interface Table { cols: string[]; rows: string[][] }
const fresh = (id: ScratchTplId): Table => ({ cols: SCRATCH_TPLS[id].cols.slice(), rows: Array.from({ length: SCRATCH_TPLS[id].rows }, () => SCRATCH_TPLS[id].cols.map(() => '')) });

export function ScratchPanel({ api }: { api: ToolApi }) {
  const [cur, setCur] = useState<ScratchTplId>(() => SCRATCH_BY_TOPIC[api.topic] ?? 'vlsm');
  const [tables, setTables] = useState<Partial<Record<ScratchTplId, Table>>>({});
  const [pos, setPos] = useState({ r: 0, c: 0 });   // 마지막으로 고른 칸
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useRef<{ r: number; c: number } | null>(null);
  const t = tables[cur] ?? fresh(cur);
  const pr = Math.min(pos.r, t.rows.length - 1), pc = Math.min(pos.c, t.cols.length - 1);

  const focusCell = (r: number, c: number) => {
    const inp = root.current?.querySelector(`input[data-r="${r}"][data-c="${c}"]`) as HTMLInputElement | null;
    if (inp) { inp.focus(); inp.select(); }
  };
  useEffect(() => { const f = focusNext.current; if (f) { focusNext.current = null; focusCell(f.r, f.c); } });
  /** 표를 고치고(복사본에서), 필요하면 고른 칸 · 커서를 옮긴다 */
  const edit = (fn: (x: Table) => void, next?: { r: number; c: number }, focus = false) => {
    const x: Table = { cols: t.cols.slice(), rows: t.rows.map((r) => r.slice()) };
    fn(x);
    setTables((s) => ({ ...s, [cur]: x }));
    if (next) setPos(next);
    if (focus) focusNext.current = next ?? { r: pr, c: pc };
  };

  const act = (a: string) => {
    switch (a) {
      case 'addRow': edit((x) => { x.rows.splice(pr + 1, 0, x.cols.map(() => '')); }, { r: pr + 1, c: pc }, true); break;
      case 'delRow': if (t.rows.length > 1) edit((x) => { x.rows.splice(pr, 1); }, { r: Math.max(0, Math.min(pr, t.rows.length - 2)), c: pc }, true); break;
      case 'addCol': if (t.cols.length < 8) edit((x) => { x.cols.splice(pc + 1, 0, ''); x.rows.forEach((row) => row.splice(pc + 1, 0, '')); }, { r: pr, c: pc + 1 }, true); break;
      case 'delCol': if (t.cols.length > 1) edit((x) => { x.cols.splice(pc, 1); x.rows.forEach((row) => row.splice(pc, 1)); }, { r: pr, c: Math.max(0, Math.min(pc, t.cols.length - 2)) }, true); break;
      case 'clear':
        if (!confirm(`${SCRATCH_TPLS[cur].name} 표를 처음 상태로 비울까요?`)) return;
        setTables((s) => ({ ...s, [cur]: fresh(cur) })); setPos({ r: 0, c: 0 }); focusNext.current = { r: 0, c: 0 }; break;
      case 'insert': {
        const v = (t.rows[pr] || [])[pc] || '';
        if (!v.trim()) { api.toast('고른 칸이 비어 있습니다.'); return; }
        if (!api.insert(v.trim())) api.toast('먼저 답 칸을 한 번 눌러 주세요', 'err');
      }
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const x = e.target as HTMLInputElement;
    if (x.dataset.r == null || e.isComposing) return;
    const r = +x.dataset.r, c = +x.dataset.c!;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (r + 1 >= t.rows.length) edit((y) => { y.rows.push(y.cols.map(() => '')); }, { r: r + 1, c }, true);
      else focusCell(r + 1, c);
    } else if (e.key === 'Tab' && !e.shiftKey && r === t.rows.length - 1 && c === t.cols.length - 1) {
      e.preventDefault();   // 마지막 칸에서 Tab → 새 줄
      edit((y) => { y.rows.push(y.cols.map(() => '')); }, { r: r + 1, c: 0 }, true);
    } else if (e.key === 'ArrowUp' && r > 0) { e.preventDefault(); focusCell(r - 1, c); }
    else if (e.key === 'ArrowDown' && r + 1 < t.rows.length) { e.preventDefault(); focusCell(r + 1, c); }
  };
  const colName = t.cols[pc] || `${pc + 1}번째 칸`;

  return <div class="cnt-scratch" ref={root} onKeyDown={onKey}>
    <div class="cnt-scratch-tpls" role="tablist" aria-label="표 틀">
      {SCRATCH_ORDER.map((id) => <button type="button" key={id} role="tab" aria-selected={id === cur} class={id === cur ? 'on' : ''}
        onClick={() => { setCur(id); setPos({ r: 0, c: 0 }); }}>{SCRATCH_TPLS[id].name}</button>)}
    </div>
    <p class="cnt-scratch-tip">{SCRATCH_TPLS[cur].tip}</p>
    <div class="cnt-scratch-wrap">
      <table class="cnt-scratch-t">
        <thead><tr><th class="cnt-scratch-no" aria-hidden="true" />{t.cols.map((h, c) => <th key={c}><input data-h={c} value={h} placeholder={`칸 ${c + 1}`} aria-label={`${c + 1}번째 칸 이름`}
          onInput={(e) => { const v = (e.target as HTMLInputElement).value; edit((x) => { x.cols[c] = v; }); }} /></th>)}</tr></thead>
        <tbody>{t.rows.map((row, r) => <tr key={r}><td class="cnt-scratch-no">{r + 1}</td>{row.map((v, c) => {
          const sel = r === pr && c === pc;
          return <td key={c}><input data-r={r} data-c={c} value={v} class={sel ? 'sel' : ''} data-autofocus={sel ? '' : undefined}
            aria-label={`${r + 1}줄 ${t.cols[c] || c + 1 + '번째 칸'}`} autoComplete="off" spellcheck={false}
            onFocus={() => { if (!sel) setPos({ r, c }); }}
            onInput={(e) => { const nv = (e.target as HTMLInputElement).value; edit((x) => { x.rows[r][c] = nv; }); }} /></td>;
        })}</tr>)}</tbody>
      </table>
    </div>
    <div class="cnt-scratch-acts">
      <button type="button" onClick={() => act('addRow')}>줄 +</button>
      <button type="button" onClick={() => act('delRow')} disabled={t.rows.length <= 1}>줄 −</button>
      <button type="button" onClick={() => act('addCol')} disabled={t.cols.length >= 8}>칸 +</button>
      <button type="button" onClick={() => act('delCol')} disabled={t.cols.length <= 1}>칸 −</button>
      <button type="button" class="ghost" onClick={() => act('clear')}>비우기</button>
      <button type="button" class="main" title="고른 칸의 내용을 문제의 답 칸에 넣습니다" onClick={() => act('insert')}>답 칸에 넣기</button>
    </div>
    <p class="cnt-scratch-foot">{pr + 1}줄 {colName} 칸을 골랐습니다 · Tab 다음 칸 · Enter 아래 줄 · 적은 내용은 이 연습 화면을 떠나면 지워집니다.</p>
  </div>;
}
