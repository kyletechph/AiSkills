import { Eye, EyeOff, Filter, ImagePlus, LayoutGrid, Plus, Trash2, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminHeader } from '@/components/admin/AdminLayout'
import { SkillRow } from '@/components/admin/SkillRow'
import { Button } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { SearchField } from '@/components/ui/SearchField'
import { TypeSwitch } from '@/components/ui/TypeSwitch'
import { deleteSkill, deleteSkills, patchSkill, previewFromStoredZip, setPublished } from '@/lib/api'
import { GITHUB_REPO } from '@/lib/constants'
import { matchesQuery } from '@/lib/filter'
import { pluralize } from '@/lib/format'
import { useLookups, useSkills } from '@/lib/hooks'
import { useToast } from '@/lib/toast'
import { invalidate } from '@/lib/useData'
import type { SkillWithStats } from '@/lib/types'

const PER_PAGE = 8
type Status = 'all' | 'published' | 'draft'

export default function Skills() {
  const [params] = useSearchParams()
  const type = params.get('type') === 'plugin' ? 'plugin' : 'skill'
  const { data: all = [], loading } = useSkills()
  const { categories, categoryName } = useLookups()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<Status>('all')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [toDelete, setToDelete] = useState<SkillWithStats | null>(null)
  const [busy, setBusy] = useState(false)

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [progress, setProgress] = useState<string | null>(null)
  const [confirmBulk, setConfirmBulk] = useState(false)
  const headerBox = useRef<HTMLInputElement>(null)
  useEffect(() => {
    setPage(1)
    setSelected(new Set())
  }, [type, q, status, category])

  const ofType = all.filter((s) => s.type === type)
  const rows = useMemo(
    () =>
      ofType
        .filter((s) => (status === 'all' ? true : status === 'published' ? s.published : !s.published))
        .filter((s) => category === 'all' || s.category === category)
        .filter((s) => matchesQuery(s, q, categoryName(s.category)) || s.slug.includes(q.trim().toLowerCase()))
        .sort((a, b) => Number(b.published) - Number(a.published) || b.downloads - a.downloads),
    [ofType, status, category, q, categoryName],
  )
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE))
  const shown = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const published = (t: string) => all.filter((s) => s.type === t && s.published).length
  const drafts = all.filter((s) => !s.published).length

  const toggleFeatured = async (s: SkillWithStats, featured: boolean) => {
    try {
      await patchSkill(s.slug, { featured })
      invalidate('skills')
      toast(featured ? `${s.title} is featured on the homepage` : `${s.title} removed from the homepage`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save. Try again.', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true)
    try {
      await deleteSkill(toDelete.slug)
      invalidate('skills')
      toast(`Deleted ${toDelete.title}`)
      setToDelete(null)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete. Try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const noun = type === 'plugin' ? 'plugin' : 'skill'

  // Selection covers every row matching the filters, across all pages.
  const picked = rows.filter((s) => selected.has(s.slug))
  const allPicked = rows.length > 0 && picked.length === rows.length
  useEffect(() => {
    if (headerBox.current) headerBox.current.indeterminate = picked.length > 0 && !allPicked
  }, [picked.length, allPicked])
  const toggle = (slug: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (on) next.add(slug)
      else next.delete(slug)
      return next
    })
  const selectAll = (on: boolean) => setSelected(on ? new Set(rows.map((s) => s.slug)) : new Set())

  const bulkPublish = async (published: boolean) => {
    setBusy(true)
    try {
      await setPublished(
        picked.map((s) => s.slug),
        published,
      )
      invalidate('skills')
      toast(`${pluralize(picked.length, noun)} ${published ? 'published' : 'hidden from the site'}`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save. Try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  // Skills imported without their image: read preview.jpg back out of the stored zip.
  const needImage = picked.filter((s) => !s.preview_url && s.download_url)
  const bulkImages = async () => {
    setBusy(true)
    let added = 0
    let none = 0
    let failed = 0
    for (const [i, s] of needImage.entries()) {
      setProgress(`Adding images… ${i + 1} of ${needImage.length}`)
      try {
        if (await previewFromStoredZip(s.slug, s.download_url!)) added++
        else none++
      } catch {
        failed++
      }
    }
    setProgress(null)
    setBusy(false)
    invalidate('skills')
    const parts = [`Added ${pluralize(added, 'image')}`]
    if (none) parts.push(`${none} had no image in the zip (they keep the drawn preview)`)
    if (failed) parts.push(`${failed} failed`)
    toast(parts.join(' · '), failed && !added ? 'error' : undefined)
  }

  const bulkDelete = async () => {
    setBusy(true)
    try {
      await deleteSkills(picked.map((s) => ({ slug: s.slug, download_url: s.download_url })))
      invalidate('skills')
      toast(`Deleted ${pluralize(picked.length, noun)}`)
      setSelected(new Set())
      setConfirmBulk(false)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete. Try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-lg">
      <AdminHeader
        title="Skills & plugins"
        subtitle={`${pluralize(published('skill'), 'skill')} and ${pluralize(published('plugin'), 'plugin')} published · ${pluralize(drafts, 'draft')}. Files live in ${GITHUB_REPO} on GitHub.`}
        actions={
          <>
            <Button to="/admin/skills/import" variant="secondary" size="small" icon={<Upload />}>
              Import zips
            </Button>
            <Button to={`/admin/skills/new${type === 'plugin' ? '?type=plugin' : ''}`} size="small" icon={<Plus />}>
              New {noun}
            </Button>
          </>
        }
      />
      <TypeSwitch
        className="self-start"
        active={type}
        skillsCount={all.filter((s) => s.type === 'skill').length}
        pluginsCount={all.filter((s) => s.type === 'plugin').length}
        skillsTo="/admin/skills"
        pluginsTo="/admin/skills?type=plugin"
      />

      <div className="flex flex-col gap-sm md:flex-row">
        <SearchField className="flex-1" shortcut={false} label="Search by name or slug" placeholder="Search by name or slug" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex gap-sm">
          <Dropdown
            label="Status"
            icon={<Filter />}
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Drafts' },
            ]}
          />
          <Dropdown
            label="Category"
            icon={<LayoutGrid />}
            value={category}
            onChange={setCategory}
            align="right"
            options={[{ value: 'all', label: 'All categories' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
          />
        </div>
      </div>

      {picked.length > 0 && (
        <div role="region" aria-label="Selected" className="sticky top-sm z-10 flex flex-wrap items-center gap-sm rounded-xl border border-line-accent bg-elevated px-md py-sm shadow-card">
          <span className="type-label text-primary">{pluralize(picked.length, `${noun} selected`, `${noun}s selected`)}</span>
          {!allPicked && (
            <button type="button" onClick={() => selectAll(true)} className="type-body-sm text-accent-fg hover:underline">
              Select all {rows.length}
            </button>
          )}
          <span className="flex-1" />
          {progress && <span className="type-body-sm text-secondary" aria-live="polite">{progress}</span>}
          {needImage.length > 0 && (
            <Button variant="ghost" size="small" iconLeft={<ImagePlus />} disabled={busy} onClick={bulkImages}>
              Add images from zips ({needImage.length})
            </Button>
          )}
          <Button variant="ghost" size="small" iconLeft={<Eye />} disabled={busy} onClick={() => bulkPublish(true)}>
            Publish
          </Button>
          <Button variant="ghost" size="small" iconLeft={<EyeOff />} disabled={busy} onClick={() => bulkPublish(false)}>
            Unpublish
          </Button>
          <Button variant="danger" size="small" iconLeft={<Trash2 />} disabled={busy} onClick={() => setConfirmBulk(true)}>
            Delete {picked.length}
          </Button>
          <button type="button" onClick={() => selectAll(false)} aria-label="Clear selection" className="rounded-sm p-1 text-muted hover:text-primary">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <caption className="sr-only">{type === 'plugin' ? 'Plugins' : 'Skills'}</caption>
          <thead className="bg-elevated">
            <tr className="type-caption uppercase text-muted">
              <th scope="col" className="w-10 py-sm pl-md">
                <input
                  ref={headerBox}
                  type="checkbox"
                  checked={allPicked}
                  onChange={(e) => selectAll(e.target.checked)}
                  disabled={!rows.length}
                  aria-label={`Select all ${rows.length} ${noun}s`}
                  className="size-4 cursor-pointer accent-[var(--color-bg-accent)]"
                />
              </th>
              <th scope="col" className="py-sm pl-xs"><span className="sr-only">Preview</span></th>
              <th scope="col" className="py-sm pr-md font-medium">{noun}</th>
              <th scope="col" className="py-sm pr-md font-medium">Category</th>
              <th scope="col" className="py-sm pr-md font-medium">Status</th>
              <th scope="col" className="py-sm pr-md font-medium">Views</th>
              <th scope="col" className="py-sm pr-md font-medium">Downloads</th>
              <th scope="col" className="py-sm pr-md font-medium">Copies</th>
              <th scope="col" className="py-sm pr-md font-medium">Featured</th>
              <th scope="col" className="py-sm pr-md"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <SkillRow key={s.slug} skill={s} categoryName={categoryName(s.category)} onToggleFeatured={(f) => toggleFeatured(s, f)} onDelete={() => setToDelete(s)} selected={selected.has(s.slug)} onSelect={(on) => toggle(s.slug, on)} />
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && (
          <EmptyState
            className="py-2xl"
            title={ofType.length ? `No ${noun}s match` : `No ${noun}s yet`}
            body={ofType.length ? 'Try another search or clear the filters.' : `Add your first ${noun} to get started.`}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-md">
        <p className="type-body-sm text-muted" aria-live="polite">
          {rows.length ? `Showing ${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, rows.length)} of ${rows.length}` : 'Showing 0'}
        </p>
        <div className="flex gap-xs">
          <Button variant="secondary" size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button variant="secondary" size="small" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>

      <Modal
        open={confirmBulk}
        title={`Delete ${pluralize(picked.length, noun)}?`}
        body={
          <>
            {picked
              .slice(0, 5)
              .map((s) => s.title)
              .join(', ')}
            {picked.length > 5 ? ` and ${picked.length - 5} more` : ''} will be removed from the site, with their stats and any uploaded zips. Files on GitHub stay where they are. This can't be undone.
          </>
        }
        confirmLabel={`Delete ${pluralize(picked.length, noun)}`}
        busy={busy}
        onConfirm={bulkDelete}
        onClose={() => setConfirmBulk(false)}
      />
      <Modal
        open={!!toDelete}
        title={`Delete “${toDelete?.title ?? ''}”?`}
        body="It will be removed from the site and its stats will be deleted. The files on GitHub stay where they are. To hide it instead, turn Published off."
        confirmLabel={`Delete ${noun}`}
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  )
}
