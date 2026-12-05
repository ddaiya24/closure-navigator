# 공용 모듈(src/shared) 변경 기록

`src/shared`를 수정할 때마다 아래에 날짜·브랜치·변경 내용을 추가한다. (최신 항목이 위)

## 2026-12-05 · feature/auth — 아이디 규칙 변경, 커뮤니티를 로그인 계정과 연결
- 아이디 규칙: 영문 또는 영문·숫자 8~20자 (영문만 가능, 숫자만은 불가)
- 커뮤니티(사용자 요청): `currentUser.ts`의 `getCurrentUser`가 로그인 세션을 먼저 본다 (로그인했으면 체험 사용자 헤더 무시).
  `/api/community/session`이 `account: true`를 돌려주면 화면은 체험 상태 선택 대신 '내 아이디로 참여 중'을 보여 준다.
  `Actor.demoKey`는 선택 항목. 로그인하지 않았으면 예전처럼 체험 사용자 A/B

## 2026-12-05 · feature/auth — 로그인(아이디)과 계정 저장(Neon DB)
- 새 기능 폴더: `src/lib/auth`(아이디 규칙·동기화 키·서버 세션/DB), `src/components/auth`(로그인 화면·AccountSync·로그아웃),
  `src/app/login`, `src/app/api/auth/{check-id,signup,login,logout,session,data}`, `scripts/auth/migrate.mjs` (자세히: `src/components/auth/README.md`)
- DB(Neon): `users.login_id` 열 + `lower(login_id)` 고유 색인, 새 테이블 `auth_sessions`·`user_data` (기존 행·커뮤니티 테이블은 그대로)
- `src/lib/shared/routes.ts`: `ROUTES.login = '/login'`
- `src/app/page.tsx`: '내 폐업 계획 시작하기'가 `/dashboard` 대신 `/login`으로 (로그인했으면 /login이 대시보드로 보냄)
- `src/components/shared/AppShell.tsx`: `/login`도 메뉴 없이, 모든 페이지에 `<AccountSync />`, 로그아웃 처리(토스트 안내)
- `Sidebar.tsx`·`MobileTabBar.tsx`: 로그인했을 때만 로그아웃 버튼 (`userLabel`·`onLogout` 속성, 없으면 이전과 같음)
- `PageHero.tsx`: `feature`를 선택 항목으로 — 비우면 오른쪽 원에 깃털 로고 (로그인 화면)
- 각 기능의 저장 방식은 그대로다. 새 저장 키를 계정에 저장하려면 `src/lib/auth/syncKeys.ts`의 `SYNCED_KEYS`에 더한다

## 2026-12-05 · feature/support-confirm — 머리 띠 겹침, 데모 초기화, 지원제도 → 재무·대시보드 연동
- `src/app/globals.css` (`.page-hero`): 좁은 화면(≤640px)과 태블릿 폭에서 상징 그림이 설명·버튼과 겹치던 문제 수정
  - `.page-hero`에 `container-type: inline-size`, `.page-hero__text`·`.page-hero__actions`에 머리 띠 폭(cqw) 기준 오른쪽 여백
    (본문 폭 1120px 바깥 여백이 충분한 넓은 화면에서는 0)
  - ≤640px: 원 176px·그림 72px(scale 0.5)로 오른쪽 아래 구석에, 설명·버튼만 오른쪽 76px 비움 (제목은 전체 폭)
- `src/lib/shared/demo/loadDemoScenario.ts`: '가상 사례 불러오기' 때 지원제도 확정 기록(`closure-navigator:support-confirmed:v1`)도 지움
- `src/app/finance/page.tsx`: `FinancePage` 대신 `FinanceWithSupport`(@/components/support)를 그림 → 확정된 지원제도 예상 금액이
  재무의 `subsidies`(지급 확정)로 들어가 남는 돈에 더해짐 (재무 담당 동의, 사용자 결정). 재무 `IntegrationPanel.tsx`에 안내 문구 추가
- 대시보드 `useFinanceSnapshot(subsidies)`·`DashboardPage.tsx`: 예상 정산 잔액도 같은 지원금으로 계산 (재무 화면과 같은 값)

## 2026-12-05 · feature/support-confirm — 화면 머리 띠 기능 심볼을 홈 카드 아이콘과 같게
- `src/components/shared/FeatureSymbol.tsx`: 6개 기능 심볼을 홈 기능 카드 아이콘(`src/components/landing/FeatureIcon.tsx`)이
  멈춘 뒤 모양·색과 똑같이 다시 그림 (120×120 viewBox, 머리 띠에서는 144px). 움직임은 없음.
  `tone` 속성을 없애고 `size` 속성(기본 144)을 둠 → `PageHero.tsx`에서 `tone="hero"` 제거

## 2026-12-03 · feature/motion — 공통 페이지 전환과 상호작용 효과
- 새 파일 `src/app/template.tsx`: 페이지가 바뀔 때 본문만 0.35초 동안 12px 떠오르며 나타남 (사이드바 고정, 홈·대시보드 제외, 주소가 key)
- `src/app/motion.css` 추가 규칙: `.motion-page`, 머리 띠(`.page-hero__*`·로드맵 `.rm-header`) 순차 등장, 모든 `button`·`.hero-button` 누름(scale 0.97)과
  0.15초 색 변화(base 층이라 화면별 transition이 우선), `.motion-lift`(hover 2px), `.motion-indicator`(탭 선택 표시 이동),
  `.motion-dialog`(모달 열기 0.3초·닫기 0.2초·배경 페이드), `.motion-pop`, `.motion-shake`
- 새 훅 `useExitPresence`(닫힘 효과 동안 마지막 내용 유지, key로 같은 항목 판단), `useDialogExit`(닫히는 순간 모달을 풀어 뒤 화면을 바로 쓸 수 있게),
  `useSlidingIndicator`(선택 표시 위치 계산), `useRevealGroup`
- 브라우저 테스트 `e2e/calendar/*.spec.ts`: 대화상자 선택을 `dialog:not([data-exiting])`로 (닫히는 중인 창은 0.2초 동안 DOM에 남음)
- `<RevealGroup>`은 자식을 감싸지 않고 부모가 직접 자식의 등장을 관리하도록 바꿈 (grid·flex 배치 유지)
- `src/components/shared/Sidebar.tsx`: 선택된 메뉴의 초록 원을 하나만 그려 다른 메뉴로 0.3초 동안 이동
- 페이지 파일: 로드맵·지원제도·재무(4개 탭)·물품 정리·캘린더·커뮤니티 본문 섹션을 `RevealGroup`으로,
  로드맵 모달 3개·캘린더 대화상자 3개에 닫힘 효과, 재무·커뮤니티·로드맵 단계 탭에 선택 표시 이동, 재무 시나리오 카드 hover

## 2026-12-03 · feature/motion — 공용 애니메이션 기반
- 새 파일 `src/lib/shared/motion.ts`: 공통 움직임 값 `MOTION`(등장 0.45초·16px·cubic-bezier(0.22,1,0.36,1), 빠른 반응 0.15초,
  순차 간격 0.06초·최대 6개, 페이지 전환 0.35초·12px, 탭 0.25초, 모달 0.3/0.2초, 카운트업 0.8초, 안전장치 2초),
  `staggerDelay`, 카운트업 계산(`countUpValue`·`easeOutCubic`·`shouldCountUp`, 대시보드에서 옮김), `prefersReducedMotion`
- 새 파일 `src/app/motion.css` (globals.css가 불러옴): 같은 값의 CSS 변수 `--motion-*`, `.motion-reveal`(2초 안전장치 포함),
  `.motion-skeleton`, `.motion-fade-in`. 동작 줄이기면 이동·확대 없이 짧은 페이드만
- 새 공용 컴포넌트 `src/components/shared/motion/`: `<Reveal>`·`useReveal`(15% 보이면 한 번), `<RevealGroup>`(0.06초 간격, 6개까지),
  `useCountUp`·`<CountUp>`(대시보드 `CountUp.tsx`·`hooks/useCountUp.ts`를 옮김, 서버·첫 그림은 최종 값이라 hydration 안전)
- 대시보드를 공통 값에 맞춤: 등장 20→16px, 간격 70→60ms, 일정 표 행은 카드 등장 0.2초 뒤부터, hover 3→2px.
  `src/lib/dashboard/logic/countUp.ts`는 공통 함수를 다시 내보낸다 (기존 import 유지)

## 2026-12-03 · feature/demo-scenario — 발표용 가상 사례 '볕들카페'로 데모 데이터 교체
- 새 공용 모듈 `src/lib/shared/demo/`: `scenario.ts`(진단·로드맵 진행·지원제도 추가 질문·재무·캘린더 일정·커뮤니티 글, 순수 데이터),
  `loadDemoScenario.ts`(브라우저 저장소에 한 번에 넣기), `communityPosts.json`(커뮤니티 글 — 화면과 DB 스크립트가 함께 읽음)
- 랜딩(`src/app/page.tsx`) 바닥글에 네모 버튼 '가상 사례 불러오기'(`src/components/landing/DemoScenarioButton.tsx`) → 대시보드로 이동.
  저장된 정보가 있으면 덮어쓰기 전에 확인 창
- 기존 데모 제거·교체: 재무 '데모 데이터로 둘러보기'와 연동 샘플은 가상 사례 값으로(`src/lib/finance/data/demoData.ts`),
  예전 재무 데모 값은 계산 테스트 고정값 `src/lib/finance/__tests__/fixtures.ts`로 옮김(테스트 기대값 유지).
  로드맵 개발용 'mockDiagnosis 불러오기' 버튼 삭제, 랜딩 휴대폰 미리보기도 가상 사례 진단 사용.
  `createMockDiagnosis`·`mockDiagnosis`는 테스트 고정값으로만 남김
- DB 커뮤니티 글: `node --env-file=.env.local scripts/community/seed-demo-posts.mjs` (지우기 `--remove`)

## 2026-12-03 · feature/neon-db — 커뮤니티를 Neon DB에 연결 (DATABASE_URL 없으면 로컬 체험 모드 그대로)
- 루트 설정 `playwright.config.ts`: 테스트 서버(webServer)에 `env: { DATABASE_URL: '' }`.
  .env.local에 DB 주소가 있어도 브라우저 테스트가 실제 Neon DB에 글을 쓰지 않고 커뮤니티를 로컬 체험 모드로 확인한다
- 물품 정리(다른 기능) 판매글 초안에 품목 ID를 함께 넘김: `SaleDraft.draftId?`(`src/lib/disposal/types.ts`),
  `buildSaleDraft(title, body, images, draftId?)`, `ListingPanel`의 '커뮤니티에 올리기'가 `item.id`를 넘긴다.
  커뮤니티 초안 형식(`src/lib/community/types.ts`의 `SaleDraft`)도 `draftId?`를 받는다 — 없어도 예전처럼 동작
- 새 스크립트 `scripts/community/seed-demo-users.mjs`: 체험 사용자 A·B를 users에 만든다 (같은 닉네임이 있으면 건너뜀)
  실행: `node --env-file=.env.local scripts/community/seed-demo-users.mjs`

## 2026-12-03 · feature/neon-db — Neon(PostgreSQL) 연결 설정
- 의존성 추가: `@neondatabase/serverless` ^1.2.1 (lock 1.2.1, 하위 의존성 없음). 받은 뒤 `npm install` 한 번
- 새 파일 `src/lib/shared/db/client.ts` (서버 전용, 맨 위 `import 'server-only'` → 클라이언트 컴포넌트에서 불러오면 빌드 실패)
  - `getDb()`: 쿼리 함수(neon HTTP), DATABASE_URL이 없으면 null / `requireDb()`: 없으면 `DbNotConfiguredError`
  - `isDbConfigured()`: DATABASE_URL이 있으면 true. 없어도 앱은 죽지 않고 로컬 체험 모드로 돌아갈 때 쓴다
  - 쿼리는 값을 문자열에 붙이지 않고 매개변수로 (sql`... ${값}` 또는 sql.query('... $1', [값]))
- `.env.example`에 `DATABASE_URL=` 이름만 추가 (값은 각자 `.env.local`, `NEXT_PUBLIC_` 금지). Vercel 환경변수에도 넣어야 배포본이 DB를 쓴다

## 2026-12-03 · main — 사이드바 로고 → 홈(랜딩), 대시보드 로그아웃 버튼 삭제
- `src/components/shared/Sidebar.tsx`: 맨 위 로고(깃털 + Feather Close) 주소를 `ROUTES.dashboard` → `ROUTES.home`('/')으로.
  링크 이름 'Feather Close 홈으로 이동', 말풍선 '홈으로 이동'. 대시보드는 메뉴의 '대시보드'로 간다
- (대시보드 모듈) 머리글의 '로그아웃' 버튼(홈으로 가는 링크)을 없앰 — 같은 역할을 사이드바 로고가 맡는다

## 2026-12-01 · feature/landing-carousel — 홈 맨 아래 섹션 → 깃털 배경 + '상황 진단 시작하기'
- `src/app/page.tsx`: 맨 아래 '정리가 끝나야 새로 시작할 수 있어요' 문구 섹션을 `<FeatherFallCta />`로 교체.
  짙은 초록 상자(히어로 색, 높이 420px / 좁은 화면 320px)에 흰 깃털이 흔들리며 떨어지고, 가운데 버튼(`hero-button`, 주소 `ROUTES.roadmap` 그대로)만 둔다
- 새 컴포넌트 `src/components/landing/FeatherFallCta.tsx`(+ `.module.css`)와 사진을 본뜬 흰 깃털 SVG 두 종류(재사용 가능):
  `Feather.tsx`(곧은 깃털)·`PaintedFeather.tsx`(넓은 깃털), 공용 계산 `featherMath.ts`.
  깃털 16개 = 모양마다 8개 (좁은 화면 10개 = 5개씩).
  버튼은 섹션이 30% 보이면 0.6초 뒤 1.2초 동안 떠오르며 나타남. 움직임 줄이기면 깃털 3개 정지·버튼 처음부터 보임. 새 패키지 없음

## 2026-12-01 · feature/landing-carousel — 홈 '이용 순서' 섹션 → 서비스 차별점 3D 원형 캐러셀
- `src/app/page.tsx`: '01 상황 진단 / 02 맞춤 로드맵 / 03 지원 신청' 섹션과 `STEPS` 데이터를 지우고 그 자리에 `<FeatureCarousel />`.
  머리 띠, 'Feather Close가 함께하는 일', 맨 아래 '상황 진단 시작하기'는 그대로
- 새 컴포넌트 `src/components/landing/FeatureCarousel.tsx`(+ `.module.css`), 계산 `src/lib/landing/carousel.ts`(+ 테스트).
  '사장님을 위한, 맞춤 도우미' 카드 4장(맞춤 로드맵·마감 캘린더·재무·세금 시뮬레이터·물품 정리, 링크 없이 소개만)을 3D 고리에 올려
  끌기·스와이프·점·화살표·방향키로 돌린다. 동작 줄이기 설정이면 2×2 격자(좁은 화면은 세로 목록). 새 패키지 없음

## 2026-12-01 · feature/roadmap-ux — 로드맵 화면 디자인 개편 (roadmap design.html, 캘린더 e2e 제목 선택자 수정)
- 로드맵 화면에 초록 머리 띠(`PageHero`)가 없다. 흰 바탕 머리글의 제목은 `h1.rm-title`('나의 폐업 로드맵')
- 구성: 머리글(폐업 예정일·완료 수·원형 진행률) → 주요 일정 타임라인 → 왼쪽 9단계 목록 | '다음 할 일' 카드 + 고른 단계의 할 일.
  할 일 줄(`#rm-item-…`)은 고른 단계의 것만 화면에 있다. `/roadmap#rm-item-○○`로 열면 그 단계를 고르고 그 줄로 스크롤
- 바로 전 단계의 상단 요약(숫자 카드·이번 주/다음 주 할 일)·단계 접기·'마감 임박/지남/권장 시점 지남' 필터는 사용자 결정으로 뺐다.
  대시보드의 '마감 임박'(`useRoadmapView().urgent`)은 그대로. 펼침 기록 키 `closure-navigator:roadmap-stage-open:v1`은 더 이상 쓰지 않는다
- 폐업 예정일 [변경] 버튼과 입력칸 `#rm-closure-date`·[저장]은 이름 그대로 (머리글 한 줄 안으로 옮김)
- 캘린더 담당 테스트(사용자 확인 후 수정): `e2e/calendar/roadmap.spec.ts`의 `.page-hero__title` 3곳 → `.rm-title` (검사 내용은 그대로)
- 진행 상태 값·저장 형식은 그대로

## 2026-11-30 · feature/roadmap-ux — 로드맵 단계 접기와 할 일 필터 (캘린더 e2e 주소·대시보드 '마감 임박' 수정)
- 로드맵은 이제 현재 단계(끝나지 않은 항목이 있는 가장 앞 단계)만 펼치고 나머지는 접는다. 접힌 단계의 항목 줄(`#rm-item-…`)은 화면에 없다.
  주소 `/roadmap#rm-item-○○`로 열면 그 단계를 펼치고 그 줄로 스크롤한다 (캘린더 '로드맵에서 보기'가 이 주소를 쓴다)
- '마감 임박' 정의: 이번 주(오늘~7일) 할 일 중 꼭 지켜야 하는 기한만 (권장 시점 제외). 전에는 이번 주 할 일 전체 수였다.
  로드맵 요약 카드·필터·대시보드 '나의 폐업 로드맵' 카드가 같은 값(`useRoadmapView().urgent`)을 쓴다
- 캘린더 담당 테스트(사용자 확인 후 수정): `e2e/calendar/roadmap.spec.ts`, `e2e/calendar/mobile.spec.ts`의
  `roadmap.goto('/roadmap')` → `roadmap.goto('/roadmap#rm-item-report.business-closure')` (7단계 항목이 펼쳐진 채로 열리게)
- 대시보드(`src/components/dashboard/DashboardPage.tsx`): '마감 임박' = `view.urgent.length` (전에는 `view.thisWeek.length`)
- 진행 상태 값·저장 형식은 그대로. 펼침 기록은 새 키 `closure-navigator:roadmap-stage-open:v1`

## 2026-11-30 · feature/roadmap-ux — 로드맵 할 일 줄의 상태 드롭다운 → 체크박스·'⋯' 메뉴 (캘린더 e2e 테스트 선택자 수정)
- 로드맵 할 일 줄(`#rm-item-…`)에 상태 `<select>`(combobox)가 더 이상 없다. 왼쪽 원형 체크박스(이름 '○○ 완료 표시')로 완료/미완료,
  오른쪽 '○○ 상태 더보기' 버튼 메뉴(`menuitemradio`)로 진행 중·해당 없음. 줄의 상태는 클래스 `rm-item--todo|doing|done|skipped`로 알 수 있다.
  상세 패널의 네 가지 상태 선택은 그대로. 진행 상태 값·저장 형식(`closure-navigator:roadmap-progress:v1`)은 바뀌지 않음
- 캘린더 담당 테스트(사용자 확인 후 수정): 로드맵 줄 드롭다운을 쓰던 부분만 바꿈, 검사 내용은 그대로
  - `e2e/calendar/roadmap.spec.ts`: `toHaveValue('done')` → `toHaveClass(/rm-item--done/)`, `selectOption('doing'|'skipped')` → '⋯' 메뉴에서 선택
  - `e2e/calendar/mobile.spec.ts`: `toHaveValue(상태)` → `toHaveClass(/rm-item--상태/)`, `selectOption('todo'|'done')` → 체크박스 누르기

## 2026-11-30 · feature/layout-sidebar — 상단 바 제거, 모든 페이지에 왼쪽 고정 사이드바 (홈 제외)
- `src/app/layout.tsx`: `<AppNav />`(상단 흰색 바)를 빼고 `<AppShell>`로 감쌈. `AppNav.tsx` 파일은 아직 남겨 둠(어디서도 그리지 않음)
- 새 공용 컴포넌트 `src/components/shared/`
  - `AppShell.tsx`: 주소가 홈('/')이면 페이지만, 그 밖에는 사이드바 + 본문(넓은 화면 왼쪽 여백 92px / 좁은 화면 아래 여백 = 탭 바 높이) + 하단 탭 바.
    route group으로 페이지 폴더를 옮기지 않으려고(팀원 폴더 경로 유지) 주소로 나눈다
  - `Sidebar.tsx`: 768px 이상, 화면 왼쪽 고정(폭 92px). 맨 위 로고(깃털 + Feather Close → 대시보드), 메뉴 7개, 맨 아래 설정('준비 중' 안내).
    지금 화면 메뉴(하위 주소 포함)는 짙은 초록 원 + `aria-current="page"`. 메뉴 이름은 예전 상단 바와 같은 '주요 메뉴'(e2e 테스트가 이 이름을 쓴다)
  - `MobileTabBar.tsx`: 768px 미만 하단 고정 탭 바. 대시보드·로드맵·지원제도·캘린더 + 더보기(재무·세금, 물품 정리, 커뮤니티, 설정).
    층(z-index 9)을 캘린더 저장 안내(`#feedback`, z-index 10)보다 아래로 둠
  - `appMenu.ts`(메뉴 목록, 주소는 ROUTES), `Toast.tsx`·`hooks/useToast.ts`(대시보드에서 옮김), `hooks/useAppToast.ts`(앱 전체에서 안내 하나)
- `src/app/page.tsx`(홈): 머리 띠 왼쪽 위에 흰 로고(→ 대시보드). 넓은 화면은 위 32px·본문 정렬선에 띄우고, 좁은 화면은 맨 위 줄에 둔다.
  글자 등장·배경 반원·휴대폰 애니메이션은 그대로
- 대시보드: 자체 왼쪽 메뉴(`DashboardNav`)를 지우고 공용 사이드바를 씀
- 팀원 페이지 파일은 고치지 않음. 모든 화면의 머리 띠(PageHero)가 사이드바 오른쪽부터 시작하는 것을 1440px·375px에서 확인, 브라우저 테스트 12개 통과

## 2026-11-30 · feature/dashboard — 대시보드 페이지(/dashboard)와 주소 추가
- `src/lib/shared/routes.ts`: `dashboard: '/dashboard'`, `diagnosisEdit: '/roadmap?edit=diagnosis'`(상황 진단 수정 양식),
  `financeInput: '/finance?tab=input'`, `financeScenario: '/finance?tab=scenario'`(재무 탭은 FinancePage가 이미 `?tab=`을 지원) 추가. 기존 주소는 그대로
- 새 페이지 `src/app/dashboard/page.tsx` + `src/components/dashboard/`(화면) + `src/lib/dashboard/`(계산·형식, 테스트 `__tests__/`).
  Stitch 디자인 `dashboard/feather_close_1·2`를 앱 토큰(brand-700·brand-50·surface)과 lucide 아이콘으로 옮김. 카드 값은 각 기능의 저장 데이터를 읽기만 한다
  (로드맵 진행·진단, 재무 정산 요약, 지원제도 판정, 캘린더 개인 일정, 물품 정리 작업, 커뮤니티 글). 다른 기능의 데이터는 쓰지 않는다
- `src/app/page.tsx`: 홈 머리 띠 '내 폐업 계획 시작하기' 버튼 → `ROUTES.dashboard` (전에는 `ROUTES.roadmap`).
  홈 아래쪽 '상황 진단 시작하기' 버튼은 그대로 `ROUTES.roadmap`
- 공통 메뉴(`AppNav`·`navigation.ts`)는 바꾸지 않음: 대시보드는 아직 공통 메뉴에 없고 홈 버튼·대시보드 왼쪽 메뉴·주소로 들어간다
- 재무 모듈(`src/lib/finance`)은 고치지 않았다. 정산 잔액 그래프에 공개 API에 없는 `@/lib/finance/utils/cashFlow`의 함수를 읽기만 해서 쓴다
  (재무 화면 useCashFlow와 같은 계산). 재무 공개 API에 내보내 주면 그쪽 import로 바꾼다
- 로드맵·지원제도(기범 담당) 공개 API 추가: `@/components/roadmap`에 `useRoadmapProgress`·`useRoadmapView`, `@/lib/roadmap`에 마감 통계,
  `@/components/support`에 `useSupportOverview`. 로드맵 `/roadmap?edit=diagnosis`로 진단 수정 양식 바로 열기

## 2026-11-27 · feature/rebrand-feather-close — 브랜드명 '폐업 내비게이터' → 'Feather Close' (문구·로고만, 기능·레이아웃 변경 없음)
- `src/components/shared/AppNav.tsx`: 왼쪽 브랜드를 lucide `Feather` 아이콘(18px, 장식) + 'Feather Close'로. 헤더 높이·색·메뉴 배치는 그대로
- `src/app/layout.tsx`: 기본 탭 제목 'Feather Close | 소상공인을 위한 폐업 정리 서비스'
- 페이지별 탭 제목의 서비스 이름만 교체: `roadmap`·`support`·`finance`·`disposal`·`calendar`의 `page.tsx` ('… · Feather Close')
- `src/app/page.tsx` 홈 문구: 라벨 '소상공인을 위한 폐업 정리 서비스', 제목 '폐업의 끝을, 조금 더 가볍게',
  설명 '복잡한 폐업 절차부터 재무·세금, 지원제도까지 Feather Close가 새로운 시작을 함께 준비합니다.', 머리 띠 버튼 '내 폐업 계획 시작하기',
  'Feather Close가 함께하는 일', 바닥글. 설명이 넓은 화면에서 한 줄이 되도록 md 이상 최대 폭 720px
- `src/components/landing/preview/previewContent.ts`: 휴대폰 목업 앱 바 글자만 'Feather Close'
- 바꾸지 않음: 저장소·폴더·패키지 이름, API·환경변수, README·CLAUDE.md 등 개발 문서, 홈 아래쪽 '상황 진단 시작하기' 버튼

## 2026-11-26 · feature/design — 홈 외 화면 unslop 다듬기 (사용자가 고른 11가지, 기능·데이터 변경 없음)
- 공통: 화면 머리 띠 제목 위 알약 라벨 → 조용한 연초록 글자 (`globals.css`의 `.page-hero__eyebrow`)
- 글자 기호 → lucide 아이콘: 지원제도 펼치기 ▾ → ChevronDown, 로드맵 상세·변경 알림·지원제도 링크의 → → ArrowRight,
  캘린더·커뮤니티 '+ 일정 추가'·'+ 이 날짜에 일정 추가'·'+ 글쓰기' → Plus, 캘린더 ★·☆·✓ → Star·Check
  (버튼 이름이 바뀌어 `e2e/calendar/calendar.spec.ts`·`mobile.spec.ts`·`roadmap.spec.ts`, `e2e/community/community.spec.ts` 선택자 수정)
- 로드맵 할 일 줄: '권장' 태그·상태 알약 → 배경 없는 글자, '휴일 조정' 태그는 줄에서 빼고 상세 패널에만
- 지원제도: 'AI 설명' 알약 → 문단 끝 작은 회색 글자 'AI가 쓴 설명'
- 재무: 화면 문구를 '~해요'체로 (`src/components/finance`만, `src/lib/finance`의 세금 안내·계산 메시지는 그대로),
  11px 글자 → 12px, D-day 알약 → 공통 날짜 도장(`.date-stamp`), 차트 색 정리(기본·핵심 brand / 비교 brandSoft·회색 / 빨강은 부족일 때만)
- 캘린더: '지원·상담' 파란색·'기타' 보라 배경 → 초록 계열·바탕색, 다짐형 문구 → 하는 일을 말하는 문구
- 커뮤니티: 검색창 옆 '검색' 글자 → 입력칸 안 돋보기 아이콘 (화면 읽기용 이름 '제목과 본문 검색'은 그대로)
- `e2e/calendar/roadmap.spec.ts`: 캘린더에도 머리 띠 제목(`.page-hero__title`)이 생겨 로드맵 이동 전 제목을 읽던 문제 → 이동(주소·제목)을 기다린 뒤 비교

## 2026-11-26 · feature/design — 앱 전체 글꼴 통일 (Wanted Sans 제목·숫자·버튼 / Pretendard 나머지)
- 글꼴 파일: `src/app/fonts/` — Pretendard v1.3.9 `PretendardVariable.woff2`(굵기 45~920), Wanted Sans v1.0.3
  `WantedSansVariable.woff2`(400~1000), 각 OFL 라이선스. 공식 GitHub 배포본, 외부 CDN 없음. Noto Sans KR 제거
- `src/app/layout.tsx`: `next/font/local`로 `--font-body`(Pretendard)·`--font-wanted`(Wanted Sans), 날짜 도장용 Source Code Pro는 그대로
  (Wanted Sans를 `--font-display`로 바로 부르면 아래 토큰이 자기 자신을 가리키게 되어 변수 이름을 나눔)
- `src/app/globals.css`: 토큰 `--font-sans`·`--font-display`·`--font-mono` (글꼴 이름은 여기 대체 목록에만).
  글자 규칙 클래스(Tailwind `@utility`) `text-hero-title`, `text-page-title`, `text-section-title(-lg)`, `text-card-title`,
  `text-figure(-lg/-sm/-xs)`, `text-button`, `text-body`, `text-label`, `text-caption` — 표는 globals.css 주석.
  입력칸·버튼·선택창 `font: inherit`, placeholder, 클래스 없는 h1~h4도 Wanted Sans, 차트(recharts) 글자 규칙, body 줄간격 1.6
- 모듈별 (글꼴·굵기·크기·자간·줄간격만, 로직·레이아웃·색은 그대로):
  - 로드맵·상황 진단·지원제도 CSS: 파일 위 `@reference "…/globals.css"` + 제목·숫자·버튼 선택자에 `@apply text-…`.
    지원제도 금액(`.sp-program__amount`)은 고정폭 → Wanted Sans 숫자
  - 캘린더·커뮤니티 CSS 모듈: h1·h2·h3·통계 숫자·버튼에 `@apply`, 화면 폭별 제목 크기 덮어쓰기 삭제.
    커뮤니티 `.root button{font:inherit}`이 버튼 굵기를 덮던 문제 → `:where()`로 우선순위 낮춤
  - 재무: 카드 제목·대표 금액(`text-figure-lg`, 고정폭 → Wanted Sans)·요약 금액·체크리스트 제목·주요 버튼, 차트 막대 수치 라벨
  - 물품 정리: 단계 제목(16 → 22px `text-section-title`)·합계 금액·주요 버튼·단계 번호
  - 공통 메뉴 로고, 홈 화면 제목·카드·단계 번호, 휴대폰 미리보기(축소판이라 크기는 그대로 글꼴·굵기만)

## 2026-11-26 · feature/design — 홈 화면 unslop 다듬기 (사용자가 고른 8가지)
- 머리 띠 라벨: 알약 테두리 → 조용한 연초록 글자. h1·기능 소개 h2·마지막 CTA h2 굵기 700 → 600
- 기능 카드: 넓은 화면 4열(첫 줄 '폐업 로드맵' 3칸 가로형 + 지원제도, 둘째 줄 4장), 카드마다 '바로 가기 →' 삭제
  (마우스·포커스 때 제목 옆 화살표만), '가장 먼저' 알약 배지 → 제목 위 작은 글자 (`FeatureCard.tsx`)
- 이용 순서 번호 1·2·3 → 날짜 도장 `01·02·03`, 마지막 CTA 판의 장식 원 삭제, 줄 간격 27·42px → 28·40px (4px 격자)

## 2026-11-26 · feature/design — 홈 머리 띠: 휴대폰 속 제품 미리보기와 등장 애니메이션
- `src/app/page.tsx`: 머리 띠를 가운데 1단으로 (라벨 → 제목 → 부제 → 버튼 → 휴대폰). 글자에 `hero-enter`(0/100/200/300ms).
  `<main>`을 위 모서리 40px `--color-surface` 판으로 바꾸고 `-mt-[162px] md:-mt-[188px]`로 폰 아래 30%를 덮게 함
- `src/components/landing/preview/` (README.md 참고): `PhoneFrame`(CSS 휴대폰), `HeroPhone`(등장 → 재생, 패럴랙스 최대 40px,
  예시 라벨·멈추기 버튼), 폰 화면 `ProductPreview` + `parts/`(상태 표시줄·상단바·바텀시트 추가, 지원 카드 → 바텀시트).
  장면에 `scroll`·`openSheet`·`closeSheet` 추가, 움직임 줄이기는 바텀시트가 올라온 정지 화면. `HeroPreview` 삭제
- `src/components/landing/HeroEntrance.tsx`·`heroEntrance.css`: CSS `@keyframes` 등장(서버 첫 화면부터 숨김 상태),
  같은 탭에서 다시 오면 건너뜀(sessionStorage), 개발 모드 `?previewScene`이면 건너뜀. 원호는 폰 뒤로 옮김

## 2026-11-26 · feature/design — 홈 머리 띠: 선 그래픽 → 제품 미리보기
- `HeroLines.tsx`·`heroLinesData.ts`(와 `?heroT` 쿼리) 삭제
- 새 폴더 `src/components/landing/preview/` (README.md 참고): 로드맵 카드에서 할 일이 체크되고 지원제도 카드가 들어오는 예시 화면.
  내용 `previewContent.ts`(로드맵 `STAGES`·`buildDefaultRoadmap`, 지원제도 `SUPPORT_PROGRAMS` 공개 API 사용, 나머지는 예시 값),
  순서 `previewScript.ts`(장면 목록), 재생 `usePreviewPlayer.ts`, 그리기 `ProductPreview.tsx`, 부품 `parts/`. 날짜는 공통 `.date-stamp`
- `src/app/page.tsx`: 오른쪽 칸에 `<HeroPreview content={PREVIEW_CONTENT} />` (내용은 서버에서 만들어 넘김). 개발 모드 `?previewScene=번호`

## 2026-11-26 · feature/design — 홈 머리 띠: 글자 왼쪽 · 그래픽 오른쪽
- `src/app/page.tsx`: 1024px 이상은 2단 그리드(왼쪽 45% 글자 왼쪽 정렬, 오른쪽 55% 그래픽 칸 480px), 그 아래는 글자 위·그래픽 칸(320px) 아래.
  원호는 넓은 화면에서 그래픽 칸 쪽(가로 74%, 지름 880px)으로, 좁은 화면에서는 그래픽 칸만 감싸게 아래로 내림
- `HeroLines`: 부모 칸 안에만 그린다 (글자 위치 측정·흐림 가림판 삭제). 엉킨 모양을 1.2~2바퀴의 손 낙서로
  (반지름 노이즈, 각속도 0.7~1.3배, 고리마다 기울기 0~180°·타원 0.45~1.0, 큰 고리·뾰족한 고리 약 20%).
  선 굵기·투명도: 엉킨 상태 1.5px·0.45(강조 0.7) → 정렬 상태 1.25px·0.55

## 2026-11-26 · feature/design — 홈 머리 띠: 숫자 띠 삭제, 선 그래픽 모양 변경
- `src/app/page.tsx`: 머리 띠의 숫자 4칸(9단계·맞춤·D-day·사진)과 `STATS` 데이터 삭제. 버튼 아래 여백을 머리 띠 아래 여백으로 옮김
  (좁은 화면 300px — 버튼 아래에 선 그림 자리, 넓은 화면 112px). `<HeroLines steps={STAGES.length} />`로 로드맵 단계 수를 넘김
- `HeroLines`: 엉킨 모양을 손으로 휘갈긴 실뭉치로(가운데 빽빽, 바깥 큰 고리·뾰족한 고리), 정렬 모양을 단계 수(9)만큼의
  세로 묶음(6가닥, 간격 4px)으로. 묶음 아래 끝에 단계 원과 번호 01~09. 위쪽 점부터 자리를 잡아 아래로 흘러내린다
- 선: 기본 brand-200·0.6·1.25px, 강조 brand-100·0.85·1.5px, 발광·가산 합성 없음. 글자 쪽 흐림 최소 0.25
- 개발 모드에서만 `/?heroT=0.5`처럼 주면 그 진행도로 고정 (프로덕션은 무시)

## 2026-11-26 · feature/design — 홈 머리 띠 선 그래픽
- `src/components/landing/HeroLines.tsx` (Canvas 2D): 엉킨 선 48가닥이 풀려 8가닥씩 6묶음으로 정렬, 끝에 단계 원 6개.
  페이지에 들어오면 0.7초 엉킨 모양 → 3.6초 동안 한 번 풀리고 멈춤 (멈춤 버튼·스크롤·마우스 연동은 넣지 않음)
- 모양은 `heroLinesData.ts`의 고정 시드로 늘 같다. 머리 띠 안 제목·설명·숫자 칸 위치를 재서 영역과 흐림을 정한다
  (넓은 화면은 오른쪽 60%·제목 쪽 흐림, 좁은 화면은 설명 아래~숫자 칸 위·묶음 안 간격 2px)
- 움직임 줄이기 설정이면 정렬된 모양 정지 화면. 화면 밖·탭 숨김이면 rAF 정지, ResizeObserver로 크기 대응
- `src/app/page.tsx`: 머리 띠의 원호 다음(글자 아래 층)에 `<HeroLines />`

## 2026-11-26 · feature/design — 홈 기능 카드의 움직이는 아이콘
- 새 폴더 `src/components/landing/` (홈 화면 전용, 'use client'): `FeatureIcon`(변형 6개, 인라인 SVG + CSS transition/keyframes),
  `FeatureCard`(카드가 처음 화면에 40% 들어오면 한 번 재생, 그 뒤 마우스·키보드 포커스마다 다시 재생), `useIconPlayback`, `featureIconData.ts`
- 움직임 줄이기 설정이면 CSS만으로 처음부터 끝 상태 (FeatureIcon.module.css), 새 패키지 없음, 색은 공통 토큰만
- `Reveal`(스크롤 리빌): 처음 화면에 들어올 때 아래에서 올라오며 나타남. 움직임 줄이기 설정이거나 스크립트가 꺼져 있으면 숨기지 않는다
- `src/app/page.tsx`: 기능 카드를 `FeatureCard`로 교체하고 `Reveal`로 감쌈(한 줄 3장이 90ms 간격). 머리 띠의 `FeatureSymbol`(`src/components/shared`)은 그대로 쓴다
- `src/app/dev/icons/page.tsx` (새 파일): 아이콘 6개 확인용 개발 페이지. 프로덕션 빌드에서는 `notFound()`로 404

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
