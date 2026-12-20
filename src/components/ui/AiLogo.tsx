import claude from '@/assets/ai/claude.svg'
import chatgpt from '@/assets/ai/chatgpt.svg'
import copilot from '@/assets/ai/copilot.svg'
import gemini from '@/assets/ai/gemini.svg'
import cursor from '@/assets/ai/cursor.svg'
import codex from '@/assets/ai/codex.svg'
import windsurf from '@/assets/ai/windsurf.svg'
import cline from '@/assets/ai/cline.svg'
import rooCode from '@/assets/ai/roo-code.svg'
import opencode from '@/assets/ai/opencode.svg'
import antigravity from '@/assets/ai/antigravity.svg'
import kiro from '@/assets/ai/kiro.svg'
import amp from '@/assets/ai/amp.svg'
import goose from '@/assets/ai/goose.svg'
import junie from '@/assets/ai/junie.svg'
import zed from '@/assets/ai/zed.svg'
import warp from '@/assets/ai/warp.svg'
import { cn } from '@/lib/cn'

/**
 * Brand marks. Claude, ChatGPT, Copilot, Gemini and Cursor come from the Figma "AI Logo"
 * component; the rest from LobeHub Icons (MIT) and Simple Icons (CC0). Don't stretch them.
 */
const logos: Record<string, string> = {
  claude, chatgpt, copilot, gemini, cursor, codex, windsurf, cline, 'roo-code': rooCode, opencode,
  antigravity, kiro, amp, goose, junie, zed, warp,
}

/** Single-color marks: drawn in the text color so they show in both themes. */
const MONO = new Set(['chatgpt', 'copilot', 'cursor', 'windsurf', 'cline', 'roo-code', 'opencode', 'goose', 'zed', 'warp'])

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

/** Stable, distinct gradient per AI for the letter badge used when there's no logo file. */
function monogramColor(slug: string) {
  let h = 0
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) % 360
  return `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 40) % 360} 70% 42%))`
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
        MONO.has(slug) && logos[slug] ? (
          <span
            role={decorative ? undefined : 'img'}
            aria-label={decorative ? undefined : `${name} logo`}
            aria-hidden={decorative || undefined}
            className="block bg-current text-primary"
            style={{
              width: size / 2,
              height: size / 2,
              maskImage: `url("${src}")`,
              WebkitMaskImage: `url("${src}")`,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          />
        ) : (
          <img src={src} alt={decorative ? '' : `${name} logo`} width={28} height={28} style={{ width: size / 2, height: size / 2 }} />
        )
      ) : (
        <span
          role={decorative ? undefined : 'img'}
          aria-label={decorative ? undefined : `${name} logo`}
          aria-hidden={decorative || undefined}
          className="flex items-center justify-center rounded-[30%] font-semibold text-white"
          style={{ width: size / 1.6, height: size / 1.6, fontSize: size / 3.4, background: monogramColor(slug) }}
        >
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  )
}
