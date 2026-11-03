import { FinancePage } from './features/finance'

// 재무·세금 모듈 단독 실행용. 팀 앱 통합 시 라우터에서 FinancePage를 마운트한다.
export default function App() {
  return <FinancePage />
}
