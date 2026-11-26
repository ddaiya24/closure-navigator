/**
 * 차트 색 규칙 (2026-11-26 unslop): 기본·핵심 값은 brand, 비교 대상은 brandSoft·muted(중립), loss(빨강)는 음수·부족일 때만.
 * 차트 등 JS에서 직접 색상값이 필요한 곳에 쓰는 토큰.
 * src/app/globals.css(공통 색)·financeTokens.css(재무 전용 색)와 값을 맞춰 유지한다.
 */
export const colors = {
  brand: '#1d6b52',
  brandSoft: '#b0d1c0',
  gain: '#1f8a57',
  loss: '#c8402e',
  caution: '#b9821a',
  muted: '#6f7671',
  line: '#e3e3dd',
} as const

/** 지출 구성 차트용 팔레트 (항목 순서대로 사용) */
// 첫 항목만 포인트 색, 나머지는 서로 구별되는 차분한 색 (무지개처럼 튀지 않게 채도를 낮춤)
export const expensePalette = [
  '#1d6b52',
  '#b9705a',
  '#b9921f',
  '#5f7f9a',
  '#8a7a9c',
  '#6f9a86',
  '#a7867a',
  '#9a9d98',
] as const
