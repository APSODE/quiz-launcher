// 문제 업로드 · 승인 (설계 8장) · 사용자 투표 검수 (8.3)
import { Hono } from 'hono';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  checkUploadSteps, similarCorpus, parseJSX, uploadTargetPath, uploadToJsx, formatCatalog, itemIdOf, REPORT_TYPES, UPLOAD_VOTE_DAYS, FLAG_LIMITS,
  type CheckedUpload, type FileCheckResult, type SetDetail, type UploadFileView, type UploadJson, type UploadView, type QuestionType,
  type ReportType, type ReviewFileView, type UploadVoteTally, type VoteResult, type ItemFlag, type ReplaceTarget,
} from '@quiz/core';
import type { AppContext } from './context.ts';
import { vmEvaluate } from './content.ts';
import { all, countActiveVoters, get, run, tx } from './db.ts';
import { requireAdmin, requireUser, type Env } from './auth.ts';
import { commitContent, readCatalogFile, type ContentWrite } from './contentCommit.ts';
import { body, fail, int, now } from './util.ts';
import { commitViaWorker, findFilesCommit } from './commitWorker.ts';
import { findSimilarParallel } from './similarPool.ts';
import { randomUUID } from 'node:crypto';

type Checked = FileCheckResult & { data: UploadJson | null };

async function readFiles(c: { req: { parseBody: (o: { all: true }) => Promise<Record<string, unknown>> } }, app: AppContext): Promise<{ name: string; text: string }[]> {
  let form: Record<string, unknown>;
  try { form = await c.req.parseBody({ all: true }); } catch { fail(400, 'multipart/form-data 로 files 를 보내세요.'); }
  const raw = form.files;
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f);
  if (!list.length) fail(400, '파일이 없습니다(필드명 files).');
  if (list.length > app.config.uploadMaxFiles) fail(400, `한 번에 ${app.config.uploadMaxFiles}개까지 올릴 수 있습니다.`);
  const out: { name: string; text: string }[] = [];
  for (const f of list) {
    if (f.size > app.config.uploadMaxFileBytes) fail(413, `${f.name}: 파일이 너무 큽니다(최대 ${Math.round(app.config.uploadMaxFileBytes / 1024)}KB).`);
    out.push({ name: f.name || 'upload.json', text: await f.text() });
  }
  return out;
}

/** 교체 업로드 대상: 지금 콘텐츠의 세트 */
export function replaceTargetOf(app: AppContext, path: string): ReplaceTarget | null {
  const s = app.content.data.sets.get(path.normalize('NFC'));
  if (!s) return null;
  return { path: s.summary.path, subject: s.summary.subject, kind: s.summary.kind, exam: s.summary.exam, uploader: s.summary.uploaderUsername, questions: s.items };
}

const withoutParsed = ({ parsed: _p, ...rest }: CheckedUpload): Checked => rest;

/** 파일들 검사 (스키마 · 형식 · 기존/같은 제출 내 비슷한 문제 · 교체 대상). user 를 주면 교체 권한도 본다. 비슷한 문제 비교는 여러 코어로 나눠 한다 */
export async function checkFiles(app: AppContext, files: { name: string; text: string }[], user?: { username: string; admin: boolean }): Promise<Checked[]> {
  const parsed = files.map((f) => {
    try { return { name: f.name, raw: JSON.parse(f.text.replace(/^﻿/, '')) as unknown, err: null as string | null }; }
    catch (e) { return { name: f.name, raw: null, err: (e as Error).message }; }
  });
  const ok = parsed.filter((p) => !p.err && p.raw && typeof p.raw === 'object' && (p.raw as UploadJson).meta && typeof (p.raw as UploadJson).meta.subject === 'string')
    .map((p) => ({ name: p.name, data: p.raw as UploadJson }));
  const ctx = { catalog: app.content.data.catalog, rules: app.content.data.rules, existing: app.content.existingQuestions(), evaluate: vmEvaluate, replaceTarget: (p: string) => replaceTargetOf(app, p), user };
  const running = parsed.map((p) => {
    if (p.err) return { result: { name: p.name, ok: false, messages: [{ level: 'error' as const, where: '파일', message: 'JSON 문법 오류: ' + p.err }], data: null } as Checked };
    const steps = checkUploadSteps(p.name, p.raw, ctx, ok);
    const first = steps.next();
    return first.done ? { result: withoutParsed(first.value) } : { steps, query: first.value };
  });
  const queries = running.flatMap((x) => (x.query ? [x.query] : []));
  const hits = await findSimilarParallel(similarCorpus(ctx.existing, ok, new Set(queries.map((q) => q.subject))), queries, app.config.uploadCheckThreads);
  let n = 0;
  return running.map((x) => (x.steps ? withoutParsed(x.steps.next(hits[n++]).value as CheckedUpload) : x.result));
}
const strip = (r: Checked): FileCheckResult => { const { data: _d, ...rest } = r; return rest; };

interface FileRow { id: number; upload_id: number; original_name: string; raw_json: string; check_result: string; status: 'pending' | 'approved' | 'rejected'; reject_reason: string | null; reject_flags: string | null; target_path: string | null; decided_by: string | null }
interface UploadRow { id: number; user_id: number; status: 'pending' | 'done' | 'cancelled'; created_at: number; decided_at: number | null; commit_sha: string | null; voter_count: number | null }
interface VoteRow { file_id: number; user_id: number; approve: number; reason_type: string | null; reason: string | null; flags: string | null }

/** 들어온 표시 목록 다듬기: 형식이 맞는 것만 · 문항당 하나 · 길이 제한 */
export function cleanFlags(raw: unknown): ItemFlag[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ItemFlag[] = [];
  for (const x of raw.slice(0, FLAG_LIMITS.count)) {
    if (!x || typeof x !== 'object') continue;
    const f = x as Record<string, unknown>;
    if (typeof f.itemId !== 'string' || !f.itemId || f.itemId.length > 300 || seen.has(f.itemId)) continue;
    if (!REPORT_TYPES.includes(f.type as ReportType)) continue;
    const no = typeof f.no === 'number' && Number.isInteger(f.no) && f.no > 0 ? f.no : 0;
    seen.add(f.itemId);
    out.push({ itemId: f.itemId, no, type: f.type as ReportType,
      question: typeof f.question === 'string' ? f.question.trim().slice(0, FLAG_LIMITS.question) : '',
      note: typeof f.note === 'string' ? f.note.trim().slice(0, FLAG_LIMITS.note) : '' });
  }
  return out.sort((a, b) => a.no - b.no);
}
const parseFlags = (s: string | null): ItemFlag[] => { if (!s) return []; try { return JSON.parse(s) as ItemFlag[]; } catch { return []; } };

export const VOTE_DECIDER = '사용자 투표';
const VOTE_MS = UPLOAD_VOTE_DAYS * 86400000;
/** 과반 = 스냅샷의 절반 초과. 스냅샷 0 · null 이면 투표로 결정하지 않는다(관리자 판단) */
const majority = (n: number, voters: number | null) => voters != null && voters > 0 && n * 2 > voters;

function tally(app: AppContext, up: UploadRow, f: FileRow): UploadVoteTally {
  const r = get<{ a: number | null; r: number | null }>(app.db, 'SELECT SUM(approve) AS a, SUM(1 - approve) AS r FROM upload_votes WHERE file_id = ?', f.id)!;
  const approve = r.a ?? 0, reject = r.r ?? 0;
  const deadline = up.created_at + VOTE_MS;
  const needsAdmin = f.status === 'pending' && up.status === 'pending'
    && (up.voter_count == null || up.voter_count === 0 || now() > deadline || majority(approve, up.voter_count));   // 마지막 = 과반 승인인데 반영 실패
  return { voters: up.voter_count, approve, reject, decidedBy: f.decided_by, needsAdmin, deadline };
}

export function uploadView(app: AppContext, u: UploadRow): UploadView {
  const user = get<{ username: string; nickname: string }>(app.db, 'SELECT username, nickname FROM users WHERE id = ?', u.user_id)!;
  const files: UploadFileView[] = all<FileRow>(app.db, 'SELECT * FROM upload_files WHERE upload_id = ? ORDER BY id', u.id).map((f) => ({
    ...(JSON.parse(f.check_result) as FileCheckResult), id: f.id, status: f.status, rejectReason: f.reject_reason, rejectFlags: parseFlags(f.reject_flags), targetPath: f.target_path, vote: tally(app, u, f),
  }));
  return { id: u.id, status: u.status, createdAt: u.created_at, decidedAt: u.decided_at, commitSha: u.commit_sha, user, files };
}

export interface DecideResult { ok: boolean; commitSha?: string; hookOutput?: string; error?: string }

/** 승인 반영: 최신 콘텐츠로 다시 검사 → 세트 파일 · (새 과목) 과목목록 쓰기 → 커밋 · push (contentCommit.ts). 잠금 안에서 실행 */
export type ApprovedFile = { row: Pick<FileRow, 'id' | 'original_name' | 'raw_json'>; data: UploadJson };
export type CommitApprovedResult = DecideResult & { paths?: Map<number, string> };

/** 반영: 작업자(집 PC)가 켜져 있으면 거기서, 아니면 이 서버에서. 잠금 안에서 부를 것 */
async function commitApprovedRouted(app: AppContext, approved: ApprovedFile[], uploader: { username: string; nickname: string }, via = ''): Promise<CommitApprovedResult> {
  return (await commitViaWorker(app, approved, uploader, via)) ?? commitApproved(app, approved, uploader, via);
}

/** 커밋 메시지 끝에 Quiz-Job · Quiz-File 줄을 붙인다(작업자 응답이 끊겨도 원격 커밋으로 결과를 찾고, 같은 파일을 두 번 반영하지 않게) */
export async function commitApproved(app: AppContext, approved: ApprovedFile[], uploader: { username: string; nickname: string }, via = '', jobId: string = randomUUID(), opts: { rebaseOnPushFail?: boolean } = {}): Promise<CommitApprovedResult> {
  // 이미 반영된 파일이면(작업자 응답이 끊긴 뒤 다시 누름 등) 다시 커밋하지 않고 그 커밋을 쓴다
  const prior = await findFilesCommit(app, approved.map((a) => a.row.id));
  if (prior) return prior;
  const dir = app.config.contentDir;
  const paths = new Map<number, string>();
  const r = await commitContent(app, async () => {
    // 최신 콘텐츠 기준으로 다시 검사
    const recheck = await checkFiles(app, approved.map((a) => ({ name: a.row.original_name, text: a.row.raw_json })));
    const bad = recheck.filter((x) => !x.ok);
    if (bad.length) return { error: '다시 검사에서 오류: ' + bad.map((b) => `${b.name}: ${b.messages.filter((m) => m.level === 'error').map((m) => m.message).join(' / ')}`).join('; ') };

    const cat = readCatalogFile(dir);
    if (cat.fatal) return { error: cat.fatal };
    const catalog = cat.entries;   // scope 등 기존 필드를 보존한 채로 다시 쓴다
    let catChanged = false;
    const chosen = new Set<string>();
    const writes: ContentWrite[] = [];
    const date = new Date().toISOString().slice(0, 10);
    let t = now();
    for (const a of approved) {
      const subject = a.data.meta.subject.normalize('NFC').trim();
      const entry = catalog.find((e) => e.subject === subject);
      if (!entry) {
        if (!Number.isInteger(a.data.meta.grade) || (a.data.meta.semester !== 1 && a.data.meta.semester !== 2)) return { error: `${a.row.original_name}: 새 과목인데 grade · semester 가 없습니다.` };
        catalog.push({ subject, grade: a.data.meta.grade!, semester: a.data.meta.semester });
        catChanged = true;
      } else if ((a.data.meta.grade != null && a.data.meta.grade !== entry.grade) || (a.data.meta.semester != null && a.data.meta.semester !== entry.semester)) {
        return { error: `${a.row.original_name}: ${subject} 의 학년 · 학기가 과목목록(${entry.grade}학년 ${entry.semester}학기)과 다릅니다.` };
      }
      // 교체 업로드: 그 세트 파일을 덮어쓴다(다시 검사에서 대상이 있는지 확인함). 원본 문항 id 를 이어 간다
      const rt = a.data.meta.replaces ? replaceTargetOf(app, a.data.meta.replaces) : null;
      if (a.data.meta.replaces && !rt) return { error: `${a.row.original_name}: 바꿀 세트가 없습니다: ${a.data.meta.replaces}` };
      const target = rt ? rt.path : uploadTargetPath(a.data, (p) => chosen.has(p) || existsSync(join(dir, p)));
      if (chosen.has(target)) return { error: `${a.row.original_name}: 같은 세트(${target})를 두 파일이 바꿉니다.` };
      chosen.add(target);
      writes.push({ path: target, content: uploadToJsx(a.data, { uploaderUsername: uploader.username, uploaderNickname: uploader.nickname, date, now: t, replaceTarget: rt }) });
      t += 1000;
      paths.set(a.row.id, target);
    }
    if (catChanged) writes.push({ path: '과목목록.json', content: formatCatalog(catalog) });
    const titles = approved.map((a) => `${a.data.meta.subject} ${a.data.meta.title}`);
    const trailer = `\n\nQuiz-Job: ${jobId}\n` + approved.map((a) => `Quiz-File: ${a.row.id} ${paths.get(a.row.id)}`).join('\n');
    return { writes, message: `업로드: ${uploader.nickname} — ${titles[0]}${titles.length > 1 ? ` 외 ${titles.length - 1}개` : ''}${via ? ` (${via} 승인)` : ''}` + trailer };
  }, opts);
  const { committed, ...out } = r;
  return committed ? { ...out, paths } : out;
}

/** 미리보기 세트(커밋 전 원문을 그대로 파싱). 경로 = upload:<파일 id> → 문항 ID 가 콘텐츠와 겹치지 않아 풀이 기록 · 통계에 들어가지 않는다 */
function previewDetail(f: FileRow): SetDetail {
  const data = JSON.parse(f.raw_json) as UploadJson;
  const path = `upload:${f.id}`;
  const subject = data.meta.subject.normalize('NFC').trim();
  const parsed = parseJSX(`${subject}/${data.meta.kind}/preview.jsx`, uploadToJsx(data, { uploaderUsername: 'preview', uploaderNickname: 'preview', date: '', assignIds: false }), { group: subject, evaluate: vmEvaluate });
  const typeCounts: Record<QuestionType, number> = { ox: 0, choice: 0, short: 0, essay: 0, numeric: 0 };
  parsed.questions.forEach((q) => typeCounts[q.type]++);
  return {
    path, subject, exam: data.meta.exam, kind: data.meta.kind, title: parsed.title, topic: parsed.topic, unit: parsed.unit,
    questionCount: parsed.questions.length, typeCounts, termCount: parsed.terms.length, hash: '',
    items: parsed.questions.map((q) => ({ ...q, itemId: itemIdOf(path, q) })), terms: parsed.terms,
  };
}

/** 남은 대기 파일이 없으면 제출을 처리 완료로 */
function settleUpload(app: AppContext, uploadId: number, commitSha: string | null): void {
  const left = get<{ n: number }>(app.db, "SELECT COUNT(*) AS n FROM upload_files WHERE upload_id = ? AND status = 'pending'", uploadId)!.n;
  run(app.db, 'UPDATE uploads SET status = ?, decided_at = ?, commit_sha = COALESCE(?, commit_sha) WHERE id = ?', left ? 'pending' : 'done', now(), commitSha, uploadId);
}

/** 관리자 결정 반영 작업(제출 id → 진행 · 결과). 메모리에만 둔다 — 서버가 재시작되면 사라지지만 결과는 DB(파일 상태 · 커밋)에 남는다 */
let DECIDE_WAIT_MS = 60_000;
/** 테스트용: 동기 대기 시간 바꾸기 */
export const setDecideWaitMs = (ms: number) => { DECIDE_WAIT_MS = ms; };
const decideJobs = new Map<number, { running: boolean; startedAt: number; result?: DecideResult }>();

const uploadRow = (app: AppContext, id: number) => get<UploadRow>(app.db, 'SELECT * FROM uploads WHERE id = ?', id);
const fileRow = (app: AppContext, uploadId: number, fileId: number) => get<FileRow>(app.db, 'SELECT * FROM upload_files WHERE id = ? AND upload_id = ?', fileId, uploadId);

/** 검수 목록 한 줄 */
function reviewView(app: AppContext, up: UploadRow, f: FileRow, userId: number): ReviewFileView {
  const votes = all<VoteRow>(app.db, 'SELECT * FROM upload_votes WHERE file_id = ? ORDER BY updated_at', f.id);
  const my = votes.find((v) => v.user_id === userId);
  const nick = get<{ nickname: string }>(app.db, 'SELECT nickname FROM users WHERE id = ?', up.user_id)!.nickname;
  const chk = JSON.parse(f.check_result) as FileCheckResult;
  return {
    ...chk, id: f.id, status: f.status, rejectReason: f.reject_reason, rejectFlags: parseFlags(f.reject_flags), targetPath: f.target_path,
    uploadId: up.id, createdAt: up.created_at, uploader: { nickname: nick }, mine: up.user_id === userId,
    myVote: my ? { approve: !!my.approve, ...(my.approve ? {} : { reasonType: my.reason_type as ReportType, reason: my.reason ?? '', flags: parseFlags(my.flags) }) } : null,
    vote: tally(app, up, f),
    reasons: votes.filter((v) => !v.approve).map((v) => ({ type: v.reason_type ?? '기타', body: v.reason ?? '', flags: parseFlags(v.flags) })),
    avoid: {
      global: app.content.data.rules?.avoid ?? [],
      exam: (chk.subject && chk.exam && app.content.data.catalog.find((e) => e.subject === chk.subject)?.scope?.[chk.exam]?.avoid) || [],
    },
  };
}
function pendingReviews(app: AppContext, userId: number): ReviewFileView[] {
  const out: ReviewFileView[] = [];
  for (const up of all<UploadRow>(app.db, "SELECT * FROM uploads WHERE status = 'pending' ORDER BY id"))
    for (const f of all<FileRow>(app.db, "SELECT * FROM upload_files WHERE upload_id = ? AND status = 'pending' ORDER BY id", up.id)) out.push(reviewView(app, up, f, userId));
  return out;
}

/** 투표 뒤 결정: 과반 승인 → 커밋(commitApproved) · 과반 반려 → 반려. app.lock.run 안에서 부를 것(같은 파일을 두 번 커밋하지 않게 다시 읽는다) */
async function settleByVote(app: AppContext, uploadId: number, fileId: number): Promise<VoteResult> {
  const up = uploadRow(app, uploadId)!, f = fileRow(app, uploadId, fileId)!;
  const v = tally(app, up, f);
  if (up.status !== 'pending' || f.status !== 'pending') return { vote: v, decided: null };
  if (majority(v.approve, up.voter_count)) {
    const uploader = get<{ username: string; nickname: string }>(app.db, 'SELECT username, nickname FROM users WHERE id = ?', up.user_id)!;
    const r = await commitApprovedRouted(app, [{ row: f, data: JSON.parse(f.raw_json) as UploadJson }], uploader, VOTE_DECIDER);
    const committed = r.ok || (!!r.commitSha && !!r.paths);
    if (committed) tx(app.db, () => {
      run(app.db, "UPDATE upload_files SET status = 'approved', target_path = ?, decided_by = ? WHERE id = ? AND status = 'pending'", r.paths?.get(f.id) ?? null, VOTE_DECIDER, f.id);
      settleUpload(app, up.id, r.commitSha ?? null);
    });
    const { paths: _p, ok: _o, ...rest } = r;
    return { ...rest, vote: tally(app, uploadRow(app, uploadId)!, fileRow(app, uploadId, fileId)!), decided: committed ? 'approved' : null };
  }
  if (majority(v.reject, up.voter_count)) {
    const rs = all<VoteRow>(app.db, 'SELECT * FROM upload_votes WHERE file_id = ? AND approve = 0 ORDER BY updated_at', f.id);
    const byType = new Map<string, number>();
    rs.forEach((x) => byType.set(x.reason_type ?? '기타', (byType.get(x.reason_type ?? '기타') ?? 0) + 1));
    const texts = rs.map((x) => (x.reason ?? '').trim()).filter(Boolean);
    const reason = (`${VOTE_DECIDER} 반려 (${v.reject}/${up.voter_count}): ${[...byType].map(([k, n]) => `${k} ${n}`).join(' · ')}` + (texts.length ? ' — ' + texts.join(' / ') : '')).slice(0, 2000);
    // 여러 사람이 같은 문항을 표시했으면 한 줄로 모으고 유형 · 메모를 이어 붙인다
    const merged = new Map<string, ItemFlag>();
    for (const fl of rs.flatMap((x) => parseFlags(x.flags))) {
      const m = merged.get(fl.itemId);
      if (!m) { merged.set(fl.itemId, { ...fl }); continue; }
      if (fl.note && !m.note.split(' / ').includes(fl.note)) m.note = (m.note ? m.note + ' / ' : '') + fl.note;
      if (fl.type !== m.type && !m.note.includes(`[${fl.type}]`)) m.note = `[${fl.type}] ` + m.note;
    }
    const flags = [...merged.values()].sort((a, b) => a.no - b.no);
    tx(app.db, () => {
      run(app.db, "UPDATE upload_files SET status = 'rejected', reject_reason = ?, reject_flags = ?, decided_by = ? WHERE id = ? AND status = 'pending'", reason, flags.length ? JSON.stringify(flags) : null, VOTE_DECIDER, f.id);
      settleUpload(app, up.id, null);
    });
    return { vote: tally(app, uploadRow(app, uploadId)!, fileRow(app, uploadId, fileId)!), decided: 'rejected' };
  }
  return { vote: v, decided: null };
}

export function uploadRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  r.post('/uploads/check', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    return c.json((await checkFiles(app, await readFiles(c, app), { username: u.username, admin: u.role === 'admin' })).map(strip));
  });

  r.post('/uploads', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const checkDailyLimit = () => {
      const n = get<{ n: number }>(app.db, 'SELECT COUNT(*) AS n FROM uploads WHERE user_id = ? AND created_at > ?', u.id, now() - 86400000)!.n;
      if (n >= app.config.uploadDailyLimit) fail(429, `하루 제출은 ${app.config.uploadDailyLimit}건까지입니다.`);
    };
    checkDailyLimit();
    const files = await readFiles(c, app);
    const results = await checkFiles(app, files, { username: u.username, admin: u.role === 'admin' });
    if (results.some((x) => !x.ok)) return c.json({ error: '오류가 있는 파일이 있어 제출하지 않았습니다.', results: results.map(strip) }, 400);
    checkDailyLimit();   // 검사하는 사이 다른 제출이 들어왔을 수 있다
    const id = tx(app.db, () => {
      const t = now();
      // 투표권자 스냅샷: 제출 시점의 최근 14일 활동자(올린 사람 제외). 이후 활동이 바뀌어도 분모는 그대로
      const uid = run(app.db, 'INSERT INTO uploads (user_id, status, created_at, voter_count) VALUES (?, ?, ?, ?)', u.id, 'pending', t, countActiveVoters(app.db, u.id, t)).id;
      results.forEach((x, i) => run(app.db, `INSERT INTO upload_files (upload_id, original_name, raw_json, subject, kind, title, exam, check_result)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, uid, files[i].name, files[i].text, x.subject, x.kind, x.title, x.exam, JSON.stringify(strip(x))));
      return uid;
    });
    return c.json({ upload: uploadView(app, get<UploadRow>(app.db, 'SELECT * FROM uploads WHERE id = ?', id)!), results: results.map(strip) });
  });

  r.get('/uploads/mine', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    return c.json(all<UploadRow>(app.db, 'SELECT * FROM uploads WHERE user_id = ? ORDER BY id DESC', u.id).map((x) => uploadView(app, x)));
  });

  r.delete('/uploads/:id', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const up = get<UploadRow>(app.db, 'SELECT * FROM uploads WHERE id = ?', int(c.req.param('id'), 'id'));
    if (!up || (up.user_id !== u.id && u.role !== 'admin')) fail(404, '제출을 찾을 수 없습니다.');
    if (up.status !== 'pending') fail(409, '대기 중인 제출만 취소할 수 있습니다.');
    if (get(app.db, "SELECT 1 FROM upload_files WHERE upload_id = ? AND status = 'approved'", up.id)) fail(409, '이미 승인된 파일이 있어 취소할 수 없습니다.');
    run(app.db, "UPDATE uploads SET status = 'cancelled', decided_at = ? WHERE id = ?", now(), up.id);
    return c.json({ ok: true });
  });

  // ── 검수 (로그인 사용자 전체) ──
  r.get('/uploads/review', (c) => {
    const u = requireUser(c);
    return c.json(pendingReviews(c.get('app'), u.id));
  });
  r.get('/uploads/:id/files/:fileId/preview', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const up = uploadRow(app, int(c.req.param('id'), 'id'));
    const f = up && fileRow(app, up.id, int(c.req.param('fileId'), 'fileId'));
    // 검수 중인 세트만(올린 사람 · 관리자는 상태와 무관하게)
    if (!up || !f || (up.user_id !== u.id && u.role !== 'admin' && (up.status !== 'pending' || f.status !== 'pending'))) fail(404, '파일을 찾을 수 없습니다.');
    return c.json(previewDetail(f));
  });
  r.put('/uploads/:id/files/:fileId/vote', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const up = uploadRow(app, int(c.req.param('id'), 'id'));
    const f = up && fileRow(app, up.id, int(c.req.param('fileId'), 'fileId'));
    if (!up || !f || up.status === 'cancelled') fail(404, '파일을 찾을 수 없습니다.');
    if (up.user_id === u.id) fail(403, '내가 올린 세트에는 투표할 수 없습니다.');   // 관리자도 마찬가지
    if (up.status !== 'pending' || f.status !== 'pending') fail(409, '이미 결정된 세트입니다.');
    const b = await body(c);
    if (typeof b.approve !== 'boolean') fail(400, 'approve 는 true/false');
    const flags = b.approve ? [] : cleanFlags(b.flags);
    // 유형을 안 골랐으면 표시한 문항에서 가장 많은 유형
    let reasonType = b.approve ? null : b.reasonType;
    if (!b.approve && reasonType == null && flags.length) {
      const n = new Map<string, number>(); flags.forEach((x) => n.set(x.type, (n.get(x.type) ?? 0) + 1));
      reasonType = [...n].sort((a, z) => z[1] - a[1])[0][0];
    }
    if (!b.approve && !REPORT_TYPES.includes(reasonType as ReportType)) fail(400, '반려 사유 종류를 고르세요.');
    const reason = b.approve ? null : typeof b.reason === 'string' ? b.reason.trim().slice(0, 500) : '';
    const t = now();
    run(app.db, `INSERT INTO upload_votes (file_id, user_id, approve, reason_type, reason, flags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (file_id, user_id) DO UPDATE SET approve = excluded.approve, reason_type = excluded.reason_type, reason = excluded.reason, flags = excluded.flags, updated_at = excluded.updated_at`,
      f.id, u.id, b.approve, reasonType, reason, flags.length ? JSON.stringify(flags) : null, t, t);
    return c.json(await app.lock.run(() => settleByVote(app, up.id, f.id)));
  });

  // ── 관리자 ──
  r.get('/admin/uploads/attention', (c) => {
    const admin = requireAdmin(c);
    return c.json(pendingReviews(c.get('app'), admin.id).filter((x) => x.vote.needsAdmin));
  });
  r.post('/admin/uploads/:id/files/:fileId/revive', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const up = uploadRow(app, int(c.req.param('id'), 'id'));
    const f = up && fileRow(app, up.id, int(c.req.param('fileId'), 'fileId'));
    if (!up || !f || up.status === 'cancelled') fail(404, '파일을 찾을 수 없습니다.');
    if (f.status !== 'rejected') fail(409, '반려된 파일만 되살릴 수 있습니다.');
    // 다시 대기로: 표는 지우고 처음부터 다시 투표(스냅샷 · 기한은 제출 기준 그대로)
    tx(app.db, () => {
      run(app.db, "UPDATE upload_files SET status = 'pending', reject_reason = NULL, reject_flags = NULL, decided_by = NULL WHERE id = ?", f.id);
      run(app.db, 'DELETE FROM upload_votes WHERE file_id = ?', f.id);
      run(app.db, "UPDATE uploads SET status = 'pending', decided_at = NULL WHERE id = ?", up.id);
    });
    return c.json({ ok: true });
  });
  r.get('/admin/uploads', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const st = c.req.query('status');
    const rows = st ? all<UploadRow>(app.db, 'SELECT * FROM uploads WHERE status = ? ORDER BY id DESC', st) : all<UploadRow>(app.db, 'SELECT * FROM uploads ORDER BY id DESC');
    return c.json(rows.map((x) => uploadView(app, x)));
  });
  r.get('/admin/uploads/:id', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const up = get<UploadRow>(app.db, 'SELECT * FROM uploads WHERE id = ?', int(c.req.param('id'), 'id'));
    if (!up) fail(404, '제출을 찾을 수 없습니다.');
    return c.json(uploadView(app, up));
  });
  r.get('/admin/uploads/:id/files/:fileId/preview', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const f = fileRow(app, int(c.req.param('id'), 'id'), int(c.req.param('fileId'), 'fileId'));
    if (!f) fail(404, '파일을 찾을 수 없습니다.');
    return c.json(previewDetail(f));
  });

  r.post('/admin/uploads/:id/decide', async (c) => {
    const admin = requireAdmin(c);
    const app = c.get('app');
    const up = get<UploadRow>(app.db, 'SELECT * FROM uploads WHERE id = ?', int(c.req.param('id'), 'id'));
    if (!up) fail(404, '제출을 찾을 수 없습니다.');
    if (up.status !== 'pending') fail(409, '대기 중인 제출이 아닙니다.');
    const b = await body(c);
    if (!Array.isArray(b.files) || !b.files.length) fail(400, 'files 가 필요합니다.');
    const decisions = (b.files as { id: unknown; approve: unknown; reason?: unknown; flags?: unknown }[]).map((d) => {
      const flags = d.approve ? [] : cleanFlags(d.flags);
      const text = typeof d.reason === 'string' ? d.reason.trim() : '';
      // 표시한 문항만 있고 사유 글이 없으면 '부적절 N문항'으로
      return { id: int(d.id, 'files.id'), approve: !!d.approve, flags, reason: (text || (flags.length ? `부적절 문항 ${flags.length}개` : '')).slice(0, 2000) };
    });
    const rows = new Map(all<FileRow>(app.db, "SELECT * FROM upload_files WHERE upload_id = ? AND status = 'pending'", up.id).map((f) => [f.id, f]));
    for (const d of decisions) {
      if (!rows.has(d.id)) fail(400, `대기 중인 파일이 아닙니다: ${d.id}`);
      if (!d.approve && !d.reason) fail(400, '반려 사유가 필요합니다.');
    }
    // 관리자 결정은 투표 조건과 무관하게 언제든 우선한다(자기 제출 포함). 관리자도 자기 제출에 투표는 못 함
    const uploader = get<{ username: string; nickname: string }>(app.db, 'SELECT username, nickname FROM users WHERE id = ?', up.user_id)!;
    const approved = decisions.filter((d) => d.approve).map((d) => ({ row: rows.get(d.id)!, data: JSON.parse(rows.get(d.id)!.raw_json) as UploadJson }));
    if (decideJobs.get(up.id)?.running) fail(409, '이 제출은 이미 반영 중입니다. 잠시 뒤 결과를 확인하세요.');
    // 커밋 · push(훅 검사)가 프록시 응답 제한(Cloudflare 100초)을 넘길 수 있어 백그라운드로 돌리고 바로 응답한다 → 화면은 decide-status 로 결과를 받는다
    const job = async (): Promise<DecideResult> => {
    let result: DecideResult & { paths?: Map<number, string> } = { ok: true };
    // 잠금 안에서 다시 확인: 그 사이 투표로 결정된 파일은 빼고 커밋
    if (approved.length) result = await app.lock.run(async () => {
      const still = approved.filter((a) => get(app.db, "SELECT 1 FROM upload_files WHERE id = ? AND status = 'pending'", a.row.id));
      return still.length ? commitApprovedRouted(app, still, uploader) : { ok: true };
    });
    const committed = result.ok || (!!result.commitSha && !!result.paths);
    tx(app.db, () => {
      for (const d of decisions) {
        if (d.approve) { if (committed && result.paths?.has(d.id)) run(app.db, "UPDATE upload_files SET status = 'approved', target_path = ?, decided_by = ? WHERE id = ? AND status = 'pending'", result.paths.get(d.id)!, admin.nickname, d.id); }
        else run(app.db, "UPDATE upload_files SET status = 'rejected', reject_reason = ?, reject_flags = ?, decided_by = ? WHERE id = ? AND status = 'pending'", d.reason, d.flags.length ? JSON.stringify(d.flags) : null, admin.nickname, d.id);
      }
      settleUpload(app, up.id, committed ? result.commitSha ?? null : null);
    });
    const { paths: _p, ...out } = result;
    return out;
    };
    const startedAt = now();
    decideJobs.set(up.id, { running: true, startedAt });
    const done = job().then(
      (result) => { decideJobs.set(up.id, { running: false, startedAt, result }); return result; },
      (e) => { const result = { ok: false, error: (e as Error).message || String(e) }; decideJobs.set(up.id, { running: false, startedAt, result }); return result; },
    );
    // 60초 안에 끝나면 결과를 바로 돌려주고, 넘으면 queued 로 응답(작업은 계속) → 화면이 decide-status 로 기다린다
    const res = await Promise.race([done, new Promise<null>((ok) => setTimeout(() => ok(null), DECIDE_WAIT_MS).unref?.())]);
    return c.json(res ?? { queued: true });
  });

  r.get('/admin/uploads/:id/decide-status', (c) => {
    requireAdmin(c);
    return c.json(decideJobs.get(int(c.req.param('id'), 'id')) ?? { running: false });
  });

  return r;
}
