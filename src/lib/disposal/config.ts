// 사진 기능 설정값

// 중고 추천가 = 평균가 × RATE × (BASE + PER_POINT × 상태 점수)
export const RATE = 0.8
export const BASE = 0.5
export const PER_POINT = 0.05
export const DAILY_ANALYSIS_LIMIT = 20

export const ANALYZE_MODEL = 'claude-opus-5-5'
/** Vercel 함수 요청 본문 한도 4.5MB */
export const MAX_REQUEST_BYTES = 4.5 * 1024 * 1024
/** 사진 한 변의 상한(px). 브라우저에서 1568px로 줄여 보내므로 이보다 크면 잘못된 요청이다. */
export const MAX_IMAGE_EDGE = 4096
