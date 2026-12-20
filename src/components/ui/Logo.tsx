import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-sm', className)}
      style={{ backgroundImage: 'linear-gradient(135deg, #8b5cf6 25%, #ff9ffc 75%)' }}
    >
      <Sparkles className="size-4 text-white" strokeWidth={2} />
    </span>
  )
}

export function Logo({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('flex shrink-0 items-center gap-2.5 rounded-sm', className)} aria-label="AiSkills home">
      <LogoMark />
      <span className="type-title text-primary">AiSkills</span>
    </Link>
  )
}
