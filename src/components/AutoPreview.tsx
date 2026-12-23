import { useMemo, type CSSProperties } from 'react'
import { THEMES, artSvg, pickKind, pickLook } from '@/lib/autoPreview'
import type { Skill } from '@/lib/types'

export type AutoPreviewSkill = Pick<Skill, 'slug' | 'title' | 'category' | 'short_description' | 'highlights'> & { author_name?: string | null }

type Props = {
  skill: AutoPreviewSkill
  categoryName?: string
  /** Cards: just category, title and illustration, so it stays readable when small. */
  compact?: boolean
}

/** Design size; everything below is in these units and scales to fill the slot (like object-fit: cover). */
const W = 1664
const H = 920
const u = (n: number) => `calc(var(--u) * ${n})`

/**
 * A mockup drawn from the skill's own text: shown when a skill has no preview image,
 * so every card and page has a picture without uploading one.
 */
export function AutoPreview({ skill, categoryName, compact = false }: Props) {
  const look = useMemo(() => pickLook(skill.slug), [skill.slug])
  const t = THEMES[look.style]
  const a = look.accent
  const kind = useMemo(() => pickKind(skill.slug, skill.title, skill.category, skill.short_description), [skill.slug, skill.title, skill.category, skill.short_description])
  const svg = useMemo(() => artSvg(kind, t, a, look.seed), [kind, t, a, look.seed])

  const title = skill.title || 'Untitled skill'
  const titleSize = compact ? (title.length > 22 ? 76 : 96) : title.length > 26 ? 46 : title.length > 18 ? 52 : 60
  const points = skill.highlights.filter(Boolean).slice(0, 3)
  const winW = compact ? 1440 : 1280
  const winH = compact ? 800 : 720

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ containerType: 'size', background: t.bg } as CSSProperties}>
      <div
        className="absolute left-1/2 top-1/2 flex items-center justify-center"
        style={{ '--u': `max(100cqw / ${W}, 100cqh / ${H})`, width: u(W), height: u(H), transform: 'translate(-50%, -50%)' } as CSSProperties}
      >
        <div
          className="absolute rounded-full"
          style={{ width: u(1100), height: u(800), background: `radial-gradient(closest-side, ${t.glow}, transparent)`, opacity: t.glowOpacity, filter: `blur(${u(30)})` }}
        />
        <div
          className="relative flex flex-col overflow-hidden"
          style={{
            width: u(winW),
            height: u(winH),
            borderRadius: u(22),
            background: t.win,
            border: `1px solid ${t.border}`,
            boxShadow: `0 ${u(50)} ${u(120)} ${t.shadow}`,
            transform: `perspective(${u(2400)}) rotateY(${t.tilt}deg) rotateX(${Math.abs(t.tilt) / 3}deg) scale(${t.scale})`,
          }}
        >
          <div className="relative flex shrink-0 items-center" style={{ height: u(44), gap: u(8), padding: `0 ${u(18)}`, background: t.bar, borderBottom: `1px solid ${t.border}` }}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
              <span key={c} className="rounded-full" style={{ width: u(12), height: u(12), background: c }} />
            ))}
            <span
              className="absolute left-1/2 -translate-x-1/2 truncate font-mono"
              style={{ fontSize: u(14), padding: `${u(5)} ${u(14)}`, borderRadius: u(8), background: t.urlBg, color: t.urlFg, maxWidth: u(700) }}
            >
              skill-check.online/skills/{skill.slug || 'new-skill'}
            </span>
          </div>
          <div className="grid flex-1 grid-cols-2" style={{ gap: u(40), padding: compact ? `${u(64)} ${u(64)}` : `${u(56)} ${u(60)}` }}>
            <div className="flex min-w-0 flex-col" style={{ justifyContent: compact ? 'center' : 'flex-start' }}>
              <span
                className="inline-flex self-start items-center font-medium"
                style={{ gap: u(8), fontSize: u(compact ? 24 : 15), padding: `${u(compact ? 9 : 6)} ${u(compact ? 20 : 14)}`, borderRadius: u(999), background: `${a}1f`, color: a, border: `1px solid ${a}55` }}
              >
                ● {categoryName ?? skill.category}
              </span>
              <h3
                className="font-semibold"
                style={{ fontSize: u(titleSize), lineHeight: 1.02, letterSpacing: '-0.04em', margin: `${u(22)} 0 ${u(18)}`, color: t.fg, overflowWrap: 'anywhere' }}
              >
                {title}
              </h3>
              {!compact && (
                <>
                  <p style={{ fontSize: u(20), lineHeight: 1.5, color: t.sec, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{skill.short_description}</p>
                  {points.length > 0 && (
                    <ul className="flex flex-col" style={{ marginTop: u(28), gap: u(14) }}>
                      {points.map((p) => (
                        <li key={p} className="flex items-start" style={{ gap: u(12), fontSize: u(18), lineHeight: 1.4, color: t.fg }}>
                          <i className="flex shrink-0 items-center justify-center" style={{ width: u(24), height: u(24), borderRadius: u(7), background: a, marginTop: u(1) }}>
                            <svg viewBox="0 0 24 24" style={{ width: u(14), height: u(14) }} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          </i>
                          <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
            {/* Illustration: fixed shapes and theme colours only, no skill text inside. */}
            <div className="relative overflow-hidden" style={{ borderRadius: u(18), background: t.art, border: `1px solid ${t.border}` }} dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          {!compact && skill.author_name && (
            <div className="absolute font-mono" style={{ left: u(60), bottom: u(26), fontSize: u(14), color: t.fg, opacity: 0.55 }}>
              by {skill.author_name}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
