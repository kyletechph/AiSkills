import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type FieldShellProps = { label: string; hint?: ReactNode; error?: string; id: string; children: ReactNode; className?: string; trailing?: ReactNode }

function FieldShell({ label, hint, error, id, children, className }: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-xs', className)}>
      <label htmlFor={id} className="type-label text-secondary">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="type-body-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="type-body-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const fieldBoxClasses =
  'w-full rounded-md border border-line bg-surface px-md py-sm type-body text-primary placeholder:text-muted outline-none transition-colors focus:border-line-accent aria-[invalid=true]:border-danger'

type InputFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & {
  label: string
  hint?: ReactNode
  error?: string
  className?: string
  inputClassName?: string
  trailing?: ReactNode
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(function InputField(
  { label, hint, error, className, inputClassName, trailing, id: idProp, ...rest },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className}>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? `${id}-msg` : undefined}
          className={cn(fieldBoxClasses, trailing ? 'pr-11' : undefined, inputClassName)}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-sm flex items-center">{trailing}</div>}
      </div>
    </FieldShell>
  )
})

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> & {
  label: string
  hint?: ReactNode
  error?: string
  className?: string
}

export function TextAreaField({ label, hint, error, className, id: idProp, rows = 4, ...rest }: TextAreaFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-msg` : undefined}
        className={cn(fieldBoxClasses, 'resize-y')}
        {...rest}
      />
    </FieldShell>
  )
}
