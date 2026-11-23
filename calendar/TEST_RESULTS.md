# 모바일 캘린더 선택 동작 수정 — 최종 검증

검증일: 2026-11-23. 작업 브랜치 feature/community-calendar. 변경은 calendar/ 안에서만 진행했으며 이번 수정은 아직 커밋·푸시하지 않았습니다.

## 검사 결과

| 검사 | 최종 결과 |
| --- | --- |
| npm run typecheck | 통과 |
| 캘린더 단위 테스트 | 7/7 통과 |
| 기존 HTML/JS 테스트 | 7/7 통과 |
| 캘린더 단독 Next.js 빌드 | 통과 |
| 실제 로드맵 검증본 타입 검사·전체 테스트 | 182/182 통과 |
| 로드맵+캘린더 Next.js 빌드 | 통과 |
| 실제 팀 연결 Chrome 테스트 | 6/6 통과, skipped 없음 |
| 단독 Chrome 검사 | 해당 4개 통과, 팀 의존 2개는 설계상 건너뜀 (팀 검증에서는 전부 통과) |
| git diff --check | 통과 |

## 재현 경로 검증

- 375px, hasTouch/isMobile의 실제 Chrome 터치 문맥에서 같은 날 개인 일정 3개를 준비했습니다.
- 월간 일정 제목 탭 → 같은 일정의 상세만 열림. 빈 등록창 없음, 완료 변경 없음.
- +N개 더 보기/날짜 빈칸 → 날짜 전체 목록만 열림. 3번째 일정 제목으로 상세 진입 가능.
- 상세/날짜별 목록 제목 탭 → 상세 열림. 체크박스를 탭한 일정만 완료 상태 변경.
- 상단·날짜 목록의 추가 버튼 → 선택 날짜가 입력된 등록창만 열림.
- 실제 로드맵과 개인 일정이 같은 날짜에 3개 이상인 경우 월간 로드맵 제목·날짜 목록 로드맵 제목·인라인 목록 제목을 각각 확인했습니다.
- 로드맵 상세 체크박스로 완료 → 실제 로드맵 done. 원본에서 todo → 열린 상세 체크 해제. 원본에서 done → 체크 표시. 상세에서 해제 → 원본 todo. 제목 탭 자체는 상태 변경 없음.
- 데스크톱 호버/키보드 포커스의 요약 내용과 화면 내 표시, 클릭/Enter의 상세 열기 확인.
- 기존 CRUD, 중요 여부, 새로고침, D-day, 날짜 변경, 로드맵 진단 필터·중복 방지·스타일 검사도 통과.

## 변경 파일

- src/components/calendar/MonthCalendar.tsx
- src/components/calendar/ScheduleCard.tsx
- src/components/calendar/CalendarPage.tsx
- src/components/calendar/Calendar.module.css
- src/components/calendar/CalendarDialog.tsx (신규)
- browser-tests-next/calendar.spec.ts / roadmap.spec.ts
- browser-tests-next/mobile.spec.ts (신규)
- README.md / TEST_RESULTS.md / VALIDATED_FILES.sha256

## 검증본과 보존 범위

임시 팀 검증 폴더: /private/tmp/closure-calendar-mobile-check-20261123. 원래 feature/roadmap의 f2884e5a3d48b2cde837658c3c3fa3a6300f4170을 읽어 복사한 후 새 캘린더 파일만 추가했습니다. 원래 팀 폴더·로드맵 소스·공통 설정·커뮤니티·기존 영구 검증본은 수정하지 않았습니다. 캘린더 데이터 저장 구조·키·원본 ID·마감일 계산·공통 progress 연동도 그대로입니다. 공통 메뉴 연결은 이번 범위가 아닙니다.

---

## 이전 검증 기록

# Next.js 캘린더 복구 후 재검증 결과

검증일: 2026-11-21 (한국 시간)

## 현재 작업 위치와 보존 범위

- 영구 worktree: `/Users/heesunyoum/Documents/GitHub/closure-navigator-calendar-nextjs`
- 브랜치: `feature/community-calendar`, HEAD `d11dca0969fc2c6587b355d4b72dcb8dce81dd57`
- 실제 팀 연동 검증 폴더: `/Users/heesunyoum/Documents/GitHub/closure-calendar-team-validation`
- 읽기 전용 원본: feature/roadmap의 `f2884e5a3d48b2cde837658c3c3fa3a6300f4170`
- 기존 폴더·사라진 worktree 등록 삭제 없음. Commit/Push/Merge/Rebase/Cherry-pick/PR 없음

## 이번에 새로 실행한 검사

| 검사 | 결과 |
| --- | --- |
| 복구 캘린더 TypeScript strict 검사 | 통과 |
| 복구 캘린더 Vitest | 7/7 통과 |
| 보존한 HTML/JS 테스트 | 7/7 통과 |
| 캘린더 Next.js 16.4.6 빌드 | 통과 |
| 팀 검증본 TypeScript strict 검사 | 통과 |
| 팀 검증본 전체 Vitest | 18개 파일, 182/182 통과 |
| 팀 검증본 Next.js 빌드 | /roadmap, /calendar, /calendar/integration-test 동시 통과 |
| Chrome E2E (프로덕션 빌드, 미국 기기 시간대) | 3/3 통과 |
| git diff --check | 통과 |

## 실제로 확인한 주요 기능

- 날짜 클릭/상단 버튼 등록, 기존 일정 날짜에 추가, 수정·삭제·완료
- 중요 여부·D-day, 기존 localStorage 데이터 호환, 새로고침 유지, 두 페이지/탭 동기화
- 모바일 375px 화면, 모달, 캘린더 밖 스타일 격리, runtime pageerror 없음
- 실제 useRoadmapView의 현재 진단 표시 항목 중 계산된 마감일이 있는 일정만 표시
- `view.deadlines.get(item.id)?.deadline.date`를 그대로 사용하고 원본 ID 유지
- 2026-12-25 기준일을 로드맵이 휴일 보정한 2026-12-28 날짜와 일치
- 공통 `getItemStatus(progress, item.id)` / `useRoadmapProgress().setStatus`로 캘린더↔로드맵 상태 동기화
- done/doing/skipped 구분, skipped 일정의 D-day 제외
- 실제 로드맵에서 폐업일 변경 시 캘린더의 이전 날짜에서 원본 일정 제거
- 가져온 일정 배열을 개인 일정 localStorage에 저장하지 않음. 중요 설정은 ID와 boolean만 별도 저장

## 동일성 확인

- HTML 실행 코드·스타일·기존 테스트는 캘린더 브랜치 HEAD와 바이트 단위로 동일
- 검증본의 캘린더 컴포넌트/로직/연결 파일과 복구본이 바이트 단위로 동일
- 검증본의 원래 roadmap/shared src 파일은 읽어온 팀 커밋과 바이트 단위로 동일
- 원래 팀 폴더는 feature/roadmap 그대로이며 git status에 변경 없음
- 이번 검사를 마친 파일 해시는 VALIDATED_FILES.sha256에 기록 (자기 자신·생성물 제외)

## 남은 연결 범위

캘린더 브랜치에는 공통 Next.js와 로드맵 기반이 없어 단독 /calendar는 개인 일정 모드입니다. 팀용 `integration/RoadmapCalendarPage.tsx`와 라우트 `integration/page.tsx`를 실제 로드맵 소스에 연결한 별도 검증본에서 위 검사를 수행했습니다. 공통 메뉴/ROUTES 수정이나 팀 기본 소스 merge는 하지 않았습니다. 로그인·DB·Express API는 참고한 팀 소스에 없으며, 재무·사진 모듈 동시 실행은 검증 범위에 포함되지 않습니다.

## 참고 경고

팀 Vitest의 기존 ESM config 경고와 테스트 실행의 NO_COLOR/FORCE_COLOR 경고가 있었으나 모든 검사는 성공했습니다. 이를 숨기기 위해 공통 설정을 바꾸지 않았습니다.

---

## 이전 작업 기록에서 복구한 보고서 (과거 결과)

> 이전 작업 기록에서 복구한 2026-11-19 검증 보고서입니다. 아래 경로는 영구 경로로 갱신했으며, 현재 코드 검증 결과는 재검증 후 별도로 기록합니다.

# 캘린더 Next.js 이관 검증 결과

검증일: 2026-11-19 (한국 시간)

## 작업 범위

- 작업 worktree: `/Users/heesunyoum/Documents/GitHub/closure-navigator-calendar-nextjs`
- 작업 브랜치: `feature/community-calendar` (HEAD `d11dca0969fc2c6587b355d4b72dcb8dce81dd57`)
- 변경 경로: `calendar/`만
- 로드맵 참고: `feature/roadmap`의 `f2884e5a3d48b2cde837658c3c3fa3a6300f4170`
- 원래 팀 저장소 `/Users/heesunyoum/Documents/GitHub/closure-navigator`는 여전히 feature/roadmap이며 git status는 비어 있음
- 원본 LLM_final_project는 수정하지 않음. Merge/Rebase/Cherry-pick/Commit/Push/PR 없음

## 최종 통과 결과

| 검증 | 결과 |
| --- | --- |
| 단독 캘린더 `npm run typecheck` | 통과 |
| 단독 캘린더 `npm test` | 7/7 통과 |
| 기존 JS `npm run test:legacy` | 7/7 통과 |
| 단독 캘린더 `npm run build` | Next 16.4.6 프로덕션 빌드 통과 |
| 팀 읽기 전용 검증본 `npm run typecheck` | 통과 |
| 팀 검증본 `npm test` | 18개 파일, 182/182 통과 (기존 팀 테스트 + 캘린더 7 + 실제 훅 통합 3) |
| 팀 검증본 `npm run build` | `/roadmap`, `/calendar`, `/calendar/integration-test` 동시 빌드 통과 |
| 최종 Chrome 팀 E2E | 3/3 통과 |
| `git diff --check` | 통과 |

프로덕션 빌드 기반 브라우저 테스트는 미국 시간대로 설정하여 KST 오늘 날짜와 기존 데이터 호환도 확인했습니다. 테스트 서버는 Playwright 종료 시 함께 종료됩니다.

## 실제 브라우저에서 확인한 동작

1. 날짜 클릭 시 선택 날짜 자동 입력, 일정이 있는 날짜에 추가, 상단 등록창의 날짜 선택
2. 개인 일정 수정·삭제·완료, 중요 표시와 D-day, 새로고침 후 유지
3. 캘린더와 별도 등록 페이지의 두 탭 동기화
4. 모바일 375px 화면과 dialog, 캘린더 바깥 버튼의 스타일 영향 없음
5. 실제 로드맵 `report.business-closure` 원본 ID 일정 표시
6. 진단 폐업일 2026-12-25에서 로드맵이 휴일 보정한 2026-12-28과 캘린더 날짜 일치
7. 캘린더 상태 선택 → 공통 progress 원본 ID 변경 → 열린 로드맵 상태 갱신
8. 실제 로드맵 상태 변경 → 캘린더 상태 갱신
9. 중요 표시, skipped 상태의 D-day 제외
10. 실제 로드맵의 폐업일 변경 → 캘린더의 이전 날짜에서 원본 일정 제거
11. 로드맵 가져오기·상태 변경·진단 변경 후에도 개인 일정 저장 키가 null (일정 복사 저장 없음)
12. 중요 설정에는 `{ "report.business-closure": true }`만 저장
13. 캘린더에서 실제 로드맵으로 client navigation 후 제목 스타일이 기존 로드맵 화면과 동일
14. pageerror 없음

Vitest 통합 테스트는 실제 `useRoadmapView`를 React로 호출하여 모든 표시 항목의 날짜와 원본 ID 일치, 숨겨진 항목·마감일 없는 항목 제외, 진단 변경 후 날짜 갱신을 확인했습니다.

## 검증 범위와 남은 연결

캘린더 브랜치에는 팀 Next.js·로드맵 소스가 없으므로 제품 코드에 다른 모듈을 복사하거나 merge하지 않았습니다. `/Users/heesunyoum/Documents/GitHub/closure-calendar-team-validation`에 추적된 팀 소스를 읽기 전용으로 가져오고 새 캘린더 경로만 추가하여 위 결과를 확인했습니다. 팀용 연결 컴포넌트는 `integration/RoadmapCalendarPage.tsx`, 라우트는 `integration/page.tsx`입니다. 적용 파일 매핑은 README에 있습니다.

공통 메뉴/ROUTES에 캘린더를 추가하거나 팀 기본 소스를 캘린더 브랜치에 합치는 작업은 미수행입니다. 실제 로그인·DB·Express API는 확인한 팀 코드에 없습니다. 재무·사진 화면은 검증한 로드맵 스냅샷에 없어 함께 실행하지 않았습니다.

팀 Vitest의 기존 ESM config 경고와 Next 실행 시 NO_COLOR/FORCE_COLOR 경고는 있었으나 검사·빌드·브라우저 테스트는 모두 성공했습니다. 공통 설정을 바꿔 경고를 숨기지 않았습니다.
