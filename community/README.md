# 폐업 내비게이터 커뮤니티

> **2026-11-25 메인 앱으로 옮김:** 커뮤니티 코드는 이제 저장소 루트의 `src/` 아래에 있고, 메인 앱(`npm run dev` → http://localhost:3000/community)에서 실행한다. 이 폴더에서 따로 실행하던 설정은 지웠다. 아래 내용 중 경로·실행 방법은 옮기기 전 기준이다. 자세한 내용은 루트 `SHARED_CHANGES.md` 참고.

Next.js 16.4.6 App Router, React 19.3.1, TypeScript 7.0.2. 캘린더와 분리된 모듈이며 공통 설정·캘린더·로드맵·사진 코드는 수정하지 않습니다.

## 실행

```sh
cd community
npm ci
npm run dev -- -p 3003
# http://localhost:3003/community
npm run typecheck
npm test
npm run build
PLAYWRIGHT_CHANNEL=chrome npm run test:browser
```

현재 공통 로그인과 DB가 없어 **브라우저 전용 로컬 체험**을 제공합니다. 상단 '체험 상태'에서 방문자/A/B를 선택합니다. 이 기능은 실제 로그인이 아니며 같은 브라우저 저장소의 데이터만 보여줍니다. 체험 계정 변경으로 작성자 UI와 권한 차이를 확인할 수 있습니다. 다른 사용자·기기와 글이 공유되지 않습니다. 민감한 개인정보를 입력하지 않는 테스트 용도로 사용하세요.

## 화면 및 기능

- `/community`: 전체·판매·구매·Q&A·자유게시판, 제목/본문 키워드 검색
- `/community/new`: 글쓰기, 사진 판매글 초안 불러오기
- `/community/[id]`: 상세, 댓글(Q&A에서는 답변), 작성자 수정·삭제·거래 마감
- `/community/[id]/edit`: 작성자 편집
- 판매·구매 글만 거래 중/마감 표시. 마감 후 글과 댓글은 계속 볼 수 있습니다.
- 작성자가 바뀌지 않도록 생성/수정 입력의 author/userId/id/status 같은 필드를 무시합니다.
- 삭제 시 댓글도 삭제합니다. 제목 100자, 본문 10,000자, 댓글 2,000자, HTTPS 사진 최대 6개.
- CSS Modules로 스타일 격리. 녹색/흰색 패널은 기존 캘린더/로드맵 디자인을 참고했습니다.

## 파일 구조

`src/components/community/`: 목록, 편집, 상세, 공통 화면, 체험 상태 훅.
`src/lib/community/`: 타입, CRUD/권한 서비스, 로컬 저장소, 사진 초안 계약.
`src/lib/community/server/http.ts`: 공통 세션/DB를 주입받는 서버 HTTP 처리기.
`src/app/community/`: 팀 앱에 추가할 라우트.
`src/app/api/community/[...path]/route.ts`: 미연결 시 503으로 차단하는 서버 진입점.

## 실제 인증·DB 연결 (팀 작업 필요)

UI의 체험 사용자 선택은 보안 경계가 아닙니다. 실제 사용자끼리 이용하려면 아래 작업이 필요합니다.

1. 팀 서버 세션을 검증하는 `ServerBindings.getUser(request)`를 구현합니다. 브라우저가 보낸 authorId/체험 ID를 인증으로 사용하지 않습니다.
2. `Repository.read/transaction`을 서버 DB로 구현합니다. transaction은 DB 트랜잭션으로 수행하고 개인정보 접근과 목록 조회 범위를 적절히 제한하세요.
3. API route의 `createCommunityHandler(null)`에 실제 서버 어댑터를 주입합니다. 서버 핸들러는 요청마다 인증된 사용자로 작성자 권한을 검사합니다. 미인증은 401, 타인 수정/삭제/마감은 403, 없는 글은 404입니다. 현재 API는 모든 요청에 503을 반환하므로 서버에 가짜 계정 데이터를 저장하지 않습니다.
4. UI의 `previewCommunity` 호출과 체험 선택기를 공통 로그인 훅/HTTP 클라이언트로 교체합니다. 쿠키 인증을 쓰면 CSRF/Origin 검사 정책도 공통 백엔드에 맞추세요.
5. 사진 업로드 스토리지·안정적인 HTTPS URL·사용자별 업로드 권한, 운영 시 페이지네이션/요청 제한/신고 정책을 연결합니다. DB 비밀값은 서버 환경변수로만 사용합니다.

추천 DB: posts(id, author_id FK, category, title, body, status nullable, created_at, updated_at), post_images(post_id FK, url, position), comments(id, post_id FK ON DELETE CASCADE, author_id FK, body, created_at). author.name은 실제 사용자 프로필에서 조회하고 author_id 소유권을 서버에서 검사합니다. 세션/DB 미완성 상태에서 로컬 테스트의 권한 검사를 운영 인증으로 간주하면 안 됩니다.

API 계약: GET/POST `/api/community/posts`, GET/PATCH/DELETE `/api/community/posts/:id`, POST `/api/community/posts/:id/comments` (`{body}`), POST `/api/community/posts/:id/close`. 생성/수정 body는 `{category,title,body,images}`입니다. 수정 중 카테고리는 바꾸지 않습니다. 작성자 필드는 서버가 결정합니다.

## 사진 모듈 연결 (사진 팀원 코드 수정 없음)

```ts
import { saveSaleDraft } from '@/lib/community/local'
// client component, 사용자가 사진 초안을 커뮤니티로 보내기로 했을 때
saveSaleDraft({
  version: 1,
  title: '업소용 냉장고 판매',
  body: '사진 기능에서 생성한 상태 설명',
  images: ['https://팀스토리지/공개또는서명된사진주소.jpg'],
})
router.push('/community/new?draft=photo')
```

같은 origin의 클라이언트에서 사용합니다. 사진팀은 제목·본문·HTTPS 사진 URL 배열만 전달하면 됩니다. 초안을 여는 것만으로 게시글이 생성되지 않습니다. 사용자 확인 후 등록을 눌러야 생성되고, 성공 시 임시 초안 키를 지웁니다. 취소/저장 실패는 초안을 유지합니다. 게시 시 중복 자동 호출이나 사진팀 글 생성은 없습니다. 사진팀에서 서버 API나 props로 전달하고 싶다면 동일한 SaleDraft 형식을 유지하며 별도의 transport를 연결하세요. 현재 파일·base64 업로드는 제공하지 않습니다.

저장 키: `closure-navigator:community-preview:v1`, `closure-navigator:community-sale-draft:v1`. 체험 계정은 탭 sessionStorage에 저장합니다. 기존 캘린더/진단/로드맵 키는 사용하지 않습니다. 같은 탭의 쓰기는 순서대로 처리하고 다른 탭 저장 변경은 재조회합니다. 서로 다른 탭에서 동시에 쓰는 경우 마지막 저장이 우선하는 로컬 방식의 한계가 있어 운영 DB로 교체해야 합니다. 손상된 저장소를 자동으로 덮어쓰지 않습니다.

## 팀 앱 통합 파일 매핑

- `community/src/app/community/` → 팀 `src/app/community/`
- `community/src/components/community/` → 팀 `src/components/community/`
- `community/src/lib/community/` → 팀 `src/lib/community/`
- `community/src/app/api/community/` → 팀 `src/app/api/community/` (실제 인증·DB 연결 후 사용)

독립 실행용 root layout/page, package/lock, Next/TS 설정은 팀 루트에 덮어쓰지 않습니다. 공통 메뉴는 팀 담당자가 `/community` 링크를 추가하고, 공용 `src/lib/shared/routes.ts`에 community 주소를 추가하면 됩니다. 이번 작업에서는 공통 메뉴와 통합 대시보드를 수정하지 않았습니다.

## 검토 버그 3건 수정 (2026-11-23)

- 사진 미리보기와 실제 등록 사진은 현재 사진 주소 입력값에서 함께 계산합니다. 주소 변경·삭제와 기존 글 수정에서도 동일하게 동작합니다. 유효하지 않은 URL은 미리보기에 사용하지 않으며 등록 유효성 검사에서 거절합니다.
- 게시글 저장 성공을 완료 기준으로 처리합니다. 초안 삭제 실패는 저장 실패로 안내하지 않고 상세 화면으로 이동합니다. 제출 중/완료 후 재제출을 막으며 replace 이동으로 뒤로가기 재등록도 방지합니다. 게시글 저장 자체가 실패하면 제목·본문·사진·초안을 보존하고 재시도할 수 있습니다.
- 저장소를 읽을 때 게시글/댓글 필드·중복 ID·연결되지 않은 댓글을 검사하고 정상 항목만 표시합니다. 건너뛴 개수를 화면에 안내하며 읽기는 localStorage를 쓰거나 초기화하지 않습니다. 정상 항목의 후속 저장에서도 건너뛴 원본 레코드와 기타 메타데이터를 보존합니다. 명시적으로 항목을 삭제할 때는 같은 ID의 중복 원본도 제거하여 다시 나타나지 않게 합니다. JSON 전체가 파싱 불가능하거나 컬렉션 구조 자체가 잘못되면 원본을 유지한 채 읽기 오류를 안내합니다.
