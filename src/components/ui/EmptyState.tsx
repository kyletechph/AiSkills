import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import { cn } from '@/lib/cn'

type EmptyStateProps = { title: string; body: ReactNode; icon?: ReactNode; action?: ReactNode; className?: string }

export function EmptyState({ title, body, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn('mx-auto flex max-w-[420px] flex-col items-center gap-sm py-lg text-center', className)}>
      <div className="flex size-14 items-center justify-center rounded-lg border border-line-strong bg-elevated text-secondary">
        {icon ?? <SearchX aria-hidden className="size-6" strokeWidth={2} />}
      </div>
      <h2 className="type-h3 text-primary">{title}</h2>
      <div className="type-body text-secondary">{body}</div>
      {action}
    </div>
  )
}
