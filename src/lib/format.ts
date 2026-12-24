/** 1204 -> "1.2k", 860 -> "860" */
export function compactNumber(n: number): string {
  if (n >= 1000) {
    const k = n / 1000
    return `${k >= 10 ? Math.round(k) : Math.round(k * 10) / 10}k`
  }
  return String(n)
}

/** Public pages only show a count once it reaches this; small numbers are hidden (admin shows all). */
export const MIN_PUBLIC_COUNT = 10

/** 24812 -> "24,812" */
export function fullNumber(n: number): string {
  return n.toLocaleString('en-US')
}

export function pluralize(n: number, word: string, plural = `${word}s`): string {
  return `${n} ${n === 1 ? word : plural}`
}
