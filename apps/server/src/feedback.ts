// 관리자 출제 도구(scope-feedback · quality-feedback)용 읽기 API — 예전엔 SSH 로 DB 를 직접 읽었다 (docs/설계_API토큰_오프라인.md 3단계)
//   GET /admin/feedback            확정(처리함) 신고 전부 + 반려된 업로드 파일(문항별 부적절 표시 · 원문 문항)
//   GET /admin/scope?subject&exam  과목목록 항목 · 지금 범위(rev 포함) · 그 시험 세트의 단원 목록 · 전역 출제 규칙
// 저장은 기존 PUT /admin/scope · PUT /admin/rules (관리자 토큰으로 허용)
import { Hono } from 'hono';
import { EXAMS, type Exam, type ItemFlag, type WritingRules } from '@quiz/core';
import { requireAdmin, type Env } from './auth.ts';
import { all } from './db.ts';
import { fail, str } from './util.ts';

interface ReportRow { id: number; item_id: string; type: string; body: string | null; snapshot: string; admin_note: string | null; resolved_at: number | null }
interface RejectRow { id: number; upload_id: number; subject: string | null; exam: string | null; title: string | null; reject_reason: string | null; reject_flags: string | null; decided_by: string | null; raw_json: string; decided_at: number | null }
interface RawQ { question?: unknown; choices?: unknown; answer?: unknown; answers?: unknown; answerIndex?: unknown; fields?: unknown; explanation?: unknown }

const nfc = (s: unknown) => String(s ?? '').normalize('NFC').trim();
const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
const parse = <T>(s: string | null, d: T): T => { try { return s ? JSON.parse(s) as T : d; } catch { return d; } };

export function feedbackRoutes(): Hono<Env> {
  const r = new Hono<Env>();

  r.get('/admin/feedback', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const { sets } = app.content.data;
    // 신고: 세트는 신고 당시 경로(snapshot.setPath)로, 문항은 질문 글이 같은 것으로 찾는다(예전 SSH 도구와 같은 판정)
    const reports = all<ReportRow>(app.db, "SELECT id, item_id, type, body, snapshot, admin_note, resolved_at FROM reports WHERE status = 'resolved' ORDER BY id").map((x) => {
      const snap = parse<Record<string, unknown>>(x.snapshot, {});
      const setPath = nfc(snap.setPath);
      const set = setPath ? sets.get(setPath) : undefined;
      const q = set?.items.find((it) => nfc(it.question) === nfc(snap.question));
      return {
        id: x.id, itemId: app.resolve(x.item_id), type: x.type, body: x.body ?? '', adminNote: x.admin_note ?? '', resolvedAt: x.resolved_at,
        setPath, subject: setPath ? setPath.split('/')[0] : '?', exam: set?.summary.exam ?? '?', unit: set?.summary.unit ?? '', title: set?.summary.title ?? '',
        topic: set?.summary.topic ?? '', category: q?.category ?? '', question: String(snap.question ?? ''), answer: snap.answer ?? null,
        explanation: String(snap.explanation ?? ''), status: !set ? '세트 없음' : q ? '' : '문항 바뀜/삭제',
      };
    });
    // 반려: 표시에 남은 질문 앞부분으로 원문 문항(정답 · 보기 · 해설)을 찾는다
    const rejects = all<RejectRow>(app.db, `SELECT f.id, f.upload_id, f.subject, f.exam, f.title, f.reject_reason, f.reject_flags, f.decided_by, f.raw_json, u.decided_at
      FROM upload_files f JOIN uploads u ON u.id = f.upload_id WHERE f.status = 'rejected' ORDER BY f.id`).map((f) => {
      const qs = (parse<{ questions?: RawQ[] }>(f.raw_json, {}).questions ?? []).filter((q) => q && typeof q === 'object');
      const flags = parse<ItemFlag[]>(f.reject_flags, []).map((fl) => {
        const head = norm(fl.question).replace(/…$/, '');
        const q = head ? qs.find((x) => norm(x.question).startsWith(head)) : undefined;
        return { ...fl, item: q ? { question: q.question, choices: q.choices, answer: q.answer, answers: q.answers, answerIndex: q.answerIndex, ...(q.fields != null ? { fields: q.fields } : {}), explanation: q.explanation } : null };
      });
      return { id: f.id, uploadId: f.upload_id, subject: f.subject ?? '?', exam: f.exam ?? '?', title: f.title ?? '', rejectReason: f.reject_reason ?? '', decidedBy: f.decided_by ?? '', decidedAt: f.decided_at, flags };
    });
    return c.json({ reports, rejects });
  });

  r.get('/admin/scope', (c) => {
    requireAdmin(c);
    const app = c.get('app');
    const subject = str(c.req.query('subject'), 'subject', { max: 100 }).normalize('NFC');
    const exam = c.req.query('exam') as Exam;
    if (!EXAMS.includes(exam)) fail(400, 'exam 은 중간고사 · 기말고사 중 하나여야 합니다.');
    const { catalog, rules, sets } = app.content.data;
    const entry = catalog.find((e) => e.subject === subject) ?? null;
    const units = [...new Set([...sets.values()].filter((s) => s.summary.subject === subject && s.summary.exam === exam)
      .sort((a, b) => a.summary.path.localeCompare(b.summary.path)).map((s) => s.summary.unit).filter(Boolean))];
    const r0: WritingRules = rules ?? { rev: 0, avoid: [] };
    return c.json({ subject, exam, entry, scope: entry?.scope?.[exam] ?? null, units, rules: r0 });
  });

  return r;
}
