import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { GITHUB_URL } from '@/lib/constants'

const columns: { title: string; links: { label: string; to?: string; href?: string }[] }[] = [
  {
    title: 'Explore',
    links: [
      { label: 'Skills', to: '/ai' },
      { label: 'Plugins', to: '/ai/claude/plugins' },
      { label: 'Search', to: '/search' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Install guide', to: '/install' },
      { label: 'Credits', to: '/credits' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'GitHub', href: GITHUB_URL },
      { label: 'Suggest a skill', href: `${GITHUB_URL}/issues/new` },
    ],
  },
]

const linkClass = 'inline-flex items-center gap-1 type-body-sm text-secondary transition-colors hover:text-primary'

export function Footer() {
  return (
    <footer className="border-t border-line bg-page">
      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-2 gap-x-lg gap-y-xl px-md py-2xl sm:grid-cols-[1.6fr_repeat(3,1fr)] md:px-xl">
        <div className="col-span-2 flex flex-col gap-sm sm:col-span-1">
          <Logo />
          <p className="max-w-[300px] type-body-sm text-muted">
            Free AI skills and plugins for Claude, ChatGPT, Copilot, Cursor and more. Download one or install it in one line.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-sm">
            <h2 className="type-caption uppercase tracking-wide text-muted">{col.title}</h2>
            <ul className="flex flex-col gap-xs">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.to ? (
                    <Link to={l.to} className={linkClass}>
                      {l.label}
                    </Link>
                  ) : (
                    <a href={l.href} target="_blank" rel="noreferrer" className={linkClass}>
                      {l.label}
                      <ArrowUpRight aria-hidden className="size-3.5" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center justify-between gap-xs px-md py-md text-center type-caption text-muted sm:flex-row sm:text-left md:px-xl">
          <p>© {new Date().getFullYear()} AiSkills. Free and open.</p>
          <p>Made by kyletechph</p>
        </div>
      </div>
    </footer>
  )
}
