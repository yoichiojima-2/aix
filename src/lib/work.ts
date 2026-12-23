import type { Decision, WorkItem, WorkStatus } from '../data/types'
import { statusOrder } from './status'

/**
 * The approval contract, in one place.
 *
 * A piece of work sits in "Needs a person" exactly while it has an open
 * decision or an unanswered question, and there are only two ways out:
 * settling the decision or answering the question. A generic move, from the
 * board or anywhere else, can do neither. The store enforces this, so no
 * screen has to remember it, and the real API would enforce it the same way.
 */

/** What a piece of work is waiting on from a person, if anything. */
export type Hold = { kind: 'decision'; decision: Decision } | { kind: 'question'; ask: string }

export function holdOn(w: WorkItem, decisions: Decision[]): Hold | null {
  const decision = w.decisionId ? decisions.find((d) => d.id === w.decisionId && d.status === 'open') : undefined
  if (decision) return { kind: 'decision', decision }
  // Answering is the only thing that clears `ask`, so a question still on the work is still open, whatever lane it shows.
  if (w.ask) return { kind: 'question', ask: w.ask }
  return null
}

export type MoveRefusal =
  /** A decision on this work is still open. */
  | 'open-decision'
  /** A question on this work has not been answered. */
  | 'open-question'
  /** Only a rule or an agent's question puts work in front of a person. */
  | 'person-lane'
  | 'not-found'

export type MoveResult = { ok: true; changed: boolean } | { ok: false; reason: MoveRefusal; hold?: Hold }

/** Whether a generic move of this work to that lane is allowed. Changes nothing. */
export function checkMove(w: WorkItem | undefined, to: WorkStatus, decisions: Decision[]): MoveResult {
  if (!w) return { ok: false, reason: 'not-found' }
  if (w.status === to) return { ok: true, changed: false }
  const hold = holdOn(w, decisions)
  if (hold) return { ok: false, reason: hold.kind === 'decision' ? 'open-decision' : 'open-question', hold }
  if (to === 'needs-human') return { ok: false, reason: 'person-lane' }
  return { ok: true, changed: true }
}

/** Lanes a person may move this work to by hand. Empty while it waits on a person. */
export function lanesOpenTo(w: WorkItem, decisions: Decision[]): WorkStatus[] {
  return statusOrder.filter((st) => {
    const r = checkMove(w, st, decisions)
    return r.ok && r.changed
  })
}

/** One plain sentence for the person whose move was turned down. */
export function refusalText(key: string, reason: MoveRefusal): string {
  switch (reason) {
    case 'open-decision':
      return `${key} stays put until its decision is settled`
    case 'open-question':
      return `${key} stays put until its question is answered`
    case 'person-lane':
      return 'Only a rule or an agent’s question puts work in front of a person'
    case 'not-found':
      return `${key} is no longer on the board`
  }
}

/**
 * Bring saved state back in line with the contract, whatever an older build
 * let it show: work with an open decision or a question still on it belongs
 * in "Needs a person", and work in that lane with nothing open goes back to
 * the one doing it.
 */
export function repairWork(work: WorkItem[], decisions: Decision[]): WorkItem[] {
  return work.map((w) => {
    const waits = holdOn(w, decisions) !== null
    if (waits && w.status !== 'needs-human') return { ...w, status: 'needs-human' }
    if (!waits && w.status === 'needs-human') return { ...w, status: 'working' }
    return w
  })
}
