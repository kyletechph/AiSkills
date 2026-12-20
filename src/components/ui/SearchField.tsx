import { forwardRef, useEffect, useImperativeHandle, useRef, type FormEvent, type InputHTMLAttributes } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'

type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'size' | 'onSubmit'> & {
  /** Show the "/" hint and focus this field when "/" is pressed anywhere. */
  shortcut?: boolean
  onSubmit?: (value: string) => void
  size?: 'default' | 'compact'
  className?: string
  label?: string
}

function isTypingTarget(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

/** Search input. Height 44 (40 in the nav). */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { shortcut = true, onSubmit, size = 'default', className, label = 'Search', placeholder = 'Search skills', ...inputProps },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

  useEffect(() => {
    if (!shortcut) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTypingTarget(e.target)) {
        const el = inputRef.current
        if (!el || el.offsetParent === null) return // hidden (e.g. other breakpoint)
        e.preventDefault()
        el.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit?.(inputRef.current?.value ?? '')
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        'group flex items-center gap-xs rounded-md border border-line bg-surface px-md transition-colors focus-within:border-line-strong',
        size === 'compact' ? 'h-10' : 'h-11',
        className,
      )}
    >
      <Search aria-hidden className="size-[18px] shrink-0 text-muted" strokeWidth={2} />
      <input
        ref={inputRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent type-body text-primary placeholder:text-muted outline-none [&::-webkit-search-cancel-button]:hidden"
        {...inputProps}
      />
      {shortcut && (
        <kbd aria-hidden className="rounded-sm bg-hover px-1.5 py-0.5 font-sans type-caption text-muted group-focus-within:hidden">
          /
        </kbd>
      )}
    </form>
  )
})
