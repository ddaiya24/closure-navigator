# 지원제도 데이터 스크립트

내 컴퓨터에서만 실행하는 스크립트를 둔다 (배포되는 앱에는 들어가지 않는다).
예: 공공데이터에서 지원제도 목록을 받아 `src/lib/support/data/`에 저장하기.

- 인증키는 `.env.local`에서 읽는다. 키 이름은 `.env.example`에 이름만 적고, 실제 키는 커밋하지 않는다.
- 실행 방법은 `scripts/fetch-holidays.mjs`처럼 `node scripts/support/<파일>.mjs`로 한다.
