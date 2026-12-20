import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

type CategoryTabProps = {
  label: string
  icon?: ReactNode
  active?: boolean
  to?: string
  onClick?: () => void
  className?: string
}

export function categoryTabClasses(active: boolean, className?: string) {
  return cn(
    'flex w-full items-center gap-xs rounded-md border px-sm py-xs type-label text-left transition-colors [&_svg]:size-[18px] [&_svg]:shrink-0',
    active ? 'bg-hover border-line-strong text-primary' : 'border-transparent text-secondary hover:text-primary hover:bg-hover/60',
    className,
  )
}

export function CategoryTab({ label, icon, active = false, to, onClick, className }: CategoryTabProps) {
  const classes = categoryTabClasses(active, className)
  if (to) {
    return (
      <Link to={to} className={classes} aria-current={active ? 'page' : undefined} onClick={onClick}>
        {icon}
        <span className="truncate">{label}</span>
      </Link>
    )
  }
  return (
    <button type="button" className={classes} aria-pressed={active} onClick={onClick}>
      {icon}
      <span className="truncate">{label}</span>
    </button>
  )
}
