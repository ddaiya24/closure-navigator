# 폐업 내비게이터 (팀 저장소 main)

팀 저장소: https://github.com/ddaiya24/closure-navigator
2026-11-24 각 기능 브랜치(로드맵·지원제도, 재무·세금, 사진 처분, 캘린더·커뮤니티)를 main으로 합쳤다.
아래는 각 브랜치에서 쓰던 작업 지침을 그대로 모은 것이다. 팀 공통 지침으로 정리하기 전까지는 자기 기능 부분을 따른다.
공통: Next.js 16 (App Router) + React + TypeScript(strict) + Tailwind CSS v4, Vitest, oxlint, 작은따옴표·세미콜론 없음,
API 키는 서버 라우트에서만 읽고 `NEXT_PUBLIC_` 접두사를 붙이지 않는다. 공용 모듈을 바꾸면 `SHARED_CHANGES.md`에 기록한다.
브라우저 테스트(Playwright, `e2e/`): `PLAYWRIGHT_CHANNEL=chrome npm run test:browser` (빌드 후 3200번 포트에서 실행).

## 폐업 내비게이터 — 폐업 로드맵 기능

팀 저장소: https://github.com/ddaiya24/closure-navigator
이 작업 공간의 `feature/roadmap` 브랜치는 **폐업 로드맵** 기능을 담당한다.
다른 기능(지원제도 매칭, 재무·세금 시뮬레이터, 세금 신고 가이드, 사진 기반 처분 물품 정리, 캘린더)은
팀원들이 각자 브랜치에서 개발하며, 나중에 GitHub에서 합친다.

### 스택 (팀 공통 — 2026-11-18 팀 합의로 Vite → Next.js 전환, 설정은 `feature/finance-tax-nextjs`에 맞춤)
- Next.js 16 (App Router) + React + TypeScript(strict) + Tailwind CSS v4(PostCSS)
- 테스트: Vitest (`npm test`), 린트: oxlint (`npm run lint`, 설정 `.oxlintrc.json`), 타입 검사: `npm run typecheck`
- 코드 스타일: 작은따옴표, 세미콜론 없음
- import: 같은 모듈 안은 상대 경로, 다른 영역은 `@/` 별칭 (예: `@/lib/roadmap`, `@/components/roadmap`)

### 폴더 구조 (재무 모듈과 같은 규칙)
- `src/app/` — Next.js 페이지. 주소별 `page.tsx`는 `src/components/<기능>`의 화면을 그리기만 한다
  - `layout.tsx`, `globals.css`, `page.tsx` — 공통 (지금은 기능별 단독 실행용, 팀 통합 때 교체)
  - `roadmap/page.tsx` — /roadmap (로드맵 담당)
- `src/components/<기능>/` — 화면 ('use client' 경계), `index.ts`가 공개 API
- `src/lib/<기능>/` — React에 의존하지 않는 로직·데이터·저장소, `index.ts`가 서버에서도 쓸 수 있는 공개 API, 테스트는 `__tests__/`
- 로드맵:
  - `src/components/roadmap/` — `RoadmapPage.tsx`, 화면 조각, `hooks/`, `styles/`, `README.md`
  - `src/lib/roadmap/` — `data/`(단계·항목), `logic/`(순수 함수), `store/`(localStorage), `__tests__/`
- 지원제도 매칭 (`feature/support` 브랜치):
  - `src/components/support/` — `SupportPage.tsx`, 화면 조각, `styles/`(sp- 접두사), `index.ts`(화면 공개 API)
  - `src/lib/support/` — `data/`(지원제도 데이터), `logic/`(매칭 순수 함수), `__tests__/`, `index.ts`(서버에서도 쓰는 공개 API)
  - `src/app/support/page.tsx` — /support (SupportPage를 그리기만 한다)
  - `src/app/api/support/` — 지원제도용 서버 라우트 (인증키가 필요한 호출)
  - `scripts/support/` — 내 컴퓨터에서만 돌리는 데이터 스크립트
- 공용 (모든 기능이 함께 씀):
  - `src/lib/shared/diagnosis/` — 진단 정보 타입·라벨·저장소
  - `src/lib/shared/deadline/` — 마감일 계산·공휴일
  - `src/lib/shared/routes.ts` — 기능별 페이지 주소
  - `src/components/shared/hooks/useDiagnosis.ts` — 진단 정보 React 훅

### 작업 규칙
1. 로드맵 작업은 `src/components/roadmap`, `src/lib/roadmap`, `src/app/roadmap` 안에서만 한다.
   localStorage·오늘 날짜처럼 브라우저에서만 알 수 있는 값은 서버 렌더링을 고려한다 (로드맵 README '서버 렌더링 주의').
2. 공용 모듈(`src/lib/shared`, `src/components/shared`)이나 `src/app`의 공통 파일을 수정하면 `SHARED_CHANGES.md`에 날짜와 변경 내용을 기록한다.
3. 다른 기능의 폴더(`src/components/finance`, `src/lib/finance`, `calendar/` 등)는 수정하지 않는다.
   다른 기능이 로드맵을 쓸 때는 `@/components/roadmap` 또는 `@/lib/roadmap`(공개 API)만 거치게 한다.
   공개 API를 바꾸면 `src/components/roadmap/README.md`의 "다른 기능에서 로드맵 쓰기"도 함께 고친다.
4. 계산 로직은 UI와 분리해서 `src/lib/roadmap/logic/`에 순수 함수로 작성하고 `src/lib/roadmap/__tests__/`에 테스트를 붙인다.
5. 사용자에게 보이는 문구는 한국어로 쓴다.
6. 지원제도 매칭 작업은 `src/components/support`, `src/lib/support`, `src/app/support`, `src/app/api/support`,
   `scripts/support` 안에서 한다. 로드맵과의 연결은 로드맵 공개 API(`@/lib/roadmap`, `@/components/roadmap`의
   `index.ts`)만 사용한다 (예: `extraItems`, `ROADMAP_ITEM_IDS`).
7. API 키는 서버 라우트(`src/app/api/...`)와 스크립트(`scripts/...`)에서만 쓰고, 환경변수 이름에 `NEXT_PUBLIC_` 접두사를
   붙이지 않는다 (붙이면 브라우저로 보내는 코드에 키가 들어간다). 키 이름은 `.env.example`에만 적고 실제 키는 `.env.local`에 둔다.

### 참고
- 루트 설정 파일(`package.json`, `package-lock.json`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`,
  `vitest.config.ts`, `.oxlintrc.json`, `.gitignore`)은 `feature/finance-tax-nextjs`와 같은 내용으로 맞춰 두었다.
  바꾸면 브랜치를 합칠 때 충돌이 나므로, 꼭 바꿔야 하면 `SHARED_CHANGES.md`에 기록하고 팀원과 먼저 상의한다.
- 단 하나 다른 점: `tsconfig.json`의 `exclude`에 `.next/dev`가 있다. 개발 서버가 만드는 타입 파일이
  `noUnusedLocals` 규칙에 걸려 `npm run build`가 실패하기 때문이다 (재무 담당에게 전달함).

### 명령어
- `npm run dev` — 개발 서버 (http://localhost:3000/roadmap)
- `npm run build` — 타입 검사 + 프로덕션 빌드, `npm start` — 빌드 결과 실행, `npm run typecheck` — 타입 검사만
- `npm test` — 테스트 1회 실행 (`npm run test:watch`로 감시 모드)

## 폐업 내비게이터 — 처분 물품 정리(사진) 기능

팀 저장소: https://github.com/ddaiya24/closure-navigator
이 작업 공간의 `feature/photo` 브랜치는 **사진 기반 처분 물품 정리** 기능을 담당한다(담당 정무현).
다른 기능(폐업 로드맵, 지원제도 매칭, 재무·세금 시뮬레이터, 캘린더·커뮤니티)은 팀원들이 각자 브랜치에서 개발하며, 나중에 GitHub에서 합친다.

### 기능 요약
- 로드맵 '재고와 집기 처분' 단계에서 이 기능으로 들어온다. 주소는 `/disposal` (`src/lib/shared/routes.ts`의 `ROUTES.disposal`).
- 흐름: 매장 사진 2~4장 업로드 → Claude가 가구·집기의 품목·수량·재질·상태 점수·위치(박스) 추출 → 사용자가 박스와 목록을 보며 수정·확정 → 중고 추천가 계산 → 사용자가 가격 확정 → 품목별 판매글 초안(복사 / 커뮤니티 판매 게시판으로 보내기).
- 원칙: AI는 초안만 만든다. 최종 목록·상태 점수·가격은 사용자가 확정한다. 가격 계산은 AI가 아니라 코드(순수 함수)로 한다.

### 스택 (팀 공통 — 2026-11-18 팀 합의, 설정은 `feature/finance-tax-nextjs`에 맞춤)
- Next.js 16 (App Router) + React + TypeScript(strict) + Tailwind CSS v4(PostCSS)
- 테스트: Vitest (`npm test`), 린트: oxlint (`npm run lint`), 타입 검사: `npm run typecheck`
- 코드 스타일: 작은따옴표, 세미콜론 없음
- import: 같은 모듈 안은 상대 경로, 다른 영역은 `@/` 별칭
- 이 Next.js는 학습 데이터와 다를 수 있다. 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 문서를 확인한다(AGENTS.md).
- AI: `@anthropic-ai/sdk`
  - 사진 분석·판매글: 모델 `claude-opus-5-5`, 구조화 출력 `output_config.format` (type: `json_schema`)
  - 가격 찾기: 모델 `claude-sonnet-5-5` + 웹 검색 도구(`web_search`, `max_uses` 3). 네이버 쇼핑 검색 API는 2026-07-31 종료되어 쓰지 않는다.

### 브랜치 준비 (처음 한 번)
- `feature/photo`는 README만 있는 상태다. 루트 설정 파일(`package.json`, `package-lock.json`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.oxlintrc.json`, `.gitignore`)과 `src/app/layout.tsx`, `src/app/globals.css`, `public/favicon.svg`는 `origin/feature/finance-tax-nextjs`에서 그대로 가져온다(`git checkout origin/feature/finance-tax-nextjs -- <파일>`).
- 공용 모듈 `src/lib/shared/`(routes, diagnosis, deadline)와 `src/components/shared/`는 `origin/feature/roadmap`의 것을 그대로 가져온다. 사진 기능은 이 파일들을 고치지 않는다.
- `@anthropic-ai/sdk`만 의존성에 추가한다. 다른 패키지를 추가해야 하면 먼저 사용자에게 묻는다.

### 폴더 구조 (재무·로드맵과 같은 규칙)
```
src/app/disposal/page.tsx              /disposal — src/components/disposal의 화면을 그리기만 한다
src/app/api/disposal/analyze/route.ts  POST: 사진 1장 → Claude Opus → DetectedItem[]   (export const maxDuration = 60)
src/app/api/disposal/price/route.ts    POST: searchQuery → Claude Sonnet + 웹 검색 → PriceSample[]
src/app/api/disposal/listing/route.ts  POST: 확정 품목 → Claude Opus → 판매글 제목·본문
src/components/disposal/               화면 ('use client'), index.ts가 공개 API, README.md
  DisposalPage.tsx, 업로드·박스 오버레이·목록 편집·가격·판매글 화면 조각, hooks/, utils/image.ts(축소·자르기)
src/lib/disposal/                      React에 의존하지 않는 로직, index.ts가 공개 API
  types.ts, config.ts
  logic/pricing.ts          중고가 계산(순수 함수)
  logic/toDisposalItems.ts  재무 연동 데이터 변환
  data/referencePrices.ts   품목별 기준 새 제품가(웹 검색 실패 시 대체)
  store/disposalStore.ts    localStorage 저장소
  __tests__/
```

### 작업 규칙
1. 사진 기능 작업은 `src/app/disposal`, `src/app/api/disposal`, `src/components/disposal`, `src/lib/disposal` 안에서만 한다.
2. 다른 기능의 폴더(`src/components/finance`, `src/lib/roadmap`, `community/`, `calendar/` 등)와 공용 모듈(`src/lib/shared`, `src/components/shared`)은 수정하지 않는다. 꼭 필요하면 먼저 사용자에게 묻고, 바꾸면 `SHARED_CHANGES.md`에 날짜·브랜치·내용을 기록한다.
3. 루트 설정 파일은 재무 브랜치와 같게 유지한다. 바꾸면 브랜치를 합칠 때 충돌이 난다.
4. localStorage 등 브라우저에서만 알 수 있는 값은 서버 렌더링을 고려해 클라이언트에서만 읽는다(로드맵 README '서버 렌더링 주의' 참고).
5. 계산 로직은 `src/lib/disposal/logic/`에 순수 함수로 작성하고 `__tests__/`에 테스트를 붙인다.
6. 사용자에게 보이는 문구는 한국어로, 모바일 우선 반응형으로 쓴다. 오류 메시지에는 사용자가 다음에 할 일을 함께 적는다.

### 보안 규칙 (반드시)
- API 키는 Route Handler에서 `process.env.ANTHROPIC_API_KEY`로만 읽는다. 키 이름에 `NEXT_PUBLIC_` 접두사를 절대 쓰지 않는다.
- `.env.example`에 `ANTHROPIC_API_KEY=`를 추가하고, `.env.local`은 커밋하지 않는다.
- 브라우저 코드에서 Anthropic API를 직접 호출하지 않는다. 항상 `/api/disposal/*`를 거친다.

### 사진 처리
- Vercel 함수의 요청 본문 한도는 4.5MB다. 브라우저에서 긴 변 1568px, JPEG 품질 0.85로 줄인 뒤 사진 1장씩 보낸다. EXIF 회전을 반영한다.
- 박스 좌표는 "보낸(축소된) 사진 기준 픽셀 좌표 {x1, y1, x2, y2}"로 받고, 화면 표시 시 비율로 변환한다.

### 데이터 형식 (src/lib/disposal/types.ts)
```ts
export interface Box { x1: number; y1: number; x2: number; y2: number }
export interface DetectedItem {
  id: string                 // 클라이언트에서 부여
  photoIndex: number         // 몇 번째 사진에서 찾았는지
  name: string               // '업소용 원목 4인 테이블'
  category: string           // '테이블'
  quantity: number
  material: string | null
  conditionScore: number     // 1~10 정수
  conditionReason: string
  confidence: 'high' | 'low'
  searchQuery: string        // 가격 검색어
  boxes: Box[]
}
export interface PriceSample {
  title: string
  price: number
  url: string
  popularity: number | null  // 검색 결과에 보이는 리뷰 수 또는 구매 수, 없으면 null
}
export interface PriceEstimate {
  source: 'web' | 'reference' | 'manual'
  averagePrice: number | null
  sampleCount: number
  samples: PriceSample[]     // 화면에 출처 링크로 보여 준다
  recommendedPrice: number | null
  basis: string              // '유사 상품 7개 평균 200,000원 × 80% × 상태 8점(0.9)'
}
```

### 분석 지시문 규칙 (analyze)
- 매장 가구·집기만 찾는다. 음식, 소모품, 사람, 간판 글자는 제외.
- 보이는 것만 센다. 확실하지 않은 품목·수량은 confidence 'low'.
- 같은 종류는 한 항목으로 묶고 quantity와 boxes를 여러 개로.
- 상태 점수 기준: 10 새것과 같음 / 8 잔기스 약간 / 6 눈에 띄는 기스·변색 / 4 일부 파손 / 2 일부 기능 불가. 홀수는 중간.
- searchQuery는 같은 종류의 새 제품이 검색되도록 짧게.

### 중고가 계산
- price API: Claude(`claude-sonnet-5-5` + 웹 검색 도구 `web_search`, `max_uses` 3)가 국내 쇼핑몰(네이버 스마트스토어, 쿠팡, 11번가 등)에서 같은 종류 새 제품을 찾아 `PriceSample[]`(title, price, url, popularity)로만 돌려준다. 최대 15개.
  - 계산은 하지 않는다. 출처 URL이 없는 가격은 버린다.
  - 쇼핑몰 페이지를 자동으로 긁지 않는다(웹 페이지 가져오기 도구 사용 안 함). 웹 검색 결과만 쓴다.
- `logic/pricing.ts` (순수 함수, AI 사용 금지):
  1. 다른 품목으로 보이는 표본(부속품·부품·세트·묶음) 제외
  2. popularity가 큰 순서로 최대 10개 선택(popularity가 없는 표본은 뒤로)
  3. 가격 상·하위 제외 후 평균 → 기준가. 표본 5개 이상이면 위·아래에서 최소 1개씩, 10개 이상이면 10%씩 뺀다. 4개 이하면 빼지 않는다
  4. 1번 뒤 표본 개수에 따라:
     - 3개 이상: 그 표본으로 계산(5개 미만이면 근거 문구에 '표본이 적어 참고용'을 붙인다)
     - 1~2개: `data/referencePrices.ts`의 기준가가 있으면 기준가 사용(source 'reference'), 찾은 표본은 근거와 함께 참고로 보여 준다. 기준가가 없으면 그 표본으로 계산
     - 0개: 기준가 사용(source 'reference'), 그것도 없으면 null → 사용자가 직접 입력(source 'manual')
  5. 추천가 = 기준가 × RATE × (BASE + PER_POINT × 상태 점수), 1,000원 단위 반올림
  - 근거 문구 예: '인기 상품 10개 평균 200,000원 × 80% × 상태 8점(0.9)'
  - `config.ts`: RATE 0.8, BASE 0.5, PER_POINT 0.05, DAILY_ANALYSIS_LIMIT 20
  - `data/referencePrices.ts`: 자주 나오는 품목 목록만 두고 가격은 사용자가 직접 채운다.
  - 테스트: 200,000원·8점 → 144,000원 / 표본 1~2개 + 기준가 있음 → 기준가 사용(표본은 참고) / 표본 3~4개 → 그 표본 평균 사용(참고용 표시) / 표본 0개 → 기준가 사용 / 5개 이상은 위아래 최소 1개씩 제외 / popularity 상위 10개만 쓰는지 / 10점 → 기준가의 80%
- 화면: 추천가, 근거 문구, 출처 링크와 리뷰·구매 수, 직접 수정, '가격 확정'. 가격 확정 버튼 근처에 "가격은 출처 링크에서 한 번 확인해 주세요" 안내.
- 같은 searchQuery의 가격 결과는 localStorage에 저장해 다시 검색하지 않는다(비용 절약).

### 다른 기능과의 연동 (이미 정해진 형식 — 그대로 맞춘다)
- 재무·세금 시뮬레이터: 재무 모듈의 `DisposalItem`(`src/lib/finance/types/integrations.ts`)을 받는다. 팀 앱에서 `<FinancePage disposalItems={...} />`로 넘긴다.
  ```ts
  { itemId: string, itemName: string, estimatedPrice: number /* 원 */,
    actualSalePrice: number | null, status: 'pending' | 'listed' | 'reserved' | 'sold' | 'discarded' }
  ```
  - `src/lib/disposal`의 공개 API로 `getDisposalItems(): DisposalItem[]`를 제공한다(가격 확정된 품목만, 수량을 곱한 금액).
  - 재무 모듈은 이 브랜치에 없으므로 같은 모양의 타입을 `types.ts`에 두고 "출처: src/lib/finance/types/integrations.ts" 주석을 단다. 통합 때 재무 타입 import로 바꾼다.
- 커뮤니티 판매 게시판: 커뮤니티 모듈의 `saveSaleDraft({ version: 1, title, body, images })` 후 `router.push('/community/new?draft=photo')`.
  - title ≤ 100자, body ≤ 10,000자, images는 HTTPS 사진 URL 최대 6개(base64 불가). 사진 저장소가 없을 때는 `images: []`로 보낸다.
  - 커뮤니티 모듈이 이 브랜치에 없으므로 같은 키(`closure-navigator:community-sale-draft:v1`)·형식으로 저장하는 작은 함수를 `src/lib/disposal`에 두고, 통합 때 `saveSaleDraft`로 바꾼다.
- 로드맵: `/disposal` 주소만 맞으면 된다(로드맵이 `ROUTES.disposal`로 연결).
- 사진 기능의 localStorage 키는 팀 규칙대로 `closure-navigator:disposal:v1` 형식을 쓴다.

### 운영
- 브라우저별 하루 분석 20장 제한, 남은 횟수 표시. 사진·결과 '전체 삭제' 버튼 제공.

### Git 협업
- 작업 브랜치는 `feature/photo`. main이나 다른 팀원 브랜치에 커밋·push하지 않는다.
- 단계가 끝날 때마다 한국어 메시지로 커밋한다(예: `feat(disposal): 사진 업로드와 축소`).
- push, Pull Request 생성 전에는 사용자에게 먼저 확인한다.
- 충돌이 나면 다른 팀원 코드를 지우지 말고, 충돌 파일과 양쪽 차이를 먼저 설명한다.

### 명령어
- `npm run dev` — 개발 서버 (http://localhost:3000/disposal)
- `npm run build` — 타입 검사 + 프로덕션 빌드, `npm run typecheck`, `npm run lint`
- `npm test` — 테스트 1회 실행 (`npm run test:watch`로 감시 모드)
- 커밋 전에 `npm run typecheck`, `npm test`, `npm run build`가 통과하는지 확인한다.

## 폐업 내비게이터 — 로그인·계정 저장 (`feature/auth`, 2026-12-05)

- 홈 '내 폐업 계획 시작하기' → `/login` (회원가입: 영문 또는 영문·숫자 8~20자 아이디(숫자만 불가), 로그인: 아이디만 — 비밀번호 없음, 체험용)
- 폴더: `src/lib/auth`(규칙·동기화 키, `server/`는 DB·세션 전용), `src/components/auth`, `src/app/login`, `src/app/api/auth`, `scripts/auth`
- 각 기능은 localStorage에 그대로 저장하고, `AccountSync`가 `SYNCED_KEYS`의 값을 Neon `user_data`에 맞춘다.
  **새 저장 키를 계정에 저장하려면 `src/lib/auth/syncKeys.ts`의 `SYNCED_KEYS`에 더한다**
- 세션은 httpOnly 쿠키 `fc_session`(DB에는 SHA-256만). 사용자는 항상 서버에서 세션으로 정하고 요청 본문의 사용자 값은 믿지 않는다
- 자세한 내용: `src/components/auth/README.md`

