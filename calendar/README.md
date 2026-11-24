# 캘린더 — Next.js App Router / TypeScript

> **2026-11-25 메인 앱으로 옮김:** 캘린더 코드는 이제 저장소 루트의 `src/` 아래에 있고, 메인 앱(`npm run dev` → http://localhost:3000/calendar)에서 실행한다. 이 폴더에서 따로 실행하던 설정은 지웠다. 아래 내용 중 경로·실행 방법은 옮기기 전 기준이다. 자세한 내용은 루트 `SHARED_CHANGES.md` 참고.

캘린더 전용 worktree의 `feature/community-calendar`에서 작업했습니다. 이 브랜치는 공통 Next.js 기반이 없는 상태이므로 `calendar/` 내부에만 실행 구조·React 모듈·팀용 연결 파일을 추가했습니다. 기존 HTML/JS는 `dist/`에 그대로 보존했습니다. 다른 팀원 코드·공통 파일·원본 캘린더 프로젝트는 수정하지 않았습니다.

## 실행

```sh
cd /Users/heesunyoum/Documents/GitHub/closure-navigator-calendar-nextjs/calendar
npm ci
npm run dev -- -p 3002
```

- 캘린더: http://localhost:3002/calendar
- 다른 페이지 등록 테스트: http://localhost:3002/calendar/integration-test
- 단독 앱 `/`는 `/calendar`로 이동합니다.
- 단독 실행에는 로드맵 소스가 없으므로 개인 일정만 표시합니다. 로드맵 일정이 있는 것처럼 샘플을 자동 생성하지 않습니다.

```sh
npm test                    # Vitest: 캘린더 날짜·저장·로드맵 투영
npm run typecheck           # TypeScript strict 검사
npm run build              # Next.js 프로덕션 빌드
npm run start -- -p 3002    # 빌드 결과 실행
PLAYWRIGHT_CHANNEL=chrome npm run test:browser
```

Next 16.4.6 / React·React DOM 19.3.1 / TypeScript 7.0.2 / Vitest 5.1.0은 읽기 전용으로 확인한 팀 잠금 파일과 같은 버전입니다. 팀의 버전·설정·루트 파일은 변경하지 않았습니다. CSS Modules를 사용하므로 Tailwind나 새 UI 패키지는 추가하지 않았습니다. Noto Sans KR은 기존 앱과 같은 Google Fonts 주소를 쓰며, 오프라인이면 시스템 글꼴로 표시합니다.

## 구조

```text
src/app/                              캘린더 단독 Next.js 실행 껍데기
  calendar/page.tsx                    개인 일정 캘린더
  calendar/integration-test/page.tsx   임시 개인 일정 연동 화면
src/components/calendar/
  CalendarPage.tsx                     화면 상태·이벤트·데이터 합성
  MonthCalendar.tsx                    월간 달력
  ScheduleEditor.tsx                   controlled form / native dialog
  ScheduleCard.tsx                     개인 일정·로드맵 일정 표시와 액션
  Calendar.module.css                 .root 내부로 제한된 기존 스타일
  hooks/useSchedules.ts               저장 변경 구독·한국 날짜 갱신
src/lib/calendar/
  types.ts / dates.ts                  타입·KST 날짜·D-day
  store.ts                            개인 일정 CRUD·저장소 교체 지점
  roadmap.ts                          view → 날짜 있는 일정 (순수 투영)
  index.ts                            서버에서도 import 가능한 공개 진입점
integration/
  RoadmapCalendarPage.tsx              실제 팀 훅을 사용하는 client 연결 컴포넌트
  page.tsx                            팀 /calendar 라우트 진입점
  roadmap.test.ts                      실제 useRoadmapView를 호출하는 통합 테스트
scripts/prepare-team-validation.py     읽기 전용 팀 스냅샷 검증 준비
browser-tests-next/                    실제 Chrome E2E
```

React의 상태·props·이벤트로 화면을 렌더링합니다. `querySelector`/`innerHTML`/`replaceChildren`로 캘린더 DOM을 그리지 않습니다. dialog.showModal/close만 React ref를 통해 사용합니다. 브라우저 저장은 mount 이후 실행하므로 SSR에서 window/localStorage를 읽지 않습니다.

## 실제로 확인한 로드맵 날짜와 완료 상태

참고한 팀 브랜치: `feature/roadmap`, 커밋 `f2884e5a3d48b2cde837658c3c3fa3a6300f4170`. `useRoadmapView.ts` 전체를 읽었습니다.

1. `src/components/roadmap/hooks/useRoadmapView.ts` 40–44행: `buildRoadmap(diagnosis, ROADMAP_ITEMS, extraItems)`의 그룹을 펼친 `view.items`가 현재 진단의 표시 항목입니다. 원본 전체 ROADMAP_ITEMS를 무조건 표시하지 않습니다.
2. 같은 파일 47–55행: 각 항목의 `deadlineRule`을 `calculateDeadline(item.deadlineRule, diagnosis, holidays)`에 전달하고, 성공한 결과만 원본 `item.id` 키의 `view.deadlines`에 넣습니다.
3. 실제 날짜는 **`view.deadlines.get(item.id)?.deadline.date`**입니다. `deadline.originalDate`는 보정 전 날짜이며 캘린더 날짜로 사용하지 않습니다. `date`는 주말·공휴일 보정이 끝난 `YYYY-MM-DD`입니다. 규칙이 없거나 기준일 부족으로 계산할 수 없으면 제외합니다.
4. `src/lib/roadmap/logic/progress.ts`의 **`getItemStatus(progress, item.id)`**는 `progress[item.id]?.status ?? 'todo'`를 반환합니다. 상태는 `todo / doing / done / skipped`입니다. `done`만 완료로 표시하고 `skipped`는 별도 '해당 없음'으로 보존합니다. 완료·해당 없음은 D-day에서 제외합니다.
5. 연결 컴포넌트는 `useRoadmapProgress()`의 `progress`와 `setStatus(item.id, status)`를 그대로 사용합니다. 저장 출처는 `src/lib/roadmap/store/progressStore.ts`, 키는 `closure-navigator:roadmap-progress:v1`입니다. 완료 전에는 기존 `checkDependencies`로 선행 항목 경고를 확인합니다.
6. 진단은 `useDiagnosis()`로 읽습니다. `closure-navigator:diagnosis:v1`의 변경·삭제를 공통 구독으로 받아 날짜·표시 항목을 다시 계산합니다. 별도 진단 복사본을 만들지 않습니다.

로드맵 날짜는 다시 계산하지 않고 실제 훅의 결과를 그대로 소비합니다. 캘린더 D-day의 '오늘'은 기존 기능대로 Asia/Seoul을 사용합니다. 로드맵 공통 `todayString()`이 기기 시간대를 사용한다는 차이는 공통 파일을 수정하지 않고 그대로 두었습니다. 기한 날짜 자체는 UTC 날짜 전용 공통 계산 결과이므로 동일합니다.

## 팀 앱에 연결하는 파일 (공통 파일 수정 없음)

팀 Next.js 코드가 캘린더 브랜치에 아직 없으므로 자동 merge/copy하지 않았습니다. 팀 통합 담당자가 아래 **캘린더 전용 새 경로**를 연결하면 됩니다.

| 캘린더 모듈 파일 | 팀 프로젝트 대상 |
| --- | --- |
| `src/components/calendar/` | `src/components/calendar/` |
| `src/lib/calendar/` | `src/lib/calendar/` |
| `integration/RoadmapCalendarPage.tsx` | `src/components/calendar/RoadmapCalendarPage.tsx` |
| `integration/page.tsx` | `src/app/calendar/page.tsx` |
| `src/app/calendar/integration-test/page.tsx` | `src/app/calendar/integration-test/page.tsx` (개발 검증용, 선택) |

`src/app/layout.tsx`, `src/app/page.tsx`, `next.config.ts`, `tsconfig.json`, package 파일은 단독 실행용이므로 **팀 루트에 덮어쓰지 않습니다**. 기존 `/roadmap`과 팀 루트 레이아웃은 유지합니다. 캘린더에서 로드맵으로 가는 링크는 이미 있는 `ROUTES.roadmap`을 사용합니다.

팀이 `RoadmapPage`에 `extraItems`나 `relatedLinks`를 주입한다면 **같은 값**을 `<RoadmapCalendarPage extraItems={...} relatedLinks={...} />`에도 전달해야 두 화면의 표시 대상이 일치합니다. 기본 연결은 기본 로드맵 항목을 사용합니다.

로드맵 원본에서만 제목·마감일을 관리하므로 가져온 항목은 캘린더에서 개인 일정처럼 수정·삭제하지 않습니다. 완료 체크박스, 중요 표시와 로드맵 원본 링크를 제공합니다. 진행 중·해당 없음 상태도 그대로 표시하며 해당 상태 변경은 원본 로드맵에서 할 수 있습니다. 개인 일정의 날짜별 조회·추가 버튼 등록·수정·삭제·완료 기능은 유지합니다.

## 개인 일정 서비스와 데이터 보존

```ts
import { schedules, subscribeSchedules } from '@/lib/calendar'
const row = await schedules.create({
  title: '폐업 상담', date: '2026-12-01', description: '서류 확인',
  category: 'support', completed: false, is_important: true,
})
await schedules.update(row.id, { date: '2026-12-02', completed: true })
const rows = await schedules.list({ from: '2026-12-01', to: '2027-01-01' })
await schedules.remove(row.id)
const unsubscribe = subscribeSchedules(() => { /* 재조회 */ })
```

저장 키 `closure-support.schedules.v1`, ID·생성/수정 시각·기존 필드 형식을 유지합니다. 중요 여부가 없는 옛 레코드는 false로 읽고 읽기만으로 원본을 덮어쓰지 않습니다. 손상된 데이터도 자동 삭제하지 않습니다. 같은 origin의 다른 탭은 storage 이벤트로 갱신합니다. origin/포트가 바뀌면 이전 저장소가 자동 이동하지 않습니다.

**로드맵 일정은 이 배열에 추가하지 않습니다.** `view.items`와 `view.deadlines`, 공통 progress를 매번 화면용 객체로 투영하고 개인 일정 목록과 합성합니다. 가져온 항목의 중요 표시는 `closure-support.calendar-preferences.v1`에 `{ "원본 항목 ID": true }`처럼 ID와 boolean만 저장합니다. 날짜·제목·완료 상태를 중복 저장하지 않습니다.

현재 확인한 팀 코드에는 공통 로그인·사용자 DB·Express API가 없습니다. 기존 server.js도 Express가 아닌 정적 HTTP 서버입니다. DB 연결/환경변수는 추가·복사하지 않았습니다. 향후 서버 API는 `ScheduleRepository`/서비스를 교체해 연결하며 인증된 사용자 ID는 서버에서 결정해야 합니다. 서버 비밀 값을 client component나 NEXT_PUBLIC 변수에 넣지 않습니다.

## 읽기 전용 팀 검증 재현

실제 팀 코드를 바꾸지 않고 그 HEAD의 추적된 소스만 별도 임시 폴더로 읽어옵니다. .git/.env/node_modules는 복사하지 않습니다. 팀 소스는 수정하지 않고 새 캘린더 경로만 추가합니다.

```sh
python3 scripts/prepare-team-validation.py /Users/heesunyoum/Documents/GitHub/closure-navigator
cd /Users/heesunyoum/Documents/GitHub/closure-calendar-team-validation
npm ci
npm test
npm run typecheck
npm run build
cd /Users/heesunyoum/Documents/GitHub/closure-navigator-calendar-nextjs/calendar
CALENDAR_TEAM_VALIDATION=1 PLAYWRIGHT_CHANNEL=chrome npm run test:browser
```

검증 폴더가 이미 있으면 스크립트는 덮어쓰지 않고 중단합니다. 다른 새 절대 경로를 두 번째 인수로 지정할 수 있습니다. 이 경우 브라우저 검사에도 `CALENDAR_TEAM_ROOT=/새/검증경로`를 지정하세요. 검증본 메타데이터 `calendar-validation-source.json`에 읽어온 브랜치와 커밋을 기록합니다.

공통 파일 연결이 나중에 필요한 부분: `src/lib/shared/routes.ts`에 calendar 경로 추가, 공통 메뉴에서 캘린더 링크 추가. 현재 공통 파일 수정은 하지 않았습니다. 재무·사진 기능은 이 로드맵 스냅샷에 없어 동시 실행 검증은 하지 못했습니다.

## 이전 HTML 버전

`npm run start:legacy`, `npm run test:legacy`, `npm run test:browser:legacy`로 기존 버전을 실행/검증할 수 있습니다. legacy browser config는 기존 정적 서버를 사용합니다. 원본 파일은 재작성하지 않았습니다.

## 2026-11-21 복구 상태

이전 임시 작업 폴더는 사라졌지만 Codex 기록의 파일 본문과 최종 수정 내용을 복구했습니다. 현재 작업 폴더는 프로젝트 옆 영구 경로이며, 기존 사라진 worktree 등록은 보존했습니다. 복구 범위·전체 변경 파일 목록은 `RECOVERY.md`, 새로 실행한 검사 결과는 `TEST_RESULTS.md`, 검사 이후 동일성 확인용 해시는 `VALIDATED_FILES.sha256`에 있습니다.

GitHub 업로드는 아직 하지 않았습니다. 복구 기록의 과거 테스트 결과와 이번 재검증 결과를 구분해 표시했습니다.

## 모바일 일정 선택 동작 수정 (2026-11-23)

- 월간 달력의 개별 일정 제목 → 개인·로드맵 일정 상세 대화상자. 제목/날짜/메모/중요 여부/완료 상태를 확인합니다.
- 날짜 빈칸/날짜 번호 또는 +N개 더 보기 → 해당 날짜 전체 일정 목록 대화상자. 3번째 이후 일정도 제목을 눌러 상세를 열 수 있습니다. 상세를 닫으면 원래 날짜 목록으로 돌아갑니다.
- 제목 탭은 완료 상태를 바꾸지 않습니다. 목록·상세의 체크박스만 개인 일정의 완료 또는 로드맵 원본 ID의 done/todo를 변경합니다. 원본 로드맵의 doing/skipped 상태는 표시를 유지하며 원본에서 변경하면 함께 갱신됩니다. 선행 항목 경고도 기존 함수를 사용합니다.
- 새 일정 등록은 상단/날짜 목록의 일정 추가 버튼에서만 엽니다. 선택 날짜가 자동 입력됩니다. 기존 글 수정은 상세/목록의 수정 버튼을 사용합니다.
- 데스크톱 일정 제목에 호버하거나 키보드 포커스하면 제목·날짜·종류·메모 요약을 표시합니다. 제목을 클릭/Enter하면 동일 일정의 상세를 엽니다.
- 달력 칸 내부의 빈칸 버튼·일정 버튼·더 보기 버튼은 중첩하지 않으며, 모바일에서도 각 동작이 함께 실행되지 않도록 분리했습니다.

최신 실제 팀 검증본(임시 테스트 전용)은 `/private/tmp/closure-calendar-mobile-check-20261123`입니다. 이 검증본으로 Chrome 테스트를 재현하려면 `CALENDAR_TEAM_VALIDATION=1 CALENDAR_TEAM_ROOT=/private/tmp/closure-calendar-mobile-check-20261123 PLAYWRIGHT_CHANNEL=chrome npm run test:browser`를 실행합니다. 기본 영구 검증본은 이전 버전이므로 이번 수정 검증에는 새 검증본 경로를 지정해야 합니다. 제품 소스와 결과는 영구 worktree의 calendar/에 있습니다.
