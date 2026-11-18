# 지원제도 서버 라우트 (`/api/support/...`)

지원제도 매칭에서 서버에서만 해야 하는 일을 두는 곳이다. Next.js Route Handler(`route.ts`)로 만든다.

- 공공 API처럼 **인증키가 필요한 호출**은 여기서 한다. 키는 `process.env`로 읽고 `NEXT_PUBLIC_` 접두사를 붙이지 않는다
  (붙이면 브라우저 코드에 키가 그대로 들어간다).
- 계산·변환 로직은 `src/lib/support/`의 순수 함수를 불러 쓰고, 여기에는 요청·응답 처리만 둔다.
- 예: `src/app/api/support/programs/route.ts` → `GET /api/support/programs`
