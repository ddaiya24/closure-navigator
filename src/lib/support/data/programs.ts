/**
 * 주요 지원제도 데이터 (직접 입력, origin: 'manual').
 *
 * 원칙: 자격 조건·금액·서류는 확인된 것만 넣는다. 확인되지 않은 값은 null(또는 빈 배열)로 두고
 * "TODO: 2026년 공고에서 확인 필요" 주석을 단다. 확인되지 않은 값이 남은 제도는 needsReview: true.
 * 언론 보도·2차 자료로만 확인한 값은 넣되, 문구나 주석에 출처(언론 보도 등)를 함께 적는다.
 *
 * 로드맵 단계·항목 ID는 로드맵 공개 API의 타입(StageId, RoadmapItemId)으로 검사한다.
 * 오타가 있으면 타입 검사에서, 로드맵에서 항목이 사라지면 programs.test.ts에서 걸린다.
 */
import type { RoadmapItemId, StageId } from '@/lib/roadmap'
import type { SupportBasis, SupportProgram } from './types'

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

/* ───────── 근거 공고 ───────── */

/**
 * 원스톱폐업지원 공고 (사업정리컨설팅·점포철거비·법률자문·채무조정).
 * 공단 사이트에서 원문이 직접 열리지 않아 공고 전문 사본으로 확인함 (공고 번호·첨부파일 이름·날짜 일치).
 * 소상공인24의 hwp 원문으로 최종 확인할 것.
 */
const ONESTOP_BASIS: SupportBasis = {
  asOf: AS_OF,
  sourceUrl: 'https://www.sbiz24.kr/#/pbanc/567',
  sourceTitle: '2026년 희망리턴패키지 원스톱폐업지원 소상공인 모집 공고 (소상공인시장진흥공단, 2026.1.19)',
}

const ONESTOP_APPLY = {
  where: '소상공인24(sbiz24.kr) 또는 희망리턴패키지 누리집(hope.sbiz.or.kr), 상담 전화 1357',
  url: 'https://www.sbiz24.kr',
} as const

/** 원스톱폐업지원 공통 자격 중 진단 정보로 판정할 수 없는 조건 (공고 요약) */
const ONESTOP_COMMON_CONDITIONS = [
  '「소상공인기본법」 제2조에 따른 폐업(예정) 소상공인',
  '이미 폐업했다면 폐업일이 2023년 1월 1일 이후',
  '운영 기간 60일 이상 (이미 폐업: 개업일~폐업일, 폐업 예정: 개업일~신청일)',
  '지원 제외 업종이 아닐 것',
]

export const SUPPORT_PROGRAMS: SupportProgram[] = [
  {
    id: 'hope-return-demolition',
    name: '희망리턴패키지 점포 철거비',
    provider: '소상공인시장진흥공단',
    category: 'closure',
    rules: [
      // 진단 정보는 유상/무상 임차를 구분하지 않는다 → 무상 임차 제외는 아래 조건 원문으로 확인
      { id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임대차계약으로 운영한 사업장' },
    ],
    // 공고 내용을 요약한 문장이다. 원문 문장은 hwp 공고로 확인할 것
    unmappedConditions: [
      ...ONESTOP_COMMON_CONDITIONS,
      '유상 임대차계약으로 운영한 사업장일 것 (자가 건물(지분 일부 포함)·무상 임차 사업장 제외)',
      '점포철거비를 이미 받은 적이 없을 것 (1인 1회)',
      '건축물대장상 주거용도 공간(민박은 가능)·가설건축물·무허가 건축물이 아닐 것',
      '유사한 정부·지자체 사업을 받지 않았을 것',
      '단순 사업장 이전이나 같은 장소 재창업이 아닐 것 (수혜일부터 3년)',
      '비영리사업자·비영리법인이 아닐 것',
      '국세청에 사업자등록된 업체가 철거할 것 (직접 철거는 지원 불가)',
    ],
    benefit: {
      summary:
        '점포 철거·원상복구 비용 지원: 2025년 7월 11일 이후 폐업은 최대 600만 원, ' +
        '2023년 1월 1일~2025년 7월 10일 폐업은 최대 400만 원 (부가세 제외, 전자세금계산서 공급가액만 인정). ' +
        '원스톱폐업지원의 다른 항목과 중복 신청 가능',
      // 폐업 예정자는 2025.7.11 이후 폐업에 해당하므로 600만 원 기준
      maxAmount: 6_000_000,
      // 2025.7.11 이후 폐업분은 공고에 평당 단가가 없다 (2025.7.10 이전 폐업분만 전용면적 3.3㎡당 20만 원 이내)
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.decide,
      title: '희망리턴패키지 점포 철거비 신청하기',
      // 철거 공사를 시작하기 전에 신청해야 한다
      mustBeforeItemIds: [ROADMAP_ITEM.demolitionContract, ROADMAP_ITEM.demolitionProceed],
      // 공고에 '폐업 후 며칠 이내' 같은 신청 기한은 없다 (예산 소진 시 마감)
    },
    apply: {
      where: ONESTOP_APPLY.where,
      url: ONESTOP_APPLY.url,
      steps: [
        '소상공인24에서 신청서류 제출 (1차)',
        '적격 심사 (1차)',
        '철거·폐업',
        '정산서류 제출 (2차)',
        '정산서류 검토 후 비용 지급',
        '현장 점검',
        '이미 철거했다면: 1차·2차 서류를 함께 제출 → 일괄 검토 → 비용 지급 → 현장 점검',
      ],
      documents: [
        '신청서 및 체크리스트',
        '개인정보 수집·이용 동의서',
        '사업자등록증명원 (이미 폐업했다면 폐업사실증명원)',
        '소상공인 증빙서류 (매출액·상시근로자 확인서류)',
        '신청 시: 임대차계약서 (또는 다른 형태의 임대차계약서)',
        '신청 시: 건축물대장',
        '신청 시: 영업신고증 (필요한 경우)',
        '정산 시: 공사내역서',
        '정산 시: 전자세금계산서 또는 카드전표',
        '정산 시: 이체확인증 또는 카드대금 완납확인증 (이용대금명세서)',
        '정산 시: 철거 전·후 사진',
      ],
    },
    recruitNote: '2026년 1월 ~ 예산 소진 시',
    region: '전국',
    basis: ONESTOP_BASIS,
    origin: 'manual',
    announcementKeywords: [['희망리턴', '원스톱'], ['희망리턴', '철거']],
    // 공고 원문(hwp) 대조 전이라 검토 필요로 둔다
    needsReview: true,
  },
  {
    id: 'hope-return-consulting',
    name: '희망리턴패키지 사업정리 컨설팅',
    provider: '소상공인시장진흥공단',
    category: 'closure',
    rules: [],
    unmappedConditions: [
      ...ONESTOP_COMMON_CONDITIONS,
      '폐업(예정) 업종과 비슷한 업종에 대한 컨설팅이나 취업 관련 컨설팅은 지원하지 않음',
      '세무 분야 신고대행(종합소득세·부가가치세 등)은 이미 폐업한 사람만 지원',
    ],
    benefit: {
      summary:
        '전문가 1:1 대면 컨설팅 무료 제공 (재기전략·세무·부동산·직무직능·심리 중 최대 3개 분야). ' +
        '현금 지원은 없음. 원스톱폐업지원의 다른 항목과 중복 신청 가능',
      // 현금 지원이 없는 제도
      maxAmount: null,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.decide,
      title: '희망리턴패키지 사업정리 컨설팅 신청하기',
      // 공고에 개인별 신청 기한은 없다 (예산 소진 시 마감)
    },
    apply: {
      where: ONESTOP_APPLY.where,
      url: 'https://hope.sbiz.or.kr',
      steps: ['희망리턴패키지 누리집에서 온라인 신청', '공단이 지원 대상 요건 확인', '컨설턴트가 분야별 컨설팅 진행'],
      documents: [
        '신청서 및 체크리스트',
        '개인정보 수집·이용·제공 동의서',
        '사업자등록증명원 또는 폐업사실증명원',
        '소상공인 증빙서류 (매출액·상시근로자 확인서류)',
        '공동사업자: 세무서 사실증명원',
      ],
    },
    recruitNote: '2026년 1월 ~ 예산 소진 시',
    region: '전국',
    basis: ONESTOP_BASIS,
    origin: 'manual',
    announcementKeywords: [['희망리턴', '원스톱'], ['희망리턴', '컨설팅']],
    // 공고 원문(hwp) 대조 전이라 검토 필요로 둔다
    needsReview: true,
  },
  {
    id: 'hope-return-reemployment-allowance',
    name: '희망리턴패키지 재취업 지원 (전직장려수당)',
    provider: '소상공인시장진흥공단',
    category: 'reemployment',
    // 수당은 1차·2차 모두 신청인 명의의 모든 사업체가 폐업 상태여야 한다 (공고 원문)
    rules: [
      { id: 'closed', field: 'closureStatus', op: 'eq', value: 'closed', label: '신청인 명의의 모든 사업체가 폐업 상태' },
    ],
    unmappedConditions: [
      '취업 의사가 있는 폐업(예정) 소상공인',
      '만 15세 이상 ~ 만 69세 이하',
      '1차·2차 모두 신청인 명의의 모든 사업체가 폐업 상태일 것',
      '2차: 취업한 사업장에서 상시직으로 고용보험에 가입하고 60일 이상 근속',
      '심화교육을 수료하기 전에 이미 취업한 사람은 받을 수 없음',
      '최근 3년 안에 전직장려수당을 받은 적이 있으면 받을 수 없음',
      '소상공인 본인의 배우자는 받을 수 없음 (배우자는 취업교육만 참여 가능)',
      // 아래 두 조건은 공고 원문에서 다시 확인하지 못한 값 (언론 보도: 동행일보, 서울신문 2026.10.29)
      '폐업일이 2023년 1월 1일 이후 (언론 보도)',
      '심화교육 전에 온라인 기초교육 수료 필수: 소상공인지식배움터에서 10시간 이상 수강하고 학업성취도 평가 통과, 전년도 수료자는 면제 (언론 보도)',
    ],
    benefit: {
      // '심화교육 30시간'과 교육참여수당 35만 원은 언론 보도(동행일보, 이코노미스트)로만 확인한 값
      summary:
        '전직장려수당 최대 100만 원: 1차 60만 원(심화교육 수료), 2차 40만 원(취업 후 상시직 고용보험 가입 60일 이상 근속). ' +
        '별도로 심화교육(30시간) 수료 시 교육참여수당 35만 원 (합계 최대 135만 원, 언론 보도). ' +
        '취업 교육(기초+심화)·심리회복 프로그램, 국민취업지원제도 참여 연계',
      maxAmount: 1_000_000,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '전직장려수당 신청하기',
      // 신청 기한은 폐업일이 아니라 심화교육 수료일·1차 지급일 기준이라 deadlineRule로 적을 수 없다 → 신청 순서에 적음
      //   1차: 심화교육 수료일부터 12개월 이내 / 2차: 1차 수당 지급일부터 36개월 이내 (공고 원문)
      //   ('기초교육 수료일부터 14개월 이내'는 2024년 업무편람의 옛 기준이라 쓰지 않는다)
    },
    apply: {
      where: '소상공인24(sbiz24.kr), 문의 소상공인 통합콜센터 1533-0100 / 중소기업통합콜센터 1357',
      url: 'https://www.sbiz24.kr',
      // 공고에 수당 신청 경로는 따로 없다 (일반 신청 방법은 소상공인24 온라인 신청뿐).
      // 아래 순서는 언론 보도(서울신문, 이코노미스트) 기준이고, 신청 기한만 공고 원문 값이다
      steps: [
        '소상공인지식배움터에서 온라인 기초교육 수료',
        "소상공인24에서 심화교육 신청 ('지원사업조회 및 신청' → '소진공 공고조회 및 신청' → '심화교육' 검색)",
        '심화교육 수료 후 1차 수당 신청 (수료일부터 12개월 이내)',
        '취업해 상시직 고용보험 가입 후 60일 이상 근속하면 2차 수당 신청 (1차 수당 지급일부터 36개월 이내)',
      ],
      documents: [
        '1·2차 공통: 신청서 (온라인 작성)',
        '1·2차 공통: 개인정보 수집·이용·제공 동의서 (온라인 작성)',
        '1·2차 공통: 폐업사실증명원 (세무서 또는 국세청 홈택스)',
        '1·2차 공통: 사실증명 총사업자등록내역 (세무서 또는 홈택스, 신청일 기준 30일 이내 발급)',
        '1·2차 공통: 신청인 본인 명의 통장 사본',
        '2차 추가: 현재 직장의 근로계약서 (이미 퇴사했다면 그 회사의 경력증명서)',
        '2차 추가: 고용보험 피보험자격 이력내역서 (전체 이력, 직종명 코드 포함, 근로복지공단 고용·산재보험 토탈서비스 total.kcomwel.or.kr 발급, 일용직·특수고용직 불인정)',
      ],
    },
    recruitNote: '2026년 1월 ~ 예산 소진 시 (예산이 일찍 소진되면 연중 조기 마감)',
    region: '전국',
    basis: {
      asOf: AS_OF,
      // 공고 원문 PDF(2026.1.19)로 자격·기한·서류를 확인함. 주소는 같은 공고의 기업마당 게시(수정 공고 2026.1.21)
      // 신청 순서, 기초교육 조건, 폐업일 조건, 교육참여수당은 아직 언론 보도 기준
      sourceUrl: 'https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId=PBLN_000000000117673',
      sourceTitle: '2026 희망리턴패키지 특화취업지원 소상공인 모집 공고 (소상공인시장진흥공단, 2026.1.19) + 일부 언론 보도',
    },
    origin: 'manual',
    announcementKeywords: [['전직장려수당'], ['희망리턴', '재취업']],
    // 언론 보도 기준 값이 남아 있어 검토 필요로 둔다
    needsReview: true,
  },
  {
    id: 'hope-return-restartup',
    name: '희망리턴패키지 재창업 지원 (재기사업화)',
    provider: '소상공인시장진흥공단·한국생산성본부',
    category: 'restartup',
    rules: [{ id: 'closed', field: 'closureStatus', op: 'eq', value: 'closed', label: '이미 폐업한 소상공인' }],
    unmappedConditions: [
      '재창업: 폐업 후 공고 마감일까지 사업자등록을 하지 않은 소상공인 (업태를 바꿔 다른 업종으로 재창업하는 업종전환 포함)',
      '창업도약: 공고일 기준 폐업 후 재창업한 지 1년 미만인 소상공인 (먼저 폐업하고 재창업)',
      '새출발기금 연계: 새출발기금 채무조정 약정을 맺고 채무조정 정보가 등록된 사람으로, 공고 마감일까지 사업자등록이 없고 협약 기간 안에 재창업할 수 있는 사람 (협약일 전에 사업자등록을 하면 자격 상실)',
    ],
    benefit: {
      // TODO: 2026년 공고에서 확인 필요 — 국비·자부담 비율 (첨부 공고문에만 있음)
      summary: '경영진단·멘토링, 사업화자금 최대 2,000만 원(심사), 교육(사전+실전). 자부담이 있을 수 있음(비율 미확인)',
      maxAmount: 20_000_000,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '재기사업화 지원 신청하기',
      // 폐업일 기준 기한이 아니라 공고 모집 기간(recruitPeriod)으로 마감한다
    },
    apply: {
      where: '희망리턴패키지 누리집 공고 목록(sbiz.or.kr), 문의 한국생산성본부 1544-4832',
      url: 'https://www.sbiz.or.kr/nhrp/pblanc/pblancList.do',
      steps: [
        '온라인 신청 및 경영진단',
        '사전교육 (3월~)',
        '선정평가 (4월~)',
        '최종 선정 및 협약 (4~5월)',
        '사업 추진 (협약일 ~ 2026.11.13)',
      ],
      // TODO: 2026년 공고에서 확인 필요 — 제출 서류 (첨부된 hwp 공고문에만 있음)
      documents: [],
    },
    recruitPeriod: { start: '2026-01-30', end: '2026-02-27' },
    // 633개 업체 조기 마감 문구는 공고 페이지에서 새출발기금 연계 트랙 설명 바로 뒤에 있어 전체 기준인지 불분명
    recruitNote: '2026.1.30(금) 10:00 ~ 2.27(금) 17:00, 모집 인원이 차면 조기 마감 (2026년 모집 종료)',
    region: '전국',
    basis: {
      asOf: AS_OF,
      sourceUrl: 'https://www.kpc.or.kr/kpc/PTWHP004_recruit_view.do?npno=112',
      sourceTitle: '2026년 희망리턴패키지 재기사업화 지원 소상공인 모집공고 (소상공인시장진흥공단·한국생산성본부)',
    },
    origin: 'manual',
    announcementKeywords: [['희망리턴', '재기사업화']],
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
    // 공제 약관(2017.9.1 시행판) 기준. 최신 약관(2026.7.1 시행)은 노란우산 약관 페이지에서 다시 확인할 것
    unmappedConditions: [
      '개인사업자의 폐업 또는 법인의 폐업·해산이 공제사유',
      '현물출자나 배우자·자녀에게 사업을 넘겨서 폐업한 경우는 공제사유에서 제외',
      '사업자등록 없이 영업한 소상공인은 사업자등록을 했던 경우에만 폐업이 공제사유로 인정',
    ],
    benefit: {
      // 이율 숫자는 분기마다 바뀌므로 넣지 않는다
      summary:
        '정해진 지원금이 아니라 본인이 낸 부금에 이자를 붙여 돌려받아요 (부금 납부 6회 이하면 낸 부금만). ' +
        '공제금은 압류가 금지되고 퇴직소득으로 과세돼요. 청구권 소멸시효는 5년이에요 (2026.6.3 시행)',
      maxAmount: null,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '노란우산 공제금 청구하기',
      // 청구권 소멸시효 5년(2026.6.3 시행, 중기부 발표 보도)은 기산점을 확인하지 못해 deadlineRule로 넣지 않았다
    },
    apply: {
      where: '노란우산 누리집(8899.or.kr) 내 공제 → 공제금지급 신청',
      url: 'https://www.8899.or.kr',
      steps: [
        '노란우산 누리집에 로그인해 내 공제 → 공제금지급 신청',
        '구비서류 제출',
        // 지급 기한은 2017.9.1 시행 약관 기준
        '서류 접수일부터 3영업일 이내 일시금으로 지급 (사유 조사가 필요하면 10영업일 이내)',
        '만 60세 이상이고 대출 상계 후 수령액이 1천만 원 이상이면 분할 지급 선택 가능',
      ],
      documents: [
        '공제금·중간정산금·해약환급금 청구서',
        '청구자 신분증 사본',
        '공제금 수령계좌 통장 사본 (기존 공제거래계좌가 아닌 경우)',
        '폐업사실증명 (법인은 해산이 명시된 법인 등기사항전부증명서)',
      ],
    },
    region: '전국',
    basis: {
      asOf: AS_OF,
      sourceUrl: 'https://www.8899.or.kr/cmnsCnts/view?menuId=C080401010',
      sourceTitle: '노란우산 공제금 안내 (중소기업중앙회)',
    },
    origin: 'manual',
    needsReview: true,
  },
  {
    id: 'self-employed-unemployment-benefit',
    name: '자영업자 고용보험 실업급여',
    provider: '고용노동부 (가입: 근로복지공단 / 신청: 고용센터)',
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
    unmappedConditions: [
      '폐업일 이전 24개월 동안 1년 이상 보험료를 냈을 것',
      '전년 대비 매출액 20% 감소, 건강 악화, 자연재해 등 부득이한 사유로 폐업했을 것',
      '근로 의사와 능력을 가지고 적극적으로 재취업 활동을 할 것',
      '법령 위반에 따른 허가 취소·영업정지, 방화 등 본인의 중대한 귀책, 자기 사정으로 폐업한 경우 수급자격이 제한될 수 있음',
      '체납한 보험료가 있으면 연체금까지 모두 내야 받을 수 있음',
    ],
    benefit: {
      // 등급별 기준보수 표는 공식 확인이 안 되어 금액 예시는 넣지 않는다
      summary:
        '기초일액(기준보수 ÷ 30)의 60%를 가입 기간에 따라 120~210일 지급 ' +
        '(1년 이상 3년 미만 120일, 3년 이상 5년 미만 150일, 5년 이상 10년 미만 180일, 10년 이상 210일). ' +
        '폐업일 다음 날부터 12개월이 지나면 남은 날수가 있어도 받을 수 없어요',
      maxAmount: null,
      perPyeong: null,
    },
    timing: {
      stageId: STAGE.after,
      title: '자영업자 실업급여 신청하기',
      // 폐업일 다음 날부터 12개월이 지나면 남은 날수가 있어도 받을 수 없다 (2차 자료로 확인, 고용보험법 제48조 대조 전).
      // 수급기간의 끝이므로 신청은 이보다 훨씬 일찍 해야 한다
      deadlineRule: { base: 'closureDate', kind: 'offsetMonths', value: 12, shift: 'backward' },
    },
    apply: {
      // 고용보험 누리집(ei.go.kr)은 고용24로 연결된다 (2026-11-18 확인)
      where: '관할 고용센터 (고용24 work24.go.kr)',
      url: 'https://www.work24.go.kr',
      steps: [
        '폐업 후 고용센터에 구직 등록',
        '자영업자 수급자격 인정신청서 제출',
        '재취업 활동 필요 기간에 따라 1~4주 간격으로 고용센터가 지정한 날에 출석해 취업 상담과 실업 인정',
      ],
      documents: [
        '자영업자 수급자격 인정신청서 (고용보험법 시행규칙 별지 제75호의2서식)',
        '폐업신고서',
        '폐업 사유를 입증하는 자료 (매출·비용 증빙자료, 부가가치세 신고서 등)',
        '신분증',
      ],
    },
    region: '전국',
    basis: {
      asOf: AS_OF,
      sourceUrl: 'https://www.korea.kr/news/policyNewsView.do?newsId=148959724',
      sourceTitle: '혹시 모를 내일을 위해! 농업인(자영업자) 고용보험 (정책브리핑, 2026.2.20)',
    },
    origin: 'manual',
    needsReview: true,
  },
]
