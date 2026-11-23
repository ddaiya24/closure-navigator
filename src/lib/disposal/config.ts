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

/** 상태 점수 기준 (CLAUDE.md 분석 지시문 규칙). 홀수는 중간 */
export const CONDITION_LABELS: Record<number, string> = {
  10: '새것과 같음',
  9: '거의 새것',
  8: '잔기스 약간',
  7: '사용감 조금',
  6: '눈에 띄는 기스·변색',
  5: '사용감 많음',
  4: '일부 파손',
  3: '파손 여러 곳',
  2: '일부 기능 불가',
  1: '대부분 기능 불가',
}
