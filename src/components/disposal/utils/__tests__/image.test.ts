import { describe, expect, it } from 'vitest'
import { base64ByteLength, fitWithin } from '../image'

describe('fitWithin', () => {
  it('가로가 긴 사진은 가로를 1568px로 줄인다', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1568, height: 1176 })
  })

  it('세로가 긴 사진은 세로를 1568px로 줄인다', () => {
    expect(fitWithin(3024, 4032)).toEqual({ width: 1176, height: 1568 })
  })

  it('작은 사진은 키우지 않는다', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
  })

  it('긴 변이 정확히 1568px이면 그대로 둔다', () => {
    expect(fitWithin(1568, 1000)).toEqual({ width: 1568, height: 1000 })
  })
})

describe('base64ByteLength', () => {
  it('패딩을 빼고 실제 바이트 수를 센다', () => {
    expect(base64ByteLength(btoa('abc'))).toBe(3)
    expect(base64ByteLength(btoa('ab'))).toBe(2)
    expect(base64ByteLength(btoa('a'))).toBe(1)
  })
})
