import { describe, expect, it } from 'vitest'
import type { ListingItemInput } from '../types'
import { extractNumbers, findUnknownNumbers } from '../listing/numbers'
import { buildSaleDraft, saveSaleDraft } from '../integrations/communityDraft'

const item: ListingItemInput = {
  name: '업소용 원목 4인 테이블',
  category: '테이블',
  quantity: 3,
  material: '원목',
  conditionScore: 8,
  conditionReason: '상판에 잔기스',
  unitPrice: 144_000,
}

describe('extractNumbers', () => {
  it('쉼표를 뺀 숫자 덩어리를 찾는다', () => {
    expect(extractNumbers('1개 144,000원, 3개 432,000원')).toEqual(['1', '144000', '3', '432000'])
  })
})

describe('findUnknownNumbers', () => {
  it('가격·합계·수량·점수·이름 속 숫자는 허용한다', () => {
    const text = '[폐업 정리] 업소용 원목 4인 테이블 3개 144,000원\n1개 144,000원, 전체 432,000원, 상태 8점(10점 만점)'
    expect(findUnknownNumbers(text, item)).toEqual([])
  })

  it('받지 않은 숫자(바꾼 가격 표기, 지어낸 크기)를 찾는다', () => {
    // '4'는 이름 '4인'에 있어 허용된다
    expect(findUnknownNumbers('14만 4천원, 가로 1200mm', item)).toEqual(['14', '1200'])
  })
})

describe('buildSaleDraft', () => {
  it('제목 100자·본문 10,000자로 자르고 이미지는 HTTPS만 최대 6개', () => {
    const draft = buildSaleDraft('가'.repeat(150), 'b'.repeat(12_000), [
      'data:image/jpeg;base64,xx',
      'http://a/1.jpg',
      ...Array.from({ length: 8 }, (_, i) => `https://img.example/${i}.jpg`),
    ])
    expect(draft.version).toBe(1)
    expect(draft.title).toHaveLength(100)
    expect(draft.body).toHaveLength(10_000)
    expect(draft.images).toHaveLength(6)
    expect(draft.images.every((u) => u.startsWith('https://'))).toBe(true)
  })

  it('품목 ID를 draftId로 넘기고, 없으면 draftId 키를 넣지 않는다', () => {
    expect(buildSaleDraft('제목', '본문', [], 'item-1')).toEqual({ version: 1, title: '제목', body: '본문', images: [], draftId: 'item-1' })
    expect(buildSaleDraft('제목', '본문')).not.toHaveProperty('draftId')
  })
})

describe('saveSaleDraft', () => {
  it('커뮤니티 키에 { version, title, body, images } 형식으로 저장한다', () => {
    const map = new Map<string, string>()
    const ok = saveSaleDraft(buildSaleDraft('제목', '본문'), { setItem: (k, v) => void map.set(k, v) })
    expect(ok).toBe(true)
    expect(JSON.parse(map.get('closure-navigator:community-sale-draft:v1')!)).toEqual({
      version: 1,
      title: '제목',
      body: '본문',
      images: [],
    })
  })

  it('저장소가 없으면 false', () => {
    expect(saveSaleDraft(buildSaleDraft('a', 'b'), null)).toBe(false)
  })
})
