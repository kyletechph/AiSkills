import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LogoMark } from '@/components/ui/Logo'
import { useAuth } from '@/lib/auth'
import { AdminSidebar } from './AdminSidebar'

/** Guard + shell for /admin/*. Unauthenticated visitors go to /admin/login. */
export function AdminLayout() {
  const { email } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const drawerRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = drawerRef.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    document.title = 'Admin · AiSkills'
  }, [location.pathname])

  if (email === undefined) return <div className="min-h-dvh bg-page" aria-busy="true" />
  if (!email) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  return (
    <div className="flex min-h-dvh bg-page">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 self-start border-r border-line lg:block">
        <AdminSidebar />
      </aside>

      <dialog
        ref={drawerRef}
        onClose={() => setOpen(false)}
        aria-label="Admin menu"
        className="m-0 h-dvh max-h-none w-[280px] max-w-[85vw] border-r border-line bg-transparent p-0 backdrop:bg-black/60 lg:hidden"
      >
        <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-sm top-sm z-10 rounded-sm p-xs text-secondary hover:text-primary">
          <X aria-hidden className="size-5" />
        </button>
        <AdminSidebar onNavigate={() => setOpen(false)} />
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-sm border-b border-line bg-page/90 px-md backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open admin menu" className="rounded-sm p-xs text-primary">
            <Menu aria-hidden className="size-5" />
          </button>
          <LogoMark />
          <span className="type-title text-primary">Admin</span>
        </header>
        <main id="main" className="flex-1 px-md py-lg md:px-xl md:py-xl lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Page title row used on every admin screen. */
export function AdminHeader({ title, subtitle, actions, breadcrumb }: { title: string; subtitle?: ReactNode; actions?: ReactNode; breadcrumb?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Admin · AiSkills`
  }, [title])
  return (
    <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-1">
        {breadcrumb}
        <h1 className="type-h2 text-primary">{title}</h1>
        {subtitle && <p className="type-body text-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-sm">{actions}</div>}
    </div>
  )
}

/** Bordered panel used for admin cards. */
export function Panel({ title, children, className, actions }: { title?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`flex flex-col gap-md rounded-xl border border-line bg-surface p-lg ${className ?? ''}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-sm">
          {title && <h2 className="type-title text-primary">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}
