import { redirect } from 'next/navigation'

// 재무 모듈 단독 실행용. 팀 공통 홈 화면이 확정되면 교체한다.
export default function Home() {
  redirect('/finance')
}
