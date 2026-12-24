import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useTitle } from '@/components/PublicLayout'
import { SkillCard } from '@/components/SkillCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { CommandBox } from '@/components/ui/CommandBox'
import { isNew, trackEvent } from '@/lib/api'
import { GITHUB_URL, skillCommand } from '@/lib/constants'
import { MIN_PUBLIC_COUNT, fullNumber, pluralize } from '@/lib/format'
import { useCategories, usePublishedSkills } from '@/lib/hooks'
import { useCountUp, useTypewriter } from '@/lib/motion'
import { HeroBackdrop } from '@/components/motion/HeroBackdrop'
import { Reveal, stagger } from '@/components/motion/Reveal'
import type { CSSProperties } from 'react'

const d = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

const steps = [
  { n: '01', title: 'Pick your AI', body: 'Choose Claude, ChatGPT, Copilot, Gemini or Cursor.' },
  { n: '02', title: 'Find a skill', body: 'Browse by category, search, or filter by tags.' },
  { n: '03', title: 'Install it', body: 'Download the .zip or copy one terminal command.' },
]

function SectionHeading({ eyebrow, title, id }: { eyebrow: string; title: string; id: string }) {
  return (
    <Reveal className="flex flex-col items-center gap-sm text-center">
      <p className="type-caption uppercase text-accent-fg">{eyebrow}</p>
      <h2 id={id} className="type-h2 text-primary md:type-h1">
        {title}
      </h2>
    </Reveal>
  )
}

export default function Home() {
  useTitle('AI skills for creators, designers & developers')
  const { data: skills = [] } = usePublishedSkills()
  const { data: categories = [] } = useCategories()

  const onlySkills = skills.filter((s) => s.type === 'skill')
  const featured = (onlySkills.some((s) => s.featured) ? onlySkills.filter((s) => s.featured) : onlySkills)
    .sort((a, b) => Number(isNew(b)) - Number(isNew(a)) || b.downloads - a.downloads)
    .slice(0, 4)
  const newCount = onlySkills.filter(isNew).length
  const totalDownloads = skills.reduce((n, s) => n + s.downloads, 0)
  const downloadsShown = useCountUp(totalDownloads)
  const slugs = featured.map((s) => s.slug)
  const { text: typed, word: currentSlug } = useTypewriter(slugs.length ? slugs : ['motion-prompter'])
  const heroCommand = skillCommand(currentSlug || 'motion-prompter')
  const commandPrefix = heroCommand.slice(0, heroCommand.length - (currentSlug || 'motion-prompter').length)
  const logHeroCopy = () => trackEvent('copy_command', { skill_slug: currentSlug })

  return (
    <>
      {/* Hero */}
      <section
        aria-labelledby="hero-title"
        className="relative isolate flex flex-col items-center gap-lg overflow-hidden px-md pb-xl pt-2xl text-center md:gap-7 md:pb-[72px] md:pt-4xl"
      >
        <HeroBackdrop />
        {newCount > 0 && (
          <Link
            to="/ai"
            className="group flex animate-fade-up items-center gap-xs rounded-md border border-line bg-surface/80 py-1 pl-1 pr-sm backdrop-blur transition-colors hover:border-line-strong"
          >
            <Badge type="new">New</Badge>
            <span className="type-label text-primary">{pluralize(newCount, 'new skill')} just added</span>
            <ArrowRight aria-hidden className="size-3.5 text-secondary transition-transform group-hover:translate-x-0.5" strokeWidth={2} />
          </Link>
        )}
        <h1 id="hero-title" style={d(80)} className="max-w-[700px] animate-fade-up text-[38px] font-semibold leading-[1.1] tracking-[-1.5px] text-primary md:type-display">
          AI skills for <span className="text-shimmer">creators, designers &amp; developers.</span>
        </h1>
        <p style={d(160)} className="max-w-[340px] animate-fade-up type-body text-secondary md:hidden">Free skills for Claude, ChatGPT, Copilot and more. Pick your AI and install in one line.</p>
        <div style={d(160)} className="hidden max-w-[560px] animate-fade-up flex-col gap-0.5 type-body-lg text-secondary md:flex">
          <p>
            Download <strong className="font-semibold text-primary">{onlySkills.length > 0 ? `${onlySkills.length}+` : ''} free skills</strong> for Claude, ChatGPT, Copilot and more.
          </p>
          <p>Pick your AI, choose a category, install in one line.</p>
        </div>
        <div style={d(240)} className="flex w-full animate-fade-up flex-col justify-center gap-sm md:w-auto md:flex-row">
          <Button to="/ai" icon={<ArrowRight aria-hidden strokeWidth={2} />} className="w-full md:w-auto">
            Browse skills
          </Button>
          <Button variant="secondary" href={GITHUB_URL} target="_blank" rel="noreferrer" className="w-full md:w-auto">
            Star on GitHub
          </Button>
        </div>
        {totalDownloads >= MIN_PUBLIC_COUNT && (
          <p style={d(320)} className="flex animate-fade-up items-center gap-xs type-body-sm text-secondary">
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60" />
              <span className="size-2 rounded-full bg-success shadow-[0_0_8px_var(--color-status-success)]" />
            </span>
            <span>
              <strong className="font-semibold tabular-nums text-primary">{fullNumber(downloadsShown)}</strong> skills downloaded so far
            </span>
          </p>
        )}
      </section>

      {/* Mobile: install line + featured carousel */}
      <section aria-labelledby="featured-title" className="flex flex-col gap-md md:hidden">
        <div className="px-md">
          <CommandBox command={heroCommand} displayText={commandPrefix + typed} caret wrap onCopy={logHeroCopy} />
        </div>
        <div className="flex items-center justify-between px-md pt-sm">
          <h2 id="featured-title" className="type-h3 text-primary">
            Featured
          </h2>
          <Link to="/ai" className="type-label text-accent-fg">
            See all
          </Link>
        </div>
        <ul className="flex snap-x snap-mandatory scroll-px-md gap-sm overflow-x-auto px-md pb-xs [scrollbar-width:none]">
          {featured.map((s) => (
            <li key={s.slug} className="w-[274px] shrink-0 snap-start">
              <SkillCard skill={s} category={categories.find((c) => c.slug === s.category)} className="h-full" />
            </li>
          ))}
        </ul>
      </section>

      {/* Desktop showcase: install line + featured cards */}
      <section aria-label="Featured skills" className="hidden px-md md:block lg:px-xl">
        <Reveal className="relative isolate mx-auto flex max-w-[1376px] flex-col items-center gap-xl overflow-hidden rounded-xl border border-line bg-page px-md py-lg md:p-2xl">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 animate-breathe"
            style={{
              backgroundImage:
                'radial-gradient(55.6% 83.3% at 50% -20%, rgb(139 92 246 / calc(0.55 * var(--glow-strength))) 0%, rgb(255 159 252 / calc(0.16 * var(--glow-strength))) 45%, rgb(128 80 126 / calc(0.08 * var(--glow-strength))) 72.5%, transparent 100%)',
            }}
          />
          <div className="flex w-full max-w-[800px] flex-col items-center gap-md md:flex-row">
            <p className="shrink-0 type-label text-secondary">Install any skill in one line</p>
            <CommandBox command={heroCommand} displayText={commandPrefix + typed} caret className="w-full md:w-[600px]" onCopy={logHeroCopy} />
          </div>
          <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((s, i) => (
              <Reveal key={s.slug} delay={stagger(i, 90)}>
                <SkillCard skill={s} category={categories.find((c) => c.slug === s.category)} className="h-full" />
              </Reveal>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Mobile categories list */}
      <section aria-labelledby="categories-title-m" className="flex flex-col gap-md px-md pb-2xl pt-xl md:hidden">
        <h2 id="categories-title-m" className="type-h3 text-primary">
          Categories
        </h2>
        <ul className="flex flex-col gap-xs">
          {categories.map((c, i) => (
            <Reveal as="li" key={c.slug} delay={stagger(i, 60)}>
              <Link to={`/ai/claude?category=${c.slug}`} className="flex items-center gap-sm rounded-lg border border-line bg-surface p-sm active:bg-elevated">
                <span className="flex size-9 items-center justify-center rounded-md bg-accent-subtle">
                  <CategoryIcon icon={c.icon} className="size-[18px] text-accent-fg" />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="type-title text-primary">{c.name}</span>
                  <span className="type-caption text-muted">{pluralize(onlySkills.filter((s) => s.category === c.slug).length, 'skill')}</span>
                </span>
                <ArrowRight aria-hidden className="size-[18px] text-muted" strokeWidth={2} />
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Categories */}
      <section aria-labelledby="categories-title" className="hidden flex-col items-center gap-xl px-md pb-10 pt-[120px] md:flex lg:px-xl">
        <SectionHeading eyebrow="Categories" title="Skills for every kind of work" id="categories-title" />
        <ul className="grid w-full max-w-[1352px] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => {
            const count = onlySkills.filter((s) => s.category === c.slug).length
            return (
              <Reveal as="li" key={c.slug} delay={stagger(i, 80)}>
                <Link
                  to={`/ai/claude?category=${c.slug}`}
                  className="group flex h-full flex-col gap-md rounded-xl border border-line bg-surface p-lg transition-[background-color,border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-line-strong hover:bg-elevated hover:shadow-[0_12px_40px_-12px_rgb(139_92_246/0.35)]"
                >
                  <span className="flex size-11 items-center justify-center rounded-md bg-accent-subtle transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                    <CategoryIcon icon={c.icon} className="size-[22px] text-accent-fg" />
                  </span>
                  <h3 className="type-h3 text-primary">{c.name}</h3>
                  <p className="flex-1 type-body text-secondary">{c.description}</p>
                  <span className="flex items-center justify-between type-label text-muted">
                    {pluralize(count, 'skill')}
                    <ArrowRight aria-hidden className="size-[18px] transition-transform group-hover:translate-x-0.5 group-hover:text-primary" strokeWidth={2} />
                  </span>
                </Link>
              </Reveal>
            )
          })}
        </ul>
      </section>

      {/* How it works */}
      <section id="how-it-works" aria-labelledby="how-title" className="hidden flex-col items-center gap-xl px-md py-[100px] md:flex lg:px-xl">
        <SectionHeading eyebrow="How it works" title="Three steps to a smarter AI" id="how-title" />
        <ol className="grid w-full max-w-[1336px] grid-cols-1 gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.n} delay={stagger(i, 120)} className="flex flex-col gap-sm rounded-xl border border-line bg-surface p-7">
              <span className="type-mono text-accent-fg">{s.n}</span>
              <h3 className="type-h3 text-primary">{s.title}</h3>
              <p className="type-body text-secondary">{s.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  )
}
