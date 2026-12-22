// Generative art. Every picture in aix is drawn from the thing it stands for:
// a goal's plate grows rings as the goal advances, an agent's mark is cut from
// its name, the morning sky is the herd at work. Nothing here is a stock image,
// and the same input always draws the same picture.

import type { CSSProperties } from 'react'

export const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Small seeded generator (mulberry32). Returns numbers in [0, 1). */
export const rng = (seed: string | number) => {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => n.toFixed(1)

/** A closed, softly irregular ring: one year of growth. */
function ringPath(cx: number, cy: number, r: number, wob: { a: number; k: number; p: number }[], squash: number) {
  const steps = 56
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    let m = 1
    for (const w of wob) m += w.a * Math.sin(t * w.k + w.p + r * 0.012)
    const x = cx + Math.cos(t) * r * m
    const y = cy + Math.sin(t) * r * m * squash
    d += `${i ? 'L' : 'M'}${f(x)},${f(y)}`
  }
  return d + 'Z'
}

const palettes: Record<string, [string, string, string]> = {
  finance: ['#22c39a', '#8cf0c8', '#0d5c4a'],
  sales: ['#4f8bff', '#a8c8ff', '#1b3a8f'],
  ops: ['#f2a22b', '#ffd98a', '#8a4d07'],
  support: ['#ff6f9f', '#ffc0d6', '#8f1f4d'],
  people: ['#a27bff', '#d9c8ff', '#4a2a9f'],
  platform: ['#8a9bb5', '#d3dceb', '#38445a'],
  herd: ['#7b68ff', '#c7bdff', '#2b1e8f'],
  human: ['#ffab36', '#ffe0a8', '#8a4d07'],
}
export const artPalette = (key: string) => palettes[key] ?? palettes.herd

/**
 * The plate of a goal: growth rings. The share of rings drawn in light is the
 * share of the way to the target, and the dashed ring is the target itself.
 */
export function GoalPlate({
  seed,
  tone,
  progress,
  className,
  style,
  rings = 15,
}: {
  seed: string
  tone: string
  progress: number
  className?: string
  style?: CSSProperties
  rings?: number
}) {
  const r = rng(seed)
  const [c1, c2, c3] = artPalette(tone)
  const W = 320
  const H = 200
  const cx = W * (0.56 + r() * 0.26)
  const cy = H * (0.38 + r() * 0.3)
  const squash = 0.78 + r() * 0.2
  const wob = [
    { a: 0.05 + r() * 0.05, k: 2, p: r() * 6.28 },
    { a: 0.03 + r() * 0.04, k: 3, p: r() * 6.28 },
    { a: 0.012 + r() * 0.02, k: 5, p: r() * 6.28 },
  ]
  const lit = Math.max(1, Math.round(progress * rings))
  const id = `gp-${hash(seed).toString(36)}`
  const step = 15.5
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={`${id}-g`} cx={cx / W} cy={cy / H} r={0.9}>
          <stop offset="0" stopColor={c1} stopOpacity={0.6} />
          <stop offset="0.45" stopColor={c3} stopOpacity={0.5} />
          <stop offset="1" stopColor="#0b0b0d" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}-c`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c2} />
          <stop offset="1" stopColor={c1} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#0b0b0d" />
      <rect width={W} height={H} fill={`url(#${id}-g)`} />
      {Array.from({ length: rings + 6 }, (_, i) => {
        const radius = 7 + i * step
        const on = i < lit
        const target = i === rings - 1
        return (
          <path
            key={i}
            d={ringPath(cx, cy, radius, wob, squash)}
            fill="none"
            stroke={on ? c2 : target ? '#ffffff' : c1}
            strokeOpacity={on ? 0.95 - (i / rings) * 0.35 : target ? 0.7 : 0.2}
            strokeWidth={on ? 1.5 : target ? 1.1 : 0.9}
            strokeDasharray={target && !on ? '2 5' : undefined}
            strokeLinejoin="round"
          />
        )
      })}
      <circle cx={cx} cy={cy} r={16} fill={`url(#${id}-c)`} opacity={0.9} />
      <circle cx={cx} cy={cy} r={2.2} fill="#fff" />
    </svg>
  )
}

/**
 * The herd at work: a flow field. Each stroke is a piece of work finding its
 * way; the few saffron ones are the ones waiting for a person.
 */
export function HerdField({ seed = 'herd', waiting = 3, className, paused = false }: { seed?: string; waiting?: number; className?: string; paused?: boolean }) {
  const r = rng(seed)
  const W = 400
  const H = 300
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  const angle = (x: number, y: number) =>
    Math.sin(x * 0.011 + p[0]) * 1.1 + Math.cos(y * 0.014 + p[1]) * 1.2 + Math.sin((x + y) * 0.006 + p[2]) * 0.9 - 0.35
  const lines = Array.from({ length: 92 }, (_, i) => {
    let x = r() * W
    let y = r() * H
    let d = `M${f(x)},${f(y)}`
    const n = 14 + Math.floor(r() * 22)
    for (let s = 0; s < n; s++) {
      const a = angle(x, y)
      x += Math.cos(a) * 7
      y += Math.sin(a) * 7
      d += `L${f(x)},${f(y)}`
    }
    return { d, w: 0.6 + r() * 1.3, o: 0.18 + r() * 0.5, human: i < waiting, len: 20 + r() * 60, gap: 30 + r() * 120, dur: 9 + r() * 14 }
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      {lines.map((l, i) => (
        <path
          key={i}
          d={l.d}
          fill="none"
          stroke={l.human ? '#ffb347' : i % 5 === 0 ? '#ffffff' : '#b3a8ff'}
          strokeOpacity={l.human ? 0.95 : l.o}
          strokeWidth={l.human ? 1.8 : l.w}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${f(l.len)} ${f(l.gap)}`}
          className={paused ? undefined : 'stream'}
          style={{ animationDuration: `${f(l.dur)}s` }}
        />
      ))}
    </svg>
  )
}

/** Soft coloured light behind a stage. Pure gradients, so it costs nothing to draw. */
export function Aurora({ tone = 'herd', className = '' }: { tone?: string; className?: string }) {
  const [c1] = artPalette(tone)
  const second = tone === 'herd' ? '#ff6f9f' : '#7b68ff'
  const third = tone === 'human' || tone === 'ops' ? '#ff6f9f' : '#ffab36'
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}>
      <div className="drift-a absolute -top-[35%] -left-[20%] h-[110%] w-[85%] rounded-full" style={{ background: `radial-gradient(closest-side, ${c1}cc, ${c1}00)` }} />
      <div className="drift-b absolute -right-[25%] -bottom-[45%] h-[120%] w-[80%] rounded-full" style={{ background: `radial-gradient(closest-side, ${second}88, ${second}00)` }} />
      <div className="drift-a absolute -top-[30%] right-[5%] h-[70%] w-[45%] rounded-full" style={{ background: `radial-gradient(closest-side, ${third}55, ${third}00)`, animationDelay: '-7s' }} />
    </div>
  )
}

/** The mark of an agent: a small woven figure cut from its name, always in the violet family. */
export function sigil(seed: string) {
  const r = rng(seed)
  const hue = 232 + Math.floor(r() * 56)
  const from = `hsl(${hue} 88% 68%)`
  const to = `hsl(${hue + 22} 76% 44%)`
  const arcs = Array.from({ length: 3 }, () => ({ cx: 20 + r() * 60, cy: 20 + r() * 60, rad: 18 + r() * 34 }))
  return { from, to, arcs }
}

/** A thin ring that fills with progress. */
export function Ring({
  value,
  size = 44,
  stroke = 3,
  color = 'var(--agent)',
  children,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: React.ReactNode
}) {
  const rad = (size - stroke) / 2
  const c = 2 * Math.PI * rad
  const v = Math.max(0, Math.min(1, value))
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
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
