import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react'

type RevealProps = {
  children: ReactNode
  as?: ElementType
  /** ms before this element animates in (use for staggering lists). */
  delay?: number
  className?: string
}

/** Fades and lifts its content in the first time it scrolls into view. */
export function Reveal({ children, as: Tag = 'div', delay = 0, className }: RevealProps) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      // Huge top margin: anything already scrolled past counts as seen, so fast jumps never leave content hidden.
      { rootMargin: '100000px 0px -8% 0px', threshold: 0.01 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag ref={ref} data-reveal="" data-visible={visible} className={className} style={{ '--delay': `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  )
}

/** Stagger delay for the i-th item, capped so long lists don't lag. */
export const stagger = (i: number, step = 70, max = 420) => Math.min(i * step, max)
