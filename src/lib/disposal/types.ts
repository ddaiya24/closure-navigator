// 사진 기능 데이터 형식. CLAUDE.md '데이터 형식'과 같게 유지한다.

/** 보낸(축소된) 사진 기준 픽셀 좌표 */
export interface Box {
  x1: number
  y1: number
  x2: number
  y2: number
  /** 합친 품목에서 다른 사진의 박스일 때 그 사진 번호. 없으면 품목의 photoIndex 사진이다. (CLAUDE.md 형식에 추가한 선택 필드) */
  photoIndex?: number
}

export type Confidence = 'high' | 'low'

export interface DetectedItem {
  id: string // 클라이언트에서 부여
  photoIndex: number // 몇 번째 사진에서 찾았는지
  name: string // '업소용 원목 4인 테이블'
  category: string // '테이블'
  quantity: number
  material: string | null
  conditionScore: number // 1~10 정수
  conditionReason: string
  confidence: Confidence
  searchQuery: string // 가격 검색어
  boxes: Box[]
}

/** analyze API가 돌려주는 품목. id·photoIndex는 클라이언트에서 붙인다. */
export type AnalyzedItem = Omit<DetectedItem, 'id' | 'photoIndex'>

export interface PriceSample {
  title: string
  price: number
  url: string
  /** 검색 결과에 보이는 리뷰 수 또는 구매 수, 없으면 null */
  popularity: number | null
}

export interface PriceEstimate {
  source: 'web' | 'reference' | 'manual'
  averagePrice: number | null
  sampleCount: number
  samples: PriceSample[] // 화면에 출처 링크로 보여 준다
  recommendedPrice: number | null
  basis: string // '유사 상품 7개 평균 200,000원 × 80% × 상태 8점(0.9)'
}

// ── /api/disposal/analyze ──
export interface AnalyzeRequest {
  /** 'data:' 접두사 없는 JPEG base64 */
  image: string
  mediaType: 'image/jpeg'
  width: number
  height: number
}

export type AnalyzeResponse = { ok: true; items: AnalyzedItem[] } | { ok: false; error: string }

// ── /api/disposal/price ──
export interface PriceRequest {
  searchQuery: string
}

export type PriceResponse = { ok: true; samples: PriceSample[] } | { ok: false; error: string }

// ── /api/disposal/listing ──
/** 판매글을 만들 확정 품목. unitPrice는 사용자가 확정한 1개 가격(원) */
export interface ListingItemInput {
  name: string
  category: string
  quantity: number
  material: string | null
  conditionScore: number
  conditionReason: string
  unitPrice: number
}

export interface ListingRequest {
  item: ListingItemInput
}

export type ListingResponse = { ok: true; title: string; body: string } | { ok: false; error: string }

// ── 커뮤니티 판매 게시판 연동 (커뮤니티 모듈의 saveSaleDraft 입력과 같은 형식) ──
export interface SaleDraft {
  version: 1
  title: string // 100자 이하
  body: string // 10,000자 이하
  images: string[] // HTTPS 사진 URL 최대 6개, base64 불가. 사진 저장소가 없어 지금은 []
}
