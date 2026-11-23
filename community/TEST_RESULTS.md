# 커뮤니티 구현 검증 결과

검증일: 2026-11-23 (한국 시간)
작업: feature/community-calendar, community/ 신규 파일만 추가. Commit/Push/Merge/PR 없음.

## 실제 실행 결과

- 영구 작업 경로: /Users/heesunyoum/Documents/GitHub/closure-navigator-calendar-nextjs/community
- npm run typecheck: 통과
- npm test: 11개 통과
- npm run build: Next.js 16.4.6 프로덕션 빌드 통과
- npm run test:browser: 실제 Chrome 테스트 2개 통과
- 캘린더 VALIDATED_FILES.sha256: 기존 33개 파일 모두 일치
- git diff --check: 통과. 기존 추적 파일 수정 없음

## 확인 범위

- 네 카테고리·전체 필터, 제목/본문 검색, 빈 검색 결과
- 방문자 작성 차단, 게시글 생성·상세·수정·삭제, Q&A 댓글 답변
- 다른 체험 계정의 수정/삭제/마감 차단, 수정 시 위조 author/id 무시
- 판매·구매 마감과 유지, 일반 게시판 마감 거절
- 댓글 유효성 검사와 글 삭제 시 댓글 삭제
- 사진 초안 데이터 검증, 제목/본문/사진 전달, 등록 전 게시글 미생성, 등록 성공 후 초안 제거
- 모바일 375px 화면, runtime pageerror 없음
- 서버 핸들러의 미인증 401·타인 수정/삭제/마감 403·미연결 실제 API 503

## 운영 연결의 한계

실제 로그인과 DB는 연결되지 않았습니다. 체험 계정은 실제 인증이 아닙니다. UI 데이터는 브라우저 localStorage에만 저장되고 서버/API에는 저장하지 않습니다. 서버 권한 처리는 테스트용 저장소/세션 어댑터로 검증했으며 실제 엔드포인트는 아직 503으로 차단합니다. 실제 공유 서비스에는 공통 세션·DB 트랜잭션·HTTP 클라이언트·사진 스토리지를 연결해야 합니다. 사진 모듈은 수정하지 않았고 README의 SaleDraft 계약으로 연결할 수 있습니다.

원래 팀 폴더, 다른 브랜치, 캘린더와 로드맵 모듈, 공통 메뉴·대시보드는 수정하지 않았습니다. 이번 작업에서는 커뮤니티에만 독립 라우트와 실행 껍데기를 추가했습니다.

테스트 실행의 NO_COLOR/FORCE_COLOR 경고는 있었으나 모든 검사가 성공했습니다.

## 변경 파일 목록

```text
community/.gitignore
community/README.md
community/TEST_RESULTS.md
community/VALIDATED_FILES.sha256
community/browser-tests/community.spec.ts
community/next.config.ts
community/package-lock.json
community/package.json
community/playwright.config.ts
community/src/app/api/community/[...path]/route.ts
community/src/app/community/[id]/edit/page.tsx
community/src/app/community/[id]/page.tsx
community/src/app/community/new/page.tsx
community/src/app/community/page.tsx
community/src/app/layout.tsx
community/src/app/page.tsx
community/src/components/community/Community.module.css
community/src/components/community/CommunityPage.tsx
community/src/components/community/CommunityShell.tsx
community/src/components/community/PostDetail.tsx
community/src/components/community/PostEditor.tsx
community/src/components/community/useCommunity.ts
community/src/lib/community/__tests__/community.test.ts
community/src/lib/community/local.ts
community/src/lib/community/server/http.ts
community/src/lib/community/service.ts
community/src/lib/community/types.ts
community/tsconfig.json
community/vitest.config.ts
```
