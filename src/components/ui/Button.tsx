import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export type ButtonStyle = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'large' | 'small'

const styleClasses: Record<ButtonStyle, string> = {
  primary: 'bg-inverse text-on-inverse hover:opacity-90',
  secondary: 'bg-elevated border border-line-strong text-primary hover:bg-hover',
  ghost: 'text-secondary hover:text-primary hover:bg-hover',
  danger: 'bg-danger text-on-inverse hover:opacity-90',
}

const sizeClasses: Record<ButtonSize, string> = {
  large: 'px-lg py-sm [&_svg]:size-[18px]',
  small: 'px-md py-xs [&_svg]:size-4',
}

type CommonProps = {
  variant?: ButtonStyle
  size?: ButtonSize
  /** Icon rendered after the label (Figma places icons on the right). */
  icon?: ReactNode
  /** Icon rendered before the label. */
  iconLeft?: ReactNode
  className?: string
  children: ReactNode
}

type AsButton = CommonProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { to?: never; href?: never }
type AsLink = CommonProps & { to: string; href?: never; onClick?: () => void; 'aria-label'?: string }
type AsAnchor = CommonProps & { href: string; to?: never; onClick?: () => void; download?: boolean | string; target?: string; rel?: string; 'aria-label'?: string }

export type ButtonProps = AsButton | AsLink | AsAnchor

export function buttonClasses(variant: ButtonStyle = 'primary', size: ButtonSize = 'large', className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-xs rounded-full type-label whitespace-nowrap transition-colors',
    'disabled:pointer-events-none disabled:opacity-50',
    styleClasses[variant],
    sizeClasses[size],
    className,
  )
}

/** Pill button. Primary = white CTA, Secondary = dark with border, Ghost = text only, Danger = destructive. */
export function Button(props: ButtonProps) {
  const { variant = 'primary', size = 'large', icon, iconLeft, className, children } = props
  const classes = buttonClasses(variant, size, className)
  const content = (
    <>
      {iconLeft}
      {children}
      {icon}
    </>
  )

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} className={classes} onClick={props.onClick} aria-label={props['aria-label']}>
        {content}
      </Link>
    )
  }
  if ('href' in props && props.href !== undefined) {
    const { href, onClick, download, target, rel } = props
    return (
      <a href={href} className={classes} onClick={onClick} download={download} target={target} rel={rel} aria-label={props['aria-label']}>
        {content}
      </a>
    )
  }
  const { variant: _v, size: _s, icon: _i, iconLeft: _il, className: _c, children: _ch, type = 'button', ...rest } = props as AsButton
  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  )
}
