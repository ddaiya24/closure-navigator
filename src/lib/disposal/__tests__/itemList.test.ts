import { describe, expect, it } from 'vitest'
import type { AnalyzedItem, DetectedItem } from '../types'
import {
  appendAnalyzed,
  createManualItem,
  findConfirmProblems,
  finalizeItems,
  mergeItems,
  removeItem,
  updateItem,
} from '../logic/itemList'

const analyzed: AnalyzedItem = {
  name: '원목 테이블',
  category: '테이블',
  quantity: 2,
  material: '원목',
  conditionScore: 8,
  conditionReason: '잔기스',
  confidence: 'high',
  searchQuery: '업소용 원목 테이블',
  boxes: [{ x1: 0, y1: 0, x2: 10, y2: 10 }],
}

function idGen() {
  let n = 0
  return () => `id${++n}`
}

function item(over: Partial<DetectedItem>): DetectedItem {
  return { ...analyzed, id: 'x', photoIndex: 0, ...over }
}

describe('appendAnalyzed', () => {
  it('id와 photoIndex를 붙여 더한다', () => {
    const list = appendAnalyzed([], 1, [analyzed], idGen())
    expect(list).toEqual([{ ...analyzed, id: 'id1', photoIndex: 1 }])
  })

  it('같은 사진을 다시 분석하면 그 사진의 기존 항목을 바꾼다', () => {
    const before = [item({ id: 'a', photoIndex: 0 }), item({ id: 'b', photoIndex: 1 })]
    const list = appendAnalyzed(before, 1, [analyzed, analyzed], idGen())
    expect(list.map((i) => i.id)).toEqual(['a', 'id1', 'id2'])
  })
})

describe('updateItem', () => {
  it('수량은 1 이상, 점수는 1~10으로 맞춘다', () => {
    const list = [item({ id: 'a' })]
    expect(updateItem(list, 'a', { quantity: 0 })[0].quantity).toBe(1)
    expect(updateItem(list, 'a', { conditionScore: 15 })[0].conditionScore).toBe(10)
    expect(updateItem(list, 'a', { name: '의자' })[0].name).toBe('의자')
  })
})

describe('removeItem', () => {
  it('해당 항목만 지운다', () => {
    expect(removeItem([item({ id: 'a' }), item({ id: 'b' })], 'a').map((i) => i.id)).toEqual(['b'])
  })
})

describe('mergeItems', () => {
  const a = item({ id: 'a', photoIndex: 0, conditionScore: 8, confidence: 'low' })
  const b = item({ id: 'b', photoIndex: 1, conditionScore: 6, material: null, conditionReason: '변색' })
  const c = item({ id: 'c', photoIndex: 1 })

  it('첫 번째 자리에 합치고 수량은 사용자가 정한 값을 쓴다', () => {
    const list = mergeItems([a, c, b], 'a', 'b', 3)
    expect(list.map((i) => i.id)).toEqual(['a', 'c'])
    expect(list[0].quantity).toBe(3)
    expect(list[0].confidence).toBe('high')
  })

  it('점수는 낮은 쪽, 박스는 사진 번호를 붙여 모두 유지한다', () => {
    const [merged] = mergeItems([a, b], 'a', 'b', 2)
    expect(merged.conditionScore).toBe(6)
    expect(merged.conditionReason).toBe('잔기스 / 변색')
    expect(merged.boxes.map((box) => box.photoIndex)).toEqual([0, 1])
  })

  it('같은 항목이거나 없는 id면 그대로 둔다', () => {
    const list = [a, b]
    expect(mergeItems(list, 'a', 'a', 2)).toBe(list)
    expect(mergeItems(list, 'a', 'zz', 2)).toBe(list)
  })
})

describe('findConfirmProblems', () => {
  it('빈 목록, 빈 이름, 확인 필요 항목을 알려 준다', () => {
    expect(findConfirmProblems([])).toHaveLength(1)
    const problems = findConfirmProblems([item({ id: 'a', name: ' ' }), item({ id: 'b', confidence: 'low' })])
    expect(problems.map((p) => p.itemId)).toEqual(['a', 'b'])
  })

  it('문제가 없으면 빈 배열', () => {
    expect(findConfirmProblems([item({ id: 'a' })])).toEqual([])
  })
})

describe('createManualItem·finalizeItems', () => {
  it('직접 추가한 항목은 확정 시 이름이 검색어가 된다', () => {
    const manual = { ...createManualItem('m', 0), name: ' 제빙기 ' }
    expect(finalizeItems([manual])[0]).toMatchObject({ name: '제빙기', searchQuery: '제빙기', boxes: [] })
  })
})
