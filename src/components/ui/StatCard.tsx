import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type StatCardProps = { label: string; value: string; delta?: number; deltaLabel?: string; icon?: ReactNode; className?: string }

export function StatCard({ label, value, delta, deltaLabel = 'vs previous 7 days', icon, className }: StatCardProps) {
  const up = (delta ?? 0) >= 0
  return (
    <div className={cn('flex flex-col gap-sm rounded-lg border border-line bg-surface p-lg', className)}>
      <div className="flex items-center justify-between">
        <p className="type-label text-secondary">{label}</p>
        <span className="text-muted [&_svg]:size-[18px]">{icon}</span>
      </div>
      <p className="type-stat text-primary">{value}</p>
      {delta !== undefined && (
        <p className="flex items-center gap-1.5 type-caption">
          <span className={up ? 'text-success' : 'text-danger'}>
            {up ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
          <span className="text-muted">{deltaLabel}</span>
        </p>
      )}
    </div>
  )
}
