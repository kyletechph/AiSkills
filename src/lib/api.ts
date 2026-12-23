import * as placeholder from '@/data/placeholder'
import { GITHUB_REPO, NEW_DAYS } from './constants'
import { PREVIEW_BUCKET, SKILL_FILES_BUCKET, supabase } from './supabase'
import type { Ai, Category, EventType, Skill, SkillWithStats } from './types'

/*
 * Data access. With Supabase configured every call goes to Postgres (RLS decides
 * what's visible); otherwise an in-memory copy of the Figma sample content is used,
 * so the whole site, admin included, works locally without a backend.
 */

const mem = {
  ais: structuredClone(placeholder.ais),
  categories: structuredClone(placeholder.categories),
  skills: structuredClone(placeholder.skills),
  /** Demo mode: events from this browser tab only, so the dashboard starts empty. */
  events: [] as { type: EventType; skill_slug: string | null; ai_slug: string | null; at: number }[],
}

const SKILL_COLUMNS =
  'slug,type,title,category,short_description,long_description,works_with,tags,has_scripts,preview_url,featured,published,highlights,file_tree,access,source,author_name,author_url,repo,repo_path,license,install_commands,download_url,created_at,updated_at'

/** Turns common database errors into a sentence that says what to do. */
function friendly(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('bucket not found'))
    return 'Storage for uploads is missing. Run supabase/migrations/20261221000000_uploaded_zips.sql in the Supabase SQL Editor.'
  if (m.includes('row-level security') || m.includes('permission denied'))
    return "Your account isn't the admin in the database. Add it to app_admins (see the README), then sign in again."
  if (m.includes('skills_category_fkey') || (m.includes('foreign key') && m.includes('category')))
    return "That category doesn't exist in your database yet. Pick another one, or add it in Admin > Categories (running seed.sql again adds Writing and Productivity)."
  if (m.includes('duplicate key') || m.includes('already exists'))
    return 'Something with this name already exists. Change the page name and try again.'
  if (m.includes('column') && m.includes('does not exist'))
    return 'Your database is missing newer fields. Run the migrations in supabase/migrations (in order) in the Supabase SQL Editor.'
  if (m.includes('skills_community_credit')) return 'Add the author, and either a GitHub repository or an uploaded zip.'
  if (m.includes('author_url_check') || m.includes('download_url_check')) return 'Links must start with https://.'
  if (m.includes('repo_check')) return 'The GitHub repository must look like owner/name.'
  if (m.includes('short_description_check')) return 'The short description must be 100 characters or less.'
  if (m.includes('jwt') || m.includes('not authenticated')) return 'Your sign-in expired. Sign out and sign in again.'
  return message
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(friendly(res.error.message))
  return res.data as T
}

// ---------- Public reads ----------

export async function getAis(): Promise<Ai[]> {
  if (!supabase) return [...mem.ais].sort((a, b) => a.sort_order - b.sort_order)
  return must(await supabase.from('ais').select('*').order('sort_order'))
}

export async function getCategories(): Promise<Category[]> {
  if (!supabase) return [...mem.categories].sort((a, b) => a.sort_order - b.sort_order)
  return must(await supabase.from('categories').select('*').order('sort_order'))
}

type StatsRow = { skill_slug: string; views: number; downloads: number; copies: number }

/** Published skills + plugins (admins also get drafts, via RLS). */
export async function getSkills(): Promise<SkillWithStats[]> {
  if (!supabase) return mem.skills.map((s) => ({ ...s }))
  const [skills, stats] = await Promise.all([
    supabase.from('skills').select(SKILL_COLUMNS).order('title'),
    supabase.from('skill_stats').select('*'),
  ])
  const bySlug = new Map((must(stats) as StatsRow[]).map((r) => [r.skill_slug, r]))
  return (must(skills) as Skill[]).map((s) => {
    const st = bySlug.get(s.slug)
    return { ...s, views: st?.views ?? 0, downloads: st?.downloads ?? 0, copies: st?.copies ?? 0 }
  })
}

export function isNew(s: Pick<Skill, 'created_at'>): boolean {
  return Date.now() - new Date(s.created_at).getTime() < NEW_DAYS * 86_400_000
}

// ---------- Analytics (anonymous, no IPs or personal data) ----------

const recentEvents = new Map<string, number>()

export function trackEvent(type: EventType, opts: { skill_slug?: string; ai_slug?: string } = {}) {
  // The same event twice within a second (double-click, React dev re-run) counts once.
  const key = `${type}|${opts.skill_slug ?? ''}|${opts.ai_slug ?? ''}|${location.pathname}`
  const now = Date.now()
  if (now - (recentEvents.get(key) ?? 0) < 1000) return
  recentEvents.set(key, now)
  if (recentEvents.size > 50) for (const [k, t] of recentEvents) if (now - t > 1000) recentEvents.delete(k)
  if (!supabase) {
    mem.events.push({ type, skill_slug: opts.skill_slug ?? null, ai_slug: opts.ai_slug ?? null, at: Date.now() })
    return
  }
  // Fire-and-forget; analytics must never break the page.
  void supabase
    .from('events')
    .insert({ type, skill_slug: opts.skill_slug ?? null, ai_slug: opts.ai_slug ?? null })
    .then(({ error }) => error && console.warn('event not recorded', error.message))
}

// ---------- Admin: auth ----------

export async function signIn(email: string, password: string) {
  if (!supabase) {
    // Local demo login so the admin can be explored without a backend.
    if (email.includes('@') && password) {
      sessionStorage.setItem(DEMO_SESSION_KEY, email)
      return
    }
    throw new Error('Wrong email or password. Try again.')
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error('Wrong email or password. Try again.')
  // Signed in but not listed in app_admins: RLS would block every write anyway.
  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (!isAdmin) {
    await supabase.auth.signOut()
    throw new Error('This account is not the site owner.')
  }
}

export async function signOut() {
  sessionStorage.removeItem(DEMO_SESSION_KEY)
  if (supabase) await supabase.auth.signOut()
}

export const DEMO_SESSION_KEY = 'aiskills-demo-admin'

// ---------- Admin: writes ----------

export type SkillInput = Omit<Skill, 'created_at' | 'updated_at'>

export async function saveSkill(input: SkillInput, originalSlug?: string): Promise<void> {
  const now = new Date().toISOString()
  if (!supabase) {
    const i = mem.skills.findIndex((s) => s.slug === (originalSlug ?? input.slug))
    if (i >= 0) mem.skills[i] = { ...mem.skills[i], ...input, updated_at: now }
    else mem.skills.push({ ...input, created_at: now, updated_at: now, views: 0, downloads: 0, copies: 0 })
    return
  }
  if (originalSlug) must(await supabase.from('skills').update({ ...input, updated_at: now }).eq('slug', originalSlug))
  else must(await supabase.from('skills').insert(input))
}

export async function patchSkill(slug: string, patch: Partial<Pick<Skill, 'featured' | 'published' | 'preview_url'>>) {
  if (!supabase) {
    const s = mem.skills.find((x) => x.slug === slug)
    if (s) Object.assign(s, patch)
    return
  }
  must(await supabase.from('skills').update({ ...patch, updated_at: new Date().toISOString() }).eq('slug', slug))
}

export async function deleteSkill(slug: string) {
  const s = mem.skills.find((x) => x.slug === slug)
  await deleteSkills([{ slug, download_url: s?.download_url ?? null }])
}

/** Storage path of a zip we host, from its public URL (null for anything else). */
function storedZipPath(url: string | null) {
  const marker = `/storage/v1/object/public/${SKILL_FILES_BUCKET}/`
  const i = url?.indexOf(marker) ?? -1
  return url && i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null
}

/** Deletes many skills at once, with their stats and any uploaded zip files. */
export async function deleteSkills(items: { slug: string; download_url: string | null }[]) {
  if (!items.length) return
  if (!supabase) {
    const gone = new Set(items.map((i) => i.slug))
    mem.skills = mem.skills.filter((s) => !gone.has(s.slug))
    mem.events = mem.events.filter((e) => !e.skill_slug || !gone.has(e.skill_slug))
    return
  }
  for (let i = 0; i < items.length; i += 100) {
    const chunk = items.slice(i, i + 100)
    const slugs = chunk.map((c) => c.slug)
    must(await supabase.from('events').delete().in('skill_slug', slugs))
    must(await supabase.from('skills').delete().in('slug', slugs))
    const paths = chunk.map((c) => storedZipPath(c.download_url)).filter((p): p is string => !!p)
    // Best effort: a leftover file only wastes space, so don't fail the delete over it.
    if (paths.length) await supabase.storage.from(SKILL_FILES_BUCKET).remove(paths)
  }
}

/** Publishes or unpublishes many skills at once. */
export async function setPublished(slugs: string[], published: boolean) {
  if (!slugs.length) return
  if (!supabase) {
    mem.skills.forEach((s) => slugs.includes(s.slug) && (s.published = published))
    return
  }
  for (let i = 0; i < slugs.length; i += 100) {
    must(await supabase.from('skills').update({ published, updated_at: new Date().toISOString() }).in('slug', slugs.slice(i, i + 100)))
  }
}

export async function saveAi(ai: Ai, originalSlug?: string) {
  if (!supabase) {
    const i = mem.ais.findIndex((a) => a.slug === (originalSlug ?? ai.slug))
    if (i >= 0) mem.ais[i] = ai
    else mem.ais.push(ai)
    return
  }
  if (originalSlug) must(await supabase.from('ais').update(ai).eq('slug', originalSlug))
  else must(await supabase.from('ais').insert(ai))
}

export async function reorderAis(slugs: string[]) {
  if (!supabase) {
    slugs.forEach((slug, i) => {
      const a = mem.ais.find((x) => x.slug === slug)
      if (a) a.sort_order = i + 1
    })
    return
  }
  await Promise.all(slugs.map((slug, i) => supabase!.from('ais').update({ sort_order: i + 1 }).eq('slug', slug)))
}

export async function saveCategory(cat: Category, originalSlug?: string) {
  if (!supabase) {
    const i = mem.categories.findIndex((c) => c.slug === (originalSlug ?? cat.slug))
    if (i >= 0) mem.categories[i] = cat
    else mem.categories.push(cat)
    return
  }
  if (originalSlug) must(await supabase.from('categories').update(cat).eq('slug', originalSlug))
  else must(await supabase.from('categories').insert(cat))
}

export async function reorderCategories(slugs: string[]) {
  if (!supabase) {
    slugs.forEach((slug, i) => {
      const c = mem.categories.find((x) => x.slug === slug)
      if (c) c.sort_order = i + 1
    })
    return
  }
  await Promise.all(slugs.map((slug, i) => supabase!.from('categories').update({ sort_order: i + 1 }).eq('slug', slug)))
}

export async function deleteCategory(slug: string) {
  if (!supabase) {
    mem.categories = mem.categories.filter((c) => c.slug !== slug)
    return
  }
  must(await supabase.from('categories').delete().eq('slug', slug))
}

/** Uploads a preview image/video to Storage and returns its public URL. */
export async function uploadPreview(slug: string, file: File, folder = ''): Promise<string> {
  if (!supabase) return URL.createObjectURL(file)
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
  const path = `${folder}${slug}/${Date.now()}.${ext}`
  // Each upload gets a new path, so no upsert: upsert also needs a SELECT policy on storage, which uploads don't have.
  must(await supabase.storage.from(PREVIEW_BUCKET).upload(path, file, { upsert: false, contentType: file.type }))
  return supabase.storage.from(PREVIEW_BUCKET).getPublicUrl(path).data.publicUrl
}

/**
 * Takes the preview.png/jpg/webp/gif out of a skill's stored zip, uploads it as the
 * skill's preview, saves it, and returns its URL (null when the zip has none).
 */
export async function previewFromStoredZip(slug: string, downloadUrl: string): Promise<string | null> {
  const { readSkillZip } = await import('./skillZip')
  const res = await fetch(downloadUrl)
  if (!res.ok) throw new Error(`Couldn't download the zip for ${slug}.`)
  const info = await readSkillZip(new File([await res.blob()], `${slug}.zip`, { type: 'application/zip' }))
  if (!info.preview) return null
  const url = await uploadPreview(slug, info.preview)
  await patchSkill(slug, { preview_url: url })
  return url
}

/** Stores an uploaded skill .zip and returns its public URL. */
export async function uploadSkillZip(slug: string, file: File): Promise<string> {
  if (!supabase) return URL.createObjectURL(file)
  const path = `${slug}/${Date.now()}/${slug}.zip`
  must(await supabase.storage.from(SKILL_FILES_BUCKET).upload(path, file, { upsert: false, contentType: 'application/zip' }))
  return supabase.storage.from(SKILL_FILES_BUCKET).getPublicUrl(path).data.publicUrl
}

// ---------- Admin: stats ----------

export type DailyPoint = { date: string; visits: number; downloads: number }
export type Totals = { visits: number; downloads: number; copies: number; skill_views: number }
export type Overview = {
  daily: DailyPoint[]
  totals: Totals
  previous: Totals
  byAi: { ai_slug: string; downloads: number }[]
  byCategory: { category: string; downloads: number }[]
  topSkills: { skill_slug: string; downloads: number }[]
}

export async function getOverview(days: number): Promise<Overview> {
  if (!supabase) {
    const DAY = 86_400_000
    const startOfToday = new Date(new Date().toDateString()).getTime()
    const since = startOfToday - (days - 1) * DAY
    const cur = mem.events.filter((e) => e.at >= since)
    const prev = mem.events.filter((e) => e.at >= since - days * DAY && e.at < since)
    const totals = (list: typeof cur) => ({
      visits: list.filter((e) => e.type === 'page_view').length,
      skill_views: list.filter((e) => e.type === 'skill_view').length,
      downloads: list.filter((e) => e.type === 'download').length,
      copies: list.filter((e) => e.type === 'copy_command').length,
    })
    const daily = Array.from({ length: days }, (_, i) => {
      const from = since + i * DAY
      const inDay = cur.filter((e) => e.at >= from && e.at < from + DAY)
      return {
        date: new Date(from).toISOString().slice(0, 10),
        visits: inDay.filter((e) => e.type === 'page_view').length,
        downloads: inDay.filter((e) => e.type === 'download').length,
      }
    })
    const count = <K extends string>(keys: (K | null)[]) => {
      const m = new Map<K, number>()
      keys.forEach((k) => k && m.set(k, (m.get(k) ?? 0) + 1))
      return [...m.entries()].sort((a, b) => b[1] - a[1])
    }
    const downloads = cur.filter((e) => e.type === 'download')
    const categoryOf = (slug: string | null) => mem.skills.find((s) => s.slug === slug)?.category ?? null
    return {
      daily,
      totals: totals(cur),
      previous: totals(prev),
      byAi: count(downloads.map((e) => e.ai_slug)).map(([ai_slug, n]) => ({ ai_slug, downloads: n })),
      byCategory: count(downloads.map((e) => categoryOf(e.skill_slug))).map(([category, n]) => ({ category, downloads: n })),
      topSkills: count(downloads.map((e) => e.skill_slug))
        .slice(0, 5)
        .map(([skill_slug, n]) => ({ skill_slug, downloads: n })),
    }
  }
  return must(await supabase.rpc('admin_overview', { days }))
}

export async function getSkillStats(slug: string, days = 30): Promise<{ views: number; downloads: number; copies: number }> {
  if (!supabase) {
    const since = Date.now() - days * 86_400_000
    const mine = mem.events.filter((e) => e.skill_slug === slug && e.at >= since)
    return {
      views: mine.filter((e) => e.type === 'skill_view').length,
      downloads: mine.filter((e) => e.type === 'download').length,
      copies: mine.filter((e) => e.type === 'copy_command').length,
    }
  }
  const rows = must(await supabase.rpc('admin_skill_stats', { p_slug: slug, days })) as { views: number; downloads: number; copies: number }[]
  return rows[0] ?? { views: 0, downloads: 0, copies: 0 }
}

// ---------- GitHub ----------

export type SkillMdResult =
  | { found: true; name?: string; description?: string; hasScripts: boolean; path: string }
  | { found: false; path: string }

/** Looks for skills/<category>/<slug>/SKILL.md in the repo and reads its frontmatter. */
export async function checkSkillOnGitHub(category: string, slug: string, type: 'skill' | 'plugin'): Promise<SkillMdResult> {
  const base = `https://raw.githubusercontent.com/${GITHUB_REPO}/main`
  const path = type === 'plugin' ? `plugins/${slug}/` : `skills/${category}/${slug}/`
  const file = type === 'plugin' ? '.claude-plugin/plugin.json' : 'SKILL.md'
  const res = await fetch(`${base}/${path}${file}`)
  if (!res.ok) return { found: false, path }
  const text = await res.text()

  let name: string | undefined
  let description: string | undefined
  if (type === 'plugin') {
    try {
      const j = JSON.parse(text) as { name?: string; description?: string }
      name = j.name
      description = j.description
    } catch {
      /* ignore malformed json, still "found" */
    }
  } else {
    const fm = /^---\s*\n([\s\S]*?)\n---/.exec(text)?.[1] ?? ''
    name = /^name:\s*(.+)$/m.exec(fm)?.[1]?.trim().replace(/^["']|["']$/g, '')
    description = /^description:\s*(.+)$/m.exec(fm)?.[1]?.trim().replace(/^["']|["']$/g, '')
  }
  // A scripts/ folder can't be listed via raw.githubusercontent.com; use the contents API (public, unauthenticated).
  let hasScripts = false
  try {
    const dir = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${path}scripts`)
    hasScripts = dir.ok
  } catch {
    /* offline or rate-limited: leave as false */
  }
  return { found: true, name, description, hasScripts, path }
}

export type CommunityCheck =
  | { found: true; name?: string; description?: string; hasScripts: boolean; license?: string; owner: string; ownerName?: string; path: string }
  | { found: false; path: string }

/**
 * Checks someone else's public repo for a skill (folder with SKILL.md) or a plugin
 * (.claude-plugin/plugin.json), and reads its license and owner for the credit line.
 */
export async function checkCommunityOnGitHub(repo: string, folder: string, type: 'skill' | 'plugin'): Promise<CommunityCheck> {
  const dir = folder.replace(/^\/+|\/+$/g, '')
  const file = type === 'plugin' ? '.claude-plugin/plugin.json' : 'SKILL.md'
  const path = `${repo}/${dir ? dir + '/' : ''}`
  const res = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/${dir ? dir + '/' : ''}${file}`)
  if (!res.ok) return { found: false, path }
  const text = await res.text()

  let name: string | undefined
  let description: string | undefined
  if (type === 'plugin') {
    try {
      const j = JSON.parse(text) as { name?: string; description?: string }
      name = j.name
      description = j.description
    } catch {
      /* still found */
    }
  } else {
    const fm = /^---\s*\n([\s\S]*?)\n---/.exec(text)?.[1] ?? ''
    name = /^name:\s*(.+)$/m.exec(fm)?.[1]?.trim().replace(/^["']|["']$/g, '')
    description = /^description:\s*(.+)$/m.exec(fm)?.[1]?.trim().replace(/^["']|["']$/g, '')
  }

  const owner = repo.split('/')[0]
  let license: string | undefined
  let ownerName: string | undefined
  let hasScripts = false
  try {
    const [r, u, s] = await Promise.all([
      fetch(`https://api.github.com/repos/${repo}`),
      fetch(`https://api.github.com/users/${owner}`),
      fetch(`https://api.github.com/repos/${repo}/contents/${dir ? dir + '/' : ''}scripts`),
    ])
    if (r.ok) {
      const spdx = ((await r.json()) as { license?: { spdx_id?: string } }).license?.spdx_id
      if (spdx && spdx !== 'NOASSERTION') license = spdx
    }
    if (u.ok) ownerName = ((await u.json()) as { name?: string | null }).name ?? undefined
    hasScripts = s.ok
  } catch {
    /* rate-limited or offline: leave the credit fields for the admin to fill in */
  }
  return { found: true, name, description, hasScripts, license, owner, ownerName, path }
}
