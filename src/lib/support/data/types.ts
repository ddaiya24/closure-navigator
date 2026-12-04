/**
 * 지원제도 매칭 데이터 타입.
 *
 * 자격 조건은 함수가 아니라 '데이터'(EligibilityRule)로 적는다.
 * 직접 입력한 제도(origin: 'manual')와 AI가 공고문에서 뽑은 조건(origin: 'ai-structured')을
 * 같은 판정 엔진으로 처리하고, JSON으로 저장·검토할 수 있게 하기 위해서다.
 */
import type { RoadmapItemId, StageId } from '@/lib/roadmap'
import type { DeadlineRule } from '@/lib/shared/deadline'
import type { Diagnosis, EnrolledPrograms } from '@/lib/shared/diagnosis'

/* ───────── 추가 질문 ───────── */

/**
 * 폐업 진행 상태 (지원제도 판정용)
 * - planned: 폐업 예정 (아직 폐업 신고 전)
 * - closed : 폐업 완료 (폐업 신고함)
 * 진단 정보의 closureStatus('considering' | 'decided' | 'reported')와 다른 값이다.
 */
export type SupportClosureStatus = 'planned' | 'closed'

/**
 * 진단 정보만으로 판정할 수 없어 지원제도 화면에서 따로 묻는 정보. 모두 비워 둘 수 있다.
 * 진단 정보에 비슷한 값이 있으면(소재지 location, 전용면적 storeAreaM2, closureStatus) 판정할 때 대신 쓸 수 있다.
 */
export interface SupportExtraInfo {
  /** 사업장 소재지 */
  region?: {
    /** 시·도 (예: '서울특별시') */
    sido?: string
    /** 시·군·구 (예: '마포구') */
    sigungu?: string
  }
  /** 매장 전용면적 (평) */
  storeAreaPyeong?: number
  /** 연 매출 (원) */
  annualSales?: number
  /** 폐업 진행 상태 */
  closureStatus?: SupportClosureStatus
  /** 폐업일 (YYYY-MM-DD). 폐업 완료일 때 */
  closedDate?: string
}

/* ───────── 자격 조건 ───────── */

/** 진단 정보에서 읽는 필드. 이름은 Diagnosis 타입과 같다 (가입 제도는 'enrolledPrograms.이름') */
export const DIAGNOSIS_RULE_FIELDS = [
  'industry',
  'businessType',
  'taxType',
  'isLicensedIndustry',
  'operatingYears',
  'isLeased',
  'storeType',
  'employeeCount',
  'businessLoan',
  'afterPlan',
  'enrolledPrograms.yellowUmbrella',
  'enrolledPrograms.selfEmployedInsurance',
  'enrolledPrograms.industrialAccidentInsurance',
] as const satisfies readonly (keyof Diagnosis | `enrolledPrograms.${keyof EnrolledPrograms}`)[]

/**
 * 추가 질문(SupportExtraInfo)에서 읽는 필드.
 * - region     : 시·도 또는 '시·도 시·군·구' 문자열로 비교한다
 * - closureStatus: SupportClosureStatus ('planned' | 'closed') — 진단 정보의 closureStatus가 아니다
 */
export const EXTRA_RULE_FIELDS = [
  'region',
  'storeAreaPyeong',
  'annualSales',
  'closureStatus',
] as const satisfies readonly (keyof SupportExtraInfo)[]

/** 자격 조건에 쓸 수 있는 필드 (허용 목록). AI가 뽑은 조건도 이 목록에 있는 필드만 받는다 */
export const ALLOWED_FIELDS = [...DIAGNOSIS_RULE_FIELDS, ...EXTRA_RULE_FIELDS] as const

export type EligibilityField = (typeof ALLOWED_FIELDS)[number]

/** 조건 비교 방식 */
export type RuleOp = 'eq' | 'neq' | 'gte' | 'lte' | 'in' | 'exists'

/** 비교에 쓰는 하나의 값 */
export type RuleScalar = string | number | boolean

interface RuleBase {
  /** 제도 안에서 겹치지 않는 조건 ID (예: 'operating-60days') */
  id: string
  field: EligibilityField
  /** 사람이 읽는 조건 설명 (예: '사업 운영 기간 60일 이상') */
  label: string
}

/**
 * 자격 조건 하나. op에 따라 value의 형태가 정해진다.
 * - eq / neq : 같음 / 다름 (값 하나)
 * - gte / lte: 이상 / 이하 (숫자)
 * - in       : 목록 중 하나 (예: 지역 목록, 업종 목록)
 * - exists   : 값이 있는지(true) / 없는지(false) (예: 가입 여부 응답이 있는지)
 */
export type EligibilityRule =
  | (RuleBase & { op: 'eq' | 'neq'; value: RuleScalar })
  | (RuleBase & { op: 'gte' | 'lte'; value: number })
  | (RuleBase & { op: 'in'; value: readonly RuleScalar[] })
  | (RuleBase & { op: 'exists'; value: boolean })

/* ───────── 지원제도 ───────── */

/**
 * 지원제도 분류
 * - closure     : 폐업 정리 (철거비, 컨설팅 등)
 * - reemployment: 재취업
 * - restartup   : 재창업
 * - livelihood  : 생계 (생활 안정 자금, 채무 조정 등)
 * - local       : 지자체 사업
 */
export type SupportCategory = 'closure' | 'reemployment' | 'restartup' | 'livelihood' | 'local'

/** 이 제도 데이터를 만든 방법 */
export type ProgramOrigin = 'manual' | 'ai-structured'

export interface SupportBenefit {
  /** 지원 내용 한 줄 요약 */
  summary: string
  /** 최대 지원 금액 (원). 금액이 없거나 정해지지 않았으면 null */
  maxAmount: number | null
  /** 평당 지원 금액 (원). 철거비처럼 면적으로 계산할 때만, 아니면 null */
  perPyeong: number | null
}

/** 로드맵에서 언제 신청해야 하는지 */
export interface SupportTiming {
  /** 로드맵 단계 */
  stageId: StageId
  /** 로드맵에 보일 할 일 제목 (예: '철거비 지원 신청하기') */
  title: string
  /** 이 항목들보다 먼저 신청해야 한다 (로드맵 기본 항목 ID, 예: 'demolition.proceed') */
  mustBeforeItemIds?: RoadmapItemId[]
  /** 신청 기한 규칙 (로드맵과 같은 공용 마감일 계산 형식) */
  deadlineRule?: DeadlineRule
}

export interface SupportApply {
  /** 신청하는 곳 (기관·누리집) */
  where: string
  /** 신청 누리집 주소 */
  url: string
  /** 신청 순서 */
  steps: string[]
  /** 필요한 서류 */
  documents: string[]
}

/** 정보의 근거 (언제 어떤 공고를 보고 적었는지) */
export interface SupportBasis {
  /** 기준일 (YYYY-MM-DD) */
  asOf: string
  /** 공고문·안내 페이지 주소 */
  sourceUrl: string
  /** 공고문 제목 */
  sourceTitle: string
}

export interface SupportProgram {
  /** 바뀌지 않는 ID (예: 'hope-return-demolition') */
  id: string
  /** 제도 이름 */
  name: string
  /** 운영 기관 (예: '소상공인시장진흥공단') */
  provider: string
  category: SupportCategory
  /** 자격 조건 (모두 만족해야 대상) */
  rules: EligibilityRule[]
  /** 진단 정보로 판정할 수 없는 조건 원문 (예: '국세 체납이 없을 것'). 화면에서 '직접 확인'으로 보여 준다 */
  unmappedConditions: string[]
  benefit: SupportBenefit
  timing: SupportTiming
  apply: SupportApply
  /** 모집 기간 (YYYY-MM-DD). 날짜가 정해진 경우만 */
  recruitPeriod?: { start: string; end: string }
  /** 모집 기간을 날짜로 적을 수 없을 때의 안내 (예: '2026년 1월 ~ 예산 소진 시') */
  recruitNote?: string
  /** 대상 지역: '전국' 또는 시·도 / '시·도 시·군·구' (예: '서울특별시', '서울특별시 마포구') */
  region?: string
  basis: SupportBasis
  origin: ProgramOrigin
  /** 사람이 검토해야 하는 데이터 (AI가 뽑은 조건 등) */
  needsReview?: boolean
  /**
   * 직접 입력한 제도만: AI 구조화 공고가 이 제도와 같은 사업인지 알아보는 말 묶음.
   * 묶음 하나의 말이 공고 제목(또는 사업 이름)에 모두 있으면 같은 사업으로 보고,
   * 공고를 판정에 따로 넣지 않고 이 제도의 '최신 공고' 링크로만 붙인다 (띄어쓰기는 무시).
   * 예) [['희망리턴', '원스톱']] → '2026년 희망리턴패키지 원스톱폐업지원 모집 공고'와 같은 사업
   */
  announcementKeywords?: readonly (readonly string[])[]
}

/* ───────── 판정 결과 ───────── */

/** 조건 하나의 판정 상태 (RuleResult.status 설명 참고) */
export type RuleStatus = 'pass' | 'fail' | 'unknown' | 'afterClosure'

/** 사용자 값 (판정에 쓴 값, 표시용) */
export type RuleUserValue = RuleScalar | null

export interface RuleResult {
  ruleId: string
  label: string
  /**
   * - pass        : 조건을 만족함
   * - fail        : 조건을 만족하지 않음
   * - unknown     : 값이 없거나 '모름'이라 판정할 수 없음
   * - afterClosure: 지금은 아니지만 폐업하면 만족함 (폐업 예정인 사용자 + '폐업 완료' 조건)
   */
  status: RuleStatus
  /** 판정에 쓴 사용자 값. 없으면 null */
  userValue: RuleUserValue
}

/**
 * 제도 하나의 판정 결과
 * - eligible  : 모든 조건을 만족함 (판정할 수 없는 조건 원문이 있으면 화면에서 함께 확인 요청)
 * - check     : 만족하지 않은 조건은 없지만 판정할 수 없는 조건이나 폐업 후에야 만족하는 조건이 있음
 * - ineligible: 만족하지 않은 조건이 있음
 */
export type ProgramVerdict = 'eligible' | 'check' | 'ineligible'

export interface ProgramMatch {
  programId: string
  verdict: ProgramVerdict
  ruleResults: RuleResult[]
  /** 값이 없어 판정하지 못한 필드 (추가 질문으로 채울 것) */
  missingFields: EligibilityField[]
  /**
   * 원래 'check'였지만 사용자가 '지원제도 확정'을 눌러 'eligible'로 바꾼 판정이면 true (applyConfirmed).
   * 판정 이유 문장은 원래 판정('check')으로 쓴다
   */
  confirmedByUser?: true
}
