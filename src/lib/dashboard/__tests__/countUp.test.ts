import { describe, expect, it } from 'vitest'
import { countUpValue, easeOutCubic, shouldCountUp, supportTotalCounter } from '../logic/countUp'

describe('감속 곡선', () => {
  it('처음 0, 끝 1, 범위 밖은 잘라 낸다', () => {
    expect(easeOutCubic(0)).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
    expect(easeOutCubic(-1)).toBe(0)
    expect(easeOutCubic(2)).toBe(1)
  })

  it('끝으로 갈수록 느려진다: 앞쪽이 일직선보다 빠르고, 같은 시간 동안 늘어나는 양이 점점 줄어든다', () => {
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5)
    const steps = [0, 0.25, 0.5, 0.75, 1].map(easeOutCubic)
    const gains = steps.slice(1).map((v, i) => v - steps[i])
    for (let i = 1; i < gains.length; i++) expect(gains[i]).toBeLessThan(gains[i - 1])
  })
})

describe('카운트업 값', () => {
  it('시작 전(등장 지연 중)은 시작 값, 끝나면 정확히 목표 값', () => {
    expect(countUpValue(0, 5_800_000, -100, 800)).toBe(0)
    expect(countUpValue(0, 5_800_000, 0, 800)).toBe(0)
    expect(countUpValue(0, 5_800_000, 800, 800)).toBe(5_800_000)
    expect(countUpValue(0, 5_800_000, 1200, 800)).toBe(5_800_000)
  })

  it('중간에는 곡선을 따라 목표 쪽으로', () => {
    // 0.4초(절반) 지점: 1 - 0.5³ = 0.875
    expect(countUpValue(0, 100, 400, 800)).toBeCloseTo(87.5)
  })

  it('이전 값에서 새 값으로 (줄어들 때도)', () => {
    expect(countUpValue(12, 30, 400, 800)).toBeCloseTo(12 + 18 * 0.875)
    expect(countUpValue(30, 12, 400, 800)).toBeCloseTo(30 - 18 * 0.875)
  })

  it('음수 금액도 같은 방식', () => {
    expect(countUpValue(0, -1_200_000, 400, 800)).toBeCloseTo(-1_050_000)
  })
})

describe('움직일지', () => {
  it('0이면 효과 없이 바로 0', () => {
    expect(shouldCountUp(0, 0, false)).toBe(false)
    expect(shouldCountUp(3, 0, false)).toBe(false)
  })

  it('같은 값이면 그대로, 움직임 줄이기면 바로 최종 값', () => {
    expect(shouldCountUp(12, 12, false)).toBe(false)
    expect(shouldCountUp(0, 12, true)).toBe(false)
  })

  it('그 밖에는 움직인다', () => {
    expect(shouldCountUp(0, 12, false)).toBe(true)
    expect(shouldCountUp(12, 30, false)).toBe(true)
  })
})

describe('지원금 합계 세는 단위', () => {
  it('만 원으로 나누어떨어지면 만 원 단위로 센다', () => {
    const c = supportTotalCounter(7_000_000, true)
    expect(c.count).toBe(700)
    expect(c.format(350)).toBe('최대 350만 원')
    expect(c.format(700)).toBe('최대 700만 원')
  })

  it('아니면 원 단위', () => {
    const c = supportTotalCounter(1_234_567, false)
    expect(c.count).toBe(1_234_567)
    expect(c.format(1_234_567)).toBe('약 1,234,567원')
  })
})
