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

const SITE = 'https://skill-check.online'
const DEFAULT_DESCRIPTION = 'Free AI skills for Claude, ChatGPT, Copilot, Cursor and 13 more AIs. Design, code, writing and animation skills you can install in one line.'

/** Finds or creates <meta name|property=…> / <link rel=…> in <head> and sets its value. */
function setHead(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}
/**
 * Sets the page title, plus its description, canonical link and share tags,
 * so search results and shared links show text for this page.
 */
export function useTitle(title: string | undefined, description?: string) {
  useEffect(() => {
    if (!title) return
    const full = `${title} · AiSkills`
    const desc = (description || DEFAULT_DESCRIPTION).replace(/\s+/g, ' ').trim().slice(0, 160)
    const url = SITE + window.location.pathname
    document.title = full
    for (const [key, id, value] of [
      ['name', 'description', desc],
      ['property', 'og:title', full],
      ['property', 'og:description', desc],
      ['property', 'og:url', url],
      ['name', 'twitter:title', full],
      ['name', 'twitter:description', desc],
    ] as const) {
      setHead(`meta[${key}="${id}"]`, () => {
        const m = document.createElement('meta')
        m.setAttribute(key, id)
        return m
      }, 'content', value)
    }
    setHead('link[rel="canonical"]', () => {
      const l = document.createElement('link')
      l.rel = 'canonical'
      return l
    }, 'href', url)
  }, [title, description])
}
