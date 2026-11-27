import type { Metadata } from 'next'
import { DisposalPage } from '@/components/disposal'

export const metadata: Metadata = {
  title: '처분 물품 정리 · Feather Close',
}

// 서버 컴포넌트. 실제 화면과 상태(localStorage)는 클라이언트 컴포넌트 DisposalPage가 담당한다.
export default function DisposalRoute() {
  return <DisposalPage />
}
