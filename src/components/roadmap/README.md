# 폐업 로드맵

상황 진단 정보를 바탕으로 폐업 절차를 **9단계, 50개 항목**으로 보여 주고, 항목마다 마감일을 계산해 안내한다.

- 진단 정보(업종, 직원·임대 여부, 폐업 예정일 등)에 맞는 항목만 골라 단계 순서대로 보여 준다.
- 마감일은 법정 기한·권장 시점 규칙으로 계산하고, 주말·공휴일이면 다음/이전 영업일로 옮긴다.
- 항목별 진행 상태(미완료/진행 중/완료/해당 없음)와 준비물 체크를 브라우저에 저장하고 진행률을 보여 준다.
- 먼저 해야 할 항목이 남아 있으면 완료 전에 경고한다 (막지는 않는다).
- 폐업 예정일을 바꾸면 모든 마감일을 다시 계산하고, 새로 마감이 지난 항목을 알려 준다.
- 진단 정보가 없으면 상황 진단 입력 폼을 먼저 보여 준다.

## 폴더 구조

재무·세금 모듈(`feature/finance-tax-nextjs`)과 같은 규칙: 화면은 `src/components/<기능>`, React·화면에 의존하지 않는 로직은 `src/lib/<기능>`.
같은 영역 안에서는 상대 경로, 다른 영역을 가리킬 때는 `@/` 별칭으로 import 한다.

```
src/app/roadmap/page.tsx        /roadmap 주소 (서버 컴포넌트 → RoadmapPage를 그리기만 한다)

src/components/roadmap/         화면 ('use client' 경계)
├── index.ts                    화면 공개 API — RoadmapPage + '@/lib/roadmap' 전체를 다시 내보낸다
├── RoadmapPage.tsx             로드맵 화면 (조립만 한다)
├── DiagnosisForm.tsx           상황 진단 입력 폼 (로드맵 로직에 의존하지 않음)
├── RoadmapHeader.tsx           머리글: 제목·폐업 예정일([변경], ClosureDateEditor)·완료 수 | 원형 진행률·진단 정보 수정·데이터 초기화
├── RoadmapTimeline.tsx         주요 일정 타임라인: 오늘·해고 예고·철거·폐업일·세금 신고 (점을 누르면 상세)
├── StageNav.tsx                왼쪽 단계 목록 (탭 목록, ↑↓·Home·End). 좁은 화면은 가로로 밀어 보는 한 줄
├── NextActionCard.tsx          '다음 할 일' (마감이 가장 이른 끝나지 않은 할 일). [시작하기] = 진행 중 + 상세
├── StageCard.tsx               고른 단계의 할 일 (탭 패널): 제목·n/m·진행률, [전체] [미완료] [이번 주]
├── RoadmapItemRow.tsx          할 일 한 줄: 원형 체크박스(StatusCheckbox) · 제목(누르면 상세) · 마감일 · '⋯' 메뉴(StatusMenu)
├── StatusCheckbox.tsx          누르면 완료/미완료. 진행 중 = 반쯤 찬 원, 해당 없음 = 회색 대시 (진짜 체크박스라 Tab·Space 가능)
├── StatusMenu.tsx              '⋯' → 진행 중·해당 없음 (지금 상태를 다시 고르면 해제 → 미완료). ↑↓·Esc 지원
├── StatusSelect.tsx            네 가지 상태 선택 (상세 패널에서만 씀)
├── ScrollTopButton.tsx         '맨 위로' (페이지가 화면 두 배보다 길고 한 화면 이상 내려왔을 때만)
├── hooks/useStageView.ts       고른 단계·단계 카드 필터·#rm-item-○○로 이동(그 단계를 고르고 스크롤)
├── …                           상세 패널, 모달 등 화면 조각
├── hooks/                      React 훅 (저장소·로직을 화면에 연결, useHydrated)
└── styles/                     roadmap.css (rm- 접두사), diagnosisForm.css (rm-df- 접두사)

src/lib/roadmap/                React에 의존하지 않는 로직 (서버에서도 import 가능)
├── index.ts                    서버 안전 공개 API (타입, ROADMAP_ITEM_IDS, buildRoadmap, buildDefaultRoadmap)
├── data/                       stages.ts(9단계), items.ts(50개 항목), itemIds.ts(ID 상수), types.ts
├── logic/                      순수 함수
│   ├── buildRoadmap.ts         진단 기반 항목 필터링 + extraItems 합치기 + 의존 관계 정리
│   ├── dependencies.ts         완료 전 선행 항목 검사 (checkDependencies)
│   ├── progress.ts             진행 상태 타입과 상태 변경
│   ├── stageView.ts            현재 단계·완료 단계·보여 줄 단계·다음 할 일·단계 카드 필터·마감 임박(대시보드)
│   ├── timeline.ts             주요 일정 타임라인 점 (TIMELINE_MILESTONES)
│   ├── quickStatus.ts          체크박스·'⋯' 메뉴로 바꿀 다음 상태, 체크박스 모양 (상태 값·저장 형식은 그대로)
│   ├── stats.ts                진행률, 이번 주 할 일, 마감 지남(필수/권장 구분), 일정 변경으로 새로 지난 항목
│   ├── linkedFeature.ts        다른 기능 이동 주소·버튼 문구 (routes.ts 사용)
│   ├── format.ts               날짜·D-day 표시 문구
│   └── diagnosisFormModel.ts   진단 폼 입력 규칙
├── store/progressStore.ts      진행 상태 저장소 (localStorage, 호출 시점에만 접근해 서버에서도 안전)
└── __tests__/                  Vitest
```

진단 폼은 진단 화면 담당이 정해지면 옮기기 쉽도록 `DiagnosisForm.tsx`, `styles/diagnosisForm.css`,
`src/lib/roadmap/logic/diagnosisFormModel.ts` 세 파일만으로 동작한다 (의존: `src/lib/shared/diagnosis`, `src/lib/shared/deadline`).

## 다른 기능에서 로드맵 쓰기

다른 기능은 **`@/components/roadmap`(화면 포함) 또는 `@/lib/roadmap`(계산만, 서버 컴포넌트에서도 가능)** 으로만 로드맵을 쓴다.
그 안쪽 파일은 직접 import 하지 않는다. 여기 없는 것은 내부 구현이라 예고 없이 바뀔 수 있다.

```tsx
import { RoadmapPage, ROADMAP_ITEM_IDS, type RoadmapItem } from '@/components/roadmap'
import { buildDefaultRoadmap } from '@/lib/roadmap'
```

| 내보내는 것 | 용도 |
|---|---|
| `RoadmapPage`, `RoadmapPageProps` | 로드맵 화면. props: `onNavigate?`, `extraItems?`, `relatedLinks?` (`@/components/roadmap`에만 있음) |
| `RoadmapItem`, `Stage`, `StageId`, `ItemDetail`, `ItemLink`, `ItemSource`, `LinkedFeature` | 항목을 만들 때 쓰는 타입 |
| `ROADMAP_ITEM_IDS`, `RoadmapItemId` | 기본 항목 ID 목록 (ID 오타를 타입 검사에서 잡는다) |
| `STAGES` | 로드맵 단계 목록 (순서·제목). 예: 홈 화면의 'N단계 폐업 로드맵' |
| `buildDefaultRoadmap(diagnosis, extraItems?)` | 화면 없이 로드맵 계산 (기본 항목 + 추가 항목) |
| `buildRoadmap(diagnosis, items, extraItems?)`, `RoadmapStageGroup` | 항목 목록을 직접 넘겨 계산 |
| `attachRelatedLinks(groups, relatedLinks)`, `RelatedLinks` | 항목 상세에 다른 기능의 링크 덧붙이기 (계산만 할 때) |
| `isInternalUrl(url)` | 앱 안의 주소인지 ('/'로 시작) |
| `useRoadmapProgress()`, `useRoadmapView(diagnosis, progress, extraItems?, relatedLinks?)`, `ItemDeadline` | 화면 없이 로드맵 현황 읽기: 진행률(`overall`·`stageProgress`), 이번 주 할 일(`thisWeek`), 마감 지남(`overdue`), 항목별 마감일(`deadlines`). 대시보드·캘린더가 쓴다 (`@/components/roadmap`에만 있음, 2026-11-30) |
| `countOverdueByLevel(entries)`, `overdueLevel(item)`, `OverdueLevel`, `THIS_WEEK_DAYS`, `ProgressRate`, `StageProgress`, `DeadlineEntry`, `ItemStatus`, `RoadmapProgress` | 마감 지남을 '마감 지남(필수)'·'권장 시점 지남'으로 나눠 세기와 진행 관련 타입 (2026-11-30) |

- 주소에 `?edit=diagnosis`를 붙여 `/roadmap`을 열면(`ROUTES.diagnosisEdit`) 진단 정보 수정 양식이 바로 열린다. 진단 정보가 없으면 원래대로 진단 양식이 먼저 나온다.

### 다른 기능으로 이동 연결 (`onNavigate`)

`RoadmapPage`는 이동 함수를 prop으로 받는다. 다른 기능 페이지가 합쳐지면 이것만 연결하면 된다.
`src/app/roadmap/page.tsx`는 서버 컴포넌트라 함수를 직접 넘길 수 없으므로, `'use client'` 래퍼를 하나 둔다.

```tsx
// src/app/roadmap/RoadmapClient.tsx
'use client'
import { useRouter } from 'next/navigation'
import { RoadmapPage } from '@/components/roadmap'

export function RoadmapClient() {
  const router = useRouter()
  return <RoadmapPage onNavigate={(path) => router.push(path)} />
}
// page.tsx에서는 <RoadmapClient /> 를 그린다
```

- 항목 상세의 "○○로 이동" 버튼이 `onNavigate(path)`를 부른다. 주소는 `src/lib/shared/routes.ts` 값만 쓴다.
  (재무·세금 시뮬레이터 `/finance`, 세금 신고 가이드 `/tax-guide`, 처분 물품 정리 `/disposal`, 지원제도 매칭 `/support`)
- `onNavigate`가 없으면 버튼을 눌렀을 때 "아직 연결되지 않은 기능이에요" 안내를 보여 준다.
  (지금은 이동할 페이지가 아직 없어서 일부러 연결하지 않았다. 연결하면 404 화면으로 가게 된다)

### 로드맵에 항목 끼워 넣기 (`extraItems`, 예: 지원제도 매칭)

```tsx
import { RoadmapPage, buildDefaultRoadmap, type RoadmapItem } from '../roadmap'

// 렌더링마다 새로 만들지 않도록 모듈 상수나 useMemo로 만든다
const SUPPORT_ITEMS: RoadmapItem[] = [
  {
    id: 'decide.hope-return',             // '단계ID.이름' 형식, 한 번 정하면 바꾸지 않는다
    stageId: 'decide',
    title: '희망리턴패키지 신청하기',
    summary: '…',
    condition: (d) => d.businessType === 'individual',
    deadlineRule: { base: 'closureDate', kind: 'offsetDays', value: -60, shift: 'backward', recommended: true },
    dependsOn: ['decide.check-finances'], // 이 항목이 기다리는 항목 (기본 항목 ID도 가능)
    requiredBefore: ['demolition.contract'], // 반대 방향: 이 기본 항목이 이 항목을 기다린다
    linkedFeature: 'supportMatching',
    detail: { howTo: '…', where: '…', links: [], checklist: [], caution: '…' },
    source: 'supportMatching',
  },
]

<RoadmapPage extraItems={SUPPORT_ITEMS} />      // 화면에 함께 표시
buildDefaultRoadmap(diagnosis, SUPPORT_ITEMS)   // 계산만 할 때
```

- 추가 항목도 기본 항목과 똑같이 진단 조건, 단계 순서, 의존 관계 검사를 받는다. 같은 단계의 기본 항목 뒤에 붙는다.
- ID가 기본 항목과 겹치면 기본 항목을 쓰고 콘솔에 경고를 남긴다. 알 수 없는 단계, 없는 ID 의존, 순환 의존도 경고 후 정리한다.
- 마감일 규칙은 `src/lib/shared/deadline`의 `DEADLINE_RULES`나 `DeadlineRule` 형식으로 적는다.
- `requiredBefore`(반대 방향 의존): 기본 항목 데이터를 고치지 않고 "철거 업체 계약 전에 이 신청을 하세요"를 선언한다.
  `buildRoadmap`이 가리킨 항목의 `dependsOn`에 이 항목을 덧붙이므로, 가리킨 항목을 먼저 완료하려 하면 순서 경고가 뜬다.
  이 항목이나 가리킨 항목이 조건으로 숨겨지면 의존 관계도 생기지 않는다. 결과 항목에서는 `requiredBefore`가 빠진다.
  가리킨 항목에 원래 `dependencyWarning`이 있으면 그 문구가 그대로 쓰인다 (없으면 "먼저 끝내야 할 항목이 있어요: …").

### 기본 항목 상세에 링크 덧붙이기 (`relatedLinks`)

기본 항목은 그대로 두고, 다른 기능의 상세 화면으로 가는 링크만 붙일 때 쓴다 (예: '철거비 지원 신청하기' → 지원제도 상세).

```tsx
const relatedLinks = useMemo(
  () => ({ 'demolition.apply-support': [{ label: '희망리턴패키지 점포 철거비 자세히 보기', url: '/support#sp-hope-return-demolition' }] }),
  [matches],
)
<RoadmapPage relatedLinks={relatedLinks} />
```

- 항목 상세 '어디서'의 링크 목록 뒤에 붙는다. 같은 주소는 한 번만, 로드맵에 없는 항목 ID는 무시한다.
- url이 '/'로 시작하면 앱 안의 주소라 같은 탭에서 열고(→), 외부 누리집은 새 탭에서 연다(↗).

## 공용 파일 (내가 만들거나 바꾼 것)

공용 모듈(`src/lib/shared`, `src/components/shared`)을 바꿀 때는 `SHARED_CHANGES.md`에 날짜와 내용을 기록한다. 자세한 변경 이력은 그 파일을 본다.

| 파일 | 내용 |
|---|---|
| `src/lib/shared/diagnosis/` | 진단 정보 `Diagnosis` 타입, 한국어 라벨, 저장소(`getDiagnosis`·`saveDiagnosis`·`updateDiagnosis`·`clearDiagnosis`·`subscribeDiagnosis`), 판단 함수 `hasEmployees`·`hasPhysicalStore`, 예시 데이터 `mockDiagnosis` (저장 키 `closure-navigator:diagnosis:v1`) |
| `src/components/shared/hooks/useDiagnosis.ts` | 진단 정보 React 훅 `useDiagnosis` ('use client') |
| `src/lib/shared/deadline/` | 날짜 유틸(`addDays`·`addMonths`·`endOfMonth`·`daysBetween`·`todayString`), 마감일 계산 `calculateDeadline`, 영업일 보정, 이름 붙은 법정 기한 `DEADLINE_RULES`, 공휴일 `getHolidays` |
| `src/lib/shared/deadline/holidays.json` | 한국천문연구원 API로 받은 2026~2027년 공휴일 |
| `src/lib/shared/routes.ts` | 기능별 페이지 주소 `ROUTES` |
| `scripts/fetch-holidays.mjs` | 공휴일 받기 스크립트 |
| `.env.example`, `.gitignore` | 인증키 이름 안내, `.env.local` 커밋 제외 (`!.env.example` 예외) |
| `CLAUDE.md`, `SHARED_CHANGES.md` | 작업 규칙, 공용 파일 변경 기록 |

2026-11-18 팀 합의로 Vite에서 **Next.js(App Router)** 로 옮겼다. 같은 날 설정과 폴더 구조를 재무 모듈(`feature/finance-tax-nextjs`)에 맞췄다.
루트 설정 파일과 `src/app/`의 바뀐 내용은 `SHARED_CHANGES.md`에 기록했다.

### 서버 렌더링 주의

Next.js는 화면을 서버에서 먼저 그리는데, 서버에는 localStorage가 없다.
- 저장소 훅(`useDiagnosis`, `useRoadmapProgress`)은 서버에서 '저장값 없음'을 돌려준다.
- `RoadmapPage`는 `useHydrated()`가 true가 되기 전(브라우저가 이어받기 전)에는 "불러오는 중"만 보여 준다.
  그래서 진단 정보가 있는 사용자에게 진단 폼이 잠깐 보였다 사라지지 않는다.
- 오늘 날짜(`todayString()`)도 브라우저에서만 계산되게 이 구조 안에서 쓴다.

## 공휴일 데이터 갱신 (한국천문연구원 특일 정보 API)

화면(브라우저)에서 API를 직접 부르면 인증키가 노출된다. 그래서 공휴일을 미리 받아
`src/lib/shared/deadline/holidays.json`에 저장해 두고 그 파일을 쓴다.

### 1. 인증키 준비 (처음 한 번)

1. [공공데이터포털](https://www.data.go.kr)에서 **한국천문연구원_특일 정보**를 활용 신청한다.
2. `.env.example`을 `.env.local`로 **복사**하고 `HOLIDAY_API_KEY`에 인증키를 넣는다. Encoding·Decoding 키 어느 쪽이든 된다.

```sh
cp .env.example .env.local
```

`.env.local`은 커밋되지 않는다. 인증키는 절대 커밋하지 않는다.

### 2. 실행

```sh
node scripts/fetch-holidays.mjs            # 올해와 내년
node scripts/fetch-holidays.mjs 2027 2028  # 연도 지정
```

- 지정한 연도의 1~12월 공휴일을 받아 `holidays.json`에 `'YYYY-MM-DD'` 배열로 저장한다. 받지 않은 연도의 기존 데이터는 남는다.
- 실행 후 `npm test`로 확인하고 `holidays.json`을 커밋한다.
- `package.json`은 팀원 브랜치와 똑같이 유지해야 해서 npm 스크립트로 등록하지 않았다.

### 데이터를 고르는 규칙

- `holidays.json`에 있는 연도는 그 데이터만 쓴다.
- 파일이 비어 있거나 없는 연도는 `holidays.ts`의 기본 목록(2026~2027년, API 데이터와 맞춰 둔 값)을 쓴다.
- 노동절(5월 1일)이 빠진 연도는 세금 신고 기한 계산을 위해 채워 넣는다. (2026년부터는 API에 들어 있다)
- 키가 없어도 앱과 테스트는 기본 목록으로 정상 동작한다.

공휴일은 해마다 바뀐다(대체공휴일, 선거일, 임시공휴일). 매년 말에 다음 해 데이터를 받아 갱신한다.

## 실행과 확인

```sh
npm run dev     # 개발 서버 (http://localhost:3000/roadmap) — 진단 정보가 없으면 'mockDiagnosis 불러오기'(개발용) 버튼이 보인다
npm test        # 테스트
npm run typecheck  # 타입 검사만 (tsc --noEmit)
npm run build   # 타입 검사 + 프로덕션 빌드
npm start       # 빌드한 결과 실행 (개발용 버튼은 보이지 않는다)
npm run lint    # 린트
```
