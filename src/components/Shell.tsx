import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUp, ChevronRight, Pause, Play, Plus } from 'lucide-react'
import { humanById, me, org } from '../data/mock'
import { useStore } from '../lib/store'
import { agentState } from '../lib/status'
import { Link, NavLink, isTransitioning, useGo } from '../lib/nav'
import { Avatar, Dot, cx } from './ui'
import {
  IconActivity,
  IconAgents,
  IconBoard,
  IconConnections,
  IconData,
  IconDirections,
  IconGoals,
  IconGuardrails,
  IconImprove,
  IconInbox,
  IconMoon,
  IconMore,
  IconSettings,
  IconToday,
  type NavIcon,
} from './icons'
import { Sheet, SheetBody, SheetHeader, useSheetClose } from './Sheet'

interface NavItem {
  to: string
  label: string
  icon: NavIcon
  hint: string
  end?: boolean
}

const primary: NavItem[] = [
  { to: '/', label: 'Today', icon: IconToday, hint: 'What happened and what needs you', end: true },
  { to: '/inbox', label: 'Inbox', icon: IconInbox, hint: 'Decide, answer, know' },
  { to: '/goals', label: 'Goals', icon: IconGoals, hint: 'What the company is making true' },
  { to: '/agents', label: 'Agents', icon: IconAgents, hint: 'Your AI employees' },
]
const secondary: NavItem[] = [
  { to: '/board', label: 'Board', icon: IconBoard, hint: 'Every piece of work, in lanes' },
  { to: '/data', label: 'Data', icon: IconData, hint: 'Zones, bridges and the catalog' },
  { to: '/guardrails', label: 'Guardrails', icon: IconGuardrails, hint: 'The six rules and who sees what' },
  { to: '/activity', label: 'Activity', icon: IconActivity, hint: 'Runs, spend and the audit trail' },
  { to: '/improve', label: 'Improve', icon: IconImprove, hint: 'How aix repairs itself' },
  { to: '/connections', label: 'Connections', icon: IconConnections, hint: 'Slack, Notion, GitHub, Google Cloud' },
]
const tertiary: NavItem[] = [
  { to: '/directions', label: 'UI directions', icon: IconDirections, hint: 'Three ways this could feel' },
  { to: '/settings', label: 'Settings', icon: IconSettings, hint: 'Workspace, people and defaults' },
]

export function Logo({ size = 26 }: { size?: number }) {
  // A lilac square for the agents, and the one warm dot is the person among them.
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden>
        <rect width="28" height="28" rx="9" fill="var(--band-1)" />
        <circle cx="9.5" cy="10.5" r="2.6" fill="var(--band-ink)" />
        <circle cx="18.5" cy="10.5" r="2.6" fill="var(--band-ink)" />
        <circle cx="14" cy="18.5" r="2.6" fill="var(--human-bright)" />
      </svg>
      <span className="text-[21px] leading-none font-semibold tracking-[-0.035em]">aix</span>
    </span>
  )
}

/** The count that may nag: decisions and questions. Notices never do. */
export const useWaiting = () => {
  const s = useStore()
  return s.decisions.filter((d) => d.status === 'open').length + s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask).length
}

function PauseButton({ compact = false }: { compact?: boolean }) {
  const s = useStore()
  return s.herdPaused ? (
    <button
      className="btn btn-primary"
      onClick={() => {
        s.setHerdPaused(false)
        s.toast('Agents resumed where they stopped')
      }}
    >
      <Play size={15} /> Resume{compact ? '' : ' all agents'}
    </button>
  ) : (
    <button
      className="btn"
      title="Stop every agent at once. Work in flight is parked, nothing is lost."
      onClick={() => {
        s.setHerdPaused(true)
        s.toast('Every agent is paused. Nothing is running.', 'bad')
      }}
    >
      <Pause size={15} /> Pause all{compact ? '' : ' agents'}
    </button>
  )
}

/** Who is doing what right now, and the one switch that stops everything. */
function HerdSheet({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const close = useSheetCloseAnd()
  return (
    <Sheet onClose={onClose} label="The herd right now" kind="modal">
      <SheetHeader eyebrow="The herd, right now">
        <h2 className="h-section">
          {s.herdPaused ? 'Everyone is paused' : `${s.agents.filter((a) => agentState(s, a) === 'working').length} of ${s.agents.length} agents are working`}
        </h2>
      </SheetHeader>
      <SheetBody>
        <div className="card-flat">
          {s.agents.map((a) => {
            const state = agentState(s, a)
            const paused = state === 'paused'
            const item = s.work.find((w) => w.key === a.currentWork)
            return (
              <HerdRow key={a.id} to={`/agents/${a.id}`} onGo={close}>
                <Avatar who={{ kind: 'agent', id: a.id }} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{a.name}</span>
                  <span className="muted block truncate text-[13px]">
                    {paused ? 'Paused' : state === 'working' ? (item?.title ?? a.role) : state === 'waiting' ? 'Waiting for a person' : 'Idle, watching for new work'}
                  </span>
                </span>
                <Dot tone={paused ? 'bad' : state === 'working' ? 'ok' : state === 'waiting' ? 'human' : 'idle'} live={state === 'working'} />
              </HerdRow>
            )
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PauseButton />
          <p className="muted min-w-0 flex-1 text-[13px]">Pausing parks work in flight. Nothing is lost, and it resumes from the same step.</p>
        </div>
      </SheetBody>
    </Sheet>
  )
}

/** Close the sheet first, then run something, so the two motions do not fight. */
function useSheetCloseAnd() {
  return (close: () => void, then: () => void) => {
    close()
    window.setTimeout(then, 180)
  }
}

function HerdRow({ to, onGo, children }: { to: string; onGo: (close: () => void, then: () => void) => void; children: ReactNode }) {
  const close = useSheetClose()
  const go = useGo()
  return (
    <button className="row" onClick={() => onGo(close, () => go(to, { dir: 'forward' }))}>
      {children}
    </button>
  )
}

/** Everything that is not on the tab bar, one thumb away. */
function MoreSheet({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const closeAnd = useSheetCloseAnd()
  return (
    <Sheet onClose={onClose} label="More" kind="modal">
      <SheetHeader eyebrow={org.name}>
        <h2 className="h-section">Everything else</h2>
      </SheetHeader>
      <SheetBody>
        <div className="grid grid-cols-2 gap-2.5">
          {[...secondary, ...tertiary].map((n) => (
            <MoreTile key={n.to} item={n} onGo={closeAnd} />
          ))}
        </div>
        <div className="card-flat mt-2.5">
          <button className="row" onClick={s.toggleTheme}>
            <span className="inline-flex size-[30px] items-center justify-center text-ink-2">{s.theme === 'light' ? <IconMoon size={19} /> : <IconToday size={19} />}</span>
            <span className="flex-1 text-[15px] font-semibold">{s.theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
            <span className="muted text-[13px]">{s.theme === 'light' ? 'Light' : 'Dark'}</span>
          </button>
          <MoreRow to={`/people/${me}`} onGo={closeAnd}>
            <Avatar who={{ kind: 'human', id: me }} size={30} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">{humanById(me).name}</span>
              <span className="muted block truncate text-[13px]">{humanById(me).title}</span>
            </span>
            <ChevronRight size={17} className="text-ink-3" />
          </MoreRow>
        </div>
        <div className="mt-5">
          <PauseButton />
        </div>
      </SheetBody>
    </Sheet>
  )
}

function MoreTile({ item, onGo }: { item: NavItem; onGo: (close: () => void, then: () => void) => void }) {
  const close = useSheetClose()
  const go = useGo()
  return (
    <button className="card-flat press lift flex flex-col items-start gap-3 p-4 text-left" onClick={() => onGo(close, () => go(item.to, { dir: 'tab' }))}>
      <span className="inline-flex h-8 w-12 items-center justify-center rounded-full bg-agent-soft text-ink">
        <item.icon size={19} />
      </span>
      <span>
        <span className="block text-[15px] font-semibold">{item.label}</span>
        <span className="muted block text-[12.5px] leading-snug">{item.hint}</span>
      </span>
    </button>
  )
}

function MoreRow({ to, onGo, children }: { to: string; onGo: (close: () => void, then: () => void) => void; children: ReactNode }) {
  const close = useSheetClose()
  const go = useGo()
  return (
    <button className="row" onClick={() => onGo(close, () => go(to, { dir: 'forward' }))}>
      {children}
    </button>
  )
}

function Sidebar({ waiting }: { waiting: number }) {
  const s = useStore()
  const item = (n: NavItem) => (
    <li key={n.to}>
      <NavLink
        to={n.to}
        end={n.end}
        className={({ isActive }) =>
          cx(
            'group flex h-10 items-center gap-3 rounded-full px-4 text-[14px] transition-colors',
            isActive ? 'bg-agent-soft font-semibold text-ink' : 'font-medium text-ink-3 hover:bg-tint hover:text-ink',
          )
        }
      >
        <n.icon size={19} />
        <span className="flex-1">{n.label}</span>
        {n.to === '/inbox' && waiting > 0 && (
          <span className="min-w-[20px] rounded-full bg-human-soft px-1.5 text-center text-[11.5px] leading-[20px] font-semibold text-human">{waiting}</span>
        )}
      </NavLink>
    </li>
  )
  return (
    <nav className="hidden h-full w-[244px] shrink-0 flex-col px-3.5 py-6 lg:flex" aria-label="Main" style={{ viewTransitionName: 'sidebar' }}>
      <Link to="/" className="mb-7 px-3.5">
        <Logo />
      </Link>
      <ul className="flex flex-col gap-0.5">{primary.map(item)}</ul>
      <div className="eyebrow mt-6 mb-1.5 px-4">Workspace</div>
      <ul className="flex flex-col gap-0.5">{secondary.map(item)}</ul>
      <div className="mt-auto flex flex-col gap-0.5">
        <ul className="flex flex-col gap-0.5">{tertiary.map(item)}</ul>
        <button onClick={s.toggleTheme} className="flex h-10 cursor-pointer items-center gap-3 rounded-full px-4 text-[14px] font-medium text-ink-3 transition-colors hover:bg-tint hover:text-ink">
          {s.theme === 'light' ? <IconMoon size={19} /> : <IconToday size={19} />}
          {s.theme === 'light' ? 'Dark mode' : 'Light mode'}
        </button>
        <Link to={`/people/${me}`} className="mt-3 flex items-center gap-3 rounded-[22px] px-3 py-2.5 transition-colors hover:bg-tint">
          <Avatar who={{ kind: 'human', id: me }} size={34} />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold">{humanById(me).name}</span>
            <span className="muted block truncate text-[12.5px]">{org.name}</span>
          </span>
        </Link>
      </div>
    </nav>
  )
}

function TabBar({ waiting, onMore, moreActive, at }: { waiting: number; onMore: () => void; moreActive: boolean; at: string }) {
  const tab = 'relative flex h-[52px] flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] transition-colors'
  const pill = (on: boolean) => cx('navpill inline-flex h-[30px] w-[54px] items-center justify-center rounded-full transition-colors duration-300', on && 'bg-agent-soft')
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-3 lg:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))', viewTransitionName: 'tabbar' }}
    >
      <div className="pointer-events-auto flex w-full max-w-[440px] items-stretch justify-between tabbar rounded-[28px] bg-surface px-1.5 py-1.5">
        {primary.map((n) => {
          const on = (n.end ? at === n.to : at.startsWith(n.to)) && !moreActive
          return (
            <NavLink key={n.to} to={n.to} end={n.end} className={cx(tab, on ? 'font-semibold text-ink' : 'font-medium text-ink-4')}>
              <span className={pill(on)}>
                <n.icon size={20} />
              </span>
              {n.label}
              {n.to === '/inbox' && waiting > 0 && (
                <span className="absolute top-0 right-[14%] min-w-[18px] rounded-full bg-human-bright px-1 text-center text-[11px] leading-[18px] font-semibold text-white ring-2 ring-surface">{waiting}</span>
              )}
            </NavLink>
          )
        })}
        <button onClick={onMore} aria-label="More" className={cx(tab, moreActive ? 'font-semibold text-ink' : 'font-medium text-ink-4')}>
          <span className={pill(moreActive)}>
            <IconMore size={20} />
          </span>
          More
        </button>
      </div>
    </nav>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const s = useStore()
  const location = useLocation()
  const [more, setMore] = useState(false)
  const [herd, setHerd] = useState(false)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const waiting = useWaiting()
  const working = s.agents.filter((a) => agentState(s, a) === 'working').length
  // People belong with agents and finished pages with today, so those tabs stay lit on them.
  const home = (path: string) => (path.startsWith('/people') ? '/agents' : path.startsWith('/outputs') ? '/' : path)
  const at = home(location.pathname)
  const inPrimary = primary.some((n) => (n.end ? at === n.to : at.startsWith(n.to)))

  // A page that arrives inside a view transition is already being animated.
  // Otherwise (first load, browser back) it rises in by itself.
  const enter = useRef('')
  const lastPath = useRef<string | null>(null)
  if (lastPath.current !== location.pathname) {
    lastPath.current = location.pathname
    enter.current = isTransitioning() ? '' : 'page-enter'
  }

  useLayoutEffect(() => {
    mainRef.current?.scrollTo?.(0, 0)
    // Keep the keyboard on the page, so arrow keys and Page Down scroll it.
    mainRef.current?.focus?.({ preventScroll: true })
    // A sheet or drawer belongs to the page it was opened on.
    setMore(false)
    setHerd(false)
    s.openWork(null)
    s.closeComposer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const herdPill = (
    <button
      onClick={() => setHerd(true)}
      className={cx('press inline-flex h-8 items-center gap-[7px] rounded-full pr-[13px] pl-[11px] text-[12.5px] font-semibold', s.herdPaused ? 'bg-bad-soft text-bad' : 'bg-ok-soft text-ok')}
      aria-label="The herd right now"
    >
      <span className={cx('size-[7px] shrink-0 rounded-full bg-current', !s.herdPaused && 'live-dot')} />
      {s.herdPaused ? 'Paused' : `${working} working`}
    </button>
  )

  return (
    <div className="flex h-full">
      <Sidebar waiting={waiting} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Phone: a quiet bar. The page title does the talking. */}
        <div className="absolute inset-x-0 top-0 z-30 flex h-14 items-center justify-between bg-bg px-5 lg:hidden" style={{ viewTransitionName: 'topbar' }}>
          <Link to="/" aria-label="aix, today">
            <Logo size={24} />
          </Link>
          <div className="flex items-center gap-2">
            {herdPill}
            <Link to={`/people/${me}`} aria-label="Your profile" className="press inline-flex">
              <Avatar who={{ kind: 'human', id: me }} size={32} />
            </Link>
          </div>
        </div>

        {/* Desk: one line where a goal can be typed from anywhere. */}
        <div className="hidden h-[76px] shrink-0 items-center gap-4 px-10 lg:flex" style={{ viewTransitionName: 'topbar-desk' }}>
          <form
            className="relative min-w-0 flex-1"
            style={{ maxWidth: 620 }}
            onSubmit={(e) => {
              e.preventDefault()
              s.composeGoal(draft)
              setDraft('')
            }}
          >
            <Plus size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Give the herd a goal, in your own words"
              aria-label="Give the herd a goal"
              className="h-11 w-full rounded-full bg-[var(--control)] pr-24 pl-11 text-[14.5px] shadow-[inset_0_0_0_1px_var(--line)] outline-none transition-shadow placeholder:text-ink-4 focus:shadow-[inset_0_0_0_2px_var(--band-deep)]"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-[48px] -translate-y-1/2 rounded-md px-1.5 font-sans text-[11.5px] font-medium text-ink-4">⌘K</kbd>
            <button className="absolute top-1.5 right-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-ink text-bg transition-transform active:scale-90" aria-label="Plan this goal">
              <ArrowUp size={16} />
            </button>
          </form>
          <div className="ml-auto flex items-center gap-2">
            {herdPill}
            <PauseButton compact />
          </div>
        </div>

        <main ref={mainRef} tabIndex={-1} className="vt-page min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain outline-none">
          <div key={location.pathname} className={cx(enter.current, 'mx-auto w-full px-5 pt-[76px] pb-36 lg:px-10 lg:pt-3 lg:pb-20', location.pathname === '/board' ? 'max-w-[1720px]' : 'max-w-[1180px]')}>
            {s.herdPaused && (
              <div className="pop-in mb-5 flex items-center justify-center gap-2 rounded-[20px] bg-bad-soft px-4 py-3 text-center text-[13.5px] font-semibold text-bad">
                All agents are paused. Work in flight is parked and resumes from the same step.
              </div>
            )}
            {children}
          </div>
        </main>

        <TabBar waiting={waiting} onMore={() => setMore(true)} moreActive={more || !inPrimary} at={at} />
      </div>

      {more && <MoreSheet onClose={() => setMore(false)} />}
      {herd && <HerdSheet onClose={() => setHerd(false)} />}
    </div>
  )
}

export function Toasts() {
  const s = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-4" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 96px)' }}>
      {s.toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cx(
            'toast flex max-w-full items-center gap-2.5 rounded-full px-5 py-3 text-[13.5px] font-medium',
            t.tone === 'bad' ? 'bg-bad text-on-accent' : 'bg-ink text-bg',
          )}
        >
          <span className={cx('size-1.5 shrink-0 rounded-full', t.tone === 'agent' ? 'bg-agent-bright' : t.tone === 'bad' ? 'bg-on-accent' : 'bg-[#a8cfae]')} />
          <span className="min-w-0">{t.text}</span>
        </div>
      ))}
    </div>
  )
}
