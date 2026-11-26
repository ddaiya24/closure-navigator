import { boxPhotoIndex, type Box, type DetectedItem } from '@/lib/disposal'

export interface PercentRect {
  left: string
  top: string
  width: string
  height: string
}

/**
 * 축소 사진 기준 픽셀 박스를 % 위치로 바꾼다.
 * 사진을 가로 100%, 세로 자동(비율 유지)으로 그리면 화면 크기와 관계없이 박스가 제자리에 놓인다.
 */
export function toPercentRect(box: Box, width: number, height: number): PercentRect {
  const pct = (value: number, total: number) => `${((value / total) * 100).toFixed(3)}%`
  return {
    left: pct(box.x1, width),
    top: pct(box.y1, height),
    width: pct(box.x2 - box.x1, width),
    height: pct(box.y2 - box.y1, height),
  }
}

// 품목 순서대로 박스 색을 돌려 쓴다. 흰 배경·사진 위에서 잘 보이는 색
export const BOX_COLORS = ['#1d6b52', '#9a4f3a', '#5f7f3a', '#2f6f73', '#8a5a00', '#4f5652', '#7a4a6b', '#165540'] // Stitch 박스 색 (2026-11-25)

export function boxColor(index: number): string {
  return BOX_COLORS[index % BOX_COLORS.length]
}

export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

/**
 * 품목 대표 사진에 쓸 박스들. 박스가 가장 많은 사진을 고른다(같으면 품목의 사진).
 * 박스가 없으면(직접 추가한 품목) null
 */
export function pickCropBoxes(item: DetectedItem): { photoIndex: number; boxes: Box[] } | null {
  if (item.boxes.length === 0) return null
  const groups = new Map<number, Box[]>()
  for (const box of item.boxes) {
    const index = boxPhotoIndex(item, box)
    groups.set(index, [...(groups.get(index) ?? []), box])
  }
  let best = item.photoIndex
  let bestCount = groups.get(best)?.length ?? 0
  for (const [index, boxes] of groups) {
    if (boxes.length > bestCount) {
      best = index
      bestCount = boxes.length
    }
  }
  return { photoIndex: best, boxes: groups.get(best) ?? [] }
}

/** 박스들을 모두 담는 영역에 가로·세로 margin(기본 10%)씩 여백을 더하고 사진 안으로 자른다 */
export function cropRect(boxes: Box[], width: number, height: number, margin = 0.1): CropRect | null {
  if (boxes.length === 0) return null
  const x1 = Math.min(...boxes.map((b) => b.x1))
  const y1 = Math.min(...boxes.map((b) => b.y1))
  const x2 = Math.max(...boxes.map((b) => b.x2))
  const y2 = Math.max(...boxes.map((b) => b.y2))
  const padX = (x2 - x1) * margin
  const padY = (y2 - y1) * margin
  const left = Math.max(0, Math.floor(x1 - padX))
  const top = Math.max(0, Math.floor(y1 - padY))
  const right = Math.min(width, Math.ceil(x2 + padX))
  const bottom = Math.min(height, Math.ceil(y2 + padY))
  if (right - left < 1 || bottom - top < 1) return null
  return { x: left, y: top, width: right - left, height: bottom - top }
}
