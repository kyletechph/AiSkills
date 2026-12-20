import { Box, ChartLine, ExternalLink, LayoutGrid, LogOut, Plus, Users, type LucideIcon } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { LogoMark } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/cn'

const nav: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/admin', label: 'Overview', icon: ChartLine, end: true },
  { to: '/admin/skills', label: 'Skills', icon: Box },
  { to: '/admin/ais', label: 'AIs', icon: Users },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid },
]

const itemClasses = 'flex w-full items-center gap-2.5 rounded-md border px-sm py-xs type-label transition-colors [&_svg]:size-4 [&_svg]:shrink-0'

/** Admin navigation. 248px column on desktop; rendered inside a drawer on small screens. */
export function AdminSidebar({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const { email, signOut } = useAuth()
  const navigate = useNavigate()
  const name = email ? email.split('@')[0].replace(/^./, (c) => c.toUpperCase()) : 'Admin'

  return (
    <div className={cn('flex h-full flex-col gap-lg bg-surface p-md', className)}>
      <div className="flex items-center gap-2.5 px-2xs">
        <LogoMark />
        <span className="type-title text-primary">AiSkills</span>
        <Badge type="neutral">Admin</Badge>
      </div>

      <nav aria-label="Admin" className="flex flex-col gap-0.5">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(itemClasses, isActive ? 'border-line-strong bg-hover text-primary' : 'border-transparent text-secondary hover:bg-hover/60 hover:text-primary')
            }
          >
            <Icon aria-hidden strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </nav>

      <Button to="/admin/skills/new" variant="secondary" size="small" icon={<Plus />} onClick={onNavigate} className="w-full">
        New skill
      </Button>

      <div className="mt-auto flex flex-col gap-0.5">
        <a href="/" target="_blank" rel="noreferrer" className={cn(itemClasses, 'border-transparent text-secondary hover:bg-hover/60 hover:text-primary')}>
          <ExternalLink aria-hidden strokeWidth={2} />
          View live site
        </a>
        <button
          type="button"
          onClick={async () => {
            await signOut()
            navigate('/admin/login', { replace: true })
          }}
          className={cn(itemClasses, 'border-transparent text-secondary hover:bg-hover/60 hover:text-primary')}
        >
          <LogOut aria-hidden strokeWidth={2} />
          Log out
        </button>
        <div className="flex items-center justify-between px-sm py-xs">
          <span className="type-label text-secondary">Theme</span>
          <ThemeToggle />
        </div>
        <div className="flex items-center gap-2.5 px-sm pt-sm">
          <span aria-hidden className="size-8 rounded-full" style={{ backgroundImage: 'linear-gradient(135deg, #8b5cf6, #ff9ffc)' }} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate type-label text-primary">{name}</span>
            <span className="type-caption text-muted">Site owner</span>
          </span>
        </div>
      </div>
    </div>
  )
}
