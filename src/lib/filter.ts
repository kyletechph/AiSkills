import type { SkillWithStats, SortKey } from './types'

export type Filters = {
  type?: 'skill' | 'plugin'
  ai?: string
  category?: string
  q?: string
  tags?: string[]
  sort?: SortKey
}

export function matchesQuery(s: SkillWithStats, q: string, categoryName?: string) {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  const hay = [s.title, s.slug, s.short_description, categoryName ?? s.category, ...s.tags].join(' ').toLowerCase()
  return needle.split(/\s+/).every((w) => hay.includes(w))
}

export function filterSkills(all: SkillWithStats[], f: Filters, categoryName: (slug: string) => string = (s) => s) {
  const list = all.filter(
    (s) =>
      (!f.type || s.type === f.type) &&
      (!f.ai || s.works_with.includes(f.ai)) &&
      (!f.category || s.category === f.category) &&
      (!f.tags?.length || f.tags.every((t) => s.tags.includes(t))) &&
      (!f.q || matchesQuery(s, f.q, categoryName(s.category))),
  )
  const sort = f.sort ?? 'downloads'
  return list.sort((a, b) =>
    sort === 'newest'
      ? b.created_at.localeCompare(a.created_at)
      : sort === 'az'
        ? a.title.localeCompare(b.title)
        : b.downloads - a.downloads,
  )
}

/** Tags ordered by how often they appear. */
export function topTags(list: SkillWithStats[], max = 8) {
  const counts = new Map<string, number>()
  list.forEach((s) => s.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)))
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max).map(([t]) => t)
}

export const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'downloads', label: 'Most downloaded' },
  { value: 'newest', label: 'Newest' },
  { value: 'az', label: 'A–Z' },
]
