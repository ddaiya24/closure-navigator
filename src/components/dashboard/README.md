# 대시보드 (/dashboard)

기능마다 브라우저에 저장된 실제 데이터를 모아 한 화면에 보여 준다. 디자인은 Stitch 원본 `dashboard/feather_close_1`(데이터 있음)·`feather_close_2`(초기 상태).

## 구조

```
src/app/dashboard/page.tsx        서버: 지원제도 AI 구조화 공고를 읽어 DashboardPage에 넘긴다
src/components/dashboard/
  DashboardPage.tsx               화면 조립, 진단 정보가 있을 때만 로드맵 계산(WithRoadmap)
                                  (왼쪽 메뉴·작은 안내는 앱 공용 AppShell·Sidebar·useAppToast, 2026-11-30)
  SummaryCards.tsx                1행: 나의 폐업 로드맵 · 예상 정산 잔액 · 받을 수 있는 지원금
  ActivityCards.tsx               2행: 다가오는 일정 · 물품 정리 · 커뮤니티 최근 글
  ui.tsx                          카드·↗ 버튼·빈 상태·알약 링크
  cardHeights.ts                  카드 최소 높이 (실제 카드·스켈레톤 공용)
  DashboardSkeleton.tsx, skeleton.module.css   로딩 스켈레톤
  hooks/useEntrance.ts, entrance.module.css    등장 효과
  (숫자 카운트업은 앱 공통 @/components/shared/motion의 CountUp·useCountUp, 2026-12-03 옮김)
  hooks/useDashboardSources.ts    재무·캘린더 개인 일정·물품·커뮤니티 저장값 읽기
src/lib/dashboard/                React 없는 계산 (형식, 다가오는 일정 고르기, 물품 단계, 그래프 경로) + __tests__/
```

## 카드별 데이터

| 카드 | 읽는 곳 | 비고 |
|---|---|---|
| 머리글 | 진단 정보(`useDiagnosis`) | 상호가 있으면 '○○ 사장님', 폐업 예정일까지 D-day |
| 나의 폐업 로드맵 | `useRoadmapProgress`·`useRoadmapView` (`@/components/roadmap`) | 지원제도 할 일(`useSupportOverview().links`)을 로드맵 화면과 똑같이 더한다. 지금 단계 = 끝나지 않은 첫 단계 |
| 예상 정산 잔액 | 재무 저장소 + 지원제도 확정 지원금(`toSubsidyRecords`) → `calculateFinance` (재무 화면과 같은 값) | 그래프는 날짜가 정해진 현금 이동이 있을 때만. 재무 공개 API에 현금 흐름이 없어 `@/lib/finance/utils/cashFlow`를 읽기만 한다 |
| 받을 수 있는 지원금 | `useSupportOverview` (`@/components/support`) | 지원제도 화면과 같은 판정·예상 금액 |
| 다가오는 일정 | 로드맵 할 일(`roadmapSchedules`, 캘린더와 같은 변환) + 캘린더 개인 일정 | 끝나지 않은 오늘 이후 일정 5개. 지난 할 일은 로드맵 카드의 '마감 지남'으로 |
| 물품 정리 | 물품 정리 작업(`loadSession`) | 단계는 물품 정리 화면과 같은 규칙, 금액은 가격 확정 품목의 단가 × 수량 |
| 커뮤니티 최근 글 | 커뮤니티 체험 저장소(`previewCommunity.list`) | 최신 3개, 제목을 누르면 글 상세 |

## 서버 렌더링과 로딩 스켈레톤 (2026-12-01)

모든 데이터가 localStorage에 있어서 서버 HTML과 첫 화면에서는 값을 알 수 없다.
- `isReady = isDashboardReady(hydrated, [재무, 개인 일정, 물품, 커뮤니티])` (`src/lib/dashboard/logic/ready.ts`):
  화면을 이어받았고 비동기로 읽는 값이 모두 'loading'이 아니면 true. 진단 정보·로드맵 진행은 이어받는 즉시 읽힌다
- 준비 전(서버 HTML 포함)에는 `DashboardSkeleton`: 실제 카드와 같은 모양·최소 높이(`cardHeights.ts`)에 둥근 블록,
  1.5초 주기의 은은한 빛(shimmer, `skeleton.module.css`, 움직임 줄이기면 끔). 초록 카드는 초록 바탕에 반투명 흰 블록
- 준비되면 실제 카드로 한 번에 바꾼다 (카드마다 따로 바뀌며 깜빡이지 않게). 바깥 틀의 `data-ready`가 'true'가 된다.
  등장 애니메이션은 실제 카드가 처음 그려질 때(= isReady가 true가 된 뒤) 시작한다 (아래 '등장 효과')
- 머리글 버튼(알림·진단 정보 수정)은 데이터와 상관없어 스켈레톤에서도 실제 버튼
- 다른 탭에서 저장값이 바뀌면 다시 읽는다 (이때는 스켈레톤으로 돌아가지 않는다)

## 이동

주소는 모두 `src/lib/shared/routes.ts`의 `ROUTES`에서 가져오고 `next/link`로 이동한다.
진단 정보 수정 → `ROUTES.diagnosisEdit`(`/roadmap?edit=diagnosis`), 재무정보 입력·시나리오 비교 → `ROUTES.financeInput`·`financeScenario`.
알림은 아직 화면이 없어 '준비 중인 기능이에요' 안내만 띄운다 (`useAppToast`). 설정 메뉴는 공용 사이드바에 있다.

## 등장 효과 (2026-12-01)

실제 카드가 처음 그려질 때(데이터 준비 뒤) `hooks/useEntrance.ts`가 정한다. 시간·순서는 `src/lib/dashboard/logic/entrance.ts`(테스트 있음),
움직임은 `entrance.module.css`의 keyframes로 transform·opacity만 바꾼다 (레이아웃은 그대로).
- 페이지를 새로 불러옴(첫 방문·새로고침): 인사 문구(+ 오른쪽 위 버튼) → 로드맵 → 정산 → 지원금 → 일정 → 물품 → 커뮤니티가 0.06초 간격으로
  아래에서 16px 떠오르며 나타난다 (각 0.45초, 감속 곡선, 앱 공통 값). 일정 카드가 떠오르기 시작하고 0.2초 뒤(0.44초)부터 표 행이 0.04초 간격으로 위로 8px
- 앱 안에서 다른 페이지에 갔다 돌아옴: 간격 없이 0.2초 페이드인만. 이번 페이지 불러오기에서 이미 보여 줬는지는 모듈 변수로 기억하므로
  새로고침·새 탭이면 다시 전체 효과 (2026-12-01 변경, 전에는 sessionStorage로 새로고침도 짧게)
- 움직임 줄이기 설정: 효과 없이 바로 보인다
- 다가오는 일정 행: 마우스를 올리면 0.15초 동안 연한 초록(#E3EFE8). 누르면 로드맵 할 일은 `/roadmap#rm-item-○○`(그 단계를 골라 스크롤),
  개인 일정은 캘린더로. 키보드·화면 읽기 프로그램은 행 안 제목 링크로 이동한다

## 숫자 카운트업과 진행률 막대 (2026-12-01)

`<CountUp />`와 `useCountUp` — 2026-12-03부터 앱 공통 `@/components/shared/motion`. 계산은 `src/lib/shared/motion.ts`(대시보드 `logic/countUp.ts`가 다시 내보냄, 테스트 있음).
- 대상: 로드맵 진행률(%)·마감 임박·마감 지남·권장 시점 지남, 정산 잔액(입력돼 있을 때), 지원금 합계(금액이 있을 때)
- 카드가 나타나기 시작할 때(등장 지연) 0.8초 동안 끝으로 갈수록 느려지는 곡선(ease-out cubic)으로 올라간다. 고정폭 숫자
- 로드맵 진행률 막대는 같은 값으로 `transform: scaleX`를 바꿔 왼쪽부터 채운다 (너비를 바꾸지 않음)
- 값이 0이면 효과 없이 0, 동작 줄이기 설정이면 바로 최종 값
- 이번 페이지 불러오기에서 마지막으로 보여 준 값을 기억해(모듈 변수), 앱 안에서 다시 들어오거나 값이 바뀌면
  0부터가 아니라 이전 값에서 새 값으로 바뀐다. 새로고침하면 0부터 다시 센다
- 지원금이 만 원으로 나누어떨어지면 만 원 단위로 센다 (중간에 원 단위로 바뀌지 않게, `supportTotalCounter`)
- 화면 읽기 프로그램: 실제 값은 숨김 글자(sr-only)로 한 번, 움직이는 숫자는 aria-hidden. 막대는 progressbar의 aria-valuenow·aria-label이 실제 값

## 카드 hover·초점과 카드 전체 클릭 (2026-12-01)

`Card`에 `href`(↗ 버튼과 같은 곳)를 주면 켜진다. 스타일은 `cardHover.module.css`.
- 마우스를 올리면(hover를 지원하는 기기에서만, 터치 기기는 제외) 카드가 2px 떠오르고 그림자가 진해진다(0.2초, 2026-12-03 앱 공통 값에 맞춤).
  ↗ 버튼은 짙은 초록 바탕·흰 화살표, 화살표는 오른쪽 위로 2px. 초록 카드는 반대로 흰 바탕·초록 화살표
- 떠오르기는 `translate` 속성으로: 등장 효과의 keyframes(`transform`)가 끝 상태를 붙잡고 있어도 함께 적용된다
- 키보드로 ↗ 버튼에 초점이 가면 같은 효과 + 3px 초점 테두리 (카드 자체는 초점을 받지 않고, 키보드 이동은 ↗ 버튼으로)
- 카드 빈 곳을 눌러도 ↗와 같은 곳으로 이동. 카드 안 링크·버튼·입력·`data-card-nav-ignore`(일정 표 행) 안을 누르면 그것만 동작,
  글자를 끌어 선택한 경우도 이동하지 않음
- 동작 줄이기 설정: 떠오르기·화살표 이동은 빼고 색·그림자만
