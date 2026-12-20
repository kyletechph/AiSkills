import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useTheme, type Theme } from '@/lib/theme'

/** Light/dark switch. Active side highlighted; choice saved in localStorage. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const option = (value: Theme, label: string, Icon: typeof Sun) => (
    <button
      type="button"
      aria-pressed={theme === value}
      aria-label={label}
      onClick={() => setTheme(value)}
      className={cn(
        'flex size-[30px] items-center justify-center rounded-full border transition-colors',
        theme === value ? 'border-line-strong bg-hover text-primary' : 'border-transparent text-secondary hover:text-primary',
      )}
    >
      <Icon aria-hidden className="size-4" strokeWidth={2} />
    </button>
  )
  return (
    <div role="group" aria-label="Theme" className={cn('flex shrink-0 gap-0.5 rounded-full border border-line bg-surface p-[3px]', className)}>
      {option('light', 'Light theme', Sun)}
      {option('dark', 'Dark theme', Moon)}
    </div>
  )
}
