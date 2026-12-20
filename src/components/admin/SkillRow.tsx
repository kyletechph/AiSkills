import { Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Toggle } from '@/components/ui/Toggle'
import { fullNumber } from '@/lib/format'
import type { SkillWithStats } from '@/lib/types'

type SkillRowProps = {
  skill: SkillWithStats
  categoryName: string
  onToggleFeatured: (featured: boolean) => void
  onDelete: () => void
  selected: boolean
  onSelect: (selected: boolean) => void
}

const iconButton = 'flex size-8 items-center justify-center rounded-sm border border-line bg-elevated text-secondary transition-colors hover:border-line-strong hover:text-primary [&_svg]:size-4'

/** One row of the admin skills table (Figma "Skill Row"). */
export function SkillRow({ skill, categoryName, onToggleFeatured, onDelete, selected, onSelect }: SkillRowProps) {
  const path =
    skill.source === 'community'
      ? `${skill.repo}${skill.repo_path ? '/' + skill.repo_path : ''} · by ${skill.author_name ?? '?'}`
      : skill.type === 'plugin'
        ? `plugins/${skill.slug}`
        : `${skill.category}/${skill.slug}`
  const stat = (n: number) => (skill.published ? fullNumber(n) : '—')
  return (
    <tr className={`border-t border-line transition-colors hover:bg-elevated/50 ${selected ? 'bg-accent-subtle/60' : ''}`}>
      <td className="w-10 py-sm pl-md">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onSelect(e.target.checked)}
          aria-label={`Select ${skill.title}`}
          className="size-4 cursor-pointer accent-[var(--color-bg-accent)]"
        />
      </td>
      <td className="w-[56px] py-sm pl-xs">
        {skill.preview_url ? (
          <img src={skill.preview_url} alt="" className="h-7 w-10 rounded-sm object-cover" />
        ) : (
          <span aria-hidden className="block h-7 w-10 rounded-full bg-glow blur-[3px]" />
        )}
      </td>
      <td className="max-w-[320px] py-sm pr-md">
        <Link to={`/admin/skills/${skill.slug}`} className="block truncate type-label text-primary hover:underline">
          {skill.title}
        </Link>
        <p className="truncate type-mono text-muted">{path}</p>
      </td>
      <td className="whitespace-nowrap py-sm pr-md type-body-sm text-secondary">{categoryName}</td>
      <td className="py-sm pr-md">{skill.published ? <Badge type="success">Published</Badge> : <Badge type="draft">Draft</Badge>}</td>
      <td className="py-sm pr-md type-body-sm tabular-nums text-primary">{stat(skill.views)}</td>
      <td className="py-sm pr-md type-body-sm tabular-nums text-primary">{stat(skill.downloads)}</td>
      <td className="py-sm pr-md type-body-sm tabular-nums text-primary">{stat(skill.copies)}</td>
      <td className="py-sm pr-md">
        <Toggle checked={skill.featured} onChange={onToggleFeatured} label={`Feature ${skill.title} on the homepage`} />
      </td>
      <td className="py-sm pr-md">
        <div className="flex justify-end gap-xs">
          <Link to={`/admin/skills/${skill.slug}`} className={iconButton} aria-label={`Edit ${skill.title}`}>
            <Pencil aria-hidden />
          </Link>
          <button type="button" onClick={onDelete} className={`${iconButton} hover:text-danger`} aria-label={`Delete ${skill.title}`}>
            <Trash2 aria-hidden />
          </button>
        </div>
      </td>
    </tr>
  )
}
