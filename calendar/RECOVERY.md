# Next.js 캘린더 복구 기록

복구일: 2026-11-21

- 이전 임시 worktree와 팀 검증본: 모두 존재하지 않음
- Documents/Desktop/Downloads 및 /private/tmp의 이름 기반 검색: 해당 컴포넌트·보고서 파일 없음
- Codex 세션 기록의 파일 생성 내용을 추출하여 28개 파일 복구
- 실제 과거 셸 명령을 재실행하지 않고 파일 본문만 추출
- CSS 생성·중요 일정 상태 getter·한국 날짜 초기화 등 최종 수정도 복원
- HTML 실행 코드와 기존 JS 테스트는 Git 커밋 원본 그대로 유지
- worktree: /Users/heesunyoum/Documents/GitHub/closure-navigator-calendar-nextjs
- 브랜치: feature/community-calendar
- 기존의 사라진 worktree 등록은 삭제하지 않고 보존
- 과거 package-lock/node_modules/.next/테스트 결과물은 복구 대상에 포함하지 않음. 의존성은 같은 버전으로 다시 설치하고 테스트는 새로 실행

## 파일 생성 기록 출처

- `README.md`: 2026-11-19T06:46:46.481Z, 세션 레코드 758
- `TEST_RESULTS.md`: 2026-11-19T06:48:49.423Z, 세션 레코드 797
- `browser-tests-next/calendar.spec.ts`: 2026-11-19T06:44:02.116Z, 세션 레코드 706
- `browser-tests-next/roadmap.spec.ts`: 2026-11-19T06:44:02.116Z, 세션 레코드 706
- `integration/RoadmapCalendarPage.tsx`: 2026-11-19T06:28:00.134Z, 세션 레코드 606
- `integration/page.tsx`: 2026-11-19T06:28:00.134Z, 세션 레코드 606
- `integration/roadmap.test.ts`: 2026-11-19T06:41:41.821Z, 세션 레코드 671
- `next.config.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `playwright.next.config.ts`: 2026-11-19T06:44:02.116Z, 세션 레코드 706
- `scripts/prepare-team-validation.py`: 2026-11-19T06:28:00.134Z, 세션 레코드 606
- `src/app/calendar/integration-test/page.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/app/calendar/page.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/app/layout.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/app/page.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/components/calendar/CalendarPage.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/components/calendar/MonthCalendar.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/components/calendar/ScheduleCard.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/components/calendar/ScheduleEditor.tsx`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/components/calendar/hooks/useSchedules.ts`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/components/calendar/index.ts`: 2026-11-19T06:26:53.653Z, 세션 레코드 597
- `src/lib/calendar/__tests__/calendar.test.ts`: 2026-11-19T06:28:00.134Z, 세션 레코드 606
- `src/lib/calendar/dates.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `src/lib/calendar/index.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `src/lib/calendar/roadmap.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `src/lib/calendar/store.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `src/lib/calendar/types.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `tsconfig.json`: 2026-11-19T06:24:40.632Z, 세션 레코드 578
- `vitest.config.ts`: 2026-11-19T06:24:40.632Z, 세션 레코드 578

## 현재 전체 변경 파일 목록

총 34개, 모두 calendar/ 내부입니다. .git/.env/node_modules/.next/테스트 결과물은 복사하거나 목록에 포함하지 않았습니다.

```text
calendar/.gitignore
calendar/README.md
calendar/RECOVERY.md
calendar/TEST_RESULTS.md
calendar/VALIDATED_FILES.sha256
calendar/browser-tests-next/calendar.spec.ts
calendar/browser-tests-next/roadmap.spec.ts
calendar/integration/RoadmapCalendarPage.tsx
calendar/integration/page.tsx
calendar/integration/roadmap.test.ts
calendar/next.config.ts
calendar/package-lock.json
calendar/package.json
calendar/playwright.next.config.ts
calendar/scripts/prepare-team-validation.py
calendar/src/app/calendar/integration-test/page.tsx
calendar/src/app/calendar/page.tsx
calendar/src/app/layout.tsx
calendar/src/app/page.tsx
calendar/src/components/calendar/Calendar.module.css
calendar/src/components/calendar/CalendarPage.tsx
calendar/src/components/calendar/MonthCalendar.tsx
calendar/src/components/calendar/ScheduleCard.tsx
calendar/src/components/calendar/ScheduleEditor.tsx
calendar/src/components/calendar/hooks/useSchedules.ts
calendar/src/components/calendar/index.ts
calendar/src/lib/calendar/__tests__/calendar.test.ts
calendar/src/lib/calendar/dates.ts
calendar/src/lib/calendar/index.ts
calendar/src/lib/calendar/roadmap.ts
calendar/src/lib/calendar/store.ts
calendar/src/lib/calendar/types.ts
calendar/tsconfig.json
calendar/vitest.config.ts
```

이번에 새로 실행한 단독·팀 빌드와 테스트는 모두 통과했습니다. 상세 내용은 TEST_RESULTS.md를 참고하세요.
