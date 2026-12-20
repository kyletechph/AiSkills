import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AiLogo } from '@/components/ui/AiLogo'
import { cn } from '@/lib/cn'
import { pluralize } from '@/lib/format'
import type { Ai } from '@/lib/types'

/** Clickable AI choice. Hover/focus = violet border + glow. */
export function AiTile({ ai, count, className, onClick }: { ai: Ai; count: number; className?: string; onClick?: () => void }) {
  return (
    <Link
      to={`/ai/${ai.slug}`}
      onClick={onClick}
      className={cn(
        'group flex flex-col gap-md rounded-xl border border-line bg-surface p-lg transition-[background-color,border-color,box-shadow,transform] duration-300 hover:-translate-y-1',
        'hover:border-line-accent hover:bg-elevated hover:shadow-[0_0_20px_#8b5cf659] focus-visible:border-line-accent focus-visible:shadow-[0_0_20px_#8b5cf659]',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <AiLogo slug={ai.slug} name={ai.name} src={ai.logo_url} decorative className="transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" />
        <ArrowRight aria-hidden className="size-[18px] text-muted transition-colors group-hover:text-primary" strokeWidth={2} />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="type-h3 text-primary">{ai.name}</h2>
        <p className="type-body-sm text-secondary">{pluralize(count, 'skill')}</p>
      </div>
    </Link>
  )
}
