import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AdminHeader } from '@/components/admin/AdminLayout'
import { SortableList } from '@/components/admin/SortableList'
import { CategoryIcon, iconKeys } from '@/components/CategoryIcon'
import { Button } from '@/components/ui/Button'
import { InputField } from '@/components/ui/InputField'
import { Modal } from '@/components/ui/Modal'
import { deleteCategory, reorderCategories, saveCategory } from '@/lib/api'
import { cn } from '@/lib/cn'
import { GITHUB_REPO } from '@/lib/constants'
import { pluralize } from '@/lib/format'
import { useCategories, useSkills } from '@/lib/hooks'
import { useToast } from '@/lib/toast'
import { invalidate } from '@/lib/useData'
import type { Category } from '@/lib/types'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const iconButton = 'flex size-8 items-center justify-center rounded-sm border border-line bg-elevated text-secondary transition-colors hover:text-primary disabled:opacity-40 disabled:hover:text-secondary [&_svg]:size-4'

export default function Categories() {
  const { data: categories = [] } = useCategories()
  const { data: skills = [] } = useSkills()
  const toast = useToast()
  const [form, setForm] = useState<{ original?: string; cat: Category; slugTouched: boolean } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [toDelete, setToDelete] = useState<Category | null>(null)

  const count = (slug: string) => skills.filter((s) => s.category === slug).length

  const run = async (fn: () => Promise<void>, ok?: string) => {
    try {
      await fn()
      invalidate('categories')
      if (ok) toast(ok)
      return true
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save. Try again.', 'error')
      return false
    }
  }

  const startNew = () => {
    setErrors({})
    setForm({ cat: { slug: '', name: '', description: '', icon: iconKeys[0], sort_order: categories.length + 1 }, slugTouched: false })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    const { cat, original } = form
    const errs: Record<string, string> = {}
    if (!cat.name.trim()) errs.name = 'Add a name.'
    if (!SLUG_RE.test(cat.slug)) errs.slug = 'Lowercase letters, numbers and dashes only.'
    else if (categories.some((c) => c.slug === cat.slug && c.slug !== original)) errs.slug = 'Another category uses this folder.'
    if (original && original !== cat.slug && count(original) > 0) errs.slug = 'Move its skills first: the folder name is part of every skill path.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (await run(() => saveCategory({ ...cat, name: cat.name.trim() }, original), original ? `${cat.name} saved` : `${cat.name} added`)) setForm(null)
  }

  const set = <K extends keyof Category>(k: K, v: Category[K]) => {
    if (!form) return
    const cat = { ...form.cat, [k]: v }
    if (k === 'name' && !form.slugTouched && !form.original) cat.slug = slugify(String(v))
    setForm({ ...form, cat, slugTouched: form.slugTouched || k === 'slug' })
  }

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-lg">
      <AdminHeader
        title="Categories"
        subtitle="Shown as tabs on the browse page. Each skill has one main category."
        actions={
          <Button size="small" icon={<Plus />} onClick={startNew}>
            Add category
          </Button>
        }
      />
      <SortableList
        label="Categories"
        items={categories}
        getKey={(c) => c.slug}
        getLabel={(c) => c.name}
        activeKey={form?.original}
        onReorder={(keys) => run(() => reorderCategories(keys))}
        renderItem={(c) => {
          const n = count(c.slug)
          return (
            <>
              <span className="flex size-9 items-center justify-center rounded-md bg-accent-subtle">
                <CategoryIcon icon={c.icon} className="size-[18px] text-accent-fg" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-label text-primary">{c.name}</span>
                <span className="truncate type-mono text-muted">skills/{c.slug}/</span>
              </span>
              <span className="hidden type-body-sm text-secondary sm:inline">{pluralize(n, 'skill')}</span>
              <button type="button" className={iconButton} aria-label={`Edit ${c.name}`} onClick={() => { setErrors({}); setForm({ original: c.slug, cat: c, slugTouched: true }) }}>
                <Pencil aria-hidden />
              </button>
              <button
                type="button"
                className={cn(iconButton, 'hover:text-danger')}
                aria-label={n ? `${c.name} has skills and can't be deleted` : `Delete ${c.name}`}
                title={n ? 'Move or delete its skills first' : undefined}
                disabled={n > 0}
                onClick={() => setToDelete(c)}
              >
                <Trash2 aria-hidden />
              </button>
            </>
          )
        }}
      />

      {form && (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md rounded-xl border border-line-accent bg-surface p-lg">
          <h2 className="type-title text-primary">{form.original ? `Edit ${form.original}` : 'New category'}</h2>
          <div className="grid grid-cols-1 gap-md md:grid-cols-[1fr_1fr_auto]">
            <InputField label="Name" value={form.cat.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus placeholder="3D & Motion" />
            <InputField label="Folder name" value={form.cat.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} error={errors.slug} spellCheck={false} placeholder="3d-motion" />
            <fieldset className="flex flex-col gap-xs">
              <legend className="pb-xs type-label text-secondary">Icon</legend>
              <div role="radiogroup" aria-label="Icon" className="flex flex-wrap gap-xs">
                {iconKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={form.cat.icon === k}
                    aria-label={k}
                    onClick={() => set('icon', k)}
                    className={cn(
                      'flex size-10 items-center justify-center rounded-md border transition-colors',
                      form.cat.icon === k ? 'border-line-accent bg-accent-subtle text-accent-fg' : 'border-line bg-page text-secondary hover:text-primary',
                    )}
                  >
                    <CategoryIcon icon={k} className="size-[18px]" />
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <InputField label="Description" value={form.cat.description} onChange={(e) => set('description', e.target.value)} hint="Shown on the homepage category cards." />
          <p className="type-body-sm text-muted">
            Create the matching folder in {GITHUB_REPO}/skills/{form.cat.slug || '…'}/ before adding skills to it.
          </p>
          <div className="flex gap-sm">
            <Button type="submit" size="small" icon={<Plus />}>
              {form.original ? 'Save category' : 'Add category'}
            </Button>
            <Button type="button" variant="ghost" size="small" onClick={() => setForm(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <Modal
        open={!!toDelete}
        title={`Delete “${toDelete?.name ?? ''}”?`}
        body="The tab disappears from the browse page. The folder on GitHub stays where it is."
        confirmLabel="Delete category"
        onConfirm={async () => {
          if (toDelete && (await run(() => deleteCategory(toDelete.slug), `Deleted ${toDelete.name}`))) setToDelete(null)
        }}
        onClose={() => setToDelete(null)}
      />
    </div>
  )
}
