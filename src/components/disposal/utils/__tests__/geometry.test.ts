import { describe, expect, it } from 'vitest'
import { cropRect, pickCropBoxes, toPercentRect } from '../geometry'

describe('toPercentRect', () => {
  it('픽셀 박스를 사진 크기 대비 %로 바꾼다', () => {
    expect(toPercentRect({ x1: 392, y1: 294, x2: 784, y2: 588 }, 1568, 1176)).toEqual({
      left: '25.000%',
      top: '25.000%',
      width: '25.000%',
      height: '25.000%',
    })
  })
})

describe('cropRect', () => {
  it('박스에 가로·세로 10%씩 여백을 더한다', () => {
    expect(cropRect([{ x1: 100, y1: 100, x2: 300, y2: 200 }], 1000, 1000)).toEqual({ x: 80, y: 90, width: 240, height: 120 })
  })

  it('여러 박스는 모두 담는 영역으로, 사진 밖은 잘라낸다', () => {
    expect(
      cropRect(
        [
          { x1: 0, y1: 10, x2: 50, y2: 60 },
          { x1: 900, y1: 500, x2: 1000, y2: 600 },
        ],
        1000,
        600,
      ),
    ).toEqual({ x: 0, y: 0, width: 1000, height: 600 })
  })

  it('박스가 없으면 null', () => {
    expect(cropRect([], 100, 100)).toBeNull()
  })
})

describe('pickCropBoxes', () => {
  const base = {
    id: 'a',
    name: '의자',
    category: '의자',
    quantity: 3,
    material: null,
    conditionScore: 8,
    conditionReason: '',
    confidence: 'high' as const,
    searchQuery: '의자',
  }

  it('박스가 가장 많은 사진을 고른다', () => {
    const item = {
      ...base,
      photoIndex: 0,
      boxes: [
        { x1: 0, y1: 0, x2: 1, y2: 1 },
        { x1: 0, y1: 0, x2: 2, y2: 2, photoIndex: 1 },
        { x1: 0, y1: 0, x2: 3, y2: 3, photoIndex: 1 },
      ],
    }
    const picked = pickCropBoxes(item)
    expect(picked?.photoIndex).toBe(1)
    expect(picked?.boxes).toHaveLength(2)
  })

  it('박스가 없으면 null', () => {
    expect(pickCropBoxes({ ...base, photoIndex: 0, boxes: [] })).toBeNull()
  })
})
