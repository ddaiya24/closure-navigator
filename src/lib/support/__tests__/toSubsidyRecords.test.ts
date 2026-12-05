import { describe, expect, it } from 'vitest'
import { summarizeSubsidies } from '@/lib/finance'
import { toSubsidyRecords } from '../logic/toSubsidyRecords'

describe('toSubsidyRecords', () => {
  const records = toSubsidyRecords({
    total: 7_000_000,
    items: [
      { programId: 'a', programName: '가 지원', amount: 6_000_000, basis: 'max' },
      { programId: 'b', programName: '나 지원', amount: 1_000_000, basis: 'area' },
    ],
    excludedPrograms: [{ programId: 'c', programName: '다 지원' }],
    unreviewedPrograms: [],
    isMaxBased: true,
  })

  it('금액을 아는 제도만 지급 확정 상태로 넘긴다', () => {
    expect(records).toEqual([
      { programId: 'a', programName: '가 지원', expectedAmount: 6_000_000, status: 'approved', receivedAmount: null },
      { programId: 'b', programName: '나 지원', expectedAmount: 1_000_000, status: 'approved', receivedAmount: null },
    ])
  })

  it('재무 계산에서 지급 확정 금액(남는 돈에 더하는 돈)으로 합산된다', () => {
    expect(summarizeSubsidies(records)).toEqual({ approved: 7_000_000, received: 0, potential: 0 })
  })
})
