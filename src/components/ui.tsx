import type { ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { agentById, autonomyLevels, humanById, zoneName } from '../data/mock'
import type { Autonomy, Sensitivity, Who, ZoneId } from '../data/types'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

export const whoName = (w: Who) => (w.kind === 'agent' ? agentById(w.id).name : humanById(w.id).name)

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

/**
 * Agents and people must never be confused at a glance:
 * agents are iris squares, people are neutral circles.
 */
export function Avatar({ who, size = 24, ring = false }: { who: Who; size?: number; ring?: boolean }) {
  const isAgent = who.kind === 'agent'
  const name = whoName(who)
  return (
    <span
      title={isAgent ? `${name} (agent)` : name}
      aria-label={isAgent ? `${name}, agent` : name}
      className={cx(
        'inline-flex shrink-0 items-center justify-center font-semibold select-none',
        isAgent ? 'rounded-[28%] bg-agent text-on-accent' : 'rounded-full bg-surface-3 text-ink-2',
        ring && 'ring-2 ring-surface',
      )}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.42) }}
    >
      {isAgent ? name[0] : initials(name)}
    </span>
  )
}

export function WhoLabel({ who, sub }: { who: Who; sub?: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar who={who} />
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">{whoName(who)}</span>
        {sub && <span className="muted block truncate text-[12px]">{sub}</span>}
      </span>
    </span>
  )
}

export function AvatarStack({ whos, size = 22 }: { whos: Who[]; size?: number }) {
  return (
    <span className="inline-flex items-center">
      {whos.map((w, i) => (
        <span key={w.kind + w.id} style={{ marginLeft: i ? -4 : 0 }}>
          <Avatar who={w} size={size} ring />
        </span>
      ))}
    </span>
  )
}

const zoneDot: Record<ZoneId, string> = {
  finance: '#0f8a6c',
  sales: '#3b6fd4',
  ops: '#b7791f',
  support: '#c2478f',
  people: '#7c4dbd',
  platform: '#5b6472',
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
    <div className={cx('inline-flex items-center gap-2', compact && 'gap-1.5')}>
      <div className="inline-flex items-center gap-[3px]" role={onChange ? 'radiogroup' : undefined} aria-label="Autonomy">
        {autonomyLevels.map((l) => {
          const on = l.level <= value
          const bar = (
            <span
              className={cx('block rounded-[3px] transition-colors', on ? 'bg-agent' : 'bg-surface-3')}
              style={{ width: compact ? 10 : 18, height: compact ? 6 : 8 }}
            />
          )
          return onChange ? (
            <button
              key={l.level}
              role="radio"
              aria-checked={l.level === value}
              title={`${l.name}: ${l.detail}`}
              onClick={() => onChange(l.level)}
              className="cursor-pointer py-1.5"
            >
              {bar}
            </button>
          ) : (
            <span key={l.level}>{bar}</span>
          )
        })}
      </div>
      <span className={cx('font-medium text-ink-2', compact ? 'text-[11.5px]' : 'text-[12.5px]')} title={current.detail}>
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
  const pts = data.map((v, i) => [(i / (data.length - 1)) * width, height - 2 - ((v - min) / span) * (height - 4)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible" aria-hidden>
      {fill && <path d={`${line} L${width},${height} L0,${height} Z`} fill={color} opacity={0.1} />}
      <path d={line} fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={2.4} fill={color} />
    </svg>
  )
}

export function Meter({ value, max, tone = 'agent' }: { value: number; max: number; tone?: 'agent' | 'ok' | 'human' | 'bad' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const bg = { agent: 'bg-agent', ok: 'bg-ok', human: 'bg-human', bad: 'bg-bad' }[tone]
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
      <span className={cx('block h-full rounded-full', bg)} style={{ width: `${pct}%` }} />
    </span>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'human' | 'agent' }) {
  return (
    <div className="min-w-0">
      <div className="eyebrow">{label}</div>
      <div
        className={cx(
          'mt-1 text-[26px] leading-none font-semibold tracking-[-0.02em]',
          tone === 'ok' && 'text-ok',
          tone === 'human' && 'text-human',
          tone === 'agent' && 'text-agent',
        )}
      >
        {value}
      </div>
      {sub && <div className="muted mt-1.5 text-[12.5px]">{sub}</div>}
    </div>
  )
}

export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-3xl">
        <h1 className="h-page">{title}</h1>
        {lead && <p className="mt-1.5 text-[14px] text-ink-2">{lead}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Section({ title, hint, right, children }: { title: string; hint?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h2 className="h-section whitespace-nowrap">{title}</h2>
          {hint && <span className="muted hidden truncate text-[12.5px] sm:inline">{hint}</span>}
        </div>
        {right && <div className="shrink-0 whitespace-nowrap">{right}</div>}
      </div>
      {children}
    </section>
  )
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
export const dueText = (due: string) => (/^no deadline$/i.test(due) ? 'No deadline' : `Due ${due}`)

export const yen = (n: number) => `¥${n.toLocaleString('en-US')}`
export const usd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 0 })}`
export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`
