import { useLayoutEffect } from 'react'
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  useLocation,
  useNavigate,
  type LinkProps,
  type NavLinkProps,
  type To,
} from 'react-router-dom'

// Navigation with a sense of direction. Going deeper slides the new screen in
// from the right, going back slides it away, and moving sideways between tabs
// lifts the new one into place. Where the browser supports view transitions the
// old and new screens move as one, and shared pieces travel between them.
// Everywhere else the new screen simply arrives with a short rise.

export type Dir = 'forward' | 'back' | 'tab' | 'none'

type VTDocument = Document & { startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> } }

let active = false
let committed: (() => void) | null = null

/** True while a view transition is carrying the screens, so pages skip their own entrance. */
export const isTransitioning = () => active

const depth = (path: string) => path.split('/').filter(Boolean).length

export function dirFor(from: string, to: string): Dir {
  const a = from.split('?')[0]
  const b = to.split('?')[0]
  if (a === b) return 'none'
  if (b !== '/' && a.startsWith(b + '/')) return 'back'
  if (a !== '/' && b.startsWith(a + '/')) return 'forward'
  const da = depth(a)
  const db = depth(b)
  if (db > da && db > 1) return 'forward'
  if (db < da && da > 1) return 'back'
  return 'tab'
}

export function runTransition(dir: Dir, update: () => void) {
  const doc = document as VTDocument
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (dir === 'none' || !doc.startViewTransition || reduce || active) {
    update()
    return
  }
  active = true
  document.documentElement.dataset.nav = dir
  const done = () => {
    active = false
    delete document.documentElement.dataset.nav
  }
  try {
    const t = doc.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 400)
          committed = () => {
            window.clearTimeout(timer)
            resolve()
          }
          update()
        }),
    )
    t.finished.then(done, done)
  } catch {
    done()
    update()
  }
}

/** Mounted once. Tells a waiting transition that the new route is on screen. */
export function RouteCommit() {
  const loc = useLocation()
  useLayoutEffect(() => {
    committed?.()
    committed = null
  }, [loc])
  return null
}

const pathOf = (to: To) => (typeof to === 'string' ? to : (to.pathname ?? ''))

const plainClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

export function Link({ dir, onClick, to, replace, state, ...rest }: LinkProps & { dir?: Dir }) {
  const navigate = useNavigate()
  const loc = useLocation()
  return (
    <RouterLink
      to={to}
      replace={replace}
      state={state}
      {...rest}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || !plainClick(e) || rest.target) return
        e.preventDefault()
        runTransition(dir ?? dirFor(loc.pathname, pathOf(to)), () => navigate(to, { replace, state }))
      }}
    />
  )
}

export function NavLink({ dir, onClick, to, replace, ...rest }: NavLinkProps & { dir?: Dir }) {
  const navigate = useNavigate()
  const loc = useLocation()
  return (
    <RouterNavLink
      to={to}
      replace={replace}
      {...rest}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || !plainClick(e)) return
        e.preventDefault()
        runTransition(dir ?? dirFor(loc.pathname, pathOf(to)), () => navigate(to, { replace }))
      }}
    />
  )
}

/** navigate() with the same sense of direction. Pass -1 to go back. */
export function useGo() {
  const navigate = useNavigate()
  const loc = useLocation()
  return (to: To | number, opts: { dir?: Dir; replace?: boolean } = {}) => {
    if (typeof to === 'number') {
      runTransition(opts.dir ?? 'back', () => navigate(to))
      return
    }
    runTransition(opts.dir ?? dirFor(loc.pathname, pathOf(to)), () => navigate(to, { replace: opts.replace }))
  }
}
