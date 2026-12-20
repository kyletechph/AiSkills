import { useId, useRef, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'

export type TabItem<T extends string> = { value: T; label: string }

type InstallTabsProps<T extends string> = {
  tabs: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
  /** id prefix for aria-controls; panel should use `${idBase}-panel`. */
  idBase?: string
  /** compact = smaller tabs for narrow panels (skill detail). */
  size?: 'default' | 'compact'
}

/** Segmented tabs (Install tabs / admin date range). Arrow keys move between tabs. */
export function InstallTabs<T extends string>({ tabs, value, onChange, label, className, idBase, size = 'default' }: InstallTabsProps<T>) {
  const auto = useId()
  const base = idBase ?? auto
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const onKey = (e: KeyboardEvent, i: number) => {
    let next = i
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = tabs.length - 1
    else return
    e.preventDefault()
    onChange(tabs[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className={cn('flex max-w-full gap-0.5 overflow-x-auto rounded-md border border-line bg-surface p-1', className)}>
      {tabs.map((t, i) => {
        const on = t.value === value
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${t.value}`}
            aria-selected={on}
            aria-controls={`${base}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-sm border py-xs transition-colors',
              size === 'compact' ? 'px-sm type-body-sm' : 'px-md type-label',
              on ? 'border-line-strong bg-hover text-primary' : 'border-transparent text-muted hover:text-primary',
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
