import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as seed from '../data/mock'
import type { Agent, Autonomy, Decision, Goal, Notice, Output, Rule, WorkItem, WorkStatus } from '../data/types'
import { checkMove, holdOn, repairWork, type MoveResult } from './work'

// One in-memory store for the whole prototype. It stands in for the API:
// every mutation here is a call the real backend would expose.

type Theme = 'light' | 'dark'

interface Toast {
  id: number
  text: string
  tone: 'ok' | 'agent' | 'bad'
}

interface Store {
  theme: Theme
  toggleTheme: () => void
  herdPaused: boolean
  setHerdPaused: (v: boolean) => void
  agents: Agent[]
  setAgentAutonomy: (id: string, level: Autonomy) => void
  toggleAgentPaused: (id: string) => void
  updateAgent: (id: string, patch: Partial<Agent>) => void
  goals: Goal[]
  addGoal: (g: Goal) => void
  updateGoal: (id: string, patch: Partial<Goal>) => void
  work: WorkItem[]
  /**
   * Move work to another lane by hand. Refused, with the reason, while the work
   * waits on a person: an open decision or an unanswered question is only ever
   * cleared by resolveDecision or answerAsk. See lib/work.ts.
   */
  moveWork: (key: string, status: WorkStatus) => MoveResult
  answerAsk: (key: string, answer: string) => void
  /** Say something on a piece of work without changing where it stands. */
  messageWork: (key: string, text: string) => void
  decisions: Decision[]
  resolveDecision: (id: string, outcome: 'approved' | 'declined', optionLabel: string) => void
  rules: Rule[]
  toggleRule: (id: string) => void
  setRuleThreshold: (id: string, threshold: string) => void
  notices: Notice[]
  dismissNotice: (id: string) => void
  outputs: Output[]
  markRead: (id: string) => void
  openWorkKey: string | null
  openWork: (key: string | null) => void
  /** Things agents did on their own that a person has since reversed. */
  undone: string[]
  undoAction: (id: string) => void
  /** The new-goal sheet. Any screen can open it, with or without a first sentence. */
  composer: { open: boolean; text: string }
  composeGoal: (text?: string) => void
  closeComposer: () => void
  /**
   * Small pieces of prototype state that belong to one screen (a switch, a
   * request that was sent, a pull request that was approved). Keyed by
   * "screen:thing" so screens cannot collide.
   */
  flags: Record<string, string | number | boolean>
  setFlag: (key: string, value: string | number | boolean) => void
  toasts: Toast[]
  toast: (text: string, tone?: Toast['tone']) => void
}

/** The part of the store worth keeping across a reload. Plain JSON. */
export interface Snapshot {
  herdPaused: boolean
  agents: Agent[]
  goals: Goal[]
  work: WorkItem[]
  decisions: Decision[]
  rules: Rule[]
  notices: Notice[]
  outputs: Output[]
}

const Ctx = createContext<Store | null>(null)

const list = <T,>(saved: unknown, fallback: T[]): T[] => (Array.isArray(saved) && saved.length ? (saved as T[]) : fallback)

const initialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = window.localStorage?.getItem('aix-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage can be blocked in a sandboxed frame. Fall through to the system setting.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let toastId = 1

export function StoreProvider({
  children,
  initial,
  onChange,
}: {
  children: ReactNode
  /** State handed back by a host after a reload. Anything missing falls back to the mock data. */
  initial?: Partial<Snapshot>
  onChange?: (snapshot: Snapshot) => void
}) {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [herdPaused, setHerdPaused] = useState(initial?.herdPaused === true)
  const [agents, setAgents] = useState<Agent[]>(() => list(initial?.agents, seed.agents))
  const [goals, setGoals] = useState<Goal[]>(() => list(initial?.goals, seed.goals))
  const [decisions, setDecisions] = useState<Decision[]>(() => list(initial?.decisions, seed.decisions))
  // Saved state may predate the rule that waiting work cannot be moved by hand.
  const [work, setWork] = useState<WorkItem[]>(() => repairWork(list(initial?.work, seed.work), list(initial?.decisions, seed.decisions)))
  const [rules, setRules] = useState<Rule[]>(() => list(initial?.rules, seed.rules))
  const [outputs, setOutputs] = useState<Output[]>(() => list(initial?.outputs, seed.outputs))
  // Unlike the lists above, an empty saved list is meaningful here: every notice was acknowledged.
  const [notices, setNotices] = useState<Notice[]>(() => (Array.isArray(initial?.notices) ? initial.notices : seed.notices))
  const [openWorkKey, openWork] = useState<string | null>(null)
  const [undone, setUndone] = useState<string[]>([])
  const [composer, setComposer] = useState({ open: false, text: '' })
  const [flags, setFlags] = useState<Record<string, string | number | boolean>>({})
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage?.setItem('aix-theme', theme)
    } catch {
      // Storage can be unavailable (private mode, sandboxed frame). The theme still applies.
    }
  }, [theme])

  useEffect(() => {
    onChange?.({ herdPaused, agents, goals, work, decisions, rules, notices, outputs })
  }, [onChange, herdPaused, agents, goals, work, decisions, rules, notices, outputs])

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = toastId++
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const value = useMemo<Store>(
    () => ({
      theme,
      toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
      herdPaused,
      setHerdPaused,
      agents,
      setAgentAutonomy: (id, level) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, autonomy: level } : a))),
      toggleAgentPaused: (id) =>
        setAgents((list) =>
          list.map((a) => (a.id === id ? { ...a, state: a.state === 'paused' ? (a.currentWork ? 'working' : 'idle') : 'paused' } : a)),
        ),
      updateAgent: (id, patch) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a))),
      goals,
      addGoal: (g) => setGoals((list) => [g, ...list]),
      updateGoal: (id, patch) => setGoals((list) => list.map((g) => (g.id === id ? { ...g, ...patch } : g))),
      work,
      moveWork: (key, status) => {
        const result = checkMove(
          work.find((w) => w.key === key),
          status,
          decisions,
        )
        if (result.ok && result.changed) setWork((list) => list.map((w) => (w.key === key ? { ...w, status, updated: 'Just now' } : w)))
        return result
      },
      answerAsk: (key, answer) =>
        setWork((list) =>
          list.map((w) =>
            // Only an unanswered question can be answered. Work held by a decision leaves through the decision.
            w.key === key && holdOn(w, decisions)?.kind === 'question'
              ? {
                  ...w,
                  status: 'working',
                  updated: 'Just now',
                  ask: undefined,
                  thread: [...w.thread, { from: { kind: 'human', id: seed.me }, at: 'Now', via: 'aix', text: answer }],
                }
              : w,
          ),
        ),
      messageWork: (key, text) =>
        setWork((list) =>
          list.map((w) => (w.key === key ? { ...w, thread: [...w.thread, { from: { kind: 'human', id: seed.me }, at: 'Now', via: 'aix', text }] } : w)),
        ),
      decisions,
      resolveDecision: (id, outcome, optionLabel) => {
        const d = decisions.find((x) => x.id === id)
        // A settled decision stays settled. Changing one's mind is a new decision, on the record.
        if (d && d.status !== 'open') return
        setDecisions((list) => list.map((x) => (x.id === id ? { ...x, status: outcome } : x)))
        if (d) {
          setWork((list) =>
            list.map((w) =>
              w.key === d.workKey
                ? {
                    ...w,
                    status: outcome === 'approved' ? 'working' : 'queued',
                    updated: 'Just now',
                    thread: [...w.thread, { from: { kind: 'human', id: seed.me }, at: 'Now', via: 'aix', text: `Decided: ${optionLabel}.` }],
                  }
                : w,
            ),
          )
        }
      },
      rules,
      toggleRule: (id) => setRules((list) => list.map((r) => (r.id === id && !r.locked ? { ...r, enabled: !r.enabled } : r))),
      setRuleThreshold: (id, threshold) => setRules((list) => list.map((r) => (r.id === id ? { ...r, threshold } : r))),
      notices,
      dismissNotice: (id) => setNotices((l) => l.filter((n) => n.id !== id)),
      outputs,
      markRead: (id) => setOutputs((list) => list.map((o) => (o.id === id ? { ...o, read: true } : o))),
      openWorkKey,
      openWork,
      undone,
      undoAction: (id) => setUndone((l) => (l.includes(id) ? l : [...l, id])),
      composer,
      composeGoal: (text = '') => setComposer({ open: true, text }),
      closeComposer: () => setComposer((c) => ({ ...c, open: false })),
      flags,
      setFlag: (key, value) => setFlags((f) => ({ ...f, [key]: value })),
      toasts,
      toast,
    }),
    [theme, herdPaused, agents, goals, work, decisions, rules, notices, outputs, openWorkKey, undone, composer, flags, toasts, toast],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
