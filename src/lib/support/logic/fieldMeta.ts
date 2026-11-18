/**
 * 자격 조건 필드의 화면 표시 정보 (순수 데이터·함수).
 * 판정 이유 문장(explainTemplate)과 추가 질문 화면에서 함께 쓴다.
 */
import {
  AFTER_PLAN_LABELS,
  BUSINESS_LOAN_LABELS,
  BUSINESS_TYPE_LABELS,
  INDUSTRY_LABELS,
  STORE_TYPE_LABELS,
  TAX_TYPE_LABELS,
} from '@/lib/shared/diagnosis'
import type { EligibilityField, RuleScalar, SupportClosureStatus } from '../data/types'
import { formatWon, groupDigits } from './format'

export const CLOSURE_STATUS_TEXT: Record<SupportClosureStatus, string> = {
  planned: '폐업 예정',
  closed: '폐업 완료',
}

export interface FieldMeta {
  /** 항목 이름 (예: '사업 운영 기간') */
  name: string
  /** 값을 모를 때 문장에 쓰는 이름 (예: '노란우산공제 가입 여부') */
  askName: string
  /** 진단 폼에서 '모름'으로 답할 수 있는 항목 */
  allowsUnknownAnswer?: boolean
  /** 값 표시 (예: 3 → '3년') */
  format: (value: RuleScalar) => string
}

function label(map: Record<string, string>) {
  return (value: RuleScalar) => map[String(value)] ?? String(value)
}

const joined = (value: RuleScalar) => (typeof value === 'boolean' ? (value ? '가입' : '미가입') : String(value))

export const FIELD_META: Record<EligibilityField, FieldMeta> = {
  industry: { name: '업종', askName: '업종', format: label(INDUSTRY_LABELS) },
  businessType: { name: '사업자 유형', askName: '사업자 유형', format: label(BUSINESS_TYPE_LABELS) },
  taxType: { name: '과세 유형', askName: '과세 유형', format: label(TAX_TYPE_LABELS) },
  isLicensedIndustry: {
    name: '허가·신고 업종',
    askName: '허가·신고 업종 여부',
    format: (v) => (v ? '해당' : '해당 안 됨'),
  },
  operatingYears: { name: '사업 운영 기간', askName: '사업 운영 기간(개업일)', format: (v) => `${v}년` },
  isLeased: { name: '사업장', askName: '사업장 임차 여부', format: (v) => (v ? '임차' : '임차 아님') },
  storeType: { name: '사업장 형태', askName: '사업장 형태', format: label(STORE_TYPE_LABELS) },
  employeeCount: { name: '직원 수', askName: '직원 수', format: (v) => `${v}명` },
  businessLoan: { name: '사업용 대출', askName: '사업용 대출', format: label(BUSINESS_LOAN_LABELS) },
  afterPlan: { name: '폐업 이후 계획', askName: '폐업 이후 계획', format: label(AFTER_PLAN_LABELS) },
  'enrolledPrograms.yellowUmbrella': {
    name: '노란우산공제',
    askName: '노란우산공제 가입 여부',
    allowsUnknownAnswer: true,
    format: joined,
  },
  'enrolledPrograms.selfEmployedInsurance': {
    name: '자영업자 고용보험',
    askName: '자영업자 고용보험 가입 여부',
    allowsUnknownAnswer: true,
    format: joined,
  },
  'enrolledPrograms.industrialAccidentInsurance': {
    name: '중소기업 사업주 산재보험',
    askName: '중소기업 사업주 산재보험 가입 여부',
    allowsUnknownAnswer: true,
    format: joined,
  },
  region: { name: '사업장 소재지', askName: '사업장 소재지', format: String },
  storeAreaPyeong: { name: '매장 전용면적', askName: '매장 전용면적', format: (v) => `${groupDigits(Number(v))}평` },
  annualSales: { name: '연 매출', askName: '연 매출', format: (v) => formatWon(Number(v)) },
  closureStatus: {
    name: '폐업 진행 상태',
    askName: '폐업 진행 상태',
    format: (v) => CLOSURE_STATUS_TEXT[v as SupportClosureStatus] ?? String(v),
  },
}
