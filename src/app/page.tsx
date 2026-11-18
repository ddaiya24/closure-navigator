import { redirect } from 'next/navigation'
import { ROUTES } from '../shared/routes'

// 홈 화면은 팀 통합 때 만든다. 그 전까지는 로드맵으로 보낸다
export default function Home() {
  redirect(ROUTES.roadmap)
}
