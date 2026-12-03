'use client'

import { useCountUp } from './useCountUp'

/**
 * 0(또는 이 세션에서 마지막으로 본 값)부터 실제 값까지 올라가는 숫자 (2026-12-01, 2026-12-03 앱 공통으로 옮김).
 * 화면 읽기 프로그램에는 실제 값 한 번만 알리고(숨김 글자), 움직이는 숫자는 aria-hidden.
 * 숫자 폭이 바뀌어 흔들리지 않게 고정폭 숫자(tabular-nums).
 * @param format 보여 줄 글자 (예: 원 단위 쉼표). 중간값은 반올림한 정수로 넘긴다
 */
export function CountUp({
  value,
  countKey,
  delayMs,
  format = (n) => String(n),
}: {
  value: number
  /** 세션 안에서 이 숫자를 구분하는 이름 (예: 'roadmap.percent') */
  countKey: string
  /** 카드 등장 지연 (처음에만) */
  delayMs?: number
  format?: (n: number) => string
}) {
  const shown = useCountUp(value, { key: countKey, delayMs })
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true" className="tabular">
        {format(Math.round(shown))}
      </span>
    </>
  )
}
