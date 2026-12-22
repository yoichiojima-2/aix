import type { ZoneId } from './types'

// What sits behind each connection: the switches a person can flip, where each
// zone lands on the other side, and the last few things that went through.

export interface ConnectionDetailData {
  noun: string
  settings: { key: string; label: string; hint: string; on: boolean }[]
  mapping: { zone: ZoneId; target: string }[]
  activity: { at: string; text: string }[]
}

export const connectionDetail: Record<string, ConnectionDetailData> = {
  slack: {
    noun: 'Channel',
    settings: [
      { key: 'digest', label: 'Daily digest', hint: 'One summary each morning in place of status pings.', on: true },
      { key: 'threads', label: 'Answer in threads', hint: 'A reply in the thread counts as the answer. Agents pick it up.', on: true },
      { key: 'dm', label: 'Direct messages from agents', hint: 'Off keeps every conversation in a channel, on the record.', on: false },
      { key: 'quiet', label: 'Quiet hours, 20:00 to 08:00', hint: 'Only decisions due today get through at night.', on: true },
    ],
    mapping: [
      { zone: 'finance', target: '#aix-finance' },
      { zone: 'sales', target: '#aix-sales' },
      { zone: 'ops', target: '#aix-operations' },
      { zone: 'support', target: '#aix-support' },
      { zone: 'platform', target: '#aix-platform' },
    ],
    activity: [
      { at: '11:43', text: 'Harbor asked Sofia about a refund in #aix-support.' },
      { at: '10:58', text: 'Quill asked Priya before writing to a new contact.' },
      { at: '09:41', text: 'Ledger posted the payment plan decision for Daniel.' },
      { at: '08:00', text: 'The daily digest went to five channels.' },
    ],
  },
  notion: {
    noun: 'Database',
    settings: [
      { key: 'comments', label: 'Comments come back to the agent', hint: 'A comment on a page reaches the agent that wrote it.', on: true },
      { key: 'backlinks', label: 'Link each page to its work', hint: 'Every page carries the work item and its evidence.', on: true },
      { key: 'drafts', label: 'Mark agent pages as drafts', hint: 'Pages stay drafts until a person has read them.', on: false },
    ],
    mapping: [
      { zone: 'finance', target: 'Agent outputs / Finance' },
      { zone: 'sales', target: 'Agent outputs / Sales' },
      { zone: 'ops', target: 'Agent outputs / Operations' },
      { zone: 'support', target: 'Agent outputs / Support' },
    ],
    activity: [
      { at: 'Today', text: 'Atlas published the January demand outlook.' },
      { at: 'Today', text: 'Relay published the supplier scorecard for week 51.' },
      { at: 'Yesterday', text: 'Ledger published the cash collection report.' },
      { at: 'Yesterday', text: 'Harbor saved ten help centre drafts.' },
    ],
  },
  github: {
    noun: 'Repository',
    settings: [
      { key: 'replay', label: 'Replay recorded runs before a merge', hint: 'A change must not alter 30 days of past decisions.', on: true },
      { key: 'canary', label: 'Canary for 24 hours', hint: 'A merged change runs for one zone first.', on: true },
      { key: 'automerge', label: 'Merge without a person when checks pass', hint: 'Never applies to guardrail code. That always needs a named reviewer.', on: true },
    ],
    mapping: [
      { zone: 'platform', target: 'hinoki/aix-platform' },
      { zone: 'ops', target: 'hinoki/aix-tools-operations' },
      { zone: 'support', target: 'hinoki/aix-tools-support' },
    ],
    activity: [
      { at: '11:05', text: 'Marcus viewed pull request #214.' },
      { at: '08:47', text: 'Forge opened pull request #216.' },
      { at: 'Mon', text: 'Pull request #211 merged after its canary.' },
    ],
  },
  gcp: {
    noun: 'Project',
    settings: [
      { key: 'perimeter', label: 'Service perimeter per zone', hint: 'Data cannot be copied out of a zone, even by mistake.', on: true },
      { key: 'bytes', label: 'Cap bytes scanned per run', hint: 'Every query carries a cap taken from the run budget.', on: true },
      { key: 'export', label: 'Export the audit log to storage', hint: 'A second copy of the append-only log, kept for seven years.', on: true },
    ],
    mapping: [
      { zone: 'finance', target: 'hinoki-fin-prod' },
      { zone: 'sales', target: 'hinoki-sales-prod' },
      { zone: 'ops', target: 'hinoki-ops-prod' },
      { zone: 'support', target: 'hinoki-support-prod' },
      { zone: 'people', target: 'hinoki-people-prod' },
      { zone: 'platform', target: 'hinoki-aix-platform' },
    ],
    activity: [
      { at: '11:41', text: 'The perimeter stopped a read of credit limits from Sales.' },
      { at: '11:40', text: 'Atlas scanned 310 GB of order lines, inside its cap.' },
      { at: '09:14', text: 'Atlas placed 63 purchase orders through the gateway.' },
    ],
  },
}
