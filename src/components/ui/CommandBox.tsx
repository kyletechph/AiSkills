import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Terminal } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useToast } from '@/lib/toast'

type CommandBoxProps = {
  command: string
  className?: string
  /** Called after a successful copy (used to log a copy_command event). */
  onCopy?: () => void
  size?: 'default' | 'compact'
  /** Let long commands wrap instead of truncating (plugin install steps). */
  wrap?: boolean
  /** Text to show instead of `command` (e.g. a typewriter animation). Copy still uses `command`. */
  displayText?: string
  /** Show a blinking caret after the text. */
  caret?: boolean
}

/** Copyable terminal command. Copy → "Copied" state + toast. */
export function CommandBox({ command, className, onCopy, size = 'default', wrap = false, displayText, caret = false }: CommandBoxProps) {
  const [copied, setCopied] = useState(false)
  const toast = useToast()
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      toast('Command copied to clipboard')
      onCopy?.()
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast("Couldn't copy. Select the text and copy it manually.", 'error')
    }
  }

  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-sm rounded-md border border-line-strong bg-page px-md',
        wrap ? 'min-h-[52px] py-sm' : size === 'compact' ? 'h-11' : 'h-[52px]',
        className,
      )}
    >
      <Terminal aria-hidden className="size-[18px] shrink-0 text-accent-fg" strokeWidth={2} />
      <code className={cn('min-w-0 flex-1 type-mono text-primary', wrap ? 'break-words' : 'truncate')} title={command}>
        {displayText ?? command}
        {caret && <span aria-hidden className="ml-px inline-block h-[1.1em] w-[7px] translate-y-[2px] animate-caret bg-accent-fg" />}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? 'Copied' : `Copy command: ${command}`}
        className={cn(
          'flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1.5 type-caption transition-colors',
          copied ? 'bg-success-bg text-success' : 'bg-hover text-primary hover:bg-line-strong',
        )}
      >
        {copied ? <Check aria-hidden className="size-3.5" strokeWidth={2} /> : <Copy aria-hidden className="size-3.5" strokeWidth={2} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
