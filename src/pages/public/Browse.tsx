import { ArrowUpDown, LayoutGrid, Package, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { AiSwitcher } from '@/components/AiSwitcher'
import { CategoryIcon } from '@/components/CategoryIcon'
import { FilterSheet } from '@/components/FilterSheet'
import { useTitle } from '@/components/PublicLayout'
import { SkillCard } from '@/components/SkillCard'
import { Button } from '@/components/ui/Button'
import { CategoryTab } from '@/components/ui/CategoryTab'
import { Dropdown } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { SearchField } from '@/components/ui/SearchField'
import { SidebarItem } from '@/components/ui/SidebarItem'
import { TagChip } from '@/components/ui/TagChip'
import { TypeSwitch } from '@/components/ui/TypeSwitch'
import { PAGE_SIZE } from '@/lib/constants'
import { filterSkills, matchesQuery, sortOptions, topTags } from '@/lib/filter'
import { pluralize } from '@/lib/format'
import { useAis, useCategories, usePublishedSkills } from '@/lib/hooks'
import { setPreferredAi } from '@/lib/preferences'
import type { SortKey } from '@/lib/types'
import { Reveal, stagger } from '@/components/motion/Reveal'

export default function Browse({ type }: { type: 'skill' | 'plugin' }) {
  const { aiSlug = 'claude' } = useParams()
  const [params, setParams] = useSearchParams()
  const { data: ais, loading: aisLoading } = useAis()
  const { data: categories = [] } = useCategories()
  const { data: all = [], loading } = usePublishedSkills()
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sidebarFilter, setSidebarFilter] = useState('')

  const ai = ais?.find((a) => a.slug === aiSlug)
  const noun = type === 'plugin' ? 'plugin' : 'skill'
  const category = params.get('category') ?? ''
  const q = params.get('q') ?? ''
  const sort = (params.get('sort') as SortKey) || 'downloads'
  const tags = useMemo(() => params.get('tags')?.split(',').filter(Boolean) ?? [], [params])

  useTitle(ai ? `Free ${ai.name} ${noun}s` : undefined, ai ? `Browse free ${ai.name} ${noun}s for design, coding, writing and animation, with install steps for ${ai.name}.` : undefined)
  useEffect(() => {
    if (ai) setPreferredAi(ai.slug)
  }, [ai])
  useEffect(() => setLimit(PAGE_SIZE), [aiSlug, type, category, q, sort, tags])

  const forAi = useMemo(() => all.filter((s) => s.works_with.includes(aiSlug)), [all, aiSlug])
  const ofType = useMemo(() => forAi.filter((s) => s.type === type), [forAi, type])
  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug
  const results = filterSkills(ofType, { category: category || undefined, q, tags, sort }, catName)
  const allTags = topTags(ofType)

  const update = (next: Record<string, string | string[] | undefined>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      const val = Array.isArray(v) ? v.join(',') : v
      if (val) p.set(k, val)
      else p.delete(k)
    }
    if (p.get('sort') === 'downloads') p.delete('sort')
    setParams(p, { replace: true })
  }
  const toggleTag = (t: string) => update({ tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] })
  const reset = () => setParams(new URLSearchParams(), { replace: true })
  const activeFilterCount = (category ? 1 : 0) + tags.length + (sort !== 'downloads' ? 1 : 0)

  if (!aisLoading && ais && !ai) return <Navigate to="/ai" replace />
  if (!ai) return <div className="min-h-[60vh]" aria-busy="true" />

  const base = `/ai/${ai.slug}`
  const browseHref = (slug: string) => (type === 'plugin' ? `/ai/${slug}/plugins` : `/ai/${slug}`)
  const sidebarList = ofType.filter((s) => matchesQuery(s, sidebarFilter, catName(s.category)))
  const title = `${ai.name} ${noun}s`
  const subtitle =
    type === 'plugin'
      ? `${pluralize(ofType.length, 'plugin')} for ${ai.slug === 'claude' ? 'Claude Code' : ai.name} · each one bundles skills, commands and hooks`
      : `${pluralize(ofType.length, 'skill')} that work with ${ai.name} · Updated weekly`

  const categoryTabs = (
    <>
      <CategoryTab
        label={type === 'plugin' ? 'All plugins' : 'All skills'}
        icon={<LayoutGrid />}
        active={!category}
        onClick={() => update({ category: undefined })}
      />
      {categories.map((c) => (
        <CategoryTab key={c.slug} label={c.name} icon={<CategoryIcon icon={c.icon} />} active={category === c.slug} onClick={() => update({ category: c.slug })} />
      ))}
    </>
  )

  return (
    <div className="flex gap-lg px-md pb-2xl">
      {/* Sidebar (desktop) */}
      <aside aria-label={`${ai.name} ${noun}s`} className="sticky top-md hidden max-h-[calc(100dvh-32px)] w-[280px] shrink-0 flex-col gap-md self-start overflow-y-auto rounded-xl border border-line bg-surface p-sm lg:flex">
        <AiSwitcher ais={ais!.filter((a) => a.enabled)} current={ai} hrefFor={browseHref} label={`Viewing ${noun}s for`} />
        <div className="flex flex-col gap-0.5">{categoryTabs}</div>
        <SearchField
          shortcut={false}
          label={`Filter ${noun}s`}
          placeholder={`Filter ${pluralize(ofType.length, noun)}…`}
          value={sidebarFilter}
          onChange={(e) => setSidebarFilter(e.target.value)}
        />
        <nav aria-label={`${noun}s by category`} className="flex flex-col gap-sm">
          {categories.map((c) => {
            const items = sidebarList.filter((s) => s.category === c.slug).sort((a, b) => b.downloads - a.downloads)
              .slice(0, sidebarFilter ? undefined : 4)
            if (!items.length) return null
            return (
              <div key={c.slug} className="flex flex-col gap-0.5">
                <h3 className="pb-1.5 pl-sm pt-1 type-caption text-muted">{c.name}</h3>
                {items.map((s) => (
                  <SidebarItem key={s.slug} label={s.title} to={`/${s.type === 'plugin' ? 'plugins' : 'skills'}/${s.slug}`} />
                ))}
              </div>
            )
          })}
          {!sidebarList.length && <p className="px-sm type-body-sm text-muted">Nothing matches “{sidebarFilter}”.</p>}
        </nav>
      </aside>

      {/* Main */}
      <section aria-labelledby="browse-title" className="flex min-w-0 flex-1 flex-col gap-lg pt-md lg:pt-lg">
        <div className="lg:hidden">
          <AiSwitcher ais={ais!.filter((a) => a.enabled)} current={ai} hrefFor={browseHref} label={`Viewing ${noun}s for`} variant="pill" />
        </div>
        <div className="flex flex-col gap-md md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-1.5">
            <h1 id="browse-title" className="type-h2 text-primary md:type-h1">
              {title}
            </h1>
            <p className="type-body-sm text-secondary md:hidden">{pluralize(ofType.length, noun)}</p>
            <p className="hidden type-body text-secondary md:block">{subtitle}</p>
          </div>
          <TypeSwitch
            active={type}
            skillsCount={forAi.filter((s) => s.type === 'skill').length}
            pluginsCount={forAi.filter((s) => s.type === 'plugin').length}
            skillsTo={base}
            pluginsTo={`${base}/plugins`}
            className="shrink-0"
          />
        </div>

        {/* Filter bar */}
        <div className="flex gap-2.5">
          <SearchField
            className="min-w-0 flex-1"
            label={`Search ${ai.name} ${noun}s`}
            placeholder={`Search ${ai.name} ${noun}s`}
            defaultValue={q}
            key={q}
            onSubmit={(v) => update({ q: v.trim() || undefined })}
            onChange={(e) => !e.target.value && q && update({ q: undefined })}
          />
          <Dropdown
            className="hidden shrink-0 md:block"
            label="Category"
            icon={<LayoutGrid />}
            value={category}
            options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
            onChange={(v) => update({ category: v || undefined })}
          />
          <Dropdown
            className="hidden shrink-0 md:block"
            align="right"
            label="Sort"
            icon={<ArrowUpDown />}
            value={sort}
            options={sortOptions}
            onChange={(v) => update({ sort: v })}
          />
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label={`Filters${activeFilterCount ? `, ${activeFilterCount} active` : ''}`}
            className="flex h-11 shrink-0 items-center gap-xs rounded-md border border-line bg-surface px-sm text-primary md:hidden"
          >
            <SlidersHorizontal aria-hidden className="size-[18px]" strokeWidth={2} />
            {activeFilterCount > 0 && <span className="rounded-full bg-accent-subtle px-1.5 type-caption text-accent-fg">{activeFilterCount}</span>}
          </button>
        </div>

        {/* Category tabs (mobile, horizontal) */}
        <div className="-mx-md flex gap-1 overflow-x-auto px-md lg:hidden [&>*]:w-auto [&>*]:shrink-0">{categoryTabs}</div>

        {/* Tags (desktop) */}
        {allTags.length > 0 && (
          <div className="hidden flex-wrap items-center gap-xs md:flex" role="group" aria-label="Filter by tag">
            <span className="mr-1 type-caption text-muted">Tags</span>
            <TagChip label="all" selected={!tags.length} onClick={() => update({ tags: undefined })} />
            {allTags.map((t) => (
              <TagChip key={t} label={t} selected={tags.includes(t)} onClick={() => toggleTag(t)} />
            ))}
          </div>
        )}

        {/* Grid */}
        <p className="sr-only" aria-live="polite">
          {pluralize(results.length, noun)} found
        </p>
        {loading ? (
          <div className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="aspect-[300/266] animate-pulse rounded-xl border border-line bg-surface" />
            ))}
          </div>
        ) : results.length ? (
          <>
            <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-3">
              {results.slice(0, limit).map((s, i) => (
                <Reveal as="li" key={s.slug} delay={stagger(i % PAGE_SIZE)}>
                  <SkillCard skill={s} category={categories.find((c) => c.slug === s.category)} showType={type === 'plugin'} className="h-full" />
                </Reveal>
              ))}
            </ul>
            {results.length > limit && (
              <Button variant="secondary" size="small" className="self-center" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                Load more {noun}s
              </Button>
            )}
          </>
        ) : ofType.length === 0 && type === 'plugin' ? (
          <EmptyState
            icon={<Package aria-hidden className="size-6" strokeWidth={2} />}
            title={`No ${ai.name} plugins yet`}
            body={
              <>
                Plugins use each AI’s own format, and right now they’re built for Claude Code. <Link to={base} className="text-accent-fg underline-offset-2 hover:underline">Browse {ai.name} skills</Link> instead.
              </>
            }
          />
        ) : (
          <EmptyState
            title={`No ${noun}s found`}
            body="Try a different word, or clear your filters."
            action={
              <Button variant="secondary" size="small" onClick={reset}>
                Clear filters
              </Button>
            }
          />
        )}
      </section>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        categories={categories}
        category={category}
        sort={sort}
        tags={tags}
        allTags={allTags}
        resultCount={results.length}
        noun={noun}
        onChange={(n) => update({ ...('category' in n ? { category: n.category || undefined } : {}), ...(n.sort ? { sort: n.sort } : {}), ...(n.tags ? { tags: n.tags } : {}) })}
        onReset={reset}
      />
    </div>
  )
}

