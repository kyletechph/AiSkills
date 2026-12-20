import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { TagChip } from '@/components/ui/TagChip'
import { cn } from '@/lib/cn'
import { sortOptions } from '@/lib/filter'
import type { Category, SortKey } from '@/lib/types'

type FilterSheetProps = {
  open: boolean
  onClose: () => void
  categories: Category[]
  category: string
  sort: SortKey
  tags: string[]
  allTags: string[]
  resultCount: number
  noun: string
  onChange: (next: { category?: string; sort?: SortKey; tags?: string[] }) => void
  onReset: () => void
}

/** Mobile bottom sheet: category radios, sort chips, tag chips. Changes apply live. */
export function FilterSheet(props: FilterSheetProps) {
  const { open, onClose, categories, category, sort, tags, allTags, resultCount, noun, onChange, onReset } = props
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const radio = (value: string, label: string) => (
    <label key={value || 'all'} className="flex cursor-pointer items-center gap-sm py-1.5 type-body text-primary">
      <input
        type="radio"
        name="category"
        value={value}
        checked={category === value}
        onChange={() => onChange({ category: value })}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="flex size-[18px] items-center justify-center rounded-full border border-line-strong peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-line-accent [&>span]:opacity-0 peer-checked:[&>span]:opacity-100"
      >
        <span className="size-1.5 rounded-full bg-white" />
      </span>
      {label}
    </label>
  )

  const section = (title: string) => <h3 className="mb-xs mt-lg type-caption uppercase text-muted first:mt-0">{title}</h3>

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="filters-title"
      className="mx-0 mb-0 mt-auto max-h-[85dvh] w-full max-w-full rounded-t-xl border border-b-0 border-line-strong bg-surface p-0 text-primary backdrop:bg-black/60 lg:hidden"
    >
      <div className="flex flex-col px-lg pb-lg pt-sm">
        <span aria-hidden className="mx-auto mb-md h-1 w-9 rounded-full bg-line-strong" />
        <div className="mb-lg flex items-center justify-between">
          <h2 id="filters-title" className="type-h3">
            Filters
          </h2>
          <button type="button" onClick={onReset} className="type-label text-accent-fg">
            Reset
          </button>
        </div>
        <fieldset>
          <legend className="mb-xs type-caption uppercase text-muted">Category</legend>
          {radio('', 'All categories')}
          {categories.map((c) => radio(c.slug, c.name))}
        </fieldset>
        {section('Sort by')}
        <div className="flex flex-wrap gap-xs">
          {sortOptions.map((o) => (
            <TagChip key={o.value} label={o.label} selected={sort === o.value} onClick={() => onChange({ sort: o.value })} className="type-label" />
          ))}
        </div>
        {allTags.length > 0 && (
          <>
            {section('Tags')}
            <div className="flex flex-wrap gap-xs">
              {allTags.map((t) => (
                <TagChip
                  key={t}
                  label={t}
                  selected={tags.includes(t)}
                  onClick={() => onChange({ tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] })}
                />
              ))}
            </div>
          </>
        )}
        <Button onClick={onClose} className={cn('mt-xl w-full')}>
          Show {resultCount} {noun}
          {resultCount === 1 ? '' : 's'}
        </Button>
      </div>
    </dialog>
  )
}
