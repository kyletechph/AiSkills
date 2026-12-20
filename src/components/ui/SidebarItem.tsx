import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

type SidebarItemProps = { label: string; to: string; active?: boolean; count?: string | number; className?: string }

export function SidebarItem({ label, to, active = false, count, className }: SidebarItemProps) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center gap-xs rounded-sm px-sm py-xs type-body transition-colors',
        active ? 'bg-hover text-primary' : 'text-secondary hover:text-primary hover:bg-hover/60',
        className,
      )}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && <span className="type-caption text-muted">{count}</span>}
    </Link>
  )
}
