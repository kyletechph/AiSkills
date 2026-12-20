export type ItemType = 'skill' | 'plugin'

export type Ai = {
  slug: string
  name: string
  sort_order: number
  /** Markdown numbered list shown in the "Manual install" tab on skill pages. */
  install_steps: string
  enabled: boolean
  /** Uploaded logo (SVG). Built-in AIs use the bundled Figma marks instead. */
  logo_url?: string | null
}

export type Category = {
  slug: string
  name: string
  description: string
  /** lucide icon key, see components/CategoryIcon */
  icon: string
  sort_order: number
}

export type AccessItem = { icon: string; title: string; detail: string }

export type Skill = {
  slug: string
  type: ItemType
  title: string
  category: string
  short_description: string
  long_description: string
  works_with: string[]
  tags: string[]
  has_scripts: boolean
  preview_url: string | null
  featured: boolean
  published: boolean
  /** "What you get" bullets */
  highlights: string[]
  /** Pre-rendered tree text for "What's inside" */
  file_tree: string
  /** Plugins only: "What it can access" */
  access: AccessItem[]
  /** 'original' = files live in our repo; 'community' = listed with credit, installed from the author's repo. */
  source: 'original' | 'community'
  /** Community items: who made it and where it lives. */
  author_name: string | null
  author_url: string | null
  /** GitHub "owner/repo" holding the files (community items). */
  repo: string | null
  /** Folder inside that repo, e.g. "skills/pdf" (community skills). */
  repo_path: string | null
  /** SPDX id, e.g. "MIT" or "Apache-2.0". */
  license: string | null
  /** Exact install lines from the author's docs (community plugins). */
  install_commands: string[]
  /** Uploaded .zip on AiSkills storage. When set, Download .zip serves it instead of GitHub. */
  download_url: string | null
  created_at: string
  updated_at: string
}

/** Skill joined with its aggregated event counts. */
export type SkillWithStats = Skill & { views: number; downloads: number; copies: number }

export type EventType = 'page_view' | 'skill_view' | 'download' | 'copy_command'

export type SortKey = 'downloads' | 'newest' | 'az'
