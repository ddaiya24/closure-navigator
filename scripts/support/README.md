# 지원제도 데이터 스크립트

내 컴퓨터에서만 실행하는 스크립트를 둔다 (배포되는 앱에는 들어가지 않는다).

- 인증키는 `.env.local`에서 읽는다. 키 이름은 `.env.example`에 이름만 적고, 실제 키는 커밋하지 않는다.
- `package.json`은 팀 공용이라 npm 스크립트로 등록하지 않았다. 저장소 루트에서 `node scripts/support/<파일>.mjs`로 실행한다.
- 스크립트는 `src/lib`의 TypeScript 파일을 Node로 바로 불러 쓴다 (Node 22.18 이상 / 24, 타입 표기만 지우고 실행).
  그래서 불러오는 파일(`announcements.ts`, `aiStructure.ts`, `data/types.ts`, 로드맵 `data/stages.ts`)에는
  실행 시점의 import 없이 `import type`만 써야 한다.

## 공고문 AI 구조화 — `structure-announcements.mjs`

기업마당 최신 공고(`/api/support/announcements`와 같은 코드)를 가져와 Claude API로 `SupportProgram` 형식으로 정리한다.
**비용이 들고 AI가 뽑은 조건은 사람이 검토해야 하므로 화면에서 자동으로 돌리지 않는다.**

### 준비 (.env.local)

```sh
ANTHROPIC_API_KEY=...        # 필수
ANTHROPIC_MODEL=             # 비우면 claude-opus-5-5
BIZINFO_API_KEY=...          # 기업마당 공고를 가져올 때 (--input을 쓰면 없어도 됨)
```

### 실행

```sh
node scripts/support/structure-announcements.mjs --dry-run      # Claude를 부르지 않고 대상 공고와 보낼 요청만 확인 (비용 없음)
node scripts/support/structure-announcements.mjs                # 아직 구조화하지 않은 공고 3개만 (기본)
node scripts/support/structure-announcements.mjs --limit 10     # 10개
node scripts/support/structure-announcements.mjs --all          # 아직 안 한 공고 전부
node scripts/support/structure-announcements.mjs --input 공고.json  # 기업마당 대신 공고 목록 파일 (Announcement[] 형식)
```

- 결과: `src/lib/support/data/announcements.structured.json` (`{ version: 1, items: [...] }`)
  - 이미 저장된 공고(`announcementId`)는 건너뛴다. 하나씩 바로 저장하므로 중간에 멈춰도 앞의 결과는 남는다.
  - 각 항목: `program`(SupportProgram, `origin: 'ai-structured'`, `needsReview: true`, `basis.sourceUrl` = 원문 링크),
    `evidence`(조건·금액마다 근거가 된 공고문 문장), `dropped`(검증에서 버린 항목과 이유), `model`, `structuredAt`
- 실행이 끝나면 공고마다 **원문과 구조화 결과를 나란히** 출력한다. 검토한 뒤 다음 공고들을 돌린다.
- 저장한 결과는 앱의 판정에 바로 들어간다 (직접 입력한 제도와 같은 사업이면 '최신 공고' 링크로만 —
  `src/components/support/README.md`의 'AI 구조화 공고 합치기'). 화면에는 '자동 정리' 표시가 붙는다.
  시험 실행 결과를 앱에 넣고 싶지 않으면 커밋 전에 `{ "version": 1, "items": [] }`로 비운다.

### 무엇을 검증하나 (`src/lib/support/logic/aiStructure.ts`)

| 항목 | 규칙 | 어기면 |
|---|---|---|
| 전체 모양 | 도구 스키마(이름·분류·로드맵 단계·조건·혜택·신청) | 공고 전체를 버림 |
| 조건 `rules` | 허용 필드(`ALLOWED_FIELDS`)·허용 비교 방식만, `op`에 맞는 값 형식, 근거 문장이 원문에 있음 | 그 조건만 버림 |
| 직접 확인 조건 | 근거 문장이 원문에 있음 | 그 조건만 버림 |
| 금액 | 0 이상 숫자, 근거 문장이 원문에 있음 | `null`로 둠 |
| 접수 기간 | AI 값이 아니라 기업마당 응답의 날짜를 씀 | — |

근거 문장은 공백·따옴표 차이만 무시하고 원문에 그대로 있어야 한다. 버린 항목은 실행 로그와 저장 파일의 `dropped`에 남는다.

### Claude API 요청 (2026-11-03 기준 Claude API 참고 자료로 확인)

- `POST https://api.anthropic.com/v1/messages`, 헤더 `x-api-key`, `anthropic-version: 2026-10-21` (새 패키지 없이 `fetch`)
- 도구 `record_support_program`에 `strict: true` — 모든 객체 `additionalProperties: false`, 모든 속성 `required`, 없는 값은 `null`/빈 배열
- `tool_choice: { type: 'auto' }` — Claude Opus 5.5 등은 특정 도구 강제(`any`/`tool`)가 400이라 지시문으로 도구를 쓰게 하고,
  도구 호출이 없으면 한 번 다시 요청한다
- `output_config.effort: 'medium'`, 지시문·도구는 매번 같아서 `cache_control`로 캐시
- 기본 모델(`claude-opus-5-5`) 등에서는 안전 분류기가 거절하면 서버 측 대체 모델로 다시 시도하도록
  `fallbacks: 'default'` + `anthropic-beta: server-side-fallback-2026-07-01`을 함께 보낸다
- 429·5xx·네트워크 오류는 두 번까지 다시 시도, 그 밖의 오류는 그 공고만 실패로 기록하고 다음 공고로 넘어간다
- 실행 끝에 사용한 토큰 수(입력·캐시 읽기·출력)를 출력한다
