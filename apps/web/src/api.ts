// API 클라이언트 (docs/설계_v2.md 14장). 타입 계약은 @quiz/core.
import type {
  Me, Manifest, SetDetail, Term, SessionSubmit, SessionResult, Analysis, SubjectPref, ReviewSummary, HomeSummary, ReviewBatch,
  LeaderboardRow, RankInfo, FileCheckResult, UploadView, ReportView, ReportType, CommentView, InviteView, AdminUserView,
  AliasCandidateView, ContentStatus, Exam, ScopePreviewRequest, ScopePreview, ScopeSaveRequest, ScopeSaveResult,
  RulesSaveRequest, RulesSaveResult, WritingRules,
  ReviewFileView, UploadVoteInput, VoteResult, ItemFlag, ApiTokenView, ApiTokenCreated,
  PluginCheckResult, PluginUploadView, PluginUploadDetail, SetStat,
  EssayStatus, EssayJobView, EssaySetStat, EssayAdminView, GpuView, LiveSummary,
  ProgressState, ProgressSummary, SetProgress,
  AskAdminView, AskItemView, AskJobView, AskKind, AskStatus, PracticeAskInput, RawAnswer, EndlessPool, EndlessSummary,
  HiddenItemView, HideInput, HideResult, HotHiddenItem,
  BattleConfig, BattlePool, BattleRoomSummary,
} from '@quiz/core';
import { lsGet, lsSet } from './lib/util.ts';

export class ApiError extends Error {
  status: number; body: unknown;
  constructor(status: number, message: string, body: unknown) { super(message); this.status = status; this.body = body; }
}

/** 401 을 받으면 부르는 콜백 (main 에서 로그인 화면으로 보냄) */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(f: () => void) { onUnauthorized = f; }

async function req<T>(method: string, path: string, body?: unknown, opts: { raw?: boolean; quiet401?: boolean; keepalive?: boolean } = {}): Promise<T> {
  const init: RequestInit = { method, credentials: 'same-origin', headers: {}, ...(opts.keepalive ? { keepalive: true } : {}) };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) { init.body = JSON.stringify(body); (init.headers as Record<string, string>)['Content-Type'] = 'application/json'; }
  const r = await fetch('/api' + path, init);
  if (opts.raw && r.ok) return (await r.text()) as unknown as T;
  const text = await r.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) {
    if (r.status === 401 && !opts.quiet401 && onUnauthorized) onUnauthorized();
    const msg = data && typeof data === 'object' && 'error' in (data as object) ? String((data as { error: unknown }).error) : `요청 실패 (${r.status})`;
    throw new ApiError(r.status, msg, data);
  }
  return data as T;
}
const enc = encodeURIComponent;
const q = (o: Record<string, string | undefined>) => '?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v != null) as [string, string][]).toString();

export const api = {
  // 계정
  login: (username: string, password: string) => req<Me>('POST', '/auth/login', { username, password }, { quiet401: true }),
  logout: () => req<unknown>('POST', '/auth/logout'),
  me: () => req<Me>('GET', '/auth/me', undefined, { quiet401: true }),
  invite: (token: string) => req<{ valid: boolean }>('GET', `/invites/${enc(token)}`, undefined, { quiet401: true }),
  register: (b: { token: string; username: string; nickname: string; password: string }) => req<Me>('POST', '/auth/register', b, { quiet401: true }),
  reset: (token: string, password: string) => req<unknown>('POST', '/auth/reset', { token, password }, { quiet401: true }),
  updateMe: (b: { nickname?: string; password?: string; currentPassword?: string }) => req<Me>('PATCH', '/me', b),
  /** 개인 API 토큰 (출제 도구용) */
  tokens: () => req<ApiTokenView[]>('GET', '/me/tokens'),
  createToken: (name: string, expiresInDays: number, scope: 'quiz' | 'admin' = 'quiz') => req<ApiTokenCreated>('POST', '/me/tokens', { name, expiresInDays, scope }),
  deleteToken: (id: number) => req<unknown>('DELETE', `/me/tokens/${id}`),
  // 콘텐츠
  manifest: () => req<Manifest>('GET', '/content/manifest'),
  set: (path: string) => req<SetDetail>('GET', '/content/set' + q({ path })),
  terms: (subject?: string, exam?: string) => req<Term[]>('GET', '/content/terms' + q({ subject, exam })),
  raw: (path: string) => req<string>('GET', '/content/raw' + q({ path }), undefined, { raw: true }),
  /** 출제 규칙 md (AI 출제 에이전트용 지시서) */
  rulesMd: (subject: string, exam: Exam) => req<string>('GET', '/rules' + q({ subject, exam }), undefined, { raw: true }),
  // 풀이
  submitSession: (s: SessionSubmit) => req<SessionResult>('POST', '/sessions', s),
  analysis: (subject: string, exam: Exam) => req<Analysis>('GET', '/me/analysis' + q({ subject, exam })),
  pins: (subject: string) => req<string[]>('GET', '/me/pins' + q({ subject })),
  setPins: (subject: string, itemIds: string[], on: boolean) => req<unknown>('PUT', '/me/pins', { subject, itemIds, on }),
  resetAnalysis: (subject: string, exam: Exam) => req<unknown>('POST', '/me/analysis/reset', { subject, exam }),
  prefs: () => req<SubjectPref[]>('GET', '/me/subject-prefs'),
  setPrefs: (subjects: SubjectPref[]) => req<SubjectPref[]>('PUT', '/me/subject-prefs', { subjects }),
  reviewSummary: (subject: string, exam: Exam) => req<ReviewSummary>('GET', '/review/summary' + q({ subject, exam })),
  home: () => req<HomeSummary>('GET', '/me/home'),
  setStats: (subject?: string) => req<SetStat[]>('GET', '/me/set-stats' + (subject ? q({ subject }) : '')),
  /** limit 없음 = 전부 */
  reviewBatch: (subject: string, exam: Exam, limit?: number) => req<ReviewBatch>('POST', '/review/batches', { subject, exam, limit }),
  /** 끝없이 풀기: 과목 · 시험의 문항(서술형 제외)과 문항별 내 기록 · 과목 화면 칸 요약 */
  endlessPool: (subject: string, exam: Exam) => req<EndlessPool>('GET', '/endless/pool' + q({ subject, exam })),
  endlessSummary: (subject: string, exam: Exam) => req<EndlessSummary>('GET', '/endless/summary' + q({ subject, exam })),
  // 이어서 풀기 (lib/progress.ts 로만 쓴다)
  progressList: () => req<ProgressSummary[]>('GET', '/me/progress'),
  progress: (path: string) => req<ProgressState>('GET', '/me/progress/set' + q({ path })),
  saveProgress: (p: SetProgress & { userId: number; base?: number }, keepalive = false) => req<{ saved: boolean; savedAt: number; conflict: boolean }>('PUT', '/me/progress/set', p, { keepalive }),
  clearProgress: (b: { userId: number; setPath: string; runId: string; savedAt: number }) => req<unknown>('POST', '/me/progress/clear', b),
  leaderboard: () => req<LeaderboardRow[]>('GET', '/leaderboard'),
  rank: (itemIds: string[]) => req<RankInfo>('POST', '/me/rank', { itemIds }),
  // 지금 공부 중 · 이번 주 열공
  live: () => req<LiveSummary>('GET', '/live'),
  // 실시간 대결 (방 · 경기는 웹소켓 lib/battle.ts)
  battleRooms: () => req<BattleRoomSummary[]>('GET', '/battle/rooms'),
  battleRoom: (no: string) => req<BattleRoomSummary>('GET', `/battle/rooms/${enc(no)}`),
  battleCreate: (c: BattleConfig) => req<{ no: string }>('POST', '/battle/rooms', c),
  battlePool: (subject: string, exam: Exam, room?: string) => req<BattlePool>('GET', '/battle/pool' + q({ subject, exam, room })),
  livePing: (b: { setPath: string } | { subject: string; exam: Exam }) => req<unknown>('POST', '/live/ping', b),
  liveLeave: () => req<unknown>('POST', '/live/leave'),
  // 서술형 AI 채점
  essayStatus: () => req<EssayStatus>('GET', '/essay/status'),
  essayGrade: (itemId: string, answer: string) => req<EssayJobView>('POST', '/essay/grade', { itemId, answer }),
  essayGiveup: (itemId: string) => req<EssayJobView>('POST', '/essay/giveup', { itemId }),
  // AI에게 물어보기
  askItem: (itemId: string, raw: RawAnswer) => req<AskItemView>('POST', '/ask/item', { itemId, raw }),
  ask: (b: { itemId: string; raw: RawAnswer; kind: AskKind; question?: string; prev?: number[] }) => req<AskJobView>('POST', '/ask', b),
  askJob: (id: number) => req<AskJobView>('GET', `/ask/jobs/${id}`),
  askReport: (id: number) => req<AskJobView>('POST', `/ask/jobs/${id}/report`, {}),
  askStatus: () => req<AskStatus>('GET', '/ask/status'),
  askPractice: (b: PracticeAskInput) => req<AskJobView>('POST', '/ask/practice', b),
  essayJob: (id: number) => req<EssayJobView>('GET', `/essay/jobs/${id}`),
  essayAppeal: (id: number, body: string) => req<EssayJobView>('POST', `/essay/jobs/${id}/appeal`, { body }),
  essayStats: () => req<EssaySetStat[]>('GET', '/me/essay-stats'),
  // 업로드
  checkUploads: (files: File[]) => { const f = new FormData(); files.forEach((x) => f.append('files', x, x.name)); return req<FileCheckResult[]>('POST', '/uploads/check', f); },
  submitUploads: (files: File[]) => { const f = new FormData(); files.forEach((x) => f.append('files', x, x.name)); return req<{ upload: UploadView; results: FileCheckResult[] }>('POST', '/uploads', f); },
  myUploads: () => req<UploadView[]>('GET', '/uploads/mine'),
  cancelUpload: (id: number) => req<unknown>('DELETE', `/uploads/${id}`),
  // 플러그인 · 연습 데이터 업로드 (관리자 승인만)
  checkPluginUploads: (subject: string, files: File[]) => { const f = new FormData(); f.append('subject', subject); files.forEach((x) => f.append('files', x, x.name)); return req<PluginCheckResult[]>('POST', '/plugin-uploads/check', f); },
  submitPluginUploads: (subject: string, files: File[]) => { const f = new FormData(); f.append('subject', subject); files.forEach((x) => f.append('files', x, x.name)); return req<{ uploads: PluginUploadView[]; results: PluginCheckResult[] }>('POST', '/plugin-uploads', f); },
  myPluginUploads: () => req<PluginUploadView[]>('GET', '/plugin-uploads/mine'),
  cancelPluginUpload: (id: number) => req<unknown>('DELETE', `/plugin-uploads/${id}`),
  // 검수 투표
  reviews: () => req<ReviewFileView[]>('GET', '/uploads/review'),
  reviewPreview: (id: number, fileId: number) => req<SetDetail>('GET', `/uploads/${id}/files/${fileId}/preview`),
  vote: (id: number, fileId: number, b: UploadVoteInput) => req<VoteResult>('PUT', `/uploads/${id}/files/${fileId}/vote`, b),
  // 신고 · 댓글
  report: (b: { itemId: string; type: ReportType; body: string; setPath: string }) => req<unknown>('POST', '/reports', b),
  myReports: () => req<ReportView[]>('GET', '/reports/mine'),
  // 나만 숨기기 (lib/hidden.ts 로만 쓴다)
  hidden: (subject?: string, exam?: Exam) => req<HiddenItemView[]>('GET', '/me/hidden' + q({ subject, exam })),
  hide: (b: HideInput) => req<HideResult>('POST', '/me/hidden', b),
  restoreHidden: (b: { itemIds: string[] } | { all: true; subject: string; exam: Exam }) => req<{ restored: number }>('POST', '/me/hidden/restore', b),
  comments: (itemId: string) => req<CommentView[]>('GET', `/items/${enc(itemId)}/comments`),
  addComment: (itemId: string, body: string) => req<CommentView>('POST', `/items/${enc(itemId)}/comments`, { body }),
  editComment: (id: number, body: string) => req<CommentView>('PATCH', `/comments/${id}`, { body }),
  deleteComment: (id: number) => req<unknown>('DELETE', `/comments/${id}`),
  // 관리자
  admin: {
    uploads: (status?: string) => req<UploadView[]>('GET', '/admin/uploads' + q({ status })),
    upload: (id: number) => req<UploadView>('GET', `/admin/uploads/${id}`),
    preview: (id: number, fileId: number) => req<SetDetail>('GET', `/admin/uploads/${id}/files/${fileId}/preview`),
    /** 판단 필요: 스냅샷 0 · 7일 경과 · 과반 승인인데 반영 실패 */
    attention: () => req<ReviewFileView[]>('GET', '/admin/uploads/attention'),
    revive: (id: number, fileId: number) => req<unknown>('POST', `/admin/uploads/${id}/files/${fileId}/revive`),
    decide: (id: number, files: { id: number; approve: boolean; reason?: string; flags?: ItemFlag[] }[]) =>
      req<{ queued?: boolean; ok?: boolean; commitSha?: string; hookOutput?: string; error?: string }>('POST', `/admin/uploads/${id}/decide`, { files }),
    decideStatus: (id: number) =>
      req<{ running: boolean; startedAt?: number; result?: { ok: boolean; commitSha?: string; hookOutput?: string; error?: string } }>('GET', `/admin/uploads/${id}/decide-status`),
    pluginUploads: (status?: string) => req<PluginUploadView[]>('GET', '/admin/plugin-uploads' + q({ status })),
    pluginUpload: (id: number) => req<PluginUploadDetail>('GET', `/admin/plugin-uploads/${id}`),
    decidePlugin: (id: number, approve: boolean, reason?: string) =>
      req<{ queued?: boolean; ok?: boolean; commitSha?: string; hookOutput?: string; error?: string }>('POST', `/admin/plugin-uploads/${id}/decide`, { approve, reason }),
    decidePluginStatus: (id: number) =>
      req<{ running: boolean; result?: { ok: boolean; commitSha?: string; hookOutput?: string; error?: string } }>('GET', `/admin/plugin-uploads/${id}/decide-status`),
    reports: (status?: string) => req<ReportView[]>('GET', '/admin/reports' + q({ status })),
    /** 많이 숨긴 문항 (HOT_HIDE_MIN 명 이상) */
    hidden: () => req<HotHiddenItem[]>('GET', '/admin/hidden'),
    updateReport: (id: number, status: string, note: string) => req<unknown>('PATCH', `/admin/reports/${id}`, { status, note }),
    bulkReports: (ids: number[], status: string, note: string, notes: Record<number, string>) => req<{ updated: number }>('POST', '/admin/reports/bulk', { ids, status, note, notes }),
    aliases: () => req<AliasCandidateView[]>('GET', '/admin/aliases'),
    decideAlias: (id: number, confirm: boolean) => req<unknown>('POST', `/admin/aliases/${id}`, { confirm }),
    invites: () => req<InviteView[]>('GET', '/admin/invites'),
    createInvite: (expiresInDays: number, maxUses: number) => req<InviteView>('POST', '/admin/invites', { expiresInDays, maxUses }),
    revokeInvite: (id: number) => req<unknown>('DELETE', `/admin/invites/${id}`),
    users: () => req<AdminUserView[]>('GET', '/admin/users'),
    setUserStatus: (id: number, status: 'active' | 'suspended') => req<unknown>('PATCH', `/admin/users/${id}`, { status }),
    resetLink: (id: number) => req<{ url: string }>('POST', `/admin/users/${id}/reset-link`),
    promoteAdmin: (id: number) => req<unknown>('POST', `/admin/users/${id}/admin`),
    deleteUser: (id: number, username: string) => req<unknown>('DELETE', `/admin/users/${id}`, { username }),
    /** 최고 관리자만 */
    setNickname: (id: number, nickname: string) => req<unknown>('PATCH', `/admin/users/${id}/nickname`, { nickname }),
    reload: () => req<unknown>('POST', '/admin/content/reload'),
    contentStatus: () => req<ContentStatus>('GET', '/admin/content/status'),
    /** 범위 미리보기: 커밋 없이 의심 문항 계산 */
    scopePreview: (b: ScopePreviewRequest) => req<ScopePreview>('POST', '/admin/scope/preview', b),
    /** 범위 저장 (커밋 · push). baseRev 가 현재 rev 와 다르면 409 */
    saveScope: (b: ScopeSaveRequest) => req<ScopeSaveResult>('PUT', '/admin/scope', b),
    /** 전역 출제 규칙 (출제규칙.json, 없으면 rev 0) */
    rules: () => req<WritingRules>('GET', '/admin/rules'),
    /** 전역 출제 규칙 저장 (커밋 · push). baseRev 가 현재 rev 와 다르면 409 */
    saveRules: (b: RulesSaveRequest) => req<RulesSaveResult>('PUT', '/admin/rules', b),
    /** 서술형 AI 채점 (최고 관리자만) */
    ask: () => req<AskAdminView>('GET', '/admin/ask'),
    setAsk: (enabled: boolean) => req<unknown>('PUT', '/admin/ask', { enabled }),
    askResume: () => req<unknown>('POST', '/admin/ask/resume', {}),
    askUser: (id: number, canOwn: boolean) => req<unknown>('PUT', `/admin/ask/users/${id}`, { canOwn }),
    askAnswer: (id: number, action: 'keep' | 'delete' | 'again') => req<unknown>('POST', `/admin/ask/jobs/${id}`, { action }),
    essay: () => req<EssayAdminView>('GET', '/admin/essay'),
    essayGpu: (range: number) => req<GpuView>('GET', `/admin/essay/gpu?range=${range}`),
    setEssay: (enabled: boolean) => req<EssayStatus>('PUT', '/admin/essay', { enabled }),
    regradeEssay: (id: number) => req<EssayJobView>('POST', `/admin/essay/jobs/${id}/regrade`),
    updateEssay: (id: number, b: { scores?: Record<string, number>; note?: string; resolve?: boolean }) => req<EssayJobView>('PUT', `/admin/essay/jobs/${id}`, b),
  },
};

// ── 세션 대기열: 전송 실패한 세션을 localStorage 에 두고 다시 보낸다 ──
const QUEUE_KEY = 'quizV2.pendingSessions';
export function pendingSessions(): SessionSubmit[] { return lsGet<SessionSubmit[]>(QUEUE_KEY, []); }
function savePending(list: SessionSubmit[]) { lsSet(QUEUE_KEY, list); }

/** 세션을 보낸다. 네트워크 · 서버 오류(5xx)면 대기열에 넣고 null. 4xx(검증 실패)는 버리고 오류를 던진다 */
export async function submitSessionQueued(s: SessionSubmit): Promise<SessionResult | null> {
  try {
    const r = await api.submitSession(s);
    void flushPending();
    return r;
  } catch (e) {
    if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 408 && e.status !== 429) throw e;
    const list = pendingSessions();
    if (!list.some((x) => x.clientSessionId === s.clientSessionId)) { list.push(s); savePending(list); }
    return null;
  }
}
let flushing = false;
export async function flushPending(): Promise<number> {
  if (flushing) return 0;
  flushing = true;
  let sent = 0;
  try {
    for (const s of pendingSessions()) {
      try {
        await api.submitSession(s);
        sent++;
        savePending(pendingSessions().filter((x) => x.clientSessionId !== s.clientSessionId));
      } catch (e) {
        if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 408 && e.status !== 429) {
          savePending(pendingSessions().filter((x) => x.clientSessionId !== s.clientSessionId)); // 검증 실패: 버림
        } else break;
      }
    }
  } finally { flushing = false; }
  return sent;
}
window.addEventListener('online', () => { void flushPending(); });
