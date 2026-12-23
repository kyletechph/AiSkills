import { unzip, type UnzipFileInfo } from 'fflate'

/**
 * Reads a skill .zip in the browser and pulls out everything the editor needs.
 * Nothing is extracted to disk; only SKILL.md, plugin.json and LICENSE are decompressed.
 */

export const MAX_ZIP_BYTES = 20 * 1024 * 1024
const MAX_UNPACKED_BYTES = 60 * 1024 * 1024
const MAX_FILES = 2000

export type ZipSkill = {
  kind: 'skill' | 'plugin'
  /** Folder name the skill lives in (or the zip's name if files are at the root). */
  folder: string
  name?: string
  description?: string
  body: string
  highlights: string[]
  fileTree: string
  hasScripts: boolean
  license?: string
  author?: string
  fileCount: number
  /** From a CREDITS.md in the zip: who made it and where it comes from. */
  credit?: { author?: string; authorUrl?: string; repo?: string; repoPath?: string; license?: string }
  /** A preview.png/jpg/webp/gif next to SKILL.md: used as the card image. */
  preview?: File
}

/**
 * CREDITS.md lines like "Author: Jane Doe", "Author link: https://…",
 * "Source: https://github.com/owner/repo/tree/main/path", "License: MIT".
 */
function parseCredits(text: string): ZipSkill['credit'] {
  const get = (label: string) => new RegExp(`^\\s*[-*]?\\s*\\**${label}\\**\\s*:\\s*(.+?)\\s*$`, 'im').exec(text)?.[1]?.replace(/^<|>$/g, '')
  const source = get('Source')
  const gh = source ? /^https:\/\/github\.com\/([A-Za-z0-9-]+\/[A-Za-z0-9._-]+)(?:\/tree\/[^/]+\/(.+?))?\/?$/.exec(source) : null
  const authorUrl = get('Author link')
  const credit = {
    author: get('Author'),
    authorUrl: authorUrl && /^https:\/\//.test(authorUrl) ? authorUrl : undefined,
    repo: gh?.[1],
    repoPath: gh?.[2],
    license: get('License'),
  }
  return credit.author ? credit : undefined
}

const SCRIPT_EXT = /\.(py|sh|bash|zsh|js|mjs|cjs|ts|rb|ps1|bat|cmd|jsx|go|rs|php|pl)$/i
const IGNORED = /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)(\/|$)/

function unzipAsync(data: Uint8Array, wanted: (name: string) => boolean, onInfo: (f: UnzipFileInfo) => void) {
  return new Promise<Record<string, Uint8Array>>((resolve, reject) => {
    unzip(
      data,
      {
        filter: (f) => {
          onInfo(f)
          return wanted(f.name)
        },
      },
      (err, out) => (err ? reject(err) : resolve(out)),
    )
  })
}

/** A "zip of zips" (like a pack of skills) can be this big; each skill inside still has the 20 MB limit. */
export const MAX_BUNDLE_BYTES = 500 * 1024 * 1024

/**
 * If the zip is a pack of skill zips (zips inside, no SKILL.md of its own), returns
 * the skill zips inside it, with preview images left in place. Otherwise returns null.
 */
export async function unpackBundle(file: File): Promise<File[] | null> {
  if (file.size > MAX_BUNDLE_BYTES) throw new Error('That zip is over 500 MB.')
  let hasSkill = false
  let inner = 0
  const data = new Uint8Array(await file.arrayBuffer())
  const out = await unzipAsync(
    data,
    (n) => !IGNORED.test(n) && /\.zip$/i.test(n),
    (f) => {
      if (/(^|\/)SKILL\.md$/i.test(f.name) || /\.claude-plugin\/plugin\.json$/.test(f.name)) hasSkill = true
      if (/\.zip$/i.test(f.name) && !IGNORED.test(f.name)) inner++
    },
  ).catch(() => {
    throw new Error("Couldn't open that zip. Is it a valid .zip file?")
  })
  if (hasSkill || inner === 0) return null
  return Object.entries(out)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, bytes]) => new File([bytes as Uint8Array<ArrayBuffer>], name.split('/').pop()!, { type: 'application/zip' }))
}

function frontmatter(text: string) {
  const m = /^\uFEFF?---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/.exec(text)
  const fm = m?.[1] ?? ''
  const get = (key: string) => {
    const lines = fm.split(/\r?\n/)
    const at = lines.findIndex((l) => new RegExp(`^${key}:`).test(l))
    if (at < 0) return undefined
    const v = lines[at].slice(key.length + 1).trim()
    // YAML block scalars: "description: >" (folded) or "description: |" (literal) continue on indented lines.
    // A plain value may also start on the next, indented line ("description:\n  text…").
    if (/^[>|][+-]?$/.test(v) || v === '') {
      const block: string[] = []
      for (const l of lines.slice(at + 1)) {
        if (l.trim() && !/^\s/.test(l)) break
        block.push(l.trim())
      }
      const text = !v.startsWith('|') ? block.join(' ').replace(/\s+/g, ' ') : block.join('\n')
      return text.trim() || undefined
    }
    if (!v) return undefined
    if (v.startsWith('"')) {
      try {
        return JSON.parse(v) as string
      } catch {
        /* fall through */
      }
    }
    return v.replace(/^["']|["']$/g, '')
  }
  return { name: get('name'), description: get('description'), license: get('license'), body: m ? text.slice(m[0].length) : text }
}

/** Best guess at the license from a LICENSE file's text. */
function detectLicense(text: string): string | undefined {
  const t = text.slice(0, 3000)
  if (/Apache License[\s\S]{0,40}Version 2\.0/i.test(t)) return 'Apache-2.0'
  if (/MIT License|Permission is hereby granted, free of charge/i.test(t)) return 'MIT'
  if (/BSD 3-Clause|Redistribution and use in source and binary forms/i.test(t)) return 'BSD-3-Clause'
  if (/GNU GENERAL PUBLIC LICENSE[\s\S]{0,60}Version 3/i.test(t)) return 'GPL-3.0'
  if (/Mozilla Public License[\s\S]{0,40}2\.0/i.test(t)) return 'MPL-2.0'
  if (/CC0|Creative Commons Zero/i.test(t)) return 'CC0-1.0'
  if (/This is free and unencumbered software released into the public domain/i.test(t)) return 'Unlicense'
  return undefined
}

/**
 * Up to three "What you get" bullets: from a section that describes features if
 * there is one, otherwise the first plain list. Skips links to other files and code.
 */
function pickHighlights(body: string) {
  const clean = (l: string) => l.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[(.+?)\]\(.+?\)/g, '$1').trim()
  const good = (l: string) => l.length > 12 && l.length < 110 && !/\.(md|py|js|sh)\b|\bsee\b|https?:|^[`$*]|:$/i.test(l)
  const sections = body.split(/\n(?=#{1,3}\s)/)
  const preferred = sections.find((sec) => /^#{1,3}\s*(what you get|features|capabilities|what it does|highlights|overview)/i.test(sec))
  for (const sec of preferred ? [preferred, body] : [body]) {
    const bullets = sec
      .split('\n')
      .map((l) => /^\s*(?:[-*]|\d+[.)])\s+(.+)$/.exec(l)?.[1])
      .filter((l): l is string => !!l)
      .map(clean)
      .filter(good)
    if (bullets.length >= 2) return bullets.slice(0, 3)
  }
  return []
}

function buildTree(root: string, paths: string[]) {
  type Node = { [name: string]: Node | null }
  const tree: Node = {}
  for (const p of paths) {
    const parts = p.split('/').filter(Boolean)
    let node = tree
    parts.forEach((part, i) => {
      if (i === parts.length - 1) node[part] = node[part] ?? null
      else node = (node[part + '/'] ??= {}) as Node
    })
  }
  const lines = [`${root}/`]
  const walk = (node: Node, prefix: string, depth: number) => {
    const entries = Object.entries(node).sort(([a], [b]) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)))
    entries.forEach(([name, child], i) => {
      const last = i === entries.length - 1
      lines.push(prefix + (last ? '└── ' : '├── ') + name)
      // Keep trees readable: show two levels, then collapse.
      if (child && depth < 1) walk(child, prefix + (last ? '    ' : '│   '), depth + 1)
    })
  }
  walk(tree, '', 0)
  return lines.join('\n')
}

const PREVIEW_RE = /^preview\.(png|jpe?g|webp|gif)$/i
const MAX_PREVIEW_BYTES = 5 * 1024 * 1024
const PREVIEW_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }

export async function readSkillZip(file: File): Promise<ZipSkill> {
  if (!/\.zip$/i.test(file.name)) throw new Error('Choose a .zip file.')
  if (file.size > MAX_ZIP_BYTES) throw new Error('That zip is over 20 MB.')

  const names: string[] = []
  let unpacked = 0
  const isKeyFile = (n: string) => /(^|\/)(SKILL\.md|(?:AISKILLS-)?CREDITS\.md|\.claude-plugin\/plugin\.json|LICEN[CS]E(\.md|\.txt)?|preview\.(png|jpe?g|webp|gif))$/i.test(n)
  const data = new Uint8Array(await file.arrayBuffer())
  const files = await unzipAsync(
    data,
    (n) => !IGNORED.test(n) && isKeyFile(n),
    (f) => {
      if (IGNORED.test(f.name) || f.name.endsWith('/')) return
      names.push(f.name)
      unpacked += f.originalSize
      if (names.length > MAX_FILES) throw new Error('That zip has too many files.')
      if (unpacked > MAX_UNPACKED_BYTES) throw new Error('That zip unpacks to more than 60 MB.')
    },
  ).catch((e: Error) => {
    throw new Error(/too many|60 MB/.test(e.message) ? e.message : "Couldn't open that zip. Is it a valid .zip file?")
  })
  const text = (n: string) => new TextDecoder().decode(files[n])

  // The skill root is the shallowest folder holding SKILL.md (or .claude-plugin/plugin.json).
  const byDepth = (a: string, b: string) => a.split('/').length - b.split('/').length
  const pluginJson = Object.keys(files).filter((n) => n.endsWith('.claude-plugin/plugin.json')).sort(byDepth)[0]
  const skillMd = Object.keys(files).filter((n) => /(^|\/)SKILL\.md$/i.test(n)).sort(byDepth)[0]
  const kind: 'skill' | 'plugin' = pluginJson && (!skillMd || byDepth(pluginJson.replace('.claude-plugin/', ''), skillMd) <= 0) ? 'plugin' : 'skill'
  const marker = kind === 'plugin' ? pluginJson : skillMd
  if (!marker) throw new Error('No SKILL.md found in that zip. A skill is a folder with a SKILL.md file.')

  const rootPrefix = kind === 'plugin' ? marker.replace(/\.claude-plugin\/plugin\.json$/, '') : marker.replace(/SKILL\.md$/i, '')
  const folder = rootPrefix.replace(/\/$/, '').split('/').pop() || file.name.replace(/\.zip$/i, '')
  const inside = names.filter((n) => n.startsWith(rootPrefix)).map((n) => n.slice(rootPrefix.length))

  let name: string | undefined
  let description: string | undefined
  let license: string | undefined
  let author: string | undefined
  let body = ''
  if (kind === 'plugin') {
    try {
      const j = JSON.parse(text(marker)) as { name?: string; description?: string; license?: string; author?: { name?: string } | string }
      name = j.name
      description = j.description
      license = j.license
      author = typeof j.author === 'string' ? j.author : j.author?.name
    } catch {
      throw new Error('.claude-plugin/plugin.json is not valid JSON.')
    }
  } else {
    const fm = frontmatter(text(marker))
    name = fm.name
    description = fm.description
    body = fm.body
    if (fm.license && !/LICENSE/i.test(fm.license)) license = fm.license
  }
  const licenseFile = Object.keys(files).find((n) => n.startsWith(rootPrefix) && /LICEN[CS]E(\.md|\.txt)?$/i.test(n))
  license = license ?? (licenseFile ? detectLicense(text(licenseFile)) : undefined)
  // AISKILLS-CREDITS.md wins: it's ours when the author already ships their own CREDITS.md.
  const inRoot = Object.keys(files).filter((n) => n.startsWith(rootPrefix))
  const creditsFile = inRoot.find((n) => /AISKILLS-CREDITS\.md$/i.test(n)) ?? inRoot.find((n) => /(^|\/)CREDITS\.md$/i.test(n))
  const credit = creditsFile ? parseCredits(text(creditsFile)) : undefined
  if (credit?.license) license = credit.license
  const previewName = inRoot.find((n) => PREVIEW_RE.test(n.slice(rootPrefix.length)))
  const preview = previewName && files[previewName].length <= MAX_PREVIEW_BYTES
    ? new File([files[previewName] as Uint8Array<ArrayBuffer>], previewName.split('/').pop()!, { type: PREVIEW_TYPES[previewName.split('.').pop()!.toLowerCase()] })
    : undefined

  return {
    kind,
    folder,
    name,
    description,
    body,
    highlights: pickHighlights(body),
    fileTree: buildTree(folder, inside),
    hasScripts: inside.some((n) => /^scripts\//.test(n) || /^hooks\//.test(n) || SCRIPT_EXT.test(n)),
    license,
    author: credit?.author ?? author,
    fileCount: inside.length,
    credit,
    preview,
  }
}

/** Strong signal words for the built-in categories. */
const HINTS: Record<string, string[]> = {
  'video-animation': ['video', 'animation', 'animate', 'motion', 'gif', 'frame', 'storyboard', 'after effects', 'lottie', 'remotion'],
  coding: ['code', 'api', 'test', 'debug', 'git', 'sql', 'react', 'server', 'mcp', 'typescript', 'python', 'playwright', 'frontend', 'backend'],
  'ui-ux': ['ui', 'ux', 'wireframe', 'design system', 'accessibility', 'interface', 'figma', 'usability', 'theme'],
  'graphic-design': ['poster', 'logo', 'brand', 'color', 'palette', 'illustration', 'art', 'graphic', 'canvas', 'typography'],
  writing: ['write', 'writing', 'blog', 'copy', 'seo', 'article', 'readme', 'newsletter', 'email'],
  productivity: ['pdf', 'document', 'docx', 'word', 'spreadsheet', 'excel', 'xlsx', 'slides', 'powerpoint', 'pptx', 'meeting', 'notes', 'flashcard', 'form'],
}

/** Picks the most likely category: strong keywords first, then shared words with each category's text. */
export function guessCategory(text: string, categories: { slug: string; name: string; description: string }[], fallback: string) {
  const lower = ` ${text.toLowerCase()} `
  const words = new Set(lower.match(/[a-z]{4,}/g) ?? [])
  let best = { slug: fallback, score: 0 }
  for (const c of categories) {
    const hints = HINTS[c.slug] ?? []
    const hintScore = hints.filter((h) => new RegExp(`[^a-z]${h}s?[^a-z]`).test(lower)).length * 3
    const overlap = (`${c.name} ${c.description}`.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length
    const score = hintScore + overlap
    if (score > best.score) best = { slug: c.slug, score }
  }
  return best.slug
}
