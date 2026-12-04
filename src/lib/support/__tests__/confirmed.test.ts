import { describe, expect, it } from 'vitest'
import type { ProgramMatch } from '../data/types'
import { applyConfirmed, originalMatch } from '../logic/confirmed'
import type { MatchGroups } from '../logic/match'

const m = (programId: string, verdict: ProgramMatch['verdict']): ProgramMatch => ({
  programId,
  verdict,
  ruleResults: [],
  missingFields: [],
})

const groups: MatchGroups = {
  eligible: [m('a', 'eligible')],
  check: [m('b', 'check'), m('c', 'check')],
  ineligible: [m('d', 'ineligible')],
}

describe('applyConfirmed', () => {
  it('확정한 확인 필요 제도를 받을 수 있음 뒤로 옮긴다', () => {
    const result = applyConfirmed(groups, ['c'])
    expect(result.eligible.map((x) => x.programId)).toEqual(['a', 'c'])
    expect(result.eligible[1]).toMatchObject({ verdict: 'eligible', confirmedByUser: true })
    expect(result.check.map((x) => x.programId)).toEqual(['b'])
  })
  it('해당 없음·받을 수 있음 제도는 확정 목록에 있어도 바꾸지 않는다', () => {
    expect(applyConfirmed(groups, ['a', 'd'])).toBe(groups)
  })
  it('확정한 제도가 없으면 그대로', () => {
    expect(applyConfirmed(groups, [])).toBe(groups)
  })
})

describe('originalMatch', () => {
  it('확정한 판정은 원래 확인 필요로 되돌린다', () => {
    const confirmed = applyConfirmed(groups, ['b']).eligible[1]
    expect(originalMatch(confirmed)).toEqual(m('b', 'check'))
  })
  it('확정하지 않은 판정은 그대로', () => {
    const match = m('a', 'eligible')
    expect(originalMatch(match)).toBe(match)
  })
})
