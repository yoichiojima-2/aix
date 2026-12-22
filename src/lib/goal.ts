import type { Goal } from '../data/types'

/** 0..1 share of the distance from the starting value to the target. */
export const progress = (g: Goal) => {
  const { start, now, target } = g.metric
  const span = target - start
  if (span === 0) return 1
  return Math.max(0, Math.min(1, (now - start) / span))
}

export const fmt = (n: number, unit: string) => {
  const v = Number.isInteger(n) ? n.toString() : n.toFixed(1)
  return unit === '%' || unit === 'h' ? `${v}${unit}` : `${v} ${unit}`
}
