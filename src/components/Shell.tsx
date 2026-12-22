import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bot,
  Compass,
  Database,
  GitPullRequest,
  Inbox,
  KanbanSquare,
  Menu,
  Moon,
  Play,
  Plug,
  Power,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  X,
} from 'lucide-react'
import { humanById, me, org } from '../data/mock'
import { useStore } from '../lib/store'
import { Avatar, cx } from './ui'
import { WorkDrawer } from './WorkDrawer'
import { NewGoal } from './NewGoal'

const nav = [
  { to: '/', label: 'Today', icon: Sparkles, end: true },
  { to: '/inbox', label: 'Inbox', icon: Inbox },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/board', label: 'Board', icon: KanbanSquare },
  { to: '/agents', label: 'Agents', icon: Bot },
  { to: '/data', label: 'Data', icon: Database },
  { to: '/guardrails', label: 'Guardrails', icon: ShieldCheck },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/improve', label: 'Improve', icon: GitPullRequest },
  { to: '/connections', label: 'Connections', icon: Plug },
]

function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <rect width="22" height="22" rx="6" fill="var(--ink)" />
        <circle cx="7" cy="8" r="2" fill="var(--bg)" />
        <circle cx="15" cy="8" r="2" fill="var(--bg)" opacity=".55" />
        <circle cx="11" cy="15" r="2" fill="var(--bg)" opacity=".8" />
      </svg>
      <span className="text-[16px] font-semibold tracking-[-0.03em]">aix</span>
    </span>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const s = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [goalOpen, setGoalOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  // The badge counts what waits for a person: decisions and questions. Notices never nag.
  const waiting = s.decisions.filter((d) => d.status === 'open').length + s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask).length
  const working = s.agents.filter((a) => a.state === 'working').length

  useEffect(() => setMenuOpen(false), [location.pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    const onNewGoal = () => setGoalOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('aix:new-goal', onNewGoal)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('aix:new-goal', onNewGoal)
    }
  }, [])

  const sidebar = (
    <nav className="flex h-full w-[212px] shrink-0 flex-col border-r border-line bg-bg px-3 py-4" aria-label="Main">
      <div className="mb-5 flex items-center justify-between px-2">
        <Logo />
        <button className="btn btn-ghost h-7 px-1.5 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu">
          <X size={16} />
        </button>
      </div>
      <div className="mb-4 rounded-lg border border-line bg-surface px-2.5 py-2">
        <div className="truncate text-[13px] font-medium">{org.name}</div>
        <div className="muted truncate text-[11.5px]">{org.plan}</div>
      </div>
      <ul className="flex flex-col gap-0.5">
        {nav.map((n) => (
          <li key={n.to}>
            <NavLink
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cx(
                  'flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13.5px] transition-colors',
                  isActive ? 'bg-surface font-medium text-ink shadow-card' : 'text-ink-2 hover:bg-surface-2',
                )
              }
            >
              <n.icon size={16} strokeWidth={1.9} />
              <span className="flex-1">{n.label}</span>
              {n.to === '/inbox' && waiting > 0 && (
                <span className="rounded-full bg-human px-1.5 text-[11px] leading-[18px] font-semibold text-on-accent">{waiting}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-0.5">
        <NavLink
          to="/directions"
          className={({ isActive }) =>
            cx('flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13.5px]', isActive ? 'bg-surface font-medium shadow-card' : 'text-ink-2 hover:bg-surface-2')
          }
        >
          <Compass size={16} strokeWidth={1.9} />
          UI directions
        </NavLink>
        <button onClick={s.toggleTheme} className="flex h-8 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[13.5px] text-ink-2 hover:bg-surface-2">
          {s.theme === 'light' ? <Moon size={16} strokeWidth={1.9} /> : <Sun size={16} strokeWidth={1.9} />}
          {s.theme === 'light' ? 'Dark mode' : 'Light mode'}
        </button>
        <div className="mt-2 flex items-center gap-2 border-t border-line px-2 pt-3">
          <Avatar who={{ kind: 'human', id: me }} size={26} />
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-medium">{humanById(me).name}</div>
            <div className="muted truncate text-[11.5px]">{humanById(me).title}</div>
          </div>
        </div>
      </div>
    </nav>
  )

  return (
    <div className="flex h-full">
      <div className="hidden lg:flex">{sidebar}</div>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 shadow-pop">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line bg-bg px-4 lg:px-6">
          <button className="btn btn-ghost h-8 px-2 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu size={17} />
          </button>
          <form
            className="relative min-w-0 flex-1"
            style={{ maxWidth: 560 }}
            onSubmit={(e) => {
              e.preventDefault()
              setGoalOpen(true)
            }}
          >
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Give the herd a goal, in your own words"
              aria-label="Give the herd a goal"
              className="h-9 w-full rounded-lg border border-line bg-surface pr-14 pl-9 text-[13.5px] outline-none placeholder:text-ink-3 focus:border-agent"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-line bg-surface-2 px-1.5 font-sans text-[11px] text-ink-3 sm:block">
              ⌘K
            </kbd>
          </form>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2 text-[12.5px] text-ink-2 md:inline-flex">
              <span className={cx('size-2 rounded-full', s.herdPaused ? 'bg-bad' : 'live-dot bg-ok')} />
              {s.herdPaused ? 'All agents paused' : `${working} of ${s.agents.length} agents working`}
            </span>
            {s.herdPaused ? (
              <button
                className="btn"
                onClick={() => {
                  s.setHerdPaused(false)
                  s.toast('Agents resumed where they stopped')
                }}
              >
                <Play size={14} /> Resume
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
                <Power size={14} /> <span className="hidden sm:inline">Pause all</span>
              </button>
            )}
          </div>
        </div>
        {s.herdPaused && (
          <div className="flex items-center justify-center gap-2 bg-bad-soft px-4 py-2 text-[13px] font-medium text-bad">
            All agents are paused. Work in flight is parked and resumes from the same step.
          </div>
        )}
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div key={location.pathname} className="rise mx-auto w-full max-w-[1240px] px-4 py-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>

      <WorkDrawer />
      {goalOpen && (
        <NewGoal
          initial={draft}
          onClose={() => setGoalOpen(false)}
          onCreated={(id) => {
            setGoalOpen(false)
            setDraft('')
            navigate(`/goals/${id}`)
          }}
        />
      )}
      <Toasts />
    </div>
  )
}

export function Toasts() {
  const s = useStore()
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {s.toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cx('rise rounded-lg px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shadow-pop', t.tone === 'bad' ? 'bg-bad text-on-accent' : 'bg-ink text-bg')}
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}

/** Lets any page open the new-goal flow without lifting state through the router. */
export const openNewGoal = () => window.dispatchEvent(new CustomEvent('aix:new-goal'))
