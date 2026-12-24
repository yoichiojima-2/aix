// Small hand-rolled SVG charts. The prototype needs four shapes, so a charting
// library would be more weight than value here.

import { useEffect, useRef, useState } from 'react'

/** The chart is drawn at the width it is given, so its labels are the same size on a phone and on a desk. */
function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

export function LineChart({
  data,
  target,
  unit,
  height = 230,
  color = 'var(--ink)',
  tint = 'var(--band-1)',
}: {
  data: number[]
  target: number
  unit: string
  height?: number
  color?: string
  /** The colour under the line: the team's band. */
  tint?: string
}) {
  const [box, w] = useWidth(480)
  const pad = { l: 40, r: 64, t: 14, b: 28 }
  const all = [...data, target]
  const min = Math.min(...all)
  const max = Math.max(...all)
  const span = max - min || 1
  const lo = min - span * 0.12
  const hi = max + span * 0.12
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (w - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (height - pad.t - pad.b)
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const ticks = [lo + (hi - lo) * 0.15, (lo + hi) / 2, hi - (hi - lo) * 0.15]
  const label = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)}${unit === '%' || unit === 'h' ? unit : ''}`
  return (
    <div ref={box}>
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} className="block max-w-full" role="img" aria-label="Metric over the last eleven weeks with the target line">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--ink-4)">
              {label(Math.round(t * 10) / 10)}
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={w - pad.r} y1={y(target)} y2={y(target)} stroke="var(--ok)" strokeDasharray="0.1 5" strokeLinecap="round" strokeWidth={1.75} />
        <text x={w - pad.r + 8} y={y(target) + 4} fontSize="12" fontWeight={500} fill="var(--ok)">
          Target
        </text>
        <path d={`${line} L${x(data.length - 1)},${height - pad.b} L${x(0)},${height - pad.b} Z`} fill={tint} opacity={0.4} />
        <path d={line} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="draw" style={{ ['--len' as string]: w * 2 } as React.CSSProperties} />
        <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r={4} fill={color} stroke="var(--surface)" strokeWidth={2.5} />
        <text x={x(data.length - 1) + 8} y={y(data[data.length - 1]) + 6} fontSize="22" style={{ fontFamily: 'var(--type-figure)', fontWeight: 'var(--figure-weight)' as unknown as number }} fill="var(--ink)">
          {label(data[data.length - 1])}
        </text>
        <text x={pad.l} y={height - 6} fontSize="11" fill="var(--ink-4)">
          10 weeks ago
        </text>
        <text x={w - pad.r} y={height - 6} fontSize="11" fill="var(--ink-4)" textAnchor="end">
          This week
        </text>
      </svg>
    </div>
  )
}

/**
 * One small rounded bar per hour: what agents finished on their own. The hour
 * now is ink, and a warm mark sits above an hour in which something went to a
 * person. The dotted line is the average hour.
 */
export function StackedBars({ data, height = 150 }: { data: { h: string; auto: number; human: number }[]; height?: number }) {
  const [box, w] = useWidth(480)
  const pad = { l: 2, r: 2, t: 16, b: 24 }
  const max = Math.max(...data.map((d) => d.auto))
  const slot = (w - pad.l - pad.r) / data.length
  const bar = Math.min(12, Math.max(6, slot * 0.4))
  const base = height - pad.b
  const scale = (v: number) => Math.max(bar, (v / max) * (base - pad.t))
  const mean = data.reduce((n, d) => n + d.auto, 0) / data.length
  const meanY = base - (mean / max) * (base - pad.t)
  const now = data.length - 1
  return (
    <div ref={box}>
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} className="block max-w-full" role="img" aria-label="Runs per hour today">
        <line x1={pad.l} x2={w - pad.r} y1={meanY} y2={meanY} stroke="var(--ink-4)" strokeWidth={1.5} strokeDasharray="0.1 5" strokeLinecap="round" opacity={0.7} />
        {data.map((d, i) => {
          const cx = pad.l + i * slot + slot / 2
          const h = scale(d.auto)
          return (
            <g key={d.h}>
              <rect x={cx - bar / 2} y={base - h} width={bar} height={h} rx={bar / 2} fill={i === now ? 'var(--ink)' : 'var(--bar)'} className="grow-y" style={{ animationDelay: `${i * 24}ms` }} />
              {d.human > 0 && <rect x={cx - 3} y={base - h - 10} width={6} height={6} rx={1.5} fill="var(--human-bright)" />}
              <text x={cx} y={height - 6} fontSize="11" textAnchor="middle" fill="var(--ink-4)" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {d.h}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
