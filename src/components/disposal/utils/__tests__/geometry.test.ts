import { describe, expect, it } from 'vitest'
import { toPercentRect } from '../geometry'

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
