const KEY = 'aiskills-ai'

/** Last AI the visitor browsed, so category links land on the right page. */
export function getPreferredAi(): string {
  try {
    return localStorage.getItem(KEY) || 'claude'
  } catch {
    return 'claude'
  }
}

export function setPreferredAi(slug: string) {
  try {
    localStorage.setItem(KEY, slug)
  } catch {
    /* ignore */
  }
}
