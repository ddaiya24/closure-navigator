import { describe, expect, it } from 'vitest'
import { MOTION, countUpValue, shouldCountUp, staggerDelay } from '../motion'

describe('공통 움직임 값', () => {
  it('순차 등장은 처음 6개만 0.06초 간격, 나머지는 바로', () => {
    expect([0, 1, 5, 6, 10].map((i) => staggerDelay(i))).toEqual([0, 60, 300, 0, 0])
    expect(staggerDelay(2, 100)).toBe(220)
    expect(staggerDelay(7, 100)).toBe(100)
  })

  it('가장 늦은 순차 등장도 1초 안에 끝난다', () => {
    expect(staggerDelay(MOTION.staggerMax - 1) + MOTION.enterMs).toBeLessThanOrEqual(1000)
  })

  it('카운트업: 이전 값에서 새 값으로, 동작 줄이기면 바로 최종 값', () => {
    expect(countUpValue(100, 200, 0)).toBe(100)
    expect(countUpValue(100, 200, MOTION.countUpMs)).toBe(200)
    expect(shouldCountUp(100, 200, false)).toBe(true)
    expect(shouldCountUp(0, 200, true)).toBe(false)
  })
})
