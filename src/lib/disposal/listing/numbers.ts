import type { ListingItemInput } from '../types'

// 판매글에 받은 값에 없는 숫자(지어낸 가격·크기 등)가 들어갔는지 검사한다.

/** 글 속 숫자 덩어리. '144,000'은 '144000'으로 본다 */
export function extractNumbers(text: string): string[] {
  return (text.match(/\d[\d,]*/g) ?? []).map((n) => n.replace(/,/g, '')).filter((n) => n.length > 0)
}

/** 판매글에 써도 되는 숫자: 가격, 합계, 수량, 상태 점수와 10점 만점, '1개' 표기, 그리고 품목 정보 글자 속 숫자(예: '4인', '45박스') */
export function allowedNumbers(item: ListingItemInput): Set<string> {
  const allowed = new Set<string>([
    String(item.unitPrice),
    String(item.unitPrice * item.quantity),
    String(item.quantity),
    String(item.conditionScore),
    '10',
    '1', // '1개 가격' 같은 단위 표기
  ])
  for (const text of [item.name, item.category, item.material ?? '', item.conditionReason]) {
    for (const n of extractNumbers(text)) allowed.add(n)
  }
  return allowed
}

export function findUnknownNumbers(text: string, item: ListingItemInput): string[] {
  const allowed = allowedNumbers(item)
  return [...new Set(extractNumbers(text).filter((n) => !allowed.has(n)))]
}
