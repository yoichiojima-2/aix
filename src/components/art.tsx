// The drawn parts of aix. Every one of them shows a real amount: how far a goal
// has come and who brought it there, how the week's work splits between teams.
// The gradation is never decoration, which is what keeps it from reading as
// the usual purple gradient.

import type { CSSProperties, ReactNode } from 'react'
import { BAND_DEEP, BAND_INK, barGradient, fieldGradient, type Band } from '../lib/dusk'

/**
 * A goal as one soft shape that fills toward its target. The whole shape is
 * the distance from the start to the target; each agent's share of the way
 * made so far is a band rising from the bottom. The pale space is what is left.
 */
export function GoalField({
  bands,
  unit,
  caption,
  figure,
  className,
  style,
  label,
}: {
  bands: Band[]
  /** Formats a band's amount, for example "2.9 days". */
  unit?: (amount: number) => string
  /** Small line and large figure at the top of the shape: what is left. */
  caption?: ReactNode
  figure?: ReactNode
  className?: string
  style?: CSSProperties
  label: string
}) {
  const head = !!(caption || figure)
  let run = 0
  const rows = bands.map((b) => {
    const from = run
    run += b.share
    return { ...b, mid: from + b.share / 2 }
  })
  return (
    <div role="img" aria-label={label} className={`grain-band relative overflow-hidden rounded-[34px] bg-surface ${className ?? ''}`} style={style}>
      {(caption || figure) && (
        <div className="absolute top-5 left-6 z-[1]">
          {caption && <div className="text-[12.5px] font-medium text-ink-3">{caption}</div>}
          {figure && <div className="num mt-1.5 text-[32px] text-ink">{figure}</div>}
        </div>
      )}
      {/* The fill lives under the headline, so a nearly full shape never runs into it. */}
      <div className={`absolute inset-x-0 bottom-0 ${head ? 'top-[92px]' : 'top-0'}`}>
        <div className="field-rise absolute inset-0" style={{ background: fieldGradient(bands) }} />
        {rows.map(
          (b) =>
            b.share >= (head ? 0.1 : 0.085) && (
              <div
                key={b.id}
                className="fade-in absolute inset-x-6 z-[1] flex translate-y-1/2 items-center justify-between gap-3 text-[13px] font-medium"
                style={{ bottom: `${(b.mid * 100).toFixed(2)}%`, color: BAND_INK, animationDelay: '0.4s', fontVariantNumeric: 'tabular-nums' }}
              >
                <span className="truncate">{b.label}</span>
                {unit && <span className="shrink-0">{unit(b.amount)}</span>}
              </div>
            ),
        )}
      </div>
    </div>
  )
}

/**
 * A fill level in one colour: how far along something is, at the size of a
 * thumbnail or the head of a card. The whole tile is a pale step of the colour
 * and the filled part is the colour itself, so anything written on it sits on a
 * pastel in light and in dark, and stays ink. Used where several goals share a
 * screen, so the full gradation stays special to a goal's own page.
 */
export function Level({ value, color, className, style, children }: { value: number; color: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div
      aria-hidden={children ? undefined : true}
      className={`relative overflow-hidden ${className ?? ''}`}
      style={{ background: `color-mix(in srgb, ${color} var(--level-share), var(--level-ground))`, color: BAND_INK, ...style }}
    >
      <div className="grow-y pointer-events-none absolute inset-x-0 bottom-0" style={{ height: `${Math.max(v * 100, 4).toFixed(1)}%`, background: color, transformOrigin: 'bottom' }} />
      {children}
    </div>
  )
}

/** One bar, a band per part, with its legend: the herd's work by team. */
export function ShareBar({
  title,
  total,
  parts,
  className,
}: {
  title: ReactNode
  total?: ReactNode
  parts: { id: string; label: string; value: number; color: string }[]
  className?: string
}) {
  const live = parts.filter((p) => p.value > 0)
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="eyebrow">{title}</span>
        {total != null && <span className="eyebrow" style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>}
      </div>
      <div
        role="img"
        aria-label={live.map((p) => `${p.label} ${p.value}`).join(', ')}
        className="grain-band grow-x relative mt-2.5 h-[22px] rounded-full"
        style={{ background: barGradient(live) }}
      />
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[14px] font-medium">
        {live.map((p) => (
          <li key={p.id} className="flex items-center gap-2">
            <span className="size-3 shrink-0 rounded-full" style={{ background: p.color }} />
            <span>{p.label}</span>
            <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {p.value.toLocaleString('en-US')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A thin ring that fills with progress. */
export function Ring({
  value,
  size = 44,
  stroke = 3,
  color = BAND_DEEP,
  children,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: ReactNode
}) {
  const rad = (size - stroke) / 2
  const c = 2 * Math.PI * rad
  const v = Math.max(0, Math.min(1, value))
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke="var(--tint)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rad}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          className="ring-draw"
          style={{ ['--len' as string]: c * v } as CSSProperties}
        />
      </svg>
      {children && <span className="absolute inset-0 flex items-center justify-center">{children}</span>}
    </span>
  )
}
