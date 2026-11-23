import type { Box } from '@/lib/disposal'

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
export const BOX_COLORS = ['#e05a47', '#2c4a80', '#17845a', '#d99a1b', '#8b5cf6', '#0891b2', '#db2777', '#65a30d']

export function boxColor(index: number): string {
  return BOX_COLORS[index % BOX_COLORS.length]
}
