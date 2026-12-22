import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ChevronLeft, Lock } from 'lucide-react'
import { agentById, autonomyLevels, humanById, zoneName } from '../data/mock'
import type { Autonomy, Sensitivity, Who, ZoneId } from '../data/types'
import { Link } from '../lib/nav'
import { sigil } from './art'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

export const whoName = (w: Who) => (w.kind === 'agent' ? agentById(w.id).name : humanById(w.id).name)
export const whoPath = (w: Who) => (w.kind === 'agent' ? `/agents/${w.id}` : `/people/${w.id}`)
export const firstName = (id: string) => humanById(id).name.split(' ')[0]

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

/**
 * Agents and people must never be confused at a glance.
 * An agent is a violet squircle carrying a mark cut from its name.
 * A person is a plain paper circle with initials.
 */
export function Avatar({ who, size = 24, ring = false, style }: { who: Who; size?: number; ring?: boolean; style?: CSSProperties }) {
  const isAgent = who.kind === 'agent'
  const name = whoName(who)
  if (isAgent) {
    const g = sigil(who.id)
    return (
      <span
        title={`${name} (agent)`}
        aria-label={`${name}, agent`}
        className={cx('relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none', ring && 'ring-2 ring-surface')}
        style={{ width: size, height: size, borderRadius: size * 0.3, background: `linear-gradient(140deg, ${g.from}, ${g.to})`, ...style }}
      >
        {size >= 30 && (
          <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
            {g.arcs.map((a, i) => (
              <circle key={i} cx={a.cx} cy={a.cy} r={a.rad} fill="none" stroke="#fff" strokeOpacity={0.28} strokeWidth={size >= 48 ? 1.6 : 2.4} />
            ))}
          </svg>
        )}
        <span className="font-display relative text-white" style={{ fontSize: Math.max(10, size * 0.58), lineHeight: 1, marginTop: -size * 0.04 }}>
          {name[0]}
        </span>
      </span>
    )
  }
  return (
    <span
      title={name}
      aria-label={name}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-2 font-medium text-ink-2 select-none',
        ring && 'ring-2 ring-surface',
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38), letterSpacing: '-0.02em', ...style }}
    >
      {initials(name)}
    </span>
  )
}

export function WhoLabel({ who, sub }: { who: Who; sub?: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <Avatar who={who} size={28} />
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-medium">{whoName(who)}</span>
        {sub && <span className="muted block truncate text-[12.5px]">{sub}</span>}
      </span>
    </span>
  )
}

export function AvatarStack({ whos, size = 24 }: { whos: Who[]; size?: number }) {
  return (
    <span className="inline-flex items-center">
      {whos.map((w, i) => (
        <span key={w.kind + w.id} style={{ marginLeft: i ? -size * 0.14 : 0, zIndex: whos.length - i }} className="relative inline-flex">
          <Avatar who={w} size={size} ring />
        </span>
      ))}
    </span>
  )
}

const zoneDot: Record<ZoneId, string> = {
  finance: '#1faa84',
  sales: '#4f7dff',
  ops: '#e0951f',
  support: '#e8598e',
  people: '#9a72f5',
  platform: '#7c8aa3',
}
export const zoneColor = (z: ZoneId) => zoneDot[z]

export function ZoneChip({ zone }: { zone: ZoneId }) {
  return (
    <span className="chip">
      <span className="size-1.5 rounded-full" style={{ background: zoneDot[zone] }} />
      {zoneName(zone)}
    </span>
  )
}

export function SensitivityChip({ level }: { level: Sensitivity }) {
  const cls = level === 'Restricted' ? 'chip chip-bad' : level === 'Confidential' ? 'chip chip-human' : 'chip'
  return (
    <span className={cls}>
      {(level === 'Restricted' || level === 'Confidential') && <Lock size={10} strokeWidth={2.5} />}
      {level}
    </span>
  )
}

/** The trust lever. Four steps, from shadowing to acting across bridges. */
export function AutonomyDial({
  value,
  onChange,
  compact = false,
}: {
  value: Autonomy
  onChange?: (v: Autonomy) => void
  compact?: boolean
}) {
  const current = autonomyLevels[value - 1]
  return (
    <div className={cx('inline-flex items-center', compact ? 'gap-2' : 'gap-3')}>
      <div className="inline-flex items-center gap-1" role={onChange ? 'radiogroup' : undefined} aria-label="Freedom">
        {autonomyLevels.map((l) => {
          const on = l.level <= value
          const bar = (
            <span
              className={cx('block rounded-full transition-all duration-300', on ? 'bg-agent' : 'bg-surface-3')}
              style={{ width: compact ? 12 : 30, height: compact ? 5 : 8, opacity: on ? 0.45 + l.level * 0.14 : 1 }}
            />
          )
          return onChange ? (
            <button
              key={l.level}
              role="radio"
              aria-checked={l.level === value}
              aria-label={l.name}
              title={`${l.name}: ${l.detail}`}
              onClick={() => onChange(l.level)}
              className="cursor-pointer py-3 transition-transform active:scale-90"
            >
              {bar}
            </button>
          ) : (
            <span key={l.level}>{bar}</span>
          )
        })}
      </div>
      <span className={cx('font-medium text-ink-2', compact ? 'text-[12px]' : 'text-[13.5px]')} title={current.detail}>
        {current.name}
      </span>
    </div>
  )
}

export function Sparkline({
  data,
  width = 96,
  height = 28,
  color = 'var(--agent)',
  fill = true,
}: {
  data: number[]
  width?: number
  height?: number
  color?: string
  fill?: boolean
}) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * width, height - 3 - ((v - min) / span) * (height - 6)] as const)
  // A gentle curve through the points reads as a trend, not a sawtooth.
  const line = pts
    .map(([x, y], i) => {
      if (!i) return `M${x.toFixed(1)},${y.toFixed(1)}`
      const [px, py] = pts[i - 1]
      const mx = (px + x) / 2
      return `C${mx.toFixed(1)},${py.toFixed(1)} ${mx.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const last = pts[pts.length - 1]
  const id = `sp-${Math.round(last[1] * 10)}-${data.length}-${Math.round(min)}`
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 overflow-visible" aria-hidden>
      {fill && (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.22} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={`${line} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />
        </>
      )}
      <path d={line} fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="draw" style={{ ['--len' as string]: width * 1.6 } as CSSProperties} />
      <circle cx={last[0]} cy={last[1]} r={2.6} fill={color} />
    </svg>
  )
}

export function Meter({ value, max, tone = 'agent' }: { value: number; max: number; tone?: 'agent' | 'ok' | 'human' | 'bad' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const bg = { agent: 'bg-agent', ok: 'bg-ok', human: 'bg-human-bright', bad: 'bg-bad' }[tone]
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
      <span className={cx('grow-x block h-full rounded-full', bg)} style={{ width: `${pct}%` }} />
    </span>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'human' | 'agent' }) {
  return (
    <div className="min-w-0">
      <div className="eyebrow">{label}</div>
      <div className={cx('num mt-2 text-[34px] lg:text-[44px]', tone === 'ok' && 'text-ok', tone === 'human' && 'text-human', tone === 'agent' && 'text-agent')}>
        {value}
      </div>
      {sub && <div className="muted mt-1.5 text-[13px] leading-snug">{sub}</div>}
    </div>
  )
}

/** A band of headline numbers: two by two on a phone, one row on a desk. */
export function StatBand({ children }: { children: ReactNode }) {
  return (
    <div className="card mb-8 grid grid-cols-2 gap-x-5 gap-y-6 p-5 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none lg:gap-8 lg:px-6">{children}</div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} dir="back" className="muted -ml-1.5 mb-4 inline-flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1 text-[14px] font-medium transition-colors hover:bg-surface-2 hover:text-ink">
      <ChevronLeft size={18} /> {children}
    </Link>
  )
}

export function PageHeader({
  title,
  lead,
  actions,
  eyebrow,
}: {
  title: ReactNode
  lead?: ReactNode
  actions?: ReactNode
  eyebrow?: ReactNode
}) {
  return (
    <header className="mb-7 lg:mb-10">
      {eyebrow && <div className="eyebrow mb-2.5">{eyebrow}</div>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <h1 className="h-page min-w-0">{title}</h1>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {lead && <p className="lead mt-3 max-w-2xl">{lead}</p>}
    </header>
  )
}

export function Section({ title, hint, right, children, className }: { title: ReactNode; hint?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mb-10', className)}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="h-section">{title}</h2>
          {hint && <p className="muted mt-1 text-[13.5px] leading-snug">{hint}</p>}
        </div>
        {right && <div className="shrink-0 pb-0.5 whitespace-nowrap">{right}</div>}
      </div>
      {children}
    </section>
  )
}

/** A small text link that points onward, used at the right of a section title. */
export function More({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex h-8 items-center gap-0.5 rounded-full px-2 text-[13.5px] font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink">
      {children}
      <ChevronLeft size={15} className="rotate-180" />
    </Link>
  )
}

/** A segmented control. Scrolls sideways when it runs out of room. */
export function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[]; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  // Keep the chosen option in view when the control is wider than the screen.
  useEffect(() => {
    const el = box.current
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!el || !on || el.scrollWidth <= el.clientWidth) return
    el.scrollTo?.({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
  }, [value])
  // Fade the right edge while more options lie beyond it.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const mark = () => {
      el.dataset.more = String(el.scrollWidth - el.clientWidth - el.scrollLeft > 6)
    }
    mark()
    el.addEventListener('scroll', mark, { passive: true })
    window.addEventListener('resize', mark)
    return () => {
      el.removeEventListener('scroll', mark)
      window.removeEventListener('resize', mark)
    }
  }, [options.length])
  return (
    <div ref={box} className="seg-scroll no-scrollbar max-w-full overflow-x-auto rounded-full">
      <div className="seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} aria-pressed={value === o.id} onClick={() => onChange(o.id)} className="seg-item">
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-300', checked ? 'bg-ink' : 'bg-surface-3')}
    >
      <span
        className={cx('absolute top-1 left-1 size-5 rounded-full bg-surface shadow-card transition-transform duration-300', checked && 'translate-x-5')}
        style={{ transitionTimingFunction: 'var(--ease-out)' }}
      />
    </button>
  )
}

export function Dot({ tone = 'ok', live = false }: { tone?: 'ok' | 'human' | 'bad' | 'idle' | 'agent'; live?: boolean }) {
  const c = { ok: 'bg-ok text-ok', human: 'bg-human-bright text-human-bright', bad: 'bg-bad text-bad', idle: 'bg-ink-3 text-ink-3', agent: 'bg-agent text-agent' }[tone]
  return <span className={cx('inline-block size-2 shrink-0 rounded-full', c, live && 'halo')} />
}

export const healthChip = (h: 'on-track' | 'at-risk' | 'off-track') =>
  h === 'on-track' ? (
    <span className="chip chip-ok">On track</span>
  ) : h === 'at-risk' ? (
    <span className="chip chip-human">At risk</span>
  ) : (
    <span className="chip chip-bad">Off track</span>
  )

/** "Due Fri 25 Dec", or just "No deadline" when there is none. */
export const dueText = (due: string) => (/^(no deadline|set after|ongoing)/i.test(due) ? due : `Due ${due}`)

export const yen = (n: number) => `¥${n.toLocaleString('en-US')}`
export const usd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 0 })}`
export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`
