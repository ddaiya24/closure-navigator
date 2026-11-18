import type { ReactNode } from 'react'

interface CardProps {
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  icon?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, subtitle, action, icon, className = '', children }: CardProps) {
  return (
    <section className={`rounded-[var(--radius-card)] border border-line bg-card p-5 shadow-[0_1px_2px_rgba(18,33,61,0.04)] sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 shrink-0 text-brand-600">{icon}</span>}
            <div className="min-w-0">
              {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </section>
  )
}
