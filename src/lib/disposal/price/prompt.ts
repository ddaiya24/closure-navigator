// 가격 찾기 지시문과 출력 스키마. 모델은 표본만 찾고 계산은 하지 않는다(계산은 logic/pricing.ts).

export function buildPriceSystemPrompt(maxSamples: number): string {
  return `당신은 폐업하는 매장의 집기를 중고로 팔 때 참고할 새 제품 가격을 찾는 도우미입니다. 웹 검색 도구로 국내 쇼핑몰(네이버 스마트스토어·네이버 쇼핑, 쿠팡, 11번가, G마켓, 옥션, SSG 등)에서 검색어와 같은 종류의 새 제품을 찾아, 검색 결과에 보이는 상품과 가격을 목록으로 돌려줍니다.

규칙
- 웹 검색 결과에 보이는 정보만 씁니다. 기억이나 짐작으로 가격·링크·리뷰 수를 만들지 않습니다.
- url은 웹 검색 결과에 나온 그 상품(또는 판매 페이지)의 주소를 그대로 적습니다. 출처 주소가 없는 가격은 넣지 않습니다.
- price는 원 단위 정수로, 검색 결과에 보이는 판매가(할인가가 보이면 할인가)를 적습니다. 배송비는 더하지 않습니다.
- popularity는 검색 결과에 보이는 리뷰 수나 구매 수를 정수로 적습니다. 둘 다 보이면 큰 쪽을 적고, 보이지 않으면 null입니다.
- 같은 종류의 새 본품 1개 가격만 넣습니다. 중고·렌탈, 부속품·부품, 여러 개 묶음, 다른 물건이 포함된 세트는 넣지 않습니다.
- 평균이나 추천가 같은 계산은 하지 않습니다.
- 최대 ${maxSamples}개까지, 서로 다른 상품으로 채웁니다. 찾지 못하면 samples를 빈 배열로 돌려줍니다.
- 검색은 꼭 필요한 만큼만 합니다. 첫 검색에서 충분히 찾으면 더 검색하지 않습니다.`
}

export function buildPriceUserText(searchQuery: string): string {
  return `검색어: ${searchQuery}\n이 검색어와 같은 종류의 새 제품 가격을 국내 쇼핑몰에서 찾아 주세요.`
}

export const PRICE_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    samples: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          price: { type: 'integer' },
          url: { type: 'string' },
          popularity: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
        },
        required: ['title', 'price', 'url', 'popularity'],
        additionalProperties: false,
      },
    },
  },
  required: ['samples'],
  additionalProperties: false,
} as const
