import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from '@/components/Footer'
import { NavBar } from '@/components/NavBar'
import { trackEvent } from '@/lib/api'

export function PublicLayout() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const ai = /^\/ai\/([^/]+)/.exec(pathname)?.[1]
    trackEvent('page_view', { ai_slug: ai })
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-md focus:top-md focus:z-50 focus:rounded-md focus:bg-inverse focus:px-md focus:py-xs focus:text-on-inverse">
        Skip to content
      </a>
      <NavBar />
      <main id="main" className="flex-1">
        <div key={pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}

/** Sets document.title for a page. */
export function useTitle(title: string | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} · AiSkills`
  }, [title])
}
