import type { AnalyzedItem, Box, DetectedItem } from '../types'

// 분석 결과 목록을 편집하는 순수 함수. 모두 새 배열을 돌려준다.

export const MIN_SCORE = 1
export const MAX_SCORE = 10

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.round(value)))
}

/** 한 사진의 분석 결과에 id·photoIndex를 붙여 목록 끝에 더한다. 같은 사진의 기존 항목은 바꾼다(다시 분석). */
export function appendAnalyzed(
  list: DetectedItem[],
  photoIndex: number,
  items: AnalyzedItem[],
  createId: () => string,
): DetectedItem[] {
  const kept = list.filter((item) => item.photoIndex !== photoIndex)
  return [...kept, ...items.map((item) => ({ ...item, id: createId(), photoIndex }))]
}

export type ItemPatch = Partial<Pick<DetectedItem, 'name' | 'quantity' | 'conditionScore' | 'confidence'>>

export function updateItem(list: DetectedItem[], id: string, patch: ItemPatch): DetectedItem[] {
  return list.map((item) => {
    if (item.id !== id) return item
    const next = { ...item, ...patch }
    if (patch.quantity !== undefined) next.quantity = clampInt(patch.quantity, 1, 9999)
    if (patch.conditionScore !== undefined) next.conditionScore = clampInt(patch.conditionScore, MIN_SCORE, MAX_SCORE)
    return next
  })
}

export function removeItem(list: DetectedItem[], id: string): DetectedItem[] {
  return list.filter((item) => item.id !== id)
}

/** 사용자가 직접 더하는 항목. 박스가 없고, 사용자가 만든 것이므로 확인 필요 표시는 하지 않는다. */
export function createManualItem(id: string, photoIndex: number): DetectedItem {
  return {
    id,
    photoIndex,
    name: '',
    category: '기타',
    quantity: 1,
    material: null,
    conditionScore: 6,
    conditionReason: '사용자가 직접 추가',
    confidence: 'high',
    searchQuery: '',
    boxes: [],
  }
}

/** 박스가 어느 사진의 것인지 */
export function boxPhotoIndex(item: DetectedItem, box: Box): number {
  return box.photoIndex ?? item.photoIndex
}

/**
 * 같은 물건이 여러 사진에 찍혀 두 항목이 된 경우 하나로 합친다.
 * 첫 번째 항목 자리에 남기고 이름·분류·검색어는 첫 번째 것을 쓴다. 수량은 사용자가 정한다.
 * 상태 점수는 둘 중 낮은 쪽(보수적으로), 박스는 둘 다 사진 번호를 붙여 유지한다.
 */
export function mergeItems(list: DetectedItem[], firstId: string, secondId: string, quantity: number): DetectedItem[] {
  const first = list.find((item) => item.id === firstId)
  const second = list.find((item) => item.id === secondId)
  if (!first || !second || first.id === second.id) return list

  const tag = (item: DetectedItem) => item.boxes.map((box) => ({ ...box, photoIndex: boxPhotoIndex(item, box) }))
  const reasons = [first.conditionReason, second.conditionReason].filter(Boolean)
  const merged: DetectedItem = {
    ...first,
    quantity: clampInt(quantity, 1, 9999),
    material: first.material ?? second.material,
    conditionScore: Math.min(first.conditionScore, second.conditionScore),
    conditionReason: [...new Set(reasons)].join(' / '),
    // 사용자가 수량을 정해 합쳤으므로 확인된 항목으로 본다
    confidence: 'high',
    boxes: [...tag(first), ...tag(second)],
  }
  return list.filter((item) => item.id !== secondId).map((item) => (item.id === firstId ? merged : item))
}

export interface ConfirmProblem {
  itemId: string | null
  message: string
}

/** '목록 확정' 전에 고쳐야 할 것. 빈 배열이면 확정할 수 있다. */
export function findConfirmProblems(list: DetectedItem[]): ConfirmProblem[] {
  if (list.length === 0) return [{ itemId: null, message: '품목이 하나도 없어요. 항목을 추가하거나 사진을 다시 분석해 주세요.' }]
  const problems: ConfirmProblem[] = []
  for (const item of list) {
    if (!item.name.trim()) problems.push({ itemId: item.id, message: '이름이 빈 품목이 있어요. 이름을 적거나 삭제해 주세요.' })
    if (item.confidence === 'low') {
      problems.push({ itemId: item.id, message: `'${item.name || '이름 없음'}'은 확인이 필요해요. 수량·이름을 확인하고 '확인' 버튼을 눌러 주세요.` })
    }
  }
  return problems
}

/** 확정 시 정리: 이름 공백 제거, 검색어가 비었으면 이름으로 채운다. */
export function finalizeItems(list: DetectedItem[]): DetectedItem[] {
  return list.map((item) => {
    const name = item.name.trim()
    return { ...item, name, searchQuery: item.searchQuery.trim() || name }
  })
}
