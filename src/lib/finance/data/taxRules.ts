import type { OfficialLink, TaxFilingId, TaxRule } from '../types/tax'

/**
 * 세금 신고 가이드 규칙.
 * 검증되지 않은 세율·세액·감면 요건은 넣지 않는다.
 * 세부 요건이 다양한 항목은 needsOfficialCheck = true 로 '공식 자료 확인 필요'를 표시한다.
 */

export const LINKS = {
  nts: { label: '국세청', url: 'https://www.nts.go.kr' },
  hometax: { label: '홈택스', url: 'https://www.hometax.go.kr' },
  vatLaw: { label: '부가가치세법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/부가가치세법' },
  incomeTaxLaw: { label: '소득세법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/소득세법' },
  basicLaw: { label: '국세기본법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/국세기본법' },
  corpTaxLaw: { label: '법인세법 (국가법령정보센터)', url: 'https://www.law.go.kr/법령/법인세법' },
} satisfies Record<string, OfficialLink>

export const TAX_RULES: Record<TaxFilingId, TaxRule> = {
  businessClosureReport: {
    id: 'businessClosureReport',
    name: '사업자 폐업 신고',
    target: '모든 사업자',
    documents: ['폐업신고서 (홈택스 온라인 신청 가능)', '신분증', '대리 신청 시 위임장'],
    cautions: [
      '폐업 신고일과 실제 폐업일(영업 종료일)을 혼동하지 않도록 정리해 두세요.',
      '인허가 업종은 관할 지자체 영업 폐업 신고가 별도로 필요할 수 있습니다.',
      '신고 기한·방법의 세부 사항은 공식 자료를 확인하세요.',
    ],
    links: [LINKS.hometax, LINKS.nts],
    needsOfficialCheck: true,
  },
  vatClosureReturn: {
    id: 'vatClosureReturn',
    name: '폐업 부가가치세 확정신고',
    target: '일반과세자 · 간이과세자',
    documents: [
      '매출·매입 세금계산서 및 계산서 내역',
      '신용카드·현금영수증 매출 및 매입 자료',
      '폐업 시점의 재고·집기 등 잔존재화 목록',
      '사업용 계좌 거래 내역',
    ],
    cautions: [
      '폐업일이 속한 과세기간 개시일부터 폐업일까지의 거래가 신고 대상입니다.',
      '기본 법정기한은 폐업일이 속하는 달의 다음 달 25일입니다.',
      '음력 공휴일·대체공휴일 등은 자동 보정되지 않으므로 홈택스에서 최종 기한을 확인하세요.',
    ],
    links: [LINKS.hometax, LINKS.nts, LINKS.vatLaw],
    needsOfficialCheck: false,
  },
  remainingGoodsVat: {
    id: 'remainingGoodsVat',
    name: '폐업 시 잔존재화 부가가치세 검토',
    target: '매입세액 공제를 받은 재고·집기가 남아 있는 사업자',
    documents: [
      '폐업일 기준 재고·집기·시설 목록',
      '각 자산의 취득일·취득가액',
      '매입세액 공제 여부 확인 자료',
    ],
    cautions: [
      '폐업 시 남아 있는 재화 중 매입세액 공제를 받은 것은 자기에게 공급한 것으로 보아 부가가치세가 과세될 수 있습니다.',
      '과세표준 계산 방법(감가상각자산 등)은 자산 종류·경과 기간에 따라 다르므로 공식 자료 또는 세무 전문가 확인이 필요합니다.',
      '사진 인식 모듈의 물품 목록을 잔존재화 목록 작성에 활용할 수 있습니다.',
    ],
    links: [LINKS.vatLaw, LINKS.nts],
    needsOfficialCheck: true,
  },
  globalIncomeTax: {
    id: 'globalIncomeTax',
    name: '종합소득세 신고',
    target: '개인사업자',
    documents: [
      '폐업 연도 사업소득 장부 또는 수입·경비 증빙',
      '부가가치세 신고 자료',
      '다른 소득(근로·금융 등)이 있는 경우 해당 소득 자료',
    ],
    cautions: [
      '폐업했더라도 폐업한 해에 발생한 사업소득은 원칙적으로 다음 해 5월에 신고합니다.',
      '성실신고확인대상자 등은 신고 기간이 다를 수 있으므로 공식 자료를 확인하세요.',
      '세액·공제·감면은 개인별로 달라 이 화면에서 계산하지 않습니다.',
    ],
    links: [LINKS.hometax, LINKS.nts, LINKS.incomeTaxLaw],
    needsOfficialCheck: false,
  },
  corporateTax: {
    id: 'corporateTax',
    name: '법인세 및 청산 관련 신고',
    target: '법인사업자',
    documents: ['법인 결산 자료', '해산·청산 관련 서류'],
    cautions: [
      '법인은 해산·청산 절차에 따라 신고 의무와 기한이 개인사업자와 다릅니다.',
      '이 시뮬레이터는 법인 세무 일정을 계산하지 않습니다. 세무 전문가 검토가 필요합니다.',
    ],
    links: [LINKS.nts, LINKS.corpTaxLaw],
    needsOfficialCheck: true,
  },
  withholdingTax: {
    id: 'withholdingTax',
    name: '원천세 신고 · 지급명세서 제출 확인',
    target: '직원(근로자)이 있는 사업자',
    documents: ['급여대장', '퇴직금 지급 내역', '근로계약서', '일용근로자 지급 내역 (해당 시)'],
    cautions: [
      '마지막 급여·퇴직금 지급분에 대한 원천징수 신고가 필요합니다.',
      '원천세·지급명세서 기한은 지급 시기, 소득 종류, 반기납부 특례 여부 등에 따라 달라집니다.',
      '정보가 부족하여 날짜를 자동 계산하지 않습니다. 홈택스 또는 세무 전문가와 확인하세요.',
      '4대 보험 상실 신고는 세금 신고와 별도로 진행해야 합니다.',
    ],
    links: [LINKS.hometax, LINKS.nts, LINKS.incomeTaxLaw],
    needsOfficialCheck: true,
  },
  exemptBusinessReport: {
    id: 'exemptBusinessReport',
    name: '면세사업자 신고 검토',
    target: '면세사업자',
    documents: ['수입금액 증빙', '매입 계산서·영수증'],
    cautions: [
      '면세사업자는 부가가치세 확정신고 대상이 아니며, 별도의 신고(사업장현황신고 등) 의무를 확인해야 합니다.',
      '폐업 시 적용 기한은 이 시뮬레이터에서 계산하지 않습니다.',
    ],
    links: [LINKS.hometax, LINKS.nts],
    needsOfficialCheck: true,
  },
}
