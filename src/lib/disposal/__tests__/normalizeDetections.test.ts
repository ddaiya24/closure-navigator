import { describe, expect, it } from 'vitest'
import { normalizeBox, normalizeDetections } from '../logic/normalizeDetections'

const base = {
  name: '업소용 원목 4인 테이블',
  category: '테이블',
  quantity: 2,
  material: '원목',
  conditionScore: 8,
  conditionReason: '상판에 잔기스가 약간 있음',
  confidence: 'high',
  searchQuery: '업소용 4인 원목 테이블',
  boxes: [
    { x1: 10, y1: 20, x2: 110, y2: 120 },
    { x1: 200, y1: 20, x2: 300, y2: 120 },
  ],
}

describe('normalizeBox', () => {
  it('사진 밖으로 나간 좌표는 사진 안으로 자른다', () => {
    expect(normalizeBox({ x1: -5, y1: -5, x2: 900, y2: 700 }, 800, 600)).toEqual({ x1: 0, y1: 0, x2: 800, y2: 600 })
  })

  it('뒤집힌 좌표는 순서를 바로잡는다', () => {
    expect(normalizeBox({ x1: 100, y1: 90, x2: 10, y2: 20 }, 800, 600)).toEqual({ x1: 10, y1: 20, x2: 100, y2: 90 })
  })

  it('넓이가 없거나 숫자가 아니면 버린다', () => {
    expect(normalizeBox({ x1: 10, y1: 10, x2: 10, y2: 50 }, 800, 600)).toBeNull()
    expect(normalizeBox({ x1: '1', y1: 0, x2: 5, y2: 5 }, 800, 600)).toBeNull()
  })
})

describe('normalizeDetections', () => {
  it('올바른 품목은 그대로 돌려준다', () => {
    expect(normalizeDetections({ items: [base] }, 800, 600)).toEqual([base])
  })

  it('점수는 1~10 정수로, 수량은 1 이상 정수로 맞춘다', () => {
    const [item] = normalizeDetections(
      { items: [{ ...base, conditionScore: 12.4, quantity: 0, boxes: [] }] },
      800,
      600,
    )
    expect(item.conditionScore).toBe(10)
    expect(item.quantity).toBe(1)
  })

  it('상자 수와 수량이 다르면 낮은 확신으로 표시한다', () => {
    const [item] = normalizeDetections({ items: [{ ...base, quantity: 3 }] }, 800, 600)
    expect(item.confidence).toBe('low')
  })

  it('이름이 없는 품목과 잘못된 입력은 버린다', () => {
    expect(normalizeDetections({ items: [{ ...base, name: '  ' }] }, 800, 600)).toEqual([])
    expect(normalizeDetections(null, 800, 600)).toEqual([])
    expect(normalizeDetections({ items: 'x' }, 800, 600)).toEqual([])
  })

  it('빈 재질은 null, 빈 검색어는 이름으로 채운다', () => {
    const [item] = normalizeDetections({ items: [{ ...base, material: '', searchQuery: '' }] }, 800, 600)
    expect(item.material).toBeNull()
    expect(item.searchQuery).toBe(base.name)
  })
})
