import { describe, expect, it } from 'vitest'
import { isActiveNav, NAV_ITEMS } from '../navigation'
import { ROUTES } from '../routes'

describe('공통 메뉴', () => {
  it('지금 있는 기능 페이지로 간다 (주소는 ROUTES 그대로)', () => {
    expect(NAV_ITEMS.map((i) => i.href)).toEqual([
      ROUTES.roadmap,
      ROUTES.supportMatching,
      ROUTES.simulator,
      ROUTES.disposal,
      ROUTES.calendar,
      ROUTES.community,
    ])
    expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/roadmap', '/support', '/finance', '/disposal', '/calendar', '/community'])
  })

  it('현재 페이지와 그 아래 주소만 활성으로 본다', () => {
    expect(isActiveNav('/finance', '/finance')).toBe(true)
    expect(isActiveNav('/finance/loan', '/finance')).toBe(true)
    expect(isActiveNav('/financex', '/finance')).toBe(false)
    expect(isActiveNav('/roadmap', '/finance')).toBe(false)
    expect(isActiveNav('/', '/')).toBe(true)
    expect(isActiveNav('/roadmap', '/')).toBe(false)
  })
})
