// 플러그인 · 연습 문항 데이터 업로드. 플러그인은 브라우저에서 그대로 실행되는 코드라 사용자 투표 없이 관리자 승인으로만 반영한다.
// - 플러그인(.js): 원문 그대로 플러그인/<과목>/N_이름.js 로 커밋. 서버는 문법만 본다(실행하지 않음).
// - 연습 데이터(.json): { meta: { practice, folder? }, cats?, items } → <과목>/연습/<폴더>/N_이름.jsx 로 바꿔 커밋(데이터만 들어가 코드가 섞이지 않는다).
// 승인 커밋 때 pre-commit 훅(tools/check.js)이 플러그인을 불러 연습 문항을 검사하므로, 관리자는 코드를 읽고 승인해야 한다.
import { Hono } from 'hono';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { findMeta, type CheckMessage, type PluginCheckResult, type PluginUploadDetail, type PluginUploadKind, type PluginUploadView, type PracticeUploadJson } from '@quiz/core';
import type { AppContext } from './context.ts';
import { vmEvaluate } from './content.ts';
import { all, get, run, tx } from './db.ts';
import { requireAdmin, requireUser, type Env } from './auth.ts';
import { commitContent } from './contentCommit.ts';
import { body, fail, int, now } from './util.ts';

/** 한 사람이 하루(24시간)에 올릴 수 있는 파일 수 */
export const PLUGIN_DAILY_FILES = 30;
const MAX_ITEMS = 3000;
const NAME_RE = /^\d+_[^\\/:*?"<>|\x00-\x1f]{1,60}\.(js|json)$/i;
const FOLDER_RE = /^[^\\/:*?"<>|\x00-\x1f.][^\\/:*?"<>|\x00-\x1f]{0,39}$/;
const PRACTICE_RE = /^[A-Za-z0-9_-]{1,40}$/;
/** 관리자가 특히 봐야 할 코드(네트워크 · 저장소 · 쿠키 · 동적 실행 · 페이지 이동) */
const RISKY: [RegExp, string][] = [
  [/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/, '네트워크 요청'],
  [/document\s*\.\s*cookie/, '쿠키 접근'],
  [/localStorage|sessionStorage|indexedDB/, '브라우저 저장소 접근'],
  [/\beval\s*\(|\bFunction\s*\(|\bimport\s*\(|importScripts|setTimeout\s*\(\s*['"`]|setInterval\s*\(\s*['"`]/, '문자열 코드 실행'],
  [/\blocation\s*(\.\s*(href|assign|replace)\b|=[^=])|window\s*\.\s*open\s*\(|\btop\s*\.\s*location/, '페이지 이동'],
  [/createElement\s*\(\s*['"`](script|iframe|form)['"`]|\.src\s*=|<script|<iframe/i, '스크립트 · 프레임 삽입'],
];

interface InFile { name: string; text: string }
export interface PluginChecked extends PluginCheckResult { output: string | null }
interface Row {
  id: number; user_id: number; kind: PluginUploadKind; subject: string; original_name: string; target_path: string | null;
  content: string; check_result: string; status: PluginUploadView['status']; reject_reason: string | null; decided_by: string | null;
  commit_sha: string | null; created_at: number; decided_at: number | null;
}

const baseName = (n: string) => (n.split(/[\\/]/).pop() || '').normalize('NFC').trim();
const regIds = (code: string) => [...code.matchAll(/registerPractice\s*\(\s*\{[\s\S]*?\bid\s*:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);

/** 레포에 있는 플러그인이 등록하는 연습 id → 파일 (정적 검색, 실행하지 않음) */
function existingPracticeIds(app: AppContext): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of app.content.data.plugins) {
    try { for (const id of regIds(readFileSync(join(app.config.contentDir, p.path), 'utf8'))) out.set(id, p.path); } catch { /* 없음 */ }
  }
  return out;
}
/** 같은 연습 id 의 기존 데이터가 들어 있는 폴더 (<과목>/연습/<폴더>/…) */
function existingFolder(app: AppContext, subject: string, practice: string): string | null {
  for (const f of app.content.data.practiceData) {
    const parts = f.path.split('/');
    if (parts[0] !== subject || parts.length < 4) continue;
    try { if (String(findMeta(readFileSync(join(app.config.contentDir, f.path), 'utf8'), vmEvaluate).practice) === practice) return parts[2]; } catch { /* 건너뜀 */ }
  }
  return null;
}

/** 연습 데이터 JSON → 레포에 커밋할 .jsx 원문 */
export function practiceToJsx(d: PracticeUploadJson, src: string): string {
  const title = String(d.meta.title || src).replace(/[\r\n]+/g, ' ').slice(0, 100);
  const cats = Array.isArray(d.cats) && d.cats.length ? `const CATS = ${JSON.stringify(d.cats, null, 2)};\n` : '';
  return `// ${title}\n// 연습 메뉴 문항 데이터. 형식: quiz_format_spec.md 12장 · 업로드 JSON(${src})에서 변환\n`
    + `const META = ${JSON.stringify({ practice: d.meta.practice })};\n${cats}\nconst ITEMS = ${JSON.stringify(d.items, null, 2)};\n`;
}

/** 파일들 검사. subject = 화면에서 고른 과목(이미 있는 과목만) */
export function checkPluginFiles(app: AppContext, subjectIn: string, files: InFile[]): PluginChecked[] {
  const subject = subjectIn.normalize('NFC').trim();
  const known = app.content.data.catalog.some((c) => c.subject === subject);
  const ids = existingPracticeIds(app);
  // 같은 제출 안 플러그인이 등록하는 id 도 인정
  const batchIds = new Set(files.filter((f) => /\.js$/i.test(f.name)).flatMap((f) => regIds(f.text)));
  const targets = new Set<string>();
  return files.map((f): PluginChecked => {
    const name = baseName(f.name);
    const msgs: CheckMessage[] = [];
    const err = (where: string, message: string) => msgs.push({ level: 'error', where, message });
    const warn = (where: string, message: string) => msgs.push({ level: 'warn', where, message });
    const res = (o: Partial<PluginChecked>): PluginChecked => ({ name, ok: !msgs.some((m) => m.level === 'error'), messages: msgs, subject, output: null, ...o });
    if (!known) err('과목', subject ? `'${subject}' 는 과목목록에 없는 과목입니다. 플러그인은 이미 있는 과목에만 올릴 수 있습니다.` : '과목을 고르세요.');
    if (!NAME_RE.test(name) || name.includes('..')) { err('파일 이름', '이름은 "번호_이름.js" 또는 "번호_이름.json" 이어야 합니다(예: 8_페이징.js). 경로 구분자 · 특수문자는 쓸 수 없습니다.'); return res({}); }
    const kind: PluginUploadKind = /\.js$/i.test(name) ? 'plugin' : 'practice';

    if (kind === 'plugin') {
      const target = `플러그인/${subject}/${name}`;
      try { new Script(f.text, { filename: name }); } catch (e) { err('문법', (e as Error).message); }
      if (!/registerPractice\s*\(/.test(f.text)) err('내용', 'registerPractice({ … }) 로 연습을 등록하는 코드가 없습니다.');
      const subs = [...f.text.matchAll(/registerPractice\s*\(\s*\{[\s\S]*?\bsubject\s*:\s*['"]([^'"]+)['"]/g)].map((m) => m[1].normalize('NFC'));
      const other = subs.filter((s) => s !== subject && s !== '*');
      if (other.length) warn('내용', `registerPractice 의 subject(${[...new Set(other)].join(', ')})가 고른 과목(${subject})과 다릅니다. 그 과목 화면에 메뉴가 나옵니다.`);
      for (const id of regIds(f.text)) {
        const at = ids.get(id);
        if (at && at !== target) warn('연습 id', `'${id}' 는 이미 ${at} 가 쓰는 id 입니다. 나중에 불러온 쪽이 덮어씁니다.`);
      }
      for (const [re, label] of RISKY) if (re.test(f.text)) warn('관리자 확인', `${label} 코드가 있습니다. 승인 전에 꼭 읽어 보세요.`);
      if (targets.has(target)) err('파일 이름', '같은 제출 안에 같은 이름의 파일이 있습니다.');
      targets.add(target);
      const replaces = existsSync(join(app.config.contentDir, target));
      if (replaces) warn('반영 위치', `이미 있는 ${target} 를 바꿉니다.`);
      return res({ kind, targetPath: target, replaces, output: f.text });
    }

    // 연습 데이터 JSON
    let d: PracticeUploadJson;
    try { d = JSON.parse(f.text.replace(/^﻿/, '')) as PracticeUploadJson; } catch (e) { err('JSON', 'JSON 문법 오류: ' + (e as Error).message); return res({ kind }); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) { err('JSON', '최상위는 { meta, cats, items } 객체여야 합니다.'); return res({ kind }); }
    for (const k of Object.keys(d)) if (!['meta', 'cats', 'items'].includes(k)) err('JSON', `모르는 필드: ${k}`);
    const meta = d.meta && typeof d.meta === 'object' ? d.meta : null;
    if (!meta) { err('meta', 'meta 가 필요합니다.'); return res({ kind }); }
    for (const k of Object.keys(meta)) if (!['practice', 'subject', 'folder', 'title'].includes(k)) err('meta', `모르는 필드: ${k}`);
    const practice = typeof meta.practice === 'string' ? meta.practice.trim() : '';
    if (!PRACTICE_RE.test(practice)) err('meta.practice', '연습 id(영문 · 숫자 · _ · -, 40자 이내)가 필요합니다. 예: webexam');
    if (meta.subject != null && String(meta.subject).normalize('NFC').trim() !== subject) err('meta.subject', `고른 과목(${subject})과 다릅니다: ${meta.subject}`);
    if (meta.title != null && typeof meta.title !== 'string') err('meta.title', '문자열이어야 합니다.');
    let folder = typeof meta.folder === 'string' ? meta.folder.normalize('NFC').trim() : '';
    if (meta.folder != null && !FOLDER_RE.test(folder)) err('meta.folder', '폴더 이름에 경로 구분자 · 특수문자를 쓸 수 없습니다(40자 이내).');
    if (!Array.isArray(d.items) || !d.items.length) err('items', '문항 배열(items)이 비어 있거나 없습니다.');
    else {
      if (d.items.length > MAX_ITEMS) err('items', `문항은 ${MAX_ITEMS}개까지입니다.`);
      d.items.forEach((it, i) => { if (!it || typeof it !== 'object' || Array.isArray(it)) err(`items[${i}]`, '문항은 객체여야 합니다.'); });
    }
    const catIds = new Set<string>();
    if (d.cats != null) {
      if (!Array.isArray(d.cats)) err('cats', '배열이어야 합니다.');
      else d.cats.forEach((c, i) => {
        if (!c || (typeof c.id !== 'string' && typeof c.id !== 'number') || typeof c.name !== 'string' || !c.name.trim()) err(`cats[${i}]`, '{ id, name } 형식이어야 합니다.');
        else catIds.add(String(c.id));
      });
    }
    if (catIds.size && Array.isArray(d.items)) {
      const miss = [...new Set(d.items.map((it) => (it && typeof it === 'object' && 'cat' in it ? String(it.cat) : null)).filter((c): c is string => c != null && !catIds.has(c)))];
      if (miss.length) warn('items', `cats 에 없는 cat: ${miss.slice(0, 5).join(', ')}${miss.length > 5 ? ' …' : ''}`);
    }
    if (practice && !ids.has(practice) && !batchIds.has(practice)) warn('meta.practice', `'${practice}' 를 등록한 플러그인이 아직 없습니다. 플러그인도 함께 올리지 않으면 승인 커밋 때 검사에서 막힙니다.`);
    if (msgs.some((m) => m.level === 'error')) return res({ kind, practice: practice || undefined });
    if (!folder) folder = existingFolder(app, subject, practice) ?? practice;
    const target = `${subject}/연습/${folder}/${name.replace(/\.json$/i, '.jsx')}`;
    if (targets.has(target)) err('파일 이름', '같은 제출 안에 같은 이름의 파일이 있습니다.');
    targets.add(target);
    const replaces = existsSync(join(app.config.contentDir, target));
    if (replaces) warn('반영 위치', `이미 있는 ${target} 를 바꿉니다.`);
    return res({ kind, practice, itemCount: d.items.length, targetPath: target, replaces, output: practiceToJsx({ ...d, meta: { ...meta, practice } }, name) });
  });
}

async function readForm(c: { req: { parseBody: (o: { all: true }) => Promise<Record<string, unknown>> } }, app: AppContext): Promise<{ subject: string; files: InFile[] }> {
  let form: Record<string, unknown>;
  try { form = await c.req.parseBody({ all: true }); } catch { fail(400, 'multipart/form-data 로 subject · files 를 보내세요.'); }
  const raw = form.files;
  const list = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f);
  if (!list.length) fail(400, '파일이 없습니다(필드명 files).');
  if (list.length > app.config.uploadMaxFiles) fail(400, `한 번에 ${app.config.uploadMaxFiles}개까지 올릴 수 있습니다.`);
  const files: InFile[] = [];
  for (const f of list) {
    if (f.size > app.config.uploadMaxFileBytes) fail(413, `${f.name}: 파일이 너무 큽니다(최대 ${Math.round(app.config.uploadMaxFileBytes / 1024)}KB).`);
    files.push({ name: f.name || 'upload', text: await f.text() });
  }
  return { subject: typeof form.subject === 'string' ? form.subject : '', files };
}

const strip = ({ output: _o, ...r }: PluginChecked): PluginCheckResult => r;

function view(app: AppContext, r: Row): PluginUploadView {
  const u = get<{ username: string; nickname: string }>(app.db, 'SELECT username, nickname FROM users WHERE id = ?', r.user_id) ?? { username: '?', nickname: '?' };
  const chk = JSON.parse(r.check_result) as PluginCheckResult;
  return {
    ...chk, id: r.id, name: r.original_name, kind: r.kind, subject: r.subject, targetPath: r.target_path ?? chk.targetPath,
    status: r.status, rejectReason: r.reject_reason, decidedBy: r.decided_by, commitSha: r.commit_sha, createdAt: r.created_at, decidedAt: r.decided_at,
    user: { username: u.username, nickname: u.nickname },
  };
}
const rowOf = (app: AppContext, id: number) => get<Row>(app.db, 'SELECT * FROM plugin_uploads WHERE id = ?', id);

export interface PluginDecideResult { ok: boolean; commitSha?: string; hookOutput?: string; error?: string }
const jobs = new Map<number, { running: boolean; result?: PluginDecideResult }>();
let WAIT_MS = 60000;
export const setPluginDecideWaitMs = (ms: number) => { WAIT_MS = ms; };

/** 승인 반영: 최신 콘텐츠로 다시 검사 → 쓰기 → 커밋(훅 검사) · push. 잠금 안에서 */
async function approve(app: AppContext, id: number, admin: string): Promise<PluginDecideResult> {
  return app.lock.run(async () => {
    const r0 = rowOf(app, id);
    if (!r0 || r0.status !== 'pending') return { ok: false, error: '이미 처리된 제출입니다.' };
    const uploader = get<{ nickname: string }>(app.db, 'SELECT nickname FROM users WHERE id = ?', r0.user_id)?.nickname ?? '?';
    let target = '';
    const out = await commitContent(app, () => {
      const [chk] = checkPluginFiles(app, r0.subject, [{ name: r0.original_name, text: r0.content }]);
      if (!chk.ok || !chk.output || !chk.targetPath) return { error: '다시 검사에서 오류: ' + chk.messages.filter((m) => m.level === 'error').map((m) => `${m.where}: ${m.message}`).join(' / ') };
      target = chk.targetPath;
      const what = chk.kind === 'plugin' ? '플러그인' : '연습 데이터';
      return { writes: [{ path: target, content: chk.output }], message: `${what} 업로드: ${uploader} — ${target} (${admin} 승인)\n\nQuiz-Plugin-Upload: ${id}` };
    });
    if (out.committed) run(app.db, "UPDATE plugin_uploads SET status = 'approved', target_path = ?, decided_by = ?, commit_sha = ?, decided_at = ? WHERE id = ? AND status = 'pending'", target, admin, out.commitSha ?? null, now(), id);
    const { committed: _c, ...rest } = out;
    return rest;
  });
}

export function pluginUploadRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  r.post('/plugin-uploads/check', async (c) => {
    requireUser(c);
    const app = c.get('app');
    const { subject, files } = await readForm(c, app);
    return c.json(checkPluginFiles(app, subject, files).map(strip));
  });

  r.post('/plugin-uploads', async (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const { subject, files } = await readForm(c, app);
    const n = get<{ n: number }>(app.db, 'SELECT COUNT(*) AS n FROM plugin_uploads WHERE user_id = ? AND created_at > ?', u.id, now() - 86400000)!.n;
    if (n + files.length > PLUGIN_DAILY_FILES) fail(429, `플러그인 · 연습 데이터는 하루 ${PLUGIN_DAILY_FILES}개 파일까지 올릴 수 있습니다.`);
    const results = checkPluginFiles(app, subject, files);
    if (results.some((x) => !x.ok)) return c.json({ error: '오류가 있는 파일이 있어 제출하지 않았습니다.', results: results.map(strip) }, 400);
    const t = now();
    const ids = tx(app.db, () => results.map((x, i) => run(app.db,
      `INSERT INTO plugin_uploads (user_id, kind, subject, original_name, target_path, content, check_result, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      u.id, x.kind!, x.subject!, x.name, x.targetPath ?? null, files[i].text, JSON.stringify(strip(x)), t).id));
    return c.json({ uploads: ids.map((id) => view(app, rowOf(app, id)!)), results: results.map(strip) });
  });

  r.get('/plugin-uploads/mine', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    return c.json(all<Row>(app.db, 'SELECT * FROM plugin_uploads WHERE user_id = ? ORDER BY id DESC', u.id).map((x) => view(app, x)));
  });

  r.delete('/plugin-uploads/:id', (c) => {
    const u = requireUser(c);
    const app = c.get('app');
    const row = rowOf(app, int(c.req.param('id'), 'id'));
    if (!row || (row.user_id !== u.id && u.role !== 'admin')) fail(404, '제출을 찾을 수 없습니다.');
    if (row.status !== 'pending') fail(409, '대기 중인 제출만 취소할 수 있습니다.');
    if (jobs.get(row.id)?.running) fail(409, '반영 중인 제출입니다.');
    run(app.db, "UPDATE plugin_uploads SET status = 'cancelled', decided_at = ? WHERE id = ? AND status = 'pending'", now(), row.id);
    return c.json({ ok: true });
  });

  // ── 관리자 ──
  r.get('/admin/plugin-uploads', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const st = c.req.query('status');
    const rows = st ? all<Row>(app.db, 'SELECT * FROM plugin_uploads WHERE status = ? ORDER BY id DESC', st) : all<Row>(app.db, 'SELECT * FROM plugin_uploads ORDER BY id DESC');
    return c.json(rows.map((x) => view(app, x)));
  });

  r.get('/admin/plugin-uploads/:id', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const row = rowOf(app, int(c.req.param('id'), 'id'));
    if (!row) fail(404, '제출을 찾을 수 없습니다.');
    const v = view(app, row);
    // 대기 중이면 지금 콘텐츠 기준으로 다시 검사한 결과 · 커밋될 내용을 보여 준다
    let output: string | null = null;
    if (row.status === 'pending') {
      const [chk] = checkPluginFiles(app, row.subject, [{ name: row.original_name, text: row.content }]);
      Object.assign(v, strip(chk), { name: row.original_name });
      output = chk.output;
    }
    const tp = v.targetPath;
    let current: string | null = null;
    if (row.status === 'pending' && tp && existsSync(join(app.config.contentDir, tp))) current = readFileSync(join(app.config.contentDir, tp), 'utf8');
    const d: PluginUploadDetail = { ...v, content: row.content, output: row.kind === 'practice' ? output : null, current };
    return c.json(d);
  });

  r.post('/admin/plugin-uploads/:id/decide', async (c) => {
    const admin = requireAdmin(c);
    const app = c.get('app');
    const row = rowOf(app, int(c.req.param('id'), 'id'));
    if (!row) fail(404, '제출을 찾을 수 없습니다.');
    if (row.status !== 'pending') fail(409, '대기 중인 제출이 아닙니다.');
    if (jobs.get(row.id)?.running) fail(409, '이미 반영 중입니다. 잠시 뒤 결과를 확인하세요.');
    const b = await body(c);
    if (typeof b.approve !== 'boolean') fail(400, 'approve 는 true/false');
    if (!b.approve) {
      const reason = typeof b.reason === 'string' ? b.reason.trim().slice(0, 2000) : '';
      if (!reason) fail(400, '반려 사유가 필요합니다.');
      run(app.db, "UPDATE plugin_uploads SET status = 'rejected', reject_reason = ?, decided_by = ?, decided_at = ? WHERE id = ? AND status = 'pending'", reason, admin.nickname, now(), row.id);
      return c.json({ ok: true });
    }
    // 커밋 · push(훅 검사)가 프록시 응답 제한을 넘길 수 있어 백그라운드로 돌리고, WAIT_MS 안에 끝나면 결과를 바로 준다
    jobs.set(row.id, { running: true });
    const done = approve(app, row.id, admin.nickname).then(
      (result) => { jobs.set(row.id, { running: false, result }); return result; },
      (e) => { const result = { ok: false, error: (e as Error).message || String(e) }; jobs.set(row.id, { running: false, result }); return result; },
    );
    const res = await Promise.race([done, new Promise<null>((ok) => setTimeout(() => ok(null), WAIT_MS).unref?.())]);
    return c.json(res ?? { queued: true });
  });

  r.get('/admin/plugin-uploads/:id/decide-status', (c) => {
    requireAdmin(c);
    return c.json(jobs.get(int(c.req.param('id'), 'id')) ?? { running: false });
  });

  return r;
}
