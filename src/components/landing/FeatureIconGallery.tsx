'use client'

import { FeatureIcon } from './FeatureIcon'
import { FEATURE_ICON_VARIANTS, type FeatureIconVariant } from './featureIconData'
import { useIconPlayback } from './useIconPlayback'

/** 개발 확인용 (/dev/icons): 변형마다 시작·끝 상태와 재생 버튼을 나란히 보여 준다 */
export function FeatureIconGallery() {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURE_ICON_VARIANTS.map((variant) => (
        <li key={variant}>
          <GalleryItem variant={variant} />
        </li>
      ))}
    </ul>
  )
}

function GalleryItem({ variant }: { variant: FeatureIconVariant }) {
  const { ref, run, active, replay } = useIconPlayback<HTMLButtonElement>()

  return (
    <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5">
      <h2 className="font-mono text-sm font-semibold text-ink">{variant}</h2>
      <div className="grid grid-cols-2 gap-3 text-xs text-ink-muted">
        <figure className="flex flex-col items-center gap-1 rounded-[12px] bg-surface p-2">
          <FeatureIcon variant={variant} active={false} size={72} />
          <figcaption>시작 상태</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1 rounded-[12px] bg-surface p-2">
          <FeatureIcon variant={variant} active size={72} />
          <figcaption>끝 상태</figcaption>
        </figure>
      </div>
      <button
        ref={ref}
        type="button"
        onClick={replay}
        onMouseEnter={replay}
        onFocus={replay}
        className="app-focus flex flex-col items-center gap-2 rounded-[12px] border border-line p-4 text-sm text-ink-soft hover:border-brand-600"
      >
        <FeatureIcon key={run} variant={variant} active={active} />
        다시 재생 (클릭·마우스·포커스)
      </button>
    </div>
  )
}
