# 지원제도 서버 라우트 (`/api/support/...`)

지원제도 매칭에서 서버에서만 해야 하는 일을 두는 곳이다. Next.js Route Handler(`route.ts`)로 만든다.

- 공공 API처럼 **인증키가 필요한 호출**은 여기서 한다. 키는 `process.env`로 읽고 `NEXT_PUBLIC_` 접두사를 붙이지 않는다
  (붙이면 브라우저 코드에 키가 그대로 들어간다).
- 계산·변환 로직은 `src/lib/support/`의 순수 함수를 불러 쓰고, 여기에는 요청·응답 처리만 둔다.

## `GET /api/support/announcements`

기업마당 지원사업정보 API에서 폐업 관련 최신 공고를 가져온다 (`src/lib/support/logic/announcements.ts`).

- 필요한 환경변수: `.env.local`의 `BIZINFO_API_KEY` (기업마당 > 활용정보 > 정책정보 개방 > 지원사업정보 API 사용신청)
- 응답: `{ ok: true, items: Announcement[] }` 또는 `{ ok: false, reason: 'missing-key' | 'network-error' | 'http-error' | 'invalid-response', items: [] }`
- `Announcement`: `{ id, title, agency, region, recruitStart, recruitEnd, url, bodyText }` (날짜는 `YYYY-MM-DD` 또는 null)
- 키워드(폐업·재기·재창업·사업정리·소상공인)가 제목이나 사업 개요에 있는 공고만, id 중복 제거
- 기업마당 응답은 하루 단위로 캐시한다
- 인증키를 받으면 처음 호출해서 실제 응답 모양과 `BIZINFO_SEARCH_COUNT`(지금 500)를 확인할 것
