import type { ReactNode } from 'react'

type Tone = 'neutral' | 'brand' | 'gain' | 'loss' | 'caution'

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface text-ink-soft border-line',
  brand: 'bg-brand-50 text-brand-700 border-brand-100',
  gain: 'bg-gain-50 text-gain-700 border-gain-100',
  loss: 'bg-loss-50 text-loss-700 border-loss-100',
  caution: 'bg-caution-50 text-caution-700 border-caution-100',
}

export function Badge({ tone = 'neutral', children, icon }: { tone?: Tone; children: ReactNode; icon?: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONES[tone]}`}>
      {icon}
      {children}
    </span>
  )
}
