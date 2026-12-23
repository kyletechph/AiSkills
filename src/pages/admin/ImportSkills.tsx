import { AlertTriangle, Check, FileArchive, Loader2, MinusCircle, Upload, X } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { AdminHeader, Panel } from '@/components/admin/AdminLayout'
import { Button } from '@/components/ui/Button'
import { TagChip } from '@/components/ui/TagChip'
import { Toggle } from '@/components/ui/Toggle'
import { patchSkill, saveSkill, uploadPreview, uploadSkillZip } from '@/lib/api'
import { cn } from '@/lib/cn'
import { pluralize } from '@/lib/format'
import { useLookups, useSkills } from '@/lib/hooks'
import { SLUG_RE, detectWorksWith, skillFromZip } from '@/lib/skillImport'
import { MAX_ZIP_BYTES, readSkillZip, unpackBundle } from '@/lib/skillZip'
import { invalidate } from '@/lib/useData'

type Status = 'waiting' | 'working' | 'done' | 'skipped' | 'failed'
type Row = { id: string; file: File; status: Status; message?: string; slug?: string; title?: string }

const MAX_FILES = 400

/** Upload many skill zips at once: each is read, stored and saved like a single upload. */
export default function ImportSkills() {
  const { data: skills = [] } = useSkills()
  const { ais, categories } = useLookups()
  const [rows, setRows] = useState<Row[]>([])
  const [publish, setPublish] = useState(true)
  const [worksWith, setWorksWith] = useState<string[] | null>(null)
  const [autoAis, setAutoAis] = useState(true)
  const [running, setRunning] = useState(false)
  const [drag, setDrag] = useState(false)
  const allAis = ais.filter((a) => a.enabled).map((a) => a.slug)
  const chosenAis = worksWith ?? allAis

  const [unpacking, setUnpacking] = useState<string | null>(null)
  const [packNote, setPackNote] = useState<string | null>(null)

  /** Adds skill zips; a pack of zips (like design-skills-all.zip) is opened and its skills added one by one. */
  const addFiles = async (list: FileList | null) => {
    if (!list) return
    const picked = [...list].filter((f) => /\.zip$/i.test(f.name))
    const zips: File[] = []
    const notes: string[] = []
    for (const f of picked) {
      try {
        // A pack holds zips and no SKILL.md of its own; anything else is a single skill.
        setUnpacking(f.name)
        const inner = await unpackBundle(f)
        if (inner) {
          zips.push(...inner)
          notes.push(`${f.name}: ${pluralize(inner.length, 'skill zip')} found`)
        } else zips.push(f)
      } catch (e) {
        notes.push(`${f.name}: ${e instanceof Error ? e.message : "couldn't open it"}`)
      }
    }
    setUnpacking(null)
    setPackNote(notes.length ? notes.join(' · ') : null)
    setRows((prev) => {
      const names = new Set(prev.map((r) => r.file.name))
      const fresh = zips
        .filter((f) => !names.has(f.name) && (names.add(f.name), true))
        .map((file) => ({ id: `${file.name}-${file.size}`, file, status: (file.size > MAX_ZIP_BYTES ? 'failed' : 'waiting') as Status, message: file.size > MAX_ZIP_BYTES ? 'That zip is over 20 MB.' : undefined }))
      return [...prev, ...fresh].slice(0, MAX_FILES)
    })
  }

  const update = (id: string, patch: Partial<Row>) => setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const run = async () => {
    setRunning(true)
    const taken = new Set(skills.map((s) => s.slug))
    for (const row of rows) {
      if (row.status === 'done' || row.status === 'skipped') continue
      update(row.id, { status: 'working', message: 'Reading…' })
      try {
        const info = await readSkillZip(row.file)
        if (info.kind === 'plugin') {
          update(row.id, { status: 'skipped', message: 'Plugin: add it from its GitHub repo instead.' })
          continue
        }
        if (!info.description) {
          update(row.id, { status: 'failed', message: 'SKILL.md has no description.' })
          continue
        }
        const draft = skillFromZip(info, '', {
          categories,
          skills,
          worksWith: autoAis ? detectWorksWith(info, allAis) : chosenAis,
          fallbackCategory: categories[0]?.slug ?? '',
          published: publish,
        })
        if (!SLUG_RE.test(draft.slug)) {
          update(row.id, { status: 'failed', message: `Can't make a page name from “${info.name ?? info.folder}”.` })
          continue
        }
        if (taken.has(draft.slug)) {
          // Already imported: just give it the zip's image if it has none yet.
          const current = skills.find((s) => s.slug === draft.slug)
          if (current && !current.preview_url && info.preview) {
            update(row.id, { message: 'Adding image…' })
            await patchSkill(draft.slug, { preview_url: await uploadPreview(draft.slug, info.preview) })
            update(row.id, { status: 'done', slug: draft.slug, title: draft.title, message: 'Already on your site · image added' })
          } else {
            update(row.id, { status: 'skipped', slug: draft.slug, title: draft.title, message: 'Already on your site.' })
          }
          continue
        }
        update(row.id, { message: 'Uploading…' })
        const url = await uploadSkillZip(draft.slug, row.file)
        // A failed image upload shouldn't stop the skill from being added: it keeps the drawn preview.
        let preview_url: string | null = null
        let imageNote = ''
        if (info.preview) {
          try {
            preview_url = await uploadPreview(draft.slug, info.preview)
          } catch (e) {
            imageNote = ` · image not added: ${e instanceof Error ? e.message : 'upload failed'}`
          }
        }
        await saveSkill({ ...draft, download_url: url, preview_url })
        taken.add(draft.slug)
        const aiNames = draft.works_with.length === allAis.length ? 'all AIs' : draft.works_with.map((s) => ais.find((a) => a.slug === s)?.name ?? s).join(', ')
        update(row.id, {
          status: 'done',
          slug: draft.slug,
          title: draft.title,
          message: `${categories.find((c) => c.slug === draft.category)?.name ?? draft.category} · ${aiNames}${draft.author_name && draft.source === 'community' ? ` · by ${draft.author_name}` : ''}${imageNote}`,
        })
      } catch (e) {
        update(row.id, { status: 'failed', message: e instanceof Error ? e.message : 'Something went wrong.' })
      }
    }
    invalidate('skills')
    setRunning(false)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    if (!running) addFiles(e.dataTransfer.files)
  }

  const count = (s: Status) => rows.filter((r) => r.status === s).length
  const pending = rows.filter((r) => r.status === 'waiting' || r.status === 'failed').length
  const finished = !running && rows.length > 0 && pending === 0

  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-lg">
      <AdminHeader
        breadcrumb={
          <nav aria-label="Breadcrumb" className="flex items-center gap-xs type-body-sm text-muted">
            <Link to="/admin/skills" className="hover:text-primary">
              Skills
            </Link>
            <span aria-hidden>/</span>
            <span className="text-primary">Import</span>
          </nav>
        }
        title="Import skill zips"
        subtitle="Add many skills at once. Each zip is read, stored, and filled in the same way as a single upload."
      />

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center gap-sm rounded-xl border border-dashed px-md py-2xl text-center transition-colors',
          drag ? 'border-line-accent bg-accent-subtle' : 'border-line-strong bg-surface',
        )}
      >
        <FileArchive aria-hidden className="size-7 text-accent-fg" />
        <p className="type-title text-primary">Drop all your skill zips here</p>
        <p className="type-body-sm text-muted">Up to {MAX_FILES} at a time · each skill up to 20 MB · a zip full of skill zips works too</p>
        {unpacking && (
          <p className="flex items-center gap-xs type-body-sm text-secondary" aria-live="polite">
            <Loader2 aria-hidden className="size-4 animate-spin" /> Opening {unpacking}…
          </p>
        )}
        {packNote && !unpacking && <p className="type-body-sm text-secondary" aria-live="polite">{packNote}</p>}
        <label className="mt-xs">
          <input type="file" accept=".zip,application/zip" multiple className="peer sr-only" disabled={running} onChange={(e) => addFiles(e.target.files)} />
          <span className="inline-flex cursor-pointer items-center gap-xs rounded-full border border-line-strong bg-elevated px-md py-xs type-label text-primary hover:bg-hover peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--color-border-accent)]">
            <Upload aria-hidden className="size-4" />
            Choose zips
          </span>
        </label>
      </div>

      <Panel title="Options">
        <div className="flex items-center justify-between gap-md">
          <span className="flex flex-col">
            <span className="type-label text-primary">Publish right away</span>
            <span className="type-caption text-muted">Off saves them as drafts so you can check each one first.</span>
          </span>
          <Toggle checked={publish} onChange={setPublish} label="Publish right away" disabled={running} />
        </div>
        <div className="flex items-center justify-between gap-md">
          <span className="flex flex-col">
            <span className="type-label text-primary">Detect which AIs each skill works with</span>
            <span className="type-caption text-muted">
              Skills made for one tool (like “Claude Code hooks”) get only that AI. All others get every AI.
            </span>
          </span>
          <Toggle checked={autoAis} onChange={setAutoAis} label="Detect which AIs each skill works with" disabled={running} />
        </div>
        {!autoAis && (
        <div className="flex flex-col gap-xs">
          <span id="ai-label" className="type-label text-primary">
            Works with
          </span>
          <div role="group" aria-labelledby="ai-label" className="flex flex-wrap gap-xs">
            {ais
              .filter((a) => a.enabled)
              .map((a) => (
                <TagChip
                  key={a.slug}
                  label={a.name}
                  selected={chosenAis.includes(a.slug)}
                  onClick={() => !running && setWorksWith(chosenAis.includes(a.slug) ? chosenAis.filter((x) => x !== a.slug) : [...chosenAis, a.slug])}
                />
              ))}
          </div>
          <span className="type-caption text-muted">Applies to every zip in this import. You can change single skills later.</span>
        </div>
        )}
      </Panel>

      {rows.length > 0 && (
        <Panel
          title={`${pluralize(rows.length, 'zip')}`}
          actions={
            !running && (
              <Button variant="ghost" size="small" onClick={() => setRows([])}>
                Clear list
              </Button>
            )
          }
        >
          <ul className="flex flex-col divide-y divide-line" aria-live="polite">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-sm py-sm">
                <StatusIcon status={r.status} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate type-label text-primary">
                    {r.status === 'done' && r.slug ? (
                      <Link to={`/admin/skills/${r.slug}`} className="hover:underline">
                        {r.title}
                      </Link>
                    ) : (
                      (r.title ?? r.file.name)
                    )}
                  </span>
                  <span className={cn('truncate type-caption', r.status === 'failed' ? 'text-danger' : 'text-muted')}>
                    {r.message ?? `${(r.file.size / 1024).toFixed(0)} KB · waiting`}
                  </span>
                </div>
                {!running && r.status === 'waiting' && (
                  <button type="button" onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))} aria-label={`Remove ${r.file.name}`} className="rounded-sm p-1 text-muted hover:text-primary">
                    <X aria-hidden className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-sm border-t border-line pt-md">
            <p className="type-body-sm text-secondary">
              {count('done')} added · {count('skipped')} skipped · {count('failed')} failed
            </p>
            {finished ? (
              <Button to="/admin/skills" size="small">
                Go to skills
              </Button>
            ) : (
              <Button size="small" onClick={run} disabled={running || pending === 0} iconLeft={running ? <Loader2 className="animate-spin" /> : <Upload />}>
                {running ? 'Importing…' : `Import ${pluralize(pending, 'zip')}`}
              </Button>
            )}
          </div>
        </Panel>
      )}
    </div>
  )
}

function StatusIcon({ status }: { status: Status }) {
  const base = 'size-5 shrink-0'
  if (status === 'working') return <Loader2 aria-label="Working" className={cn(base, 'animate-spin text-accent-fg')} />
  if (status === 'done') return <Check aria-label="Added" className={cn(base, 'text-success')} />
  if (status === 'skipped') return <MinusCircle aria-label="Skipped" className={cn(base, 'text-muted')} />
  if (status === 'failed') return <AlertTriangle aria-label="Failed" className={cn(base, 'text-danger')} />
  return <FileArchive aria-label="Waiting" className={cn(base, 'text-muted')} />
}
