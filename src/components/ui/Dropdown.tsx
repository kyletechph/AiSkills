import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

export type DropdownOption<T extends string> = { value: T; label: string }

type DropdownProps<T extends string> = {
  value: T
  options: DropdownOption<T>[]
  onChange: (value: T) => void
  icon?: ReactNode
  label: string
  className?: string
  align?: 'left' | 'right'
}

/** Select-style dropdown with listbox keyboard support (arrows, Home/End, Enter, Escape). */
export function Dropdown<T extends string>({ value, options, onChange, icon, label, className, align = 'left' }: DropdownProps<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const id = useId()
  const current = options.find((o) => o.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    listRef.current?.focus()
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }

  const choose = (i: number) => {
    onChange(options[i].value)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const onListKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') setActive((a) => Math.min(options.length - 1, a + 1))
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(0, a - 1))
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(options.length - 1)
    else if (e.key === 'Enter' || e.key === ' ') choose(active)
    else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false)
      if (e.key === 'Escape') buttonRef.current?.focus()
      return
    } else return
    e.preventDefault()
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${label}: ${current?.label}`}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            openList()
          }
        }}
        className="flex h-11 w-full items-center gap-xs rounded-md border border-line bg-surface px-md type-label text-primary transition-colors hover:border-line-strong [&>svg]:size-4 [&>svg]:shrink-0"
      >
        {icon}
        <span className="flex-1 whitespace-nowrap text-left">{current?.label}</span>
        <ChevronDown aria-hidden className={cn('text-muted transition-transform', open && 'rotate-180')} strokeWidth={2} />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          className={cn(
            'absolute top-[calc(100%+6px)] z-30 min-w-full overflow-hidden rounded-md border border-line-strong bg-elevated p-1 shadow-card outline-none',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={o.value === value}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(i)}
              className={cn(
                'flex cursor-pointer items-center gap-xs whitespace-nowrap rounded-sm px-sm py-xs type-label',
                i === active ? 'bg-hover text-primary' : 'text-secondary',
              )}
            >
              <span className="flex-1">{o.label}</span>
              {o.value === value && <Check aria-hidden className="size-4 text-accent-fg" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
