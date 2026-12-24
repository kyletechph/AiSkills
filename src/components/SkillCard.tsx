import { useState } from 'react'
import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { AutoPreview, type AutoPreviewSkill } from '@/components/AutoPreview'
import { isNew } from '@/lib/api'
import { cn } from '@/lib/cn'
import { MIN_PUBLIC_COUNT, compactNumber } from '@/lib/format'
import type { Category, SkillWithStats } from '@/lib/types'

type SkillCardProps = {
  skill: SkillWithStats
  category?: Category
  /** Show the Plugin badge (top-right) on plugin items. */
  showType?: boolean
  className?: string
}

/** Skill grid card. Preview image if set, otherwise a mockup drawn from the skill's text. */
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
      <SkillPreview skill={skill} categoryName={category?.name} compact className="h-[180px] w-full rounded-lg">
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
          {skill.downloads >= MIN_PUBLIC_COUNT && (
            <p className="flex shrink-0 items-center gap-1 type-caption text-muted" aria-label={`${skill.downloads} downloads`}>
              <Download aria-hidden className="size-3" strokeWidth={2} />
              {compactNumber(skill.downloads)}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

type SkillPreviewProps = {
  skill: AutoPreviewSkill & { preview_url: string | null }
  categoryName?: string
  /** Cards: a simpler drawn mockup that stays readable when small. */
  compact?: boolean
  className?: string
  children?: React.ReactNode
}

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url)

/** Preview slot: the uploaded image/video, or (none set, or it fails to load) a mockup drawn from the skill's text. */
export function SkillPreview({ skill, categoryName, compact = false, className, children }: SkillPreviewProps) {
  const url = skill.preview_url
  const [failed, setFailed] = useState<string | null>(null)
  const showMedia = url && failed !== url
  return (
    <div className={cn('relative flex items-center justify-center overflow-hidden bg-glow', className)}>
      {showMedia ? (
        isVideo(url) ? (
          <video src={url} className="absolute inset-0 size-full object-cover" autoPlay muted loop playsInline aria-label={`${skill.title} example output`} onError={() => setFailed(url)} />
        ) : (
          <img src={url} alt={`${skill.title} example output`} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]" onError={() => setFailed(url)} />
        )
      ) : (
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.04]">
          <AutoPreview skill={skill} categoryName={categoryName} compact={compact} />
        </div>
      )}
      {children}
    </div>
  )
}
