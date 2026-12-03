# 커뮤니티 — 저장소(로컬 · DB) 안내

판매·구매·Q&A·자유 게시판. 2026-12-03부터 Neon(PostgreSQL)에 저장할 수 있다.
**화면 모양과 동작은 그대로**이고, 데이터를 읽고 쓰는 부분만 바꿔 끼울 수 있게 나눴다.

## 두 가지 모드

| | 로컬 체험 모드 | DB 모드 (공유 체험 모드) |
|---|---|---|
| 언제 | 서버에 `DATABASE_URL`이 **없을 때** | 서버에 `DATABASE_URL`이 **있을 때** |
| 저장 위치 | 이 브라우저의 localStorage | Neon DB (`users`, `posts`, `comments`) |
| 다른 사람에게 | 안 보임 | 모두에게 보임 |
| 상단 안내 | '로컬 체험 모드' (예전 문구) | '공유 체험 모드 — 체험 사용자로 글을 쓰면 모든 사용자에게 공유돼요' |
| 제한 | 본문 10,000자 · 댓글 2,000자 · 사진 주소 6개 | 본문 5,000자 · 댓글 1,000자 · 사진 주소 1개 (DB 제약) |

- **전환 방법:** `.env.local`(로컬) 또는 Vercel 환경변수(배포)에 `DATABASE_URL`을 넣으면 DB 모드, 지우거나 비우면 로컬 모드.
  코드 수정은 필요 없다. 바꾼 뒤 개발 서버는 다시 켜고, Vercel은 다시 배포한다.
- 화면은 처음에 `GET /api/community/session`으로 모드를 묻는다 (`{ mode: 'local' }` 또는 `{ mode: 'db', user }`).
- DB 설정 없이 저장소를 받아도 앱은 그대로 돈다 (로컬 모드).
- 브라우저 테스트(`npm run test:browser`)는 `playwright.config.ts`에서 `DATABASE_URL`을 비워 **항상 로컬 모드**로 돈다 — 실제 DB에 글을 쓰지 않는다.

## 필요한 환경변수

| 이름 | 어디서 읽나 | 값 |
|---|---|---|
| `DATABASE_URL` | 서버만 (`src/lib/shared/db/client.ts`) | Neon **pooled** 연결 주소 (호스트에 `-pooler`가 붙은 것), `?sslmode=require` 포함 |

- `NEXT_PUBLIC_` 접두사를 **붙이지 않는다** (붙이면 브라우저로 주소·비밀번호가 나간다).
- 값은 `.env.local`에만 둔다 (`.gitignore`의 `.env*`로 커밋되지 않음). `.env.example`에는 이름만 있다.
- Neon 콘솔 → 프로젝트 → **Connect** → 'Connection pooling' 켠 상태의 주소를 복사한다.
- `.env.local`의 주소에 `&`가 있으면 셸에서 `source .env.local`이 실패한다. 스크립트는 아래처럼 `--env-file`로 실행한다.

## 초기 데이터 (체험 사용자 A·B)

```bash
node --env-file=.env.local scripts/community/seed-demo-users.mjs
```

- `users`에 '체험 사용자 A'·'체험 사용자 B'를 만든다. 같은 닉네임이 이미 있으면 건너뛴다 (여러 번 실행해도 됨).
- 실행하지 않아도 체험 사용자를 처음 고를 때 서버가 같은 방법으로 만든다.
- 고정 id·닉네임은 `src/lib/community/demoUsers.ts`와 스크립트가 같다 — 바꾸면 둘 다 바꾼다.

## 파일 구조

```
src/components/community/         화면 ('use client') — 저장소는 useCommunity()가 고른 store만 쓴다
  useCommunity.ts                 모드 확인 → store(local | db), 체험 사용자, 다시 읽기 신호
  CommunityShell.tsx              상단 안내(모드별 문구) + 체험 상태 선택
src/lib/community/
  store/types.ts                  공통 인터페이스 CommunityStore (listPosts, getPost, createPost, updatePost,
                                  deletePost, closePost, createComment, subscribe)
  store/localStore.ts             로컬 모드 — 기존 local.ts(localStorage)를 감싼 것
  store/apiStore.ts               DB 모드 — /api/community/* 호출, 오류 문장 정리
  demoUsers.ts                    체험 사용자 A·B 정의 (화면·서버·스크립트 공용)
  db/                             DB 형식·검증·변환 (순수 함수, 테스트 있음)
  server/repository.ts            Neon 쿼리 (서버 전용, 매개변수 방식, 소프트 삭제, 작성자 확인)
  server/currentUser.ts           getCurrentUser() — 공통 로그인 연결 시 교체
  server/apiHandler.ts            API 공통 오류 처리 (400·401·403·404·413·429·503, 내부 오류는 서버 로그만)
src/app/api/community/            Route Handler
  session · posts · posts/[id] · posts/[id]/status · posts/[id]/comments · comments/[id]
scripts/community/seed-demo-users.mjs
```

## API 요약

| 동작 | 요청 | 비고 |
|---|---|---|
| 모드·사용자 | `GET /api/community/session` | DB 없으면 `{ mode: 'local' }` |
| 목록 | `GET /api/community/posts?category=&q=&cursor=&limit=` | 최신순 20개(최대 50), `nextCursor` |
| 상세 | `GET /api/community/posts/[id]` | `{ post, comments }`, 조회수 +1 (`?view=0`이면 안 올림) |
| 작성 | `POST /api/community/posts` | 같은 작성자 10초에 1개 (429) |
| 수정 · 삭제 | `PATCH` · `DELETE /api/community/posts/[id]` | 작성자만 (403), 삭제는 `deleted_at` |
| 거래 상태 | `PATCH /api/community/posts/[id]/status` | `open`·`reserved`·`done` (`closed` = `done`) |
| 댓글 | `GET` · `POST /api/community/posts/[id]/comments`, `DELETE /api/community/comments/[id]` | 댓글 삭제도 소프트 삭제 |

- 요청은 화면 값(`qa`, `images`, `closed`)과 DB 값(`qna`, `imageUrl`, `done`)을 모두 받는다. 응답은 화면 타입 `Post`·`Comment` + `tradeStatus`·`viewCount`·`commentCount`·`source`.
- 체험 사용자는 `x-demo-user: demo-a | demo-b` 헤더로 보낸다. 요청 본문의 작성자 값은 무시한다.
- 물품 정리에서 넘어온 초안(`/community/new?draft=photo`)으로 등록하면 `source 'disposal'`, `disposal_draft_id`(품목 ID)로 저장된다.

## 공통 로그인 연결 시 바꿀 곳

**`src/lib/community/server/currentUser.ts`의 `getCurrentUser(request)` 하나만** 바꾸면 된다.

- 지금: `x-demo-user` 헤더(누구나 보낼 수 있음 → 체험용)로 체험 사용자의 `users.id`를 찾는다.
- 바꿀 것: 서버 세션(쿠키 등)을 확인해 로그인한 사용자의 `{ id: users.id, name: 닉네임 }`, 로그인 안 했으면 `null`을 돌려준다.
- 라우트·저장 함수는 이 함수의 결과만 믿으므로 다른 서버 코드는 그대로 둔다.
- 화면 쪽 정리(로그인 후): `CommunityShell`의 '체험 상태' 선택과 `useCommunity`의 체험 사용자 부분을 로그인 정보로 바꾸고,
  `apiStore`의 `x-demo-user` 헤더를 뺀다. `/api/community/session`은 로그인 사용자를 돌려주게 그대로 쓸 수 있다.

## 알아 둘 점

- DB의 `reserved`(예약 중)는 화면에 상태가 없어 '거래 중'으로 보인다.
- 글을 지워도 댓글 행은 지우지 않는다 (글이 지워지면 댓글도 화면에서 숨겨짐).
- DB 트리거 `trg_posts_updated_at` 때문에 조회수만 올라가도 `updated_at`이 바뀐다. '수정됨' 표시를 하려면 트리거를 고친다.
- 목록은 화면이 한꺼번에 보여 주므로 50개씩 최대 10쪽(500개)까지 이어 받는다. 글이 많아지면 '더 보기'로 바꾼다.
- 예전 `src/lib/community/server/http.ts`(createCommunityHandler)는 앱에서 쓰지 않는다 (기존 테스트만 사용).
