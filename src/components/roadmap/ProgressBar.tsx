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
      <div className="rm-bar__fill" style={{ width: `${percent}%` }} />
    </div>
  )
}
