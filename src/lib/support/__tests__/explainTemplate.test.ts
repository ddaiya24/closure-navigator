import { describe, expect, it } from 'vitest'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { EligibilityRule, RuleResult, SupportProgram } from '../data/types'
import { evaluateRule } from '../logic/evaluate'
import {
  describeCondition,
  explainMatch,
  explainRuleResult,
  explainUnmapped,
  explainVerdict,
} from '../logic/explainTemplate'
import { matchProgram, PROGRAM_REGION_RULE_ID } from '../logic/match'

const TODAY = '2026-11-18'
const diagnosis = (patch: Partial<Diagnosis> = {}): Diagnosis => ({ ...createMockDiagnosis(TODAY), ...patch })

describe('describeCondition', () => {
  it('조건 비교 방식마다 읽기 쉬운 문구', () => {
    const rule = (r: Omit<EligibilityRule, 'id' | 'label'>) => ({ id: 'x', label: '-', ...r }) as EligibilityRule
    expect(describeCondition(rule({ field: 'operatingYears', op: 'gte', value: 1 }))).toBe('1년 이상')
    expect(describeCondition(rule({ field: 'employeeCount', op: 'lte', value: 4 }))).toBe('4명 이하')
    expect(describeCondition(rule({ field: 'annualSales', op: 'lte', value: 300_000_000 }))).toBe('3억 원 이하')
    expect(describeCondition(rule({ field: 'industry', op: 'neq', value: 'online' }))).toBe('온라인판매 아님')
    expect(describeCondition(rule({ field: 'region', op: 'in', value: ['서울특별시', '경기도'] }))).toBe('서울특별시·경기도 중 하나')
    expect(describeCondition(rule({ field: 'enrolledPrograms.yellowUmbrella', op: 'eq', value: true }))).toBe('가입')
    expect(describeCondition(rule({ field: 'closureStatus', op: 'eq', value: 'closed' }))).toBe('폐업 완료')
  })
})

describe('explainRuleResult', () => {
  const years: EligibilityRule = { id: 'op', field: 'operatingYears', op: 'gte', value: 1, label: '운영 기간 1년 이상' }

  it('만족: ✔ 이름 값 (조건: …)', () => {
    const result = evaluateRule(years, diagnosis({ openingDate: '2023-05-01' }), {}, TODAY)
    expect(explainRuleResult(result, years)).toBe('✔ 사업 운영 기간 3년 (조건: 1년 이상)')
  })

  it('불만족: ✘ 이름 값 (조건: …)', () => {
    const rule: EligibilityRule = { id: 'yu', field: 'enrolledPrograms.yellowUmbrella', op: 'eq', value: true, label: '노란우산 가입' }
    const result = evaluateRule(rule, diagnosis({ enrollmentAnswers: { yellowUmbrella: 'no' } }))
    expect(explainRuleResult(result, rule)).toBe('✘ 노란우산공제 미가입 (조건: 가입)')
  })

  it("모름: '모름'으로 답할 수 있는 항목은 그렇게 안내하고, 받침에 맞게 을/를을 붙인다", () => {
    const insurance: EligibilityRule = {
      id: 'sei',
      field: 'enrolledPrograms.selfEmployedInsurance',
      op: 'eq',
      value: true,
      label: '고용보험 가입',
    }
    const unknown = evaluateRule(insurance, diagnosis({ enrollmentAnswers: {} }))
    expect(explainRuleResult(unknown, insurance)).toBe("? 자영업자 고용보험 가입 여부를 입력하지 않았거나 '모름'으로 답했어요")

    const sales: EligibilityRule = { id: 's', field: 'annualSales', op: 'lte', value: 1, label: '-' }
    expect(explainRuleResult(evaluateRule(sales, diagnosis()), sales)).toBe('? 연 매출을 입력하지 않았어요')
  })

  it('폐업 후 충족: ⏳ 폐업하면 만족해요', () => {
    const rule: EligibilityRule = { id: 'c', field: 'closureStatus', op: 'eq', value: 'closed', label: '폐업 완료' }
    const result = evaluateRule(rule, diagnosis({ closureStatus: 'decided' }))
    expect(explainRuleResult(result, rule)).toBe('⏳ 폐업하면 만족해요: 폐업 진행 상태 폐업 예정 (조건: 폐업 완료)')
  })

  it('원래 조건이 없는 결과(지역 공고)는 결과의 label을 조건으로 쓴다', () => {
    const result: RuleResult = { ruleId: PROGRAM_REGION_RULE_ID, label: '서울특별시 소재 사업장', status: 'fail', userValue: '부산광역시' }
    expect(explainRuleResult(result)).toBe('✘ 서울특별시 소재 사업장 부산광역시 (조건: 서울특별시 소재 사업장)')
    expect(explainRuleResult({ ...result, status: 'unknown', userValue: null })).toBe('? 서울특별시 소재 사업장을 입력하지 않았어요')
  })
})

describe('explainUnmapped / explainVerdict / explainMatch', () => {
  it('직접 확인할 조건 문장', () => {
    expect(explainUnmapped('국세 체납이 없을 것')).toBe('! 국세 체납이 없을 것 (직접 확인하세요)')
  })

  it('판정 한 줄 요약', () => {
    const yellow = SUPPORT_PROGRAMS.find((p) => p.id === 'yellow-umbrella-closure')!
    expect(explainVerdict(matchProgram(yellow, diagnosis({ enrollmentAnswers: { yellowUmbrella: 'no' } }), {}, TODAY), yellow)).toBe(
      '맞지 않는 조건이 1개 있어요.',
    )
    expect(explainVerdict(matchProgram(yellow, diagnosis(), {}, TODAY), yellow)).toBe(
      `직접 확인할 조건 ${yellow.unmappedConditions.length}개가 있어요.`,
    )
    const allowance = SUPPORT_PROGRAMS.find((p) => p.id === 'hope-return-reemployment-allowance')!
    expect(explainVerdict(matchProgram(allowance, diagnosis({ closureStatus: 'decided' }), {}, TODAY), allowance)).toBe(
      `폐업하면 신청할 수 있어요. 직접 확인할 조건 ${allowance.unmappedConditions.length}개가 있어요.`,
    )
    const plain: SupportProgram = { ...yellow, unmappedConditions: [] }
    expect(explainVerdict(matchProgram(plain, diagnosis(), {}, TODAY), plain)).toBe('확인한 조건을 모두 만족해요.')
  })

  it('제도 전체 이유: 조건별 이유 뒤에 직접 확인할 조건이 온다', () => {
    const yellow = SUPPORT_PROGRAMS.find((p) => p.id === 'yellow-umbrella-closure')!
    const lines = explainMatch(matchProgram(yellow, diagnosis(), {}, TODAY), yellow)
    expect(lines[0]).toBe('✔ 노란우산공제 가입 (조건: 가입)')
    expect(lines.slice(1)).toEqual(yellow.unmappedConditions.map(explainUnmapped))
  })

  it('실제 데이터 전부에 대해 문장을 만들 수 있다 (빈 문장 없음)', () => {
    for (const program of SUPPORT_PROGRAMS) {
      for (const line of explainMatch(matchProgram(program, diagnosis(), {}, TODAY), program)) expect(line.trim()).not.toBe('')
    }
  })
})
