import { ExternalLink, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTitle } from '@/components/PublicLayout'
import { Reveal, stagger } from '@/components/motion/Reveal'
import { GITHUB_URL } from '@/lib/constants'
import { pluralize } from '@/lib/format'
import { usePublishedSkills } from '@/lib/hooks'
import type { SkillWithStats } from '@/lib/types'

type Group = { repo: string; author: string; authorUrl: string; licenses: Set<string>; items: SkillWithStats[] }

export default function Credits() {
  useTitle('Credits')
  const { data: all = [] } = usePublishedSkills()

  const groups = new Map<string, Group>()
  for (const s of all) {
    if (s.source !== 'community' || !s.repo) continue
    const g = groups.get(s.repo) ?? {
      repo: s.repo,
      author: s.author_name ?? s.repo.split('/')[0],
      authorUrl: s.author_url ?? `https://github.com/${s.repo.split('/')[0]}`,
      licenses: new Set<string>(),
      items: [],
    }
    if (s.license) g.licenses.add(s.license)
    g.items.push(s)
    groups.set(s.repo, g)
  }
  const list = [...groups.values()].sort((a, b) => b.items.length - a.items.length)
  const originals = all.filter((s) => s.source !== 'community').length

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-xl px-md pb-4xl pt-2xl md:pt-3xl">
      <header className="flex flex-col gap-sm">
        <p className="type-caption text-accent-fg">CREDITS</p>
        <h1 className="type-h2 text-primary md:type-h1">Made by the community</h1>
        <p className="type-body-lg text-secondary">
          AiSkills lists some skills and plugins made by other people. Their files stay in their own repositories, under their own licenses. We link to
          them and install straight from their repos, so the authors keep full credit and control.
        </p>
      </header>

      <ul className="flex flex-col gap-md">
        {list.map((g, i) => {
          const owner = g.repo.split('/')[0]
          return (
            <Reveal as="li" key={g.repo} delay={stagger(i)} className="flex flex-col gap-md rounded-xl border border-line bg-surface p-lg">
              <div className="flex flex-wrap items-center gap-md">
                <img src={`https://github.com/${owner}.png?size=96`} alt="" width={48} height={48} className="size-12 rounded-full bg-hover" loading="lazy" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <a href={g.authorUrl} target="_blank" rel="noreferrer" className="type-h3 text-primary hover:underline">
                    {g.author}
                  </a>
                  <p className="type-body-sm text-muted">
                    {pluralize(g.items.length, 'item')} · {[...g.licenses].join(', ') || 'see repo'} license
                  </p>
                </div>
                <a
                  href={`https://github.com/${g.repo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-xs rounded-full border border-line-strong bg-elevated px-md py-xs type-label text-primary hover:bg-hover"
                >
                  github.com/{g.repo}
                  <ExternalLink aria-hidden className="size-4" />
                </a>
              </div>
              <ul className="flex flex-wrap gap-xs">
                {g.items.map((s) => (
                  <li key={s.slug}>
                    <Link
                      to={`/${s.type === 'plugin' ? 'plugins' : 'skills'}/${s.slug}`}
                      className="inline-flex rounded-full border border-line bg-elevated px-sm py-2xs type-caption text-secondary hover:border-line-strong hover:text-primary"
                    >
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          )
        })}
      </ul>

      <section className="flex flex-col gap-sm rounded-xl border border-line bg-surface p-lg">
        <h2 className="flex items-center gap-xs type-title text-primary">
          <Heart aria-hidden className="size-4 text-accent-fg" />
          Our own skills
        </h2>
        <p className="type-body text-secondary">
          The other {pluralize(originals, 'skill and plugin', 'skills and plugins')} were written for AiSkills and live in{' '}
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="text-accent-fg underline-offset-2 hover:underline">
            our GitHub repo
          </a>
          .
        </p>
        <p className="type-body-sm text-muted">
          AI logos are the marks of their owners, shown to identify each tool. Several come from{' '}
          <a href="https://github.com/lobehub/lobe-icons" target="_blank" rel="noreferrer" className="hover:text-primary underline-offset-2 hover:underline">
            LobeHub Icons
          </a>{' '}
          (MIT) and{' '}
          <a href="https://simpleicons.org" target="_blank" rel="noreferrer" className="hover:text-primary underline-offset-2 hover:underline">
            Simple Icons
          </a>{' '}
          (CC0).
        </p>
        <p className="type-body-sm text-muted">
          Made something you'd like listed, or want your work removed? Open an issue on our GitHub and we'll sort it out.
        </p>
      </section>
    </div>
  )
}
