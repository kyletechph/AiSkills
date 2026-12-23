import { AlertTriangle, Check, ExternalLink, FileArchive, FolderGit2, LayoutGrid, Loader2, Package, Plus, Trash2, Upload, Users, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AdminHeader, Panel } from '@/components/admin/AdminLayout'
import { AutoPreview } from '@/components/AutoPreview'
import { CategoryIcon } from '@/components/CategoryIcon'
import { SkillCard } from '@/components/SkillCard'
import { Button } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { InputField, TextAreaField } from '@/components/ui/InputField'
import { Modal } from '@/components/ui/Modal'
import { TagChip } from '@/components/ui/TagChip'
import { Toggle } from '@/components/ui/Toggle'
import { checkCommunityOnGitHub, checkSkillOnGitHub, uploadSkillZip, deleteSkill, getSkillStats, patchSkill, saveSkill, uploadPreview, type SkillInput, type SkillMdResult } from '@/lib/api'
import { cn } from '@/lib/cn'
import { guessCategory, readSkillZip } from '@/lib/skillZip'
import { topTags } from '@/lib/filter'
import { MAX_SHORT, SLUG_RE, detectWorksWith, shortFrom, titleCase, toSlug } from '@/lib/skillImport'
import { GITHUB_REPO, GITHUB_URL } from '@/lib/constants'
import { fullNumber } from '@/lib/format'
import { useLookups, useSkills } from '@/lib/hooks'
import { useToast } from '@/lib/toast'
import { invalidate, useData } from '@/lib/useData'
import type { ItemType, SkillWithStats } from '@/lib/types'

const REPO_RE = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/
const lastSegment = (p: string) => p.replace(/\/+$/, '').split('/').pop() ?? ''
const MAX_MEDIA = 20 * 1024 * 1024
const MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'video/mp4']

type Check = { state: 'idle' } | { state: 'checking' } | ({ state: 'done' } & SkillMdResult) | { state: 'error'; message: string }

function emptyForm(type: ItemType, category: string): SkillInput {
  return {
    slug: '',
    type,
    title: '',
    category,
    short_description: '',
    long_description: '',
    works_with: type === 'plugin' ? ['claude'] : [],
    tags: [],
    has_scripts: false,
    preview_url: null,
    featured: false,
    published: false,
    highlights: [],
    file_tree: '',
    access: [],
    source: 'original',
    author_name: null,
    author_url: null,
    repo: null,
    repo_path: null,
    license: null,
    install_commands: [],
    download_url: null,
  }
}

function TypeCard({ active, icon, title, body, onClick }: { active: boolean; icon: ReactNode; title: string; body: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex flex-1 items-center gap-sm rounded-lg border p-md text-left transition-colors [&_svg]:size-5 [&_svg]:shrink-0',
        active ? 'border-line-accent bg-accent-subtle text-accent-fg' : 'border-line bg-page text-secondary hover:border-line-strong',
      )}
    >
      {icon}
      <span className="flex flex-col">
        <span className="type-label text-primary">{title}</span>
        <span className="type-caption text-muted">{body}</span>
      </span>
    </button>
  )
}

/** Remount the editor per route so its local form state never leaks between skills. */
export default function SkillEditRoute() {
  const { slug } = useParams()
  return <SkillEdit key={slug ?? 'new'} />
}

function SkillEdit() {
  const { slug: routeSlug } = useParams()
  const isNew = !routeSlug
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data: skills, loading } = useSkills()
  const { ais, categories } = useLookups()
  const existing = useMemo(() => skills?.find((s) => s.slug === routeSlug), [skills, routeSlug])
  const stats = useData(existing ? `skillstats:${existing.slug}` : null, () => getSkillStats(existing!.slug, 30))

  const [form, setForm] = useState<SkillInput | null>(null)
  const [path, setPath] = useState('')
  /** Community items: the slug of our page, which can differ from the author's folder name. */
  const [pageSlug, setPageSlug] = useState('')
  const [check, setCheck] = useState<Check>({ state: 'idle' })
  const [tagDraft, setTagDraft] = useState('')
  const [addingTag, setAddingTag] = useState(false)
  const [saving, setSaving] = useState<'draft' | 'publish' | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [zipImageBusy, setZipImageBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)
  const zipRef = useRef<HTMLInputElement>(null)
  const [zip, setZip] = useState<{ name: string; files: number; busy: boolean } | null>(null)
  const [zipDrag, setZipDrag] = useState(false)
  const checkSeq = useRef(0)

  // Initialise the form once data is available.
  useEffect(() => {
    if (form) return
    if (isNew && categories.length) {
      const type: ItemType = params.get('type') === 'plugin' ? 'plugin' : 'skill'
      setForm(emptyForm(type, categories[0].slug))
      setPath(type === 'plugin' ? '' : `${categories[0].slug}/`)
    } else if (existing) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { views, downloads, copies, created_at, updated_at, ...rest } = existing
      setForm(rest)
      if (existing.source === 'community') {
        setPath(existing.repo_path ?? '')
        setPageSlug(existing.slug)
      } else setPath(existing.type === 'plugin' ? existing.slug : `${existing.category}/${existing.slug}`)
      setCheck({ state: 'done', found: true, hasScripts: existing.has_scripts, path: '' })
    }
  }, [form, isNew, existing, categories, params])

  const set = <K extends keyof SkillInput>(key: K, value: SkillInput[K]) => setForm((f) => (f ? { ...f, [key]: value } : f))

  /** Reads preview.jpg (or .png/.webp/.gif) back out of the stored zip and uses it as the image. */
  const applyZipImage = async () => {
    if (!form?.download_url) return
    setZipImageBusy(true)
    try {
      const res = await fetch(form.download_url)
      if (!res.ok) throw new Error("Couldn't download the stored zip.")
      const info = await readSkillZip(new File([await res.blob()], `${form.slug || 'skill'}.zip`, { type: 'application/zip' }))
      if (!info.preview) return toast('That zip has no preview image. The drawn preview stays.', 'error')
      set('preview_url', await uploadPreview(form.slug || 'skill', info.preview))
      toast('Image added from the zip. Save to keep it.')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not read the zip.', 'error')
    } finally {
      setZipImageBusy(false)
    }
  }

  const parsed = useMemo(() => {
    if (!form) return { category: '', slug: '' }
    if (form.source === 'community')
      return { category: form.category, slug: pageSlug.trim() || toSlug(lastSegment(path.trim()) || (form.repo ?? '').split('/')[1] || '') }
    if (form.type === 'plugin') return { category: form.category, slug: path.trim() }
    const [category = '', slug = ''] = path.trim().replace(/^\/+|\/+$/g, '').split('/')
    return { category, slug }
  }, [path, form, pageSlug])

  const runCommunityCheck = async () => {
    if (!form?.repo || !REPO_RE.test(form.repo)) {
      setCheck({ state: 'idle' })
      return
    }
    const seq = ++checkSeq.current
    setCheck({ state: 'checking' })
    try {
      const res = await checkCommunityOnGitHub(form.repo, path, form.type)
      if (seq !== checkSeq.current) return
      setCheck(res.found ? { state: 'done', found: true, hasScripts: res.hasScripts, path: res.path } : { state: 'done', found: false, path: res.path })
      if (res.found) {
        setForm((f) =>
          f && {
            ...f,
            title: f.title || (res.name ? titleCase(res.name) : ''),
            short_description: f.short_description || (res.description ?? '').slice(0, MAX_SHORT),
            has_scripts: res.hasScripts,
            author_name: f.author_name || res.ownerName || res.owner,
            author_url: f.author_url || `https://github.com/${res.owner}`,
            license: f.license || res.license || null,
          },
        )
      }
    } catch {
      if (seq === checkSeq.current) setCheck({ state: 'error', message: "Couldn't reach GitHub. Check your connection and try again." })
    }
  }

  const runCheck = async () => {
    if (!form) return
    if (form.download_url) return // files come from the uploaded zip
    if (form.source === 'community') return runCommunityCheck()
    const { category, slug } = parsed
    if (!SLUG_RE.test(slug) || (form.type === 'skill' && !categories.some((c) => c.slug === category))) {
      setCheck({ state: 'idle' })
      return
    }
    const seq = ++checkSeq.current
    setCheck({ state: 'checking' })
    try {
      const res = await checkSkillOnGitHub(category, slug, form.type)
      if (seq !== checkSeq.current) return
      setCheck({ state: 'done', ...res })
      if (res.found) {
        setForm((f) =>
          f && {
            ...f,
            slug,
            category: f.type === 'skill' ? category : f.category,
            title: f.title || (res.name ? titleCase(res.name) : ''),
            short_description: f.short_description || (res.description ?? '').slice(0, MAX_SHORT),
            has_scripts: res.hasScripts,
          },
        )
      }
    } catch {
      if (seq === checkSeq.current) setCheck({ state: 'error', message: "Couldn't reach GitHub. Check your connection and try again." })
    }
  }

  // Debounced check while typing the folder path.
  useEffect(() => {
    if (!form) return
    if (!isNew && existing && existing.source === form.source) {
      const same =
        form.source === 'community'
          ? form.repo === existing.repo && (path || null) === existing.repo_path
          : parsed.slug === existing.slug && (form.type === 'plugin' || parsed.category === existing.category)
      if (same) return
    }
    if (form.download_url) return
    const t = window.setTimeout(runCheck, 600)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // download_url is a dependency so a pending GitHub check is cancelled the moment a zip is read.
  }, [path, form?.type, form?.source, form?.repo, form?.download_url])

  if (!isNew && !loading && skills && !existing) {
    return (
      <EmptyState
        className="py-4xl"
        title="Skill not found"
        body="It may have been deleted or renamed."
        action={<Button to="/admin/skills" variant="secondary" size="small">Back to skills</Button>}
      />
    )
  }
  if (!form) return <div className="min-h-[60vh]" aria-busy="true" />

  const noun = form.type === 'plugin' ? 'plugin' : 'skill'
  const found = check.state === 'done' && check.found
  const notFound = check.state === 'done' && !check.found
  const locked = !found
  const community = form.source === 'community'
  const repoPath = community
    ? `${form.repo}/${path ? path.replace(/^\/+|\/+$/g, '') + '/' : ''}`
    : form.type === 'plugin'
      ? `plugins/${parsed.slug}/`
      : `skills/${parsed.category}/${parsed.slug}/`

  const changeSource = (source: 'original' | 'community') => {
    if (source === form.source) return
    setForm({ ...form, source })
    setPath(source === 'community' ? '' : form.type === 'plugin' ? '' : `${form.category}/`)
    setPageSlug('')
    setCheck({ state: 'idle' })
  }

  const changeType = (type: ItemType) => {
    if (type === form.type) return
    setForm({ ...form, type, works_with: type === 'plugin' ? ['claude'] : form.works_with.length ? form.works_with : ais.map((a) => a.slug) })
    if (!community) setPath(type === 'plugin' ? parsed.slug : `${form.category}/${parsed.slug}`)
    setCheck({ state: 'idle' })
  }

  const changeCategory = (category: string) => {
    set('category', category)
    if (form.type === 'skill' && !community) setPath(`${category}/${parsed.slug}`)
  }

  const addTag = () => {
    const t = tagDraft.trim().toLowerCase().replace(/\s+/g, '-')
    if (t && !form.tags.includes(t)) set('tags', [...form.tags, t])
    setTagDraft('')
    setAddingTag(false)
  }

  const onTagKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addTag()
    } else if (e.key === 'Escape') {
      setTagDraft('')
      setAddingTag(false)
    }
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (!MEDIA_TYPES.includes(file.type)) return toast('Use a PNG, JPG, WebP or MP4 file.', 'error')
    if (file.size > MAX_MEDIA) return toast('That file is over 20 MB.', 'error')
    setUploading(true)
    try {
      set('preview_url', await uploadPreview(parsed.slug || 'new', file))
      toast('Preview uploaded')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Upload failed. Try again.', 'error')
    } finally {
      setUploading(false)
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (!locked) handleFile(e.dataTransfer.files[0])
  }

  const validateErrors = () => {
    const e: Record<string, string> = {}
    const slugField = community ? 'pageSlug' : 'path'
    if (!SLUG_RE.test(parsed.slug)) e[slugField] = community || form.type === 'plugin' ? 'Use lowercase letters, numbers and dashes.' : 'Use category/folder-name, lowercase with dashes.'
    else if (skills?.some((s) => s.slug === parsed.slug && s.slug !== existing?.slug)) e[slugField] = 'Another skill already uses this name.'
    if (community) {
      if (!form.download_url && (!form.repo || !REPO_RE.test(form.repo))) e.repo = 'Use owner/repository, like anthropics/skills.'
      if (form.download_url && form.repo && !REPO_RE.test(form.repo)) e.repo = 'Use owner/repository, or leave it empty.'
      if (!form.author_name?.trim()) e.author = 'Credit the author by name.'
      if (form.author_url && !/^https:\/\//.test(form.author_url)) e.authorUrl = 'Use a full https:// link.'
      if (form.type === 'plugin' && !form.install_commands.length) e.commands = "Paste the install commands from the author's README."
    }
    if (!form.title.trim()) e.title = 'Add a title.'
    if (!form.short_description.trim()) e.short = 'Add a short description.'
    if (form.works_with.length === 0) e.works = 'Pick at least one AI.'
    return e
  }

  const validate = () => {
    const e = validateErrors()
    setErrors(e)
    return Object.keys(e).length === 0
  }


  const save = async (publish: boolean) => {
    if (!validate()) {
      // Say which fields, so it's clear even when they're scrolled out of view.
      const labels: Record<string, string> = {
        path: 'folder name', pageSlug: 'page name', repo: 'GitHub repository', author: 'author',
        authorUrl: 'author link', commands: 'install commands', title: 'title', short: 'short description', works: 'works with',
      }
      const bad = Object.keys(validateErrors()).map((k) => labels[k] ?? k)
      return toast(`Check the ${bad.join(', ')} first.`, 'error')
    }
    setSaving(publish ? 'publish' : 'draft')
    try {
      const credit = community
        ? {
            repo_path: path.trim().replace(/^\/+|\/+$/g, '') || null,
            author_name: form.author_name?.trim() || null,
            author_url: form.author_url?.trim() || null,
            license: form.license?.trim() || null,
            install_commands: form.install_commands.map((c) => c.trim()).filter(Boolean),
          }
        : { repo: null, repo_path: null, author_name: null, author_url: null, license: null, install_commands: [] }
      const input: SkillInput = {
        ...form,
        ...credit,
        slug: parsed.slug,
        title: form.title.trim(),
        short_description: form.short_description.trim(),
        published: publish,
      }
      await saveSkill(input, existing?.slug)
      invalidate('skills')
      toast(publish ? `${input.title} is live` : 'Draft saved')
      if (isNew || existing?.slug !== input.slug) navigate(`/admin/skills/${input.slug}`, { replace: true })
      else setForm(input)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save. Try again.', 'error')
    } finally {
      setSaving(null)
    }
  }

  /** Reads a skill .zip, fills in the form, and stores the zip as the download. */
  const handleZip = async (file: File | undefined) => {
    if (!file) return
    setZip({ name: file.name, files: 0, busy: true })
    try {
      const info = await readSkillZip(file)
      if (info.kind === 'plugin') {
        setZip(null)
        return toast("That's a plugin. Plugins install from a GitHub repo, so add it with “Someone else's repo” or push it to ours.", 'error')
      }
      const slug = toSlug(info.name || info.folder)
      const description = info.description ?? ''
      const category = guessCategory(`${info.name ?? ''} ${description} ${info.body.slice(0, 2000)}`, categories, form.category)
      const vocabulary = topTags(skills ?? [], 40)
      const haystack = `${info.name ?? ''} ${description}`.toLowerCase()
      const url = await uploadSkillZip(slug || 'skill', file)
      // Keep an image the admin already chose; otherwise use the zip's preview.png.
      const preview_url = form.preview_url ?? (info.preview ? await uploadPreview(slug || 'skill', info.preview) : null)
      // A CREDITS.md means someone else made it: switch to a credited community item.
      const credited = info.credit
      const source = credited ? 'community' : form.source
      setForm({
        ...form,
        source,
        ...(credited && {
          author_name: credited.author ?? null,
          author_url: credited.authorUrl ?? null,
          repo: credited.repo ?? null,
          repo_path: credited.repoPath ?? null,
        }),
        type: 'skill',
        preview_url,
        slug,
        title: titleCase(info.name || info.folder),
        short_description: shortFrom(description),
        long_description: description,
        highlights: info.highlights,
        file_tree: info.fileTree,
        has_scripts: info.hasScripts,
        category,
        works_with: detectWorksWith(info, ais.filter((a) => a.enabled).map((a) => a.slug)),
        tags: [...new Set([...form.tags, ...vocabulary.filter((t) => haystack.includes(t.replace(/-/g, ' ')))])].slice(0, 6),
        license: info.license ?? form.license,
        ...(!credited && { author_name: form.author_name || info.author || null }),
        download_url: url,
      })
      if (credited) setPath(credited.repoPath ?? '')
      if (source === 'community') setPageSlug(slug)
      else setPath(`${category}/${slug}`)
      setCheck({ state: 'done', found: true, hasScripts: info.hasScripts, path: '' })
      setZip({ name: file.name, files: info.fileCount, busy: false })
      toast(credited ? `Read ${file.name}. Credit to ${credited.author} was filled in.` : `Read ${file.name}. Check the details, then publish.`)
    } catch (e) {
      setZip(null)
      toast(e instanceof Error ? e.message : "Couldn't read that zip.", 'error')
    }
  }

  const removeZip = () => {
    setZip(null)
    set('download_url', null)
    setCheck({ state: 'idle' })
  }

  /** Visibility toggles save straight away on existing items, like the table's Featured switch. */
  const toggleVisibility = async (key: 'published' | 'featured', value: boolean) => {
    // A new skill isn't saved yet: switching Published on saves and publishes it, like the Publish button.
    if (!existing && key === 'published') {
      if (value) await save(true)
      return
    }
    set(key, value)
    if (!existing) return
    try {
      await patchSkill(existing.slug, { [key]: value })
      invalidate('skills')
      toast(key === 'published' ? (value ? 'Published' : 'Hidden from the site') : value ? 'Featured on the homepage' : 'Removed from the homepage')
    } catch (e) {
      set(key, !value)
      toast(e instanceof Error ? e.message : 'Could not save. Try again.', 'error')
    }
  }

  const remove = async () => {
    if (!existing) return
    try {
      await deleteSkill(existing.slug)
      invalidate('skills')
      toast(`Deleted ${existing.title}`)
      navigate('/admin/skills', { replace: true })
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete. Try again.', 'error')
    }
  }

  const preview: SkillWithStats = {
    ...form,
    title: form.title || `Untitled ${noun}`,
    created_at: existing?.created_at ?? new Date().toISOString(),
    updated_at: '',
    views: existing?.views ?? 0,
    downloads: existing?.downloads ?? 0,
    copies: existing?.copies ?? 0,
  }

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-lg">
      <AdminHeader
        breadcrumb={
          <nav aria-label="Breadcrumb" className="flex items-center gap-xs type-body-sm text-muted">
            <Link to={`/admin/skills${form.type === 'plugin' ? '?type=plugin' : ''}`} className="hover:text-primary">
              Skills
            </Link>
            <span aria-hidden>/</span>
            <span className="text-primary">{isNew ? 'New' : 'Edit'}</span>
          </nav>
        }
        title={isNew ? `New ${noun}` : (existing?.title ?? form.title)}
        subtitle={locked ? 'Publish unlocks once the files are found: upload a .zip below, or enter a GitHub folder that has a SKILL.md.' : undefined}
        actions={
          <>
            {!isNew && (
              <Button variant="ghost" size="small" iconLeft={<Trash2 />} onClick={() => setConfirmDelete(true)} className="hover:text-danger">
                Delete
              </Button>
            )}
            <Button variant="secondary" size="small" disabled={!!saving || locked} onClick={() => save(false)}>
              {saving === 'draft' ? 'Saving…' : 'Save draft'}
            </Button>
            <Button size="small" icon={<Check />} disabled={!!saving || locked} onClick={() => save(true)}>
              {saving === 'publish' ? 'Publishing…' : 'Publish'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-lg lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-lg">
          {/* 1. GitHub */}
          <Panel title="1. Link to GitHub or upload a .zip">
            {form.download_url ? (
              <div className="flex items-center gap-sm rounded-lg border border-line-accent bg-accent-subtle p-md">
                <FileArchive aria-hidden className="size-5 shrink-0 text-accent-fg" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate type-label text-primary">{zip?.name ?? `${form.slug}.zip`}</span>
                  <span className="type-caption text-secondary">
                    {zip?.files ? `${zip.files} files · ` : ''}Visitors download this zip. No GitHub needed.
                  </span>
                </div>
                <Button variant="ghost" size="small" onClick={() => zipRef.current?.click()}>
                  Replace
                </Button>
                <Button variant="ghost" size="small" onClick={removeZip}>
                  Remove
                </Button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setZipDrag(true)
                }}
                onDragLeave={() => setZipDrag(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setZipDrag(false)
                  handleZip(e.dataTransfer.files[0])
                }}
                className={cn(
                  'flex flex-col items-center gap-xs rounded-lg border border-dashed px-md py-lg text-center transition-colors',
                  zipDrag ? 'border-line-accent bg-accent-subtle' : 'border-line-strong',
                )}
              >
                {zip?.busy ? <Loader2 aria-hidden className="size-5 animate-spin text-secondary" /> : <FileArchive aria-hidden className="size-5 text-accent-fg" />}
                <button type="button" onClick={() => zipRef.current?.click()} className="type-label text-primary underline-offset-2 hover:underline" disabled={zip?.busy}>
                  {zip?.busy ? `Reading ${zip.name}…` : 'Have the skill as a .zip? Drop it here'}
                </button>
                <p className="type-caption text-muted">We read SKILL.md and fill in everything below. Max 20 MB.</p>
              </div>
            )}
            <input ref={zipRef} type="file" accept=".zip,application/zip" className="sr-only" tabIndex={-1} onChange={(e) => handleZip(e.target.files?.[0] ?? undefined)} />
            <div className="flex flex-col gap-xs">
              <p id="source-label" className="type-label text-secondary">Where do the files live?</p>
              <div role="radiogroup" aria-labelledby="source-label" className="flex flex-col gap-sm sm:flex-row">
                <TypeCard active={!community} icon={<FolderGit2 />} title="Our repo" body={`In ${GITHUB_REPO}`} onClick={() => changeSource('original')} />
                <TypeCard active={community} icon={<Users />} title="Someone else's repo" body="Listed with credit to the author" onClick={() => changeSource('community')} />
              </div>
            </div>
            <div className="flex flex-col gap-xs">
              <p id="type-label" className="type-label text-secondary">What are you adding?</p>
              <div role="radiogroup" aria-labelledby="type-label" className="flex flex-col gap-sm sm:flex-row">
                <TypeCard active={form.type === 'skill'} icon={<LayoutGrid />} title="Skill" body="A folder with SKILL.md" onClick={() => changeType('skill')} />
                <TypeCard active={form.type === 'plugin'} icon={<Package />} title="Plugin" body="A bundle for one AI's plugin system" onClick={() => changeType('plugin')} />
              </div>
            </div>
            {community ? (
              <>
                <InputField
                  label="GitHub repository"
                  value={form.repo ?? ''}
                  onChange={(e) => set('repo', e.target.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, ''))}
                  onBlur={runCheck}
                  placeholder="anthropics/skills"
                  spellCheck={false}
                  autoComplete="off"
                  hint={form.download_url ? 'Optional with a zip: where the author keeps it, for credit' : 'owner/name, or paste the GitHub link'}
                  error={errors.repo}
                  aria-invalid={notFound || errors.repo ? true : undefined}
                  trailing={check.state === 'checking' ? <Loader2 aria-label="Checking GitHub" className="size-4 animate-spin text-muted" /> : undefined}
                />
                <InputField
                  label={form.type === 'plugin' ? 'Plugin folder in that repo (optional)' : 'Skill folder in that repo'}
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  onBlur={runCheck}
                  placeholder={form.type === 'plugin' ? 'leave empty if the plugin is the whole repo' : 'skills/pdf'}
                  spellCheck={false}
                  autoComplete="off"
                  hint={`The folder that holds ${form.type === 'plugin' ? '.claude-plugin/plugin.json' : 'SKILL.md'}`}
                />
                <InputField
                  label="Page name on AiSkills"
                  value={pageSlug}
                  onChange={(e) => setPageSlug(e.target.value.toLowerCase())}
                  placeholder={parsed.slug || 'pdf'}
                  spellCheck={false}
                  autoComplete="off"
                  hint={`Your page will be /${form.type === 'plugin' ? 'plugins' : 'skills'}/${parsed.slug || '…'}`}
                  error={errors.pageSlug}
                />
              </>
            ) : (
            <InputField
              label={form.type === 'plugin' ? 'Plugin folder (slug)' : 'Skill folder (slug)'}
              value={path}
              onChange={(e) => setPath(e.target.value)}
              onBlur={runCheck}
              placeholder={form.type === 'plugin' ? 'motion-studio-kit' : 'video-animation/motion-prompter'}
              spellCheck={false}
              autoComplete="off"
              hint={`Path inside ${GITHUB_REPO}/${form.type === 'plugin' ? 'plugins' : 'skills'}/`}
              error={errors.path}
              aria-invalid={notFound || errors.path ? true : undefined}
              trailing={check.state === 'checking' ? <Loader2 aria-label="Checking GitHub" className="size-4 animate-spin text-muted" /> : undefined}
            />
            )}
            <div aria-live="polite">
              {found && (
                <p className="flex items-start gap-xs rounded-md bg-success-bg px-md py-sm type-body-sm text-success">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
                  {form.download_url
                    ? `Read SKILL.md from the zip. Title, description, category, tags and file list were filled in. ${form.has_scripts ? 'It includes scripts, so the page will show a warning.' : 'No scripts.'}`
                    : community
                    ? `Found ${form.type === 'plugin' ? 'plugin.json' : 'SKILL.md'} in ${repoPath}. ${check.path && isNew ? 'Title, description and credit were filled in from GitHub. ' : ''}${form.has_scripts ? 'Includes a scripts folder.' : 'No scripts folder.'}`
                    : isNew || check.path
                    ? `Found ${form.type === 'plugin' ? 'plugin.json' : 'SKILL.md'} on GitHub. Title and description were filled in from it. ${check.hasScripts ? 'Includes a scripts folder.' : 'No scripts folder.'}`
                    : `Linked to ${repoPath} on GitHub. ${form.has_scripts ? 'Includes a scripts folder.' : 'No scripts folder.'}`}
                </p>
              )}
              {notFound && (
                <div className="flex flex-col gap-sm">
                  <p className="flex items-start gap-xs rounded-md bg-danger-bg px-md py-sm type-body-sm text-danger">
                    <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                    No {form.type === 'plugin' ? '.claude-plugin/plugin.json' : 'SKILL.md'} found at {check.path}.{' '}
                    {community ? 'Check the repository name and folder.' : 'Check the spelling, or push the folder to GitHub first.'}
                  </p>
                  <div className="flex items-center gap-sm">
                    <Button variant="secondary" size="small" onClick={runCheck}>
                      Check again
                    </Button>
                    <Button variant="ghost" size="small" href={community && form.repo ? `https://github.com/${form.repo}` : GITHUB_URL} target="_blank" rel="noreferrer" icon={<ExternalLink />}>
                      Open repo on GitHub
                    </Button>
                  </div>
                </div>
              )}
              {check.state === 'error' && <p className="rounded-md bg-warning-bg px-md py-sm type-body-sm text-warning">{check.message}</p>}
            </div>
            {community && (
              <fieldset disabled={locked} className={cn('flex min-w-0 flex-col gap-md rounded-lg border border-line bg-page p-md', locked && 'opacity-40')}>
                <legend className="px-xs type-label text-primary">Credit</legend>
                <div className="grid grid-cols-1 gap-md md:grid-cols-2">
                  <InputField label="Author" value={form.author_name ?? ''} onChange={(e) => set('author_name', e.target.value)} placeholder="Jane Doe" error={errors.author} />
                  <InputField label="Author link" value={form.author_url ?? ''} onChange={(e) => set('author_url', e.target.value)} placeholder="https://github.com/janedoe" error={errors.authorUrl} spellCheck={false} />
                </div>
                <InputField
                  label="License"
                  value={form.license ?? ''}
                  onChange={(e) => set('license', e.target.value)}
                  placeholder="MIT"
                  hint="Only list work whose license allows it (MIT, Apache-2.0, and similar), or that the author agreed to."
                />
                {form.type === 'plugin' && (
                  <TextAreaField
                    label="Install commands (one per line)"
                    rows={3}
                    className="[&_textarea]:type-mono"
                    value={form.install_commands.join('\n')}
                    onChange={(e) => set('install_commands', e.target.value.split('\n'))}
                    placeholder={'/plugin marketplace add owner/marketplace\n/plugin install name@marketplace'}
                    hint="Copy them from the author's README."
                    error={errors.commands}
                  />
                )}
              </fieldset>
            )}
          </Panel>

          {/* 2. Details */}
          <fieldset disabled={locked} className={cn('min-w-0 transition-opacity', locked && 'opacity-40')}>
            <legend className="sr-only">Details</legend>
            <Panel title="2. Details">
              <InputField label="Title" value={form.title} onChange={(e) => set('title', e.target.value)} error={errors.title} />
              <InputField
                label="Short description"
                value={form.short_description}
                maxLength={MAX_SHORT}
                onChange={(e) => set('short_description', e.target.value)}
                hint={`Shown on cards. Max ${MAX_SHORT} characters (${form.short_description.length}/${MAX_SHORT}).`}
                error={errors.short}
              />
              <TextAreaField
                label="Long description (markdown)"
                rows={7}
                className="[&_textarea]:type-mono"
                value={form.long_description}
                onChange={(e) => set('long_description', e.target.value)}
              />
              <TextAreaField
                label="What you get (one per line)"
                rows={3}
                value={form.highlights.join('\n')}
                onChange={(e) => set('highlights', e.target.value.split('\n'))}
                onBlur={() => set('highlights', form.highlights.map((h) => h.trim()).filter(Boolean))}
              />
              <div className="flex flex-col gap-md md:flex-row md:gap-lg">
                <div className="flex flex-col gap-xs">
                  <span className="type-label text-secondary">Category</span>
                  <Dropdown
                    label="Category"
                    value={form.category}
                    onChange={changeCategory}
                    icon={<CategoryIcon icon={categories.find((c) => c.slug === form.category)?.icon ?? 'grid'} />}
                    options={categories.map((c) => ({ value: c.slug, label: c.name }))}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-xs">
                  <span id="works-label" className="type-label text-secondary">Works with</span>
                  <div role="group" aria-labelledby="works-label" className="flex flex-wrap gap-xs">
                    {(form.type === 'plugin' ? ais.filter((a) => a.slug === 'claude') : ais).map((a) => (
                      <TagChip
                        key={a.slug}
                        label={form.type === 'plugin' ? 'Claude Code' : a.name}
                        selected={form.works_with.includes(a.slug)}
                        onClick={() =>
                          form.type === 'skill' &&
                          set('works_with', form.works_with.includes(a.slug) ? form.works_with.filter((x) => x !== a.slug) : [...form.works_with, a.slug])
                        }
                      />
                    ))}
                  </div>
                  {errors.works && <p className="type-body-sm text-danger">{errors.works}</p>}
                  {form.type === 'plugin' && <p className="type-caption text-muted">Plugins use each AI's own format. This one is for Claude Code.</p>}
                </div>
              </div>
              <div className="flex flex-col gap-xs">
                <span id="tags-label" className="type-label text-secondary">Tags</span>
                <ul aria-labelledby="tags-label" className="flex flex-wrap items-center gap-xs">
                  {form.tags.map((t) => (
                    <li key={t}>
                      <button
                        type="button"
                        onClick={() => set('tags', form.tags.filter((x) => x !== t))}
                        aria-label={`Remove tag ${t}`}
                        className="group inline-flex items-center gap-2xs rounded-full border border-line-accent bg-accent-subtle px-sm py-2xs type-caption text-accent-fg"
                      >
                        {t}
                        <X aria-hidden className="size-3 opacity-60 group-hover:opacity-100" />
                      </button>
                    </li>
                  ))}
                  <li>
                    {addingTag ? (
                      <input
                        autoFocus
                        aria-label="New tag"
                        value={tagDraft}
                        onChange={(e) => setTagDraft(e.target.value)}
                        onKeyDown={onTagKey}
                        onBlur={addTag}
                        className="w-32 rounded-full border border-line-strong bg-page px-sm py-2xs type-caption text-primary outline-none focus:border-line-accent"
                        placeholder="tag name"
                      />
                    ) : (
                      <button type="button" onClick={() => setAddingTag(true)} className="inline-flex items-center gap-2xs rounded-full border border-line bg-elevated px-sm py-2xs type-caption text-secondary hover:text-primary">
                        <Plus aria-hidden className="size-3" />
                        Add tag
                      </button>
                    )}
                  </li>
                </ul>
              </div>
              <label className="flex items-center justify-between gap-md">
                <span className="flex flex-col">
                  <span className="type-label text-primary">Includes scripts</span>
                  <span className="type-caption text-muted">Shows a warning on the {noun} page. Set from the GitHub check.</span>
                </span>
                <Toggle checked={form.has_scripts} onChange={(v) => set('has_scripts', v)} label="Includes scripts" />
              </label>
            </Panel>
          </fieldset>

          {/* 3. Media */}
          <fieldset disabled={locked} className={cn('min-w-0 transition-opacity', locked && 'opacity-40')}>
            <legend className="sr-only">Preview media</legend>
            <Panel title="3. Preview media">
              {!form.preview_url && (
                <div className="flex flex-wrap items-center gap-md rounded-lg border border-line bg-page p-sm">
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-sm">
                    <AutoPreview skill={form} categoryName={categories.find((c) => c.slug === form.category)?.name} compact />
                  </div>
                  <p className="min-w-0 flex-1 type-body-sm text-secondary">No image uploaded. Visitors see this preview, drawn from the title and description.</p>
                  {form.download_url && (
                    <Button variant="ghost" size="small" iconLeft={zipImageBusy ? <Loader2 className="animate-spin" /> : <FileArchive />} disabled={zipImageBusy} onClick={applyZipImage}>
                      Use image from zip
                    </Button>
                  )}
                </div>
              )}
              {form.preview_url && (
                <div className="flex items-center gap-md rounded-lg border border-line bg-page p-sm">
                  {/\.(mp4|webm)(\?|$)/i.test(form.preview_url) ? (
                    <video src={form.preview_url} className="h-16 w-28 rounded-sm object-cover" muted />
                  ) : (
                    <img src={form.preview_url} alt="Current preview" className="h-16 w-28 rounded-sm object-cover" />
                  )}
                  <p className="min-w-0 flex-1 truncate type-mono text-muted">{form.preview_url}</p>
                  <Button variant="ghost" size="small" iconLeft={<Trash2 />} onClick={() => set('preview_url', null)}>
                    Remove
                  </Button>
                </div>
              )}
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={cn(
                  'flex flex-col items-center gap-xs rounded-lg border border-dashed px-md py-xl text-center transition-colors',
                  dragOver ? 'border-line-accent bg-accent-subtle' : 'border-line-strong',
                )}
              >
                {uploading ? <Loader2 aria-hidden className="size-5 animate-spin text-secondary" /> : <Upload aria-hidden className="size-5 text-secondary" />}
                <button type="button" onClick={() => fileRef.current?.click()} className="type-label text-primary underline-offset-2 hover:underline">
                  {uploading ? 'Uploading…' : 'Drop images or a short video here'}
                </button>
                <p className="type-caption text-muted">PNG, JPG, WebP or MP4 · up to 20 MB</p>
                <input ref={fileRef} type="file" accept={MEDIA_TYPES.join(',')} className="sr-only" tabIndex={-1} onChange={(e) => handleFile(e.target.files?.[0])} />
              </div>
            </Panel>
          </fieldset>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-lg lg:sticky lg:top-lg">
          <Panel title="Visibility">
            <div className="flex items-center justify-between gap-md">
              <span className="flex flex-col">
                <span className="type-label text-primary">Published</span>
                <span className="type-caption text-muted">Visible on the public site</span>
              </span>
              <Toggle checked={form.published} onChange={(v) => toggleVisibility('published', v)} label="Published" disabled={locked || !!saving} />
            </div>
            <div className="flex items-center justify-between gap-md">
              <span className="flex flex-col">
                <span className="type-label text-primary">Featured</span>
                <span className="type-caption text-muted">Shown on the homepage</span>
              </span>
              <Toggle checked={form.featured} onChange={(v) => toggleVisibility('featured', v)} label="Featured" disabled={locked} />
            </div>
            {isNew && <p className="type-caption text-muted">Turning on Published saves the {noun} and puts it on the site.</p>}
          </Panel>

          <Panel title="Card preview" className={cn(locked && 'opacity-60')}>
            <div inert aria-hidden>
              <SkillCard skill={preview} category={categories.find((c) => c.slug === form.category)} />
            </div>
          </Panel>

          {existing && (
            <Panel title="This skill · last 30 days">
              <dl className="flex flex-col gap-sm">
                {(
                  [
                    ['Views', stats.data?.views],
                    ['Downloads', stats.data?.downloads],
                    ['Commands copied', stats.data?.copies],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between">
                    <dt className="type-body-sm text-secondary">{label}</dt>
                    <dd className="type-label tabular-nums text-primary">{value === undefined ? '—' : fullNumber(value)}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
        </div>
      </div>

      <Modal
        open={confirmDelete}
        title={`Delete “${existing?.title ?? ''}”?`}
        body="It will be removed from the site and its stats will be deleted. The files on GitHub stay where they are. To hide it instead, turn Published off."
        confirmLabel={`Delete ${noun}`}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  )
}


