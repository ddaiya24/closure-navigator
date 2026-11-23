import type { AnalyzedItem, Box, Confidence } from '../types'

// 모델 출력(JSON.parse 결과)을 AnalyzedItem[]로 정리한다.
// 스키마로 모양은 보장되지만 숫자 범위(수량, 점수, 좌표)는 보장되지 않아 여기서 맞춘다.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 상자를 사진 안으로 자르고, 좌표 순서를 바로잡는다. 넓이가 없는 상자는 버린다. */
export function normalizeBox(raw: unknown, width: number, height: number): Box | null {
  if (!isRecord(raw)) return null
  const nums = [raw.x1, raw.y1, raw.x2, raw.y2]
  if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  const [ax, ay, bx, by] = nums as number[]
  const x1 = Math.round(clamp(Math.min(ax, bx), 0, width))
  const x2 = Math.round(clamp(Math.max(ax, bx), 0, width))
  const y1 = Math.round(clamp(Math.min(ay, by), 0, height))
  const y2 = Math.round(clamp(Math.max(ay, by), 0, height))
  if (x2 - x1 < 1 || y2 - y1 < 1) return null
  return { x1, y1, x2, y2 }
}

export function normalizeDetections(raw: unknown, width: number, height: number): AnalyzedItem[] {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return []
  const items: AnalyzedItem[] = []
  for (const item of raw.items) {
    if (!isRecord(item)) continue
    const name = text(item.name)
    if (!name) continue
    const boxes = Array.isArray(item.boxes)
      ? item.boxes.map((b) => normalizeBox(b, width, height)).filter((b): b is Box => b !== null)
      : []
    const quantityRaw = typeof item.quantity === 'number' && Number.isFinite(item.quantity) ? item.quantity : 0
    // 수량이 비었거나 0이면 찾은 상자 수, 그것도 없으면 1
    const quantity = Math.max(1, Math.round(quantityRaw) || boxes.length || 1)
    const scoreRaw = typeof item.conditionScore === 'number' && Number.isFinite(item.conditionScore) ? item.conditionScore : 5
    const material = text(item.material)
    const confidence: Confidence = item.confidence === 'high' ? 'high' : 'low'
    items.push({
      name,
      category: text(item.category) || '기타',
      quantity,
      material: material || null,
      conditionScore: clamp(Math.round(scoreRaw), 1, 10),
      conditionReason: text(item.conditionReason),
      // 상자 수와 수량이 다르면 사용자가 확인해야 하므로 낮은 확신으로 표시한다
      confidence: boxes.length > 0 && boxes.length !== quantity ? 'low' : confidence,
      searchQuery: text(item.searchQuery) || name,
      boxes,
    })
  }
  return items
}
