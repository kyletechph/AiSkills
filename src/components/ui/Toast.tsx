import { AlertTriangle, Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ToastType = 'success' | 'error'

export function Toast({ message, type = 'success', className }: { message: string; type?: ToastType; className?: string }) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto flex items-center gap-2.5 rounded-md border border-line-strong bg-elevated py-sm pl-3.5 pr-[18px] shadow-card',
        'animate-[toast-in_180ms_ease-out]',
        className,
      )}
    >
      {type === 'error' ? (
        <AlertTriangle aria-hidden className="size-[18px] shrink-0 text-danger" strokeWidth={2} />
      ) : (
        <Check aria-hidden className="size-[18px] shrink-0 text-success" strokeWidth={2} />
      )}
      <p className="type-label text-primary">{message}</p>
    </div>
  )
}
