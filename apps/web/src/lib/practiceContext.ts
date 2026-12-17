// 연습 메뉴 화면 글 모으기 (AI에게 물어보기, 2026-12-17)
// 플러그인을 고치지 않고 지금 연습 화면(.pr-body 루트)에서 글을 뽑는다: 문제 글, 입력 칸 값(［값］), 고른 버튼, ✅ · ❌, 채점 결과, 정답 · 풀이.
// - 채점 전이면 정답 · 풀이로 보이는 부분은 빼고 보낸다(graded = false).
// - sig = '지금 문제'의 지문: 입력 값 · 채점 결과 · 정답을 뺀 글. 이게 바뀌면 다음 문제로 넘어간 것으로 본다.
// 판단 규칙은 28개 플러그인의 실제 마크업을 보고 정했다(tools/practice-ask-check 검사로 확인).
// 이 파일은 다른 모듈을 가져오지 않는다(검사 도구가 그대로 묶어 브라우저에 넣는다).

export interface PracticeSnapshot {
  /** 채점 표시나 풀이가 화면에 보이는가 */
  graded: boolean;
  /** AI에게 보낼 글 (채점 전이면 정답 · 풀이를 뺀 것) */
  text: string;
  /** 지금 문제의 지문 (다음 문제로 넘어갔는지 판단) */
  sig: string;
}

/** 정답 · 풀이 · 채점 결과 칸: 채점 전에는 보내지 않고, 보이면 채점 뒤로 본다 */
const ANSWER_SEL = [
  '.pr-answer', '.pr-result',
  // 리눅스 명령 · 쉘 스크립트 · vim: 결과 칸(lx-res · shp-res · vim-res)과 그 안 설명
  '.lx-res', '.shp-res', '.vim-res', '.lx-exp', '.shp-exp', '.vim-exp',
  // 계산형 플러그인의 문항별 해설 칸
  '.sn-exp', '.rt-exp', '.tc-exp', '.mm-exp', '.mm-mexp', '.rr-why', '.sn-why', '.why', '.mm-final', '.fsy-final',
].join(', ');
/** 채점이 끝났다는 표시. .pr-result 는 경고문('먼저 고르세요')에도 쓰여서 글로 한 번 더 본다 */
const GRADED_SEL = '.pr-answer, .lx-res.good, .lx-res.bad, .shp-res.good, .shp-res.bad, .vim-res.good, .vim-res.bad, .ok, .ng, .mm-ok, .mm-ng';
const GRADED_TEXT = /정답|오답|채점|틀렸|맞았|\d+\s*\/\s*\d+/;
/** 참고 · 단축키 · 도움말 칸: 길고 문제와 상관없어 빼다 */
const NOISE_SEL = '.lx-ref, .shp-ref, .vim-ref, .lx-keys, .shp-keys, .vim-keys, .vim-keys2, .key-hint, .key-modal-bg, .lx-help, .shp-help, .vim-help, .da-play, .sr-only';
/** 터미널: 마지막 몇 줄만 보내고 지문에서는 뺀다(입력할 때마다 바뀜) */
const TERM_SEL = '.xterm';
/** 채점 · 넘기기 같은 동작 버튼 글 (짧은 글만: '다음에 물어볼 …' 같은 보기는 남긴다) */
const ACTION_TEXT = /^(채점|확인|정답|풀이|다음|이전|새 문제|다른 문제|다시|처음|초기화|지우기|힌트|건너뛰기|실행|보내기|모두|섞기|시작|그만|닫기|열기|복사|되돌리기|제출|◀|▶|←|→|↺|⟲)/;
const isAction = (t: string) => t.length <= 16 && ACTION_TEXT.test(t);
const SELECTED = /(^|\s)(active|sel|selected|on|picked|chosen|cur|checked)(\s|$)/;
const MAX = 3500;

type Mode = 'send' | 'sig';
interface Opt { mode: Mode; graded: boolean }

function hidden(el: Element): boolean {
  if ((el as HTMLElement).hidden) return true;
  const cs = getComputedStyle(el);
  return cs.display === 'none' || cs.visibility === 'hidden' || (el.getClientRects().length === 0 && cs.display !== 'contents' && el.tagName !== 'OPTION');
}
const isBlock = (el: Element) => {
  const d = getComputedStyle(el).display;
  return d === 'block' || d === 'flex' || d === 'grid' || d === 'list-item' || d === 'table' || d === 'table-row' || d === 'flow-root' || d === 'table-caption' || d.startsWith('table-row');
};
/** 입력 칸 · 그 칸을 감싼 칸(표의 td 등)에 붙은 맞음 · 틀림 표시 */
function markOf(el: Element): string {
  for (let e: Element | null = el, i = 0; e && i < 3; e = e.parentElement, i++) {
    const c = e.classList;
    if (c.contains('ok') || c.contains('mm-ok')) return ' ✅';
    if (c.contains('ng') || c.contains('mm-ng') || c.contains('bad')) return ' ❌';
  }
  return '';
}
const clean = (s: string) => s.replace(/[ \t ]+/g, ' ');

function frameText(f: HTMLIFrameElement): string {
  try {
    const d = f.contentDocument;
    if (d?.body) return (d.body.innerText || d.body.textContent || '').trim();
  } catch { /* 다른 출처 */ }
  const src = f.getAttribute('srcdoc');
  if (src) {
    try { const d = new DOMParser().parseFromString(src, 'text/html'); d.querySelectorAll('script, style').forEach((x) => x.remove()); return (d.body?.textContent ?? '').trim(); } catch { /* 무시 */ }
  }
  return '';
}

function walk(node: Node, o: Opt, out: string[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const p = node.parentElement, pre = p && /^pre/.test(getComputedStyle(p).whiteSpace);
    const t = node.textContent ?? '';
    out.push(pre ? t : clean(t.replace(/\s*\n\s*/g, ' ')));
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element, tag = el.tagName.toUpperCase();
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEMPLATE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'CANVAS' || tag === 'IMG') return;
  if (el.matches(NOISE_SEL) || el.getAttribute('aria-hidden') === 'true' || hidden(el)) return;
  if ((o.mode === 'sig' || !o.graded) && el.matches(ANSWER_SEL)) return;
  if (el.matches(TERM_SEL)) {
    if (o.mode === 'sig') return;
    const rows = el.querySelector('.xterm-rows') as HTMLElement | null;
    const lines = (rows?.innerText ?? '').split('\n').map((x) => x.replace(/\s+$/, '')).filter(Boolean).slice(-15);
    if (lines.length) out.push('\n[터미널 마지막 화면]\n' + lines.join('\n') + '\n');
    return;
  }
  if (tag === 'INPUT') {
    const i = el as HTMLInputElement, ty = i.type;
    if (ty === 'hidden' || ty === 'file' || ty === 'range' || ty === 'color') return;
    if (ty === 'button' || ty === 'submit' || ty === 'reset') return button(el, i.value, o, out);
    if (ty === 'checkbox' || ty === 'radio') { out.push(o.mode === 'sig' ? ' ' : i.checked ? ' [✓] ' : ' [ ] '); return; }
    out.push(o.mode === 'sig' ? ' ［］ ' : ` ［${i.value.trim() || '빈칸'}］${o.graded ? markOf(el) : ''} `);
    return;
  }
  if (tag === 'TEXTAREA') {
    if (el.classList.contains('xterm-helper-textarea')) return;
    const v = (el as HTMLTextAreaElement).value.replace(/\s+$/, '');
    out.push(o.mode === 'sig' ? ' ［］ ' : v.includes('\n') ? `\n［\n${v}\n］${o.graded ? markOf(el) : ''}\n` : ` ［${v.trim() || '빈칸'}］${o.graded ? markOf(el) : ''} `);
    return;
  }
  if (tag === 'SELECT') {
    const s = el as HTMLSelectElement, opt = s.selectedOptions[0];
    const v = s.value === '' || !opt ? '빈칸' : (opt.textContent ?? '').trim() || s.value;
    out.push(o.mode === 'sig' ? ' ［］ ' : ` ［${v}］${o.graded ? markOf(el) : ''} `);
    return;
  }
  if (tag === 'BUTTON') return button(el, (el as HTMLElement).innerText || el.textContent || '', o, out);
  if (tag === 'IFRAME') {
    if (o.mode === 'sig') return;
    const t = frameText(el as HTMLIFrameElement).replace(/\n\s*\n+/g, '\n').slice(0, 400);
    if (t) out.push(`\n[미리보기 화면]\n${t}\n`);
    return;
  }
  if (tag === 'BR') { out.push('\n'); return; }
  const block = isBlock(el), cell = /^table-cell$/.test(getComputedStyle(el).display);
  if (block) out.push('\n');
  if (o.mode === 'send' && o.graded && /\b(ok|ng|mm-ok|mm-ng)\b/.test(el.className && typeof el.className === 'string' ? el.className : '') && !el.querySelector('input, select, textarea')) {
    // 칸 자체에 맞음 · 틀림이 붙은 경우(표 칸 · 고른 보기)
    out.push(el.classList.contains('ok') || el.classList.contains('mm-ok') ? '✅ ' : '❌ ');
  }
  for (const c of el.childNodes) walk(c, o, out);
  if (cell) out.push(' | ');
  if (block) out.push('\n');
}

function button(el: Element, label: string, o: Opt, out: string[]): void {
  const t = clean(label.replace(/\s*\n\s*/g, ' ')).trim();
  if (!t || el.closest('.pr-actions')) return;
  const cls = typeof el.className === 'string' ? el.className : '';
  const sel = SELECTED.test(cls) || ['true', 'mixed'].includes(el.getAttribute('aria-pressed') ?? '') || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-checked') === 'true';
  const seg = !!el.closest('.pr-seg, [role="tablist"]');
  if (seg) { if (sel) out.push(` 〔${t}〕 `); return; }          // 모드 탭: 고른 것만
  if (isAction(t.replace(/^[^\p{L}\p{N}]+/u, '')) && !sel) return;
  if (o.mode === 'sig') { out.push(` 〔${t}〕 `); return; }
  out.push(sel ? ` 〔고름: ${t}${o.graded ? markOf(el) : ''}〕 ` : ` 〔${t}〕 `);
}

function finish(parts: string[]): string {
  return parts.join('').split('\n').map((l) => l.replace(/[ \t]+/g, ' ').replace(/( \| )+$/, '').replace(/^ \| /, '').trim())
    .filter((l) => l !== '').join('\n').trim();
}

/** 화면에 채점 표시나 풀이가 보이는가 */
export function isGraded(root: Element): boolean {
  for (const el of root.querySelectorAll(GRADED_SEL)) if (!hiddenUp(el, root)) return true;
  for (const el of root.querySelectorAll('.pr-result')) if (!hiddenUp(el, root) && GRADED_TEXT.test(el.textContent ?? '')) return true;
  return false;
}
function hiddenUp(el: Element, root: Element): boolean {
  for (let e: Element | null = el; e && e !== root; e = e.parentElement) if (hidden(e)) return true;
  return false;
}

/** 길면 앞(문제)과 뒤(내 답 · 결과)를 남기고 가운데를 줄인다 */
export function clip(s: string, max = MAX): string {
  if (s.length <= max) return s;
  const head = Math.floor(max * 0.55), tail = max - head - 12;
  return s.slice(0, head).replace(/\S*$/, '') + '\n…(중략)…\n' + s.slice(s.length - tail).replace(/^\S*/, '');
}

/** 지문에서 뺄 줄: 채점 글 · 점수(띄어 쓴 '0 / 1'. CIDR 같은 1.2.3.0/24 는 남긴다) · 시계 */
const SIG_DROP = /정답|오답|풀이|해설|채점|맞힘|맞힌|시도한|푼 문제|지금까지|끝자리|^(\s*〔[^〕]*〕)+\s*$|\d+ \/ \d+|\d+분\s*\d+초|\d+:\d\d/;
/** 체크 상자 · 맞음 틀림 글자는 채점 · 고른 상태라 지문에서 뺀다 (제목 앞에 ✅ · ❌ 를 붙이는 메뉴가 있다) */
const sigLine = (l: string) => l.replace(/[☐☑☒✓✔✅❌❓⭕]/gu, '').replace(/\s+/g, ' ').trim();

/** 같은 문제인가(a = 앞 화면, b = 지금 화면): 채점하면 줄이 늘거나(결과 · 해설) 줄기만(가려진 칸) 하고,
 *  다음 문제로 가면 바뀐 줄이 양쪽에 비슷하게 생긴다. '아래에서 고르세요' 같은 숫자 없는 안내 몇 줄이 사라지고 코드 · 풀이가 크게 붙는 것도 채점으로 본다 */
export function sameProblem(a: string, b: string): boolean {
  if (a === b) return true;
  const A = new Set(a.split('\n')), B = new Set(b.split('\n'));
  const gone = [...A].filter((l) => !B.has(l)), added = [...B].filter((l) => !A.has(l)).length;
  // 숫자가 든 줄(문제의 값)이 사라졌으면 다른 문제
  return !gone.length || !added || (gone.length <= 4 && added >= 2 * gone.length && gone.every((l) => !/\d/.test(l)));
}

export function collectPractice(root: Element, max = MAX): PracticeSnapshot {
  const graded = isGraded(root);
  const a: string[] = [], b: string[] = [];
  walk(root, { mode: 'send', graded }, a);
  walk(root, { mode: 'sig', graded: false }, b);
  const sig = finish(b).split('\n').map(sigLine).filter((l) => l && !SIG_DROP.test(l)).join('\n');
  return { graded, text: clip(finish(a), max), sig };
}
