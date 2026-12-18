// AI에게 물어보기 답 전용 마크다운 (2026-12-18, 시각화 B안).
// 문항 · 해설 글(RichText)과 따로 쓴다. 지원: 소제목(#) · **굵게** · 번호 · 글머리 목록 · 표 · 코드 블록 · `코드` · $수식$ · $$수식$$ · 인용 · 가로줄.
// 일부러 지원하지 않는 것: 취소선(~)은 "2~4ms" 같은 범위가 지워지므로, 기울임(*)은 곱셈 기호와 겹치므로, 링크 · 그림 · HTML 은 글자 그대로.
// 결과는 글자 · 구조만 담은 나무(블록 · 줄 안 조각)다. 그리기는 웹(AskText), 길이 · 한국어 비율 검사는 서버(cleanAnswer)가 같은 나무를 쓴다.
import { splitInlineCode } from './codespan.ts';

export type MdInline =
  | { t: 'text'; v: string }
  | { t: 'code'; v: string }
  /** src: 화면에 원문으로 보일 때 쓰는 글(구분 기호 포함) */
  | { t: 'math'; v: string; src: string; display: boolean }
  | { t: 'b'; c: MdInline[] }
  | { t: 'br' };
export type MdAlign = 'left' | 'center' | 'right' | null;
export type MdBlock =
  | { t: 'p'; c: MdInline[] }
  | { t: 'h'; level: number; c: MdInline[] }
  | { t: 'ul'; items: MdBlock[][] }
  | { t: 'ol'; start: number; items: MdBlock[][] }
  | { t: 'table'; align: MdAlign[]; head: MdInline[][]; rows: MdInline[][][] }
  | { t: 'code'; lang: string; v: string }
  | { t: 'math'; v: string; src: string }
  | { t: 'quote'; c: MdBlock[] }
  | { t: 'hr' };

// ── 줄 안 ──
const ESCAPABLE = '\\`*_{}[]()#+-.!|$~<>';
const WORD = /[0-9A-Za-z]/;
type Piece = MdInline | { t: 'lit'; v: string } | { t: 'd' };

/** $…$ 를 여는 자리인가: 바로 뒤가 공백 · $ 가 아니고, 바로 앞이 영문 · 숫자가 아님(US$5, a$b 같은 글) */
const canOpenMath = (s: string, i: number) => {
  const nx = s[i + 1];
  return nx !== undefined && !/\s/.test(nx) && nx !== '$' && !(i > 0 && WORD.test(s[i - 1]));
};
/** 여는 $ 다음에서 닫는 $ 찾기: 바로 앞이 공백이 아니고(\$ 는 수식 안 글자), 바로 뒤가 영문 · 숫자 · $ 가 아님($5 와 $10 같은 돈 표기) */
function findMathClose(s: string, from: number): number {
  for (let j = from; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] !== '$') continue;
    const pv = s[j - 1], nx = s[j + 1];
    if (j > from && !/\s/.test(pv) && !(nx !== undefined && (WORD.test(nx) || nx === '$'))) return j;
  }
  return -1;
}

/** 코드가 아닌 글 조각 → 글자 · 수식 · 이스케이프 글자 */
function textPieces(s: string, out: Piece[]) {
  let buf = '';
  const flush = () => { if (buf) { out.push({ t: 'text', v: buf }); buf = ''; } };
  for (let i = 0; i < s.length;) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length && ESCAPABLE.includes(s[i + 1])) { flush(); out.push({ t: 'lit', v: s[i + 1] }); i += 2; continue; }
    if (ch === '$' && s[i + 1] === '$') {
      const end = s.indexOf('$$', i + 2);
      if (end > i + 2 && s.slice(i + 2, end).trim()) {
        flush();
        out.push({ t: 'math', v: s.slice(i + 2, end).trim(), src: s.slice(i, end + 2), display: true });
        i = end + 2; continue;
      }
      buf += '$$'; i += 2; continue;
    }
    if (ch === '$' && canOpenMath(s, i)) {
      const end = findMathClose(s, i + 1);
      if (end > 0) {
        flush();
        out.push({ t: 'math', v: s.slice(i + 1, end), src: s.slice(i, end + 1), display: false });
        i = end + 1; continue;
      }
    }
    if (ch === '*' && s[i + 1] === '*') { flush(); out.push({ t: 'd' }); i += 2; continue; }
    buf += ch; i++;
  }
  flush();
}

const solid = (p: Piece | undefined, side: 'start' | 'end') =>
  !!p && (p.t === 'code' || p.t === 'math' || p.t === 'lit' || (p.t === 'text' && !/\s/.test(side === 'start' ? p.v[0] : p.v[p.v.length - 1])));

/** **굵게** 짝 맞추기. 여는 ** 뒤 · 닫는 ** 앞이 공백이 아니면 짝(한국어 조사가 바로 붙어도: **값(7)**을) */
function pairBold(ps: Piece[]): Piece[] {
  const out: Piece[] = [];
  let i = 0;
  while (i < ps.length) {
    const p = ps[i];
    if (p.t === 'd' && solid(ps[i + 1], 'start')) {
      let close = -1;
      for (let j = i + 2; j < ps.length; j++) if (ps[j].t === 'd' && solid(ps[j - 1], 'end')) { close = j; break; }
      if (close > 0) {
        out.push({ t: 'b', c: finish(ps.slice(i + 1, close)) });
        i = close + 1; continue;
      }
    }
    out.push(p.t === 'd' ? { t: 'text', v: '**' } : p);
    i++;
  }
  return out;
}

/** 남은 표시를 글자로 바꾸고 붙은 글자 조각을 합친다 */
function finish(ps: Piece[]): MdInline[] {
  const out: MdInline[] = [];
  for (const p of ps) {
    const q: MdInline = p.t === 'd' ? { t: 'text', v: '**' } : p.t === 'lit' ? { t: 'text', v: p.v } : p;
    const last = out[out.length - 1];
    if (q.t === 'text' && last?.t === 'text') last.v += q.v; else out.push(q.t === 'text' ? { ...q } : q);
  }
  return out;
}

function pieces(line: string): Piece[] {
  const ps: Piece[] = [];
  for (const part of splitInlineCode(line)) {
    if ('code' in part) ps.push({ t: 'code', v: part.code }); else textPieces(part.text, ps);
  }
  return ps;
}

/** 한 줄 → 줄 안 조각 */
export function parseInline(line: string): MdInline[] {
  return finish(pairBold(pieces(line)));
}

// ── 블록 ──
const FENCE_OPEN = /^(\s*)(`{3,})[ \t]*([\w+#.-]*)[ \t]*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const HR = /^\s{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^\s{0,3}>\s?/;
const LIST = /^(\s*)(?:(\d{1,3})[.)]|([-*+]))[ \t]+(.*)$/;
const SEP = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;
const blank = (s: string | undefined) => s === undefined || !s.trim();
const indentOf = (s: string) => s.match(/^\s*/)![0].replace(/\t/g, '    ').length;
const MAX_DEPTH = 6;

/** 표 한 줄 → 칸들. 코드 · 수식 안의 | 와 \| 는 칸을 나누지 않는다 */
function splitRow(line: string): MdInline[][] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  const cells: Piece[][] = [[]];
  for (const p of pieces(s)) {
    if (p.t !== 'text') { cells[cells.length - 1].push(p); continue; }
    const parts = p.v.split('|');
    parts.forEach((v, k) => {
      if (k > 0) cells.push([]);
      if (v) cells[cells.length - 1].push({ t: 'text', v });
    });
  }
  // 끝의 | 뒤 빈 칸은 칸이 아니다
  const last = cells[cells.length - 1];
  if (cells.length > 1 && last.every((p) => p.t === 'text' && !p.v.trim())) cells.pop();
  return cells.map((c) => trimInline(finish(pairBold(c))));
}
function trimInline(c: MdInline[]): MdInline[] {
  const out = c.map((x) => (x.t === 'text' ? { ...x } : x));
  const f = out[0], l = out[out.length - 1];
  if (f?.t === 'text') f.v = f.v.replace(/^\s+/, '');
  if (l?.t === 'text') l.v = l.v.replace(/\s+$/, '');
  return out.filter((x) => x.t !== 'text' || x.v);
}
const sepCells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((x) => x.trim());
/** i 번째 줄에서 표가 시작하는가 (제목 줄 + 나눔 줄, 칸 수가 같아야 표) */
function tableAt(lines: string[], i: number): boolean {
  const h = lines[i], s = lines[i + 1];
  if (!h || s === undefined || !h.includes('|') || !SEP.test(s) || !s.includes('-')) return false;
  if (!s.includes('|') && !h.trim().startsWith('|')) return false;
  return splitRow(h).length === sepCells(s).length;
}
/** $$ 로 시작하는 줄에서 수식 블록이 끝나는 줄. 블록이 아니면 -1 */
function mathBlockEnd(lines: string[], i: number): number {
  const s = lines[i].trim();
  if (!s.startsWith('$$')) return -1;
  const close = s.indexOf('$$', 2);
  if (close >= 0) return close === s.length - 2 && s.length > 4 ? i : -1;
  for (let j = i + 1; j < lines.length && j < i + 40; j++) {
    const t = lines[j].trim();
    if (!t) return -1;
    const k = t.indexOf('$$');
    if (k >= 0) return k === t.length - 2 ? j : -1;
  }
  return -1;
}
function fenceEnd(lines: string[], i: number, ticks: number): number {
  for (let j = i + 1; j < lines.length; j++) {
    const t = lines[j].trim();
    if (/^`+$/.test(t) && t.length >= ticks) return j;
    if (t.endsWith('```') && !t.startsWith('`')) return j;   // 마지막 코드 줄 끝에 붙은 닫기
  }
  return -1;
}
/** 다른 블록이 시작하는 줄인가 (문단을 끊는다) */
function startsBlock(lines: string[], i: number): boolean {
  const l = lines[i];
  const f = l.match(FENCE_OPEN);
  return (!!f && fenceEnd(lines, i, f[2].length) > 0) || mathBlockEnd(lines, i) >= 0 || HEADING.test(l) || HR.test(l) || QUOTE.test(l) || LIST.test(l) || tableAt(lines, i);
}

function parseBlocks(lines: string[], depth: number): MdBlock[] {
  const out: MdBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (blank(line)) { i++; continue; }
    // 코드 블록
    const f = line.match(FENCE_OPEN);
    if (f) {
      const end = fenceEnd(lines, i, f[2].length);
      if (end > 0) {
        const ind = f[1].length;
        const body = lines.slice(i + 1, end + 1);
        const lastT = body[body.length - 1].trim();
        if (/^`+$/.test(lastT)) body.pop(); else body[body.length - 1] = body[body.length - 1].replace(/`{3,}\s*$/, '');
        const v = body.map((x) => x.slice(Math.min(ind, indentOf(x)))).join('\n');
        out.push({ t: 'code', lang: f[3], v });
        i = end + 1; continue;
      }
    }
    // 수식 블록
    const me = mathBlockEnd(lines, i);
    if (me >= 0) {
      const src = lines.slice(i, me + 1).map((x) => x.trim()).join('\n');
      out.push({ t: 'math', v: src.slice(2, -2).trim(), src });
      i = me + 1; continue;
    }
    const h = line.match(HEADING);
    if (h) { out.push({ t: 'h', level: h[1].length, c: parseInline(h[2]) }); i++; continue; }
    if (HR.test(line)) { out.push({ t: 'hr' }); i++; continue; }
    if (QUOTE.test(line) && depth < MAX_DEPTH) {
      const body: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) body.push(lines[i++].replace(QUOTE, ''));
      out.push({ t: 'quote', c: parseBlocks(body, depth + 1) });
      continue;
    }
    if (tableAt(lines, i)) {
      const head = splitRow(lines[i]);
      const align = sepCells(lines[i + 1]).map((c): MdAlign => c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : null);
      const rows: MdInline[][][] = [];
      i += 2;
      while (i < lines.length && !blank(lines[i]) && lines[i].includes('|')) {
        const r = splitRow(lines[i++]);
        rows.push(head.map((_, k) => r[k] ?? []));
      }
      out.push({ t: 'table', align, head, rows });
      continue;
    }
    if (LIST.test(line) && depth < MAX_DEPTH) { i = parseList(lines, i, depth, out); continue; }
    // 문단: 줄바꿈은 그대로 줄바꿈
    const c: MdInline[] = [];
    do {
      if (c.length) c.push({ t: 'br' });
      c.push(...parseInline(lines[i].trim()));
      i++;
    } while (i < lines.length && !blank(lines[i]) && !startsBlock(lines, i));
    out.push({ t: 'p', c });
  }
  return out;
}

/** 목록 하나를 읽고 다음 줄 번호를 돌려준다 */
function parseList(lines: string[], i: number, depth: number, out: MdBlock[]): number {
  const first = lines[i].match(LIST)!;
  const base = indentOf(first[1]), ordered = !!first[2];
  const sameKind = (m: RegExpMatchArray | null) => !!m && !!m[2] === ordered && indentOf(m[1]) <= base + 1;
  const items: MdBlock[][] = [];
  while (i < lines.length) {
    const m = lines[i].match(LIST);
    if (!sameKind(m)) break;
    const contentCol = m![0].length - m![4].length;
    const body = [m![4]];
    i++;
    for (; i < lines.length; i++) {
      const l = lines[i];
      if (blank(l)) {
        let k = i + 1;
        while (k < lines.length && blank(lines[k])) k++;
        if (k < lines.length && indentOf(lines[k]) >= base + 2 && !sameKind(lines[k].match(LIST))) { body.push(''); continue; }
        break;
      }
      const ind = indentOf(l);
      if (ind >= base + 2) { body.push(l.slice(Math.min(contentCol, ind))); continue; }
      if (LIST.test(l) || startsBlockNoMath(lines, i)) break;
      body.push(l.trim());   // 이어지는 줄(들여쓰지 않은 수식 블록 · 글)
    }
    items.push(parseBlocks(body, depth + 1));
    // 빈 줄 뒤에 같은 종류 목록이 이어지면 같은 목록
    let k = i;
    while (k < lines.length && blank(lines[k])) k++;
    if (k < lines.length && sameKind(lines[k].match(LIST))) i = k; else break;
  }
  out.push(ordered ? { t: 'ol', start: parseInt(first[2], 10), items } : { t: 'ul', items });
  return i;
}
/** 목록 항목을 끝내는 블록(수식 블록은 항목 안에 둔다: "1. 합동분산\n$$…$$") */
function startsBlockNoMath(lines: string[], i: number): boolean {
  const l = lines[i];
  const f = l.match(FENCE_OPEN);
  return (!!f && fenceEnd(lines, i, f[2].length) > 0) || HEADING.test(l) || HR.test(l) || QUOTE.test(l) || tableAt(lines, i);
}

/** 답 글 → 블록 나무 */
export function parseAskMd(text: string | null | undefined): MdBlock[] {
  if (!text) return [];
  // 줄 가운데서 여는 코드 블록("쉬워요. ```bash\n…")은 줄을 나눠 블록으로 본다
  const src = String(text).replace(/\r\n?/g, '\n').replace(/([^\n`])[ \t]*(```[\w+#.-]*)[ \t]*\n/g, '$1\n$2\n');
  return parseBlocks(src.split('\n'), 0);
}

// ── 나무 읽기 ──
function walkInline(c: MdInline[], f: (x: MdInline) => void) {
  for (const x of c) { f(x); if (x.t === 'b') walkInline(x.c, f); }
}
function walk(bs: MdBlock[], fb: (b: MdBlock) => void, fi: (x: MdInline) => void) {
  for (const b of bs) {
    fb(b);
    if (b.t === 'p' || b.t === 'h') walkInline(b.c, fi);
    else if (b.t === 'ul' || b.t === 'ol') b.items.forEach((it) => walk(it, fb, fi));
    else if (b.t === 'quote') walk(b.c, fb, fi);
    else if (b.t === 'table') [b.head, ...b.rows].forEach((r) => r.forEach((c) => walkInline(c, fi)));
  }
}
/** 수식이 있는가 (있을 때만 수식 글꼴 · 프로그램을 불러온다) */
export function askMdHasMath(bs: MdBlock[]): boolean {
  let m = false;
  walk(bs, (b) => { if (b.t === 'math') m = true; }, (x) => { if (x.t === 'math') m = true; });
  return m;
}
/** 서식 기호 · 수식을 뺀 글 (길이 · 한국어 비율 검사용). code: 코드도 넣을지 */
export function askMdPlain(bs: MdBlock[], o: { code: boolean }): string {
  const il = (c: MdInline[]): string => c.map((x) => x.t === 'text' ? x.v : x.t === 'code' ? (o.code ? x.v : ' ') : x.t === 'b' ? il(x.c) : x.t === 'br' ? '\n' : ' ').join('');
  const bl = (b: MdBlock): string =>
    b.t === 'p' || b.t === 'h' ? il(b.c)
    : b.t === 'ul' || b.t === 'ol' ? b.items.map((it) => it.map(bl).join('\n')).join('\n')
    : b.t === 'quote' ? b.c.map(bl).join('\n')
    : b.t === 'table' ? [b.head, ...b.rows].map((r) => r.map(il).join(' ')).join('\n')
    : b.t === 'code' ? (o.code ? b.v : '')
    : '';
  return bs.map(bl).filter(Boolean).join('\n');
}
