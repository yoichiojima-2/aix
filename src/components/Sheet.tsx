import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cx } from './ui'

// One sheet for the whole product. On a phone it rises from the bottom and can
// be flicked away; on a desk it is a side drawer or a centred panel. Closing is
// animated, so a sheet never just vanishes.

const CloseCtx = createContext<() => void>(() => {})

/** Inside a sheet: close it with its animation. */
export const useSheetClose = () => useContext(CloseCtx)

export function Sheet({
  onClose,
  label,
  kind = 'drawer',
  stage = false,
  children,
}: {
  onClose: () => void
  label: string
  /** How it sits on a wide screen. On a phone every sheet rises from the bottom. */
  kind?: 'drawer' | 'modal'
  /** Dark, art-forward surface whatever the theme. */
  stage?: boolean
  children: ReactNode
}) {
  const [closing, setClosing] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; dy: number } | null>(null)

  const gone = useRef(false)

  const close = useCallback(() => {
    if (gone.current) return
    gone.current = true
    setClosing(true)
    window.setTimeout(onClose, 230)
  }, [onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  // When the sheet goes, hand the keyboard back to the page underneath.
  useEffect(() => () => document.querySelector<HTMLElement>('main')?.focus?.({ preventScroll: true }), [])

  // Flick the grabber down to dismiss, the way sheets behave on a phone.
  const onTouchStart = (e: React.TouchEvent) => {
    drag.current = { y: e.touches[0].clientY, dy: 0 }
  }
  const onTouchMove = (e: React.TouchEvent) => {
    if (!drag.current || !panel.current) return
    const dy = Math.max(0, e.touches[0].clientY - drag.current.y)
    drag.current.dy = dy
    panel.current.style.transform = `translateY(${dy}px)`
    panel.current.style.transition = 'none'
  }
  const onTouchEnd = () => {
    if (!drag.current || !panel.current) return
    const { dy } = drag.current
    drag.current = null
    if (dy > 96 && !gone.current) {
      gone.current = true
      panel.current.style.transition = 'transform 0.22s ease-in'
      panel.current.style.transform = 'translateY(100%)'
      window.setTimeout(onClose, 200)
      setClosing(true)
      return
    }
    panel.current.style.transition = 'transform 0.3s var(--ease-out)'
    panel.current.style.transform = ''
  }

  // Rendered at the top of the document: a sheet opened from inside an animated
  // page must still be pinned to the screen, not to the page.
  return createPortal(
    <div
      className={cx('fixed inset-0 z-50 flex items-end justify-center', kind === 'drawer' ? 'lg:items-stretch lg:justify-end' : 'lg:items-center lg:p-8')}
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div className="scrim absolute inset-0 bg-scrim" data-closing={closing} onClick={close} />
      <div
        ref={panel}
        data-kind={kind}
        data-closing={closing}
        className={cx(
          'sheet-panel relative flex max-h-[93dvh] w-full flex-col overflow-hidden rounded-t-[30px] border-t border-line shadow-pop',
          stage ? 'stage' : 'bg-surface',
          kind === 'drawer'
            ? 'lg:h-full lg:max-h-none lg:w-[580px] lg:rounded-none lg:rounded-l-[30px] lg:border-t-0 lg:border-l'
            : 'lg:max-h-[88dvh] lg:w-[680px] lg:rounded-[30px] lg:border',
        )}
      >
        <div className="shrink-0 cursor-grab touch-none pt-2.5 pb-1 lg:hidden" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} aria-hidden>
          <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" />
        </div>
        <CloseCtx.Provider value={close}>{children}</CloseCtx.Provider>
      </div>
    </div>,
    document.body,
  )
}

export function SheetHeader({ children, eyebrow }: { children?: ReactNode; eyebrow?: ReactNode }) {
  const close = useSheetClose()
  return (
    <div className="flex shrink-0 items-start gap-3 px-5 pt-2 pb-3 lg:px-7 lg:pt-6">
      <div className="min-w-0 flex-1">
        {eyebrow && <div className="eyebrow mb-1.5 flex flex-wrap items-center gap-1.5">{eyebrow}</div>}
        {children}
      </div>
      <button className="icon-btn -mr-2 bg-surface-2" onClick={close} aria-label="Close">
        <X size={18} />
      </button>
    </div>
  )
}

export function SheetBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 lg:px-7', className)}>{children}</div>
}

export function SheetFooter({ children }: { children: ReactNode }) {
  return (
    <div className="shrink-0 border-t border-line px-5 pt-3 lg:px-7" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      {children}
    </div>
  )
}
