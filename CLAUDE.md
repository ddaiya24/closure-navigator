# 폐업 내비게이터 — 폐업 로드맵 기능

팀 저장소: https://github.com/ddaiya24/closure-navigator
이 작업 공간의 `feature/roadmap` 브랜치는 **폐업 로드맵** 기능을 담당한다.
다른 기능(지원제도 매칭, 재무·세금 시뮬레이터, 세금 신고 가이드, 사진 기반 처분 물품 정리, 캘린더)은
팀원들이 각자 브랜치에서 개발하며, 나중에 GitHub에서 합친다.

## 스택 (팀 공통 — 2026-11-18 팀 합의로 Vite → Next.js 전환, 설정은 `feature/finance-tax-nextjs`에 맞춤)
- Next.js 16 (App Router) + React + TypeScript(strict) + Tailwind CSS v4(PostCSS)
- 테스트: Vitest (`npm test`), 린트: oxlint (`npm run lint`, 설정 `.oxlintrc.json`), 타입 검사: `npm run typecheck`
- 코드 스타일: 작은따옴표, 세미콜론 없음
- import: 같은 모듈 안은 상대 경로, 다른 영역은 `@/` 별칭 (예: `@/lib/roadmap`, `@/components/roadmap`)

## 폴더 구조 (재무 모듈과 같은 규칙)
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

## 작업 규칙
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

## 참고
- 루트 설정 파일(`package.json`, `package-lock.json`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`,
  `vitest.config.ts`, `.oxlintrc.json`, `.gitignore`)은 `feature/finance-tax-nextjs`와 같은 내용으로 맞춰 두었다.
  바꾸면 브랜치를 합칠 때 충돌이 나므로, 꼭 바꿔야 하면 `SHARED_CHANGES.md`에 기록하고 팀원과 먼저 상의한다.
- 단 하나 다른 점: `tsconfig.json`의 `exclude`에 `.next/dev`가 있다. 개발 서버가 만드는 타입 파일이
  `noUnusedLocals` 규칙에 걸려 `npm run build`가 실패하기 때문이다 (재무 담당에게 전달함).

## 명령어
- `npm run dev` — 개발 서버 (http://localhost:3000/roadmap)
- `npm run build` — 타입 검사 + 프로덕션 빌드, `npm start` — 빌드 결과 실행, `npm run typecheck` — 타입 검사만
- `npm test` — 테스트 1회 실행 (`npm run test:watch`로 감시 모드)
