# 폐업 로드맵

상황 진단 정보를 바탕으로 폐업 절차를 **9단계, 50개 항목**으로 보여 주고, 항목마다 마감일을 계산해 안내한다.

- 진단 정보(업종, 직원·임대 여부, 폐업 예정일 등)에 맞는 항목만 골라 단계 순서대로 보여 준다.
- 마감일은 법정 기한·권장 시점 규칙으로 계산하고, 주말·공휴일이면 다음/이전 영업일로 옮긴다.
- 항목별 진행 상태(미완료/진행 중/완료/해당 없음)와 준비물 체크를 브라우저에 저장하고 진행률을 보여 준다.
- 먼저 해야 할 항목이 남아 있으면 완료 전에 경고한다 (막지는 않는다).
- 폐업 예정일을 바꾸면 모든 마감일을 다시 계산하고, 새로 마감이 지난 항목을 알려 준다.
- 진단 정보가 없으면 상황 진단 입력 폼을 먼저 보여 준다.

## 폴더 구조

```
src/features/roadmap/
├── index.ts                공개 API — 다른 기능은 이 파일로만 로드맵을 쓴다
├── RoadmapPage.tsx         로드맵 화면 (조립만 한다)
├── roadmap.css             로드맵 화면 스타일 (rm- 접두사)
├── data/                   단계·항목 데이터
│   ├── stages.ts           9단계
│   ├── items.ts            50개 항목 (조건, 마감일 규칙, 선행 항목, 상세 안내)
│   ├── itemIds.ts          기본 항목 ID 상수 (ROADMAP_ITEM_IDS)
│   └── types.ts            Stage, RoadmapItem 등 타입
├── logic/                  순수 함수만 (React·localStorage 의존 금지, 각각 *.test.ts)
│   ├── buildRoadmap.ts     진단 기반 항목 필터링 + extraItems 합치기 + 의존 관계 정리
│   ├── dependencies.ts     완료 전 선행 항목 검사 (checkDependencies)
│   ├── progress.ts         진행 상태 타입과 상태 변경
│   ├── stats.ts            진행률, 이번 주 할 일, 마감 지남(필수/권장 구분), 일정 변경으로 새로 지난 항목
│   ├── linkedFeature.ts    다른 기능 이동 주소·버튼 문구 (routes.ts 사용)
│   └── format.ts           날짜·D-day 표시 문구
├── store/progressStore.ts  진행 상태 저장소 (localStorage)
├── hooks/                  React 훅 (저장소·로직을 화면에 연결)
└── components/             화면 조각
    ├── DiagnosisForm.tsx         상황 진단 입력 폼 (로드맵 로직에 의존하지 않음)
    ├── diagnosisFormModel.ts     진단 폼 입력 규칙 (순수 함수, 테스트 있음)
    ├── diagnosisForm.css         진단 폼 스타일 (rm-df- 접두사)
    └── …                         요약, 단계, 항목, 상세 패널, 모달 등
```

진단 폼은 진단 화면 담당이 정해지면 옮기기 쉽도록 `DiagnosisForm.tsx`, `diagnosisFormModel.ts`,
`diagnosisForm.css` 세 파일만으로 동작한다 (의존: `src/shared/diagnosis`, `src/shared/deadline`).

## 다른 기능에서 로드맵 쓰기

다른 기능은 **`src/features/roadmap/index.ts`를 통해서만** 로드맵을 쓴다. 그 안쪽 파일은 직접 import 하지 않는다.
여기 없는 것은 내부 구현이라 예고 없이 바뀔 수 있다.

| 내보내는 것 | 용도 |
|---|---|
| `RoadmapPage`, `RoadmapPageProps` | 로드맵 화면. props: `onNavigate?`, `extraItems?` |
| `RoadmapItem`, `Stage`, `StageId`, `ItemDetail`, `ItemLink`, `ItemSource`, `LinkedFeature` | 항목을 만들 때 쓰는 타입 |
| `ROADMAP_ITEM_IDS`, `RoadmapItemId` | 기본 항목 ID 목록 (ID 오타를 타입 검사에서 잡는다) |
| `buildDefaultRoadmap(diagnosis, extraItems?)` | 화면 없이 로드맵 계산 (기본 항목 + 추가 항목) |
| `buildRoadmap(diagnosis, items, extraItems?)`, `RoadmapStageGroup` | 항목 목록을 직접 넘겨 계산 |

### 라우터 연결 (`onNavigate`)

라우터가 아직 없어서 `RoadmapPage`가 이동 함수를 prop으로 받는다. 라우터를 붙일 때 이것만 연결하면 된다.

```tsx
<RoadmapPage onNavigate={(path) => navigate(path)} />
```

- 항목 상세의 "○○로 이동" 버튼이 `onNavigate(path)`를 부른다. 주소는 `src/shared/routes.ts` 값만 쓴다.
  (재무·세금 시뮬레이터 `/simulator`, 세금 신고 가이드 `/tax-guide`, 처분 물품 정리 `/disposal`, 지원제도 매칭 `/support`)
- `onNavigate`가 없으면 버튼을 눌렀을 때 "아직 연결되지 않은 기능이에요" 안내를 보여 준다.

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
    dependsOn: ['decide.check-finances'], // 기본 항목 ID(ROADMAP_ITEM_IDS)를 가리킬 수 있다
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
- 마감일 규칙은 `src/shared/deadline`의 `DEADLINE_RULES`나 `DeadlineRule` 형식으로 적는다.

## 공용 파일 (내가 만들거나 바꾼 것)

`src/shared`를 바꿀 때는 `SHARED_CHANGES.md`에 날짜와 내용을 기록한다. 자세한 변경 이력은 그 파일을 본다.

| 파일 | 내용 |
|---|---|
| `src/shared/diagnosis/` | 진단 정보 `Diagnosis` 타입, 한국어 라벨, 저장소(`getDiagnosis`·`saveDiagnosis`·`updateDiagnosis`·`clearDiagnosis`·`subscribeDiagnosis`), 훅 `useDiagnosis`, 판단 함수 `hasEmployees`·`hasPhysicalStore`, 예시 데이터 `mockDiagnosis` (저장 키 `closure-navigator:diagnosis:v1`) |
| `src/shared/deadline/` | 날짜 유틸(`addDays`·`addMonths`·`endOfMonth`·`daysBetween`·`todayString`), 마감일 계산 `calculateDeadline`, 영업일 보정, 이름 붙은 법정 기한 `DEADLINE_RULES`, 공휴일 `getHolidays` |
| `src/shared/deadline/holidays.json` | 한국천문연구원 API로 받은 2026~2027년 공휴일 |
| `src/shared/routes.ts` | 기능별 페이지 주소 `ROUTES` |
| `scripts/fetch-holidays.mjs` | 공휴일 받기 스크립트 |
| `.env.example`, `.gitignore` | 인증키 이름 안내, `.env.local` 커밋 제외 (`!.env.example` 예외) |
| `CLAUDE.md`, `SHARED_CHANGES.md` | 작업 규칙, 공용 파일 변경 기록 |

루트 설정 파일(`package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`)은 `feature/finance-tax`와 똑같이 유지하고 있다.

## 공휴일 데이터 갱신 (한국천문연구원 특일 정보 API)

서버가 없어서 화면에서 API를 직접 부르면 인증키가 노출된다. 그래서 공휴일을 미리 받아
`src/shared/deadline/holidays.json`에 저장해 두고 그 파일을 쓴다.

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
npm run dev     # 개발 서버 (http://localhost:5173) — 진단 정보가 없으면 'mockDiagnosis 불러오기'(개발용) 버튼이 보인다
npm test        # 테스트
npm run build   # 타입 검사 + 빌드
npm run lint    # 린트
```
