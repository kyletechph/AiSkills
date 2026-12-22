import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

type ModalProps = {
  open: boolean
  title: string
  body: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
  destructive?: boolean
  icon?: ReactNode
  busy?: boolean
  /** Icon colors: danger (delete), warning (heads-up before an action) or accent. Defaults from `destructive`. */
  tone?: 'danger' | 'warning' | 'accent'
  /** Extra button or link shown left of Cancel, e.g. "View files". */
  extra?: ReactNode
}

/** Confirmation dialog built on <dialog> (focus trap + Escape for free). */
export function Modal({ open, title, body, confirmLabel, onConfirm, onClose, destructive = true, icon, busy, tone, extra }: ModalProps) {
  const t = tone ?? (destructive ? 'danger' : 'accent')
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const bodyId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-32px)] max-w-[440px] bg-transparent p-0 text-primary backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex flex-col gap-md rounded-xl border border-line-strong bg-surface p-lg shadow-card">
        <div
          className={cn(
            'flex size-10 items-center justify-center rounded-md',
            t === 'danger' ? 'bg-danger-bg text-danger' : t === 'warning' ? 'bg-warning-bg text-warning' : 'bg-accent-subtle text-accent-fg',
          )}
        >
          {icon ?? <Trash2 aria-hidden className="size-5" strokeWidth={2} />}
        </div>
        <h2 id={titleId} className="type-h3">
          {title}
        </h2>
        <div id={bodyId} className="type-body text-secondary">
          {body}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-xs">
          {extra && <div className="mr-auto">{extra}</div>}
          <Button variant="secondary" size="small" onClick={onClose} autoFocus>
            Cancel
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} size="small" onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
