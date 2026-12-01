# 설계: 출제 도구용 API 토큰 + 오프라인 대비 양식 보관

상태: **1 · 2단계 코드 완료(로컬 테스트), 배포 전** · 3단계(관리자 도구) 남음 (2026-12-01)
관련: 출제 도구 묶음 `~/Desktop/agentic-study/quiz-tools-bundle` — 레포 clone · SSH 대신 API로 출제 정보를 받기 위함

## 1. 요구사항 (사용자 확정)

### 토큰 발급
- 사용자가 **직접** 토큰을 발급받아 환경 변수나 설정 파일에 기록한다.
- 이후 도구는 그 토큰으로 API에 요청하고, 서버는 출제에 필요한 데이터를 준다.

### 서버가 오프라인일 때
- 실행할 때마다 **양식을 로컬에 보관**한다.
- 양식마다 실행 때 로컬 저장본을 서버와 대조한다. **같으면 그대로 진행**, **다르면 동기화한 뒤 진행**한다.
- 서버가 오프라인이면 **가장 최신 로컬 저장본**으로 출제한다.
- 로컬 저장본은 **최대 2개**: ① 현재 사용 중인 버전, ② ①의 바로 직전 버전.

## 2. 대상 '양식' (현재 도구가 레포에서 읽는 것 기준, 구현 때 확정)

| 양식 | API (이미 있음) | 대조 기준 후보 |
|---|---|---|
| 출제 규칙 md (과목 × 시험) | `GET /api/rules?subject=&exam=` | 머리말의 규칙 rev · 범위 rev, 또는 본문 해시 |
| 시험 범위 · 과목 정보 | `GET /api/content/manifest` → `subjects[]` (grade · semester · scope) | 범위 rev, 또는 해시 |
| 업로드 양식 | 규칙 md 안 '업로드 양식' 절 | 규칙 md에 포함 |
| 업로드 검사 | `POST /api/uploads/check` | 보관 대상 아님(오프라인이면 아래 미결 3) |

## 2-1. 결정 사항 (2026-12-01 사용자 답변)

| # | 항목 | 결정 |
|---|---|---|
| 1 | 토큰 기록 위치 | 환경 변수 `QUIZ_API_TOKEN` · `QUIZ_API_URL` 우선, 없으면 `~/.config/quiz-tools/config.json`. 서버 주소 기본값은 운영 서버 |
| 2 | 서버와 대조 방식 | **ETag** — 서버가 양식마다 ETag 를 주고, 도구는 `If-None-Match` 로 요청 → 304 면 로컬 그대로, 200 이면 동기화 |
| 3 | 오프라인일 때 업로드 검사 | 건너뛰고 경고만. 서버가 꺼져 있으면 업로드도 못 하므로, 검사는 업로드할 때 서버가 한다. 오프라인 진행은 '출제까지 미리 해 두기' 용 |
| 4 | 저장 단위 | **과목 × 시험**마다 current · previous 2개 |
| 5 | 직전 저장본 | 보관만 한다. 필요할 때 옵션(예: `--use-previous`)으로 골라 쓸 수 있게 |
| 6 | 관리자 도구 SSH | 관리자 토큰 + `/api/admin/*` 로 바꾼다(반려 목록 API 가 없으면 추가). 일반 토큰 작업이 끝난 다음 단계 |
| 7 | 만료 · 개수 | 사용자당 최대 5개, 언제든 폐기. **만료일은 발급할 때 사용자가 지정, 최대 90일**(무기한 없음, 기본값 90일). 서버는 90일을 넘는 요청을 거부 |

참고: scope-feedback · quality-feedback 은 출제 경향 반영 도구다. 신고를 읽고 저장하는 쪽은 관리자 권한이 필요하고, 결과는 `/api/rules`를 통해 모든 사용자의 출제 규칙에 들어간다 → 묶음에 '관리자용'으로 남긴다.

## 3. 구현 방향 메모 (2-1 반영 전 초안)

- 서버: 개인 API 토큰 테이블(해시만 저장, 발급 · 폐기 · 마지막 사용 시각), `Authorization: Bearer` 인증, 웹 '내 설정'에 발급 · 폐기 화면. 원문 토큰은 발급 때 한 번만 보여 줌.
- 권한 범위: 출제용 읽기 + 업로드 검사. 업로드 제출 · 관리자 API는 토큰으로 허용하지 않음(관리자 도구용은 따로 결정).
- 도구: API 클라이언트 모듈 하나 → 양식 캐시 `~/.local/share/quiz-tools/forms/<양식>/{current,previous}` + 메타(rev · 해시 · 받은 시각).
- 동기화하면 current → previous, 새 것 → current (previous 였던 것은 삭제 → 항상 최대 2개).
- 오프라인으로 진행하면 출력과 JSON META에 '로컬 저장본(받은 시각 · rev) 기준' 경고를 남긴다.

## 4. 미결 → 모두 결정됨

처음 미결이던 7개(토큰 기록 위치 · 대조 방식 · 오프라인 검사 · 저장 단위 · 직전본 쓰임 · 관리자 SSH · 만료/개수)는 **2-1절에서 모두 결정**했다. 3절 초안과 다르면 2-1절이 우선.

## 4-1. 구현하면서 정한 것 (2026-12-01)

- 양식 = **`GET /api/rules?subject=&exam=&format=json`** (`RulesForm`: md · rulesRev · scopeRev · avoid · pitfalls · 과목목록 entry · 난이도 기준표). manifest 는 쓰지 않는다 — 과목 × 시험 한 단위로 캐시. 새 과목은 400 대신 `entry: null`(md 다운로드는 그대로 400).
- ETag: 규칙 md 는 날마다 바뀌는 `생성일` 줄을 빼고 해시. manifest 에도 ETag(웹용).
- 토큰: `qt_` + 32바이트, sha256 · 끝 4자만 저장, `scope` 칼럼(quiz | admin — admin 은 3단계). 토큰 허용 API = `GET /auth/me` · `GET /rules` · `GET /content/manifest` · `POST /uploads/check`. Bearer 요청은 Origin 검사 면제(쿠키가 아니라 CSRF 무관), 토큰 관리는 세션으로만.
- 묶음: `share/quiz-tools/quizapi.py` + `quiz-api`(setup · status · sync · forget). `QUIZ_SOURCE=auto|api|repo`(토큰 있으면 api). quiz-rules-md · quiz-upload-check · vault.py(규칙 · meta · 기준표 · 범위 · 과목 항목) · gemini-quiz(과목 · 업로드 양식) · quiz-prep 이 API 우선. 토큰 모드면 node · 레포 불필요(difficulty · trivia · 관리자 도구 제외).
- 오프라인 결과를 업로드 JSON META 에 넣는 것(3절 초안)은 하지 않음 — 모르는 필드는 업로드 오류. 대신 출력 · 규칙 md 머리말에 '로컬 저장본' 경고 줄.
- quality-feedback 승인 대기(quality-pending.json)는 API 모드에서 합치지 않음(경고) → 3단계에서 관리자 API 저장으로 대체.

## 5. 작업 순서 (사용자가 시작하라고 하면)

1. ✅(코드 · 테스트, 배포 전) **서버** (`apps/server`): 개인 API 토큰 테이블(해시 저장) · 발급(만료 ≤ 90일 사용자 지정) · 폐기 · 목록 API, `Authorization: Bearer` 인증(출제 읽기 + 업로드 검사만), 웹 '내 설정' 화면, 양식 응답(`/api/rules`, manifest 범위)에 **ETag · If-None-Match → 304**. 로컬 테스트 후 배포는 사용자 승인(`push-image.sh`).
2. ✅(코드 · 로컬 서버로 끝까지 확인) **묶음** (`quiz-tools-bundle`): API 클라이언트 모듈(토큰 · 주소 = `QUIZ_API_TOKEN` · `QUIZ_API_URL` → `~/.config/quiz-tools/config.json`), 양식 캐시(과목 × 시험마다 current · previous, ETag 대조, 오프라인이면 current + 경고, `--use-previous`), quiz-rules-md · quiz-upload-check · 범위 읽기를 API 우선으로(레포가 있으면 예비로 로컬). 오프라인이면 업로드 검사는 건너뛰고 경고.
3. **관리자 도구**: scope-feedback · quality-feedback 의 SSH → 관리자 토큰 + `/api/admin/*`(반려 목록 API 없으면 추가). 끝나면 묶음에서 `QUIZ_SERVER_SSH` · DB 경로 언급 삭제.
4. 당신 PC에 묶음을 다시 설치해 원본(`~/.local`)과 하나로 맞출지 결정.
