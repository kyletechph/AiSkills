import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { GITHUB_URL } from '@/lib/constants'

export function Footer() {
  return (
    <footer className="flex flex-col items-center gap-md border-t border-line p-xl text-center sm:flex-row sm:justify-between sm:text-left">
      <Logo />
      <p className="type-body-sm text-muted">Free and open. Made by kyletechph.</p>
      <nav aria-label="Footer" className="flex gap-lg type-body-sm text-secondary">
        <Link to="/ai" className="hover:text-primary">
          Skills
        </Link>
        <Link to="/install" className="hover:text-primary">
          Install guide
        </Link>
        <Link to="/credits" className="hover:text-primary">
          Credits
        </Link>
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="hover:text-primary">
          GitHub
        </a>
      </nav>
    </footer>
  )
}
