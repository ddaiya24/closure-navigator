/**
 * 주요 지원제도 데이터 (직접 입력, origin: 'manual').
 *
 * 원칙: 자격 조건·금액·서류는 확인된 것만 넣는다. 확인되지 않은 값은 null(또는 빈 배열)로 두고
 * "TODO: 2026년 공고에서 확인 필요" 주석을 단다. 확인되지 않은 값이 남은 제도는 needsReview: true.
 *
 * 로드맵 단계·항목 ID는 로드맵 공개 API의 타입(StageId, RoadmapItemId)으로 검사한다.
 * 오타가 있으면 타입 검사에서, 로드맵에서 항목이 사라지면 programs.test.ts에서 걸린다.
 */
import type { RoadmapItemId, StageId } from '@/lib/roadmap'
import type { SupportProgram } from './types'

/** 이 파일의 정보를 확인한 날짜 */
const AS_OF = '2026-11-18'

/* ───────── 로드맵 연결 (로드맵 공개 API 타입으로 검사) ───────── */

const STAGE = {
  decide: 'decide',
  after: 'after',
} as const satisfies Record<string, StageId>

const ROADMAP_ITEM = {
  demolitionContract: 'demolition.contract',
  demolitionProceed: 'demolition.proceed',
} as const satisfies Record<string, RoadmapItemId>

/* ───────── 희망리턴패키지 공통 ───────── */

const HOPE_RETURN = {
  provider: '소상공인시장진흥공단',
  where: '희망리턴패키지 누리집(hope.sbiz.or.kr) 또는 소상공인24(sbiz24.kr), 상담 전화 1357',
  url: 'https://hope.sbiz.or.kr',
  basis: {
    asOf: AS_OF,
    // TODO: 2026년 공고에서 확인 필요 — 공고 원문 주소와 제목으로 바꾸기
    sourceUrl: 'https://hope.sbiz.or.kr',
    sourceTitle: '희망리턴패키지 누리집',
  },
} as const

export const SUPPORT_PROGRAMS: SupportProgram[] = [
  {
    id: 'hope-return-demolition',
    name: '희망리턴패키지 점포 철거비',
    provider: HOPE_RETURN.provider,
    category: 'closure',
    // TODO: 2026년 공고에서 확인 필요 — 자격 조건 (점포 운영 여부, 운영 기간 등)
    rules: [],
    // TODO: 2026년 공고에서 확인 필요 — 진단 정보로 판정할 수 없는 조건 원문
    unmappedConditions: [],
    benefit: {
      summary: '점포 철거비 지원 (원스톱폐업지원 항목, 다른 항목과 중복 신청 가능)',
      // TODO: 2026년 공고에서 확인 필요 — '평당 20만 원, 최대 600만 원(부가세 제외)' 자료와 '최대 250만 원' 자료가 엇갈림
      maxAmount: null,
      // TODO: 2026년 공고에서 확인 필요 — 평당 20만 원이라는 자료가 많음
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.decide,
      title: '희망리턴패키지 점포 철거비 신청하기',
      // 철거 공사를 시작하기 전에 신청해야 한다
      mustBeforeItemIds: [ROADMAP_ITEM.demolitionContract, ROADMAP_ITEM.demolitionProceed],
      // TODO: 2026년 공고에서 확인 필요 — 신청 기한 (deadlineRule)
    },
    apply: {
      where: HOPE_RETURN.where,
      url: HOPE_RETURN.url,
      // TODO: 2026년 공고에서 확인 필요 — 신청 순서
      steps: [],
      // TODO: 2026년 공고에서 확인 필요 — 제출 서류
      documents: [],
    },
    // TODO: 2026년 공고에서 확인 필요 — 모집 기간 (recruitPeriod)
    region: '전국',
    basis: HOPE_RETURN.basis,
    origin: 'manual',
    needsReview: true,
  },
  {
    id: 'hope-return-consulting',
    name: '희망리턴패키지 사업정리 컨설팅',
    provider: HOPE_RETURN.provider,
    category: 'closure',
    // TODO: 2026년 공고에서 확인 필요 — 자격 조건
    rules: [],
    // TODO: 2026년 공고에서 확인 필요 — 진단 정보로 판정할 수 없는 조건 원문
    unmappedConditions: [],
    benefit: {
      summary: '사업정리 컨설팅 (원스톱폐업지원 항목, 다른 항목과 중복 신청 가능)',
      // TODO: 2026년 공고에서 확인 필요 — 지원 금액이 있는지
      maxAmount: null,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.decide,
      title: '희망리턴패키지 사업정리 컨설팅 신청하기',
      // TODO: 2026년 공고에서 확인 필요 — 신청 기한 (deadlineRule)
    },
    apply: {
      where: HOPE_RETURN.where,
      url: HOPE_RETURN.url,
      // TODO: 2026년 공고에서 확인 필요 — 신청 순서
      steps: [],
      // TODO: 2026년 공고에서 확인 필요 — 제출 서류
      documents: [],
    },
    // TODO: 2026년 공고에서 확인 필요 — 모집 기간 (recruitPeriod)
    region: '전국',
    basis: HOPE_RETURN.basis,
    origin: 'manual',
    needsReview: true,
  },
  {
    id: 'hope-return-reemployment-allowance',
    name: '희망리턴패키지 재취업 지원 (전직장려수당)',
    provider: HOPE_RETURN.provider,
    category: 'reemployment',
    // TODO: 2026년 공고에서 확인 필요 — 자격 조건 (취업 요건 등)
    rules: [],
    // TODO: 2026년 공고에서 확인 필요 — 진단 정보로 판정할 수 없는 조건 원문
    unmappedConditions: [],
    benefit: {
      summary: '전직장려수당 최대 100만 원',
      maxAmount: 1_000_000,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '전직장려수당 신청하기',
      // TODO: 2026년 공고에서 확인 필요 — 신청 기한 (deadlineRule)
    },
    apply: {
      where: HOPE_RETURN.where,
      url: HOPE_RETURN.url,
      // TODO: 2026년 공고에서 확인 필요 — 신청 순서
      steps: [],
      // TODO: 2026년 공고에서 확인 필요 — 제출 서류
      documents: [],
    },
    // TODO: 2026년 공고에서 확인 필요 — 모집 기간 (recruitPeriod)
    region: '전국',
    basis: HOPE_RETURN.basis,
    origin: 'manual',
    needsReview: true,
  },
  {
    id: 'hope-return-restartup',
    name: '희망리턴패키지 재창업 지원 (재기사업화)',
    provider: HOPE_RETURN.provider,
    category: 'restartup',
    // TODO: 2026년 공고에서 확인 필요 — 자격 조건
    rules: [],
    // TODO: 2026년 공고에서 확인 필요 — 진단 정보로 판정할 수 없는 조건 원문
    unmappedConditions: [],
    benefit: {
      summary: '재창업 사업화 자금 최대 2,000만 원 (심사를 거쳐 지원)',
      maxAmount: 20_000_000,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '재기사업화 지원 신청하기',
      // TODO: 2026년 공고에서 확인 필요 — 신청 기한 (deadlineRule)
    },
    apply: {
      where: HOPE_RETURN.where,
      url: HOPE_RETURN.url,
      // TODO: 2026년 공고에서 확인 필요 — 신청 순서
      steps: [],
      // TODO: 2026년 공고에서 확인 필요 — 제출 서류
      documents: [],
    },
    // TODO: 2026년 공고에서 확인 필요 — 모집 기간 (recruitPeriod)
    region: '전국',
    basis: HOPE_RETURN.basis,
    origin: 'manual',
    needsReview: true,
  },
  {
    id: 'yellow-umbrella-closure',
    name: '노란우산공제 폐업 공제금',
    provider: '중소기업중앙회',
    category: 'livelihood',
    rules: [
      {
        id: 'yellow-umbrella-member',
        field: 'enrolledPrograms.yellowUmbrella',
        op: 'eq',
        value: true,
        label: '노란우산공제 가입자',
      },
    ],
    // TODO: 2026년 공고에서 확인 필요 — 가입 기간 등 진단 정보로 판정할 수 없는 조건 원문
    unmappedConditions: [],
    benefit: {
      summary: '가입자가 폐업하면 공제금을 청구할 수 있어요. 공제금은 압류가 금지돼요.',
      // TODO: 2026년 공고에서 확인 필요 — 지급액 계산 방식
      maxAmount: null,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '노란우산 공제금 청구하기',
      // TODO: 2026년 공고에서 확인 필요 — 청구 기한 (deadlineRule)
    },
    apply: {
      where: '노란우산 누리집(8899.or.kr)',
      url: 'https://www.8899.or.kr',
      // TODO: 2026년 공고에서 확인 필요 — 청구 순서
      steps: [],
      // TODO: 2026년 공고에서 확인 필요 — 청구 서류
      documents: [],
    },
    region: '전국',
    basis: {
      asOf: AS_OF,
      // TODO: 2026년 공고에서 확인 필요 — 공제금 지급 안내 페이지 주소와 제목으로 바꾸기
      sourceUrl: 'https://www.8899.or.kr',
      sourceTitle: '노란우산 누리집',
    },
    origin: 'manual',
    needsReview: true,
  },
  {
    id: 'self-employed-unemployment-benefit',
    name: '자영업자 고용보험 실업급여',
    // TODO: 2026년 공고에서 확인 필요 — 운영 기관 표기 (고용노동부 / 근로복지공단)
    provider: '고용노동부',
    category: 'livelihood',
    rules: [
      {
        id: 'self-employed-insurance-member',
        field: 'enrolledPrograms.selfEmployedInsurance',
        op: 'eq',
        value: true,
        label: '자영업자 고용보험 가입자',
      },
    ],
    // TODO: 2026년 공고에서 확인 필요 — 가입 기간·폐업 사유 등 진단 정보로 판정할 수 없는 조건 원문
    unmappedConditions: [],
    benefit: {
      summary: '자영업자 고용보험 가입자가 폐업하면 실업급여를 받을 수 있어요.',
      // TODO: 2026년 공고에서 확인 필요 — 지급액·지급 기간
      maxAmount: null,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '자영업자 실업급여 신청하기',
      // TODO: 2026년 공고에서 확인 필요 — 신청 기한 (deadlineRule)
    },
    apply: {
      // 고용보험 누리집(ei.go.kr)은 고용24로 연결된다 (2026-11-18 확인)
      where: '고용24(work24.go.kr)',
      url: 'https://www.work24.go.kr',
      // TODO: 2026년 공고에서 확인 필요 — 신청 순서
      steps: [],
      // TODO: 2026년 공고에서 확인 필요 — 신청 서류
      documents: [],
    },
    region: '전국',
    basis: {
      asOf: AS_OF,
      // TODO: 2026년 공고에서 확인 필요 — 자영업자 실업급여 안내 페이지 주소와 제목으로 바꾸기
      sourceUrl: 'https://www.work24.go.kr',
      sourceTitle: '고용24',
    },
    origin: 'manual',
    needsReview: true,
  },
]
