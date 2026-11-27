import type { Metadata } from 'next'
import { FinancePage } from '@/components/finance'

export const metadata: Metadata = {
  title: '재무·세금 시뮬레이터 · Feather Close',
}

// 서버 컴포넌트. 실제 화면과 상태(localStorage)는 클라이언트 컴포넌트 FinancePage가 담당한다.
export default function FinanceRoute() {
  return <FinancePage />
}
