interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string> {
  value: T | null
  options: Option<T>[]
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'sm' | 'md'
}

export function SegmentedControl<T extends string>({ value, options, onChange, ariaLabel, size = 'md' }: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="flex w-full flex-wrap gap-1 rounded-[20px] bg-raised p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`app-focus flex-1 rounded-full font-medium whitespace-nowrap transition-colors ${
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-2 text-sm'
            } ${active ? 'bg-brand-600 text-white' : 'text-ink-soft hover:text-ink'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
