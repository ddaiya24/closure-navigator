import type { Metadata } from 'next'
import { FinanceWithSupport } from '@/components/support'
import { loadStructuredPrograms } from '@/lib/support/server/loadStructuredPrograms'

export const metadata: Metadata = {
  title: '재무·세금 시뮬레이터 · Feather Close',
}

// 서버 컴포넌트. 실제 화면과 상태(localStorage)는 클라이언트 컴포넌트 FinancePage가 담당한다.
// 지원제도 화면의 '확정된 지원제도' 예상 금액을 지원금으로 넘긴다 (2026-12-05)
export default async function FinanceRoute() {
  return <FinanceWithSupport structured={await loadStructuredPrograms()} />
}
