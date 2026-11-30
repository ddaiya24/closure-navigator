# 대시보드 (/dashboard)

기능마다 브라우저에 저장된 실제 데이터를 모아 한 화면에 보여 준다. 디자인은 Stitch 원본 `dashboard/feather_close_1`(데이터 있음)·`feather_close_2`(초기 상태).

## 구조

```
src/app/dashboard/page.tsx        서버: 지원제도 AI 구조화 공고를 읽어 DashboardPage에 넘긴다
src/components/dashboard/
  DashboardPage.tsx               화면 조립, 진단 정보가 있을 때만 로드맵 계산(WithRoadmap)
  DashboardNav.tsx                왼쪽 아이콘 메뉴 (넓은 화면만, 주소는 ROUTES), 설정은 '준비 중' 안내
  SummaryCards.tsx                1행: 나의 폐업 로드맵 · 예상 정산 잔액 · 받을 수 있는 지원금
  ActivityCards.tsx               2행: 다가오는 일정 · 물품 정리 · 커뮤니티 최근 글
  ui.tsx                          카드·↗ 버튼·빈 상태·알약 링크
  Toast.tsx, hooks/useToast.ts    작은 안내 (alert 대신)
  hooks/useDashboardSources.ts    재무·캘린더 개인 일정·물품·커뮤니티 저장값 읽기
src/lib/dashboard/                React 없는 계산 (형식, 다가오는 일정 고르기, 물품 단계, 그래프 경로) + __tests__/
```

## 카드별 데이터

| 카드 | 읽는 곳 | 비고 |
|---|---|---|
| 머리글 | 진단 정보(`useDiagnosis`) | 상호가 있으면 '○○ 사장님', 폐업 예정일까지 D-day |
| 나의 폐업 로드맵 | `useRoadmapProgress`·`useRoadmapView` (`@/components/roadmap`) | 지원제도 할 일(`useSupportOverview().links`)을 로드맵 화면과 똑같이 더한다. 지금 단계 = 끝나지 않은 첫 단계 |
| 예상 정산 잔액 | 재무 저장소 → `calculateFinance` (재무 화면과 같은 값) | 그래프는 날짜가 정해진 현금 이동이 있을 때만. 재무 공개 API에 현금 흐름이 없어 `@/lib/finance/utils/cashFlow`를 읽기만 한다 |
| 받을 수 있는 지원금 | `useSupportOverview` (`@/components/support`) | 지원제도 화면과 같은 판정·예상 금액 |
| 다가오는 일정 | 로드맵 할 일(`roadmapSchedules`, 캘린더와 같은 변환) + 캘린더 개인 일정 | 끝나지 않은 오늘 이후 일정 5개. 지난 할 일은 로드맵 카드의 '마감 지남'으로 |
| 물품 정리 | 물품 정리 작업(`loadSession`) | 단계는 물품 정리 화면과 같은 규칙, 금액은 가격 확정 품목의 단가 × 수량 |
| 커뮤니티 최근 글 | 커뮤니티 체험 저장소(`previewCommunity.list`) | 최신 3개, 제목을 누르면 글 상세 |

## 서버 렌더링

모든 데이터가 localStorage에 있어서 서버 HTML과 첫 화면은 '불러오는 중'으로 그리고, 화면을 이어받은 뒤 읽는다
(빈 데이터의 '정보를 입력해 주세요'가 잠깐 보였다가 바뀌지 않게). 다른 탭에서 저장값이 바뀌면 다시 읽는다.

## 이동

주소는 모두 `src/lib/shared/routes.ts`의 `ROUTES`에서 가져오고 `next/link`로 이동한다.
진단 정보 수정 → `ROUTES.diagnosisEdit`(`/roadmap?edit=diagnosis`), 재무정보 입력·시나리오 비교 → `ROUTES.financeInput`·`financeScenario`.
설정·알림은 아직 화면이 없어 '준비 중인 기능이에요' 안내만 띄운다.
