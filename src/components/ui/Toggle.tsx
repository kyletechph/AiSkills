import { cn } from '@/lib/cn'

type ToggleProps = { checked: boolean; onChange: (checked: boolean) => void; label: string; className?: string; disabled?: boolean }

/** 40×24 switch. On = violet track. */
export function Toggle({ checked, onChange, label, className, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50',
        checked ? 'border-transparent bg-accent' : 'border-line-strong bg-hover',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute size-[18px] rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[19px]' : 'translate-x-[2px]',
        )}
      />
    </button>
  )
}
