// 콘텐츠 · API 공통 타입. 서버와 웹은 이 파일을 계약으로 삼는다(docs/설계_v2.md 13 · 14장).

export type QuestionType = 'ox' | 'choice' | 'short' | 'essay' | 'numeric';
/** 서술형을 낼 수 있는 과목 (우선 C++만 — 2026-12-04 결정). 다른 과목은 업로드 검사에서 막는다 */
export const ESSAY_SUBJECTS = ['C++프로그래밍'];
/** 계산형만 내는 과목 (2026-12-15 결정). 이 과목에 다른 유형이 있으면 업로드 검사 오류 */
export const NUMERIC_ONLY_SUBJECTS = ['확률및통계'];
/** 계산형 숫자 칸 허용오차(절대값). |입력 − 정답| ≤ 이 값이면 맞음 */
export const NUMERIC_TOLERANCE = 0.01;
/** 계산형 문제 본문에 쓸 수 있는 신뢰수준(%) · 유의수준(α). 이 밖의 값이면 업로드 경고 */
export const NUMERIC_CONFIDENCE_LEVELS = [90, 95, 99];
export const NUMERIC_ALPHAS = [0.10, 0.05, 0.01];
export type Exam = '중간고사' | '기말고사';
export const EXAMS: Exam[] = ['중간고사', '기말고사'];
export type Kind = '개념익히기' | '일반문제' | '모의고사' | '기출' | '단어집';
export const KINDS: Kind[] = ['개념익히기', '일반문제', '모의고사', '기출', '단어집'];
/** 문항 출제 난이도(출제자 예상, 3단계). 표시는 풀이 통계로 5단계(difficulty.ts) */
export type Difficulty = '기초' | '표준' | '심화';
export const DIFFICULTIES: Difficulty[] = ['기초', '표준', '심화'];

export interface Question {
  type: QuestionType;
  question: string;
  category: string;
  explanation?: string;
  hint?: string;
  id?: string;               // 고정 ID (선택)
  answer?: boolean | number | string;
  choices?: string[];
  answerIndex?: number;      // 객관식: 0-기반 정답 번호(-1 = 잘못된 정답)
  answers?: string[];        // 단답: 인정 표기(첫 번째가 대표)
  fields?: NumericField[];   // 계산형: 입력 칸(화면 순서대로)
  tables?: NumericTableValue[];   // 계산형(선택): 문제 아래 '분포표 값' 줄에 보여 줄 표 값
  // 서술형(rubric 이 있으면 서술형). 모범답안 · 기준표 · 채점 참고는 서버만 갖고, 브라우저에는 채점 결과와 함께 보낸다
  modelAnswer?: string;
  rubric?: RubricElement[];
  gradingNotes?: string;
  points?: number;           // 서술형 만점(기준표 점수 합). 브라우저용 문항에 서버가 붙인다
  displayAnswer?: string;
  source?: string;           // 출처(예: "7장 p.12") — 답 공개 후 표시
  difficulty?: Difficulty;   // 출제자 예상 난이도
  stats?: { n: number; correct: number };   // 서버: 첫 풀이 통계(사용자별 첫 시도만)
  outOfScope?: string[];     // 서버: 현재 시험 범위 밖 의심 이유(scopeIssues)
}

/** 계산형 입력 칸. 숫자 칸 = value(정답 수, 허용오차 NUMERIC_TOLERANCE), 선택 칸 = choices + answer(choices 중 하나) */
export type NumericField = NumericValueField | NumericChoiceField;
export interface NumericValueField { label: string; value: number }
export interface NumericChoiceField { label: string; choices: string[]; answer: string }
/** 계산형 분포표 값 하나 (예: { label: "t₀.₀₂₅(15)", value: 2.131 }). 채점과 무관, 표시만 */
export interface NumericTableValue { label: string; value: number }
/** 계산형 분포표 값 이름에 쓸 수 있는 꼬리 확률(z₀.₀₂₅ · t₀.₀₅(10) · χ²₀.₉₇₅ 등). 90 · 95 · 99% 의 한쪽 · 양쪽 꼬리와 그 여확률 */
export const NUMERIC_TAIL_PROBS = [0.10, 0.05, 0.025, 0.01, 0.005, 0.90, 0.95, 0.975, 0.99, 0.995];
/** 계산형 채점 결과: fields = 칸별 맞음/틀림(칸 순서대로), correct = 모든 칸이 맞음 */
export interface NumericGrade { correct: boolean; fields: boolean[] }

/** 서술형 채점 기준 요소. accept = 같은 뜻으로 인정할 표현 예, reject = 틀림으로 볼 흔한 오답 */
export interface RubricElement { id: string; criterion: string; points: number; accept?: string[]; reject?: string[] }

/** 브라우저로 보내는 문항: 문항 ID 포함 */
export interface Item extends Question { itemId: string }

export interface Term { terms: string[]; group?: string; chapter?: string; desc?: string }

export interface ParsedSet {
  filename: string;
  kind: 'quiz' | 'glossary';
  group: string;
  title: string;
  topic: string;
  unit: string;
  exam?: string;
  uploader?: string;
  scopeRev?: number;         // META.scopeRev: 출제 때 기준으로 삼은 범위 rev
  questions: Question[];
  terms: Term[];
}

// ── 과목 목록 (과목목록.json) ──
/** 시험 범위 (과목목록 항목의 scope[시험]). rev · updatedAt 은 서버가 저장할 때 정한다 */
export interface ExamScope {
  rev: number;               // 1부터, 저장할 때마다 +1
  updatedAt?: string;        // YYYY-MM-DD
  units: string[];           // META.unit 값과 정확히 일치. 비면 단원 판정 안 함
  excludedUnits?: string[];  // 관리자가 수동 분류에서 '제외'로 고른 장 외 단원 (기록용 · 판정은 units 기준). units 와 겹치면 안 됨
  include: string[];         // 표시용
  exclude: string[];         // 키워드: 공백 제거 · 소문자 후 category · topic · question 에 들어 있으면 범위 밖 의심
  avoid?: string[];          // 이 시험에서 내지 말 문제 유형 · 전역 규칙의 예외 (출제 규칙 md 에만 쓰임, 판정 안 함)
  pitfalls?: string[];       // 이 과목 · 시험에서 신고 · 반려로 반복 지적된 실수 (출제 규칙 md '자주 지적된 실수', 판정 안 함)
  trend?: string;            // 출제 경향 (표시용)
  difficultyMix?: Partial<Record<Difficulty, number>>;   // 기본 3:5:2
  note?: string;
}
/** 전역 출제 규칙 (콘텐츠 루트 출제규칙.json). 모든 과목 · 시험에 적용, 시험별 예외 · 추가는 ExamScope.avoid */
export interface WritingRules {
  rev: number;               // 1부터, 저장할 때마다 +1
  updatedAt?: string;        // YYYY-MM-DD
  avoid: string[];           // 내지 말 문제 유형 (한 줄씩, "유형 — 설명 · 예" 형식 권장)
  pitfalls?: string[];       // 신고 · 반려로 반복 지적된 문항 작성 실수 (quality-feedback 이 후보를 만들고 관리자가 승인)
  note?: string;
}
/** 관리자가 보내는 범위 (rev · updatedAt 제외) */
export type ExamScopeInput = Omit<ExamScope, 'rev' | 'updatedAt'>;
export type ScopeMap = Partial<Record<Exam, ExamScope>>;
export interface CatalogEntry {
  subject: string; grade: number; semester: 1 | 2;
  exams?: Exam[];            // 세트가 없어도 메뉴에 둘 시험(선택)
  scope?: ScopeMap;          // 시험별 범위(선택)
}
export type Catalog = CatalogEntry[];

// ── 매니페스트 (GET /api/content/manifest) ──
export interface SetSummary {
  path: string;              // 콘텐츠 루트 기준 상대 경로 (NFC), 예: 운영체제/일반문제/x.jsx
  subject: string;
  exam: Exam;
  kind: Kind;                // 분류 폴더
  title: string;
  topic: string;
  unit: string;
  questionCount: number;
  typeCounts: Record<QuestionType, number>;
  termCount: number;
  uploader?: { username: string; nickname: string | null };
  hash: string;
  scopeRev?: number;         // META.scopeRev
  suspectCount?: number;     // 범위 밖 의심 문항 수 (현재 범위 기준, 로드 때 계산)
}
export interface SubjectNode {
  subject: string;
  grade: number | null;      // null = 미분류
  semester: 1 | 2 | null;
  exams: Exam[];             // 세트(또는 용어)가 있는 시험
  scope?: ScopeMap;          // 과목목록의 시험 범위
}
export interface PluginFile { path: string; subject: string; hash: string }   // 플러그인/<과목>/N_이름.js · hash = 원문 해시(바뀌면 새로고침 안내)
export interface PracticeDataFile { path: string; subject: string } // <과목>/연습/**.jsx
export interface Manifest {
  contentVersion: string;
  subjects: SubjectNode[];
  sets: SetSummary[];
  plugins: PluginFile[];
  practiceData: PracticeDataFile[];
  /** 서버가 내보내는 웹 앱 빌드(index.html 의 /assets/index-*.js). 개발 서버 · 테스트는 null. 다르면 새로고침 안내 */
  appVersion?: string | null;
}

export interface SetDetail extends SetSummary { items: Item[]; terms: Term[] }

// ── 계정 ──
export type Role = 'admin' | 'member';
export interface Me { id: number; username: string; nickname: string; role: Role; /** 최고 관리자(관리자 임명 · 다른 사용자 닉네임 변경) */ superAdmin: boolean }

// ── 세션 (POST /api/sessions) ──
/** endless = 끝없이 풀기(10문제 묶음마다 한 세션). 같은 사용자 · 문항은 하루(한국 시간) 한 번만 점수 · 복습에 센다 */
export type SessionKind = 'set' | 'review' | 'partial' | 'endless';
/** 계산형 원래 답: 칸 순서대로. 숫자 칸 = 입력한 글(또는 수), 선택 칸 = 고른 보기 글(또는 보기 번호 0-기반), 비운 칸 = null */
export type NumericRaw = (string | number | null)[];
/** 원래 답: OX = boolean, 객관식 = 보기 번호(0-기반), 단답 = 문자열, 계산형 = 칸별 배열(NumericRaw) */
export type RawAnswer = boolean | number | string | NumericRaw | null;
export interface SessionSubmit {
  clientSessionId: string;
  kind: SessionKind;
  subject: string;
  exam: Exam;
  setPath?: string;          // kind = set
  reviewBatchId?: number;    // kind = review
  startedAt: number;
  finishedAt: number;
  /** guess = '찍었어요'. 맞은 답에서만 뜻이 있다: 점수는 그대로, 복습 일정만 틀린 것처럼 (서버가 틀린 답의 표시는 버린다)
   *  peek = '보고 풀었어요'(둘 다 오면 peek). 맞은 답에서만: 세트 점수 · 리더보드 푼 문제 수 · 열공 문항 수는 그대로,
   *  열공 정답 몫 · 리더보드 정답률 · 첫 풀이 정답률에서는 빠지고, 복습 · 끝없이 풀기 · 오답 분석에서는 틀린 문제처럼 다룬다.
   *  저장: session_answers.guessed 0 없음 · 1 찍었어요 · 2 봤음 */
  answers: { itemId: string; raw: RawAnswer; elapsedMs?: number; guess?: boolean; peek?: boolean }[];
}
export interface SessionResult {
  sessionId: number;
  duplicate: boolean;        // 이미 저장된 clientSessionId
  counted: boolean;          // 리더보드 · SRS 반영 여부
  /** 점수로 센 답 수 · 그중 맞힌 수 (끝없이 풀기는 오늘 이미 점수로 센 문항을 빼고 센다. 다른 종류는 counted 면 전부).
   *  scoredCorrect 는 열공 정답 몫이라 보고 맞힌 답은 뺀다 */
  scored: number;
  scoredCorrect: number;
  score: number;
  total: number;
  /** fields = 계산형 문항만: 칸별 맞음/틀림(문항의 fields 순서). 다른 유형은 없음 */
  results: SessionItemResult[];
}
export interface SessionItemResult { itemId: string; correct: boolean; fields?: boolean[] }

// ── 오답 분석 (GET /api/me/analysis?subject=&exam=) ──
/** peek = 보고 맞힌 답 수(wrong 에는 안 들어감) · lastPeek = 마지막 답이 보고 맞힘 */
export interface AnalysisItemStat { itemId: string; setPath: string; category: string; unit: string; n: number; wrong: number; peek: number; lastOk: boolean; lastPeek: boolean; at: number }
export interface Analysis {
  subject: string;
  exam: Exam;
  units: { unit: string; n: number; wrong: number }[];
  categories: { category: string; unit: string; n: number; wrong: number }[];
  items: AnalysisItemStat[];
  sets: { setPath: string; title: string; runs: { at: number; score: number; total: number }[] }[];
  pinned: string[];
}

// ── 복습 ──
export interface ReviewSummary { subject: string; exam: Exam; due: number }
/** 홈 요약 (GET /me/home): 과목 · 시험별 복습 수와 마지막 풀이, 최근 풀이 기록 */
export interface HomeSummary {
  due: { subject: string; exam: Exam; due: number }[];
  last: { subject: string; exam: Exam; at: number }[];
  recent: { kind: SessionKind; subject: string; exam: Exam; setPath: string | null; title: string | null; score: number; total: number; finishedAt: number }[];
}
/** 세트별 내 풀이 기록 (GET /me/set-stats): 끝까지 푼 세트 풀이(counted)만 센다 */
export interface SetStat {
  setPath: string; subject: string; exam: Exam;
  count: number; lastAt: number;
  lastScore: number; lastTotal: number;
  bestScore: number; bestTotal: number;
}
/** due = 이 목록을 만들 때 밀려 있던 전체 문항 수 (items 는 그중 고른 만큼, 오래 밀린 것부터) */
export interface ReviewBatch { batchId: number; subject: string; exam: Exam; due: number; items: (Item & { setPath: string })[] }

// ── 끝없이 풀기 (GET /endless/pool?subject=&exam=) ──
/** 범위 안 문항(서술형 · 단어집 제외)에 장(unit) · 분류(kind)를 붙인 것. 장 없는 모의고사 · 기출은 unit = '실전 (전 범위)' */
export type EndlessItem = Item & { setPath: string; unit: string; kind: Kind };
/** 문항별 내 기록(모든 풀이 종류): 푼 횟수 · 마지막 정답 여부 · 마지막에 찍어서 맞혔는지 · 보고 맞혔는지 */
export interface EndlessItemState { itemId: string; n: number; lastOk: boolean; guessed: boolean; peeked: boolean; at: number }
export interface EndlessPool { subject: string; exam: Exam; items: EndlessItem[]; state: EndlessItemState[] }
/** 과목 화면 칸용 요약 (GET /endless/summary) */
export interface EndlessSummary { total: number; todo: number; wrong: number; guessed: number; peeked: number }
/** 끝없이 풀기로 하루에 이만큼 이상 풀면 연속 공부 일수로 인정 */
export const ENDLESS_STREAK_MIN = 10;
/** 끝없이 풀기 한 세션(묶음)의 문항 수 */
export const ENDLESS_BUNDLE = 10;

// ── 리더보드 ──
export interface LeaderboardRow { nickname: string; solved: number; accuracy: number; attempts: number; correct: number }
/** 풀이 화면의 순위 안내: 내 순위와 바로 앞 · 뒤 사람(푼 문제 수 기준), 보낸 문항 중 내가 아직 안 푼 것 */
export interface RankNeighbor { rank: number; nickname: string; solved: number }
export interface RankInfo { total: number; me: RankNeighbor | null; ahead: RankNeighbor | null; behind: RankNeighbor | null; newItemIds: string[] }

// ── 지금 공부 중 · 이번 주 열공 (GET /live) ──
/** 풀이 화면을 열어 둔 사람(나는 빼고). setPath 가 없으면 오늘의 복습 */
/** battle = 대결 방에 있는 사람(방 번호 · 지금 문항(0 = 대기실) · 문항 수 · 방 인원) */
export interface LivePresence { nickname: string; subject: string; exam: Exam; setPath: string | null; since: number; battle?: { roomNo: string; qi: number; total: number; players: number } }
/** 오늘(한국 시간) 이 과목을 끝까지 푼 사람: 마지막으로 끝낸 시각 · 푼 문항 수 */
export interface LiveToday { nickname: string; subject: string; exam: Exam; at: number; items: number }
/** 이번 주 열공 점수 = 푼 문항 + 맞힌 문항 + 이번 주 안의 연속 공부 하루당 10점. streak = 하루 한 세트 이상(또는 끝없이 풀기 10문제 이상) 연속 일수.
 *  끝없이 풀기는 같은 문항을 하루 한 번만 센다 */
export interface WeeklyRow { nickname: string; score: number; items: number; correct: number; streak: number; online: boolean; me: boolean }
/** 열린 대결 방(목록에 보이는 방만): 과목 화면 '대결 방 n개 열림' 카드용 */
export interface LiveBattleRoom { no: string; subject: string; exam: Exam; playing: boolean; count: number; max: number }
export interface LiveSummary { now: LivePresence[]; today: LiveToday[]; week: WeeklyRow[]; weekStart: number; battles?: LiveBattleRoom[] }

// ── 과목 표시 설정 ──
export interface SubjectPref { subject: string; hidden: boolean }

// ── 업로드 ──
export interface UploadMeta {
  subject: string; exam: Exam; kind: Kind; title: string;
  unit?: string; topic?: string; grade?: number; semester?: 1 | 2;
  scopeRev?: number;         // 출제 기준 범위 rev (현재 rev 와 다르면 경고)
  rulesRev?: number;         // 출제 기준 전역 출제 규칙 rev (출제규칙.json, 지금 rev 보다 낮으면 경고 · JSX 에는 안 남김)
  replaces?: string;         // 교체 업로드: 바꿀 기존 세트 경로(예: 운영체제/일반문제/x.jsx). 승인되면 그 파일을 덮어쓴다
}
/** 교체 업로드 대상(기존 세트) — 서버가 콘텐츠에서 찾아 준다 */
export interface ReplaceTarget {
  path: string; subject: string; kind: Kind; exam?: string; uploader?: string;
  questions: Question[];
}
/** 교체 업로드 비교 결과 (검수 화면 표시용) */
export interface ReplaceDiff {
  path: string;
  kept: number; changed: number; added: number; removed: number;
  /** 바뀐 · 새 · 빠진 문항. no = 업로드 파일 안 번호(빠진 문항은 원본 번호) */
  changes: { kind: 'changed' | 'added' | 'removed'; no: number; before?: string; after?: string }[];
}
export interface UploadJson { meta: UploadMeta; questions?: Record<string, unknown>[]; terms?: Term[] }
export interface CheckMessage { level: 'error' | 'warn'; where: string; message: string }
export interface FileCheckResult {
  name: string;
  ok: boolean;               // 오류 없음
  messages: CheckMessage[];
  subject?: string; exam?: Exam; kind?: Kind; title?: string;
  newSubject?: { grade: number; semester: 1 | 2 } | null;
  questionCount?: number; termCount?: number;
  replace?: ReplaceDiff;     // 교체 업로드면 원본과 비교한 결과
}
export type UploadFileStatus = 'pending' | 'approved' | 'rejected';
export interface UploadFileView extends FileCheckResult {
  id: number; status: UploadFileStatus; rejectReason: string | null; rejectFlags: ItemFlag[]; targetPath: string | null;
  vote?: UploadVoteTally;    // 사용자 투표 진행 (설계 8장)
}
export interface UploadView {
  id: number; status: 'pending' | 'done' | 'cancelled';
  createdAt: number; decidedAt: number | null; commitSha: string | null;
  user: { username: string; nickname: string };
  files: UploadFileView[];
}

// ── 업로드 검수 투표 (설계 8.3) ──
/** 투표권자 = 업로드 시점에 최근 ACTIVE_DAYS 일 안에 활동한 사용자(올린 사람 제외) 수. 과반 = voters/2 초과 */
export const UPLOAD_ACTIVE_DAYS = 14;
/** 업로드 후 이 기간 안에 결정되지 않으면 관리자 '판단 필요' 목록에 오른다 */
export const UPLOAD_VOTE_DAYS = 7;
export interface UploadVoteTally {
  voters: number | null;     // 스냅샷(분모). null = 투표 도입 전 제출
  approve: number; reject: number;
  decidedBy: string | null;  // '사용자 투표' | 관리자 닉네임
  needsAdmin: boolean;       // 스냅샷 0 · 7일 경과 · 과반 승인인데 반영 실패
  deadline: number;          // 이 시각이 지나면 판단 필요
}
export interface UploadVoteInput { approve: boolean; reasonType?: ReportType; reason?: string; flags?: ItemFlag[] }
/** 미리 풀어보기에서 '부적절'로 표시한 문항 하나 (반려 사유에 붙는다). no = 세트 안 1부터 번호, question = 질문 앞부분 */
export interface ItemFlag { itemId: string; no: number; question: string; type: ReportType; note: string }
export const FLAG_LIMITS = { count: 200, question: 120, note: 300 } as const;
/** 표시 목록 → 사람이 읽는 줄들 ("3번 [정답 오류] 메모") */
export function formatFlags(flags: ItemFlag[]): string {
  return [...flags].sort((a, b) => a.no - b.no).map((f) => `${f.no}번 [${f.type}]${f.note ? ' ' + f.note : ''}`).join('\n');
}
/** 검수 목록 한 줄 = 세트(파일) 하나 */
export interface ReviewFileView extends UploadFileView {
  uploadId: number; createdAt: number;
  uploader: { nickname: string };
  mine: boolean;             // 내가 올림(투표 불가)
  myVote: UploadVoteInput | null;
  vote: UploadVoteTally;
  reasons: { type: string; body: string; flags: ItemFlag[] }[];   // 반려 표 사유(익명)
  avoid: { global: string[]; exam: string[] };   // 내지 말 문제 유형: 출제규칙.json · 이 시험 범위의 avoid (검수 체크리스트)
}
export interface VoteResult { vote: UploadVoteTally; decided: 'approved' | 'rejected' | null; commitSha?: string; hookOutput?: string; error?: string }

// ── 신고 · 댓글 ──
export type ReportType = '정답 오류' | '해설 오류' | '오타' | '중복' | '범위 밖' | '지엽적 문제' | '출제 방향 다름'
  | '문제 모호함' | '보기 부실' | '정답 노출' | '해설 부족' | '출처 오류' | '난이도 부적절' | '기타';
export const REPORT_TYPES: ReportType[] = ['정답 오류', '해설 오류', '오타', '중복', '범위 밖', '지엽적 문제', '출제 방향 다름',
  '문제 모호함', '보기 부실', '정답 노출', '해설 부족', '출처 오류', '난이도 부적절', '기타'];
/** 유형 설명 (표시 · 신고 화면의 도움말) — 모든 유형에 둔다. 신고 화면은 앞에 '예: ' 를 붙이므로 예시 문장 형태로 */
export const REPORT_TYPE_HELP: Record<ReportType, string> = {
  '정답 오류': '표시된 정답이 틀림 · 다른 보기나 답도 맞음',
  '해설 오류': '해설 내용이 틀렸거나 정답과 맞지 않음',
  '오타': '글자 · 띄어쓰기 · 코드 기호가 잘못됨 (뜻은 통함)',
  '중복': '같은 세트나 다른 세트에 사실상 같은 문제가 있음',
  '범위 밖': '이번 시험 범위가 아닌 장 · 주제, 교수님이 안 낸다고 한 부분',
  '지엽적 문제': '수업 참고자료(더 읽을거리 · 링크 · 책 · 영상)로만 소개된 내용, 단축키 · 메뉴 위치, 과제에서만 쓴 파일명, 수업 운영 정보처럼 시험에 안 나올 내용',
  '출제 방향 다름': '범위 안이지만 실제 시험 경향과 다름 · 이해 대신 단순 암기를 물음 · 코드 분석 대신 용어 맞히기',
  '문제 모호함': '조건이 빠졌거나 해석에 따라 답이 갈림',
  '보기 부실': '오답 보기가 너무 뻔함 · 보기끼리 겹침 · 정답이 둘 이상',
  '정답 노출': '질문이나 다른 문항이 답을 알려 줌',
  '해설 부족': '해설이 없거나 왜 그런지 설명이 안 됨',
  '출처 오류': '출처 쪽수 · 자료가 틀림',
  '난이도 부적절': '표시된 난이도와 실제가 다름 · 너무 쉬움/어려움',
  '기타': '위 유형에 없는 문제 — 설명에 무엇이 잘못됐는지 적어 주세요',
};
export interface ReportView {
  id: number; itemId: string; type: ReportType; body: string;
  snapshot: { question: string; answer: unknown; explanation?: string; setPath: string };
  status: 'open' | 'resolved' | 'dismissed'; adminNote: string | null;
  createdAt: number; resolvedAt: number | null; reporter: string;
}
export interface CommentView { id: number; itemId: string; nickname: string; mine: boolean; body: string; createdAt: number; updatedAt: number | null }

// ── 나만 숨기기: 문항을 내 화면에서만 뺀다(레포 원본 · 다른 사람은 그대로) ──
export type HideReason = '범위 밖' | '지엽적' | '정답 이상' | '문제 모호' | '그냥 싫음';
export const HIDE_REASONS: HideReason[] = ['범위 밖', '지엽적', '정답 이상', '문제 모호', '그냥 싫음'];
/** '관리자에게도 신고'를 켰을 때 만들 신고 유형. null = 신고하지 않음 */
export const HIDE_REPORT_TYPE: Record<HideReason, ReportType | null> = {
  '범위 밖': '범위 밖', '지엽적': '지엽적 문제', '정답 이상': '정답 오류', '문제 모호': '문제 모호함', '그냥 싫음': null,
};
/** 같은 문항을 이만큼 이상이 숨기면 관리자 '많이 숨긴 문항'에 올린다 */
export const HOT_HIDE_MIN = 3;
export const HIDE_NOTE_MAX = 500;
export interface HideInput { itemId: string; reason: HideReason; note?: string; report?: boolean }
/** 내가 숨긴 문항. itemId = 지금 콘텐츠의 ID(별칭을 따라감), origId = 숨길 때의 ID */
export interface HiddenItemView {
  itemId: string; origId: string; subject: string; exam: Exam; setPath: string; setTitle: string; unit: string;
  question: string; reason: HideReason; note: string; reported: boolean; createdAt: number;
  /** 숨긴 뒤 문항이 고쳐져 ID 가 바뀜 */ changed: boolean;
  /** 지금 콘텐츠에 없음(세트 삭제 등) */ gone: boolean;
}
export interface HideResult { item: HiddenItemView; reportId: number | null }
/** 관리자: 많이 숨긴 문항 (누가 숨겼는지는 보내지 않는다) */
export interface HotHiddenItem {
  itemId: string; subject: string; exam: string; setPath: string; setTitle: string; no: number | null; question: string;
  users: number; reasons: { reason: HideReason; n: number }[]; reported: number; notes: string[]; lastAt: number; gone: boolean;
}

// ── 서술형 AI 채점 (설계: ~/.local/share/quiz-tools/cpp-essay-test/PROCESS.md) ──
/** 채점기 상태. available = 켜져 있고(enabled) 집 PC 채점기가 연결됨(online) */
export interface EssayStatus { enabled: boolean; online: boolean; available: boolean }
export type EssayVerdict = '맞음' | '부분' | '틀림';
export interface EssayElementResult { id: string; criterion: string; points: number; score: number; verdict: EssayVerdict; quote: string; reason: string }
export type EssayJobStatus = 'pending' | 'grading' | 'done' | 'error';
/** 채점 작업 하나. done 이면 결과 · 모범답안 · 출처가 붙는다 */
export interface EssayJobView {
  id: number; itemId: string; setPath: string | null; status: EssayJobStatus;
  answer: string; createdAt: number; doneAt: number | null;
  max: number; total: number | null;
  elements: EssayElementResult[]; feedback: string;
  modelAnswer: string | null; source: string | null;
  model: string | null; sec: number | null; error: string | null;
  appeal: string | null; appealStatus: 'open' | 'resolved' | null; adminNote: string | null;
}
/** 세트별 내 서술형 점수 (문항마다 마지막 완료 채점) */
export interface EssaySetStat { setPath: string; graded: number; total: number; max: number; lastAt: number }
/** 최고 관리자 화면 */
export interface EssayAdminView extends EssayStatus {
  lastSeen: number | null; host: string | null; model: string | null; loaded: boolean | null;
  pending: number; today: number; avgSec: number | null; openAppeals: number;
  subjects: string[]; essayItems: number;
  updatedAt: number | null; updatedBy: string | null;
  recent: (EssayJobView & { nickname: string; question: string })[];
}

/** 관리자 → AI 채점 → 그래픽카드 (GET /api/admin/essay/gpu?range=분). 채점기가 2초마다 재어 6초마다 보낸 값, 서버 메모리에 2시간 */
export interface GpuSample { t: number; util: number | null; mem: number | null; temp: number | null; power: number | null; fan: number | null; clock: number | null }
export interface GpuModel { name: string; size: number | null; vram: number | null; expiresAt: number | null }
export interface GpuView {
  online: boolean; grading: number;           // 채점기 연결 · 지금 채점 중인 작업 수
  name: string | null; driver: string | null; memTotal: number | null; powerLimit: number | null; // memTotal · mem 은 MiB
  at: number | null;                          // 마지막 측정 시각 (없으면 한 번도 못 받음)
  cur: GpuSample | null; models: GpuModel[];  // models: ollama 에 올라간 모델 (size · vram 은 바이트, ollama 가 알려 준 값이라 틀릴 수 있음)
  ollamaMem: number | null;                   // nvidia-smi 로 잰 ollama 프로세스 실제 VRAM (MiB). 채점기에 --pid=host 가 없으면 null
  range: number; hist: GpuSample[];           // range 분 동안 (구간마다 최댓값, 최대 150개)
}

// ── 관리자 ──
export interface InviteView { id: number; url: string | null; expiresAt: number; maxUses: number; usedCount: number; revoked: boolean; createdAt: number }
/** 출제 양식 (GET /api/rules?subject=&exam=&format=json) — 출제 도구가 과목 × 시험마다 캐시하는 단위. ETag 로 대조 */
export interface RulesForm {
  subject: string; exam: Exam;
  md: string;                       // format 없이 받는 출제 규칙 md 와 같음
  rulesRev: number | null; scopeRev: number | null;
  avoid: string[]; pitfalls: string[];   // 전역 + 이 시험
  entry: CatalogEntry | null;       // 과목목록 항목(grade · semester · 모든 시험의 scope). 과목목록에 없으면 null
  rubric: string;                   // 난이도 기준표 md (DIFFICULTY_RUBRIC_MD)
}
/** 개인 API 토큰 (GET /api/me/tokens). 원문은 발급 응답(ApiTokenCreated.token)에만 한 번 */
export type ApiTokenScope = 'quiz' | 'admin';
export interface ApiTokenView { id: number; name: string; hint: string; scope: ApiTokenScope; createdAt: number; expiresAt: number; lastUsedAt: number | null; expired: boolean }
export interface ApiTokenCreated extends ApiTokenView { token: string }
export interface AdminUserView { id: number; username: string; nickname: string; role: Role; superAdmin: boolean; status: 'active' | 'suspended'; createdAt: number }
export interface AliasCandidateView { id: number; oldId: string; newId: string; similarity: number; setPath: string; oldQuestion: string; newQuestion: string; status: 'open' | 'confirmed' | 'dismissed' }
/** 범위 미리보기 (POST /api/admin/scope/preview {subject, exam, scope}) — 커밋 없이 의심 문항 계산 */
export interface ScopePreviewRequest { subject: string; exam: Exam; scope: ExamScopeInput }
export interface ScopePreview {
  subject: string; exam: Exam;
  suspectCount: number;
  sets: { path: string; title: string; suspects: { itemId: string; question: string; reasons: string[] }[] }[];   // 의심 문항이 있는 세트만
}
/** 범위 저장 (PUT /api/admin/scope {subject, exam, scope, baseRev}) — baseRev = 편집을 시작한 rev(없으면 0). 다르면 409 */
export interface ScopeSaveRequest extends ScopePreviewRequest { baseRev: number }
export interface ScopeSaveResult { ok: boolean; rev?: number; commitSha?: string; hookOutput?: string; suspectCount?: number; error?: string }
/** 관리자 전역 출제 규칙 저장 (PUT /api/admin/rules). rev · updatedAt 은 서버가 정한다 */
export interface RulesSaveRequest { rules: { avoid: string[]; pitfalls?: string[]; note?: string }; baseRev: number }
export type RulesSaveResult = Omit<ScopeSaveResult, 'suspectCount'>;
export interface ContentStatus { head: string; contentVersion: string; lastWebhook: { at: number; delivery: string; result: string } | null; pullWarning: { at: number; output: string } | null; loadErrors: { path: string; error: string }[] }

/** API 오류 응답 본문 */
export interface ApiError { error: string; details?: unknown }

// ── 플러그인 · 연습 데이터 업로드 (관리자 승인만, 투표 없음) ──
/** plugin = 플러그인/<과목>/N_이름.js 원문 · practice = 연습 문항 데이터 JSON(서버가 <과목>/연습/<폴더>/N_이름.jsx 로 바꿔 커밋) */
export type PluginUploadKind = 'plugin' | 'practice';
export type PluginUploadStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export interface PluginCheckResult {
  name: string; ok: boolean; messages: CheckMessage[];
  kind?: PluginUploadKind; subject?: string; targetPath?: string;
  /** 이미 있는 파일을 바꾸는가 */
  replaces?: boolean;
  /** 연습 데이터: 연습 id · 문항 수 */
  practice?: string; itemCount?: number;
}
export interface PluginUploadView extends PluginCheckResult {
  id: number; status: PluginUploadStatus;
  rejectReason: string | null; decidedBy: string | null; commitSha: string | null;
  createdAt: number; decidedAt: number | null;
  user: { username: string; nickname: string };
}
/** 관리자 상세: 올린 원문 · 커밋될 내용 · (바꾸는 경우) 지금 파일 */
export interface PluginUploadDetail extends PluginUploadView { content: string; output: string | null; current: string | null }
/** 연습 데이터 업로드 JSON 형식 */
export interface PracticeUploadJson {
  meta: { practice: string; subject?: string; folder?: string; title?: string };
  cats?: { id: string | number; name: string }[];
  items: Record<string, unknown>[];
}

// ── AI에게 물어보기 (설계 5.5) ──
/** 버튼 질문. own = 직접 입력한 질문(권한이 있는 사람만, 답을 공유하지 않음) */
export type AskKind = 'why_wrong' | 'why_right' | 'easier' | 'example' | 'others' | 'own' | PracticeAskKind;
/** 연습 메뉴 질문 (2026-12-17). 채점 전: where · term, 채점 뒤: wrong · easier · formula · more. 답은 저장 · 공유하지 않는다 */
export type PracticeAskKind = 'p_where' | 'p_term' | 'p_wrong' | 'p_easier' | 'p_formula' | 'p_more';
export const PRACTICE_ASK_BEFORE: PracticeAskKind[] = ['p_where', 'p_term'];
export const PRACTICE_ASK_AFTER: PracticeAskKind[] = ['p_wrong', 'p_easier', 'p_formula', 'p_more'];
export const ASK_LABELS: Record<Exclude<AskKind, 'own'>, string> = {
  why_wrong: '왜 틀렸어?', why_right: '왜 이게 정답이야?', easier: '더 쉽게 설명해 줘', example: '예시로 설명해 줘', others: '다른 보기는 왜 틀려?',
  p_where: '어디서부터 풀지 모르겠어', p_term: '이 용어가 뭐야?',
  p_wrong: '왜 틀렸어?', p_easier: '풀이를 더 쉽게', p_formula: '이 식은 왜 이렇게 돼?', p_more: '숫자만 바꿔서 한 문제 더',
};
/** 연습 화면 글을 보낼 때 최대 길이 (브라우저가 이 안으로 줄여 보낸다) */
export const PRACTICE_ASK_MAX_CONTEXT = 4000;
/** 연습 메뉴 질문 보내기 */
export interface PracticeAskInput {
  practice: string; subject: string; title: string; graded: boolean; context: string;
  kind: PracticeAskKind | 'own'; question?: string; prev?: number[];
}
export const ASK_MAX_QUESTION = 300;
/** on = 물어볼 수 있음 · busy = 집 PC가 다른 작업 중(기다리면 됨) · rest = 잇따라 실패해 쉬는 중 · stopped = 관리자가 다시 켜야 함 · offline = 집 PC 꺼짐 · off = 관리자가 끔 */
export type AskState = 'on' | 'busy' | 'rest' | 'stopped' | 'offline' | 'off';
export interface AskStatus { state: AskState; available: boolean; until: number | null; canOwn: boolean }
export type AskJobStatus = 'pending' | 'working' | 'done' | 'error' | 'deleted';
export interface AskJobView {
  id: number; itemId: string; kind: AskKind; question: string; status: AskJobStatus;
  answer: string | null; error: string | null;
  ahead: number;             // 앞에서 기다리는 질문 수
  waiting: boolean;          // 집 PC가 다른 작업이 끝나기를 기다리는 중
  createdAt: number;
  reported: boolean;         // 내가 '이 답 이상해요'를 눌렀는가
}
/** 문항을 열었을 때: 누를 수 있는 버튼 · 저장된 답이 있는지 · 이 문항에서 내가 직접 물어본 것 */
export interface AskItemView { status: AskStatus; options: { kind: Exclude<AskKind, 'own'>; label: string; ready: boolean }[]; own: AskJobView[] }
export interface AskReportView { id: number; itemId: string; subject: string; item: string; wrong: string; kind: AskKind; question: string; answer: string; reporters: string[]; createdAt: number; own: boolean }
export interface AskAdminView {
  status: AskStatus; enabled: boolean; online: boolean; lastSeen: number | null; host: string | null;
  fails: number;             // 잇따라 실패한 수
  lastError: { reason: string; at: number } | null;
  ok24: number; bad24: number; avgSec: number | null; pending: number; saved: number;
  reports: AskReportView[];
  users: { id: number; nickname: string; username: string; superAdmin: boolean; canOwn: boolean }[];
  updatedAt: number | null; updatedBy: string | null;
}
