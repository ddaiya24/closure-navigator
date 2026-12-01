import { describe, expect, it } from 'vitest'
import {
  cardAngle,
  cardOpacity,
  counterRotation,
  easeOut,
  frontIndex,
  MIN_OPACITY,
  normalizeAngle,
  snapTheta,
  thetaForIndex,
} from '../carousel'

const STEP = 90
const N = 4

describe('각도 정리', () => {
  it('-180 초과 180 이하로', () => {
    expect([0, 90, 180, 270, 360, -90, -270, 450].map(normalizeAngle)).toEqual([0, 90, 180, -90, 0, -90, 90, 90])
  })

  it('카드 위치각: 정면 0, 오른쪽 +, 뒤 180', () => {
    expect([0, 1, 2, 3].map((i) => cardAngle(i, 0, STEP))).toEqual([0, 90, 180, -90])
    expect([0, 1, 2, 3].map((i) => cardAngle(i, -90, STEP))).toEqual([-90, 0, 90, 180])
  })
})

describe('정면 카드', () => {
  it('theta가 -90°마다 다음 카드', () => {
    expect([0, -90, -180, -270, -360, 90].map((t) => frontIndex(t, N, STEP))).toEqual([0, 1, 2, 3, 0, 3])
  })

  it('가장 가까운 카드 (반 칸 기준)', () => {
    expect(frontIndex(-44, N, STEP)).toBe(0)
    expect(frontIndex(-46, N, STEP)).toBe(1)
  })
})

describe('흐림과 돌아보기', () => {
  it('정면 1, 옆 0.675, 뒤 0.35', () => {
    expect(cardOpacity(0)).toBe(1)
    expect(cardOpacity(90)).toBeCloseTo(0.675)
    expect(cardOpacity(-180)).toBeCloseTo(MIN_OPACITY)
  })

  it('옆 카드는 위치각의 절반만큼 정면 쪽으로 돌아본다', () => {
    expect(counterRotation(90)).toBe(-45)
    expect(counterRotation(-90)).toBe(45)
    expect(counterRotation(0)).toBeCloseTo(0)
  })
})

describe('점을 눌렀을 때: 짧은 쪽으로', () => {
  it('지금 theta에서 가장 가까운 자리', () => {
    expect(thetaForIndex(1, 0, STEP)).toBe(-90)
    expect(thetaForIndex(3, 0, STEP)).toBe(-270 + 360) // 왼쪽으로 한 칸 (= 90)
    expect(thetaForIndex(0, -350, STEP)).toBe(-360)
  })
})

describe('손을 뗐을 때 멈출 자리', () => {
  it('천천히 놓으면 가장 가까운 카드', () => {
    expect(snapTheta(-30, 0, STEP)).toBeCloseTo(0)
    expect(snapTheta(-60, 0.1, STEP)).toBe(-90)
  })

  it('빠르게 넘기면 그 방향으로 한 칸 더', () => {
    expect(snapTheta(-20, -0.5, STEP)).toBe(-90)
    expect(snapTheta(20, 0.5, STEP)).toBe(90)
  })

  it('이미 반 칸 넘게 넘어갔으면 그 자리 (두 칸 건너뛰지 않음)', () => {
    expect(snapTheta(-60, -0.5, STEP)).toBe(-90)
  })
})

describe('감속 곡선', () => {
  it('0 → 1, 앞쪽이 빠르다', () => {
    expect(easeOut(0)).toBe(0)
    expect(easeOut(1)).toBe(1)
    expect(easeOut(0.5)).toBeGreaterThan(0.5)
  })
})
