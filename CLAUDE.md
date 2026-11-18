# 폐업 내비게이터 — 폐업 로드맵 기능

팀 저장소: https://github.com/ddaiya24/closure-navigator
이 작업 공간의 `feature/roadmap` 브랜치는 **폐업 로드맵** 기능을 담당한다.
다른 기능(지원제도 매칭, 재무·세금 시뮬레이터, 세금 신고 가이드, 사진 기반 처분 물품 정리, 캘린더)은
팀원들이 각자 브랜치에서 개발하며, 나중에 GitHub에서 합친다.

## 스택 (팀 공통 — 2026-11-18 팀 합의로 Vite → Next.js 전환)
- Next.js 16 (App Router) + React + TypeScript + Tailwind CSS
- 테스트: Vitest (`npm test`), 린트: oxlint (`npm run lint`)
- 코드 스타일: 작은따옴표, 세미콜론 없음, import는 상대 경로

## 폴더 구조
- `src/shared/diagnosis/` — 모든 기능이 함께 쓰는 진단 정보 (공용)
- `src/shared/deadline/` — 모든 기능이 함께 쓰는 마감일 계산 모듈 (공용)
- `src/shared/routes.ts` — 기능별 페이지 주소 모음 (공용)
- `src/features/roadmap/` — 로드맵 기능 전용
  - `data/` — 단계·항목 데이터
  - `logic/` — 순수 함수만 (React·localStorage 의존 금지)
  - `store/` — localStorage 저장소 (진단 저장소와 같은 방식)
  - `hooks/` — React 훅 (store를 화면에 연결)
  - `components/` — 화면 조각
  - `RoadmapPage.tsx` — 로드맵 화면 ('use client')
  - `index.ts` — 다른 모듈에 공개하는 API
- `src/app/` — Next.js 페이지 (주소별 `page.tsx`는 기능 폴더의 화면을 그리기만 한다)
  - `layout.tsx`, `globals.css`, `icon.svg` — 공통 레이아웃 (팀 공용)
  - `page.tsx` — 홈 (지금은 /roadmap으로 보냄, 팀 통합 때 홈 화면으로 교체)
  - `roadmap/page.tsx` — /roadmap 주소 (로드맵 담당)

## 작업 규칙
1. 로드맵 작업은 `src/features/roadmap`과 `src/app/roadmap` 안에서만 한다.
   화면 코드는 `src/features/roadmap`에 두고, `src/app/roadmap/page.tsx`는 `RoadmapPage`를 그리기만 한다.
   localStorage·오늘 날짜처럼 브라우저에서만 알 수 있는 값은 서버 렌더링을 고려한다 (로드맵 README '서버 렌더링 주의').
2. `src/shared`를 수정하면 `SHARED_CHANGES.md`에 날짜와 변경 내용을 기록한다.
3. 다른 기능의 폴더(`src/features/finance`, `calendar/` 등)는 수정하지 않는다.
   다른 기능이 로드맵을 쓸 때는 `src/features/roadmap/index.ts`(공개 API)만 거치게 한다.
   공개 API를 바꾸면 `src/features/roadmap/README.md`의 "다른 기능에서 로드맵 쓰기"도 함께 고친다.
4. 계산 로직은 UI와 분리해서 순수 함수로 작성하고 테스트를 붙인다.
   (로직은 `src/features/roadmap/logic/`에 두고, 같은 위치에 `*.test.ts`를 둔다.)
5. 사용자에게 보이는 문구는 한국어로 쓴다.

## 참고
- 루트 설정 파일(`package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`)과
  `src/app/layout.tsx`·`globals.css`는 팀 공용이다. 바꾸면 브랜치를 합칠 때 충돌이 나므로,
  꼭 바꿔야 하면 `SHARED_CHANGES.md`에 기록하고 팀원과 먼저 상의한다.
- `tsconfig.json`의 `exclude`에 `.next/dev`가 있어야 한다. 개발 서버가 만드는 타입 파일이
  `noUnusedLocals` 규칙에 걸려 `npm run build`가 실패하기 때문이다.

## 명령어
- `npm run dev` — 개발 서버 (http://localhost:3000/roadmap)
- `npm run build` — 타입 검사 + 프로덕션 빌드, `npm start` — 빌드 결과 실행
- `npm test` — 테스트 1회 실행 (`npm run test:watch`로 감시 모드)
