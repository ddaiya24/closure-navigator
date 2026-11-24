import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/shared/routes'

// 팀 공통 홈 화면이 정해질 때까지 진단부터 시작하는 로드맵으로 보낸다 (2026-11-24 main 통합)
export default function Home() {
  redirect(ROUTES.roadmap)
}
