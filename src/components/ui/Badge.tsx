import type { ReactNode } from 'react'
import { AlertTriangle, Package } from 'lucide-react'
import { cn } from '@/lib/cn'

export type BadgeType = 'new' | 'scripts' | 'neutral' | 'success' | 'draft' | 'plugin'

const typeClasses: Record<BadgeType, string> = {
  new: 'bg-inverse text-on-inverse',
  scripts: 'bg-warning-bg text-warning',
  neutral: 'bg-elevated border border-line text-secondary',
  success: 'bg-success-bg text-success',
  draft: 'bg-hover border border-line text-muted',
  plugin: 'bg-accent-subtle border border-line-accent text-accent-fg',
}

const defaultIcon: Partial<Record<BadgeType, ReactNode>> = {
  scripts: <AlertTriangle aria-hidden className="size-3" strokeWidth={2} />,
  plugin: <Package aria-hidden className="size-3" strokeWidth={2} />,
}

export function Badge({ type = 'neutral', children, className }: { type?: BadgeType; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-sm px-xs py-[3px] type-caption whitespace-nowrap', typeClasses[type], className)}>
      {defaultIcon[type]}
      {children}
    </span>
  )
}
