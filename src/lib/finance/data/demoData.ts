import type { FinanceState } from '../services/financeStorage'
import type { DisposalItem, SubsidyRecord } from '../types/integrations'
import { DEMO_DISPOSAL_ITEMS, DEMO_SUBSIDIES, buildDemoFinanceState } from '@/lib/shared/demo/scenario'

/**
 * 화면 데모 데이터 = 발표용 가상 사례 '볕들카페' (2026-12-03 교체, 실제 사업장 정보가 아님).
 * 값은 src/lib/shared/demo/scenario.ts 한 곳에서 관리한다. 계산 테스트용 고정값은 __tests__/fixtures.ts
 */
export function createDemoState(): FinanceState {
  return buildDemoFinanceState()
}

/** 연동 확인용 샘플 (사진 인식 결과) — 가상 사례의 집기 목록 */
export const SAMPLE_DISPOSAL_ITEMS: DisposalItem[] = DEMO_DISPOSAL_ITEMS

/** 연동 확인용 샘플 (지원제도 매칭 결과) — 가상 사례의 철거비 지원 */
export const SAMPLE_SUBSIDIES: SubsidyRecord[] = DEMO_SUBSIDIES
