import { describe, expect, it } from 'vitest'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { EligibilityRule, SupportProgram } from '../data/types'
import { evaluateRule, regionMatches } from '../logic/evaluate'
import { getRecruitStatus, matchAll, matchProgram, PROGRAM_REGION_RULE_ID } from '../logic/match'

const TODAY = '2026-11-18'

/** 예시 진단: 서울 마포구 식당, 임차, 직원 2명, 노란우산 '예', 고용보험 '아니오', 폐업 결정함 */
function diagnosis(patch: Partial<Diagnosis> = {}): Diagnosis {
  return { ...createMockDiagnosis(TODAY), ...patch }
}

/** 시험용 제도: 조건만 바꿔 쓴다 */
function program(patch: Partial<SupportProgram> = {}): SupportProgram {
  return {
    id: 'test',
    name: '시험 제도',
    provider: '시험 기관',
    category: 'closure',
    rules: [],
    unmappedConditions: [],
    benefit: { summary: '-', maxAmount: null, perPyeong: null },
    timing: { stageId: 'decide', title: '-' },
    apply: { where: '-', url: 'https://example.com', steps: [], documents: [] },
    basis: { asOf: TODAY, sourceUrl: 'https://example.com', sourceTitle: '-' },
    origin: 'manual',
    ...patch,
  }
}

const programById = (id: string) => SUPPORT_PROGRAMS.find((p) => p.id === id)!

describe('evaluateRule', () => {
  it('점 표기 필드(enrolledPrograms.*)를 읽는다', () => {
    const rule: EligibilityRule = { id: 'yu', field: 'enrolledPrograms.yellowUmbrella', op: 'eq', value: true, label: '노란우산 가입' }
    expect(evaluateRule(rule, diagnosis())).toMatchObject({ status: 'pass', userValue: true })
  })

  it("값이 없으면 'unknown'이고 절대 'fail'이 아니다", () => {
    const rules: EligibilityRule[] = [
      { id: 'a', field: 'annualSales', op: 'lte', value: 100, label: '-' },
      { id: 'b', field: 'annualSales', op: 'eq', value: 100, label: '-' },
      { id: 'c', field: 'annualSales', op: 'neq', value: 100, label: '-' },
      { id: 'd', field: 'annualSales', op: 'in', value: [1, 2], label: '-' },
      { id: 'e', field: 'annualSales', op: 'exists', value: true, label: '-' },
      { id: 'f', field: 'annualSales', op: 'exists', value: false, label: '-' },
      { id: 'g', field: 'region', op: 'eq', value: '서울특별시', label: '-' },
    ]
    const noLocation = diagnosis({ location: undefined })
    for (const rule of rules) expect(evaluateRule(rule, noLocation, {}), rule.id).toMatchObject({ status: 'unknown', userValue: null })
  })

  it("가입 여부 '모름'은 unknown, '아니오'는 fail (enrolledPrograms는 둘 다 false라 enrollmentAnswers를 본다)", () => {
    const rule: EligibilityRule = { id: 'yu', field: 'enrolledPrograms.yellowUmbrella', op: 'eq', value: true, label: '-' }
    const unknown = diagnosis({ enrolledPrograms: { yellowUmbrella: false, selfEmployedInsurance: false }, enrollmentAnswers: { yellowUmbrella: 'unknown' } })
    const no = diagnosis({ enrolledPrograms: { yellowUmbrella: false, selfEmployedInsurance: false }, enrollmentAnswers: { yellowUmbrella: 'no' } })
    const unanswered = diagnosis({ enrolledPrograms: { yellowUmbrella: false, selfEmployedInsurance: false }, enrollmentAnswers: {} })
    expect(evaluateRule(rule, unknown).status).toBe('unknown')
    expect(evaluateRule(rule, unanswered).status).toBe('unknown')
    expect(evaluateRule(rule, no).status).toBe('fail')
  })

  it('예전 데이터(enrollmentAnswers 없음)는 enrolledPrograms 값으로 판정한다', () => {
    const rule: EligibilityRule = { id: 'sei', field: 'enrolledPrograms.selfEmployedInsurance', op: 'eq', value: true, label: '-' }
    const legacy = diagnosis({ enrollmentAnswers: undefined })
    expect(evaluateRule(rule, legacy).status).toBe('fail')
    const legacyAccident: EligibilityRule = { id: 'iai', field: 'enrolledPrograms.industrialAccidentInsurance', op: 'eq', value: true, label: '-' }
    expect(evaluateRule(legacyAccident, legacy).status).toBe('unknown') // 산재보험 질문이 생기기 전 데이터
  })

  describe('운영 기간 경계값 (gte 1년)', () => {
    const rule: EligibilityRule = { id: 'op', field: 'operatingYears', op: 'gte', value: 1, label: '운영 기간 1년 이상' }
    const opened = diagnosis({ openingDate: '2025-11-18', operatingYears: 0 })

    it('개업일부터 꼭 1년이 되는 날은 pass, 그 전날은 fail', () => {
      expect(evaluateRule(rule, opened, {}, '2026-11-18')).toMatchObject({ status: 'pass', userValue: 1 })
      expect(evaluateRule(rule, opened, {}, '2026-11-17')).toMatchObject({ status: 'fail', userValue: 0 })
    })

    it('저장된 운영 기간은 개업일로 오늘 기준 다시 계산한다 (저장값이 오래돼도 맞게)', () => {
      expect(evaluateRule(rule, { ...opened, operatingYears: 0 }, {}, '2027-03-01').status).toBe('pass')
    })

    it('개업일이 없으면 저장된 값을 쓰되, 0은 폼 기본값이라 unknown', () => {
      expect(evaluateRule(rule, diagnosis({ openingDate: undefined, operatingYears: 1 }), {}, TODAY).status).toBe('pass')
      expect(evaluateRule(rule, diagnosis({ openingDate: undefined, operatingYears: 0 }), {}, TODAY).status).toBe('unknown')
    })

    it('lte 경계값도 같은 값이면 pass', () => {
      const lte: EligibilityRule = { id: 'lte', field: 'employeeCount', op: 'lte', value: 2, label: '직원 2명 이하' }
      expect(evaluateRule(lte, diagnosis({ employeeCount: 2 })).status).toBe('pass')
      expect(evaluateRule(lte, diagnosis({ employeeCount: 3 })).status).toBe('fail')
    })
  })

  it('폐업 상태: 추가 질문이 없으면 진단의 이미 신고함 → closed, 고민 중·결정함 → planned', () => {
    const rule: EligibilityRule = { id: 'c', field: 'closureStatus', op: 'eq', value: 'closed', label: '폐업 완료' }
    expect(evaluateRule(rule, diagnosis({ closureStatus: 'reported' })).status).toBe('pass')
    // 폐업 예정 + '폐업 완료' 조건 → 폐업하면 만족 (fail 아님)
    expect(evaluateRule(rule, diagnosis({ closureStatus: 'decided' }))).toMatchObject({ status: 'afterClosure', userValue: 'planned' })
    expect(evaluateRule(rule, diagnosis({ closureStatus: undefined })).status).toBe('unknown')
    expect(evaluateRule(rule, diagnosis({ closureStatus: 'decided' }), { closureStatus: 'closed' }).status).toBe('pass')
  })

  it("폐업 후 충족(afterClosure)은 '폐업 완료'만 요구하는 조건에서만 생긴다", () => {
    const planned = diagnosis({ closureStatus: 'considering' })
    const rule = (r: Pick<EligibilityRule, 'op' | 'value'>) => ({ id: 'c', field: 'closureStatus', label: '-', ...r }) as EligibilityRule
    expect(evaluateRule(rule({ op: 'in', value: ['closed'] }), planned).status).toBe('afterClosure')
    expect(evaluateRule(rule({ op: 'in', value: ['closed', 'planned'] }), planned).status).toBe('pass')
    expect(evaluateRule(rule({ op: 'eq', value: 'planned' }), planned).status).toBe('pass')
    // '폐업 예정'만 받는 조건인데 이미 폐업했으면 그냥 fail (되돌릴 수 없음)
    expect(evaluateRule(rule({ op: 'eq', value: 'planned' }), diagnosis({ closureStatus: 'reported' })).status).toBe('fail')
  })

  it('면적: 추가 질문이 없으면 진단의 ㎡를 평으로 바꿔 쓴다', () => {
    const rule: EligibilityRule = { id: 'a', field: 'storeAreaPyeong', op: 'gte', value: 20, label: '20평 이상' }
    expect(evaluateRule(rule, diagnosis({ storeAreaM2: 66.12 }))).toMatchObject({ status: 'pass', userValue: 20 })
    expect(evaluateRule(rule, diagnosis({ storeAreaM2: 66.12 }), { storeAreaPyeong: 10 }).status).toBe('fail')
  })

  it('지역: 시·도 / 시·군·구 / 목록 비교', () => {
    const d = diagnosis({ location: { sido: '서울특별시', sigungu: '마포구' } })
    const eq = (value: string): EligibilityRule => ({ id: 'r', field: 'region', op: 'eq', value, label: '-' })
    expect(evaluateRule(eq('서울특별시'), d)).toMatchObject({ status: 'pass', userValue: '서울특별시 마포구' })
    expect(evaluateRule(eq('서울특별시 마포구'), d).status).toBe('pass')
    expect(evaluateRule(eq('서울특별시 종로구'), d).status).toBe('fail')
    expect(evaluateRule(eq('부산광역시'), d).status).toBe('fail')
    const inRule: EligibilityRule = { id: 'r', field: 'region', op: 'in', value: ['부산광역시', '서울특별시'], label: '-' }
    expect(evaluateRule(inRule, d).status).toBe('pass')
    // 시·군·구 조건인데 사용자 시·군·구를 모르면 unknown
    expect(evaluateRule(eq('서울특별시 마포구'), diagnosis({ location: { sido: '서울특별시' } })).status).toBe('unknown')
    // 추가 질문 답이 진단 정보보다 우선
    expect(evaluateRule(eq('부산광역시'), d, { region: { sido: '부산광역시' } }).status).toBe('pass')
  })

  it('regionMatches: 전국은 어디든 맞다', () => {
    expect(regionMatches('전국', { sido: '제주특별자치도' })).toBe(true)
  })
})

describe('matchProgram', () => {
  it('정보가 빠지면 check, 빠진 필드를 알려 준다', () => {
    const p = program({ rules: [{ id: 'sales', field: 'annualSales', op: 'lte', value: 300_000_000, label: '연 매출 3억 원 이하' }] })
    const match = matchProgram(p, diagnosis(), {}, TODAY)
    expect(match.verdict).toBe('check')
    expect(match.missingFields).toEqual(['annualSales'])
    // 답을 채우면 eligible
    expect(matchProgram(p, diagnosis(), { annualSales: 100_000_000 }, TODAY).verdict).toBe('eligible')
  })

  it('조건을 하나라도 만족하지 않으면 ineligible이고, 실패한 조건이 표시된다', () => {
    const p = program({
      rules: [
        { id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' },
        { id: 'sales', field: 'annualSales', op: 'lte', value: 300_000_000, label: '연 매출 3억 원 이하' },
      ],
    })
    const match = matchProgram(p, diagnosis({ isLeased: false }), {}, TODAY)
    expect(match.verdict).toBe('ineligible') // unknown이 있어도 fail이 우선
    expect(match.ruleResults.filter((r) => r.status === 'fail')).toEqual([
      { ruleId: 'leased', label: '임차 사업장', status: 'fail', userValue: false },
    ])
  })

  it('노란우산 미가입이면 공제금은 ineligible, 모름이면 check', () => {
    const yellow = programById('yellow-umbrella-closure')
    const no = diagnosis({ enrollmentAnswers: { yellowUmbrella: 'no' } })
    const unknown = diagnosis({ enrollmentAnswers: { yellowUmbrella: 'unknown' } })
    const noMatch = matchProgram(yellow, no, {}, TODAY)
    expect(noMatch.verdict).toBe('ineligible')
    expect(noMatch.ruleResults[0]).toMatchObject({ label: '노란우산공제 가입자', status: 'fail' })
    expect(matchProgram(yellow, unknown, {}, TODAY).verdict).toBe('check')
  })

  it('판정할 수 없는 조건 원문(unmappedConditions)이 있으면 모두 pass여도 최대 check', () => {
    const rules: EligibilityRule[] = [{ id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' }]
    expect(matchProgram(program({ rules }), diagnosis(), {}, TODAY).verdict).toBe('eligible')
    expect(matchProgram(program({ rules, unmappedConditions: ['국세 체납이 없을 것'] }), diagnosis(), {}, TODAY).verdict).toBe('check')
    // 실제 데이터: 노란우산 가입자라도 공제사유 원문이 있어 check
    expect(matchProgram(programById('yellow-umbrella-closure'), diagnosis(), {}, TODAY).verdict).toBe('check')
  })

  describe('지역 공고', () => {
    const local = program({ region: '서울특별시' })

    it('지역이 맞으면 대상, 다르면 ineligible (지역 조건이 결과에 표시됨)', () => {
      expect(matchProgram(local, diagnosis(), {}, TODAY).verdict).toBe('eligible')
      const busan = matchProgram(local, diagnosis(), { region: { sido: '부산광역시' } }, TODAY)
      expect(busan.verdict).toBe('ineligible')
      expect(busan.ruleResults.find((r) => r.ruleId === PROGRAM_REGION_RULE_ID)).toMatchObject({
        label: '서울특별시 소재 사업장',
        status: 'fail',
        userValue: '부산광역시',
      })
    })

    it('사용자 지역을 모르면 check, 빠진 필드는 region', () => {
      const match = matchProgram(local, diagnosis({ location: undefined }), {}, TODAY)
      expect(match.verdict).toBe('check')
      expect(match.missingFields).toEqual(['region'])
    })

    it("'전국'이나 지역이 없는 사업은 지역을 보지 않는다", () => {
      const noLocation = diagnosis({ location: undefined })
      expect(matchProgram(program({ region: '전국' }), noLocation, {}, TODAY).verdict).toBe('eligible')
      expect(matchProgram(program(), noLocation, {}, TODAY).ruleResults).toEqual([])
    })
  })

  it('폐업 예정인 사용자에게 폐업 후 받는 제도(전직장려수당)는 해당 없음이 아니라 check', () => {
    const allowance = programById('hope-return-reemployment-allowance')
    const planned = matchProgram(allowance, diagnosis({ closureStatus: 'decided' }), {}, TODAY)
    expect(planned.verdict).toBe('check')
    expect(planned.ruleResults[0].status).toBe('afterClosure')
    expect(planned.missingFields).toEqual([]) // 모르는 값이 아니므로 추가 질문 대상이 아니다
    // 같은 사용자가 다른 조건에서 실패하면 그대로 ineligible
    const withFail = program({
      rules: [
        { id: 'c', field: 'closureStatus', op: 'eq', value: 'closed', label: '폐업 완료' },
        { id: 'l', field: 'isLeased', op: 'eq', value: false, label: '임차 아님' },
      ],
    })
    expect(matchProgram(withFail, diagnosis({ closureStatus: 'decided' }), {}, TODAY).verdict).toBe('ineligible')
  })

  it('모집 시작 전인 사업은 조건을 모두 만족해도 check', () => {
    const upcoming = program({ recruitPeriod: { start: '2026-12-01', end: '2026-12-31' } })
    expect(matchProgram(upcoming, diagnosis(), {}, TODAY).verdict).toBe('check')
  })
})

describe('getRecruitStatus', () => {
  const p = program({ recruitPeriod: { start: '2026-01-30', end: '2026-02-27' } })

  it('시작일·마감일 당일은 모집 중', () => {
    expect(getRecruitStatus(p, '2026-01-29')).toBe('upcoming')
    expect(getRecruitStatus(p, '2026-01-30')).toBe('open')
    expect(getRecruitStatus(p, '2026-02-27')).toBe('open')
    expect(getRecruitStatus(p, '2026-02-28')).toBe('closed')
  })

  it('모집 기간이 날짜로 없으면(상시·예산 소진 시까지) 모집 중으로 본다', () => {
    expect(getRecruitStatus(program(), TODAY)).toBe('open')
  })
})

describe('matchAll', () => {
  it('세 그룹으로 나누고, 모집이 끝난 사업은 뺀다', () => {
    const programs = [
      program({ id: 'ok' }),
      program({ id: 'missing', rules: [{ id: 's', field: 'annualSales', op: 'gte', value: 1, label: '-' }] }),
      program({ id: 'no', rules: [{ id: 'l', field: 'isLeased', op: 'eq', value: false, label: '-' }] }),
      program({ id: 'ended', recruitPeriod: { start: '2026-01-01', end: '2026-11-17' } }),
      program({ id: 'upcoming', recruitPeriod: { start: '2026-12-01', end: '2026-12-31' } }),
    ]
    const groups = matchAll(programs, diagnosis(), {}, TODAY)
    expect(groups.eligible.map((m) => m.programId)).toEqual(['ok'])
    expect(groups.check.map((m) => m.programId)).toEqual(['missing', 'upcoming'])
    expect(groups.ineligible.map((m) => m.programId)).toEqual(['no'])
  })

  it('실제 데이터: 재기사업화(2026.2.27 마감)는 2026-11-18에 빠지고, 모집 중일 때는 들어간다', () => {
    const ids = (today: string) => {
      const g = matchAll(SUPPORT_PROGRAMS, diagnosis(), {}, today)
      return [...g.eligible, ...g.check, ...g.ineligible].map((m) => m.programId)
    }
    expect(ids(TODAY)).not.toContain('hope-return-restartup')
    expect(ids('2026-02-27')).toContain('hope-return-restartup')
    expect(ids(TODAY)).toHaveLength(SUPPORT_PROGRAMS.length - 1)
  })
})
