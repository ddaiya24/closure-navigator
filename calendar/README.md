# 다음걸음 · 캘린더 MVP

소상공인 폐업 지원 앱에 통합하기 위한 HTML/CSS/JavaScript 캘린더입니다. 빌드·패키지 설치 없이 실행하며, 외부 글꼴을 불러오지 못해도 시스템 글꼴로 작동합니다. 법정 마감일 계산 및 Google Calendar 연동은 포함하지 않습니다.

## 실행

Node.js 20 이상에서 프로젝트 폴더를 열고 실행합니다.

```sh
npm start
```

- 캘린더: http://localhost:3000
- 임시 연동 페이지: http://localhost:3000/roadmap.html
- 종료: 터미널에서 Ctrl+C
- 포트 변경: `PORT=3001 npm start`
- 자동 테스트: `npm test`

ES 모듈을 사용하므로 HTML을 파일로 직접 열지 말고 HTTP 서버를 사용하세요. 서버는 `dist/`만 제공합니다.

## 구현 기능

월 이동·오늘 이동, 월별 일정/완료/미완료 집계, 날짜별 목록, 일정 등록·수정·삭제, 완료 체크, 네 가지 종류별 색상, 모바일 반응형 화면을 제공합니다. 긴 제목은 캘린더에서 줄이고 날짜별 목록에서 전체 내용을 표시합니다. 하루에 세 개 이상이면 더 보기 개수를 표시합니다. 초기 샘플 데이터는 자동 생성하지 않습니다.

## 파일 구조

```text
dist/
  index.html             캘린더 화면
  roadmap.html           다른 페이지를 가정한 임시 연동 화면
  styles.css             공통 스타일과 반응형 레이아웃
  js/
    schedule-store.js    일정 서비스·검증·localStorage 어댑터·변경 구독
    dates.js             로컬 날짜와 달력 계산
    ui.js                공통 편집 모달·일정 카드
    calendar.js          월간 캘린더 화면 제어
    roadmap.js           임시 연동 페이지 제어
server.js                의존성 없는 로컬 정적 서버
 tests/schedules.test.js 데이터 저장과 날짜 처리 테스트
```

## 팀원 연동 방법

다른 페이지에서도 같은 모듈을 import하세요. localStorage를 직접 수정하지 말고 서비스 함수를 사용해야 같은 화면의 변경 알림도 전달됩니다. 아래 경로는 dist 바로 아래 HTML 기준입니다.

```js
import { schedules, subscribe } from './js/schedule-store.js';

const item = await schedules.create({
  title: '폐업 지원 상담',
  date: '2026-11-12',
  description: '준비 서류 확인',
  category: 'support',
  completed: false,
  is_important: true
});

await schedules.update(item.id, { date: '2026-11-13' });
await schedules.update(item.id, { completed: true });
const november = await schedules.list({ from: '2026-11-01', to: '2026-12-01' });
// from 포함, to 제외. 인수 없이 list()를 호출하면 전체 조회.
await schedules.remove(item.id);

const unsubscribe = subscribe(() => {
  refreshSchedules().catch(console.error);
});
// 최초 렌더링은 직접 실행합니다. 화면 해제 시 unsubscribe() 호출.
async function refreshSchedules() {
  const items = await schedules.list();
  // 각 페이지의 UI를 items로 갱신
}
await refreshSchedules();
```

모든 서비스 메서드는 Promise를 반환합니다. 입력·저장 오류는 reject되므로 화면에서 try/catch로 안내하세요. `update`는 부분 수정이며 ID와 생성 시각은 유지합니다. `create`에서 description은 빈 문자열, category는 other, completed는 false가 기본값입니다.

### 저장 레코드

```json
{
  "id": "UUID",
  "title": "폐업 지원 상담",
  "date": "2026-11-12",
  "description": "준비 서류 확인",
  "category": "support",
  "completed": false,
  "is_important": false,
  "createdAt": "2026-11-03T09:00:00.000Z",
  "updatedAt": "2026-11-03T09:00:00.000Z"
}
```

- title: 공백 제거 후 1~100자
- date: 실제 존재하는 날짜, `YYYY-MM-DD`, 연도 0001~9999. 시각 없는 로컬 날짜이며 UTC 변환하지 않습니다.
- description: 최대 2,000자
- category: `admin`(행정·신고), `finance`(정산·세무), `support`(지원·상담), `other`(기타)
- is_important: boolean, 기본값 false (기존 저장 데이터도 호환)
- completed: boolean
- id/createdAt/updatedAt: 서비스가 생성·관리

저장 키는 `closure-support.schedules.v1`입니다. 같은 origin(프로토콜·호스트·포트)의 페이지가 같은 데이터를 공유합니다. 같은 탭은 구독 콜백, 다른 탭은 브라우저 storage 이벤트로 갱신합니다. 삭제나 수정도 같은 경로로 반영됩니다. 사이트를 서로 다른 포트에서 열면 데이터는 공유하지 않습니다.

## 공통 API·DB로 전환

화면은 `schedules.list/create/update/remove`와 `subscribe` 계약만 사용합니다. HTTP 어댑터/서비스를 추가해 이 계약을 유지하면 화면 변경을 최소화할 수 있습니다. 현재 read/write 어댑터는 로컬 저장용입니다. 서버에서는 전체 배열 read/write를 흉내 내지 말고 각 레코드 CRUD 엔드포인트를 사용하세요.

| 메서드 | 제안 경로 | 의미 |
| --- | --- | --- |
| GET | /api/schedules?from=2026-11-01&to=2026-12-01 | 기간 조회 |
| POST | /api/schedules | 등록, 저장된 레코드 반환 |
| PATCH | /api/schedules/:id | 부분 수정, 저장된 레코드 반환 |
| DELETE | /api/schedules/:id | 삭제 |

DB는 위 필드에 `user_id`(기존 사용자 FK), 선택적으로 `roadmap_item_id`를 추가하고 `(user_id, date)` 인덱스를 권장합니다. 로드맵과 캘린더는 이 테이블을 함께 사용하며 별도 캘린더 복사본을 만들지 않습니다. 로그인 사용자 ID는 클라이언트 입력을 신뢰하지 말고 서버 세션에서 결정해야 합니다. 서버가 소유권 검사·입력 검증·시각 기록을 담당하도록 구현하세요. API 변경 성공 후 구독 알림을 보내고, 다른 탭·기기 실시간 동기화가 필요하면 BroadcastChannel 또는 서버 이벤트/재조회 정책을 별도로 도입하세요.

## 현재 저장 방식의 한계

현재 로그인·DB가 없는 공용 브라우저 프로토타입입니다. 로그인 사용자별 데이터 격리는 구현하지 않았으며 같은 브라우저 origin에서 공유됩니다. 다른 기기와 동기화되지 않고 브라우저 데이터를 지우면 사라집니다. 브라우저가 저장을 차단하거나 용량을 초과하면 화면에 오류를 표시합니다. 손상된 저장 데이터는 자동 덮어쓰지 않습니다. 같은 탭의 연속 변경은 순서대로 저장하지만 여러 탭에서 정확히 동시에 쓰는 경우 마지막 저장이 앞선 변경을 덮을 수 있습니다. 운영 환경에서는 서버의 레코드별 갱신과 충돌 처리가 필요합니다.

## 수동 검증

1. 캘린더에서 날짜 선택 → 일정 등록 → 해당 날짜 칸과 목록에서 표시 확인.
2. 제목·날짜·종류·내용 수정 → 변경 전 날짜에서 사라지고 변경 날짜에 표시되는지 확인.
3. 완료 체크 → 취소선·완료 집계 확인 → 새로고침 후 유지 확인.
4. 임시 페이지와 캘린더를 같은 origin의 두 탭으로 열고 등록·수정·완료·삭제가 양방향으로 즉시 반영되는지 확인.
5. 다음 달·이전 달·오늘 이동, 일정 없는 날짜, 하루 여러 일정, 모바일 너비에서 확인.
6. 빈 제목·잘못된 날짜 입력이 저장되지 않는지 확인.

## 중요 일정과 D-day (추가 기능)

- 날짜 칸을 클릭하면 날짜별 목록을 갱신하면서 선택 날짜가 입력된 등록창을 엽니다. 취소/닫기로 목록을 확인할 수 있습니다. 기존 일정이 있어도 새 일정을 등록할 수 있습니다.
- 오른쪽 위 `+ 일정 추가` 및 날짜별 목록의 추가 버튼은 같은 등록창을 사용합니다. 날짜를 직접 변경할 수 있습니다.
- 등록·수정창의 `★ 중요 일정` 체크는 boolean 필드 `is_important`에 저장됩니다. 외부 페이지에서도 `schedules.create({title, date, is_important: true})` 또는 `schedules.update(id, {is_important: true})`를 사용하세요.
- 기존 데이터에 이 필드가 없으면 조회 시 false를 적용합니다. 조회만으로 원본 저장 데이터를 덮어쓰지 않으며 다음 변경 때 기본값도 함께 저장합니다. 기존 레코드와 저장 키는 유지됩니다.
- 하단 D-day는 모든 달의 미완료 중요 일정만 표시합니다. 오늘과의 일수 차이 절댓값이 작은 순서로 정렬하고, 같은 거리라면 미래 일정을 먼저 표시합니다. 오늘은 D-day, 미래는 D-N, 과거는 D+N입니다.
- 오늘 날짜는 기기의 시간대와 관계없이 `Asia/Seoul`로 결정합니다. 일정 날짜 문자열을 UTC 날짜 일련번호로 바꿔 차이만 계산하므로 UTC 변환과 일광절약시간에 의한 하루 오차를 피합니다. 한국 자정 이후 30초 이내 또는 탭 재활성화 시 D-day를 갱신합니다.
- 연동 테스트 페이지 역시 같은 중요 체크와 저장·완료·변경 알림을 사용합니다.

브라우저 자동 테스트(개발 의존성 설치 필요):

```sh
npm install
npx playwright install chromium
npm run test:browser
```

브라우저 테스트는 별도 3100 포트 서버를 자동 실행·종료하며, 실제 사용자 저장소 대신 격리된 브라우저 저장소를 사용합니다. 날짜 클릭 등록, 기존 일정이 있는 날짜 추가, 상단 등록, 수정·완료·삭제, 새로고침, 두 탭 동기화, 모바일 너비와 기존 데이터 호환을 확인합니다. 브라우저 시간대를 미국으로 설정해 한국 기준 동작도 확인합니다.

이미 Google Chrome이 설치되어 있다면 브라우저 다운로드 없이 `PLAYWRIGHT_CHANNEL=chrome npm run test:browser`로 테스트할 수 있습니다. 이번 변경은 이 방식으로 브라우저 테스트 2개, `npm test`로 데이터·날짜 테스트 7개를 통과했습니다.

## closure-navigator 팀 저장소 통합

이 모듈은 `calendar/` 내부에서 독립 실행하며 저장소 루트의 설정과 다른 기능을 변경하지 않습니다.

저장소 루트에서:

```sh
npm --prefix calendar start
# 브라우저: http://localhost:3000
# 임시 연동 테스트: http://localhost:3000/roadmap.html
npm --prefix calendar test
```

브라우저 테스트가 필요하면 `cd calendar` 후 `npm ci`를 실행합니다. Chrome이 설치된 Mac에서는 `PLAYWRIGHT_CHANNEL=chrome npm run test:browser`를 사용할 수 있습니다. 일반 실행과 데이터 테스트에는 의존성 설치가 필요 없습니다.

### 다른 팀 기능에서 사용하는 방법

현재 서비스는 `dist/js/schedule-store.js`에 있습니다. 이 모듈의 `schedules.list/create/update/remove`와 `subscribe`를 공통 진입점으로 사용하세요. 실제 로드맵 기능은 아직 없으며 `roadmap.html`은 임시 연동 테스트 화면입니다.

서로 다른 페이지가 같은 origin(프로토콜·호스트·포트)에서 제공되어야 localStorage와 탭 변경 알림을 공유합니다. 각 팀 기능을 별도 포트에서 실행하면 자동 공유되지 않습니다. 공통 서버가 만들어지면 캘린더 정적 파일을 그 서버에서 제공하고 모듈 경로를 연결해야 합니다. 라우터·메뉴·공통 서버 수정은 이번 통합에 포함하지 않았습니다.

로그인·DB·API가 정해지면 화면에서 사용하는 서비스 계약을 유지하면서 레코드별 HTTP API를 구현하세요. 현재 전체 배열 read/write 어댑터를 그대로 서버에 적용하지 않습니다. 사용자 식별은 서버 세션에서 처리하고 조회·수정·삭제마다 소유권을 검사해야 합니다.

저장 키와 기존 데이터 형식은 유지했습니다. 기존 앱과 주소·포트가 같다면 같은 브라우저 저장소를 사용하고, 주소가 바뀌면 데이터가 자동 이전되지 않습니다. 원본 폴더의 소스, 저장소 공통 파일, 다른 기능 및 브랜치는 이 통합에서 변경하지 않습니다.
