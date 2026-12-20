import { Code, Eye, LayoutGrid, LayoutTemplate, Lock, Music, Package, PenTool, Sparkles, SquarePlay, Terminal, Type, type LucideProps } from 'lucide-react'

/** Icon keys used by categories and plugin access rows (stored as text in the DB). */
export const iconMap = {
  video: SquarePlay,
  code: Code,
  layout: LayoutTemplate,
  pen: PenTool,
  grid: LayoutGrid,
  sparkles: Sparkles,
  music: Music,
  type: Type,
  package: Package,
  terminal: Terminal,
  lock: Lock,
  eye: Eye,
} as const

export type IconKey = keyof typeof iconMap
export const iconKeys = Object.keys(iconMap) as IconKey[]

export function CategoryIcon({ icon, ...props }: { icon: string } & LucideProps) {
  const Icon = iconMap[icon as IconKey] ?? Sparkles
  return <Icon aria-hidden strokeWidth={2} {...props} />
}
