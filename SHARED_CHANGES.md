# 공용 모듈(src/shared) 변경 기록

`src/shared`를 수정할 때마다 아래에 날짜·브랜치·변경 내용을 추가한다. (최신 항목이 위)

## 2026-11-26 · feature/design — Stitch 디자인 적용 (기능 변경 없음)
- 기준: 프로젝트 폴더의 `stitch_.zip` (Stitch로 만든 화면 20개). 색은 기존 공통 토큰과 같고, 모양·배치·글꼴을 맞췄다
- `src/app/layout.tsx`: 글꼴 Noto Sans KR(본문)·Source Code Pro(날짜·숫자)를 `next/font/google`로 불러옴 (빌드 때 받아 앱이 직접 제공)
- `src/app/globals.css`: 머리 띠 색(`--color-hero` 등)·모서리(`--radius-tag/control/box/panel`) 토큰, `.page-hero`·`.hero-button` 스타일,
  한국어 어절 단위 줄바꿈(`word-break: keep-all`)
- 새 공용 컴포넌트: `src/components/shared/PageHero.tsx`(화면 머리 띠), `FeatureSymbol.tsx`(기능별 상징 그림 — 홈 카드와 머리 띠에서 같은 그림)
- `src/components/shared/AppNav.tsx`: 흰 메뉴 줄, 지금 화면은 초록 글씨 + 밑줄. `navigation.ts` 메뉴 이름 '로드맵' → '폐업 로드맵'
- `src/app/page.tsx`: 로드맵으로 보내던 홈을 소개 화면으로 (기능 카드 6개가 각 화면으로 연결, '상황 진단 시작하기' → /roadmap)
- `src/lib/shared/routes.ts`: `taxGuide`를 없는 주소 `/tax-guide` → `/finance?tab=tax`로. 재무 화면이 주소의 `?tab=`으로 그 탭을 연다
- 로드맵 항목 상세의 '○○로 이동' 버튼이 실제로 이동하도록 `RoadmapWithSupport`가 `onNavigate`(router.push)를 넘김
  (전에는 '아직 연결되지 않은 기능' 안내만 나왔다). 로드맵 공개 API에 `STAGES` 추가
- 화면별: 모든 기능 화면 맨 위에 머리 띠(재무는 원/만원·데이터 초기화, 캘린더 '+ 일정 추가', 커뮤니티 '+ 글쓰기'를 띠 안으로),
  카드 모서리 20px, 버튼 알약 모양, 본문 폭 1120px. 재무 탭은 밑줄 탭, 대표 금액은 흰 카드 + 큰 초록 숫자.
  지원제도 카드 2열·큰 금액 숫자. 물품 정리 다섯 단계 표시(지금 상태로 계산, 새 저장값 없음)·차분한 박스 색
- Stitch에만 있고 앱에 없는 것(로그인, 사장님 이름, 저장 버튼, 분류 필터, 많이 본 질문 등)은 넣지 않았다
- 테스트: `e2e/calendar/roadmap.spec.ts` 메뉴 이름·제목 선택자(`.page-hero__title`), `src/lib/roadmap/__tests__/index.test.ts` 공개 API 목록

## 2026-11-25 · feature/design — 앱 전체 디자인 통일 (이름·색·굵기·머리글)
- 결정: 앱 이름 '폐업 내비게이터', 포인트 색 차분한 초록 하나, 밝은 화면만 (다크 모드는 팀이 정할 때까지 끔)
- `src/app/globals.css`: 공통 토큰을 `@theme static`으로 정의 — 바탕·카드·선·글자(종이처럼 살짝 따뜻한 회색), 초록 단계(brand-50~900),
  상태 색(danger·warn), 글꼴(`--font-sans`, `--font-mono`). Tailwind 클래스와 CSS 변수(`var(--color-…)`)로 함께 쓴다
  공통 '날짜 도장' 클래스 `.date-stamp` 추가 (마감일·D-day를 모든 화면에서 같은 모양으로)
- `src/components/finance/styles/financeTokens.css`: 공통 색은 globals.css로 옮기고 재무 전용(gain·loss·caution)만 남김. `tokens.ts` 차트 색도 맞춤
- 로드맵·지원제도: 자기 색 변수(`--rm-*`, `--sp-*`)가 공통 토큰을 가리키게 바꾸고 다크 모드 블록 삭제.
  숫자 타일·태그의 색 배경 제거, 카드·할 일 왼쪽 색 띠 제거, 그룹 제목 이모지 → 상태 점, D-day는 날짜 도장 모양
- 재무·물품 정리: 굵은 글씨(700) → 600, 재무 머리글의 앱 이름 중복 제거, 첫 화면의 아이콘 타일·그림자 제거
- 캘린더·커뮤니티: 색값을 공통 토큰으로 바꿈(분류 스크립트, 카테고리 색·일요일 빨강은 유지), 자체 머리글('다음걸음' 로고·메뉴) 제거,
  대문자 영어 라벨 제거, 표어 제목 → '일정 캘린더'·'커뮤니티', 기호(‹ › ✓ ☏ ↗ ☰) → lucide 아이콘
- `e2e/calendar/roadmap.spec.ts`: 캘린더 자체 메뉴 대신 공통 메뉴('주요 메뉴')로 로드맵 이동

## 2026-11-25 · feature/integration — 브라우저 테스트(Playwright)를 메인 앱 기준으로
- `package.json`: 개발 의존성 `@playwright/test` 1.65.1 추가(커뮤니티 앱이 쓰던 버전), 스크립트 `test:browser` 추가
  실행: `PLAYWRIGHT_CHANNEL=chrome npm run test:browser` (PC의 크롬 사용, 브라우저 따로 내려받지 않음)
- `playwright.config.ts` (새 파일): 테스트 전에 빌드하고 3200번 포트로 켬. 캘린더는 원래대로 시간대 America/Los_Angeles
- 테스트 위치: `calendar/browser-tests-next/*` → `e2e/calendar/`, `community/browser-tests/*` → `e2e/community/` (`git mv`)
  각 폴더의 Playwright 설정은 삭제. 옛 HTML 버전용 `calendar/browser-tests/`·`calendar/playwright.config.js`는 그대로 둠
- 실제 로드맵이 없어 건너뛰던 캘린더 테스트 2개(로드맵 연동)를 이제 항상 실행 → 12개 모두 통과
- `tsconfig.json`: `include`에 `e2e/**/*.ts`, `playwright.config.ts` 추가 / `.gitignore`: `test-results`, `playwright-report`

## 2026-11-25 · feature/integration — 캘린더·커뮤니티를 메인 앱으로 옮김
- 별도 앱이던 `calendar/`·`community/`의 코드를 메인 앱 `src/`로 이동 (`git mv`, 내용은 그대로)
  - 캘린더: `src/components/calendar/`, `src/lib/calendar/`, `src/components/calendar/RoadmapCalendarPage.tsx`(원래 `calendar/integration/`),
    `src/components/calendar/__tests__/roadmap.test.ts`, `src/app/calendar/page.tsx`, `src/app/calendar/integration-test/page.tsx`
  - 커뮤니티: `src/components/community/`, `src/lib/community/`, `src/app/community/`, `src/app/api/community/`
- 단독 실행용 파일(각 폴더의 `package.json`·`package-lock.json`·`next.config.ts`·`tsconfig.json`·`vitest.config.ts`, `src/app/layout.tsx`·`page.tsx`)은 삭제.
  README·테스트 기록·옛 HTML 버전(`calendar/dist`, `server.js`)·브라우저 테스트(Playwright)는 각 폴더에 그대로 둠
- `/calendar`는 로드맵 화면과 같은 할 일(지원제도 할 일 포함)을 받도록 `CalendarWithSupport`(`@/components/support`)로 그림
  (로드맵과 캘린더가 같은 값을 쓰게 `useSupportRoadmapLinks` 훅으로 묶음)
- `src/lib/shared/routes.ts`: `calendar: '/calendar'`, `community: '/community'` 추가. 공통 메뉴에 캘린더·커뮤니티 추가

## 2026-11-25 · feature/integration — 모든 페이지 위에 공통 메뉴
- `src/lib/shared/navigation.ts` (새 파일): 메뉴 항목 `NAV_ITEMS`(로드맵·지원제도·재무·세금·물품 정리, 주소는 `ROUTES`)와 `isActiveNav`
- `src/components/shared/AppNav.tsx` (새 파일): 공통 메뉴 화면. 위에 고정하지 않는다(재무 화면의 고정 탭 줄과 겹치지 않게), 좁은 화면은 가로로 밀어 보기
- `src/app/layout.tsx`: `<body>` 맨 위에 `<AppNav />`를 그린다
- 세금 신고 가이드(페이지 없음)와 캘린더·커뮤니티(별도 앱)는 아직 메뉴에 없다. 색·모양은 전체 디자인 때 다듬는다

## 2026-11-25 · feature/integration — 재무 시뮬레이터 주소를 실제 페이지에 맞춤
- `src/lib/shared/routes.ts`: `ROUTES.simulator`를 `'/simulator'` → `'/finance'` (재무 페이지는 `src/app/finance`).
  로드맵의 '재무·세금 시뮬레이터로 가기' 버튼이 없는 주소(404)로 가던 문제. 키 이름 `simulator`는 그대로 둔다.
- `ROUTES.taxGuide`(`/tax-guide`)는 아직 페이지가 없다 — 재무 담당 확인 후 정한다.

## 2026-11-23 · feature/photo — 브랜치 준비
- 루트 설정 파일, `src/app/layout.tsx`, `src/app/globals.css`, `public/favicon.svg`를 `feature/finance-tax-nextjs`에서 그대로 가져옴
- `src/lib/shared/`, `src/components/shared/`를 `feature/roadmap`에서 그대로 가져옴 (수정 없음)
- `src/components/finance/styles/financeTokens.css`를 `feature/finance-tax-nextjs`에서 그대로 복사
  (`globals.css`가 이 파일을 import해서 없으면 빌드가 실패함. 내용이 같아 합칠 때 충돌 없음, 사진 기능은 이 파일을 고치지 않음)
- `package.json`에 `@anthropic-ai/sdk` 추가, `.env.example`에 `ANTHROPIC_API_KEY=` 추가

## 2026-11-22 · feature/support — /roadmap 페이지가 AI 구조화 공고도 판정에 넣음
- `src/app/roadmap/page.tsx`: async 서버 컴포넌트로 바꾸고, `loadStructuredPrograms()`(`@/lib/support/server/loadStructuredPrograms`)로
  `src/lib/support/data/announcements.structured.json`을 읽어 `RoadmapWithSupport`의 `structured` prop으로 넘긴다.
  파일이 없거나 비어 있으면 빈 목록이라 지금 화면은 그대로다. 로드맵 코드는 바꾸지 않았다.

## 2026-11-18 · feature/support — /roadmap 페이지가 지원제도 매칭 결과를 함께 보여 줌
- `src/app/roadmap/page.tsx`: `RoadmapPage` 대신 `RoadmapWithSupport`(`@/components/support`)를 그린다.
  지원제도 매칭 결과를 로드맵 공개 API(`extraItems`, `relatedLinks`)로 넘기는 클라이언트 컴포넌트다.
  로드맵 코드(`src/lib/roadmap`, `src/components/roadmap`)는 바꾸지 않았다 (공개 API 추가는 feature/roadmap f2884e5).

## 2026-11-18 · feature/roadmap — 설정·폴더 구조를 재무 모듈(feature/finance-tax-nextjs)에 맞춤
> **공용 모듈 위치가 바뀌었다.** 내용은 그대로이고 경로만 바뀌었다.
- 공용 모듈 이동
  - `src/shared/diagnosis/` → `src/lib/shared/diagnosis/`
  - `src/shared/deadline/` → `src/lib/shared/deadline/` (`holidays.json` 포함, `scripts/fetch-holidays.mjs` 경로도 수정)
  - `src/shared/routes.ts` → `src/lib/shared/routes.ts`
  - `src/shared/diagnosis/useDiagnosis.ts` → `src/components/shared/hooks/useDiagnosis.ts`
    (lib은 React에 의존하지 않게 하려고 분리. **`@/lib/shared/diagnosis`에서는 더 이상 `useDiagnosis`를 내보내지 않는다**)
  - 테스트는 각 모듈의 `__tests__/`로 옮김
- 로드맵 이동: `src/features/roadmap/` → `src/components/roadmap/`(화면·훅·CSS) + `src/lib/roadmap/`(데이터·로직·저장소)
  - 공개 API: 화면은 `@/components/roadmap`, 서버에서도 쓸 계산은 `@/lib/roadmap`
- import: 같은 모듈 안은 상대 경로, 다른 영역은 `@/` 별칭
- 설정 파일을 재무 브랜치와 같게: `package.json`(`"type": "module"` 제거, `typecheck` 스크립트, `@tailwindcss/turbopack` → `@tailwindcss/postcss`),
  `postcss.config.mjs` 추가, `next.config.ts` 비움, `tsconfig.json`(`strict: true`, `@/*` 별칭, `src/**`만 검사),
  `vitest.config.ts`(`@` 별칭), `.oxlintrc.json` 추가, `.gitignore`
  - 다른 점 하나: `tsconfig.json` `exclude`에 `.next/dev` (개발 서버가 만든 타입 파일 때문에 빌드가 깨지는 문제)
- `src/app/layout.tsx`: 재무 쪽처럼 `icons: { icon: '/favicon.svg' }` (아이콘을 `src/app/icon.svg` → `public/favicon.svg`로 되돌림)

## 2026-11-18 · feature/roadmap — Vite → Next.js 전환 (팀 합의)
> 다른 브랜치(finance-tax, community-calendar, photo)도 합치기 전에 같은 방식으로 옮겨야 한다.
- 패키지: `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite` 제거 / `next@16.4.6`, `@tailwindcss/turbopack@4.3.4` 추가
- `package.json` 스크립트: `dev`=`next dev`, `build`=`next build`, `start`=`next start` (`preview` 삭제). `test`·`lint`(oxlint)는 그대로
- 삭제: `index.html`, `src/main.tsx`, `src/App.tsx`, `vite.config.ts`, `tsconfig.app.json`, `tsconfig.node.json`
- 추가: `next.config.ts`(Tailwind를 Turbopack으로 처리), `vitest.config.ts`(vite.config.ts에 있던 테스트 설정을 옮김)
- `tsconfig.json`을 하나로 합침. 기존 린트 옵션(noUnusedLocals 등)은 유지,
  Next.js가 요구하는 `esModuleInterop`, `isolatedModules`, `resolveJsonModule`, `plugins: next` 추가, `strict: false`(기존과 같음).
  `exclude`에 `.next/dev` 추가 — 개발 서버가 만드는 타입 파일이 noUnusedLocals에 걸려 빌드가 실패하기 때문
- `.gitignore`: `.next`, `out`, `next-env.d.ts` 추가
- `src/app/`: `layout.tsx`(lang="ko", 제목), `globals.css`(기존 `src/index.css`, `#root` 선택자 제거),
  `icon.svg`(기존 `public/favicon.svg`), `page.tsx`(/ → /roadmap으로 보냄), `roadmap/page.tsx`
- `diagnosis/useDiagnosis.ts`: 맨 위에 `'use client'` 추가. 서버 컴포넌트가 `shared/diagnosis`를 import 해도
  빌드가 깨지지 않게 한다 (훅은 클라이언트 컴포넌트에서만 호출)

## 2026-11-18 · feature/roadmap — 가입한 제도에 중소기업 사업주 산재보험 추가
> 선택(optional) 필드만 추가했다. 예전 저장값도 그대로 읽히고, 값이 없으면 미가입(답 없음)으로 본다.
- `diagnosis/types.ts`
  - `EnrolledPrograms`에 `industrialAccidentInsurance?: boolean` 추가 ('예'일 때만 true)
  - `EnrollmentAnswers`에 `industrialAccidentInsurance?: Answer` 추가 (예/아니오/모름)

## 2026-11-12 · feature/roadmap — 상황 진단 입력 폼용 진단 필드 추가
> 기존 필드 이름·의미는 바꾸지 않았다. 새 필드는 모두 선택(optional)이라 예전 저장값도 그대로 읽힌다.
> 공통 필드명은 팀 통합 때 따로 정할 예정.
- `diagnosis/types.ts`
  - `Industry`에 `'service'`(서비스) 값 추가
  - 새 타입: `Answer`(`'yes' | 'no' | 'unknown'`), `StoreType`, `ClosureStatus`, `BusinessLoan`, `ContractKind`,
    `EnrollmentAnswers`, `BusinessLocation`
  - `Diagnosis`에 선택 필드 추가: `businessName`, `location`, `openingDate`, `storeType`, `closureStatus`,
    `closureDateUndecided`, `storeAreaM2`, `hasEmployees`, `businessLoan`, `contractsToClose`, `enrollmentAnswers`,
    `selfEmployedInsuranceMonths`
  - **'모름'은 `enrollmentAnswers`에만 저장된다.** `enrolledPrograms`(boolean)는 '예'일 때만 true로 함께 채운다
  - 무점포면 `isLeased: false`, 직원 수 미입력이면 `employeeCount: 0` + `hasEmployees: true`
  - 개업일이 있으면 `operatingYears`는 개업일로 계산한 값
- `diagnosis/helpers.ts` 추가: `hasEmployees(d)`, `hasPhysicalStore(d)` — 새 필드를 먼저 보고, 없으면 기존 필드로 판단.
  **직원·점포 여부는 필드를 직접 읽지 말고 이 함수를 쓴다**
- `diagnosis/labels.ts`: 새 라벨 `ANSWER_LABELS`, `STORE_TYPE_LABELS`, `CLOSURE_STATUS_LABELS`, `LEASE_LABELS`,
  `EMPLOYEE_LABELS`, `BUSINESS_LOAN_LABELS`, `CONTRACT_LABELS`, `TAX_TYPE_UNKNOWN_LABEL`, `SIDO_NAMES`, 업종 '서비스'
- `diagnosis/industry.ts`: 서비스 업종의 허가·신고 업종 기본값은 false
- `diagnosis/mockDiagnosis.ts`: 예시 데이터에 새 필드 값 추가

## 2026-11-12 · feature/roadmap — 특일정보 API 공휴일 데이터
- `deadline/holidays.json` 추가: 한국천문연구원 특일 정보 API(getRestDeInfo)로 받은 공휴일 `'YYYY-MM-DD'` 배열
  - 갱신: `node scripts/fetch-holidays.mjs [연도...]` (자세한 방법은 `src/features/roadmap/README.md`)
  - 인증키는 `.env.local`의 `HOLIDAY_API_KEY` (커밋 금지, `.env.example` 참고)
- `getHolidays()` 동작 변경
  - `holidays.json`에 있는 연도는 그 데이터만 쓰고, 없는 연도는 기존 기본 목록을 쓴다 (연도 단위로 선택, 섞지 않음)
  - 노동절(5/1)이 빠진 연도는 신고기한 계산을 위해 채워 넣는다 (2026년부터는 API에 포함)
  - JSON이 비어 있어도 기본 목록으로 정상 동작한다
- 2026~2027년 API 데이터(46일)를 받아 커밋했다. 직접 계산했던 기본 목록과 달라서 기본 목록을 API에 맞게 고쳤다
  - **제헌절(7/17)이 공휴일**로 추가됨 (2027-07-19 대체공휴일 포함)
  - **노동절(5/1)이 공휴일**로 바뀜 (2027-05-03 대체공휴일 포함)
  - 2027년 설 연휴를 2/6~2/8 + 대체공휴일 2/9로 바로잡음 (전에는 2/5~2/8로 잘못 계산)
- `mergeHolidaySources(apiDates, defaults)` 추가 (위 규칙을 담은 순수 함수)
- `setHolidays()`를 인자 없이 부르면 기본 목록이 아니라 처음 상태(JSON + 기본 목록)로 되돌린다
- 루트 변경: `scripts/fetch-holidays.mjs`, `.env.example` 추가, `.gitignore`에 `!.env.example` 추가
  (`package.json`은 바꾸지 않음)

## 2026-11-12 · feature/roadmap — 마감일 계산 모듈
> **마감일 계산은 반드시 `src/shared/deadline`의 함수로만 한다.** (로드맵과 세금 신고 가이드가 같은 날짜를 보여주기 위해)
- `deadline/calculate.ts` 추가
  - `calculateDeadline(rule, diagnosis, holidays)` → `{ date, originalDate, adjusted } | null`
    - 기준일을 알 수 없으면 `null` (예: 임차 중이 아닌데 임대 만료일 기준 규칙, 폐업 예정일 미입력)
    - `retireDate`는 폐업 예정일과 같다고 본다
    - 주말·공휴일이면 `shift`에 따라 다음(forward) / 이전(backward) 영업일로 옮긴다
  - `isBusinessDay(date, holidays)`, `adjustToBusinessDay(date, shift, holidays)`
- `deadline/holidays.ts` 추가: 2026~2027년 공휴일 기본 목록
  - 반드시 `getHolidays()`로 읽는다. `getHolidayName(date)`, `setHolidays(목록)`(API 연동·테스트용)
  - 근로자의 날(5/1)은 국세기본법상 신고기한 연장 사유라 포함
  - 음력 공휴일·대체공휴일은 직접 계산한 값 → 한국천문연구원 API로 교체할 때 대조 필요
  - 2028년 이후는 주말만 반영됨
- `deadline/rules.ts` 추가: 이름 붙은 법정 기한 `DEADLINE_RULES`
  - `businessClosure`, `vatFinal`, `incomeTax`, `withholdingTax`, `dismissalNotice`, `finalPay`,
    `insuranceLoss`, `insuranceWorkplaceWithdraw`, `leaseNotice`
  - 사용 예: `calculateDeadline(DEADLINE_RULES.vatFinal, diagnosis, getHolidays())`
- 기존 함수(`addDays`, `addMonths`, `endOfMonth`, `daysBetween`, `todayString`)의 이름·동작은 그대로

## 2026-11-12 · feature/roadmap — 마감일 규칙 타입
- `deadline/types.ts` 추가: `DeadlineRule` 타입 (계산 함수는 다음 단계에서 추가)
  - `base`: `'closureDate' | 'retireDate' | 'leaseEndDate'` (퇴직일은 폐업 예정일과 같다고 본다)
  - `kind`: `'offsetDays' | 'offsetMonths' | 'nextMonthDay' | 'nextYearMay'`
  - `value`: 숫자, 또는 진단 정보에서 읽는 값 `{ fromDiagnosis: 'leaseNoticeMonths', sign: -1 }`
  - `shift`: 휴일이면 `'forward'`(다음 영업일, 법정 신고 마감) / `'backward'`(직전 영업일, "○일 전까지" 할 일)
  - `recommended?`: true면 법정 기한이 아닌 권장 시점
- `deadline/index.ts`에서 위 타입들을 export

## 2026-11-12 · feature/roadmap — 공용 진단 데이터 타입과 저장소
- `diagnosis/types.ts`: `Diagnosis` 타입 재정의 (**기존 필드 변경 주의**)
  - 추가: `isLicensedIndustry`, `businessNumber?`, `leaseEndDate?`, `leaseNoticeMonths`(기본 2), `operatingYears`,
    `employeeCount`, `enrolledPrograms { yellowUmbrella, selfEmployedInsurance }`, `afterPlan`
  - 변경: `industry` string → `Industry` 유니온 (`restaurant | beauty | retail | online | other`),
    `taxType`에 `null`(모름) 허용
  - 삭제: `hasEmployees` → `employeeCount > 0`으로 판단
  - 유지: `businessType`, `closureDate`, `isLeased` (finance 모듈 `BusinessProfile`과 같은 이름·값)
  - 값은 영문 코드로 저장하고 한국어 문구는 `labels.ts`의 라벨 맵(`INDUSTRY_LABELS` 등)을 쓴다
- `diagnosis/industry.ts`: `inferLicensedIndustry(industry)` — 업종으로 허가·신고 업종 여부 기본값 계산
- `diagnosis/store.ts`: localStorage 저장소 (키 `closure-navigator:diagnosis:v1`)
  - `getDiagnosis`, `saveDiagnosis`, `updateDiagnosis`, `clearDiagnosis`, `subscribeDiagnosis`
  - 진단 정보는 이 함수들로만 읽고 쓴다 (나중에 서버 DB로 바꿀 때 이 파일만 교체)
- `diagnosis/useDiagnosis.ts`: React 훅 — 한 컴포넌트에서 수정하면 다른 컴포넌트·다른 탭에도 반영
- `diagnosis/mockDiagnosis.ts`: 예시 데이터 `mockDiagnosis`, `createMockDiagnosis(기준일)`
- `deadline/date.ts`: `todayString()` 추가 — 기기 시간대 기준 오늘 날짜(YYYY-MM-DD)

## 2026-11-12 · feature/roadmap — 최초 생성
- 최초 생성
  - `diagnosis/`: 진단 정보 타입 `Diagnosis` (사업자 유형, 과세 유형, 업종, 폐업 예정일, 직원 고용 여부, 사업장 임차 여부)
  - `deadline/`: 날짜 유틸 `addDays`, `addMonths`, `endOfMonth`, `daysBetween` (YYYY-MM-DD 문자열, UTC 기준) + 테스트
  - `routes.ts`: 기능별 페이지 주소 `ROUTES` (home, roadmap, supportMatching, simulator, taxGuide, disposal)
