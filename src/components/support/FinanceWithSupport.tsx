'use client'

import { useMemo } from 'react'
import { FinancePage } from '@/components/finance'
import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import { toSubsidyRecords } from '@/lib/support/logic/toSubsidyRecords'
import { useSupportOverview } from './hooks/useSupportOverview'

/**
 * 지원제도 매칭 결과를 지원금으로 넘긴 재무·세금 시뮬레이터 화면 (/finance, 2026-12-05).
 * 재무와는 공개 API(FinancePage의 subsidies)로만 연결한다.
 * '확정된 지원제도'(받을 수 있음 + 사용자가 확정한 제도)의 예상 금액이 '지급 확정'으로 들어가 남는 돈에 더해진다.
 * 진단 정보가 없으면(서버 렌더링 중 포함) 넘기지 않아 재무 화면의 샘플 지원금을 그대로 쓸 수 있다.
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 읽어 넘김). 없으면 직접 입력한 제도만
 */
export function FinanceWithSupport({ structured }: { structured?: readonly StructuredProgramEntry[] }) {
  const { estimate } = useSupportOverview(structured)
  const subsidies = useMemo(() => (estimate ? toSubsidyRecords(estimate) : undefined), [estimate])
  return <FinancePage subsidies={subsidies} />
}
