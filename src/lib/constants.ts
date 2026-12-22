export const GITHUB_REPO = 'kyletechph/skill-check'
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`
export const MARKETPLACE_NAME = 'aiskills'

export const downloadUrl = (slug: string) => `${GITHUB_URL}/releases/latest/download/${slug}.zip`
export const skillCommand = (slug: string) => `npx skills add ${GITHUB_REPO} --skill ${slug}`
export const listCommand = `npx skills add ${GITHUB_REPO} --list`
export const marketplaceCommand = `/plugin marketplace add ${GITHUB_REPO}`
export const pluginInstallCommand = (slug: string) => `/plugin install ${slug}@${MARKETPLACE_NAME}`
export const sourceUrl = (category: string, slug: string, type: 'skill' | 'plugin' = 'skill') =>
  type === 'plugin' ? `${GITHUB_URL}/tree/main/plugins/${slug}` : `${GITHUB_URL}/tree/main/skills/${category}/${slug}`
export const rawSkillMdUrl = (category: string, slug: string) =>
  `https://raw.githubusercontent.com/${GITHUB_REPO}/main/skills/${category}/${slug}/SKILL.md`

/** A skill counts as "New" for this many days after it's added. */
export const NEW_DAYS = 30
export const PAGE_SIZE = 9

// ---------- Item-aware helpers (original vs community items) ----------

type SourceFields = {
  slug: string
  type: 'skill' | 'plugin'
  category: string
  source: 'original' | 'community'
  repo: string | null
  repo_path: string | null
}

export const isCommunity = (s: Pick<SourceFields, 'source' | 'repo'>) => s.source === 'community' && !!s.repo
/** Uploaded through the admin: the zip lives on AiSkills storage, not in a repo. */
export const isHostedZip = (s: { download_url: string | null }) => !!s.download_url

/** Name of the skill folder inside its repo (what `--skill` expects). */
const folderName = (s: SourceFields) => (s.repo_path ? s.repo_path.replace(/\/+$/, '').split('/').pop()! : s.slug)

/** Where the files live on GitHub. */
export function itemSourceUrl(s: SourceFields) {
  if (!isCommunity(s)) return sourceUrl(s.category, s.slug, s.type)
  return s.repo_path ? `https://github.com/${s.repo}/tree/HEAD/${s.repo_path.replace(/^\/+|\/+$/g, '')}` : `https://github.com/${s.repo}`
}

/** One-line terminal install for a skill. */
export function itemSkillCommand(s: SourceFields) {
  return isCommunity(s) ? `npx skills add ${s.repo} --skill ${folderName(s)}` : skillCommand(s.slug)
}
