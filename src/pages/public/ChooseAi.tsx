import { AiTile } from '@/components/AiTile'
import { useTitle } from '@/components/PublicLayout'
import { useAis, usePublishedSkills } from '@/lib/hooks'
import type { CSSProperties } from 'react'

export default function ChooseAi() {
  useTitle('Which AI do you use?')
  const { data: ais = [] } = useAis()
  const { data: skills = [] } = usePublishedSkills()
  const enabled = ais.filter((a) => a.enabled)

  return (
    <div
      className="flex flex-col items-center px-md"
      style={{
        backgroundImage:
          'radial-gradient(71.4% 100% at 50% 136%, rgb(139 92 246 / calc(0.28 * var(--glow-strength))) 0%, rgb(69 46 123 / calc(0.14 * var(--glow-strength))) 50%, transparent 100%)',
      }}
    >
      <header className="flex flex-col items-center gap-md pb-14 pt-2xl text-center md:pt-4xl">
        <p className="type-caption text-accent-fg">STEP 1 OF 2</p>
        <h1 className="type-h2 text-primary md:type-h1">Which AI do you use?</h1>
        <p className="max-w-[560px] type-body-lg text-secondary">Pick your AI to see the skills that work with it and the right install steps.</p>
      </header>
      <ul className="grid w-full max-w-[940px] grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
        {enabled.map((ai, i) => (
          <li key={ai.slug} className="animate-fade-up" style={{ '--delay': `${120 + i * 80}ms` } as CSSProperties}>
            <AiTile ai={ai} count={skills.filter((s) => s.type === 'skill' && s.works_with.includes(ai.slug)).length} />
          </li>
        ))}
        <li className="flex min-h-[174px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong px-md text-center">
          <p className="type-caption text-secondary">More AIs coming soon</p>
          <p className="type-body-sm text-muted">Windsurf, Copilot Studio, and others</p>
        </li>
      </ul>
      <p className="pb-[120px] pt-10 text-center type-body-sm text-muted">Not sure? Most skills work with every AI. You can switch any time.</p>
    </div>
  )
}
