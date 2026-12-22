import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Hand, Layers, Pencil } from 'lucide-react'
import { agentById, autonomyLevels, me, zoneName } from '../data/mock'
import type { Autonomy, Goal, ZoneId } from '../data/types'
import { useStore } from '../lib/store'
import { useGo } from '../lib/nav'
import { Aurora, GoalPlate } from './art'
import { AutonomyDial, Avatar, Seg, ZoneChip } from './ui'
import { Sheet, SheetBody, SheetFooter, SheetHeader, useSheetClose } from './Sheet'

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

/** Mounted once for the whole app. Opens whenever any screen asks to compose a goal. */
export function NewGoal() {
  const s = useStore()
  if (!s.composer.open) return null
  return (
    <Sheet onClose={s.closeComposer} label="New goal" kind="modal" stage>
      <Composer initial={s.composer.text} />
    </Sheet>
  )
}

const thinkingLines = ['Reading what the company already measures', 'Choosing who should take it', 'Checking which data they may see']

function Composer({ initial }: { initial: string }) {
  const s = useStore()
  const go = useGo()
  const close = useSheetClose()
  const [text, setText] = useState(initial)
  const [step, setStep] = useState<'write' | 'thinking' | 'plan'>(initial.trim().length > 12 ? 'thinking' : 'write')
  const [autonomy, setAutonomy] = useState<Autonomy>(3)
  const [cap, setCap] = useState(2000)
  const [line, setLine] = useState(0)
  const plan = useMemo(() => propose(text), [text])

  useEffect(() => {
    if (step !== 'thinking') return
    setLine(0)
    const a = setTimeout(() => setLine(1), 380)
    const b = setTimeout(() => setLine(2), 720)
    const t = setTimeout(() => setStep('plan'), 1050)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
      clearTimeout(t)
    }
  }, [step])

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
    close()
    go(`/goals/${id}`, { dir: 'forward' })
  }

  return (
    <>
      <Aurora tone={step === 'write' ? 'herd' : plan.zone} className="opacity-50" />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <SheetHeader eyebrow="New goal">
          {step === 'plan' ? (
            <h2 className="font-display text-[30px] leading-[1.06] tracking-[-0.015em]">{text.trim()}</h2>
          ) : (
            <h2 className="font-display text-[30px] leading-[1.06] tracking-[-0.015em]">
              What should be true that <em>is not true today?</em>
            </h2>
          )}
        </SheetHeader>

        {step === 'write' && (
          <>
            <SheetBody>
              <label className="sr-only" htmlFor="goal-text">
                What should be true that is not true today?
              </label>
              <textarea
                id="goal-text"
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                placeholder="Describe the outcome. The agents work out the how."
                className="glass font-display w-full resize-none rounded-[22px] border border-line-strong p-5 text-[24px] leading-snug outline-none placeholder:text-ink-3 focus:border-agent"
              />
              <div className="eyebrow mt-6 mb-2.5">Or start from one of these</div>
              <div className="stagger flex flex-col gap-2">
                {examples.map((e) => (
                  <button key={e} className="glass press flex items-center gap-3 rounded-[18px] border border-line px-4 py-3 text-left text-[15px]" onClick={() => setText(e)}>
                    <span className="flex-1">{e}</span>
                    <ArrowRight size={15} className="shrink-0 text-ink-3" />
                  </button>
                ))}
              </div>
            </SheetBody>
            <SheetFooter>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={close}>
                  Cancel
                </button>
                <button className="btn btn-primary" disabled={text.trim().length < 8} onClick={() => setStep('thinking')}>
                  See the plan <ArrowRight size={15} />
                </button>
              </div>
            </SheetFooter>
          </>
        )}

        {step === 'thinking' && (
          <SheetBody>
            <div className="flex flex-col items-center px-2 py-10 text-center">
              <div className="relative size-40">
                <GoalPlate seed={text} tone={plan.zone} progress={0.2 + line * 0.3} className="size-full rounded-full" />
                <svg viewBox="0 0 100 100" className="orbit absolute -inset-2" aria-hidden>
                  <circle cx="50" cy="50" r="48" fill="none" stroke="var(--agent)" strokeWidth="1" strokeDasharray="40 262" strokeLinecap="round" />
                </svg>
              </div>
              <div className="font-display mt-7 text-[24px] leading-tight">“{text.trim()}”</div>
              <ul className="mt-5 flex flex-col gap-2 text-left text-[14.5px]">
                {thinkingLines.map((l, i) => (
                  <li key={l} className="flex items-center gap-2.5 transition-opacity duration-300" style={{ opacity: i <= line ? 1 : 0.25 }}>
                    {i < line ? <Check size={15} className="text-ok" /> : <span className="live-dot ml-[3px] size-2 rounded-full bg-agent" />}
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </SheetBody>
        )}

        {step === 'plan' && (
          <>
            <SheetBody>
              <button className="muted -mt-1 inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] hover:text-ink" onClick={() => setStep('write')}>
                <Pencil size={13} /> Edit the wording
              </button>

              <div className="stagger mt-5 flex flex-col gap-3">
                <div className="relative overflow-hidden rounded-[22px] border border-line">
                  <GoalPlate seed={text} tone={plan.zone} progress={0.12} className="absolute inset-0 size-full opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0d] via-[#0b0b0d]/70 to-transparent" />
                  <div className="relative p-5">
                    <div className="eyebrow">How we will know</div>
                    <div className="mt-2 text-[14.5px] font-medium">{plan.metric.label}</div>
                    <div className="mt-2 flex items-baseline gap-3">
                      <span className="num text-[44px]">
                        {plan.metric.start}
                        {plan.metric.unit}
                      </span>
                      <ArrowRight size={18} className="text-ink-3" />
                      <span className="num text-[44px] text-ok">
                        {plan.metric.target}
                        {plan.metric.unit}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="glass rounded-[22px] border border-line p-5">
                  <div className="eyebrow mb-3">Who takes it</div>
                  <div className="flex flex-col gap-3">
                    {plan.agentIds.map((id) => (
                      <div key={id} className="flex items-center gap-3">
                        <Avatar who={{ kind: 'agent', id }} size={36} />
                        <span className="min-w-0">
                          <span className="block text-[15px] font-medium">{agentById(id).name}</span>
                          <span className="muted block truncate text-[13px]">{agentById(id).role}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass rounded-[22px] border border-line p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="eyebrow">Data they will use</span>
                    <ZoneChip zone={plan.zone} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {plan.data.map((d) => (
                      <span key={d} className="chip">
                        <Layers size={11} /> {d}
                      </span>
                    ))}
                  </div>
                  <p className="muted mt-3 text-[13.5px]">Everything stays inside the {zoneName(plan.zone)} zone.</p>
                  {plan.bridge && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-human-soft px-3.5 py-3 text-[14px] leading-snug">
                      <Hand size={15} className="mt-0.5 shrink-0 text-human" />
                      <span>
                        <span className="font-medium">One thing will need you:</span> a new bridge for {plan.bridge}. The owner of that data is asked once, then it stays open.
                      </span>
                    </div>
                  )}
                </div>

                <div className="glass rounded-[22px] border border-line p-5">
                  <div className="eyebrow mb-1">How much freedom</div>
                  <AutonomyDial value={autonomy} onChange={setAutonomy} />
                  <p className="muted text-[13.5px] leading-snug">{autonomyLevels[autonomy - 1].detail}</p>
                  <div className="eyebrow mt-5 mb-2.5">Monthly spending cap</div>
                  <Seg label="Monthly cap" value={String(cap)} onChange={(v) => setCap(Number(v))} options={[1000, 2000, 4000].map((v) => ({ id: String(v), label: `$${v.toLocaleString('en-US')}` }))} />
                  <p className="muted mt-2.5 text-[13.5px]">You hear at 80%. Work pauses at 100%.</p>
                </div>

                <div className="glass rounded-[22px] border border-line p-5">
                  <div className="eyebrow mb-3">First week</div>
                  <ul className="flex flex-col gap-2.5">
                    {plan.firstSteps.map((f, i) => (
                      <li key={f} className="flex items-start gap-3 text-[14.5px] leading-snug">
                        <span className="num mt-px w-4 shrink-0 text-[18px] text-ink-3">{i + 1}</span> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </SheetBody>
            <SheetFooter>
              <div className="flex items-center justify-between gap-3">
                <p className="muted text-[12.5px] leading-snug">You can change any of this later. Nothing irreversible happens without you.</p>
                <button className="btn btn-primary h-12 shrink-0 px-6 text-[15px]" onClick={create}>
                  Start the goal
                </button>
              </div>
            </SheetFooter>
          </>
        )}
      </div>
    </>
  )
}
