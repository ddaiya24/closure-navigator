/**
 * 차트 등 JS에서 직접 색상값이 필요한 곳에 쓰는 토큰.
 * financeTokens.css 와 값을 맞춰 유지한다.
 */
export const colors = {
  brand: '#2c4a80',
  brandSoft: '#b3c8ea',
  gain: '#1f9d68',
  loss: '#e05a47',
  caution: '#d99a1b',
  muted: '#8a93a6',
  line: '#e6e8ec',
} as const

/** 지출 구성 차트용 팔레트 (항목 순서대로 사용) */
export const expensePalette = [
  '#2c4a80',
  '#e05a47',
  '#d99a1b',
  '#1f9d68',
  '#7a5ea8',
  '#3a9bb5',
  '#b0607e',
  '#8a93a6',
] as const
