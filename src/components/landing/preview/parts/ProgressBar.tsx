import s from '../preview.module.css'

/**
 * 진행률 바 (미리보기 축소판). value: 0~1
 * tone 'onDark': 짙은 요약 카드 위 (바탕 brand-700, 채움 brand-200) / 'onLight': 흰 바탕 위
 */
export function ProgressBar({ value, tone = 'onLight' }: { value: number; tone?: 'onDark' | 'onLight' }) {
  const track = tone === 'onDark' ? 'bg-brand-700' : 'bg-raised'
  const fill = tone === 'onDark' ? 'bg-brand-200' : 'bg-brand-600'
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full ${track}`}>
      <div className={`${s.progressFill} h-full rounded-full ${fill}`} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}
