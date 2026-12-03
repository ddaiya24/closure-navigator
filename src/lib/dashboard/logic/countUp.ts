/**
 * 대시보드 숫자 카운트업 (순수 함수, 2026-12-01). 화면 쪽은 공용 src/components/shared/motion의 useCountUp·CountUp.
 */

// 카운트업 계산은 앱 공통(src/lib/shared/motion.ts)으로 옮겼다 (2026-12-03). 예전 이름으로도 쓸 수 있게 다시 내보낸다
export { COUNT_UP_MS, countUpValue, easeOutCubic, shouldCountUp } from '@/lib/shared/motion'

/**
 * 지원금 합계를 어떤 단위로 셀지: 만 원으로 나누어떨어지면 만 원 단위(중간에 '3,512,345원'처럼 단위가 바뀌지 않게).
 * 세는 값(count)과 보여 줄 글자를 만드는 함수(format)를 돌려준다.
 */
export function supportTotalCounter(total: number, isMaxBased: boolean): { count: number; format: (n: number) => string } {
  const prefix = isMaxBased ? '최대' : '약'
  if (total % 10_000 === 0) {
    return { count: total / 10_000, format: (n) => `${prefix} ${n.toLocaleString('ko-KR')}만 원` }
  }
  return { count: total, format: (n) => `${prefix} ${n.toLocaleString('ko-KR')}원` }
}
