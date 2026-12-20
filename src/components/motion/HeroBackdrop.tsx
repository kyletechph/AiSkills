/** Decorative animated backdrop for the hero: drifting glows, a faint grid and rising sparks. */
const particles = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 53) % 100,
  bottom: (i * 29) % 40,
  size: 2 + (i % 3),
  duration: 7 + (i % 5) * 1.6,
  delay: -((i * 1.3) % 9),
  pink: i % 3 === 0,
}))

export function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* drifting glows */}
      <div
        className="hero-blob absolute left-1/2 top-[-18%] h-[420px] w-[620px] -translate-x-1/2 rounded-full blur-[90px]"
        style={{
          background: 'rgb(139 92 246 / calc(0.45 * var(--glow-strength)))',
          animation: 'drift-a 16s ease-in-out infinite',
        }}
      />
      <div
        className="hero-blob absolute left-[58%] top-[2%] h-[300px] w-[380px] rounded-full blur-[100px]"
        style={{
          background: 'rgb(255 159 252 / calc(0.22 * var(--glow-strength)))',
          animation: 'drift-b 19s ease-in-out infinite',
        }}
      />
      {/* faint grid that fades out from the center */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-border-default) 1px, transparent 1px), linear-gradient(90deg, var(--color-border-default) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 60% 55% at 50% 30%, black 0%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 55% at 50% 30%, black 0%, transparent 75%)',
        }}
      />
      {/* rising sparks */}
      {particles.map((p, i) => (
        <span
          key={i}
          className="hero-particle absolute rounded-full"
          style={{
            left: `${p.left}%`,
            bottom: `${p.bottom}%`,
            width: p.size,
            height: p.size,
            background: p.pink ? '#ff9ffc' : 'var(--color-text-accent)',
            boxShadow: `0 0 ${p.size * 4}px ${p.pink ? '#ff9ffc' : '#8b5cf6'}`,
            animation: `rise ${p.duration}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}
