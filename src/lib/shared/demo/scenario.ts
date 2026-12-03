import type { PersonalSchedule } from '@/lib/calendar'
import type { Comment, Post } from '@/lib/community/types'
import { createEmptyState } from '@/lib/finance/data/defaults'
import type { FinanceState } from '@/lib/finance'
import { ROADMAP_ITEMS } from '@/lib/roadmap/data/items'
import type { ItemStatus, RoadmapProgress } from '@/lib/roadmap'
import type { SupportExtraInfo } from '@/lib/support'
import { inferLicensedIndustry, type Diagnosis } from '@/lib/shared/diagnosis'
import communityData from './communityPosts.json'

/**
 * 발표용 가상 사례 '볕들카페' (2026-12-03, 프로젝트 폴더 feather_close_demo_data.txt 기준).
 * 모든 인물·가게·금액은 발표를 위해 만든 가상 데이터다. 순수 데이터만 둔다 (브라우저 저장은 loadDemoScenario.ts).
 *
 * 날짜는 파일의 기준일 2026-12-03에 맞춘 고정 날짜다. 로드맵 마감일은 앱이 진단 정보로 계산한다.
 */

export const DEMO_BASE_DATE = '2026-12-03'
export const DEMO_UPDATED_AT = '2026-12-03T09:00:00+09:00'

// ── 1. 상황 진단 ──

export const DEMO_DIAGNOSIS: Diagnosis = {
  businessName: '볕들카페',
  industry: 'restaurant',
  isLicensedIndustry: inferLicensedIndustry('restaurant'),
  businessType: 'individual',
  taxType: 'general',
  location: { sido: '서울특별시', sigungu: '마포구' },
  openingDate: '2021-09-01',
  operatingYears: 5,
  storeType: 'store',
  storeAreaM2: 49.6, // 15평
  isLeased: true,
  leaseEndDate: '2027-03-31',
  leaseNoticeMonths: 2,
  hasEmployees: true,
  employeeCount: 2,
  closureStatus: 'decided',
  closureDate: '2027-02-26',
  businessLoan: 'policy', // 은행 사업자대출 + 소상공인 정책자금 (진단은 하나만 고를 수 있어 정책자금)
  contractsToClose: ['cardTerminal', 'deliveryApp', 'telecom', 'rental'],
  enrolledPrograms: { yellowUmbrella: true, selfEmployedInsurance: false },
  enrollmentAnswers: { yellowUmbrella: 'yes', selfEmployedInsurance: 'no' },
  afterPlan: 'reemployment',
}

// ── 2. 폐업 로드맵 진행 상태 ──

/** [항목 ID, 상태, 체크한 준비물 개수('all'이면 전부)] */
const ROADMAP_STATES: [string, ItemStatus, number | 'all'][] = [
  ['decide.check-finances', 'done', 'all'],
  ['decide.check-loans', 'doing', 2],
  ['decide.consulting', 'doing', 0], // 12월 18일 방문 예정
  ['decide.apply-support', 'done', 'all'],
  ['decide.set-closure-date', 'done', 'all'],
  ['lease.review-contract', 'done', 'all'],
  ['lease.transfer-store', 'done', 0], // 양수인을 못 찾아 철거로 결정
  ['staff.inform', 'done', 'all'],
  ['contracts.platforms', 'doing', 0], // 배달앱 2곳, 스마트스토어 원두 판매
  ['contracts.rentals', 'doing', 0], // 제빙기 렌탈 위약금 확인 중
  ['disposal.inventory-list', 'doing', 0],
  ['disposal.used-oil', 'skipped', 0], // 튀김 메뉴 없음 → '해당 없음' 시연
  ['demolition.get-quotes', 'done', 'all'], // 견적 3곳: 650만 / 720만 / 800만 원
  // 철거비 지원 신청(demolition.apply-support)·철거 업체 계약(demolition.contract)은 일부러 비워 둔다 → 순서 경고 시연
]

export function buildDemoRoadmapProgress(): RoadmapProgress {
  const progress: Record<string, { status: ItemStatus; updatedAt: string; checked: string[] }> = {}
  for (const [id, status, count] of ROADMAP_STATES) {
    const checklist = ROADMAP_ITEMS.find((item) => item.id === id)?.detail.checklist ?? []
    progress[id] = { status, updatedAt: DEMO_BASE_DATE, checked: count === 'all' ? [...checklist] : checklist.slice(0, count) }
  }
  return progress
}

// ── 3. 지원제도 추가 질문 ──

export const DEMO_SUPPORT_EXTRA: SupportExtraInfo = {
  region: { sido: '서울특별시', sigungu: '마포구' },
  storeAreaPyeong: 15,
  annualSales: 110_000_000,
  closureStatus: 'planned',
}

// ── 4. 재무·세금 시뮬레이터 ──

/**
 * 재무 입력값. 재무 화면은 항목마다 금액·날짜를 하나씩 받으므로 파일의 값을 이렇게 맞췄다.
 * - 철거·원상복구 720만 원은 계약금(2/19)·잔금(2/26)을 나눌 수 없어 잔금 날짜(2/26)에 한 번에
 * - 원천세 30만 원은 '기타 지출'(3/10), 예상 세금은 부가세 폐업 확정신고 120만 원(3/25)
 * - 화면에 항목이 없어 넣지 못한 것: 운영 중 순현금(12월 +150만·1월 +100만·2월 +30만), 부가세 2기 180만 원(1/25),
 *   종합소득세 100만 원(2027-05-31) → 이 때문에 최대 부족액은 파일(214만 원)보다 100만 원 큰 314만 원으로 나온다
 * - 철거비 지원금 300만 원은 '확정 전 지원금'이라 그래프 계산에서 빠지고 따로 표시된다 (재무 화면 규칙)
 */
export function buildDemoFinanceState(): FinanceState {
  const base = createEmptyState()
  return {
    ...base,
    isDemo: true,
    updatedAt: DEMO_UPDATED_AT,
    profile: {
      businessType: 'individual',
      taxType: 'general',
      industry: '카페 (볕들카페, 가상)',
      closureDate: '2027-02-26',
      hasEmployees: true,
      isLeased: true,
    },
    inputs: {
      ...base.inputs,
      assets: {
        cash: 8_500_000,
        depositReturn: 30_000_000,
        equipmentSale: 4_860_000,
        inventorySale: 800_000,
        receivables: 1_200_000, // 단체 커피 납품 외상값 — 날짜 미정 → '미반영' 시연
      },
      expenses: {
        loanRepayment: 15_000_000,
        demolition: 7_200_000,
        unpaidRent: 2_200_000, // 3월분 월세
        employeeSettlement: 6_400_000, // 직원 2명 퇴직금
        contractPenalty: 650_000, // 인터넷·POS·제빙기 위약금 — 날짜 미정
        otherExpense: 300_000, // 원천세
        estimatedTax: 1_200_000, // 부가세 폐업 확정신고 (예상)
      },
      remainingLoan: 20_000_000,
      depositSettlement: {
        mode: 'detailed',
        contractDeposit: 30_000_000,
        deductions: { unpaidRent: 0, unpaidMaintenance: 0, restoration: 2_000_000, other: 0 },
        otherNote: '',
        // 원상복구 공제 200만 원과 철거비 720만 원은 따로 나가는 돈
        overlapDecisions: { restoration: 'separateCash' },
      },
      loanSettlement: {
        mode: 'detailed',
        loans: [
          {
            id: 'demo-bank',
            name: '은행 사업자대출',
            kind: 'business',
            principalBalance: 15_000_000,
            repayPrincipal: 15_000_000,
            interest: 0,
            fees: 0,
            repayDate: '2027-03-31',
            costDate: null,
            condition: 'lumpSum',
          },
          {
            id: 'demo-policy',
            name: '소상공인 정책자금',
            kind: 'policy',
            principalBalance: 20_000_000,
            repayPrincipal: 0, // 폐업 시 일시상환 유예 신청 → 남는 대출로 표시
            interest: 0,
            fees: 0,
            repayDate: null,
            costDate: null,
            condition: 'other',
          },
        ],
      },
      cashFlow: {
        asOfDate: DEMO_BASE_DATE,
        dates: {
          inventorySale: '2027-02-10',
          equipmentSale: '2027-02-15',
          demolition: '2027-02-26',
          otherExpense: '2027-03-10',
          employeeSettlement: '2027-03-12',
          unpaidRent: '2027-03-25',
          estimatedTax: '2027-03-25',
          depositReturn: '2027-03-31',
          subsidyPotential: '2027-04-15',
        },
        completed: {},
      },
    },
    integrations: {
      disposalItems: DEMO_DISPOSAL_ITEMS,
      subsidies: DEMO_SUBSIDIES,
    },
  }
}

/** 집기·시설 처분 (합계 4,860,000원) — 재무 '연동 데이터' 샘플 */
export const DEMO_DISPOSAL_ITEMS: FinanceState['integrations']['disposalItems'] = [
  { itemId: 'demo-espresso', itemName: '에스프레소 머신 2그룹', estimatedPrice: 2_400_000, actualSalePrice: null, status: 'listed' },
  { itemId: 'demo-grinder', itemName: '그라인더 2대', estimatedPrice: 700_000, actualSalePrice: null, status: 'listed' },
  { itemId: 'demo-ice', itemName: '제빙기', estimatedPrice: 600_000, actualSalePrice: null, status: 'pending' },
  { itemId: 'demo-showcase', itemName: '쇼케이스 냉장고', estimatedPrice: 760_000, actualSalePrice: null, status: 'reserved' },
  { itemId: 'demo-tables', itemName: '4인 테이블 5개·의자', estimatedPrice: 400_000, actualSalePrice: null, status: 'pending' },
]

/** 지원금 — 확정 전이라 재무 계산에서는 빠지고 따로 표시된다 */
export const DEMO_SUBSIDIES: FinanceState['integrations']['subsidies'] = [
  { programId: 'hope-return-demolition', programName: '희망리턴패키지 점포 철거비', expectedAmount: 3_000_000, status: 'eligible', receivedAmount: null },
]

// ── 5. 캘린더 (직접 등록한 일정) ──

/** 사장님이 직접 적어 둔 일정 — 업무 일정과 가게를 정리하며 챙기는 개인적인 일이 섞여 있다 */
export const DEMO_SCHEDULES: PersonalSchedule[] = [
  { title: '세무사님 만나기 — 폐업 부가세·종소세 물어볼 것 정리해 가기', date: '2026-12-10', category: 'finance', is_important: true, description: '통장 내역이랑 카드 매출 뽑아 가기' },
  { title: '사업정리 컨설팅 방문 상담', date: '2026-12-18', category: 'support', is_important: false, description: '궁금한 거 메모장에 미리 적어 두기' },
  { title: '마지막 크리스마스 영업 — 단골 쿠폰 마감 안내문 붙이기', date: '2026-12-24', category: 'other', is_important: false, description: '' },
  { title: '부모님께 가게 정리한다고 말씀드리기', date: '2027-01-03', category: 'other', is_important: false, description: '설 전에 직접 찾아뵙고' },
  { title: '건물주 사장님 면담 (원상복구 범위)', date: '2027-01-08', category: 'admin', is_important: true, description: '입점 때 찍어 둔 사진 챙기기' },
  { title: '아끼던 커피머신 보내는 날 — 중고 매입업체 방문', date: '2027-02-15', category: 'other', is_important: false, description: '그라인더 2대도 같이' },
  { title: '알바생 무현이 퇴사 선물 준비', date: '2027-02-22', category: 'other', is_important: true, description: '3년 동안 고마웠다고 손편지도 같이' },
  { title: '단골손님 감사 인사 & 직원들과 마지막 식사', date: '2027-02-27', category: 'other', is_important: false, description: '' },
].map((row, index) => ({
  ...row,
  category: row.category as PersonalSchedule['category'],
  id: `demo-schedule-${index + 1}`,
  completed: false,
  createdAt: DEMO_UPDATED_AT,
  updatedAt: DEMO_UPDATED_AT,
}))

// ── 6. 커뮤니티 (로컬 체험 모드용, DB는 scripts/community/seed-demo-posts.mjs) ──

interface DemoPostSource {
  key: string
  author: string
  category: 'sale' | 'buy' | 'qna' | 'free'
  tradeStatus: 'open' | 'reserved' | 'done' | null
  title: string
  body: string
  createdAt: string
  comments: { author: string; body: string; createdAt: string }[]
}

export const DEMO_COMMUNITY_SOURCE = communityData as { users: { key: string; nickname: string }[]; posts: DemoPostSource[] }

export function buildDemoCommunity(): { posts: Post[]; comments: Comment[] } {
  const users = new Map(DEMO_COMMUNITY_SOURCE.users.map((user) => [user.key, { id: `demo-user-${user.key}`, name: user.nickname }]))
  const author = (key: string) => users.get(key) ?? { id: `demo-user-${key}`, name: key }
  const iso = (value: string) => new Date(value).toISOString()
  const posts: Post[] = []
  const comments: Comment[] = []
  for (const source of DEMO_COMMUNITY_SOURCE.posts) {
    const id = `demo-post-${source.key}`
    posts.push({
      id,
      category: source.category === 'qna' ? 'qa' : source.category,
      title: source.title,
      body: source.body,
      images: [],
      author: author(source.author),
      // 로컬 화면에는 '예약 중'이 없어 done만 마감(closed), 나머지는 거래 중
      status: source.tradeStatus === null ? null : source.tradeStatus === 'done' ? 'closed' : 'open',
      createdAt: iso(source.createdAt),
      updatedAt: iso(source.createdAt),
    })
    source.comments.forEach((comment, index) => {
      comments.push({ id: `${id}-comment-${index + 1}`, postId: id, author: author(comment.author), body: comment.body, createdAt: iso(comment.createdAt) })
    })
  }
  return { posts, comments }
}
