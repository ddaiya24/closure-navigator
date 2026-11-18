/**
 * 재무·세금 모듈의 서버 안전(React·브라우저 API 비의존) 공개 API.
 * 서버 컴포넌트, Route Handler, 다른 팀원 모듈에서 계산 로직만 필요할 때 여기서 import 한다.
 */
export { calculateFinance, netCashLabel } from './utils/financeCalculator'
export { buildTaxFilings, toCalendarEvents } from './utils/taxDeadlineCalculator'
export { summarizeDisposal, summarizeSubsidies } from './utils/integrationCalculator'
export { createLocalStorageRepository, type FinanceRepository, type FinanceState } from './services/financeStorage'
export type * from './types/finance'
export type * from './types/tax'
export type * from './types/scenario'
export type * from './types/integrations'
