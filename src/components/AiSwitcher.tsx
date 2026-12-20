import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AiLogo } from '@/components/ui/AiLogo'
import { cn } from '@/lib/cn'
import type { Ai } from '@/lib/types'

type AiSwitcherProps = {
  ais: Ai[]
  current: Ai
  /** Builds the destination for a chosen AI. */
  hrefFor: (slug: string) => string
  label: string
  variant?: 'card' | 'pill'
}

/** "Viewing skills for Claude · Switch" menu button. */
export function AiSwitcher({ ais, current, hrefFor, label, variant = 'card' }: AiSwitcherProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const items = useRef<Array<HTMLAnchorElement | null>>([])
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    items.current[active]?.focus()
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, active])

  const choose = (slug: string) => {
    setOpen(false)
    navigate(hrefFor(slug))
  }

  const onMenuKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') setActive((a) => (a + 1) % ais.length)
    else if (e.key === 'ArrowUp') setActive((a) => (a - 1 + ais.length) % ais.length)
    else if (e.key === 'Escape') {
      setOpen(false)
      button.current?.focus()
    } else if (e.key === 'Tab') setOpen(false)
    else return
    e.preventDefault()
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => {
          setActive(Math.max(0, ais.findIndex((a) => a.slug === current.slug)))
          setOpen((o) => !o)
        }}
        className={cn(
          'flex items-center border border-line bg-elevated text-left transition-colors hover:border-line-strong',
          variant === 'card' ? 'w-full gap-sm rounded-md p-2.5' : 'gap-xs rounded-full py-1.5 pl-2 pr-3',
        )}
      >
        {variant === 'card' ? (
          <>
            <AiLogo slug={current.slug} name={current.name} src={current.logo_url} size={36} decorative />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="type-caption text-muted">{label}</span>
              <span className="type-title text-primary">{current.name}</span>
            </span>
            <span className="flex items-center gap-1 type-caption text-secondary">
              Switch
              <ChevronDown aria-hidden className="size-3.5" strokeWidth={2} />
            </span>
          </>
        ) : (
          <>
            <AiLogo slug={current.slug} name={current.name} src={current.logo_url} size={20} decorative className="border-0 bg-transparent" />
            <span className="type-label text-primary">{current.name}</span>
            <span className="type-label text-muted">· Switch</span>
            <ChevronDown aria-hidden className="size-3.5 text-muted" strokeWidth={2} />
          </>
        )}
        <span className="sr-only">, change AI</span>
      </button>
      {open && (
        <div
          id={`${id}-menu`}
          role="menu"
          aria-label="Choose AI"
          onKeyDown={onMenuKey}
          className="absolute left-0 top-[calc(100%+6px)] z-30 w-full min-w-[220px] rounded-md border border-line-strong bg-elevated p-1 shadow-card"
        >
          {ais.map((a, i) => (
            <a
              key={a.slug}
              ref={(el) => {
                items.current[i] = el
              }}
              role="menuitem"
              href={hrefFor(a.slug)}
              tabIndex={i === active ? 0 : -1}
              onClick={(e) => {
                e.preventDefault()
                choose(a.slug)
              }}
              className="flex items-center gap-sm rounded-sm px-xs py-1.5 type-label text-secondary outline-none hover:bg-hover hover:text-primary focus:bg-hover focus:text-primary"
            >
              <AiLogo slug={a.slug} name={a.name} src={a.logo_url} size={28} decorative />
              <span className="flex-1">{a.name}</span>
              {a.slug === current.slug && <Check aria-hidden className="size-4 text-accent-fg" />}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
