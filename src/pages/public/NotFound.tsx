import { ArrowRight, Home } from 'lucide-react'
import { useTitle } from '@/components/PublicLayout'
import { Button } from '@/components/ui/Button'

export default function NotFound() {
  useTitle('Page not found')
  return (
    <div
      className="flex min-h-[calc(100dvh-140px)] flex-col items-center justify-center gap-md px-md py-3xl text-center"
      style={{
        backgroundImage:
          'radial-gradient(50% 45% at 50% 45%, rgb(139 92 246 / calc(0.22 * var(--glow-strength))) 0%, rgb(69 46 123 / calc(0.1 * var(--glow-strength))) 50%, transparent 100%)',
      }}
    >
      <p
        aria-hidden
        className="bg-clip-text text-[120px] font-semibold leading-none tracking-[-0.04em] text-transparent md:text-[176px]"
        style={{ backgroundImage: 'linear-gradient(90deg, #c4b5fd 0%, #ff9ffc 100%)' }}
      >
        404
      </p>
      <h1 className="type-h2 text-primary">This page wandered off</h1>
      <p className="max-w-[560px] type-body text-secondary">The link might be old, or the skill was removed. Try searching instead.</p>
      <div className="flex flex-wrap justify-center gap-sm pt-xs">
        <Button to="/" variant="secondary" size="small" icon={<Home />}>
          Go home
        </Button>
        <Button to="/ai" size="small" icon={<ArrowRight />}>
          Browse skills
        </Button>
      </div>
    </div>
  )
}
