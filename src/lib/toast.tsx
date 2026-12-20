import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Toast, type ToastType } from '@/components/ui/Toast'

type ToastState = { id: number; message: string; type: ToastType }
type ToastFn = (message: string, type?: ToastType) => void

const ToastContext = createContext<ToastFn | null>(null)

/** Bottom-center toast that auto-hides after 3s (per Figma). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback<ToastFn>((message, type = 'success') => {
    window.clearTimeout(timer.current)
    setToast({ id: Date.now(), message, type })
    timer.current = window.setTimeout(() => setToast(null), 3000)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-lg z-50 flex justify-center px-md"
      >
        {toast && <Toast key={toast.id} message={toast.message} type={toast.type} />}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastFn {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
