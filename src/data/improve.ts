import { improvements } from './mock'
import type { Improvement } from './types'

// Detail for the improvement loop: the address of each item, the files a pull
// request touches, and the piece of work it belongs to.

export const stages: { id: Improvement['stage']; label: string; hint: string }[] = [
  { id: 'observed', label: 'Noticed', hint: 'Friction seen in run history' },
  { id: 'proposed', label: 'Proposed', hint: 'A written plan, no code yet' },
  { id: 'checks', label: 'Checks', hint: 'Tests and replay of recorded runs' },
  { id: 'human-review', label: 'Human review', hint: 'Only for guardrail code' },
  { id: 'merged', label: 'Merged', hint: 'Canary first, then everywhere' },
]

/** Pull requests are addressed by number. An idea has no number yet, so it gets one of its own. */
export const improveKey = (i: Improvement) => (i.pr > 0 ? String(i.pr) : `idea-${improvements.filter((x) => x.pr === 0).indexOf(i) + 1}`)

export const findImprovement = (key: string) => improvements.find((i) => improveKey(i) === key)

/** What a person did to an item on its screen changes where it stands in the loop. */
export function stageOf(i: Improvement, flags: Record<string, string | number | boolean>): Improvement['stage'] {
  const f = flags[`improve:${improveKey(i)}`]
  if (f === 'merged') return 'merged'
  if (f === 'changes' || f === 'go') return 'checks'
  if (f === 'plan') return 'proposed'
  return i.stage
}

export const prFiles: Record<number, { path: string; add: number; del: number }[]> = {
  214: [
    { path: 'gateway/limits.ts', add: 48, del: 12 },
    { path: 'gateway/limits.test.ts', add: 96, del: 0 },
    { path: 'policy/zones.yaml', add: 18, del: 2 },
    { path: 'policy/schema.ts', add: 9, del: 1 },
    { path: 'replay/decisions.spec.ts', add: 34, del: 6 },
    { path: 'docs/guardrails.md', add: 14, del: 3 },
  ],
  216: [
    { path: 'tools/supplier_portal/login.ts', add: 41, del: 9 },
    { path: 'tools/supplier_portal/login.test.ts', add: 58, del: 0 },
  ],
  211: [
    { path: 'runtime/query.ts', add: 27, del: 4 },
    { path: 'runtime/budget.ts', add: 19, del: 2 },
    { path: 'runtime/query.test.ts', add: 64, del: 0 },
    { path: 'docs/budgets.md', add: 8, del: 1 },
  ],
  209: [
    { path: 'review/pick_checker.ts', add: 36, del: 14 },
    { path: 'review/pick_checker.test.ts', add: 52, del: 6 },
    { path: 'docs/peer-check.md', add: 11, del: 4 },
  ],
}

/** The piece of work on the board that a pull request belongs to. */
export const prWork: Record<number, string> = { 214: 'PLT-19', 216: 'PLT-20', 217: 'PLT-21' }

/** The person named to review guardrail code. */
export const guardrailReviewer = 'marcus'
