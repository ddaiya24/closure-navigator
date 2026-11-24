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
- 키워드(폐업·재기·재창업·재도전·사업정리·희망리턴·점포철거·원상복구)가 **제목**에 있는 공고만('점포 철거'처럼 띄어 쓸 수 있는 말은 붙여 써도, '재기'는 낱말 첫머리만), id 중복 제거
- 기업마당 응답은 하루 단위로 캐시한다
- 2026-11-23 실제 키로 확인: `jsonArray`가 바로 배열, 접수 기간은 `YYYY-MM-DD ~ YYYY-MM-DD`(문서 예시와 다름 — 둘 다 읽음),
  500건 = 최근 약 3개월 등록분(응답 약 1MB, 1.4초). 예전 키워드(제목·개요, '소상공인' 포함)로는 68건 중 66건이 일반 지원사업이라 제목·폐업 관련 말로 좁혔다(그날 기준 0건)

## `POST /api/support/explain`

판정 이유를 AI 문장 1~2개로 풀어 준다 (`src/lib/support/server/claudeExplain.ts`, 형식·검사는 `src/lib/support/logic/explainAi.ts`).
화면은 이 라우트를 직접 부르지 않고 `explain(match, program)`(`src/lib/support/logic/explainer.ts`)만 부른다.

- 필요한 환경변수: `.env.local`의 `ANTHROPIC_API_KEY` (없으면 호출하지 않고 템플릿 문장), `ANTHROPIC_MODEL`(비우면 `claude-opus-5-5`)
- 요청: `{ programName, verdict, conditions: [{ label, status, userValue }] }` — 판정 결과만.
  `status`는 `pass | fail | unknown | afterClosure | manual`(직접 확인 조건), `userValue`는 '4년'·'임차' 같은 표시 문구 또는 null.
  다른 키가 있으면(사업자등록번호 등) 400, 본문 6,000자·조건 30개·라벨 200자를 넘으면 400/413
- 응답: `{ ok: true, text }` 또는 `{ ok: false, reason: 'missing-key' | 'invalid-request' | 'api-error' | 'inconsistent' | 'empty' }`
  (형식 오류 외에는 200 — 화면은 `ok: false`면 템플릿 문장을 쓴다)
- Claude API: `fetch`로 직접 호출(`anthropic-version: 2026-10-21`), effort `low`, `max_tokens` 1024(생각 포함), 거절 시 서버 측 대체 모델(`fallbacks: 'default'`)
- 판정과 모순되는 문장(해당 없음인데 '대상입니다' 등)은 `inconsistent`로 버린다. 브라우저에서도 한 번 더 검사한다
- 같은 입력(모델 포함)은 서버 메모리에 캐시(최대 500개)하고, 동시에 들어온 같은 요청은 한 번만 호출한다.
  성공·모순 결과만 캐시하고 네트워크·API 오류는 다음 요청 때 다시 시도한다. 서버를 다시 켜면 캐시는 비워진다
- 비용: 카드가 화면에 보일 때 한 장씩 차례로 요청한다(동시 1개). 같은 판정 결과는 브라우저·서버 양쪽에서 다시 부르지 않는다
