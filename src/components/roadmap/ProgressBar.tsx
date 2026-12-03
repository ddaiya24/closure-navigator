'use client'

import { useCountUp } from '@/components/shared/motion'

interface ProgressBarProps {
  percent: number
  /** 화면 읽기 프로그램용 설명 (예: '전체 진행률') */
  label: string
  size?: 'large' | 'small'
}

export function ProgressBar({ percent, label, size = 'small' }: ProgressBarProps) {
  return (
    <div
      className={`rm-bar rm-bar--${size}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <AnimatedFill percent={percent} countKey={`roadmap.bar.${label}`} />
    </div>
  )
}

/**
 * 진행률 막대의 채움 (2026-12-03): 처음엔 0에서 실제 값까지 0.8초 동안 채워지고,
 * 할 일을 체크해 값이 바뀌면 이전 값에서 새 값으로 부드럽게 늘어난다 (공용 useCountUp, 동작 줄이기면 바로 최종 값)
 */
export function AnimatedFill({ percent, countKey }: { percent: number; countKey: string }) {
  const shown = useCountUp(percent, { key: countKey })
  return <span className="rm-bar__fill" style={{ width: `${shown}%` }} />
}
