import type { WorkStatus } from '../data/types'

/**
 * The five lanes of the board. "Peer check" is what keeps the human lane short:
 * a second agent verifies the work before anyone is asked to look.
 */
export const statusOrder: WorkStatus[] = ['queued', 'working', 'peer-check', 'needs-human', 'done']

export const statusMeta: Record<WorkStatus, { label: string; hint: string; chip: string }> = {
  queued: { label: 'Queued', hint: 'Planned, not started', chip: '' },
  working: { label: 'In progress', hint: 'An agent or a person is on it', chip: 'chip-agent' },
  'peer-check': { label: 'Peer check', hint: 'A second agent verifies it', chip: 'chip-agent' },
  'needs-human': { label: 'Needs a person', hint: 'Only what the rules send here', chip: 'chip-human' },
  done: { label: 'Done', hint: 'Finished this week', chip: 'chip-ok' },
}
