import { LayoutGrid, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export type ItemType = 'skill' | 'plugin'

type TypeSwitchProps = {
  active: ItemType
  skillsCount: number
  pluginsCount: number
  skillsTo: string
  pluginsTo: string
  className?: string
}

/** Switch between Skills and Plugins on browse pages. Counts are per selected AI. */
export function TypeSwitch({ active, skillsCount, pluginsCount, skillsTo, pluginsTo, className }: TypeSwitchProps) {
  const item = (type: ItemType, label: string, count: number, to: string, Icon: typeof Package) => {
    const on = active === type
    return (
      <Link
        to={to}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'flex flex-1 items-center justify-center gap-xs rounded-[9px] border py-xs pl-3.5 pr-sm type-label transition-colors sm:flex-none',
          on ? 'border-line-strong bg-hover text-primary' : 'border-transparent text-secondary hover:text-primary',
        )}
      >
        <Icon aria-hidden className="size-4" strokeWidth={2} />
        {label}
        <span className={cn('rounded-[6px] px-1.5 py-px type-caption', on ? 'bg-accent-subtle text-accent-fg' : 'bg-hover text-muted')}>
          {count}
        </span>
      </Link>
    )
  }
  return (
    <nav aria-label="Item type" className={cn('flex gap-0.5 rounded-md border border-line bg-surface p-1', className)}>
      {item('skill', 'Skills', skillsCount, skillsTo, LayoutGrid)}
      {item('plugin', 'Plugins', pluginsCount, pluginsTo, Package)}
    </nav>
  )
}
