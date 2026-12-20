import { cn } from '@/lib/cn'

type TagChipProps = { label: string; selected?: boolean; onClick?: () => void; className?: string }

export function TagChip({ label, selected = false, onClick, className }: TagChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2xs rounded-full border px-sm py-2xs type-caption whitespace-nowrap transition-colors',
        selected
          ? 'bg-accent-subtle border-line-accent text-accent-fg'
          : 'bg-elevated border-line text-secondary hover:text-primary hover:border-line-strong',
        className,
      )}
    >
      {label}
    </button>
  )
}
