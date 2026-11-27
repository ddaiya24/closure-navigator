# 휴대폰 제품 미리보기 (홈 머리 띠)

홈 화면 머리 띠 아래쪽에 걸친 휴대폰 화면 안에서 "로드맵 할 일이 하나씩 끝나고 맞춤 지원제도가 바텀시트로 추천되는"
장면을 반복해서 보여 주는 **예시 화면**이다. 폰 아래 약 30%는 다음 섹션(위 모서리 40px 판)이 덮는다.
앱 화면이 바뀌어도 **내용은 `previewContent.ts`, 순서는 `previewScript.ts`** 만 고치면 맞출 수 있게 나눴다.

```
preview/
  previewContent.ts   화면에 보이는 글자·숫자 (서버에서만 import)
  previewScript.ts    연출 순서 (장면 목록), 쉬는 시간, 움직임 줄이기 정지 장면
  previewState.ts     장면을 상태에 적용하는 순수 함수
  usePreviewPlayer.ts 장면을 시간에 따라 재생하는 훅 (재생·일시정지·처음부터)
  ProductPreview.tsx  상태를 받아 폰 화면 내용만 그린다 (가로 280 × 세로 607px 기준)
  PhoneFrame.tsx      CSS로 그린 단순한 휴대폰 프레임 (children을 화면에 넣음)
  HeroPhone.tsx       홈 화면용: 등장 애니메이션 → 재생, 패럴랙스 (예시 라벨·멈추기 버튼은 2026-11-27에 뺐다)
  parts/              상태 표시줄, 상단바, 진행률 바, 체크 원, 날짜 도장, 할 일 줄, 지원제도 바텀시트
  preview.module.css  프레임 모양과 움직임 (체크 400ms, 진행률 600ms, 도장 250ms, 스크롤 600ms, 바텀시트 500ms)
../HeroEntrance.tsx, ../heroEntrance.css   머리 띠 등장 애니메이션 (글자 0/100/200/300ms → 700ms에 폰 1000ms)
```

## 내용 바꾸기 — `previewContent.ts`

| 바꿀 것 | 고칠 곳 |
| --- | --- |
| 상태 표시줄 시간, 상단바 로고 | `statusTime`, `appBar.logo` |
| 요약 카드 제목, 처음 단계·진행률 | `title`, `initialStage`, `initialProgress` |
| 단계 이름·단계 수 | 로드맵 `STAGES`(`@/lib/roadmap`)를 그대로 쓴다. 로드맵 단계가 바뀌면 저절로 따라간다 |
| 할 일 목록 | `tasksTitle`과 `TASKS` 배열. `roadmapItemId`가 있으면 로드맵 항목 이름을 쓰고, 없거나 못 찾으면 `fallbackName` |
| 담당 기관 태그, 마감 라벨 | `TASKS`의 `agency`, `deadlineLabel` (폰이 좁아 'D-3'처럼 짧게, `today: true`면 진한 '오늘' 도장) — 예시 값 |
| 지원제도 바텀시트 | `SUPPORT_ID`(`@/lib/support`의 `SUPPORT_PROGRAMS`에서 이름·운영 기관)와 `support`의 `summary`·`fitLabel`·`deadlineLabel`·`actionLabel` |

- 이 파일은 로드맵·지원제도 데이터를 읽으므로 **서버에서만 import** 한다 (`src/app/page.tsx`가 `PREVIEW_CONTENT`를 만들어
  `<HeroPhone content={…} />`로 넘김). 브라우저 컴포넌트에서 import하면 그 데이터 전체가 브라우저 코드에 실린다.
- 할 일 `id`(t1, t2 …)는 `previewScript.ts`의 `taskId`와 맞춰야 한다.
- 금액·날짜는 모두 예시다. 화면 읽기 프로그램용 숨김 문장에 예시임을 밝힌다.

## 장면 추가·삭제 — `previewScript.ts`

`PREVIEW_SCRIPT`는 `{ at, action, … }` 배열이다. `at`은 한 사이클 시작부터의 ms이고 오름차순으로 적는다.
마지막 장면 뒤 `LOOP_REST_MS`(3초) 쉬고 처음 상태로 돌아가 반복한다. 지금 한 사이클은 약 10초.

| action | 추가 값 | 하는 일 |
| --- | --- | --- |
| `check` | `taskId` | 체크 원이 차오르고 할 일 글자가 흐려진다 |
| `stamp` | `taskId` | 날짜 도장이 찍히듯 나타난다. 이 장면이 있는 할 일은 사이클 처음에 도장이 없다 |
| `progress` | `value`(0~1), `stage?` | 진행률 바를 value까지 채우고, stage가 있으면 'N단계 중 M단계'의 M을 바꾼다 |
| `scroll` | `value`(px) | 폰 화면 안 내용을 위로 스크롤 (폰 화면 가로 280px 기준 px) |
| `openSheet` | — | 지원제도 바텀시트가 올라오고 뒤 화면이 살짝 어두워진다 |
| `closeSheet` | — | 바텀시트가 내려간다 |
| `hold` | — | 아무것도 바꾸지 않고 머문다 (사이클을 늘릴 때) |

- 장면을 빼면 그 변화가 없어지고, 순서를 바꾸면 `at`만 고치면 된다.
- 움직임 줄이기 설정의 정지 화면은 `STILL_SCENE_INDEX`(기본: 마지막 `openSheet` 장면까지 적용 = 바텀시트가 올라온 상태).
- 새 종류의 장면이 필요하면: `PreviewScene` 타입에 추가 → `previewState.ts`의 `applyScene`과 `PreviewState`에 반영 →
  `ProductPreview.tsx`(또는 parts)에서 그 상태를 그린다. 타입 검사가 빠진 곳을 알려 준다.
- 개발 모드에서만 `/?previewScene=3`처럼 주면 장면 0~3번을 적용한 상태로 멈춘다 (등장 애니메이션도 건너뜀, 프로덕션은 무시).

## 앱 컴포넌트로 바꿔 끼우기 — `parts/`

앱의 해당 부품이 다른 기능의 공개 API에 없어(로드맵 `ProgressBar`·지원제도 `ProgramCard`는 내부 부품) 여기서 축소판을 만들었다.
props를 단순하게 두었으니, 앱 쪽에서 공개 API로 내보내면 아래처럼 바꿔 끼운다.

| 미리보기 부품 | props | 바꿔 끼울 앱 부품 (후보) |
| --- | --- | --- |
| `parts/StatusBar` | `time` | 폰 장식이라 그대로 둔다 |
| `parts/AppBar` | `logo` | 앱 모바일 상단바 (공통 메뉴 `AppNav`의 모바일 모양이 정해지면) |
| `parts/ProgressBar` | `value`(0~1), `tone` | 로드맵 `ProgressBar` (`percent`, `label`) — `percent={value * 100}` |
| `parts/CheckCircle` | `size?` (체크 여부는 부모 `data-checked`) | 로드맵 할 일 완료 표시 (`RoadmapItemRow`의 상태 표시) |
| `parts/DateStamp` | `label`, `today?`, `stamped` | 이미 앱 공통 `.date-stamp`를 쓰므로 그대로 둬도 된다 |
| `parts/TaskRow` | `name`, `agency`, `deadlineLabel`, `today?`, `checked`, `stamped` | 로드맵 `RoadmapItemRow` |
| `parts/SupportSheet` | `name`, `provider`, `summary`, `fitLabel`, `deadlineLabel`, `actionLabel`, `open` | 지원제도 `ProgramCard`를 시트 안에 넣기 |

- 바꿔 끼울 때도 움직임(`preview.module.css`의 `data-checked`·`data-stamped`·`data-open`)은 감싸는 요소에 남겨 두면 된다.
- 폰 아래 30%는 가려지므로 바텀시트의 중요한 내용은 위쪽에 둔다 (`SupportSheet` 주석 참고).
- 색·글꼴·easing은 디자인 토큰만 쓴다 (`--color-*`, `--font-*`, `--ease-app`).

## 재생·등장 조건

- 등장: 글자가 차례로 나타난 뒤 폰이 아래에서 올라온다 (CSS `@keyframes`, 서버가 보낸 첫 화면부터 숨김 상태라 깜빡이지 않음).
  폰 등장이 끝나면(`animationend`, JS가 늦게 오면 `getAnimations()`로 확인) 장면 재생 시작. 그 전에는 첫 상태로 멈춰 있다
- 같은 탭에서 다른 화면에 갔다가 돌아오면 다시 올라오지 않는다 (sessionStorage `closure-navigator:landing-hero-entered:v1`).
  새로고침은 새 페이지 로드라 다시 올라온다. 저장소를 쓸 수 없으면 늘 올라온다
- 폰이 화면에 20% 이상 보일 때만 재생, 화면 밖이거나 탭이 숨겨지면 일시정지
- 스크롤하면 폰이 위로 최대 40px 올라오는 패럴랙스 (등장은 바깥 래퍼, 패럴랙스는 안쪽 래퍼로 나눠 transform이 겹치지 않게)
- 움직임 줄이기 설정: 등장·패럴랙스·재생 없이 `STILL_SCENE_INDEX` 정지 화면
- 폰은 장식(`aria-hidden`)이고, 화면 읽기 프로그램에는 `HeroPhone`의 숨김 문장 한 줄로 설명한다
- 머리 띠와 다음 섹션의 겹침: `src/app/page.tsx`의 `<main>` `-mt-[162px] md:-mt-[188px]` = 폰 높이(540 / 627px)의 30%.
  폰 크기(`preview.module.css`의 `--phone-w`)를 바꾸면 이 값도 함께 바꾼다
