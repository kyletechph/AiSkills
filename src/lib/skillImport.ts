import type { SkillInput } from './api'
import { topTags } from './filter'
import { guessCategory, type ZipSkill } from './skillZip'
import type { Category, SkillWithStats } from './types'

export const MAX_SHORT = 100
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const toSlug = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** First sentence, trimmed to fit a card (max 100 characters). */
export function shortFrom(description: string) {
  const first = (/^(.+?[.!?])(\s|$)/.exec(description.trim())?.[1] ?? description.trim()).replace(/\s+/g, ' ')
  if (first.length <= MAX_SHORT) return first
  return first.slice(0, MAX_SHORT - 1).replace(/\s+\S*$/, '') + '…'
}

const ACRONYMS = new Set(
  'tdd ci cd gh gha hf wcag md ai llm aws ui ux pdf api sql mcp css html seo gif svg csv json pr qa cli docx xlsx pptx'.split(' '),
)

export function titleCase(name: string) {
  return name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
}

type Ctx = {
  categories: Category[]
  /** Existing skills, for tag vocabulary. */
  skills: SkillWithStats[]
  /** AI slugs the skill works with. */
  worksWith: string[]
  fallbackCategory: string
  published: boolean
}

/** Builds a complete skill from a parsed zip and the URL of the stored zip. */
export function skillFromZip(info: ZipSkill, downloadUrl: string, ctx: Ctx): SkillInput {
  const description = info.description ?? ''
  const slug = toSlug(info.name || info.folder)
  const haystack = `${info.name ?? ''} ${description}`.toLowerCase()
  const credit = info.credit
  return {
    slug,
    type: 'skill',
    title: titleCase(info.name || info.folder),
    category: guessCategory(`${info.name ?? ''} ${description} ${info.body.slice(0, 2000)}`, ctx.categories, ctx.fallbackCategory),
    short_description: shortFrom(description),
    long_description: description,
    works_with: ctx.worksWith,
    tags: topTags(ctx.skills, 40)
      .filter((t) => haystack.includes(t.replace(/-/g, ' ')))
      .slice(0, 6),
    has_scripts: info.hasScripts,
    preview_url: null,
    featured: false,
    published: ctx.published,
    highlights: info.highlights,
    file_tree: info.fileTree,
    access: [],
    source: credit ? 'community' : 'original',
    author_name: credit?.author ?? info.author ?? null,
    author_url: credit?.authorUrl ?? null,
    repo: credit?.repo ?? null,
    repo_path: credit?.repoPath ?? null,
    license: info.license ?? null,
    install_commands: [],
    download_url: downloadUrl,
  }
}

/** Product names that tie a skill to one AI. "Claude should…" alone doesn't count: it just means "the assistant". */
const VENDOR_HINTS: Record<string, RegExp> = {
  claude: /claude[\s-]*code|claude\.ai|claude\s+(?:apps?|desktop|products?|api|academy|settings)|anthropic\s+(?:sdk|api)/i,
  chatgpt: /\bchatgpt\b|openai\s+(?:api|sdk|agents?)|\bcustom gpts?\b/i,
  codex: /\bcodex\b/i,
  windsurf: /\bwindsurf\b/i,
  cline: /\bcline\b/i,
  'roo-code': /\broo\s*code\b/i,
  opencode: /\bopencode\b/i,
  antigravity: /\bantigravity\b/i,
  kiro: /\bkiro\b/i,
  amp: /\bamp\s+(?:cli|agent)\b|ampcode/i,
  goose: /\bgoose\b/i,
  junie: /\bjunie\b/i,
  zed: /\bzed\s+(?:editor|agent)\b/i,
  warp: /\bwarp\s+(?:terminal|agent)\b/i,
  copilot: /\bcopilot\b/i,
  gemini: /gemini[\s-]*(?:cli|app|code assist|gems?)\b|gemini\.md/i,
  cursor: /\bcursor\s+(?:ide|editor|rules|agent)\b|\.cursor\/|\.cursorrules|\bin cursor\b/i,
}
/** Any mention of a brand, product or model: three or more brands named means the skill is general. */
const BRANDS = [/\bclaude\b|anthropic/i, /\bopenai\b|\bgpt|\bchatgpt\b|\bcodex\b/i, /\bgemini\b|google ai|antigravity/i, /\bcopilot\b/i, /\bcursor\b/i, /\bwindsurf\b/i, /\bcline\b|\broo code\b/i, /\bopencode\b/i, /\bkiro\b/i]

/** The same products as whole words in a skill's name (git-guardrails-claude-code, claude-api…). */
const NAME_HINTS: Record<string, RegExp> = {
  claude: /\bclaude\b/i,
  chatgpt: /\b(?:chatgpt|openai)\b/i,
  codex: /\bcodex\b/i,
  windsurf: /\bwindsurf\b/i,
  cline: /\bcline\b/i,
  'roo-code': /\broo\b/i,
  opencode: /\bopencode\b/i,
  antigravity: /\bantigravity\b/i,
  kiro: /\bkiro\b/i,
  junie: /\bjunie\b/i,
  copilot: /\bcopilot\b/i,
  gemini: /\bgemini\b/i,
  cursor: /\bcursor\b/i,
}

/**
 * Which AIs a skill works with. SKILL.md is an open format, so a skill works everywhere unless:
 * - its name names a product (claude-api, git-guardrails-claude-code) → only that one;
 * - its description names one or two products ("Claude Code hooks") → only those.
 * Naming three or more, or the cross-tool AGENTS.md file, means it's general.
 */
export function detectWorksWith(info: { name?: string; folder: string; description?: string }, enabled: string[]): string[] {
  const name = (info.name ?? info.folder).replace(/[-_]/g, ' ')
  const byName = enabled.filter((ai) => NAME_HINTS[ai]?.test(name))
  if (byName.length) return byName
  const desc = info.description ?? ''
  if (/agents\.md/i.test(desc) || BRANDS.filter((b) => b.test(desc)).length >= 3) return enabled
  const byDesc = enabled.filter((ai) => VENDOR_HINTS[ai]?.test(desc))
  return byDesc.length && byDesc.length < 3 ? byDesc : enabled
}
