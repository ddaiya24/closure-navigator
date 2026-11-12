import type { AfterPlan, BusinessType, Industry, TaxType } from './types'

/** 화면 표시용 한국어 라벨 */

export const INDUSTRY_LABELS: Record<Industry, string> = {
  restaurant: '식당·카페',
  beauty: '미용실',
  retail: '소매점',
  online: '온라인판매',
  other: '기타',
}

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  individual: '개인',
  corporation: '법인',
}

export const TAX_TYPE_LABELS: Record<TaxType, string> = {
  general: '일반과세자',
  simplified: '간이과세자',
  exempt: '면세사업자',
}

export const AFTER_PLAN_LABELS: Record<AfterPlan, string> = {
  reemployment: '재취업',
  restartup: '재창업',
  undecided: '미정',
}

/** 선택 목록용 업종 순서 */
export const INDUSTRIES = Object.keys(INDUSTRY_LABELS) as Industry[]
