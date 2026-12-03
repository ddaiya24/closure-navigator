# 처분 물품 정리 (사진)

매장 사진으로 처분할 가구·집기 목록을 만들고, 중고 가격을 정해 판매글까지 쓰는 기능이다. 주소는 `/disposal` (`ROUTES.disposal`).

- 매장 사진 2~4장을 올리면 Claude가 품목·수량·재질·상태 점수·위치(박스)를 찾는다. 사진은 브라우저에서 줄여(긴 변 1568px, JPEG 0.85) 1장씩 보낸다.
- 사진 위 박스와 목록을 보며 이름·수량·상태를 고치고, 여러 사진에 겹친 품목을 합친 뒤 **목록을 확정**한다.
- 같은 종류 새 제품 가격을 웹 검색으로 찾아 코드(순수 함수)로 중고 추천가를 계산한다. 사용자가 **가격을 확정**한다.
- 품목별 판매글 초안(제목·본문)과 대표 사진을 만들고, 복사·사진 저장·커뮤니티 판매 게시판으로 보내기를 할 수 있다.
- 품목별 판매 상태(처분 대기·게시·예약·판매 완료·폐기)와 실제 판매액을 적으면 재무·세금 시뮬레이터가 가져다 쓴다.
- 작업 내용은 브라우저에 자동 저장되어 새로고침해도 이어서 한다. 브라우저별로 하루 20장까지 분석할 수 있다.

AI는 초안만 만든다. 최종 목록·상태 점수·가격은 사용자가 확정한다.

## 폴더 구조

재무·로드맵과 같은 규칙: 화면은 `src/components/disposal`, React에 의존하지 않는 로직은 `src/lib/disposal`.
같은 영역 안에서는 상대 경로, 다른 영역은 `@/` 별칭으로 import 한다.

```
src/app/disposal/page.tsx             /disposal (서버 컴포넌트 → DisposalPage를 그리기만 한다)
src/app/api/disposal/
├── analyze/route.ts                  POST 사진 1장 → claude-opus-5-5 → 품목 목록 (구조화 출력)
├── price/route.ts                    POST 검색어 → claude-sonnet-5-5 + 웹 검색 → 새 제품 가격 표본 (계산 없음)
└── listing/route.ts                  POST 확정 품목 → claude-opus-5-5 → 판매글 제목·본문 (받은 숫자만 쓰는지 검사)

src/components/disposal/              화면 ('use client')
├── index.ts                          화면 공개 API — DisposalPage, useDisposalItems + '@/lib/disposal' 전체
├── DisposalPage.tsx                  화면 조립, 저장·불러오기, 하루 분석 횟수, 전체 삭제
├── PhotoUploader.tsx                 사진 고르기·미리보기
├── PhotoBoxViewer.tsx                사진 위 품목 박스
├── ItemList.tsx                      목록 편집·합치기·확정
├── PricingPanel.tsx                  추천가·근거·출처, 가격 확정
├── ListingPanel.tsx                  판매글·대표 사진·복사·사진 저장·커뮤니티 보내기·판매 상태
├── hooks/                            usePhotos, useAnalysis, useItemList, usePricing, useListings, useHydrated, useDisposalItems
└── utils/                            image(축소·자르기), geometry(박스 % 변환·자르기 영역), share(복사·사진 저장), session(저장 형식 변환), id

src/lib/disposal/                     React에 의존하지 않는 로직
├── index.ts                          공개 API
├── types.ts, config.ts               데이터 형식, 설정값(RATE·BASE·PER_POINT·DAILY_ANALYSIS_LIMIT 등)
├── analyze/, price/, listing/        각 API의 지시문·출력 스키마·결과 정리
├── logic/                            순수 함수 — normalizeDetections, itemList(편집·합치기·확정 검사), pricing(중고가), toDisposalItems(재무 연동)
├── data/referencePrices.ts           품목별 기준 새 제품가 (가격은 직접 채운다)
├── store/disposalStore.ts            localStorage 저장소 (작업 상태, 가격 검색 캐시, 하루 분석 횟수, 변경 구독)
├── integrations/                     finance.ts(getDisposalItems), communityDraft.ts(커뮤니티 판매글 초안 저장)
└── __tests__/                        Vitest
```

## 다른 기능에서 처분 물품 쓰기

다른 기능은 **`@/components/disposal`(화면·훅 포함) 또는 `@/lib/disposal`(로직만)** 으로만 사진 기능을 쓴다.
그 안쪽 파일은 직접 import 하지 않는다. 여기 없는 것은 내부 구현이라 예고 없이 바뀔 수 있다.

```tsx
import { DisposalPage, useDisposalItems, type DisposalItem } from '@/components/disposal'
import { getDisposalItems, subscribeDisposal, toDisposalItems } from '@/lib/disposal'
```

| 내보내는 것 | 용도 |
|---|---|
| `DisposalPage` | 처분 물품 정리 화면 (`@/components/disposal`에만 있음) |
| `useDisposalItems()` | 처분 물품 목록 React 훅. 저장이 바뀌면 다시 그린다 (`@/components/disposal`에만 있음) |
| `getDisposalItems()` | 처분 물품 목록을 한 번 읽는다. 브라우저에서만 호출 (서버에서는 빈 배열) |
| `subscribeDisposal(listener)` | 저장이 바뀌면 `listener`를 부른다(같은 탭·다른 탭). 구독 해제 함수를 돌려준다 |
| `toDisposalItems(session)` | 저장 형식(`DisposalSession`)을 `DisposalItem[]`로 바꾸는 순수 함수 |
| `DisposalItem`, `SaleStatus`, `SaleRecord` | 재무 연동 타입 |
| `DetectedItem`, `Box`, `PriceSample`, `PriceEstimate` | 사진 기능 데이터 형식 (CLAUDE.md '데이터 형식') |

### 재무·세금 시뮬레이터에 넘기기 (`DisposalItem[]`)

재무 모듈의 `DisposalItem`(`src/lib/finance/types/integrations.ts`)과 같은 모양이다.

```ts
{
  itemId: string
  itemName: string
  estimatedPrice: number            // 원. 확정 단가 × 수량
  actualSalePrice: number | null    // 원. 판매 완료일 때만 값이 있다(수량 전체 합계)
  status: 'pending' | 'listed' | 'reserved' | 'sold' | 'discarded'
}
```

- **목록과 가격을 모두 확정한 품목만** 들어간다. 확정 전이거나 작업이 없으면 빈 배열이다.
- `status`는 판매글 화면의 '판매 상태'다(처분 대기 `pending`·게시 `listed`·예약 `reserved`·판매 완료 `sold`·폐기 `discarded`).
  '커뮤니티에 올리기'를 누르면 처분 대기였던 품목이 게시로 바뀐다.
- 판매 완료로 바꾸면 실제 판매액 칸이 확정 가격 합계로 채워지고, 사용자가 고칠 수 있다.

팀 앱에서 재무 화면에 넘길 때는 `'use client'` 래퍼에서 훅을 쓴다. `src/app/.../page.tsx`는 서버 컴포넌트라 localStorage를 읽을 수 없다.

```tsx
// src/app/finance/FinanceClient.tsx (재무 브랜치의 /finance 페이지 옆)
'use client'
import { FinancePage } from '@/components/finance'
import { useDisposalItems } from '@/components/disposal'

export function FinanceClient() {
  const disposalItems = useDisposalItems() // 첫 화면에서는 [], 브라우저에서 읽은 뒤 채워진다
  return <FinancePage disposalItems={disposalItems} />
}
```

- 훅 없이 쓸 때는 `useEffect` 안에서 `getDisposalItems()`를 부르고, `subscribeDisposal`로 바뀔 때마다 다시 읽는다.
- 이 브랜치에는 재무 모듈이 없어 `DisposalItem` 타입을 `src/lib/disposal/types.ts`에 같은 모양으로 두었다.
  통합할 때 재무 모듈의 타입을 import 하도록 바꾼다(주석에 출처를 적어 두었다).

### 커뮤니티 판매 게시판으로 보내기

판매글 화면의 '커뮤니티에 올리기'는 커뮤니티 모듈의 `saveSaleDraft` 형식대로 초안을 저장하고 `/community/new?draft=photo`로 이동한다.

```ts
// localStorage 'closure-navigator:community-sale-draft:v1'
{ version: 1, title: string /* ≤ 100자 */, body: string /* ≤ 10,000자 */, images: [], draftId: string /* 품목 ID */ }
```

- `draftId`(2026-12-03 추가): 품목 ID. 커뮤니티가 DB 모드이면 등록한 글에 `source 'disposal'`, `disposal_draft_id`로 저장된다.
  DB 모드의 본문 제한은 5,000자라 그보다 긴 판매글은 커뮤니티 등록 때 줄여 달라는 안내가 나온다.

- 사진 저장소가 없어 `images`는 빈 배열이다(HTTPS URL만 받으므로 base64 사진은 보내지 않는다). 사진은 '사진 저장'으로 휴대폰에 저장해 게시판에서 첨부한다.
- 이 브랜치에는 커뮤니티 모듈이 없어 같은 키·형식으로 저장하는 `saveSaleDraft`를 `src/lib/disposal/integrations/communityDraft.ts`에 두었다.
  통합할 때 커뮤니티 모듈의 `saveSaleDraft`로 바꾼다. 그전까지 이동한 주소는 404다.

### 로드맵에서 들어오기

로드맵의 '재고와 집기 처분' 단계가 `ROUTES.disposal`(`/disposal`)로 연결한다. 주소만 맞으면 되고 따로 넘기는 값은 없다.

## 저장 (localStorage)

키는 팀 규칙대로 `closure-navigator:disposal:v1` 하나이고, 그 안에 세 가지를 둔다.

| 항목 | 내용 |
|---|---|
| `session` | 사진·분석 상태·품목·목록 확정 여부·단계·확정 가격·판매글·직접 넣은 대표 사진·판매 상태 (`DisposalSession`) |
| `priceCache` | 검색어별 가격 표본. 같은 검색어는 다시 검색하지 않는다(비용 절약). '다시 검색'으로 새로 찾는다 |
| `usage` | 오늘 날짜와 분석한 사진 수 (하루 20장 제한) |

- 바뀔 때마다 0.6초 모았다가 저장한다.
- 사진(base64)은 커서 localStorage 한도(약 5MB)를 넘을 수 있다. 저장 문자열이 400만 자를 넘거나 브라우저가 거절하면
  **사진과 직접 넣은 대표 사진만 빼고** 저장하고 화면에 안내한다. 새로고침 뒤에는 사진 자리에 안내가 나오고 박스·목록·가격·판매글은 그대로다.
- '전체 삭제'는 작업 상태와 가격 캐시를 지운다. 하루 분석 횟수는 지우지 않는다(제한을 지키기 위해).
- 하루 분석 제한은 브라우저 저장값으로 센다. 분석에 성공한 사진만 센다. 서버에서 막는 것이 아니므로 비용 제한이 꼭 필요하면 서버 쪽 제한을 따로 둔다.

### 서버 렌더링 주의

서버에는 localStorage가 없다. `DisposalPage`는 `useHydrated()`가 true가 되기 전(브라우저가 화면을 이어받기 전)에는 '불러오는 중'만 그리고,
그 뒤에 저장값을 초기값으로 읽어 화면을 그린다. 저장값을 읽는 함수(`getDisposalItems`, `loadSession` 등)는 이벤트 처리나 `useEffect` 안에서만 부른다.

## AI 호출과 보안

- API 키는 Route Handler에서 `process.env.ANTHROPIC_API_KEY`로만 읽는다. `.env.example`을 `.env.local`로 복사해 키를 넣는다. `.env.local`은 커밋하지 않는다.
- 브라우저는 Anthropic API를 직접 부르지 않고 항상 `/api/disposal/*`를 거친다.
- 가격 계산은 AI가 아니라 `src/lib/disposal/logic/pricing.ts`의 순수 함수로 한다. 규칙은 CLAUDE.md '중고가 계산'.
- 가격 표본은 실제 웹 검색 결과에 나온 URL만 인정한다. 판매글은 받은 숫자만 썼는지 서버에서 검사한다.

## 실행과 확인

```sh
npm run dev        # 개발 서버 (http://localhost:3000/disposal)
npm test           # 테스트
npm run typecheck  # 타입 검사
npm run build      # 타입 검사 + 프로덕션 빌드
npm run lint       # 린트
```

휴대폰으로 개발 서버를 열 때(같은 와이파이의 `http://<PC IP>:3000/disposal`)는 `next.config.ts`에 `allowedDevOrigins: ['<PC IP>']`가 있어야 화면이 동작한다.
`next.config.ts`는 팀 공통 설정이라 커밋하지 않고 로컬에서만 넣는다.
