// 업로드 JSON 검사 · JSX 변환 (설계 8장)
import { parseJSX, type Evaluate } from './parse.ts';
import { validateParsedSet } from './validate.ts';
import { newFixedId, questionHash } from './itemId.ts';
import { similarFinder, type SimilarCorpus, type SimilarHit, type SimilarQuery } from './similar.ts';
import { scopeIssues } from './scope.ts';
import { CONCEPT_DIFFICULTY_MIX, DEFAULT_DIFFICULTY_MIX, difficultyMixGap } from './difficulty.ts';
import type { Catalog, CheckMessage, WritingRules, Difficulty, Exam, FileCheckResult, Kind, ParsedSet, Question, ReplaceDiff, ReplaceTarget, UploadJson } from './types.ts';
import { DIFFICULTIES, EXAMS, KINDS } from './types.ts';

const META_KEYS = new Set(['subject', 'exam', 'kind', 'title', 'unit', 'topic', 'grade', 'semester', 'scopeRev', 'rulesRev', 'replaces']);
const Q_KEYS = new Set(['id', 'category', 'question', 'answer', 'choices', 'answers', 'displayAnswer', 'hint', 'explanation', 'source', 'difficulty',
  'modelAnswer', 'rubric', 'gradingNotes',   // 서술형
  'type', 'fields', 'tables']);               // 계산형 (type 은 "numeric" 만, tables = 분포표 값)
/** 난이도 비율 경고: 난이도를 적은 문항이 이만큼 이상일 때, 목표 비율과 이만큼(%p) 넘게 다르면 */
export const MIX_WARN_MIN = 10, MIX_WARN_GAP = 15;
const T_KEYS = new Set(['terms', 'group', 'desc']);

export interface ExistingQuestion { subject: string; path: string; question: string }
export interface CheckUploadContext {
  catalog: Catalog;
  existing: ExistingQuestion[];       // 같은 과목 비교용 (기존 콘텐츠)
  dupThreshold?: number;              // 기본 0.8
  evaluate?: Evaluate;
  rules?: WritingRules | null;         // 전역 출제 규칙 (rulesRev 가 낮으면 경고)
  /** 교체 업로드 대상 찾기(경로 → 기존 세트). 없으면 교체 업로드는 오류 */
  replaceTarget?: (path: string) => ReplaceTarget | null;
  /** 올리는 사람. 주면 교체 권한(원래 올린 사람 · 관리자)을 본다. 승인 때 다시 검사에서는 생략 */
  user?: { username: string; admin: boolean };
}

/**
 * 교체 업로드 문항의 id 정하기. 결과: 문자열 = 그 id 유지 · null = id 없이(원본도 id 없음 → 질문 글 해시 ID 유지) · undefined = 새 고정 id.
 * id 를 적은 문항은 그 id. 안 적은 문항은 질문 글이 똑같은 원본 문항이 있으면 그 문항의 ID 를 이어 간다(풀이 기록 유지).
 */
export function resolveReplaceIds(questions: { id?: unknown; question?: unknown }[], target: ReplaceTarget): (string | null | undefined)[] {
  const used = new Set<string>();
  const out: (string | null | undefined)[] = questions.map((q) => {
    if (typeof q.id === 'string' && q.id) { used.add('id:' + q.id); return q.id; }
    return undefined;
  });
  // 같은 세트에 질문 글이 같은 문항이 여럿이면(서버가 #해시~2 로 구분) 원본 순서대로 하나씩 짝짓는다
  const byHash = new Map<string, { o: Question; j: number }[]>();
  target.questions.forEach((o, j) => { const h = questionHash(o.question); byHash.set(h, [...(byHash.get(h) ?? []), { o, j }]); });
  questions.forEach((q, i) => {
    if (typeof q.id === 'string' && q.id) return;
    for (const { o, j } of byHash.get(questionHash(q.question)) ?? []) {
      const key = o.id ? 'id:' + o.id : 'n:' + j;
      if (used.has(key)) continue;
      used.add(key);
      out[i] = o.id ? o.id : null;
      return;
    }
  });
  return out;
}

const sigOf = (q: Question) => JSON.stringify([q.type, q.question, q.category, q.answer, q.answerIndex, q.choices, q.answers, q.displayAnswer, q.explanation, q.hint, q.source, q.difficulty, q.modelAnswer, q.rubric, q.gradingNotes, q.fields, q.tables]);

/** 원본 세트와 업로드 문항 비교 (parsed = 업로드를 파싱한 문항, ids = resolveReplaceIds) */
export function replaceDiff(target: ReplaceTarget, parsed: Question[], ids: (string | null | undefined)[]): ReplaceDiff {
  const d: ReplaceDiff = { path: target.path, kept: 0, changed: 0, added: 0, removed: 0, changes: [] };
  const matched = new Set<number>();
  parsed.forEach((q, i) => {
    const r = ids[i];
    const oi = r === undefined ? -1
      : target.questions.findIndex((o, j) => !matched.has(j) && (r === null ? !o.id && questionHash(o.question) === questionHash(q.question) : o.id === r));
    if (oi < 0) { d.added++; d.changes.push({ kind: 'added', no: i + 1, after: q.question }); return; }
    matched.add(oi);
    const o = target.questions[oi];
    if (sigOf(o) === sigOf(q)) d.kept++;
    else { d.changed++; d.changes.push({ kind: 'changed', no: i + 1, before: o.question, after: q.question }); }
  });
  target.questions.forEach((o, j) => { if (!matched.has(j)) { d.removed++; d.changes.push({ kind: 'removed', no: j + 1, before: o.question }); } });
  return d;
}

/** 스키마 검사. 통과하면 data 를 돌려준다 */
export function checkUploadSchema(raw: unknown, catalog: Catalog): { data: UploadJson | null; messages: CheckMessage[]; newSubject: { grade: number; semester: 1 | 2 } | null } {
  const messages: CheckMessage[] = [];
  const err = (where: string, message: string) => messages.push({ level: 'error', where, message });
  let newSubject: { grade: number; semester: 1 | 2 } | null = null;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { err('파일', '최상위는 객체여야 합니다.'); return { data: null, messages, newSubject }; }
  const o = raw as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!['meta', 'questions', 'terms'].includes(k)) err('파일', `모르는 필드: ${k}`);
  const m = o.meta as Record<string, unknown> | undefined;
  if (!m || typeof m !== 'object') { err('meta', 'meta 가 없습니다.'); return { data: null, messages, newSubject }; }
  for (const k of Object.keys(m)) if (!META_KEYS.has(k)) err('meta', `받지 않는 필드: ${k}`);
  const str = (k: string, req: boolean) => {
    const v = m[k];
    if (v == null) { if (req) err('meta', `${k} 가 필요합니다.`); return; }
    if (typeof v !== 'string' || !v.trim()) err('meta', `${k} 는 비어 있지 않은 문자열이어야 합니다.`);
  };
  str('subject', true); str('title', true); str('unit', false); str('topic', false);
  if (!EXAMS.includes(m.exam as never)) err('meta', 'exam 은 "중간고사" 또는 "기말고사"');
  if (!KINDS.includes(m.kind as never)) err('meta', 'kind 는 개념익히기 · 일반문제 · 모의고사 · 기출 · 단어집 중 하나');
  if (m.scopeRev != null && (!Number.isInteger(m.scopeRev) || (m.scopeRev as number) < 1)) err('meta', 'scopeRev 는 1 이상의 정수(범위 rev)여야 합니다.');
  if (m.rulesRev != null && (!Number.isInteger(m.rulesRev) || (m.rulesRev as number) < 1)) err('meta', 'rulesRev 는 1 이상의 정수(출제 규칙 rev)여야 합니다.');
  if (m.replaces != null && (typeof m.replaces !== 'string' || !/^[^/\\]+\/[^/\\]+\/[^/\\]+\.jsx$/.test(m.replaces) || m.replaces.includes('..') || m.replaces.startsWith('.')))
    err('meta', 'replaces 는 바꿀 세트 경로(<과목>/<종류>/<파일>.jsx)여야 합니다.');
  if (typeof m.subject === 'string' && /[\/\\]|^\.|\.\./.test(m.subject)) err('meta', 'subject 에 / \\ . 로 시작하는 이름은 쓸 수 없습니다.');
  if (typeof m.subject === 'string') {
    const subj = m.subject.normalize('NFC').trim();
    const entry = catalog.find((c) => c.subject === subj);
    if (entry) {
      if (m.grade != null && m.grade !== entry.grade) err('meta', `grade 가 과목목록(${entry.grade}학년)과 다릅니다.`);
      if (m.semester != null && m.semester !== entry.semester) err('meta', `semester 가 과목목록(${entry.semester}학기)과 다릅니다.`);
    } else {
      if (!Number.isInteger(m.grade) || (m.grade as number) < 1) err('meta', '새 과목이면 grade(학년, 1 이상 정수)가 필요합니다.');
      if (m.semester !== 1 && m.semester !== 2) err('meta', '새 과목이면 semester(1 또는 2)가 필요합니다.');
      if (Number.isInteger(m.grade) && (m.semester === 1 || m.semester === 2)) newSubject = { grade: m.grade as number, semester: m.semester };
    }
  }
  const qs = o.questions, ts = o.terms;
  if (qs != null && !Array.isArray(qs)) err('questions', '배열이어야 합니다.');
  if (ts != null && !Array.isArray(ts)) err('terms', '배열이어야 합니다.');
  const qa = Array.isArray(qs) ? qs : [], ta = Array.isArray(ts) ? ts : [];
  if (!qa.length && !ta.length) err('파일', 'questions 와 terms 가 모두 비어 있습니다.');
  if (m.kind === '단어집' && !ta.length) err('terms', '단어집은 terms 가 필요합니다.');
  if (m.kind === '개념익히기' && m.unit == null) messages.push({ level: 'warn', where: 'meta', message: '개념익히기 세트는 장별로 묶여 보입니다. unit(예: "7장")을 적어 주세요.' });
  if (m.kind === '일반문제' && m.unit == null) messages.push({ level: 'warn', where: 'meta', message: '일반문제 세트에 unit 이 없으면 화면에서 "기타" 로 묶입니다. unit(예: "7장")을 적어 주세요.' });
  qa.forEach((q, i) => {
    if (!q || typeof q !== 'object') { err(`${i + 1}번`, '객체여야 합니다.'); return; }
    for (const k of Object.keys(q)) if (!Q_KEYS.has(k)) err(`${i + 1}번`, `받지 않는 필드: ${k}`);
    const x = q as Record<string, unknown>;
    if (x.difficulty != null && !DIFFICULTIES.includes(x.difficulty as Difficulty)) err(`${i + 1}번`, `difficulty 는 "기초" · "표준" · "심화" 중 하나여야 합니다: ${JSON.stringify(x.difficulty)}`);
    if (x.source != null && (typeof x.source !== 'string' || !x.source.trim())) err(`${i + 1}번`, 'source 는 비어 있지 않은 문자열이어야 합니다.');
    if (x.type != null && x.type !== 'numeric') err(`${i + 1}번`, `type 은 계산형("numeric")에만 씁니다(다른 유형은 모양으로 판별): ${JSON.stringify(x.type)}`);
    if (x.fields != null && x.type !== 'numeric') err(`${i + 1}번`, 'fields 는 계산형(type "numeric") 문항에만 씁니다.');
    if (x.id != null) {
      if (m.replaces == null) err(`${i + 1}번`, 'id 는 교체 업로드(meta.replaces)에서만 쓸 수 있습니다.');
      else if (typeof x.id !== 'string' || !x.id.trim()) err(`${i + 1}번`, 'id 는 비어 있지 않은 문자열이어야 합니다.');
    }
  });
  ta.forEach((t, i) => {
    if (!t || typeof t !== 'object') { err(`용어 ${i + 1}번`, '객체여야 합니다.'); return; }
    for (const k of Object.keys(t)) if (!T_KEYS.has(k)) err(`용어 ${i + 1}번`, `받지 않는 필드: ${k}`);
  });
  if (JSON.stringify(raw).includes('registerPractice(')) err('파일', '"registerPractice(" 글자는 쓸 수 없습니다.');
  return { data: messages.some((x) => x.level === 'error') ? null : (raw as UploadJson), messages, newSubject };
}

export interface JsxOptions {
  uploaderUsername: string; uploaderNickname: string; date: string; assignIds?: boolean; now?: number;
  /** 교체 업로드: 원본 세트(문항 id 를 이어 가고, META.uploader 는 원래 올린 사람으로) */
  replaceTarget?: ReplaceTarget | null;
}

/** JSON → JSX 원문. 문항마다 고정 id 를 붙인다(교체 업로드면 원본 id 를 이어 간다) */
export function uploadToJsx(data: UploadJson, o: JsxOptions): string {
  const m = data.meta;
  const meta: Record<string, unknown> = { group: m.subject.normalize('NFC').trim(), exam: m.exam };
  if (m.unit) meta.unit = m.unit;
  meta.title = m.title;
  if (m.topic) meta.topic = m.topic;
  if (m.scopeRev != null) meta.scopeRev = m.scopeRev;
  const rt = o.replaceTarget ?? null;
  meta.uploader = rt?.uploader || o.uploaderUsername;
  let t = o.now ?? Date.now();
  const who = `${o.uploaderNickname.replace(/[\r\n]/g, ' ')}(${o.uploaderUsername}) · ${o.date}`;
  const lines = [rt ? `// 교체 업로드: ${who}` : `// 업로드: ${who}`, `const META = ${JSON.stringify(meta)};`, ''];
  if (data.questions?.length) {
    const ids = rt ? resolveReplaceIds(data.questions, rt) : null;
    lines.push('const QUESTIONS = [');
    data.questions.forEach((q, i) => {
      const { id: _id, ...rest } = q;
      let out: Record<string, unknown>;
      if (o.assignIds === false) out = q;
      else if (ids && ids[i] !== undefined) out = ids[i] === null ? rest : { id: ids[i], ...rest };
      else out = { id: newFixedId(t++), ...rest };
      lines.push('  ' + JSON.stringify(out) + ',');
    });
    lines.push('];', '');
  }
  if (data.terms?.length) {
    lines.push('const TERMS = [');
    for (const x of data.terms) lines.push('  ' + JSON.stringify(x) + ',');
    lines.push('];', '');
  }
  return lines.join('\n');
}

/** 저장 경로 후보: <과목>/<kind>/<과목>_<제목>.jsx (중복이면 _2, _3 …) */
export function uploadTargetPath(data: UploadJson, exists: (p: string) => boolean): string {
  const subj = data.meta.subject.normalize('NFC').trim();
  const title = data.meta.title.normalize('NFC').trim().replace(/\s+/g, '_').replace(/[\\/:*?"<>|#%\u0000-\u001f]/g, '').slice(0, 80) || '세트';
  const base = `${subj}/${data.meta.kind as Kind}/${subj}_${title}`;
  let p = base + '.jsx', n = 2;
  while (exists(p)) p = `${base}_${n++}.jsx`;
  return p;
}

export type UploadBatch = { name: string; data: UploadJson }[];
export type CheckedUpload = FileCheckResult & { data: UploadJson | null; parsed: ParsedSet | null };

/** 비슷한 문제 비교 대상. subjects 를 주면 그 과목의 기존 문항만 담는다(결과는 같음) */
export function similarCorpus(existing: ExistingQuestion[], batch: UploadBatch, subjects?: Set<string>): SimilarCorpus {
  return {
    existing: subjects ? existing.filter((e) => subjects.has(e.subject)) : existing,
    batch: batch.map((o) => ({
      name: o.name, subject: o.data.meta.subject.normalize('NFC').trim(),
      questions: (Array.isArray(o.data.questions) ? o.data.questions : []).map((x) => String((x as { question?: unknown } | null)?.question ?? '')),
    })),
  };
}

/** 파일 하나 전체 검사 (스키마 → JSX 변환 → 파서로 다시 읽기 → 세트 규칙 → 기존 · 같은 제출 내 비슷한 문제) */
export function checkUploadFile(name: string, raw: unknown, ctx: CheckUploadContext, batchOthers: UploadBatch = []): CheckedUpload {
  const steps = checkUploadSteps(name, raw, ctx, batchOthers);
  const r = steps.next();
  if (r.done) return r.value;
  const find = similarFinder(similarCorpus(ctx.existing, batchOthers));
  return steps.next(r.value.questions.map((_, i) => find(r.value as SimilarQuery, i))).value as CheckedUpload;
}

/**
 * 검사를 '비슷한 문제 비교' 앞뒤로 나눈 것. 비교 요청을 한 번 내놓고(문항마다 SimilarHit 하나씩 받음) 이어서 끝낸다.
 * 서버는 이 비교를 여러 코어에 맡긴다(apps/server/src/similarPool.ts).
 */
export function* checkUploadSteps(name: string, raw: unknown, ctx: CheckUploadContext, batchOthers: UploadBatch = []): Generator<SimilarQuery, CheckedUpload, SimilarHit[]> {
  const { data, messages, newSubject } = checkUploadSchema(raw, ctx.catalog);
  const res: CheckedUpload = { name, ok: false, messages, data, parsed: null, newSubject };
  if (!data) return res;
  res.subject = data.meta.subject.normalize('NFC').trim(); res.exam = data.meta.exam; res.kind = data.meta.kind; res.title = data.meta.title;
  let parsed: ParsedSet;
  try {
    const code = uploadToJsx(data, { uploaderUsername: 'x', uploaderNickname: 'x', date: '', assignIds: false });
    parsed = parseJSX(`${res.subject}/${data.meta.kind}/x.jsx`, code, { group: res.subject, evaluate: ctx.evaluate });
  } catch (e) {
    messages.push({ level: 'error', where: '파일', message: '변환 후 다시 읽기 실패: ' + (e as Error).message });
    return res;
  }
  res.parsed = parsed;
  res.questionCount = parsed.questions.length; res.termCount = parsed.terms.length;
  messages.push(...validateParsedSet(parsed));
  const rp = data.meta.replaces?.normalize('NFC');
  if (rp) {
    const err = (where: string, message: string) => messages.push({ level: 'error', where, message });
    const target = ctx.replaceTarget?.(rp) ?? null;
    if (!ctx.replaceTarget) err('meta', '이 검사에서는 교체 업로드(replaces)를 확인할 수 없습니다.');
    else if (!target) err('meta', `바꿀 세트가 없습니다: ${rp}`);
    else {
      if (target.subject !== res.subject) err('meta', `과목이 원본(${target.subject})과 다릅니다.`);
      if (target.kind !== data.meta.kind) err('meta', `kind 가 원본(${target.kind})과 다릅니다. 다른 종류로 옮기려면 새 세트로 올리세요.`);
      if (target.exam && target.exam !== data.meta.exam) err('meta', `exam 이 원본(${target.exam})과 다릅니다.`);
      if (ctx.user && !ctx.user.admin && target.uploader !== ctx.user.username) err('meta', '원래 올린 사람이나 관리자만 이 세트를 교체할 수 있습니다.');
      const have = new Set(target.questions.map((x) => x.id).filter(Boolean));
      const seen = new Set<string>();
      parsed.questions.forEach((q, i) => {
        if (!q.id) return;
        if (!have.has(q.id)) err(`${i + 1}번`, `원본 세트에 없는 id: ${q.id}`);
        else if (seen.has(q.id)) err(`${i + 1}번`, `id 가 겹칩니다: ${q.id}`);
        seen.add(q.id);
      });
      if (!messages.some((x) => x.level === 'error')) res.replace = replaceDiff(target, parsed.questions, resolveReplaceIds(parsed.questions, target));
    }
    if (batchOthers.some((o) => o.name !== name && o.data.meta.replaces?.normalize('NFC') === rp)) err('meta', `같이 올린 다른 파일도 ${rp} 를 교체합니다.`);
  }
  const hits = yield { name, subject: res.subject, questions: parsed.questions.map((q) => q.question), excludePath: rp, threshold: ctx.dupThreshold ?? 0.8 };
  hits.forEach(({ existing: e, batch }, i) => {
    if (e) messages.push({ level: 'warn', where: `${i + 1}번`, message: `기존 문제와 비슷합니다(${Math.round(e.score * 100)}%): ${e.path} — ${e.question.slice(0, 60)}` });
    if (batch != null) messages.push({ level: 'warn', where: `${i + 1}번`, message: `같이 올린 ${batch} 의 문제와 비슷합니다.` });
  });
  messages.push(...scopeAndDifficultyWarnings(data, parsed, ctx.catalog));
  const rr = data.meta.rulesRev;
  if (rr != null && ctx.rules && ctx.rules.rev > rr) messages.push({ level: 'warn', where: 'meta', message: `옛 출제 규칙(rev ${rr}) 기준 — 지금 rev ${ctx.rules.rev}. 바뀐 출제 규칙(내지 말 것)을 확인하세요.` });
  res.ok = !messages.some((x) => x.level === 'error');
  return res;
}

/** 범위 · 난이도 경고 (오류 아님): 출처 · 난이도 누락, scopeRev, 범위 밖 의심, 난이도 비율 */
function scopeAndDifficultyWarnings(data: UploadJson, parsed: ParsedSet, catalog: Catalog): CheckMessage[] {
  const out: CheckMessage[] = [];
  const warn = (where: string, message: string) => out.push({ level: 'warn', where, message });
  const qs = parsed.questions;
  if (qs.length) {
    const noDiff = qs.filter((q) => !q.difficulty).length, noSrc = qs.filter((q) => !q.source).length;
    if (noDiff) warn('파일', `difficulty 가 없는 문항 ${noDiff}개 / ${qs.length}개 ("기초" · "표준" · "심화" 중 하나를 적어 주세요)`);
    if (noSrc) warn('파일', `source(출처)가 없는 문항 ${noSrc}개 / ${qs.length}개`);
  }
  const subj = data.meta.subject.normalize('NFC').trim();
  const scope = catalog.find((c) => c.subject === subj)?.scope?.[data.meta.exam as Exam];
  const rev = data.meta.scopeRev;
  if (scope) {
    if (rev == null) warn('meta', `scopeRev 가 없습니다. 지금 ${data.meta.exam} 범위는 rev ${scope.rev} 입니다.`);
    else if (rev !== scope.rev) warn('meta', `scopeRev ${rev} 가 지금 ${data.meta.exam} 범위(rev ${scope.rev})와 다릅니다. 바뀐 범위를 확인하세요.`);
    qs.forEach((q, i) => {
      const r = scopeIssues(scope, { kind: data.meta.kind, unit: parsed.unit, category: q.category, topic: parsed.topic, question: q.question });
      if (r.length) warn(`${i + 1}번`, `범위 밖 의심: ${r.join(' · ')}`);
    });
  } else if (rev != null) warn('meta', `scopeRev 를 적었지만 ${subj} ${data.meta.exam} 에는 등록된 범위가 없습니다.`);
  const counts: Partial<Record<Difficulty, number>> = {};
  for (const q of qs) if (q.difficulty && DIFFICULTIES.includes(q.difficulty)) counts[q.difficulty] = (counts[q.difficulty] ?? 0) + 1;
  const n = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  if (n >= MIX_WARN_MIN) {
    const mix = data.meta.kind === '개념익히기' ? CONCEPT_DIFFICULTY_MIX : scope?.difficultyMix ?? DEFAULT_DIFFICULTY_MIX;
    const g = difficultyMixGap(counts, mix);
    if (g && g.gap > MIX_WARN_GAP) {
      const show = (c: Partial<Record<Difficulty, number>>) => DIFFICULTIES.map((d) => `${d} ${c[d] ?? 0}`).join(' : ');
      warn('파일', `난이도 비율이 목표와 다릅니다 — ${g.difficulty} ${Math.round(g.actual)}% (목표 ${Math.round(g.target)}%). 이 파일 ${show(counts)}, 목표 ${show(mix)}`);
    }
  }
  return out;
}
