import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Database, Hand, Sparkles, X } from 'lucide-react'
import { agentById, autonomyLevels, me, zoneName } from '../data/mock'
import type { Autonomy, Goal, ZoneId } from '../data/types'
import { useStore } from '../lib/store'
import { AutonomyDial, Avatar, ZoneChip, cx } from './ui'

const examples = [
  'Cut late deliveries to customers by half before summer',
  'Win back customers who have not ordered in six months',
  'Make sure no invoice goes out with a pricing mistake',
]

interface Proposal {
  zone: ZoneId
  metric: { label: string; unit: string; start: number; target: number; lowerIsBetter?: boolean }
  agentIds: string[]
  data: string[]
  bridge?: string
  firstSteps: string[]
}

/** Stands in for the planning call: an agent turns a sentence into a measurable goal with a team. */
function propose(text: string): Proposal {
  const t = text.toLowerCase()
  if (/(invoice|cash|paid|payment|books|pricing mistake)/.test(t))
    return {
      zone: 'finance',
      metric: { label: 'Invoices corrected after sending', unit: '%', start: 3.8, target: 0.5, lowerIsBetter: true },
      agentIds: ['tally', 'ledger'],
      data: ['Invoices and receipts', 'General ledger'],
      bridge: 'Price book (Sales) as a read-only view',
      firstSteps: ['Measure how often invoices are corrected today', 'Check every draft invoice against the price book', 'Report the causes each Friday'],
    }
  if (/(deliver|stock|supplier|warehouse|late)/.test(t))
    return {
      zone: 'ops',
      metric: { label: 'Customer deliveries that arrive late', unit: '%', start: 11.2, target: 5.5, lowerIsBetter: true },
      agentIds: ['relay', 'atlas'],
      data: ['Stock movements', 'Supplier contracts'],
      firstSteps: ['Find the routes and suppliers behind most late deliveries', 'Warn customers before a delivery slips', 'Propose route and supplier changes'],
    }
  if (/(ticket|support|complain|return)/.test(t))
    return {
      zone: 'support',
      metric: { label: 'Tickets reopened by the customer', unit: '%', start: 14, target: 7, lowerIsBetter: true },
      agentIds: ['harbor'],
      data: ['Support tickets'],
      firstSteps: ['Group reopened tickets by cause', 'Rewrite the five weakest answers', 'Follow up two days after each resolution'],
    }
  return {
    zone: 'sales',
    metric: { label: 'Lapsed customers ordering again', unit: '%', start: 0, target: 15 },
    agentIds: ['scout', 'quill'],
    data: ['Accounts and contacts', 'Order lines'],
    firstSteps: ['List customers with no order in six months', 'Write each one a personal note with a relevant offer', 'Hand warm replies to the account owner'],
  }
}

export function NewGoal({ initial, onClose, onCreated }: { initial: string; onClose: () => void; onCreated: (id: string) => void }) {
  const s = useStore()
  const [text, setText] = useState(initial)
  const [step, setStep] = useState<'write' | 'thinking' | 'plan'>(initial.trim().length > 12 ? 'thinking' : 'write')
  const [autonomy, setAutonomy] = useState<Autonomy>(3)
  const [cap, setCap] = useState(2000)
  const plan = useMemo(() => propose(text), [text])

  useEffect(() => {
    if (step !== 'thinking') return
    const t = setTimeout(() => setStep('plan'), 900)
    return () => clearTimeout(t)
  }, [step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const create = () => {
    const id = `g-new-${Date.now()}`
    const goal: Goal = {
      id,
      title: text.trim(),
      why: 'Set just now. The team is measuring the starting point.',
      zone: plan.zone,
      ownerId: me,
      agentIds: plan.agentIds,
      metric: { ...plan.metric, now: plan.metric.start },
      history: [plan.metric.start, plan.metric.start],
      due: 'Set after the first week',
      health: 'on-track',
      autonomy,
      budget: { spent: 0, cap },
      note: 'Planning. First work items appear on the board within minutes.',
    }
    s.addGoal(goal)
    s.toast(`${plan.agentIds.map((a) => agentById(a).name).join(' and ')} started planning`, 'agent')
    onCreated(id)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-[8vh]" role="dialog" aria-modal="true" aria-label="New goal">
      <div className="fixed inset-0 bg-black/35" onClick={onClose} />
      <div className="rise relative w-full max-w-[640px] rounded-2xl border border-line bg-surface shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <Sparkles size={16} className="text-agent" /> New goal
          </div>
          <button className="btn btn-ghost h-7 px-1.5" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {step === 'write' && (
          <div className="p-5">
            <label className="eyebrow" htmlFor="goal-text">
              What should be true that is not true today?
            </label>
            <textarea
              id="goal-text"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Describe the outcome. The agents work out the how."
              className="mt-2 w-full resize-none rounded-xl border border-line bg-bg p-3 text-[15px] outline-none placeholder:text-ink-3 focus:border-agent"
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {examples.map((e) => (
                <button key={e} className="chip h-7 cursor-pointer px-2.5 hover:bg-surface-3" onClick={() => setText(e)}>
                  {e}
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn" onClick={onClose}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={text.trim().length < 8} onClick={() => setStep('thinking')}>
                See the plan <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {step === 'thinking' && (
          <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
            <span className="live-dot size-3 rounded-full bg-agent" />
            <div className="text-[14px] font-medium">Working out who should take this and what they need</div>
            <div className="muted max-w-sm text-[13px]">“{text.trim()}”</div>
          </div>
        )}

        {step === 'plan' && (
          <div className="p-5">
            <div className="text-[17px] leading-snug font-semibold tracking-[-0.01em]">{text.trim()}</div>
            <button className="muted mt-1 cursor-pointer text-[12.5px] underline-offset-2 hover:underline" onClick={() => setStep('write')}>
              Edit the wording
            </button>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line p-3.5">
                <div className="eyebrow mb-2">How we will know</div>
                <div className="text-[13.5px] font-medium">{plan.metric.label}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-[22px] font-semibold tracking-[-0.02em]">
                    {plan.metric.start}
                    {plan.metric.unit}
                  </span>
                  <ArrowRight size={14} className="text-ink-3" />
                  <span className="text-[22px] font-semibold tracking-[-0.02em] text-ok">
                    {plan.metric.target}
                    {plan.metric.unit}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-line p-3.5">
                <div className="eyebrow mb-2">Who takes it</div>
                <div className="flex flex-col gap-2">
                  {plan.agentIds.map((id) => (
                    <div key={id} className="flex items-center gap-2 text-[13.5px]">
                      <Avatar who={{ kind: 'agent', id }} size={22} />
                      <span className="font-medium">{agentById(id).name}</span>
                      <span className="muted">{agentById(id).role}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-line p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="eyebrow">Data they will use</span>
                <ZoneChip zone={plan.zone} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {plan.data.map((d) => (
                  <span key={d} className="chip">
                    <Database size={11} /> {d}
                  </span>
                ))}
              </div>
              <p className="muted mt-2 text-[12.5px]">Everything stays inside the {zoneName(plan.zone)} zone.</p>
              {plan.bridge && (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-human-soft px-3 py-2 text-[13px]">
                  <Hand size={14} className="mt-0.5 shrink-0 text-human" />
                  <span>
                    <span className="font-medium">One thing will need you:</span> a new bridge for {plan.bridge}. The owner of that data is asked
                    once, then it stays open.
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line p-3.5">
                <div className="eyebrow mb-2">How much freedom</div>
                <AutonomyDial value={autonomy} onChange={setAutonomy} />
                <p className="muted mt-1.5 text-[12.5px]">{autonomyLevels[autonomy - 1].detail}</p>
              </div>
              <div className="rounded-xl border border-line p-3.5">
                <div className="eyebrow mb-2">Monthly spending cap</div>
                <div className="flex items-center gap-1.5">
                  {[1000, 2000, 4000].map((v) => (
                    <button key={v} onClick={() => setCap(v)} className={cx('btn h-8 flex-1', cap === v && 'btn-primary')}>
                      ${v.toLocaleString('en-US')}
                    </button>
                  ))}
                </div>
                <p className="muted mt-1.5 text-[12.5px]">Agents stop and tell you at 80% of the cap.</p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-surface-2 p-3.5">
              <div className="eyebrow mb-2">First week</div>
              <ul className="flex flex-col gap-1.5">
                {plan.firstSteps.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[13.5px]">
                    <Check size={14} className="mt-0.5 shrink-0 text-ink-3" /> {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <p className="muted text-[12.5px]">You can change any of this later. Nothing irreversible happens without you.</p>
              <button className="btn btn-primary shrink-0" onClick={create}>
                Start the goal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
