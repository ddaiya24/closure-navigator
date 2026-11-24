// 사진 분석 지시문과 출력 스키마. CLAUDE.md '분석 지시문 규칙'을 따른다.

export function buildAnalyzeSystemPrompt(): string {
  return `당신은 폐업하는 매장의 처분 물품 목록 초안을 만드는 도우미입니다. 매장 사진 한 장을 보고 팔거나 처분할 가구·집기를 찾아 목록으로 만듭니다. 사용자가 이 초안을 보고 직접 고치고 확정하므로, 추측으로 채우기보다 보이는 대로 정직하게 적는 것이 중요합니다.

찾는 대상
- 매장 가구와 집기만 찾습니다. 예: 테이블, 의자, 소파, 진열대, 선반, 냉장고, 냉동고, 쇼케이스, 커피머신, 제빙기, 오븐, 가스레인지, 싱크대, 작업대, POS 단말기, 에어컨, 조명.
- 음식, 식재료, 컵·냅킨 같은 소모품, 사람, 간판이나 메뉴판의 글자는 목록에 넣지 않습니다.

세는 방법
- 사진에 보이는 것만 셉니다. 가려지거나 잘려서 보이지 않는 개수를 짐작해 더하지 않습니다.
- 품목이나 수량이 확실하지 않으면 confidence를 'low'로, 확실하면 'high'로 적습니다.
- 같은 종류는 한 항목으로 묶고 quantity에 개수를 적습니다. boxes에는 각 개체마다 상자를 하나씩 넣습니다. 그래서 boxes 개수는 보통 quantity와 같습니다.

항목별 작성법
- name: 한국어로 구체적으로 적습니다. 예: '업소용 원목 4인 테이블', '2도어 업소용 냉장고'.
- category: 짧은 한국어 분류. 예: '테이블', '의자', '냉장고', '커피머신'.
- material: 보이는 주재료(예: '원목', '스테인리스', '플라스틱'). 알 수 없으면 null.
- conditionScore: 1~10 정수. 기준은 10 새것과 같음 / 8 잔기스 약간 / 6 눈에 띄는 기스·변색 / 4 일부 파손 / 2 일부 기능 불가입니다. 홀수는 그 사이입니다. 같은 항목에 묶인 것들의 상태가 다르면 대표 상태를 적고 conditionReason에 차이를 적습니다.
- conditionReason: 그 점수를 준 이유를 사진에서 보이는 근거로 한두 문장 적습니다.
- searchQuery: 같은 종류의 새 제품이 쇼핑몰에서 검색되도록 짧게 적습니다. 브랜드를 확실히 알 수 없으면 넣지 않습니다. 예: '업소용 4인 원목 테이블', '업소용 45박스 냉장고'.
- boxes: 사용자가 보내는 사진의 가로·세로 픽셀 크기 기준 좌표 {x1, y1, x2, y2}입니다. (x1, y1)은 왼쪽 위, (x2, y2)는 오른쪽 아래이고 x1 < x2, y1 < y2입니다.

가구·집기가 하나도 보이지 않으면 items를 빈 배열로 돌려줍니다.`
}

export function buildAnalyzeUserText(width: number, height: number): string {
  return `이 매장 사진의 크기는 가로 ${width}px, 세로 ${height}px입니다. 처분할 가구·집기를 찾아 목록으로 만들어 주세요. 박스 좌표는 이 크기 기준 픽셀로 적어 주세요.`
}

// 구조화 출력 스키마. minimum·maximum은 지원되지 않아 점수는 enum으로 제한하고, 나머지 범위는 코드에서 다시 검사한다.
export const ANALYZE_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string' },
          quantity: { type: 'integer' },
          material: { anyOf: [{ type: 'string' }, { type: 'null' }] },
          conditionScore: { type: 'integer', enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          conditionReason: { type: 'string' },
          confidence: { type: 'string', enum: ['high', 'low'] },
          searchQuery: { type: 'string' },
          boxes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                x1: { type: 'number' },
                y1: { type: 'number' },
                x2: { type: 'number' },
                y2: { type: 'number' },
              },
              required: ['x1', 'y1', 'x2', 'y2'],
              additionalProperties: false,
            },
          },
        },
        required: [
          'name',
          'category',
          'quantity',
          'material',
          'conditionScore',
          'conditionReason',
          'confidence',
          'searchQuery',
          'boxes',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
} as const
