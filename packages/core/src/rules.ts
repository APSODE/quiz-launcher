// 출제 규칙: 전역 "내지 말 것"(콘텐츠 루트 출제규칙.json) + 시험 범위 + 난이도 기준 + 양식 → AI 출제 에이전트용 md 한 장.
// 웹 "🤖 출제 규칙 받기"(GET /api/rules)와 CLI 도구가 같은 buildWritingRules 를 쓴다.
import { MIXED_UNIT_KINDS } from './scope.ts';
import { DIFFICULTIES, ESSAY_SUBJECTS, NUMERIC_ONLY_SUBJECTS, type Catalog, type Exam, type WritingRules, type ExamScope } from './types.ts';
import { CONCEPT_DIFFICULTY_MIX, DEFAULT_DIFFICULTY_MIX } from './difficulty.ts';

const RULES_KEYS = new Set(['rev', 'updatedAt', 'avoid', 'pitfalls', 'note']);

/** 출제규칙.json 검사 · 정규화. 잘못되면 rules = null + 오류. requireRev = false 면 관리자 입력처럼 rev 없이도 받는다(rev = 0) */
export function validateWritingRules(v: unknown, opts: { requireRev?: boolean } = {}): { rules: WritingRules | null; errors: string[] } {
  const errors: string[] = [];
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { rules: null, errors: ['객체여야 합니다'] };
  const o = v as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!RULES_KEYS.has(k)) errors.push(`모르는 필드: ${k}`);
  if (opts.requireRev !== false || o.rev !== undefined) {
    if (!Number.isInteger(o.rev) || (o.rev as number) < 1) errors.push('rev 는 1 이상의 정수');
  }
  if (o.updatedAt !== undefined && (typeof o.updatedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.updatedAt))) errors.push('updatedAt 은 "YYYY-MM-DD"');
  let avoid: string[] = [];
  if (o.avoid !== undefined) {
    if (!Array.isArray(o.avoid) || o.avoid.some((s) => typeof s !== 'string' || !s.trim())) errors.push('avoid 는 비어 있지 않은 문자열 배열');
    else avoid = [...new Set(o.avoid.map((s: string) => s.normalize('NFC').trim()))];
  }
  const rules: WritingRules = { rev: (o.rev as number | undefined) ?? 0, avoid };
  if (o.pitfalls !== undefined) {
    if (!Array.isArray(o.pitfalls) || o.pitfalls.some((s) => typeof s !== 'string' || !s.trim())) errors.push('pitfalls 는 비어 있지 않은 문자열 배열');
    else if (o.pitfalls.length) rules.pitfalls = [...new Set(o.pitfalls.map((s: string) => s.normalize('NFC').trim()))];
  }
  if (typeof o.updatedAt === 'string') rules.updatedAt = o.updatedAt;
  if (o.note !== undefined) {
    if (typeof o.note !== 'string') errors.push('note 는 문자열');
    else if (o.note.trim()) rules.note = o.note.trim();
  }
  return errors.length ? { rules: null, errors } : { rules, errors };
}

/** 출제규칙.json 원문 (키 순서 고정 · 끝 줄바꿈) */
export function formatWritingRules(r: WritingRules): string {
  const o: Record<string, unknown> = { rev: r.rev };
  if (r.updatedAt) o.updatedAt = r.updatedAt;
  o.avoid = r.avoid;
  if (r.pitfalls?.length) o.pitfalls = r.pitfalls;
  if (r.note) o.note = r.note;
  return JSON.stringify(o, null, 2) + '\n';
}

/** 난이도 3단계 기준표 (출제 · 난이도 판정 공용) */
export const DIFFICULTY_RUBRIC_MD = `# 난이도 3단계 기준표 (기초 · 표준 · 심화)

## 기준
- **기초**: 정의·용어·사실 하나를 그대로 떠올리면 풀린다(단순 회상, 원천의 한 줄).
  - 예) 용어 이름 대기, 교재 문장 그대로인 OX, 약어 풀네임.
- **표준**: 개념을 상황에 적용하거나 비슷한 개념 둘 이상을 연결·구분해야 한다, 흔한 오해(대표적인 함정)를 가려내야 한다, 또는 공식 한 번으로 끝나는 정형 계산 1회.
  - 예) 예방·회피 기법 구분, "불안전 상태 = 교착상태" 같은 대표 오개념 OX, Need = Max − Allocated 한 번 계산.
- **심화**: 여러 개념을 결합해야 한다, 여러 단계 계산(중간값을 다시 써야 함), 또는 정의를 살짝 비튼 함정·예외·경계 조건을 알아채야 한다.
  - 예) 은행가 알고리즘 안전 순서 전체 구하기, 조건 하나만 바꾼 상황에서 결과 판단.

## 판정 규칙
- 문제·정답·해설에 실제로 드러난 풀이 과정만 본다. 주제가 어렵게 들려도 답이 용어 하나 회상이면 기초.
- 유형 자체로 가산·감산하지 않는다(OX도 비튼 함정이면 심화, 단답도 계산이 여러 단계면 심화).
- 애매하면 낮은 쪽이 아니라 기준에 더 가까운 쪽을 고른다. 세 단계 모두 실제로 쓰일 수 있다.
`;

/** 문항 양식 · 좋은 문제 기준 · 업로드 JSON (docs/업로드_양식.md 4~6장 요약. 콘텐츠 샌드박스엔 docs/ 가 없어 코드에 둔다) */
export const questionGuideMd = (metaExample: string): string => `### 업로드 JSON 형식

파일 하나 = 세트 하나. 최상위에는 \`meta\` · \`questions\` · \`terms\` 만 둔다(\`questions\` · \`terms\` 중 하나는 비어 있지 않아야 함).

| meta 필드 | 필수 | 값 |
|---|---|---|
| \`subject\` | ✅ | 과목명 (기존 과목과 한 글자도 다르지 않게) |
| \`exam\` | ✅ | \`"중간고사"\` 또는 \`"기말고사"\` |
| \`kind\` | ✅ | \`"개념익히기"\` · \`"일반문제"\` · \`"모의고사"\` · \`"기출"\` · \`"단어집"\` (단어집이면 terms 필수) |
| \`title\` | ✅ | 세트 제목 (예: \`"7장 메모리 관리 혼합 30문제"\`) |
| \`unit\` | | 장 · 단원. 아래 '\`unit\` 에 쓸 값' 표대로 |
| \`topic\` | | 부제 |
| \`grade\` · \`semester\` | 새 과목만 | 학년(1 이상 정수) · 학기(1 또는 2). 기존 과목이면 빼기 |
| \`scopeRev\` | | 기준으로 삼은 시험 범위 rev (이 문서 맨 위 머리말의 범위 rev. 없으면 빼기) |
| \`rulesRev\` | | 기준으로 삼은 출제 규칙 rev (이 문서 맨 위 머리말의 규칙 rev) |

#### \`unit\` 에 쓸 값

| 세트 종류 | 한 단원만 다룸 | 여러 단원을 섞음 |
|---|---|---|
| 개념익히기 · 일반문제 | 그 단원(꼭 적는다 — 없으면 경고) | 섞지 않는다. 단원마다 세트를 나눈다 |
| 모의고사 | 그 단원 | \`"모의고사"\` |
| 기출 | 그 단원 | \`"기출"\` |
| 단어집 | 그 단원 | \`unit\` 을 뺀다 |

단원은 '시험 범위' 절의 단원 목록에 있는 표기를 한 글자도 바꾸지 않고 쓴다. 목록이 없으면 수업 자료의 장 이름(예 \`"7장"\`)을 쓴다.

#### 예시

\`meta\` (이 시험 기준 — \`kind\` · \`title\` · \`unit\` 은 만드는 세트에 맞게 바꾼다):

\`\`\`json
${metaExample}
\`\`\`

\`questions\` · \`terms\` (모양만 보는 예시, 내용은 운영체제). 실제 파일에는 위 \`meta\` 와 함께 한 객체에 넣는다:

\`\`\`json
{
  "questions": [
    { "category": "페이징", "question": "페이징은 외부 단편화가 생기지 않는다.", "answer": true, "explanation": "고정 크기 프레임에 나눠 담아 외부 단편화가 없다(내부 단편화는 생길 수 있다).", "source": "8장 p.12", "difficulty": "기초" },
    { "category": "페이지 교체", "question": "Belady의 이상 현상이 생길 수 있는 교체 알고리즘은?", "choices": ["LRU", "FIFO", "OPT", "LFU"], "answer": 1, "explanation": "FIFO는 프레임을 늘려도 페이지 부재가 늘 수 있다.", "source": "9장 p.20", "difficulty": "표준" },
    { "category": "주소 변환", "question": "페이지 크기 4KB, 논리 주소 0x3A7F 의 페이지 번호는? (10진수 숫자만)", "answers": ["3"], "explanation": "0x3A7F ÷ 0x1000 = 3 (나머지 0xA7F 가 오프셋).", "source": "8장 p.15", "difficulty": "표준" }
  ],
  "terms": [
    { "terms": ["TLB", "변환 색인 버퍼", "Translation Lookaside Buffer"], "group": "8장", "desc": "페이지 테이블 항목을 캐시해 주소 변환을 빠르게 하는 하드웨어" }
  ]
}
\`\`\`

### 문항 유형 (따로 적지 않는다 — 모양으로 자동 판별, 계산형만 \`"type": "numeric"\`)

- **OX**: \`answer\` 가 따옴표 없는 \`true\` / \`false\`. 한 문장에 판단할 사실은 하나. 참 · 거짓 비율 40~60%.
- **객관식**: \`choices\` 배열(보기 4개) + \`answer\` 는 **0부터 세는 번호**. 보기 앞에 \`①\` · \`1.\` 같은 번호 금지, 같은 보기 두 번 금지. 정답 위치(0~3)를 고르게. 오답은 같은 범주의 그럴듯한 것, 사실 맞는 오답 금지, "모두 옳다" · "정답 없음" 금지.
- **단답**: \`answers\` 에 인정할 표기를 전부(띄어쓰기 유무 · 약어 · 풀네임 · 한영, 숫자면 단위 유무 · 분수 · 소수). 채점은 대소문자 · 앞뒤 공백만 무시하고 띄어쓰기는 구분. 답이 용어 하나나 숫자 하나로 딱 정해지는 질문만(문장으로 설명해야 하는 답은 단답으로 내지 않는다), 숫자 답이면 질문에 \`(숫자만)\` 같은 입력 형식. \`displayAnswer\` 는 대표 정답(선택).
- **용어**(\`terms\`): \`terms\` 첫 번째가 대표 표기(한 글자 표기 금지), \`desc\` 는 그 용어 하나로 답이 정해지는 한 줄 정의(정답 용어를 그대로 쓰지 않기), \`group\` 은 그 용어가 나온 단원(\`meta.unit\` 과 같은 표기).
- **서술형**(\`rubric\` 이 있는 문항): 서술형을 낼 수 있는 과목에서만 쓴다. 이 과목이 해당하면 아래 '서술형 (AI 채점)' 절이 있다. 그 절이 없으면 서술형을 내지 않는다(업로드 검사 오류).
- **계산형**(\`"type": "numeric"\` + \`fields\`): 칸마다 숫자(\`{ "label": "하한", "value": 236.08 }\`)를 넣거나 보기(\`{ "label": "결론", "choices": ["H0 기각", "H0 채택"], "answer": "H0 기각" }\`)를 고른다. 숫자 칸은 \`|입력 − 정답| ≤ 0.01\` 이면 맞고, 모든 칸이 맞아야 정답. \`hint\` 필수. 확률및통계는 계산형만 낸다(아래 '계산형' 절). 다른 과목은 쓰지 않는다.
- 모든 문항에 쓸 수 있는 필드: \`category\` · \`question\`(필수) · \`explanation\` · \`hint\` · \`source\` · \`difficulty\` (+ 유형별 \`answer\` · \`choices\` · \`answers\` · \`displayAnswer\`, 서술형 \`modelAnswer\` · \`rubric\` · \`gradingNotes\`, 계산형 \`type\` · \`fields\` · \`tables\`). 용어는 \`terms\` · \`group\` · \`desc\` 만.

### 세트 종류(\`meta.kind\`)별 출제 방향

- **개념익히기** (장별로 개념을 처음 배우는 세트): 문제를 **차례대로 풀기만 해도 그 장을 익히게** 하는 학습용이다. 일반문제는 아는지 확인하고, 개념익히기는 가르친다.
  - 그 장의 시험 범위 개념을 빠짐없이 다룬다. 쉬운 것 → 어려운 것 순으로 놓고, 앞 문항에서 익힌 개념을 뒤 문항이 이어받게 한다(화면에도 적은 순서대로 나온다).
  - 새 용어 · 문법은 처음 나오는 문항의 질문이나 해설에서 뜻을 풀어 준다. 배경 지식이 없어도 힌트와 해설로 따라올 수 있어야 한다.
  - \`explanation\` 은 2~4문장으로 정답인 이유와 헷갈리기 쉬운 점까지 설명한다. 짧은 코드 · 예시를 보여 주고 묻는 문항도 된다.
  - 난이도 비율은 시험 범위 설정과 상관없이 기초 5 : 표준 4 : 심화 1 이다.
- **일반문제** (장별 OX · 단답 · 객관식 세트): **개념 확인용**이다. 그 장의 정의 · 용어 · 특징 · 비교를 제대로 알고 있는지 묻는다.
  - 문항 하나가 개념 하나를 확인한다. 원천의 사실 한 줄이나 두 개념의 차이로 답이 정해져야 한다.
  - 계산 문제, 여러 개념을 엮은 응용 문제, 코드 · 표 · 상황을 길게 제시하고 결과를 묻는 문제는 내지 않는다(이런 문제는 모의고사로).
  - 심화는 정의를 살짝 비튼 함정이나 예외 · 경계 조건을 알아채는 **개념 문제**로만 낸다. 그렇게 낼 심화가 모자라면 표준으로 쓴다.
- **모의고사**: 실제 시험처럼 **개념과 응용**을 함께 묻는다.
  - 개념 확인 문항에 더해 개념을 적용한 계산 문제(공식 적용, 여러 단계 계산)와, 주어진 상황 · 코드 · 표를 보고 결과를 판단하는 응용 문제를 낸다.
  - 여러 장을 섞어도 된다.
  - 응용 문제도 원천에 있는 개념 · 공식 · 규칙만으로 풀 수 있어야 한다. 원천에 없는 공식이나 일반 지식이 필요하면 안 된다.

### 넣으면 안 되는 것

- 위에 없는 필드(\`number\` · \`score\` 등), 계산형이 아닌 문항의 \`type\`, 서버가 붙이는 \`id\` · \`uploader\` · \`practice\` · \`stats\` · \`outOfScope\` — 오류.
- \`registerPractice(\` 라는 글자(어디든), HTML 태그(줄바꿈은 \`\\n\`), 한 파일 안 같은 질문 두 번(띄어쓰기만 달라도 같음).
- JSON 문법: 큰따옴표 문자열, 마지막 항목 뒤 쉼표 금지, 주석 금지.

### 좋은 문제 기준

- 모든 문항에 \`category\`, 1~2문장 \`explanation\`(정답인 이유. 개념익히기는 2~4문장), \`source\`(근거 위치, 예 \`"7장 p.12"\`), \`difficulty\`(\`"기초"\` · \`"표준"\` · \`"심화"\`).
- 단답 · 객관식 · 계산형 문항에는 \`hint\` 한 줄을 넣는다. 관련 개념 · 성질 · 대비 · 풀이 첫 단계처럼 생각할 방향만 알려 주고, 정답 표기 · 초성 · 첫 글자는 넣지 않는다. OX 에는 \`hint\` 를 넣지 않는다.
- 수업 자료에 있는 사실만 쓴다. 모르는 건 지어내지 않는다. 수업과 다른 일반 지식으로 답이 갈리는 문제는 피한다.
- 질문이 정답을 알려 주지 않게, 한 파일 안에서 한 문항이 다른 문항의 답을 알려 주지 않게(같은 개념을 객관식 · 단답으로 동시에 내지 않기).
- 이미 있는 문제와 80% 넘게 비슷하면 경고 — 같은 사실을 참 · 거짓만 뒤집은 것도 비슷한 문제다.
- 결과는 설명 없이 JSON 만, 코드 블록 하나에 담아 출력한다. 문항이 많으면 세트를 여러 파일로 나눈다.
`;

/** 계산형 (NUMERIC_ONLY_SUBJECTS 과목의 출제 규칙 md 에만 붙는다). docs/업로드_양식.md '계산형' 절 요약 */
export const NUMERIC_GUIDE_MD = `### 계산형 (숫자 입력 칸)

이 과목은 **계산형만** 낸다(OX · 객관식 · 단답 · 서술형이 섞이면 업로드 검사 오류). 학생이 계산기로 풀어 칸마다 숫자를 넣고, 칸별로 채점한다.

- \`type\`: 꼭 \`"numeric"\`. \`answer\` · \`answers\` · \`choices\`(문항 바로 아래)는 쓰지 않는다. 정답은 \`fields\` 안에만.
- \`fields\`(필수, 1~8개, 화면 순서): 숫자 칸 \`{ "label": "하한", "value": 236.08 }\`(\`value\` 는 따옴표 없는 수) 또는 선택 칸 \`{ "label": "결론", "choices": ["H0 기각", "H0 채택"], "answer": "H0 기각" }\`(\`answer\` 는 \`choices\` 안의 글과 똑같이). \`label\` 은 비우거나 겹치지 않게.
- **채점**: 숫자 칸은 \`|입력 − 정답| ≤ 0.01\`. 그래서 질문에 "소수 둘째 자리까지"를 적고, 쓸 표 값으로 계산한 정답을 \`value\` 에 넣는다. 중간 반올림에 따라 0.01 넘게 달라질 수 있으면 반올림 시점을 질문에 적는다.
- \`tables\`(선택): 분포표 값 \`[{ "label": "t₀.₀₂₅(15)", "value": 2.131 }]\` — 문제 아래 '분포표 값' 줄에 따로 보인다(채점과 무관). 꼬리 확률은 0.10 · 0.05 · 0.025 · 0.01 · 0.005 (와 그 여확률)만.
- 신뢰수준 · 유의수준은 **90 · 95 · 99%**(α = 0.10 · 0.05 · 0.01)만 쓴다(다르면 경고).
- \`hint\`(필수): 쓸 분포 · 공식이나 첫 단계 한 줄(숫자 대입 · 답은 넣지 않는다). \`explanation\` 은 풀이 단계.
- 일반문제도 계산형으로 낸다: 일반문제는 공식 하나를 그대로 적용하는 짧은 계산, 모의고사는 여러 단계 계산 · 검정 결론까지.

\`\`\`json
{ "type": "numeric", "category": "모평균 검정",
  "question": "모표준편차가 20인 정규모집단에서 H0: μ = 500, H1: μ ≠ 500 을 유의수준 5%로 검정한다. 크기 64인 표본의 평균이 506일 때 검정통계량, 기각역의 임계값(양수), 결론을 쓰시오. (소수 둘째 자리까지)",
  "fields": [
    { "label": "검정통계량 z", "value": 2.4 },
    { "label": "임계값", "value": 1.96 },
    { "label": "결론", "choices": ["H0 기각", "H0 채택"], "answer": "H0 기각" }
  ],
  "tables": [{ "label": "z₀.₀₂₅", "value": 1.96 }],
  "hint": "z = (x̄ − μ0) / (σ/√n), 양측이면 α/2 = 0.025 의 z 값과 비교",
  "explanation": "σ/√n = 20/8 = 2.5, z = 6/2.5 = 2.4 이다. |z| = 2.4 > 1.96 이므로 H0를 기각한다.",
  "source": "10장 p.11", "difficulty": "표준" }
\`\`\`
`;

/** 서술형 (ESSAY_SUBJECTS 과목의 출제 규칙 md 에만 붙는다). 실험 기록: ~/.local/share/quiz-tools/cpp-essay-test/ */
export const ESSAY_GUIDE_MD = `### 서술형 (AI 채점)

이 과목은 **서술형**을 낼 수 있다. 학생이 2~5문장으로 답하면 로컬 AI 모델이 아래 \`rubric\`(채점 기준표)대로 요소마다 맞음 · 부분 · 틀림을 판정한다. 서술형 점수는 리더보드 · 정답률에 들어가지 않는다.

- **판별**: \`rubric\` 배열이 있으면 서술형이다. \`answer\` · \`choices\` · \`answers\` 는 쓰지 않는다.
- **세트 종류**: 일반문제 · 모의고사 둘 다 넣을 수 있다. 서술형만 모은 세트(\`title\` 예 \`"12장 예외처리 서술형 5문제"\`)로 내거나, 모의고사에 OX · 단답과 섞어도 된다.
  - 일반문제의 서술형도 **개념 확인용**이다: "~의 차이를 설명하시오", "~가 필요한 이유", "이 코드의 출력과 그 이유" 처럼 그 장의 개념 하나를 문장으로 설명하게 한다.
  - 모의고사의 서술형은 코드 · 상황을 주고 결과와 이유를 설명하게 하는 응용도 된다.
- **필드**
  - \`question\`: 문제. 코드는 \`\`\`cpp 코드 블록으로(\`\\n\` 줄바꿈). 묻는 것을 (1) · (2) 로 나눠 분명히.
  - \`modelAnswer\`: 모범답안 2~5문장. 채점이 끝난 뒤에만 학생에게 보인다. 기준표의 요소를 모두 담는다.
  - \`rubric\`: 기준 요소 2~4개(최대 8). 점수 합은 **10점**.
    - \`id\`: \`"R1"\` · \`"R2"\` … (문항 안에서 겹치지 않게)
    - \`criterion\`: 답에 무엇이 들어 있어야 맞음인지 판정할 수 있게 구체적으로("~라고 설명한다", "출력을 ~로 쓴다"). 두 가지를 다 요구하면 둘 다 적는다.
    - \`points\`: 1 이상의 정수
    - \`accept\`(권장): 같은 뜻의 다른 표현으로 인정할 예 2~3개
    - \`reject\`(권장): 틀림으로 볼 흔한 오답 · 오개념 1~3개
  - \`gradingNotes\`(권장): 부분 점수 기준(예: "R3은 두 가지 모두 있어야 4점, 하나만 있으면 2점")과 채점할 때 헷갈릴 지점. 표기 차이(공백 · 줄바꿈)는 무시한다고 적어 둔다.
  - \`category\` · \`source\` · \`difficulty\` · \`hint\`(선택) 는 다른 유형과 같다. \`explanation\` 은 쓰지 않아도 된다(\`modelAnswer\` 가 대신).
- **좋은 서술형 기준**
  - 답할 요소가 분명해야 한다. 기준표의 요소가 모범답안에 모두 있고, 기준표에 없는 내용으로 점수가 갈리지 않게 한다.
  - 코드가 나오는 문제는 출력 · 컴파일 오류 여부를 **실제로 컴파일해 확인**한다(예: \`docker run --rm -v <폴더>:/w -w /w gcc:latest sh -c 'g++ -std=c++17 a.cpp && ./a.out'\`). 표준에서 정의되지 않은 동작(UB)에 기대는 문제는 내지 않는다.
  - 흔한 오개념을 \`reject\` 에 넣어 채점기가 너그럽게 넘기지 않게 한다.
- **예**

\`\`\`json
{ "category": "예외처리", "question": "다음 코드의 출력 결과를 쓰고, (1) \`2 \`가 출력되지 않는 이유와 (2) 3번 catch 블록이 실행되는 이유를 설명하시오.\\n\`\`\`cpp\\ntry { cout << \\"1 \\"; throw DivideByZero(); cout << \\"2 \\"; }\\ncatch (ArithmeticError) { cout << \\"3 \\"; }\\ncatch (DivideByZero) { cout << \\"4 \\"; }\\ncout << \\"6\\";\\n\`\`\`",
  "modelAnswer": "출력은 1 3 6이다. throw가 실행되면 try의 나머지 문장은 건너뛰고 catch로 넘어가므로 2는 출력되지 않는다. catch는 위에서부터 처음 일치하는 하나만 실행하는데, DivideByZero는 ArithmeticError의 파생 클래스라 기반 클래스 catch가 먼저 잡는다. 처리 뒤 다음 문장이 실행되어 6이 출력된다.",
  "rubric": [
    { "id": "R1", "criterion": "출력을 1 3 6 으로 정확히 쓴다.", "points": 3, "accept": ["1, 3, 6이 출력된다"], "reject": ["1 4 6", "1 3 4 6"] },
    { "id": "R2", "criterion": "throw 즉시 try 블록이 끝나 뒤 문장은 실행되지 않고 catch 로 이동한다고 설명한다.", "points": 3 },
    { "id": "R3", "criterion": "catch 는 위에서부터 처음 일치하는 하나만 실행되며, 기반 클래스 catch 가 파생 예외도 잡는다는 두 가지를 설명한다.", "points": 4, "reject": ["가장 정확히 일치하는 catch(4번)를 찾아 실행한다"] }
  ],
  "gradingNotes": "R3은 두 가지 모두 있어야 4점, 하나만 있으면 2점. 출력 사이 공백 · 줄바꿈 표기 차이는 무시한다.",
  "source": "12장 p.9", "difficulty": "표준" }
\`\`\`
`;

export interface BuildWritingRulesInput { catalog: Catalog; rules: WritingRules | null | undefined; subject: string; exam: Exam; date: string }

/** 그 과목 · 시험 값으로 채운 meta 예시 (그대로 업로드 검사를 경고 없이 통과해야 한다 — rules.test.ts) */
function metaExample(subject: string, exam: Exam, entry: Catalog[number] | undefined, scope: ExamScope | undefined, rulesRev: number): string {
  // 범위 units 에 '모의고사' · '기출' 처럼 장이 아닌 이름이 섞여 있을 수 있어 건너뛴다
  const unit = scope?.units.find((u) => !(MIXED_UNIT_KINDS as string[]).includes(u)) ?? '1장';
  const meta = {
    subject, ...(entry ? {} : { grade: 2, semester: 2 }), exam, kind: '일반문제', title: `${unit} 개념 확인 3문제`, unit,
    ...(scope ? { scopeRev: scope.rev } : {}), ...(rulesRev ? { rulesRev } : {}),
  };
  return `"meta": { ${Object.entries(meta).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')} }`;
}

/** AI 출제 에이전트용 출제 규칙 md (머리말 · 내지 말 것 · 자주 지적된 실수 · 시험 범위 · 난이도 기준 · 좋은 문제 기준 · 업로드 양식) */
export function buildWritingRules({ catalog, rules, subject, exam, date }: BuildWritingRulesInput): string {
  const subj = subject.normalize('NFC').trim();
  const entry = catalog.find((c) => c.subject === subj);
  const scope = entry?.scope?.[exam];
  const rulesRev = rules && rules.rev > 0 ? rules.rev : 0;
  const L: string[] = [];
  L.push(`# 출제 규칙 — ${subj} ${exam}`, '');
  L.push('> 이 문서는 문제를 만드는 AI 에이전트의 **작업 지시서**다. 아래 규칙을 모두 지켜 문제 세트 JSON 을 만든다.');
  L.push(`> - 규칙 rev: ${rulesRev ? `${rulesRev}${rules!.updatedAt ? ` (${rules!.updatedAt})` : ''}` : '없음 (전역 출제 규칙 미등록)'}`);
  L.push(`> - 범위 rev: ${scope ? `${scope.rev}${scope.updatedAt ? ` (${scope.updatedAt})` : ''}` : '없음 (이 시험 범위 미등록)'}`);
  L.push(`> - 생성일: ${date}`);
  const set = [scope ? `\`meta.scopeRev\` 에 ${scope.rev}` : '', rulesRev ? `\`meta.rulesRev\` 에 ${rulesRev}` : ''].filter(Boolean);
  L.push(`> - 업로드 JSON 의 ${set.length ? `${set.join(', ')} 를 적는다` : '`meta.scopeRev` · `meta.rulesRev` 는 지금 rev 가 없으니 빼도 된다'}${entry ? '' : ` (과목 '${subj}' 은 아직 과목목록에 없다 — 새 과목이면 grade · semester 필요)`}.`, '');

  L.push('## 내지 말 것', '');
  L.push('핵심 개념 · 원리 · 비교 · 계산을 묻는다. 아래에 해당하는 문제는 **절대 내지 않는다**(지엽적 문제로 신고된다).', '');
  const g = rules?.avoid ?? [], s = scope?.avoid ?? [];
  if (g.length) for (const x of g) L.push(`- ${x}`);
  if (s.length) { L.push('', `이 시험(${subj} ${exam})에서 추가 · 예외:`, ''); for (const x of s) L.push(`- ${x}`); }
  if (!g.length && !s.length) L.push('- (등록된 항목 없음 — 수업의 핵심 개념이 아닌 도구 조작법 · 수업 운영 정보 같은 지엽적인 내용은 피한다)');
  if (rules?.note) L.push('', rules.note);
  L.push('');

  // 신고 · 반려로 반복 지적된 실수 (전역 + 이 시험). 없으면 절을 넣지 않는다
  const pg = rules?.pitfalls ?? [], ps = scope?.pitfalls ?? [];
  if (pg.length || ps.length) {
    L.push('## 자주 지적된 실수', '');
    L.push('검수 · 신고에서 반복해 지적된 실수다. 문항을 쓸 때 피하고, 다 쓴 뒤 문항마다 하나씩 다시 점검한다.', '');
    for (const x of pg) L.push(`- ${x}`);
    if (ps.length) { if (pg.length) L.push('', `이 시험(${subj} ${exam})에서:`, ''); for (const x of ps) L.push(`- ${x}`); }
    L.push('');
  }

  L.push('## 시험 범위', '');
  if (!scope) L.push(`등록된 범위가 없다. 받은 수업 자료 안에서 고르게 출제하고 \`meta.scopeRev\` 는 뺀다.`, '');
  else {
    if (scope.units.length) L.push(`- 단원: ${scope.units.join(', ')} — 단원은 이 표기 그대로 쓴다. 밖의 단원은 범위 밖. \`meta.unit\` 에 쓸 값은 아래 '\`unit\` 에 쓸 값' 표를 따른다.`);
    else L.push('- 단원: 등록된 목록 없음 — 수업 자료의 장 이름을 쓴다.');
    if (scope.include.length) L.push(`- 포함: ${scope.include.join(' · ')}`);
    if (scope.exclude.length) L.push(`- 제외: ${scope.exclude.join(' · ')} — 이 키워드가 category · topic · question 에 들어가면(띄어쓰기 · 대소문자 무시) 범위 밖으로 경고된다. 이 내용은 내지 말고, 다른 개념을 설명하다 이 단어를 쓰지도 않게 한다.`);
    if (scope.trend) L.push(`- 출제 경향: ${scope.trend}`);
    if (scope.note) L.push(`- 메모: ${scope.note}`);
    L.push('');
  }
  const mix = scope?.difficultyMix ?? DEFAULT_DIFFICULTY_MIX;
  L.push(`난이도 비율(기초 : 표준 : 심화): ${DIFFICULTIES.map((d) => mix[d] ?? 0).join(' : ')}${scope?.difficultyMix ? '' : ' (기본값)'}, 개념익히기 세트는 ${DIFFICULTIES.map((d) => CONCEPT_DIFFICULTY_MIX[d]).join(' : ')} — 10문항 이상이면 15%p 넘게 어긋날 때 경고.`, '');

  L.push('## 난이도 기준', '');
  L.push(DIFFICULTY_RUBRIC_MD.replace(/^# .*\n\n/, '').replace(/^## /gm, '### ').trimEnd(), '');

  L.push('## 좋은 문제 기준 · 업로드 양식', '');
  L.push(questionGuideMd(metaExample(subj, exam, entry, scope, rulesRev)).trimEnd(), '');
  if (ESSAY_SUBJECTS.includes(subj)) L.push(ESSAY_GUIDE_MD.trimEnd(), '');
  if (NUMERIC_ONLY_SUBJECTS.includes(subj)) L.push(NUMERIC_GUIDE_MD.trimEnd(), '');
  return L.join('\n');
}
