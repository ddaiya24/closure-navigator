# 커뮤니티 버그 수정 재검증 결과

검증일: 2026-11-23. 작업 브랜치 feature/community-calendar. 변경은 community/ 내부만. 이번 수정은 아직 커밋·푸시하지 않음.

## 최종 실행 결과

- npm run typecheck: 통과
- npm test: 기존 11개 + 저장소 회귀 6개 = 17개 통과
- npm run build: Next.js 16.4.6 프로덕션 빌드 통과
- npm run test:browser: 기존 2개 + 회귀 4개 = Chrome 6개 통과
- git diff --check: 통과
- 기존 캘린더 VALIDATED_FILES.sha256: 33개 파일 모두 동일

## 세 재현 경로와 실패/복구 경로

1. 사진 초안의 URL을 한 개에서 두 개로 바꾸고 모두 지우면 미리보기도 즉시 일치. 등록된 사진 배열도 빈 배열. 기존 글 수정에서 새 사진 URL 미리보기와 실제 게시 이미지 일치.
2. 초안 removeItem에 예외를 주입한 후 더블클릭 등록: 상세로 이동, 게시글 개수 1, 저장 실패 안내 없음, 뒤로가기로 새 글 작성창에 돌아오지 않음.
3. 게시글 setItem에 예외 주입: 작성창 유지, 제목/본문/사진/초안 유지, 게시글 미생성. 오류 해제 후 재시도 시 게시글 1개만 생성.
4. 정상 게시글/댓글과 잘못된 레코드 혼합: 정상 글과 답변 표시, 건너뛴 개수 안내, pageerror 없음. 목록/상세 조회·새로고침 전후 저장 문자열 동일.
5. 단위 테스트로 손상된 필드·날짜·중복 ID·고아 댓글 제외, 정상 항목 수정/추가 시 손상 원본·메타데이터 보존, 명시적 삭제 후 중복 ID 재등장 방지, 파싱 불가능 JSON의 미초기화 확인.

기존 CRUD·필터·검색·댓글·거래 마감·권한 처리 테스트도 모두 통과했습니다. 회귀 테스트 중 textarea의 접근성 선택자를 보정한 뒤 최종 전수 실행은 모두 통과했습니다. 테스트는 격리된 브라우저 저장소를 사용했고 실제 사용자 데이터는 변경하지 않았습니다.

공통 로그인/DB 미연결과 API 503 상태는 기존과 같습니다. 다른 모듈이나 공통 설정은 수정하지 않았습니다.

## 이번 변경 파일

- src/components/community/PostEditor.tsx
- src/components/community/CommunityShell.tsx
- src/components/community/useCommunity.ts
- src/lib/community/local.ts
- src/lib/community/__tests__/storage.test.ts (신규)
- browser-tests/regressions.spec.ts (신규)
- README.md / TEST_RESULTS.md / VALIDATED_FILES.sha256

---

## 이전 구현 검증 기록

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
