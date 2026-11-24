import type { Diagnosis } from './types'

/**
 * 진단 정보 판단 함수 (공용).
 * 새 필드가 있으면 그것을 쓰고, 없는 예전 데이터는 기존 필드로 판단한다.
 */

/** 직원이 있는지. hasEmployees가 있으면 그 값, 없으면 employeeCount > 0 */
export function hasEmployees(d: Diagnosis): boolean {
  return d.hasEmployees ?? d.employeeCount > 0
}

/**
 * 오프라인 점포가 있는지.
 * storeType이 있으면 그 값, 없으면 임차 중이거나 온라인판매가 아닌 업종이면 점포로 본다.
 */
export function hasPhysicalStore(d: Diagnosis): boolean {
  if (d.storeType) return d.storeType === 'store'
  return d.isLeased || d.industry !== 'online'
}
