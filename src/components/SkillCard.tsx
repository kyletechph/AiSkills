import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { CategoryIcon } from '@/components/CategoryIcon'
import { isNew } from '@/lib/api'
import { cn } from '@/lib/cn'
import { compactNumber } from '@/lib/format'
import type { Category, SkillWithStats } from '@/lib/types'

type SkillCardProps = {
  skill: SkillWithStats
  category?: Category
  /** Show the Plugin badge (top-right) on plugin items. */
  showType?: boolean
  className?: string
}

/** Skill grid card. Preview image if set, otherwise the violet glow + category icon. */
export function SkillCard({ skill, category, showType = true, className }: SkillCardProps) {
  const to = skill.type === 'plugin' ? `/plugins/${skill.slug}` : `/skills/${skill.slug}`
  return (
    <Link
      to={to}
      className={cn(
        'group flex flex-col gap-3.5 rounded-xl border border-line bg-surface px-xs pb-md pt-xs transition-[background-color,border-color,transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-line-strong hover:bg-elevated hover:shadow-[0_16px_40px_-16px_rgb(139_92_246/0.45)]',
        className,
      )}
    >
      <SkillPreview skill={skill} icon={category?.icon} className="h-[180px] w-full rounded-lg">
        {isNew(skill) && <Badge type="new" className="absolute left-sm top-sm">New</Badge>}
        {showType && skill.type === 'plugin' && <Badge type="plugin" className="absolute right-sm top-sm">Plugin</Badge>}
      </SkillPreview>
      <div className="flex flex-col gap-1 px-xs">
        <h3 className="truncate type-title text-primary">{skill.title}</h3>
        <div className="flex items-center justify-between gap-xs">
          <p className="truncate type-body-sm text-muted">
            {category?.name ?? skill.category}
            {skill.source === 'community' && skill.author_name && <span> · by {skill.author_name}</span>}
          </p>
          <p className="flex shrink-0 items-center gap-1 type-caption text-muted" aria-label={`${skill.downloads} downloads`}>
            <Download aria-hidden className="size-3" strokeWidth={2} />
            {compactNumber(skill.downloads)}
          </p>
        </div>
      </div>
    </Link>
  )
}

type SkillPreviewProps = {
  skill: Pick<SkillWithStats, 'preview_url' | 'title'>
  icon?: string
  className?: string
  iconSize?: number
  children?: React.ReactNode
  placeholderText?: string
}

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url)

/** Preview slot: image/video when available, else glow + icon (Figma "Preview/None"). */
export function SkillPreview({ skill, icon = 'sparkles', className, iconSize = 40, children, placeholderText }: SkillPreviewProps) {
  const url = skill.preview_url
  return (
    <div className={cn('relative flex items-center justify-center overflow-hidden bg-glow', className)}>
      {url ? (
        isVideo(url) ? (
          <video src={url} className="absolute inset-0 size-full object-cover" autoPlay muted loop playsInline aria-label={`${skill.title} example output`} />
        ) : (
          <img src={url} alt={`${skill.title} example output`} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
        )
      ) : (
        <div className="flex flex-col items-center gap-sm">
          <CategoryIcon icon={icon} style={{ width: iconSize, height: iconSize }} strokeWidth={iconSize > 40 ? 1.5 : 1.75} className="text-accent-fg drop-shadow-[0_0_12px_rgb(139_92_246/0.6)] transition-transform duration-500 ease-out group-hover:scale-110" />
          {placeholderText && <p className="type-body-sm text-secondary">{placeholderText}</p>}
        </div>
      )}
      {children}
    </div>
  )
}
