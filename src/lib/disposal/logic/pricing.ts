import {
  BASE,
  FEW_SAMPLES,
  MIN_TRIM_SAMPLES,
  PER_POINT,
  RATE,
  REFERENCE_PREFERRED_MAX,
  TOP_SAMPLES,
  TRIM_RATIO,
} from '../config'
import type { PriceEstimate, PriceSample } from '../types'

// 중고 추천가 계산. AI를 쓰지 않는 순수 함수다.

// 같은 종류 본품이 아닐 가능성이 큰 표본(부속품·부품·세트·묶음)을 거르는 단어.
// 검색어 자체에 들어 있는 단어(예: '테이블 의자 세트')는 거르지 않는다.
const EXCLUDE_WORDS = ['부품', '부속', '세트', '묶음', '교체용', '호환', '커버', '케이스', '필터', '리필', '스티커', '시트지', '다리만', '상판만', '중고', '렌탈', '대여']
// '1200x600' 같은 크기 표기는 묶음이 아니므로 x 숫자는 보지 않는다
const BUNDLE_PATTERN = /(\d+\s*(개입|개\s*묶음|팩|ea|EA|세트))|(\d+\s*\+\s*\d+)/

export function isOtherProduct(title: string, searchQuery: string): boolean {
  const query = searchQuery.toLowerCase()
  const t = title.toLowerCase()
  if (EXCLUDE_WORDS.some((word) => t.includes(word) && !query.includes(word))) return true
  return BUNDLE_PATTERN.test(title) && !BUNDLE_PATTERN.test(searchQuery)
}

/** popularity가 큰 순서, popularity가 없는 표본은 뒤로(원래 순서 유지) */
export function pickPopular(samples: PriceSample[], limit = TOP_SAMPLES): PriceSample[] {
  return samples
    .map((sample, index) => ({ sample, index }))
    .sort((a, b) => {
      const pa = a.sample.popularity
      const pb = b.sample.popularity
      if (pa === null && pb === null) return a.index - b.index
      if (pa === null) return 1
      if (pb === null) return -1
      return pb - pa || a.index - b.index
    })
    .slice(0, limit)
    .map(({ sample }) => sample)
}

/**
 * 가격 상·하위를 빼고 평균. 5개 이상이면 위아래 최소 1개씩, 10개 이상이면 10%씩 뺀다.
 * 4개 이하면 빼지 않는다.
 */
export function trimmedMean(prices: number[]): number | null {
  if (prices.length === 0) return null
  const sorted = [...prices].sort((a, b) => a - b)
  const cut = sorted.length >= MIN_TRIM_SAMPLES ? Math.max(1, Math.floor(sorted.length * TRIM_RATIO)) : 0
  const kept = sorted.slice(cut, sorted.length - cut)
  return kept.reduce((sum, p) => sum + p, 0) / kept.length
}

export function conditionFactor(conditionScore: number): number {
  return BASE + PER_POINT * conditionScore
}

/** 기준가 × RATE × 상태 계수, 1,000원 단위 반올림 */
export function recommendPrice(basePrice: number, conditionScore: number): number {
  return Math.round((basePrice * RATE * conditionFactor(conditionScore)) / 1000) * 1000
}

const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`

function factorText(conditionScore: number): string {
  return `× ${Math.round(RATE * 100)}% × 상태 ${conditionScore}점(${Number(conditionFactor(conditionScore).toFixed(2))})`
}

export interface EstimateInput {
  samples: PriceSample[]
  searchQuery: string
  conditionScore: number
  /** data/referencePrices의 기준가. 없으면 null */
  referencePrice: number | null
}

export function estimatePrice({ samples, searchQuery, conditionScore, referencePrice }: EstimateInput): PriceEstimate {
  const valid = samples.filter((s) => s.price > 0 && !isOtherProduct(s.title, searchQuery))

  const hasReference = referencePrice !== null && referencePrice > 0

  // 표본이 1~2개이고 기준가가 있으면 기준가를 쓴다. 찾은 표본은 참고로 함께 보여 준다.
  if (hasReference && valid.length > 0 && valid.length <= REFERENCE_PREFERRED_MAX) {
    const used = pickPopular(valid)
    const found = trimmedMean(used.map((s) => s.price)) as number
    return {
      source: 'reference',
      averagePrice: referencePrice,
      sampleCount: used.length,
      samples: used,
      recommendedPrice: recommendPrice(referencePrice, conditionScore),
      basis: `찾은 상품이 ${used.length}개뿐이라 기준가 ${won(referencePrice)} 사용 ${factorText(conditionScore)} · 찾은 상품 ${used.length === 1 ? '가격' : '평균'} ${won(found)}은 참고만 해 주세요`,
    }
  }

  // 그 밖에는 찾은 표본이 1개라도 있으면 그 평균으로 추천가를 낸다.
  if (valid.length > 0) {
    const used = pickPopular(valid)
    const average = trimmedMean(used.map((s) => s.price))
    if (average !== null) {
      const few = used.length < FEW_SAMPLES ? ' · 표본이 적어 참고용이에요' : ''
      return {
        source: 'web',
        averagePrice: Math.round(average),
        sampleCount: used.length,
        samples: used,
        recommendedPrice: recommendPrice(average, conditionScore),
        basis: `인기 상품 ${used.length}개 평균 ${won(average)} ${factorText(conditionScore)}${few}`,
      }
    }
  }

  if (hasReference) {
    return {
      source: 'reference',
      averagePrice: referencePrice,
      sampleCount: valid.length,
      samples: valid,
      recommendedPrice: recommendPrice(referencePrice, conditionScore),
      basis: `검색 결과가 없어 기준가 ${won(referencePrice)} 사용 ${factorText(conditionScore)}`,
    }
  }

  return {
    source: 'manual',
    averagePrice: null,
    sampleCount: valid.length,
    samples: valid,
    recommendedPrice: null,
    basis: '비슷한 새 제품 가격을 찾지 못했어요. 가격을 직접 입력해 주세요.',
  }
}
