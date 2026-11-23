import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/shared/routes'

// 사진 기능 단독 실행용. 팀 공통 홈 화면이 확정되면 교체한다.
export default function Home() {
  redirect(ROUTES.disposal)
}
