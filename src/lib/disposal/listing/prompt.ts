import type { ListingItemInput } from '../types'

// 판매글 지시문과 출력 스키마. 가격과 숫자는 받은 값만 쓴다.

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

export function buildListingSystemPrompt(titleMax: number): string {
  return `당신은 폐업하는 가게 사장님을 대신해 중고 거래 게시판에 올릴 판매글 초안을 쓰는 도우미입니다. 사장님이 확정한 품목 정보로 제목과 본문을 씁니다. 사장님이 읽고 고쳐서 올리므로, 꾸밈보다 정확하고 믿음이 가는 글이 중요합니다.

반드시 지킬 것
- 가격과 숫자는 받은 값만 씁니다. 가격은 받은 표기 그대로(예: '144,000원') 적고, '14만 4천원'처럼 바꿔 쓰지 않습니다. 크기·연식·구입가·브랜드·모델명처럼 받지 않은 정보는 지어내지 않습니다.
- 상태는 받은 상태 점수와 설명대로 솔직하게 적습니다. 흠이 있으면 숨기지 않습니다.
- 가게를 폐업하게 되어 정리하는 물건이라는 사정을 한두 문장으로 담담하게 적습니다. 지나치게 감성적으로 쓰지 않습니다.
- 직거래 안내를 넣습니다: 직접 보고 가져가는 직거래이며, 장소와 시간은 채팅으로 정한다는 내용. 주소·전화번호·계좌 같은 연락처는 쓰지 않습니다(받지 않았습니다).
- 수량이 2개 이상이면 수량과 1개 가격, 전체 가격을 함께 적습니다.

형식
- 제목: ${titleMax}자 이내 한 줄. 품목 이름과 가격이 들어가게 짧게 씁니다. 예: '[폐업 정리] 업소용 원목 4인 테이블 144,000원'
- 본문: 한국어 존댓말, 5~10줄. 짧은 문단과 줄바꿈을 쓰고, 마크다운 기호(#, **, 표)는 쓰지 않습니다. 이모지는 쓰지 않습니다.`
}

export function buildListingUserText(item: ListingItemInput, retryNote?: string): string {
  const lines = [
    `품목 이름: ${item.name}`,
    `분류: ${item.category}`,
    `수량: ${item.quantity}개`,
    `재질: ${item.material ?? '알 수 없음'}`,
    `상태 점수: ${item.conditionScore}점 (10점 만점, 10 새것과 같음 / 8 잔기스 약간 / 6 눈에 띄는 기스·변색 / 4 일부 파손 / 2 일부 기능 불가)`,
    `상태 설명: ${item.conditionReason || '없음'}`,
    `가격(1개): ${won(item.unitPrice)}`,
  ]
  if (item.quantity > 1) lines.push(`전체 가격(${item.quantity}개): ${won(item.unitPrice * item.quantity)}`)
  const base = `다음 품목의 판매글 제목과 본문을 써 주세요.\n\n${lines.join('\n')}`
  return retryNote ? `${base}\n\n${retryNote}` : base
}

export const LISTING_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    body: { type: 'string' },
  },
  required: ['title', 'body'],
  additionalProperties: false,
} as const
