// 품목별 기준 새 제품가(원). 웹 검색 표본이 5개 미만일 때 대신 쓴다.
// 가격은 직접 채운다. null이면 기준가가 없는 것으로 보고 사용자가 가격을 직접 입력한다.
// keywords 중 하나가 품목의 이름이나 분류에 들어 있으면 그 기준가를 쓴다. 위에 있는 항목이 먼저 맞춰진다.

export interface ReferencePrice {
  category: string
  keywords: string[]
  price: number | null
}

export const REFERENCE_PRICES: ReferencePrice[] = [
  // 홀 가구
  { category: '4인 테이블', keywords: ['4인 테이블', '4인테이블'], price: null },
  { category: '2인 테이블', keywords: ['2인 테이블', '2인테이블'], price: null },
  { category: '테이블', keywords: ['테이블', '식탁'], price: null },
  { category: '의자', keywords: ['의자', '체어'], price: null },
  { category: '스툴', keywords: ['스툴'], price: null },
  { category: '소파', keywords: ['소파', '쇼파'], price: null },
  { category: '선반', keywords: ['선반', '랙', '앵글'], price: null },
  { category: '진열대', keywords: ['진열대', '진열장', '매대'], price: null },
  // 냉장·냉동
  { category: '쇼케이스', keywords: ['쇼케이스'], price: null },
  { category: '업소용 냉장고', keywords: ['냉장고'], price: null },
  { category: '업소용 냉동고', keywords: ['냉동고'], price: null },
  { category: '제빙기', keywords: ['제빙기'], price: null },
  // 주방
  { category: '작업대', keywords: ['작업대', '조리대'], price: null },
  { category: '싱크대', keywords: ['싱크대', '씽크대'], price: null },
  { category: '가스레인지', keywords: ['가스레인지', '간택기', '화구'], price: null },
  { category: '인덕션', keywords: ['인덕션'], price: null },
  { category: '오븐', keywords: ['오븐'], price: null },
  { category: '튀김기', keywords: ['튀김기', '프라이어'], price: null },
  { category: '식기세척기', keywords: ['식기세척기'], price: null },
  { category: '전자레인지', keywords: ['전자레인지'], price: null },
  // 카페
  { category: '커피머신', keywords: ['커피머신', '에스프레소'], price: null },
  { category: '그라인더', keywords: ['그라인더'], price: null },
  { category: '블렌더', keywords: ['블렌더', '믹서'], price: null },
  { category: '온수기', keywords: ['온수기'], price: null },
  // 기타
  { category: 'POS 단말기', keywords: ['포스', 'pos', '단말기'], price: null },
  { category: '에어컨', keywords: ['에어컨'], price: null },
  { category: '조명', keywords: ['조명', '펜던트', '스탠드'], price: null },
  { category: 'TV·모니터', keywords: ['tv', '티비', '모니터'], price: null },
]

/** 품목의 이름·분류로 기준가를 찾는다. 가격이 비어 있으면 null */
export function findReferencePrice(name: string, category: string): number | null {
  const text = `${name} ${category}`.toLowerCase()
  const entry = REFERENCE_PRICES.find((ref) => ref.keywords.some((kw) => text.includes(kw.toLowerCase())))
  return entry?.price ?? null
}
