// Domain model for the prototype. Everything here is mock data shaped the way
// the real API would return it, so screens can be wired to a backend later
// without changing their props.

export type ZoneId = 'finance' | 'sales' | 'ops' | 'support' | 'people' | 'platform'

/** How much an agent may do on its own. The default for a healthy agent is 3. */
export type Autonomy = 1 | 2 | 3 | 4

export type Sensitivity = 'Public' | 'Internal' | 'Confidential' | 'Restricted'

export type WorkStatus = 'queued' | 'working' | 'peer-check' | 'needs-human' | 'done'

export type Who = { kind: 'agent' | 'human'; id: string }

export interface Human {
  id: string
  name: string
  title: string
  /** The person this one answers to, if any. */
  reportsTo?: string
}

export interface Agent {
  id: string
  name: string
  role: string
  zone: ZoneId
  /** The person accountable for this agent. An agent never runs without one. */
  sponsorId: string
  autonomy: Autonomy
  state: 'working' | 'idle' | 'waiting' | 'paused'
  currentWork?: string
  charter: string
  tools: string[]
  model: string
  done7d: number
  /** Share of finished work that needed no human at all. */
  selfServed: number
  /** Share of finished work that passed its peer check first time. */
  quality: number
  costMonth: number
  budgetMonth: number
  trend: number[]
}

export interface Zone {
  id: ZoneId
  name: string
  project: string
  perimeter: string
  summary: string
  sealed?: boolean
}

/** A declared, reviewed path for data to move between two zones. */
export interface Bridge {
  id: string
  from: ZoneId
  to: ZoneId
  what: string
  shape: string
  approvedBy: string
  since: string
}

export interface Dataset {
  id: string
  name: string
  path: string
  zone: ZoneId
  store: 'BigQuery' | 'Cloud Storage' | 'AlloyDB'
  sensitivity: Sensitivity
  rows: string
  size: string
  freshness: string
  ownerId: string
  readers: string[]
  writers: string[]
  about: string
  pii: boolean
}

export interface Goal {
  id: string
  title: string
  why: string
  zone: ZoneId
  ownerId: string
  agentIds: string[]
  metric: { label: string; unit: string; start: number; now: number; target: number; lowerIsBetter?: boolean }
  history: number[]
  due: string
  health: 'on-track' | 'at-risk' | 'off-track'
  autonomy: Autonomy
  budget: { spent: number; cap: number }
  note: string
}

export interface PlanStep {
  text: string
  done: boolean
  by?: string
}

export interface ThreadMessage {
  from: Who
  at: string
  via: 'aix' | 'Slack'
  text: string
}

export interface WorkItem {
  key: string
  title: string
  goalId: string
  zone: ZoneId
  assignee: Who
  status: WorkStatus
  priority: 'high' | 'normal' | 'low'
  updated: string
  summary: string
  plan: PlanStep[]
  thread: ThreadMessage[]
  datasetIds: string[]
  cost: number
  checkedBy?: string
  output?: { title: string; where: 'Notion' | 'GitHub' | 'Slack' }
  decisionId?: string
  /** For needs-human items that are a question rather than a formal decision. */
  ask?: string
  /** The agent that is asking, and the short answers it can continue from. */
  askBy?: string
  askOptions?: string[]
}

/** The reasons work is allowed to interrupt a human. Nothing else may. */
export interface Rule {
  id: string
  name: string
  detail: string
  example: string
  enabled: boolean
  locked?: boolean
  threshold?: string
  hits30d: number
}

export interface Decision {
  id: string
  workKey: string
  title: string
  agentId: string
  /** The person whose call this is. */
  forId: string
  ruleId: string
  zone: ZoneId
  raised: string
  due: string
  stake: string
  recommendation: string
  why: string[]
  evidence: { label: string; value: string }[]
  options: { label: string; effect: string; recommended?: boolean }[]
  ifApproved: string
  reversible: boolean
  status: 'open' | 'approved' | 'declined'
}

/**
 * Something a person should know but does not have to act on.
 * Together with questions and decisions these are the only three things
 * that may land in the inbox.
 */
export interface Notice {
  id: string
  at: string
  kind: 'budget' | 'guardrail' | 'goal'
  agentId?: string
  forId: string
  title: string
  detail: string
  /** An optional one-press follow-up. Acknowledging is always possible. */
  action?: string
}

/** Something an agent did on its own, inside its zone, that a human can inspect afterwards. */
export interface AutoAction {
  id: string
  at: string
  agentId: string
  text: string
  zone: ZoneId
  workKey?: string
  undoable: boolean
}

export interface Output {
  id: string
  title: string
  agentId: string
  where: 'Notion'
  kind: string
  at: string
  read: boolean
  blurb: string
}

export interface AuditEvent {
  at: string
  actor: Who
  action: string
  target: string
  zone: ZoneId
  result: 'allowed' | 'blocked' | 'sent to human'
  rule?: string
}

export interface Improvement {
  pr: number
  title: string
  stage: 'observed' | 'proposed' | 'checks' | 'human-review' | 'merged'
  origin: string
  change: string
  impact: string
  files: number
  touchesGuardrails: boolean
  checks: { name: string; ok: boolean | null }[]
  at: string
}

export interface Connection {
  id: string
  name: string
  role: string
  status: 'connected' | 'attention'
  detail: string
  items: string[]
}
