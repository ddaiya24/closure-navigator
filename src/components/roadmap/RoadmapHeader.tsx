import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCountUp } from '@/components/shared/motion'

/**
 * 로드맵 머리글 (2026-11-30 디자인 개편: 초록 머리 띠 → 흰 바탕 머리글).
 * 왼쪽 제목·설명 한 줄, 오른쪽 원형 진행률과 버튼. 진단 전·진단 수정 중에는 제목과 설명만.
 * 제목(.rm-title)은 캘린더 e2e 테스트가 'CSS가 새지 않는지' 확인하는 데 쓴다.
 */
export function RoadmapHeader({
  lead,
  percent,
  onEditDiagnosis,
  onReset,
}: {
  /** 제목 아래 한 줄 (폐업 예정일·완료 수, 또는 안내 문구) */
  lead: ReactNode
  /** 전체 진행률 (없으면 원형 진행률을 그리지 않는다) */
  percent?: number
  onEditDiagnosis?: () => void
  onReset?: () => void
}) {
  return (
    <header className="rm-header">
      <div className="rm-header__text">
        <h1 className="rm-title">나의 폐업 로드맵</h1>
        <p className="rm-header__lead">{lead}</p>
      </div>
      {(percent !== undefined || onEditDiagnosis || onReset) && (
        <div className="rm-header__actions">
          {percent !== undefined && <ProgressRing percent={percent} />}
          {onEditDiagnosis && (
            <button type="button" className="rm-pill-button" onClick={onEditDiagnosis}>
              진단 정보 수정
            </button>
          )}
          {onReset && (
            <button type="button" className="rm-pill-button rm-pill-button--quiet" onClick={onReset}>
              <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
              데이터 초기화
            </button>
          )}
        </div>
      )}
    </header>
  )
}

/** 작은 원형 진행률 + '전체 진행률' 글자 */
function ProgressRing({ percent }: { percent: number }) {
  const CIRCUMFERENCE = 2 * Math.PI * 14
  // 0에서 실제 값까지 원이 채워지고 숫자가 올라간다 (2026-12-03, 공용 카운트업)
  const shown = useCountUp(percent, { key: 'roadmap.overall' })
  return (
    <div
      className="rm-ring"
      role="progressbar"
      aria-label="전체 진행률"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span className="rm-ring__graph" aria-hidden="true">
        <svg viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="14" className="rm-ring__track" />
          <circle
            cx="18"
            cy="18"
            r="14"
            className="rm-ring__value"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - shown / 100)}
          />
        </svg>
        <span className="rm-ring__percent tabular">{Math.round(shown)}%</span>
      </span>
      <span className="rm-ring__label">전체 진행률</span>
    </div>
  )
}
