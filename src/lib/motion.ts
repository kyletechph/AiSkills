import { useEffect, useState } from 'react'

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** Counts from 0 up to `target` once, easing out. Returns the target straight away with reduced motion. */
export function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!target) return
    if (prefersReducedMotion()) {
      setValue(target)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

/**
 * Types each word in turn, holds it, deletes it, then moves to the next.
 * Returns the visible text. With reduced motion it just shows the first word.
 */
export function useTypewriter(words: string[], { type = 55, erase = 28, hold = 2200 } = {}) {
  const key = words.join('|')
  const [state, setState] = useState({ i: 0, len: 0, deleting: false })

  useEffect(() => {
    if (!words.length || prefersReducedMotion()) return
    const word = words[state.i % words.length]
    let delay = state.deleting ? erase : type
    let next = state
    if (!state.deleting && state.len < word.length) next = { ...state, len: state.len + 1 }
    else if (!state.deleting) {
      delay = hold
      next = { ...state, deleting: true }
    } else if (state.len > 0) next = { ...state, len: state.len - 1 }
    else {
      delay = 300
      next = { i: (state.i + 1) % words.length, len: 0, deleting: false }
    }
    const t = window.setTimeout(() => setState(next), delay)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, key])

  if (!words.length) return { text: '', word: '' }
  const word = words[state.i % words.length]
  if (prefersReducedMotion()) return { text: words[0], word: words[0] }
  return { text: word.slice(0, state.len), word }
}
