import { ArrowUpDown, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTitle } from '@/components/PublicLayout'
import { SkillCard } from '@/components/SkillCard'
import { Button } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { SearchField } from '@/components/ui/SearchField'
import { TagChip } from '@/components/ui/TagChip'
import { filterSkills, sortOptions } from '@/lib/filter'
import { pluralize } from '@/lib/format'
import { useLookups, usePublishedSkills } from '@/lib/hooks'
import type { SkillWithStats, SortKey } from '@/lib/types'
import { Reveal, stagger } from '@/components/motion/Reveal'

type SearchSort = 'best' | SortKey
const searchSorts: { value: SearchSort; label: string }[] = [{ value: 'best', label: 'Best match' }, ...sortOptions]

/** Title hits beat tag hits beat description hits; downloads break ties. */
function relevance(s: SkillWithStats, q: string) {
  const needle = q.trim().toLowerCase()
  const title = s.title.toLowerCase()
  let score = 0
  if (title === needle) score += 100
  if (title.startsWith(needle)) score += 40
  if (title.includes(needle)) score += 30
  if (s.tags.some((t) => t.toLowerCase().includes(needle))) score += 15
  if (s.short_description.toLowerCase().includes(needle)) score += 5
  return score
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q')?.trim() ?? ''
  const ai = params.get('ai') ?? ''
  const sort = (params.get('sort') as SearchSort) || 'best'
  const { data: all = [], loading } = usePublishedSkills()
  const { ais, categories, categoryName } = useLookups()
  useTitle(q ? `Results for “${q}”` : 'Search')

  const set = (key: string, value: string) => {
    const p = new URLSearchParams(params)
    if (value) p.set(key, value)
    else p.delete(key)
    setParams(p, { replace: true })
  }

  const results = useMemo(() => {
    if (!q) return []
    const list = filterSkills(all, { q, ai: ai || undefined, sort: sort === 'best' ? 'downloads' : sort }, categoryName)
    if (sort === 'best') list.sort((a, b) => relevance(b, q) - relevance(a, q) || b.downloads - a.downloads)
    return list
  }, [all, q, ai, sort, categoryName])

  const popular = useMemo(() => [...all].filter((s) => s.type === 'skill').sort((a, b) => b.downloads - a.downloads).slice(0, 4), [all])
  const categoryCount = new Set(results.map((s) => s.category)).size
  const aiName = ais.find((a) => a.slug === ai)?.name
  const card = (s: SkillWithStats, i: number) => (
    <Reveal as="li" key={s.slug} delay={stagger(i)}>
      <SkillCard skill={s} category={categories.find((c) => c.slug === s.category)} className="h-full" />
    </Reveal>
  )

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-lg px-md pb-3xl pt-xl md:px-2xl md:pt-2xl lg:px-3xl">
      <div className="lg:hidden">
        <SearchField shortcut={false} defaultValue={q} key={q} onSubmit={(v) => set('q', v.trim())} label="Search skills" placeholder="Search skills" />
      </div>

      {!q ? (
        <EmptyState
          className="py-2xl"
          title="Search AiSkills"
          body="Type what you want to do, like “animation”, “code review” or “logo”."
          action={<Button to="/ai" variant="secondary" size="small">Browse all skills</Button>}
        />
      ) : (
        <>
          <div className="flex flex-col gap-md md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-1.5">
              <h1 className="type-h2 text-primary md:type-h1">Results for “{q}”</h1>
              <p className="type-body-sm text-secondary" aria-live="polite">
                {loading
                  ? 'Searching…'
                  : results.length
                    ? `${pluralize(results.length, 'skill')} in ${pluralize(categoryCount, 'category', 'categories')} · ${aiName ?? 'all AIs'}`
                    : '0 skills'}
              </p>
            </div>
            {results.length > 0 && (
              <Dropdown label="Sort by" value={sort} options={searchSorts} onChange={(v) => set('sort', v === 'best' ? '' : v)} icon={<ArrowUpDown />} align="right" />
            )}
          </div>

          {(results.length > 0 || ai) && (
            <div role="group" aria-label="Filter by AI" className="flex items-center gap-xs overflow-x-auto pb-1">
              <span className="type-caption text-muted">AI</span>
              <TagChip label="All AIs" selected={!ai} onClick={() => set('ai', '')} />
              {ais
                .filter((a) => a.enabled)
                .map((a) => (
                  <TagChip key={a.slug} label={a.name} selected={ai === a.slug} onClick={() => set('ai', ai === a.slug ? '' : a.slug)} />
                ))}
            </div>
          )}

          {results.length > 0 ? (
            <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{results.map(card)}</ul>
          ) : (
            !loading && (
              <>
                <EmptyState
                  icon={<SearchX aria-hidden className="size-5" />}
                  title={`No skills match “${q}”`}
                  body={`Check the spelling, try a broader word like “3D”, or browse a category instead.`}
                  action={
                    <Button to="/ai" variant="secondary" size="small" className="mt-1">
                      Browse all skills
                    </Button>
                  }
                />
                {popular.length > 0 && (
                  <section aria-labelledby="popular" className="flex flex-col gap-md pt-xl">
                    <h2 id="popular" className="type-h2 text-primary">
                      Popular right now
                    </h2>
                    <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-4">{popular.map(card)}</ul>
                  </section>
                )}
              </>
            )
          )}
        </>
      )}
    </div>
  )
}
