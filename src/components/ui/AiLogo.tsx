import claude from '@/assets/ai/claude.svg'
import chatgpt from '@/assets/ai/chatgpt.svg'
import copilot from '@/assets/ai/copilot.svg'
import gemini from '@/assets/ai/gemini.svg'
import cursor from '@/assets/ai/cursor.svg'
import { cn } from '@/lib/cn'

/** Official marks exported from the Figma "AI Logo" component. Don't recolor or stretch. */
const logos: Record<string, string> = { claude, chatgpt, copilot, gemini, cursor }

type AiLogoProps = {
  slug: string
  name: string
  /** Box size in px (Figma: 56 with a 28 mark). The mark is always half the box. */
  size?: number
  className?: string
  decorative?: boolean
  /** Uploaded logo URL for AIs without a bundled mark. */
  src?: string | null
}

export function AiLogo({ slug, name, size = 56, className, decorative = false, src: uploaded }: AiLogoProps) {
  const src = logos[slug] ?? uploaded
  const radius = size >= 48 ? 'rounded-lg' : size >= 32 ? 'rounded-md' : 'rounded-sm'
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center border border-line-strong bg-elevated', radius, className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={decorative ? '' : `${name} logo`} width={28} height={28} style={{ width: size / 2, height: size / 2 }} />
      ) : (
        <span aria-hidden={decorative} className="type-label text-primary">
          {name.slice(0, 1)}
        </span>
      )}
    </span>
  )
}
