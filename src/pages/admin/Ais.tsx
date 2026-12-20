import { Check, Pencil, Plus, Upload } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { AdminHeader, Panel } from '@/components/admin/AdminLayout'
import { SortableList } from '@/components/admin/SortableList'
import { AiLogo } from '@/components/ui/AiLogo'
import { Button } from '@/components/ui/Button'
import { InputField, TextAreaField } from '@/components/ui/InputField'
import { Toggle } from '@/components/ui/Toggle'
import { reorderAis, saveAi, uploadPreview } from '@/lib/api'
import { pluralize } from '@/lib/format'
import { useAis, useSkills } from '@/lib/hooks'
import { useToast } from '@/lib/toast'
import { invalidate } from '@/lib/useData'
import type { Ai } from '@/lib/types'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const blank: Ai = { slug: '', name: '', sort_order: 0, install_steps: '1. Download and unzip {slug}.zip\n2. ', enabled: false, logo_url: null }

export default function Ais() {
  const { data: ais = [] } = useAis()
  const { data: skills = [] } = useSkills()
  const toast = useToast()
  const [editing, setEditing] = useState<{ original?: string; ai: Ai } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const count = (slug: string) => skills.filter((s) => s.published && s.type === 'skill' && s.works_with.includes(slug)).length
  const current = editing ?? (ais[0] ? { original: ais[0].slug, ai: ais[0] } : null)

  const persist = async (fn: () => Promise<void>, ok?: string) => {
    try {
      await fn()
      invalidate('ais')
      if (ok) toast(ok)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save. Try again.', 'error')
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!current) return
    const { ai, original } = current
    const errs: Record<string, string> = {}
    if (!ai.name.trim()) errs.name = 'Add a name.'
    if (!SLUG_RE.test(ai.slug)) errs.slug = 'Lowercase letters, numbers and dashes only.'
    else if (ais.some((a) => a.slug === ai.slug && a.slug !== original)) errs.slug = 'Another AI uses this slug.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    await persist(
      () => saveAi({ ...ai, name: ai.name.trim(), sort_order: original ? ai.sort_order : ais.length + 1 }, original),
      original ? `${ai.name} saved` : `${ai.name} added`,
    )
    setSaving(false)
    setEditing({ original: ai.slug, ai })
  }

  const setField = <K extends keyof Ai>(k: K, v: Ai[K]) => current && setEditing({ ...current, ai: { ...current.ai, [k]: v } })

  const onLogo = async (file?: File) => {
    if (!file || !current) return
    if (file.type !== 'image/svg+xml') return toast('Use an SVG file.', 'error')
    try {
      setField('logo_url', await uploadPreview(current.ai.slug || 'new', file, 'ai-logos/'))
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Upload failed.', 'error')
    }
  }

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-lg">
      <AdminHeader
        title="AIs"
        subtitle="The AIs visitors can pick. Drag to change the order on the Choose your AI page."
        actions={
          <Button size="small" icon={<Plus />} onClick={() => { setErrors({}); setEditing({ ai: { ...blank } }) }}>
            Add AI
          </Button>
        }
      />
      <div className="grid grid-cols-1 items-start gap-lg lg:grid-cols-[minmax(0,1fr)_380px]">
        <SortableList
          label="AIs"
          items={ais}
          getKey={(a) => a.slug}
          getLabel={(a) => a.name}
          activeKey={current?.original}
          onReorder={(keys) => persist(() => reorderAis(keys))}
          renderItem={(a) => (
            <>
              <AiLogo slug={a.slug} name={a.name} src={a.logo_url} size={36} decorative />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-label text-primary">{a.name}</span>
                <span className="type-mono text-muted">/ai/{a.slug}</span>
              </span>
              <span className="hidden type-body-sm text-secondary sm:inline">{pluralize(count(a.slug), 'skill')}</span>
              <Toggle
                checked={a.enabled}
                label={`Show ${a.name} on the site`}
                onChange={(enabled) => persist(() => saveAi({ ...a, enabled }, a.slug), enabled ? `${a.name} is visible` : `${a.name} is hidden`)}
              />
              <button
                type="button"
                onClick={() => { setErrors({}); setEditing({ original: a.slug, ai: a }) }}
                aria-label={`Edit ${a.name}`}
                className="flex size-8 items-center justify-center rounded-sm border border-line bg-elevated text-secondary hover:text-primary"
              >
                <Pencil aria-hidden className="size-4" />
              </button>
            </>
          )}
        />

        {current && (
          <form onSubmit={submit} noValidate>
            <Panel title={current.original ? `Edit ${current.ai.name || current.original}` : 'New AI'}>
              <div className="flex flex-col gap-xs">
                <span className="type-label text-secondary">Logo</span>
                <div className="flex items-center gap-sm">
                  <AiLogo slug={current.ai.slug} name={current.ai.name || '?'} src={current.ai.logo_url} size={48} />
                  <Button type="button" variant="secondary" size="small" icon={<Upload />} onClick={() => fileRef.current?.click()}>
                    Replace SVG
                  </Button>
                  <input ref={fileRef} type="file" accept="image/svg+xml" className="sr-only" tabIndex={-1} onChange={(e) => onLogo(e.target.files?.[0])} />
                </div>
              </div>
              <InputField label="Name" value={current.ai.name} onChange={(e) => setField('name', e.target.value)} error={errors.name} />
              <InputField
                label="URL slug"
                value={current.ai.slug}
                onChange={(e) => setField('slug', e.target.value.toLowerCase())}
                hint={`Used in links: /ai/${current.ai.slug || '…'}`}
                error={errors.slug}
                spellCheck={false}
              />
              <TextAreaField
                label="Install steps (markdown)"
                rows={5}
                className="[&_textarea]:type-mono"
                value={current.ai.install_steps}
                onChange={(e) => setField('install_steps', e.target.value)}
                hint="Shown in the Manual install tab on every skill page. {slug} becomes the skill's folder name."
              />
              <div className="flex justify-end gap-sm">
                <Button type="button" variant="ghost" size="small" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="small" icon={<Check />} disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </Panel>
          </form>
        )}
      </div>
    </div>
  )
}
