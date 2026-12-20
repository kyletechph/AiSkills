import { ArrowRight, BookOpen, GitFork, House, LayoutGrid, Menu, Search, Star, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { SearchField } from '@/components/ui/SearchField'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { cn } from '@/lib/cn'
import { GITHUB_URL } from '@/lib/constants'

const isPluginPath = (p: string) => p.startsWith('/plugins') || /^\/ai\/[^/]+\/plugins/.test(p)

/** Desktop header (≥ lg) + mobile header with menu (< lg). */
export function NavBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const plugins = isPluginPath(pathname)
  const skills = !plugins && (pathname === '/' || pathname.startsWith('/ai') || pathname.startsWith('/skills') || pathname.startsWith('/search'))

  const link = (to: string, label: string, active: boolean, external = false) =>
    external ? (
      <a href={to} target="_blank" rel="noreferrer" className="type-label text-secondary transition-colors hover:text-primary">
        {label}
      </a>
    ) : (
      <Link to={to} aria-current={active ? 'page' : undefined} className={cn('type-label transition-colors hover:text-primary', active ? 'text-primary' : 'text-secondary')}>
        {label}
      </Link>
    )

  return (
    <>
      <header className="hidden h-[72px] items-center justify-between gap-lg px-xl lg:flex">
        <nav aria-label="Main" className="flex items-center gap-5">
          <Logo />
          <span aria-hidden className="type-body-lg text-muted">
            /
          </span>
          {link('/ai', 'Skills', skills)}
          {link('/ai/claude/plugins', 'Plugins', plugins)}
          {link('/install', 'Install guide', pathname === '/install')}
          {link(`${GITHUB_URL}#readme`, 'About', false, true)}
        </nav>
        <div className="flex items-center gap-2.5">
          <SearchField size="compact" className="w-60" onSubmit={(q) => navigate(`/search?q=${encodeURIComponent(q)}`)} />
          <ThemeToggle />
          <Button variant="secondary" size="small" href={GITHUB_URL} target="_blank" rel="noreferrer" icon={<Star aria-hidden strokeWidth={2} />}>
            GitHub
          </Button>
          <Button size="small" to="/ai" icon={<ArrowRight aria-hidden strokeWidth={2} />}>
            Browse skills
          </Button>
        </div>
      </header>
      <MobileNav />
    </>
  )
}

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      menuButton.current?.focus()
    }
  }, [open])

  const items = [
    { to: '/', label: 'Home', Icon: House },
    { to: '/ai', label: 'Browse skills', Icon: LayoutGrid },
    { to: '/install', label: 'Install guide', Icon: BookOpen },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-line bg-page px-md lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link to="/search" aria-label="Search" className="flex size-10 items-center justify-center rounded-[10px] text-primary hover:bg-hover">
            <Search aria-hidden className="size-5" strokeWidth={2} />
          </Link>
          <button
            ref={menuButton}
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
            className="flex size-10 items-center justify-center rounded-[10px] text-primary hover:bg-hover"
          >
            <Menu aria-hidden className="size-5" strokeWidth={2} />
          </button>
        </div>
      </header>
      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-page px-md lg:hidden">
          <div className="flex h-[60px] items-center justify-between">
            <Logo />
            <button
              ref={closeButton}
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="flex size-10 items-center justify-center rounded-[10px] bg-elevated text-primary"
            >
              <X aria-hidden className="size-5" strokeWidth={2} />
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-md flex flex-col">
            {items.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} end className="flex items-center gap-md border-b border-line py-md type-h3 text-primary">
                <Icon aria-hidden className="size-5 text-secondary" strokeWidth={2} />
                {label}
              </NavLink>
            ))}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="flex items-center gap-md border-b border-line py-md type-h3 text-primary">
              <GitFork aria-hidden className="size-5 text-secondary" strokeWidth={2} />
              GitHub
            </a>
          </nav>
          <Button to="/ai" className="mt-lg w-full" icon={<ArrowRight aria-hidden strokeWidth={2} />}>
            Browse skills
          </Button>
        </div>
      )}
    </>
  )
}
