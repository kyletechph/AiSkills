import { AlertTriangle, Check, Download, ExternalLink, Eye } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useTitle } from '@/components/PublicLayout'
import { SkillPreview } from '@/components/SkillCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { CommandBox } from '@/components/ui/CommandBox'
import { InstallTabs } from '@/components/ui/InstallTabs'
import { Modal } from '@/components/ui/Modal'
import { isNew, trackEvent } from '@/lib/api'
import { downloadUrl, isCommunity, isHostedZip, itemSkillCommand, itemSourceUrl, marketplaceCommand, pluginInstallCommand } from '@/lib/constants'
import { MIN_PUBLIC_COUNT, fullNumber } from '@/lib/format'
import { useAis, useCategories, usePublishedSkills } from '@/lib/hooks'
import { getPreferredAi } from '@/lib/preferences'
import type { Ai, SkillWithStats } from '@/lib/types'
import NotFound from './NotFound'

/** Turns "1. Do x\n2. Do y" markdown into plain steps, filling in {slug}. */
function parseSteps(md: string, slug: string, community = false): string[] {
  return md
    .split('\n')
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s*/, '').trim())
    .filter(Boolean)
    .map((l) => (community && /\.zip|download and unzip/i.test(l) ? `Download the ${slug} folder from GitHub` : l.replaceAll('{slug}', slug)))
}

/** Label for one line of a community plugin's install commands. */
function commandLabel(cmd: string) {
  if (cmd.startsWith('/plugin marketplace add')) return 'Add the marketplace (one time only)'
  if (cmd.startsWith('/plugin install')) return 'Install the plugin'
  return 'Run'
}

/** "Made by …" credit for items listed from someone else's repo. */
function Credit({ item }: { item: SkillWithStats }) {
  const owner = item.repo?.split('/')[0] ?? ''
  const githubUser = owner || /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/?$/.exec(item.author_url ?? '')?.[1]
  return (
    <div className="flex items-center gap-sm rounded-lg border border-line bg-page p-sm">
      {githubUser ? (
        <img src={`https://github.com/${githubUser}.png?size=80`} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full bg-hover" loading="lazy" />
      ) : (
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-hover type-label text-primary">
          {(item.author_name ?? '?').slice(0, 1)}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <p className="type-body-sm text-secondary">
          Made by{' '}
          {item.author_url || owner ? (
            <a href={item.author_url ?? `https://github.com/${owner}`} target="_blank" rel="noreferrer" className="font-medium text-primary underline-offset-2 hover:underline">
              {item.author_name ?? owner}
            </a>
          ) : (
            <span className="font-medium text-primary">{item.author_name}</span>
          )}
        </p>
        <p className="truncate type-caption text-muted">
          {item.license ? `${item.license} license` : 'License: see the files'}
          {item.repo && (
            <>
              {' · '}
              <a href={`https://github.com/${item.repo}`} target="_blank" rel="noreferrer" className="hover:text-primary">
                github.com/{item.repo}
              </a>
            </>
          )}
        </p>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-sm">
      <h2 className="type-h3 text-primary">{title}</h2>
      {children}
    </section>
  )
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div role="note" className="flex w-full items-start gap-2.5 rounded-md bg-warning-bg px-3.5 py-sm text-warning">
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      <p className="type-body-sm">{children}</p>
    </div>
  )
}

function Stat({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 type-body-sm text-secondary [&_svg]:size-3.5">
      {icon}
      {children}
    </p>
  )
}

export default function ItemDetail({ type }: { type: 'skill' | 'plugin' }) {
  const { slug = '' } = useParams()
  const { data: skills, loading } = usePublishedSkills()
  const { data: ais = [] } = useAis()
  const { data: categories = [] } = useCategories()
  const item = skills?.find((s) => s.slug === slug && s.type === type)
  const category = categories.find((c) => c.slug === item?.category)

  const noun = type === 'plugin' ? 'plugin' : 'skill'
  // e.g. "Logo Design: free AI skill" + its own description, for search results and shared links.
  useTitle(
    item ? `${item.title}: free AI ${noun}` : undefined,
    item ? `${item.short_description} Free ${category?.name ?? ''} ${noun} for ${item.works_with.length > 3 ? 'Claude, ChatGPT, Cursor and more' : item.works_with.map((s) => ais.find((a) => a.slug === s)?.name ?? s).join(', ')}.` : undefined,
  )
  useEffect(() => {
    if (item) trackEvent('skill_view', { skill_slug: item.slug })
  }, [item?.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <div className="min-h-[60vh]" aria-busy="true" />
  if (!item) return <NotFound />

  const preferred = getPreferredAi()
  const crumbAi = ais.find((a) => a.slug === (item.works_with.includes(preferred) ? preferred : item.works_with[0]))
  const crumbBase = crumbAi ? `/ai/${crumbAi.slug}${type === 'plugin' ? '/plugins' : ''}` : '/ai'

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-lg px-md pb-4xl pt-lg lg:px-3xl">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-xs type-body-sm">
          <li>
            <Link to={crumbBase} className="text-secondary hover:text-primary">
              {crumbAi ? (type === 'plugin' ? `${crumbAi.name} plugins` : crumbAi.name) : 'Browse'}
            </Link>
          </li>
          <li aria-hidden className="text-muted">
            /
          </li>
          <li>
            <Link to={`${crumbBase}?category=${item.category}`} className="text-secondary hover:text-primary">
              {category?.name ?? item.category}
            </Link>
          </li>
          <li aria-hidden className="text-muted">
            /
          </li>
          <li aria-current="page" className="text-primary">
            {item.title}
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-xl [grid-template-areas:'preview'_'panel'_'details'] lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-10 lg:[grid-template-areas:'preview_panel'_'details_panel']">
        <SkillPreview
          skill={item}
          categoryName={category?.name}
          className="aspect-[832/460] w-full animate-fade-up rounded-xl border border-line [grid-area:preview]"
        />

        <InstallPanel item={item} ais={ais} categoryName={category?.name ?? item.category} />

        <div className="flex flex-col gap-xl [grid-area:details]">
          <Section title="What it does">
            <p className="type-body text-secondary md:type-body-lg">{item.long_description || item.short_description}</p>
          </Section>
          {item.highlights.length > 0 && (
            <Section title="What you get">
              <ul className="flex flex-col gap-2.5">
                {item.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5 type-body text-secondary">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-success" strokeWidth={2} />
                    {h}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {item.file_tree && (
            <Section title="What's inside">
              <FileTree tree={item.file_tree} />
            </Section>
          )}
          {type === 'plugin' && item.access.length > 0 && (
            <Section title="What it can access">
              <ul className="overflow-hidden rounded-lg border border-line bg-surface">
                {item.access.map((a) => (
                  <li key={a.title} className="flex items-center gap-3.5 border-b border-line px-5 py-3.5 last:border-b-0">
                    <CategoryIcon icon={a.icon} className="size-[18px] shrink-0 text-accent-fg" />
                    <div className="flex flex-col gap-0.5">
                      <p className="type-label text-primary">{a.title}</p>
                      <p className="type-body-sm text-muted">{a.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

function FileTree({ tree }: { tree: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-5 type-mono leading-[1.5]" aria-label="File tree">
      {tree.split('\n').map((line, i) => (
        <span key={i} className={`block py-[3px] ${line.trimEnd().endsWith('/') ? 'text-primary' : 'text-secondary'}`}>
          {line}
        </span>
      ))}
    </pre>
  )
}

function InstallPanel({ item, ais, categoryName }: { item: SkillWithStats; ais: Ai[]; categoryName: string }) {
  const isPlugin = item.type === 'plugin'
  const worksWith = useMemo(() => ais.filter((a) => item.works_with.includes(a.slug)), [ais, item.works_with])
  const preferred = getPreferredAi()
  const [tab, setTab] = useState(worksWith.some((a) => a.slug === preferred) ? preferred : (worksWith[0]?.slug ?? ''))
  const tabAi = worksWith.find((a) => a.slug === tab)
  const logCopy = () => trackEvent('copy_command', { skill_slug: item.slug, ai_slug: isPlugin ? 'claude' : tab })
  const hosted = isHostedZip(item)
  const fromRepo = isCommunity(item) && !hosted
  const community = item.source === 'community'
  const folder = item.repo_path?.replace(/\/+$/, '').split('/').pop() ?? item.slug

  const [confirmDownload, setConfirmDownload] = useState(false)
  const download = {
    href: hosted ? item.download_url! : fromRepo ? itemSourceUrl(item) : downloadUrl(item.slug),
    download: hosted ? `${item.slug}.zip` : undefined,
    target: fromRepo ? '_blank' : undefined,
    rel: fromRepo ? 'noreferrer' : undefined,
  }
  const downloadLabel = fromRepo ? 'Get it on GitHub' : 'Download .zip'
  const logDownload = () => trackEvent('download', { skill_slug: item.slug, ai_slug: tab })
  /** After the scripts warning: start the same download the button would have. */
  const startDownload = () => {
    const a = document.createElement('a')
    a.href = download.href
    if (download.download) a.download = download.download
    if (download.target) {
      a.target = download.target
      a.rel = download.rel ?? ''
    }
    document.body.appendChild(a)
    a.click()
    a.remove()
    logDownload()
    setConfirmDownload(false)
  }

  return (
    <aside
      aria-label="Install"
      style={{ '--delay': '120ms' } as React.CSSProperties}
      className="flex min-w-0 animate-fade-up flex-col gap-5 self-start rounded-xl border border-line bg-surface p-lg [grid-area:panel] lg:sticky lg:top-lg"
    >
      <div className="flex flex-wrap gap-1.5">
        {isNew(item) && <Badge type="new">New</Badge>}
        {isPlugin && <Badge type="plugin">Plugin</Badge>}
        {community && <Badge type="neutral">Community</Badge>}
        <Badge type="neutral">{categoryName}</Badge>
      </div>
      <h1 className="type-h2 text-primary">{item.title}</h1>
      <p className="type-body text-secondary">{item.short_description}</p>
      {community && <Credit item={item} />}
      {(item.downloads >= MIN_PUBLIC_COUNT || item.views >= MIN_PUBLIC_COUNT) && (
        <div className="flex flex-wrap gap-md">
          {item.downloads >= MIN_PUBLIC_COUNT && (
            <Stat icon={<Download aria-hidden strokeWidth={2} />}>
              {fullNumber(item.downloads)} {isPlugin ? 'installs' : 'downloads'}
            </Stat>
          )}
          {item.views >= MIN_PUBLIC_COUNT && <Stat icon={<Eye aria-hidden strokeWidth={2} />}>{fullNumber(item.views)} views</Stat>}
        </div>
      )}
      <div className="flex flex-col gap-xs">
        <p className="type-caption text-muted">Works with</p>
        <div className="flex flex-wrap gap-1.5">
          {isPlugin ? <Badge type="neutral">Claude Code</Badge> : worksWith.map((a) => <Badge key={a.slug} type="neutral">{a.name}</Badge>)}
        </div>
        {isPlugin && <p className="type-caption text-muted">Plugins use each AI's own format. This one is for Claude Code.</p>}
      </div>

      {/* Skills ask before downloading (see the dialog below); plugins have no download, so they warn here. */}
      {item.has_scripts && isPlugin && <Warning>Includes a hook that runs automatically. Review the files before you install.</Warning>}

      {isPlugin ? (
        <div className="flex flex-col gap-2.5">
          <h2 className="type-label text-primary">Install in Claude Code</h2>
          {community && item.install_commands.length > 0 ? (
            item.install_commands.map((cmd, i) => (
              <div key={cmd} className="flex flex-col gap-2.5">
                <p className="type-body-sm text-secondary">
                  {i + 1}. {commandLabel(cmd)}
                </p>
                <CommandBox command={cmd} onCopy={logCopy} wrap />
              </div>
            ))
          ) : (
            <>
              <p className="type-body-sm text-secondary">1. Add the AiSkills marketplace (one time only)</p>
              <CommandBox command={marketplaceCommand} onCopy={logCopy} wrap />
              <p className="type-body-sm text-secondary">2. Install the plugin</p>
              <CommandBox command={pluginInstallCommand(item.slug)} onCopy={logCopy} wrap />
            </>
          )}
          <p className="type-body-sm text-secondary">
            {(community ? item.install_commands.length : 2) + 1}. Restart Claude Code. The skills and /commands are ready.
          </p>
        </div>
      ) : (
        <>
          {item.has_scripts ? (
            <Button
              className="w-full"
              icon={fromRepo ? <ExternalLink aria-hidden strokeWidth={2} /> : <Download aria-hidden strokeWidth={2} />}
              onClick={() => setConfirmDownload(true)}
            >
              {downloadLabel}
            </Button>
          ) : (
            <Button
              href={download.href}
              download={download.download}
              target={download.target}
              rel={download.rel}
              className="w-full"
              icon={fromRepo ? <ExternalLink aria-hidden strokeWidth={2} /> : <Download aria-hidden strokeWidth={2} />}
              onClick={logDownload}
            >
              {downloadLabel}
            </Button>
          )}
          <Modal
            open={confirmDownload}
            tone="warning"
            destructive={false}
            icon={<AlertTriangle aria-hidden className="size-5" strokeWidth={2} />}
            title="This skill includes scripts"
            body={
              <>
                Scripts are code that can run on your computer. Open the folder and read the files before you use them, and only run scripts you
                understand.
              </>
            }
            extra={
              (!hosted || item.repo) && (
                <a href={itemSourceUrl(item)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 type-label text-accent-fg hover:underline">
                  Review the files
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              )
            }
            confirmLabel={fromRepo ? 'Open on GitHub' : 'Download .zip'}
            onConfirm={startDownload}
            onClose={() => setConfirmDownload(false)}
          />
          {(!hosted || item.repo) && (
            <>
              <div className="flex items-center gap-sm" role="separator" aria-label="or install from the terminal">
                <span className="h-px flex-1 bg-line-strong" />
                <span className="type-caption text-muted">or install from the terminal</span>
                <span className="h-px flex-1 bg-line-strong" />
              </div>
              <CommandBox command={itemSkillCommand(item)} onCopy={logCopy} />
            </>
          )}
          {worksWith.length > 0 && (
            <div className="flex flex-col gap-sm">
              <h2 className="type-label text-primary">Manual install</h2>
              <InstallTabs label="Manual install steps for" tabs={worksWith.map((a) => ({ value: a.slug, label: a.name }))} value={tab} onChange={setTab} idBase="manual" size="compact" className="self-start bg-page" />
              <ol id="manual-panel" role="tabpanel" aria-labelledby={`manual-tab-${tab}`} className="flex flex-col gap-2.5">
                {parseSteps(tabAi?.install_steps ?? '', fromRepo ? folder : item.slug, fromRepo).map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span aria-hidden className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-hover type-caption text-primary">
                      {i + 1}
                    </span>
                    <span className="type-body-sm text-secondary">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}

{(!hosted || item.repo) && (
      <Button
        variant="ghost"
        size="small"
        href={itemSourceUrl(item)}
        target="_blank"
        rel="noreferrer"
        className="self-start"
        icon={<ExternalLink aria-hidden strokeWidth={2} />}
      >
        {community ? `View ${item.author_name ?? 'the author'}'s repo` : 'View source on GitHub'}
      </Button>
      )}
    </aside>
  )
}
