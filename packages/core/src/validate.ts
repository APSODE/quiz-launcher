// 파싱된 세트 검사 (tools/check.js 의 문제 세트 규칙 중 핵심). 업로드 검사와 서버 로더가 쓴다.
import { normalizeAnswer } from './parse.ts';
import { questionHash } from './itemId.ts';
import { hasStrayBacktick } from './codespan.ts';
import type { CheckMessage, ParsedSet } from './types.ts';
import { EXAMS, ESSAY_SUBJECTS, NUMERIC_ALPHAS, NUMERIC_CONFIDENCE_LEVELS, NUMERIC_ONLY_SUBJECTS, NUMERIC_TAIL_PROBS } from './types.ts';

export function validateParsedSet(set: ParsedSet, opts: { requireExam?: boolean } = {}): CheckMessage[] {
  const out: CheckMessage[] = [];
  const err = (where: string, message: string) => out.push({ level: 'error', where, message });
  const warn = (where: string, message: string) => out.push({ level: 'warn', where, message });

  if (opts.requireExam !== false) {
    if (!set.exam) err('META', 'exam 이 없습니다("중간고사" 또는 "기말고사").');
    else if (!EXAMS.includes(set.exam as never)) err('META', `exam 값이 잘못됐습니다: ${set.exam}`);
  }
  const seenQ = new Map<string, number>();
  const seenId = new Map<string, number>();
  let oxTrue = 0, oxAll = 0;
  const numericOnly = NUMERIC_ONLY_SUBJECTS.includes(set.group.normalize('NFC'));
  set.questions.forEach((q, i) => {
    const w = `${i + 1}번`;
    if (numericOnly && q.type !== 'numeric') err(w, `${set.group.normalize('NFC')}은(는) 계산형(type "numeric") 문항만 낼 수 있습니다.`);
    if (typeof q.question !== 'string' || !q.question.trim()) err(w, 'question 이 비어 있습니다.');
    if (q.answer === 'true' || q.answer === 'false') err(w, 'OX 정답이 문자열입니다(따옴표 없이 true/false).');
    if (!q.explanation && q.type !== 'essay') warn(w, 'explanation 이 없습니다.');
    if ((q.type === 'short' || q.type === 'choice') && !String(q.hint ?? '').trim()) warn(w, 'hint 가 없습니다(단답 · 객관식은 힌트 한 줄).');
    {
      const fields: [string, unknown][] = [['question', q.question], ['explanation', q.explanation], ['hint', q.hint], ...(q.choices || []).map((c, k) => [`보기 ${k + 1}`, c] as [string, unknown])];
      const bad = fields.filter(([, v]) => typeof v === 'string' && hasStrayBacktick(v)).map(([k]) => k);
      if (bad.length) warn(w, `짝이 안 맞는 백틱(\`)이 있습니다: ${bad.join(', ')} — 백틱이 들어간 코드는 \`\` a\`b \`\` 처럼 백틱 2개로 감쌉니다.`);
    }
    if (q.type === 'ox') { oxAll++; if (q.answer === true) oxTrue++; }
    if (q.type === 'choice') {
      const ch = q.choices || [];
      // tools/check.js 와 같은 규칙 (승인 커밋의 훅에서 막히지 않도록 업로드 단계에서 먼저 거른다)
      if (ch.length < 2) err(w, '보기가 2개 미만입니다.');
      if (ch.some((c) => typeof c !== 'string' || !c.trim())) err(w, '빈 보기 또는 문자열이 아닌 보기가 있습니다.');
      if (q.answerIndex == null || q.answerIndex < 0 || q.answerIndex >= ch.length) err(w, '객관식 정답 번호가 보기 범위를 벗어났거나 보기와 일치하지 않습니다.');
      const norm = ch.map((c) => normalizeAnswer(c));
      if (new Set(norm).size !== norm.length) err(w, '같은 보기가 두 번 있습니다.');
      // 번호 = ①~⑩, 또는 숫자 + '.' · ')' 뒤에 공백/끝 (IP 주소 '200.20.1.0' · 소수 '1.5배' 는 번호가 아님)
      if (ch.some((c) => /^\s*([①-⑩]|\d+[.)](\s|$))/.test(String(c)))) err(w, '보기 앞에 번호를 붙이지 않습니다.');
    }
    if (q.type === 'essay') validateEssay(q, w, err, warn, set.group);
    if (q.type === 'numeric') validateNumeric(q, w, err, warn);
    else if (q.tables != null) err(w, 'tables(분포표 값)는 계산형(type "numeric") 문항에만 씁니다.');
    if (q.type === 'short') {
      if (!q.answers || !q.answers.length || q.answers.every((a) => !String(a).trim())) err(w, '단답 정답(answers)이 비어 있습니다.');
    }
    const h = questionHash(q.question);
    if (seenQ.has(h)) err(w, `${seenQ.get(h)}번과 같은 문제입니다.`); else seenQ.set(h, i + 1);
    if (q.id) { if (seenId.has(q.id)) err(w, `id 가 ${seenId.get(q.id)}번과 같습니다.`); else seenId.set(q.id, i + 1); }
  });
  if (oxAll >= 10) {
    const r = oxTrue / oxAll;
    if (r < 0.3 || r > 0.7) warn('OX', `정답이 한쪽으로 치우쳤습니다(true ${oxTrue}/${oxAll}).`);
  }
  set.terms.forEach((t, i) => {
    const w = `용어 ${i + 1}번`;
    if (!Array.isArray(t.terms) || !t.terms.length) err(w, 'terms 가 비어 있습니다.');
    else if (t.terms.some((x) => String(x).replace(/\s/g, '').length < 2)) warn(w, '한 글자 표기는 넣지 않습니다.');
    if (!t.desc) warn(w, 'desc 가 없습니다(단어 암기 테스트에 쓰이지 않음).');
  });
  return out;
}

/** 서술형: 모범답안 · 기준표(요소 id 중복 없음 · 기준 문장 · 양의 정수 점수) · 과목 제한 · 다른 유형 필드 섞임 */
function validateEssay(q: ParsedSet['questions'][number], w: string, err: (w: string, m: string) => void, warn: (w: string, m: string) => void, subject: string): void {
  if (!ESSAY_SUBJECTS.includes(subject.normalize('NFC'))) err(w, `서술형은 ${ESSAY_SUBJECTS.join(' · ')}에만 낼 수 있습니다.`);
  if (typeof q.modelAnswer !== 'string' || !q.modelAnswer.trim()) err(w, '서술형 모범답안(modelAnswer)이 비어 있습니다.');
  if (q.answer != null || q.choices != null) err(w, '서술형(rubric)에는 answer · choices 를 쓰지 않습니다.');
  const ids = new Set<string>();
  let total = 0;
  (q.rubric || []).forEach((r, k) => {
    const at = `${w} 기준 ${k + 1}`;
    if (!r || typeof r !== 'object') { err(at, '기준 요소는 객체여야 합니다.'); return; }
    if (typeof r.id !== 'string' || !r.id.trim()) err(at, 'id 가 비어 있습니다(예: "R1").');
    else if (ids.has(r.id)) err(at, `id 가 겹칩니다: ${r.id}`); else ids.add(r.id);
    if (typeof r.criterion !== 'string' || !r.criterion.trim()) err(at, 'criterion(무엇이 있어야 맞음인지)이 비어 있습니다.');
    if (!Number.isInteger(r.points) || r.points < 1) err(at, 'points 는 1 이상의 정수여야 합니다.');
    else total += r.points;
    for (const f of ['accept', 'reject'] as const)
      if (r[f] != null && (!Array.isArray(r[f]) || r[f]!.some((x) => typeof x !== 'string' || !x.trim()))) err(at, `${f} 는 비어 있지 않은 문자열 배열이어야 합니다.`);
  });
  if ((q.rubric || []).length > 8) err(w, '기준 요소는 8개까지입니다.');
  if (total && total !== 10) warn(w, `기준표 점수 합이 ${total}점입니다(보통 10점).`);
  if (q.gradingNotes != null && typeof q.gradingNotes !== 'string') err(w, 'gradingNotes 는 문자열이어야 합니다.');
}

/** 계산형: hint 필수 · 칸(fields) 모양 · 다른 유형 필드 섞임 · 본문의 신뢰수준 · 유의수준 */
function validateNumeric(q: ParsedSet['questions'][number], w: string, err: (w: string, m: string) => void, warn: (w: string, m: string) => void): void {
  if (!String(q.hint ?? '').trim()) err(w, 'hint 가 없습니다(계산형은 힌트 필수 — 쓸 공식이나 첫 단계 한 줄).');
  if (q.answer != null || q.answers != null || q.choices != null || q.rubric != null) err(w, '계산형에는 answer · answers · choices · rubric 을 쓰지 않습니다(정답은 fields 안에).');
  const fs: unknown = q.fields;
  if (!Array.isArray(fs) || !fs.length) { err(w, '계산형 fields(입력 칸)가 비어 있습니다.'); }
  else {
    if (fs.length > 8) err(w, '입력 칸은 8개까지입니다.');
    const labels = new Set<string>();
    fs.forEach((f: unknown, k) => {
      const at = `${w} 칸 ${k + 1}`;
      if (!f || typeof f !== 'object' || Array.isArray(f)) { err(at, '칸은 객체여야 합니다.'); return; }
      const x = f as Record<string, unknown>;
      for (const key of Object.keys(x)) if (!['label', 'value', 'choices', 'answer'].includes(key)) err(at, `받지 않는 필드: ${key}`);
      if (typeof x.label !== 'string' || !x.label.trim()) err(at, 'label(칸 이름, 예: "하한")이 비어 있습니다.');
      else if (labels.has(x.label.trim())) err(at, `칸 이름이 겹칩니다: ${x.label}`); else labels.add(x.label.trim());
      if ('choices' in x) {
        if ('value' in x) err(at, '한 칸에 value 와 choices 를 같이 쓰지 않습니다(숫자 칸 또는 선택 칸 하나만).');
        const ch = x.choices;
        if (!Array.isArray(ch) || ch.length < 2 || ch.some((c) => typeof c !== 'string' || !c.trim())) err(at, '선택 칸 choices 는 비어 있지 않은 문자열 2개 이상이어야 합니다.');
        else {
          if (new Set(ch.map((c) => normalizeAnswer(c))).size !== ch.length) err(at, '선택 칸에 같은 보기가 두 번 있습니다.');
          if (typeof x.answer !== 'string' || !ch.includes(x.answer)) err(at, `선택 칸 answer 가 choices 안에 없습니다: ${JSON.stringify(x.answer)}`);
        }
      } else {
        if ('answer' in x) err(at, '숫자 칸 정답은 answer 가 아니라 value(수)로 씁니다.');
        if (typeof x.value !== 'number' || !Number.isFinite(x.value)) err(at, `숫자 칸 value 는 유한한 수여야 합니다(따옴표 없이): ${JSON.stringify(x.value)}`);
      }
    });
  }
  const tables: unknown = q.tables;
  const tableLabels: string[] = [];
  if (tables != null) {
    if (!Array.isArray(tables)) err(w, 'tables(분포표 값)는 배열이어야 합니다.');
    else {
      if (tables.length > 12) err(w, '분포표 값은 12개까지입니다.');
      tables.forEach((x: unknown, k) => {
        const at = `${w} 표 값 ${k + 1}`;
        if (!x || typeof x !== 'object' || Array.isArray(x)) { err(at, '표 값은 객체여야 합니다.'); return; }
        const o = x as Record<string, unknown>;
        for (const key of Object.keys(o)) if (!['label', 'value'].includes(key)) err(at, `받지 않는 필드: ${key}`);
        if (typeof o.label !== 'string' || !o.label.trim()) err(at, 'label(표 값 이름, 예: "t₀.₀₂₅(15)")이 비어 있습니다.');
        else tableLabels.push(o.label);
        if (typeof o.value !== 'number' || !Number.isFinite(o.value)) err(at, `표 값 value 는 유한한 수여야 합니다(따옴표 없이): ${JSON.stringify(o.value)}`);
      });
    }
  }
  for (const m of levelWarnings(String(q.question ?? ''))) warn(w, m);
  for (const label of tableLabels) for (const m of [...levelWarnings(label), ...tailWarnings(label)]) warn(w, `분포표 값 "${label}": ${m}`);
}

const SUB_DIGITS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '.': '.', '‚': '.' };
/** 분포표 값 이름(z₀.₀₂₅ · t_{0.05}(10) · χ²0.975(9) · F0.05(3,10))의 꼬리 확률이 90 · 95 · 99% 에서 나오는 값이 아니면 경고 문장 */
export function tailWarnings(label: string): string[] {
  const t = label.normalize('NFC').replace(/[₀-₉]/g, (c) => SUB_DIGITS[c]);
  const m = /^\s*(z|t|χ\s*²|χ\s*\^?\s*2|chi\s*\^?\s*2|F)\s*(?:_\s*\{?|\(\s*)?\s*(0?\.\d+)/i.exec(t);
  if (!m) return [];
  const p = +m[2];
  return NUMERIC_TAIL_PROBS.some((x) => near(x, p)) ? [] : [`꼬리 확률 ${m[2]} 는 90 · 95 · 99% 에서 나오지 않습니다(0.10 · 0.05 · 0.025 · 0.01 · 0.005 와 그 여확률만).`];
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** 문제 본문의 신뢰수준 · 유의수준이 90 · 95 · 99%(α 0.10 · 0.05 · 0.01) 밖이면 경고 문장 */
export function levelWarnings(text: string): string[] {
  const t = text.normalize('NFC');
  const out = new Set<string>();
  // v = 퍼센트(신뢰수준) · 비율(유의수준)로 맞춘 값, shown = 본문에 적힌 그대로
  const conf = (v: number, shown: string) => { if (!NUMERIC_CONFIDENCE_LEVELS.some((x) => near(x, v))) out.add(`신뢰수준 ${shown} 는 쓰지 않습니다(90 · 95 · 99% 만).`); };
  const alpha = (v: number, shown: string) => { if (!NUMERIC_ALPHAS.some((x) => near(x, v))) out.add(`유의수준 ${shown} 는 쓰지 않습니다(α = 0.10 · 0.05 · 0.01, 곧 10 · 5 · 1% 만).`); };
  const num = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
  // 신뢰수준 95% · 신뢰수준 0.95 (% 없이 1 이하면 비율)
  for (const m of t.matchAll(new RegExp(String.raw`신뢰\s*(?:수준|계수|도)\s*(?:은|는|이|가|을|를|:|=)?\s*${num}\s*(%)?`, 'g'))) {
    const v = +m[1], pct = !!m[2] || v > 1;
    conf(pct ? v : v * 100, m[1] + (m[2] ? '%' : ''));
  }
  for (const m of t.matchAll(new RegExp(String.raw`${num}\s*%\s*(?:의\s*)?신뢰`, 'g'))) conf(+m[1], m[1] + '%');
  // 유의수준 5% · 유의수준 0.05 · 유의수준 α = 0.05 (% 없이 1 이상이면 퍼센트) · 5% 유의 · α = 0.05 (1 − α = 0.95 는 빼고)
  for (const m of t.matchAll(new RegExp(String.raw`유의\s*수준\s*(?:은|는|이|가|을|를|:|=)?\s*(?:[αa]\s*=\s*)?${num}\s*(%)?`, 'g'))) {
    const v = +m[1], pct = !!m[2] || v >= 1;
    alpha(pct ? v / 100 : v, m[1] + (m[2] ? '%' : ''));
  }
  for (const m of t.matchAll(new RegExp(String.raw`${num}\s*%\s*(?:의\s*)?유의`, 'g'))) alpha(+m[1] / 100, m[1] + '%');
  for (const m of t.matchAll(new RegExp(String.raw`(?<![-−]\s*)(?:α|알파)\s*=\s*${num}`, 'g'))) alpha(+m[1], m[1]);
  return [...out];
}

/** 콘텐츠 경로 해석: <과목>/<분류>/...  */
export function pathInfo(path: string): { subject: string; kind: string } | null {
  const p = path.normalize('NFC').split('/');
  if (p.length < 3) return null;
  return { subject: p[0], kind: p[1] };
}
