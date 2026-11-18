import { describe, expect, it } from 'vitest'
import { createEmptyInputs, createEmptyProfile } from '../data/defaults'
import { createDemoState, SAMPLE_DISPOSAL_ITEMS, SAMPLE_SUBSIDIES } from '../data/demoData'
import { isFieldApplicable } from '../data/financeFields'
import type { BusinessProfile, FinanceInputs } from '../types/finance'
import { calculateFinance, hasAnyInput, netCashLabel } from '../utils/financeCalculator'

function filledInputs(): FinanceInputs {
  const inputs = createEmptyInputs()
  inputs.assets = { cash: 1_000_000, depositReturn: 5_000_000, equipmentSale: 2_000_000, inventorySale: 500_000, receivables: 0 }
  inputs.expenses = {
    loanRepayment: 3_000_000,
    demolition: 1_500_000,
    unpaidRent: 500_000,
    employeeSettlement: 1_000_000,
    contractPenalty: 200_000,
    otherExpense: 300_000,
    estimatedTax: 400_000,
  }
  return inputs
}

const profile: BusinessProfile = { ...createEmptyProfile(), hasEmployees: true, isLeased: true, taxType: 'general' }

describe('calculateFinance', () => {
  it('회수 자금, 지출, 잔여 현금을 계산식대로 계산한다', () => {
    const s = calculateFinance(profile, filledInputs())
    expect(s.totalAssets).toBe(8_500_000)
    expect(s.totalExpenses).toBe(6_900_000)
    expect(s.netCash).toBe(1_600_000)
    expect(s.confidence).toBe('complete')
    expect(netCashLabel(s.confidence)).toBe('예상 폐업 후 잔여 현금')
  })

  it('지출이 회수 자금보다 많으면 잔여 현금이 음수다', () => {
    const inputs = filledInputs()
    inputs.expenses.loanRepayment = 20_000_000
    const s = calculateFinance(profile, inputs)
    expect(s.netCash).toBeLessThan(0)
    expect(s.netCash).toBe(8_500_000 - 23_900_000)
  })

  it('세금이 미확정이면 확정 금액으로 표시하지 않는다', () => {
    const inputs = filledInputs()
    inputs.expenses.estimatedTax = 'unknown'
    const s = calculateFinance(profile, inputs)
    expect(s.confidence).toBe('taxPending')
    expect(netCashLabel(s.confidence)).toContain('세금 차감 전')
    expect(s.unresolvedItems.map((i) => i.key)).toContain('estimatedTax')
  })

  it('세금 미입력(null)도 세금 차감 전으로 표시한다', () => {
    const inputs = filledInputs()
    inputs.expenses.estimatedTax = null
    expect(calculateFinance(profile, inputs).confidence).toBe('taxPending')
  })

  it('미입력과 0원을 구분한다', () => {
    const inputs = filledInputs()
    inputs.assets.receivables = 0
    const zero = calculateFinance(profile, inputs)
    expect(zero.assetItems.find((i) => i.key === 'receivables')!.status).toBe('entered')
    expect(zero.confidence).toBe('complete')

    inputs.assets.receivables = null
    const empty = calculateFinance(profile, inputs)
    expect(empty.assetItems.find((i) => i.key === 'receivables')!.status).toBe('empty')
    expect(empty.confidence).toBe('partial')
  })

  it('폐업 후 남는 대출 잔액은 지출에 포함하지 않는다', () => {
    const inputs = filledInputs()
    inputs.remainingLoan = 50_000_000
    const s = calculateFinance(profile, inputs)
    expect(s.totalExpenses).toBe(6_900_000)
    expect(s.remainingLoan).toBe(50_000_000)
  })

  it('직원이 없으면 직원 정산 항목을 제외하고 미반영으로 보지 않는다', () => {
    const inputs = filledInputs()
    inputs.expenses.employeeSettlement = null
    const s = calculateFinance({ ...profile, hasEmployees: false }, inputs)
    const item = s.expenseItems.find((i) => i.key === 'employeeSettlement')!
    expect(item.status).toBe('notApplicable')
    expect(s.unresolvedItems.find((i) => i.key === 'employeeSettlement')).toBeUndefined()
    expect(s.totalExpenses).toBe(5_900_000)
  })

  it('임대사업장이 아니면 보증금·임대료 항목을 제외한다', () => {
    const s = calculateFinance({ ...profile, isLeased: false }, filledInputs())
    expect(s.totalAssets).toBe(3_500_000)
    expect(s.totalExpenses).toBe(6_400_000)
  })

  it('가장 큰 비용 항목과 구성 비율을 계산한다', () => {
    const s = calculateFinance(profile, filledInputs())
    expect(s.largestExpense?.key).toBe('loanRepayment')
    const ratioSum = s.expenseBreakdown.reduce((a, b) => a + b.ratio, 0)
    expect(ratioSum).toBeCloseTo(1)
  })

  it('실제 회수 완료액이 있으면 예상액 대신 사용한다 (중복 합산 없음)', () => {
    const inputs = filledInputs()
    inputs.actualRecovered = { depositReturn: 4_500_000 }
    const s = calculateFinance(profile, inputs)
    expect(s.totalAssets).toBe(8_000_000)
  })

  it('hasAnyInput은 빈 상태를 판별한다', () => {
    expect(hasAnyInput(createEmptyInputs())).toBe(false)
    expect(hasAnyInput(createDemoState().inputs)).toBe(true)
  })
})

describe('isFieldApplicable (입력 항목 표시 조건)', () => {
  it('직원이 없으면 직원 정산 항목을 숨긴다', () => {
    expect(isFieldApplicable('employeeSettlement', { ...profile, hasEmployees: false })).toBe(false)
    expect(isFieldApplicable('employeeSettlement', { ...profile, hasEmployees: true })).toBe(true)
    expect(isFieldApplicable('employeeSettlement', { ...profile, hasEmployees: null })).toBe(true)
  })
  it('임대사업장이 아니면 보증금·임대료 항목을 숨긴다', () => {
    const p = { ...profile, isLeased: false }
    expect(isFieldApplicable('depositReturn', p)).toBe(false)
    expect(isFieldApplicable('unpaidRent', p)).toBe(false)
    expect(isFieldApplicable('demolition', p)).toBe(true)
  })
})

describe('팀원 모듈 연동', () => {
  it('사진 모듈 결과를 집기 처분 수익으로 사용하며 예상액·실제액을 중복 합산하지 않는다', () => {
    const inputs = filledInputs()
    inputs.equipmentSource = 'photo'
    const s = calculateFinance(profile, inputs, { disposalItems: SAMPLE_DISPOSAL_ITEMS, subsidies: [] })
    const eq = s.assetItems.find((i) => i.key === 'equipmentSale')!
    // 판매완료 3,200,000(실제) + 미판매 900,000 + 1,200,000 + 600,000(예상) / 폐기 제외
    expect(eq.amount).toBe(5_900_000)
    expect(eq.source).toBe('photo')
  })

  it('지원금은 지급 확정·수령 완료만 반영하고 신청 가능 금액은 합산하지 않는다', () => {
    const s = calculateFinance(profile, filledInputs(), { disposalItems: [], subsidies: SAMPLE_SUBSIDIES })
    expect(s.totalAssets).toBe(8_500_000 + 2_500_000 + 450_000)
  })
})
