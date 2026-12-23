// The Dusk bands: one gradation that rises from lilac to pale gold.
//
// They are kept for amounts and for identity: a goal filling toward its target,
// each team's share of the work, an agent's own colour. They never carry text
// or a status on their own, so a label on a band is always ink.

import { agents } from '../data/mock'
import type { Goal, WorkItem, ZoneId } from '../data/types'
import { progress } from './goal'

// Every colour here is a CSS variable, so the look switcher (src/lib/look.ts)
// can swap the whole palette without a screen being drawn again.
export const BAND_DEEP = 'var(--band-deep)'
export const BAND_INK = 'var(--band-ink)'

/** Each team has one band, in the order the gradation rises. */
const zoneBands: Record<ZoneId, string> = {
  finance: 'var(--band-1)',
  sales: 'var(--band-2)',
  ops: 'var(--band-3)',
  support: 'var(--band-4)',
  // The two palest bands melt into the ground as a chip or a square, so these teams take a slightly deeper step of each.
  people: 'var(--band-5-deep)',
  platform: 'var(--band-6-deep)',
}
export const zoneBand = (z: ZoneId) => zoneBands[z]
export const zoneOrder: ZoneId[] = ['finance', 'sales', 'ops', 'support', 'people', 'platform']

/** Eight steps along the same rise, so two agents of one team are near each other but not the same. */
const RAMP = 8

/** Where an agent sits on the rise. An agent keeps this colour on every screen. */
export const agentRank = (id: string) => {
  const i = agents.findIndex((a) => a.id === id)
  if (i >= 0) return i % RAMP
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % RAMP
}
export const agentBand = (id: string) => `var(--ramp-${agentRank(id) + 1})`

export interface Band {
  id: string
  label: string
  /** Share of the whole shape, 0..1. */
  share: number
  color: string
  /** What the share stands for, in the goal's own unit. */
  amount: number
}

/**
 * A goal as bands: the way made so far, split between its agents by the work
 * each has taken on, lowest on the rise at the bottom.
 */
export function goalBands(g: Goal, work: WorkItem[], name: (id: string) => string): Band[] {
  const p = progress(g)
  const moved = Math.abs(g.metric.now - g.metric.start)
  const ids = [...g.agentIds].sort((a, b) => agentRank(a) - agentRank(b))
  const weights = ids.map((id) => Math.max(1, work.filter((w) => w.goalId === g.id && w.assignee.kind === 'agent' && w.assignee.id === id).length))
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  // Amounts are rounded to one decimal and made to add up to what the goal has moved.
  const amounts = weights.map((w) => Math.round(((moved * w) / sum) * 10) / 10)
  amounts[0] = Math.round((moved - amounts.slice(1).reduce((a, b) => a + b, 0)) * 10) / 10
  return ids.map((id, i) => ({ id, label: name(id), share: (p * weights[i]) / sum, amount: amounts[i], color: agentBand(id) }))
}

/** A slightly deeper step of a band, for the foot of a shape. */
const deeper = (color: string) => (color === 'var(--band-1)' || color === 'var(--ramp-1)' ? BAND_DEEP : `color-mix(in srgb, ${color} 93%, #000)`)

/**
 * The fill of a field: bands stacked from the bottom with soft joins, a deeper
 * foot, and a surface that fades out instead of ending on a line.
 */
export function fieldGradient(bands: { share: number; color: string }[]) {
  const live = bands.filter((b) => b.share > 0)
  if (live.length === 0) return 'none'
  const pc = (v: number) => `${(Math.max(0, Math.min(1, v)) * 100).toFixed(2)}%`
  const edges = [0]
  for (const b of live) edges.push(edges[edges.length - 1] + b.share)
  const surface = edges[edges.length - 1]
  const stops = [`${deeper(live[0].color)} 0%`, `${live[0].color} ${pc(Math.min(live[0].share * 0.6, 0.12))}`]
  for (let i = 1; i < live.length; i++) {
    const soft = Math.min(0.03, live[i - 1].share / 2.4, live[i].share / 2.4)
    stops.push(`${live[i - 1].color} ${pc(edges[i] - soft)}`, `${live[i].color} ${pc(edges[i] + soft)}`)
  }
  const top = live[live.length - 1].color
  const haze = Math.min(0.045, Math.max(0.008, surface / 3))
  stops.push(`${top} ${pc(surface - haze * 0.6)}`, `transparent ${pc(surface + haze)}`)
  return `linear-gradient(to top, ${stops.join(', ')})`
}

/** A bar split between parts, with soft joins: the herd's work by team. */
export function barGradient(parts: { value: number; color: string }[]) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  const stops: string[] = []
  let run = 0
  parts.forEach((p, i) => {
    const a = (run / total) * 100
    run += p.value
    const z = (run / total) * 100
    const soft = Math.min(2.5, (z - a) / 3)
    stops.push(`${p.color} ${(a + (i ? soft : 0)).toFixed(1)}%`, `${p.color} ${(z - (i < parts.length - 1 ? soft : 0)).toFixed(1)}%`)
  })
  return `linear-gradient(90deg, ${stops.join(', ')})`
}
