# 지원제도 매칭

진단 정보와 추가 질문 답으로 폐업 지원제도의 자격을 판정하고, 결과를 화면·로드맵·재무 시뮬레이터에 넘긴다.

- 화면: `/support` (`src/app/support/page.tsx` → `SupportPage`)
- 로드맵 연결: `/roadmap` (`RoadmapWithSupport` → `RoadmapPage`의 `extraItems`·`relatedLinks`)
- 판정 대상: 직접 입력한 제도(`SUPPORT_PROGRAMS`) + AI 구조화 공고(`announcements.structured.json`) — 아래 'AI 구조화 공고 합치기'

## 폴더 구조

```
src/components/support/        화면 ('use client')
├── index.ts                   화면 공개 API (SupportPage, RoadmapWithSupport, useSupportExtraInfo, useSupportOverview + '@/lib/support' 전체)
├── SupportPage.tsx            매칭 결과 화면 (요약·예상 수령액·추가 질문·결과 세 그룹)
├── ExtraQuestions.tsx         추가 질문
├── ProgramCard.tsx            제도 카드 (AI 판정 이유 → '자세히'로 조건별 판정, 누르면 상세, AI 정리 표시·최신 공고 링크)
├── LatestAnnouncements.tsx    기업마당 최신 공고 (정리한 공고는 판정 결과와 함께)
├── RoadmapWithSupport.tsx     매칭 결과를 할 일로 더한 로드맵
├── hooks/                     useSupportExtraInfo, useSupportChecklist, useHydrated, useSupportPrograms(판정할 제도 합치기),
│                              useExplanation(판정 이유 문장 — 보이는 카드부터 한 장씩 요청),
│                              useSupportOverview(판정 결과·예상 금액·로드맵 연결값을 한 번에 — 로드맵·캘린더·대시보드 공용)
└── styles/support.css         sp- 접두사

src/lib/support/               순수 로직 (서버·브라우저 공용)
├── index.ts                   서버에서도 쓰는 공개 API
├── data/                      types.ts(타입·조건 필드 허용 목록), programs.ts(주요 지원제도 데이터),
│                              announcements.structured.json(AI 구조화 공고, scripts/support가 만듦)
├── logic/                     fieldValue·evaluate·match(자격 판정), explainTemplate(판정 이유 문장),
│                              estimate(예상 수령액), toRoadmapItems(로드맵 연결), extraQuestions, format, fieldMeta,
│                              announcements(기업마당), aiStructure(구조화 검증), structuredPrograms(구조화 공고 합치기),
│                              explainAi(AI 설명 요청 형식·검증·모순 검사), explainer(화면이 부르는 explain)
├── server/                    서버 전용 — loadStructuredPrograms(node:fs), claudeExplain(Claude API). index.ts에서 내보내지 않는다
├── store/                     localStorage 저장소 (추가 질문·서류 체크·예상 수령액)
└── __tests__/
```

## 브라우저 저장소

| 키 | 내용 |
|---|---|
| `closure-navigator:support-extra:v1` | 추가 질문 답 (`SupportExtraInfo`) |
| `closure-navigator:support-checklist:v1` | 준비 서류 체크 (`{ [제도 id]: 체크한 서류 문구[] }`) |
| `closure-navigator:support-confirmed:v1` | '확인 필요' 제도 중 사용자가 '지원제도 확정'을 누른 제도 id 배열 (아래 '사용자가 확정한 지원제도') |
| `closure-navigator:support-estimate:v1` | 예상 수령액 사본 (아래 참고) |
| `closure-navigator:calendar-events:support:v1` | 신청 마감일·모집 종료일 이벤트 사본 (아래 참고) |

저장소 함수는 부를 때만 localStorage를 찾으므로 서버 렌더링 중에도 오류가 나지 않는다.
예상 수령액·캘린더 이벤트 사본은 지원제도 화면(`/support`)과 로드맵 화면(`/roadmap`)이 열려 있을 때
진단 정보·추가 질문 답이 바뀔 때마다 갱신한다 (`useSyncSupportExports`).

## 사용자가 확정한 지원제도 (2026-12-05)

'확인 필요' 카드 제목 옆 **'지원제도 확정'** 버튼을 누르면 그 제도를 '받을 수 있음'과 똑같이 다룬다.
지원제도 화면에서는 '확정된 지원제도' 목록(= '받을 수 있음' + 사용자가 확정한 제도)에 보이고, '확정 취소'로 되돌릴 수 있다.

- 판정 결과에 `applyConfirmed(groups, getConfirmed())`를 적용하면 확정한 제도가 `check` → `eligible`로 옮겨진다
  (`verdict: 'eligible'`, `confirmedByUser: true`). 판정 이유 문장은 `originalMatch(match)`로 원래 판정('확인 필요')을 쓴다.
- 로드맵·캘린더·대시보드(`useSupportOverview`), 재무 사본(`support-estimate`)·캘린더 사본(`calendar-events:support`)이
  모두 확정 여부를 따른다. 확정한 제도는 합계에 들어가고, 로드맵 할 일·캘린더 제목 앞에 '(확인 필요)'가 붙지 않는다.

## 재무·세금 시뮬레이터에서 예상 수령액 쓰기

**지금 연결 (2026-12-05)**: `/finance`는 `FinanceWithSupport`를 그린다. '확정된 지원제도'의 예상 금액을
`toSubsidyRecords(estimate)`로 재무의 `SubsidyRecord[]`(상태 `approved` = 지급 확정)로 바꿔 `<FinancePage subsidies>`로 넘기므로
재무 계산의 남는 돈에 더해진다. 대시보드의 예상 정산 잔액도 같은 목록으로 계산한다 (`useFinanceSnapshot(subsidies)`).
금액을 모르는 제도·검토 전 자동 정리 공고는 넘기지 않는다. 진단 정보가 없으면 넘기지 않아 재무 화면의 샘플을 쓸 수 있다.

### 1. 함수로 가져오기 (권장)

```ts
import { getExpectedSupport } from '@/lib/support'
import { getExtraInfo, getConfirmed } from '@/lib/support' // 추가 질문 답·확정한 제도 (브라우저 저장값, 서버에서는 빈 값)

const estimate = getExpectedSupport(diagnosis, getExtraInfo(), undefined, undefined, getConfirmed())
estimate.total // 원
```

`getExpectedSupport(diagnosis, extraInfo = {}, today = 오늘, programs = 주요 지원제도, confirmedIds = [])`

- 판정이 **'받을 수 있음'(eligible)인 제도와 사용자가 확정한 제도만** 합산한다. 확정하지 않은 '확인 필요'·'해당 없음'·모집이 끝난 제도는 넣지 않는다.
- 순수 함수라 서버 컴포넌트·라우트에서도 부를 수 있다. 진단 정보를 바꿀 때마다 다시 부르면 항상 최신 값이다.
- 지금 데이터는 모든 제도에 직접 확인할 조건이 있어 '받을 수 있음'이 0개다 → `total`은 0이다.
  (지원제도 화면은 이 경우 '확인 필요까지 포함한 최대 금액'을 따로 안내한다. `estimateMatches`로 같은 계산을 할 수 있다)

### 2. 저장된 값 읽기

지원제도 화면이 판정할 때마다 같은 값을 `closure-navigator:support-estimate:v1`에 저장한다.
사용자가 지원제도 화면을 연 적이 없으면 값이 없다(null). 최신 값이 필요하면 1번 방법을 쓴다.

```ts
import { getStoredSupportEstimate } from '@/lib/support'
const saved = getStoredSupportEstimate() // StoredSupportEstimate | null
```

### 형식

```ts
interface SupportEstimate {
  total: number                 // 예상 금액 합계 (원)
  items: {
    programId: string           // 예: 'hope-return-demolition'
    programName: string
    amount: number              // 원
    basis: 'area' | 'max'       // area: 면적 × 평당 금액(최대 금액 이하) / max: 공고의 최대 금액
  }[]
  excludedPrograms: { programId: string; programName: string }[]  // 금액을 알 수 없어 합계에서 뺀 제도
  unreviewedPrograms: { programId: string; programName: string }[]  // 검토 전 AI 구조화 공고라 합계에서 뺀 제도 (2026-11-23 추가)
  isMaxBased: boolean           // 최대 금액 기준 항목이 있으면 true (실제 수령액은 더 적을 수 있음)
}
// 저장된 값은 여기에 calculatedOn: 'YYYY-MM-DD' (계산한 날짜)가 더해진다
```

금액 계산 규칙
- 평당 금액이 있는 제도(점포 철거비 등): 면적(추가 질문의 평 → 없으면 진단 정보의 ㎡를 평으로)이 있으면 면적 × 평당 금액, 최대 금액을 넘지 않게.
  면적을 모르면 최대 금액으로 계산하고 `basis: 'max'`.
- 최대 금액만 있는 제도: 최대 금액, `basis: 'max'`.
- 최대 금액도 평당 금액도 없는 제도(노란우산 공제금처럼 본인이 낸 돈을 돌려받는 제도 등): `excludedPrograms`.
- AI가 공고문에서 정리한 제도(`origin: 'ai-structured'`)는 금액을 사람이 검토하기 전이라 합계에 넣지 않는다: `unreviewedPrograms`.
  검토를 마친 제도는 직접 입력 데이터(`programs.ts`)로 옮기면 합계에 들어간다.

### 재무 모듈의 `SubsidyRecord`로 바꾸기 (예시)

재무 모듈(`feature/finance-tax-nextjs`)은 `subsidies: SubsidyRecord[]`를 받고, `status`가 `approved`·`received`인 것만 계산에 넣는다.
매칭 결과는 아직 신청 전이므로 `eligible`로 넘기면 된다 (시뮬레이터 계산에는 들어가지 않고 목록에만 보인다).

```ts
const subsidies = getExpectedSupport(diagnosis, getExtraInfo()).items.map((item) => ({
  programId: item.programId,
  programName: item.programName,
  expectedAmount: item.amount,
  status: 'eligible' as const,
  receivedAmount: null,
}))
<FinancePage subsidies={subsidies} />
```

## 캘린더에서 신청 마감일 쓰기

'받을 수 있음'·'확인 필요' 제도의 **신청 마감일**(공용 마감일 계산 모듈, 주말·공휴일 보정)과 **모집 종료일**을 이벤트로 준다.
오늘 이전 날짜는 빼고 날짜순이다.

### 형식

```ts
interface SupportCalendarEvent {
  id: string                 // 바뀌지 않는 ID: 'support:제도id:deadline' / 'support:제도id:recruit-end'
  title: string              // 예: '(확인 필요) 자영업자 고용보험 실업급여 신청 마감', '시험 지원 신청 권장일'
  date: string               // 'YYYY-MM-DD' (시각 없는 로컬 날짜)
  source: 'supportMatching'
  url: string                // 앱 안의 경로: '/support#sp-제도id' (지원제도 카드가 펼쳐진 채로 열림)
  kind: 'deadline' | 'recruitEnd'
  programId: string
}
```

- 마감 규칙이 권장 시점이면 제목이 '신청 권장일', 법정·공고 기한이면 '신청 마감'이다.
- 판정이 '확인 필요'면 제목 앞에 '(확인 필요) '가 붙는다 (사용자가 확정한 제도는 붙지 않는다).

### 1. 함수로 가져오기 (Next.js 앱 안에서)

```ts
import { getSupportCalendarEvents, getExtraInfo, getConfirmed } from '@/lib/support'
import { getDiagnosis } from '@/lib/shared/diagnosis'

const diagnosis = getDiagnosis()
const events = diagnosis ? getSupportCalendarEvents(diagnosis, getExtraInfo(), undefined, undefined, getConfirmed()) : []
```

### 2. 저장된 값 읽기 (지금처럼 캘린더가 별도 앱일 때)

캘린더(`calendar/`)는 지금 Next.js 밖의 순수 JavaScript 앱이라 위 함수를 import 할 수 없다.
같은 주소(origin)에서 열리면 localStorage를 함께 쓰므로 저장된 사본을 읽으면 된다.

```js
const events = JSON.parse(localStorage.getItem('closure-navigator:calendar-events:support:v1') ?? '[]')
```

### 3. 캘린더 일정으로 등록하기 (`schedules.create` 형식)

`toCalendarScheduleInput(event, origin?)`이 캘린더 `schedules.create()` 입력 형식(`calendar/dist/js/schedule-store.js`, 2026-11-05 버전)으로 바꿔 준다.

```ts
{
  title,                         // 100자를 넘으면 잘라서 '…'
  date,
  description: '지원제도 매칭에서 가져온 일정이에요.\n자세히 보기: {origin}{url}\n[{이벤트 id}]',
  category: 'support',           // 지원·상담
  completed: false,
  is_important: true,            // D-day에 보이도록 중요 일정
}
```

설명 끝의 `[이벤트 id]`(`calendarSyncMarker(id)`)로 이미 등록한 일정을 찾아 중복 등록을 막는다.
캘린더 쪽 예시 (캘린더 폴더에서 구현할 코드, 같은 origin 기준):

```js
import { schedules } from './js/schedule-store.js'

const events = JSON.parse(localStorage.getItem('closure-navigator:calendar-events:support:v1') ?? '[]')
const existing = await schedules.list()
for (const event of events) {
  const marker = `[${event.id}]`
  const found = existing.find((s) => s.description.includes(marker))
  const input = {
    title: event.title.length > 100 ? event.title.slice(0, 99) + '…' : event.title,
    date: event.date,
    description: `지원제도 매칭에서 가져온 일정이에요.\n자세히 보기: ${location.origin}${event.url}\n${marker}`,
    category: 'support',
    is_important: true,
  }
  if (!found) await schedules.create({ ...input, completed: false })
  else if (found.date !== input.date || found.title !== input.title) await schedules.update(found.id, input) // 완료 여부는 유지
}
```

- 캘린더가 다른 포트에서 열리면 localStorage를 공유하지 않는다. 같은 서버(같은 origin)에서 제공해야 한다.
- 판정이 바뀌어 목록에서 빠진 이벤트를 캘린더에서 지울지는 캘린더 쪽에서 정한다 (위 예시는 지우지 않는다).

## 로드맵과의 연결

로드맵 공개 API만 쓴다 (`@/lib/roadmap`, `@/components/roadmap`).
- 로드맵 기본 항목과 겹치는 제도(철거비·컨설팅·노란우산·실업급여)는 기본 항목 상세에 지원제도 링크만 붙인다 (`relatedLinks`).
- 나머지 '받을 수 있음'·'확인 필요' 제도는 `'단계ID.support-제도id'` 할 일로 추가한다 (`extraItems`).
  '확인 필요'(사용자가 확정하지 않은 것)는 제목 앞에 '(확인 필요)', `mustBeforeItemIds`는 `requiredBefore`(반대 방향 의존)로 넘긴다.
- 지원제도 상세 주소: `/support#sp-제도id` (카드가 펼쳐진 채로 보인다)

## AI 구조화 공고 합치기

`scripts/support/structure-announcements.mjs`가 만든 `src/lib/support/data/announcements.structured.json`을
직접 입력한 제도와 합쳐 같은 판정 엔진으로 판정한다 (화면·로드맵·예상 수령액·캘린더 모두).

- 읽기: `page.tsx`(서버)가 `loadStructuredPrograms()`로 읽어 `SupportPage`·`RoadmapWithSupport`의 `structured` prop으로 넘긴다.
  파일이 없거나, 비었거나, JSON이 깨졌으면 빈 목록. 모양이 틀린 항목은 그 항목만 버리고 서버 로그에 이유를 남긴다
  (`parseStructuredFile`). 검토 전 데이터라 `origin: 'ai-structured'`, `needsReview: true`로 고정한다.
  `/support`·`/roadmap`은 빌드 때 만들어지는 정적 페이지라, 파일을 바꾸면 다시 빌드해야 반영된다 (개발 서버는 새로고침).
- 같은 사업이면 직접 입력 데이터 우선 (`mergePrograms`, `isSameProgram`): 아래 중 하나면 공고를 판정에 넣지 않고
  그 제도 카드에 '최신 공고' 링크로만 붙인다 (공고 하나가 여러 제도와 겹치면 모두에).
  1. 근거 주소(`basis.sourceUrl`)가 같다
  2. 직접 입력 제도의 근거 주소가 같은 기업마당 공고(`pblancId=`)다
  3. 공고 제목·사업 이름에 그 제도의 `announcementKeywords` 묶음 하나의 말이 모두 있다 (띄어쓰기 무시)
     예) 철거비 `[['희망리턴', '원스톱'], ['희망리턴', '철거']]` — '경기도 재기사업화'처럼 말이 하나만 겹치는 지자체 공고는 다른 사업
- 화면
  - AI 정리 카드: '자동 정리' 표시, "자동 정리된 정보예요" 안내, 기준 일자, 직접 확인할 조건(`unmappedConditions`), 공고 원문 링크를 카드에 바로 보여 준다
  - 최신 공고 목록: 정리한 공고는 '새 공고(조건 정리 전)' 대신 판정 결과(겹친 경우 직접 입력 제도의 판정)와 '판정 자세히 보기' 링크
- 다른 기능에서: `mergePrograms(SUPPORT_PROGRAMS, structured).programs`를 `getExpectedSupport`·`getSupportCalendarEvents`의
  마지막 인자로 넘기면 구조화 공고까지 포함한다 (넘기지 않으면 직접 입력한 제도만).

## 판정 이유 AI 설명

카드의 판정 이유 한 줄은 `explain(match, program)`(`src/lib/support/logic/explainer.ts`) 하나로 만든다.

1. 처음에는 템플릿 문장(`explainVerdict`)을 보여 준다 (키가 없어도, 서버 렌더링 직후에도 바로 보임)
2. 카드가 화면에 보이면 요청 줄에 선다 (`useExplanation`, IntersectionObserver). 한 번에 한 장씩 차례로 요청한다
3. 서버 라우트 `POST /api/support/explain`이 Claude API로 문장 1~2개를 만든다 (`src/app/api/support/README.md`)
4. 키가 없거나 실패하거나 판정과 모순되면 템플릿 문장 그대로. 서버가 '키 없음'이라고 답하면 그 뒤로는 요청하지 않는다
5. AI 문장에는 'AI 설명' 표시가 붙고, '자세히'를 누르면 조건별 판정(템플릿, `explainRuleResult`)이 펼쳐진다

보내는 값은 판정 결과(제도 이름, 판정, 조건 라벨·상태·표시 값)뿐이다. 진단 정보 원본(사업자등록번호·상호·폐업일 등)은 보내지 않는다.
