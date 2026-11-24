# 폐업 내비게이터 — 재무·세금 시뮬레이터 모듈

> "지금 내 가게를 폐업하면 실제로 얼마가 남을까?"
> 담당: 다은 · Next.js (App Router) + TypeScript + Tailwind CSS v4 + Recharts

## 실행

```bash
npm install
npm run dev        # http://localhost:3000/finance (/ 는 /finance로 이동)
npm test           # Vitest 단위 테스트
npm run typecheck  # tsc --noEmit
npm run build      # Next.js 프로덕션 빌드 (Vercel: Next.js 프리셋)
```

## 폴더 구조

```
src/app/
  layout.tsx                 루트 레이아웃 (단독 실행용 — 팀 공통 레이아웃 확정 시 교체)
  page.tsx                   / → /finance 리다이렉트 (단독 실행용)
  globals.css                Tailwind + 재무 토큰 import
  finance/page.tsx           /finance 라우트 (서버 컴포넌트 → FinancePage 렌더)
src/components/finance/      클라이언트 UI ('use client' 경계)
  FinancePage.tsx            모듈 진입점 (4개 탭)
  index.ts                   공개 API — 다른 모듈은 여기서 import
  *.tsx, ui/                 대시보드·입력폼·시나리오·세금가이드·차트·UI
  hooks/useFinance.ts        상태·파생 계산·자동 저장
  styles/                    디자인 토큰 (financeTokens.css, tokens.ts)
src/lib/finance/             React·브라우저 API에 의존하지 않는 순수 로직 (서버에서도 import 가능)
  index.ts                   서버 안전 공개 API
  utils/                     financeCalculator · scenarioCalculator · taxDeadlineCalculator · holidays · integrationCalculator · format
  types/ data/ services/     타입 · 세법/필드/기본값/데모 데이터 · 저장소(localStorage)
  __tests__/                 Vitest
```

## 팀 앱 통합

```tsx
import { FinancePage, type CalendarEvent } from '@/components/finance'
// 계산 로직만 필요하면(서버 컴포넌트 포함): import { calculateFinance } from '@/lib/finance'

<FinancePage
  showHeader={false}
  disposalItems={photoItems}          // 무현: DisposalItem[]
  subsidies={matchedSubsidies}        // 기범: SubsidyRecord[]
  onCalendarEventsChange={(events: CalendarEvent[]) => calendar.upsert(events)} // 희선
/>
```

연동 타입은 `src/lib/finance/types/integrations.ts` 참고. `disposalItems`·`subsidies`·`onCalendarEventsChange`는 함수/상태를 포함하므로 **클라이언트 컴포넌트**에서 넘겨야 합니다.

| 모듈 | 타입 | 계산 규칙 |
|---|---|---|
| 사진 인식 | `DisposalItem { itemId, itemName, estimatedPrice, actualSalePrice, status }` | 판매 완료 → 실제 판매액, 그 외 → 예상액, 폐기 → 0 (중복 합산 없음) |
| 지원제도 | `SubsidyRecord { programId, programName, expectedAmount, status, receivedAmount }` | `approved`·`received`만 반영, `eligible`·`applied`는 미반영 |
| 캘린더 | `CalendarEvent { id, title, date, description, completed, sourceUrl, dateKind, origin }` | 날짜를 단정할 수 없으면 `date: null` |

## 저장소 교체 (Supabase / Neon)

`FinanceRepository` (`load` / `save` / `clear`, 모두 async)를 구현해 `useFinance({ repository })` 또는 `<FinancePage repository={...} />`로 주입하면 됩니다.

## 디자인 토큰

색상은 `styles/financeTokens.css`(Tailwind `@theme`)와 `styles/tokens.ts`(차트용)에서만 정의합니다. 팀 디자인 확정 시 두 파일만 수정하세요.

## 세법 관련 원칙

- 세율·세액·감면 요건은 계산하지 않습니다.
- 부가세 폐업 확정신고: 폐업일이 속하는 달의 다음 달 25일 (기본 법정기한)
- 종합소득세: 폐업한 해의 다음 해 5월 (원칙)
- 휴일 보정은 토·일과 양력 고정 공휴일만 반영합니다. 음력 공휴일·대체공휴일은 검증된 데이터를 `extraHolidays`로 주입해야 반영됩니다.
- 원천세·지급명세서 등 정보가 부족한 항목은 날짜를 생성하지 않고 "공식 자료 확인 필요"로 표시합니다.
