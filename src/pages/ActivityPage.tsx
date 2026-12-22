import { useState } from 'react'
import { ChevronRight, Hand, ShieldCheck, ShieldX } from 'lucide-react'
import { audit, runsByHour, totals, zoneName } from '../data/mock'
import type { AuditEvent } from '../data/types'
import { useStore } from '../lib/store'
import { Link, useGo } from '../lib/nav'
import { StackedBars } from '../components/charts'
import { Sheet, SheetBody, SheetHeader, useSheetClose } from '../components/Sheet'
import { Avatar, Meter, PageHeader, Section, Seg, Stat, StatBand, ZoneChip, cx, pct, usd, whoName, whoPath } from '../components/ui'

type Filter = 'all' | 'sent to human' | 'blocked'

const outcome = {
  allowed: { label: 'Allowed', chip: 'chip-ok', icon: ShieldCheck },
  blocked: { label: 'Stopped', chip: 'chip-bad', icon: ShieldX },
  'sent to human': { label: 'Sent to a person', chip: 'chip-human', icon: Hand },
} as const

/** The steps the gateway took for one event, told the way the log records them. */
function trace(e: AuditEvent): string[] {
  const who = whoName(e.actor)
  const zone = zoneName(e.zone)
  if (e.actor.kind === 'human')
    return [`${who} signed in with their own account.`, `${who} opened ${e.target}.`, 'The view was written to the append-only log, like every other step.']
  const ask = `${who} asked the gateway to ${e.action.charAt(0).toLowerCase()}${e.action.slice(1)} on ${e.target}.`
  if (e.result === 'blocked')
    return [
      ask,
      `The gateway checked where the target lives. It is outside ${zone} and no declared bridge covers it.`,
      'The request was refused before any data was read.',
      `${who} was told why and finished the work another way. The owner of the data got a notice.`,
    ]
  if (e.result === 'sent to human')
    return [
      ask,
      `The gateway checked the six rules. One applied: ${(e.rule ?? '').toLowerCase()}.`,
      'The action was parked. A decision opened in the inbox and in the Slack channel for the zone.',
      `Everything else ${who} was doing carried on while the question waits.`,
    ]
  return [
    ask,
    `The gateway confirmed the identity of ${who} and that the target is inside ${zone}, or reached over a declared bridge.`,
    'The six rules were checked. None applied.',
    'The action ran and the step was written to the append-only log.',
  ]
}

function EventSheet({ e, onClose }: { e: AuditEvent; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={`${whoName(e.actor)}: ${e.action}`}>
      <EventInside e={e} />
    </Sheet>
  )
}

function EventInside({ e }: { e: AuditEvent }) {
  const go = useGo()
  const close = useSheetClose()
  const o = outcome[e.result]
  // Leave the sheet first, then travel, so the two motions read as one.
  const leave = (to: string) => {
    close()
    window.setTimeout(() => go(to, { dir: 'forward' }), 200)
  }
  return (
    <>
      <SheetHeader
        eyebrow={
          <>
            <span className="mono normal-case">{e.at}</span>
            <span className={cx('chip normal-case tracking-normal', o.chip)}>
              <o.icon size={11} /> {o.label}
            </span>
            <ZoneChip zone={e.zone} />
          </>
        }
      >
        <h2 className="font-display text-[28px] leading-[1.08] tracking-[-0.012em]">
          {whoName(e.actor)}: {e.action.charAt(0).toLowerCase() + e.action.slice(1)}
        </h2>
        <p className="muted mt-1.5 text-[14.5px] leading-snug">On {e.target}</p>
      </SheetHeader>
      <SheetBody>
        <div className="card-flat divide-y divide-line">
          <button className="row" onClick={() => leave(whoPath(e.actor))}>
            <Avatar who={e.actor} size={36} />
            <span className="min-w-0 flex-1">
              <span className="eyebrow block">Who</span>
              <span className="block text-[15px] font-medium">{whoName(e.actor)}</span>
            </span>
            <ChevronRight size={17} className="shrink-0 text-ink-3" />
          </button>
          <button className="row" onClick={() => leave('/data')}>
            <span className="min-w-0 flex-1">
              <span className="eyebrow block">On what</span>
              <span className="block text-[15px] leading-snug font-medium break-words">{e.target}</span>
              <span className="muted block text-[13px]">In the {zoneName(e.zone)} zone</span>
            </span>
            <ChevronRight size={17} className="shrink-0 text-ink-3" />
          </button>
          {e.rule && (
            <button className="row" onClick={() => leave('/guardrails')}>
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-human-soft text-human">
                <Hand size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="eyebrow block">The rule that fired</span>
                <span className="block text-[15px] leading-snug font-medium">{e.rule}</span>
              </span>
              <ChevronRight size={17} className="shrink-0 text-ink-3" />
            </button>
          )}
        </div>

        <h3 className="eyebrow mt-7 mb-3">What happened, step by step</h3>
        <ol className="stagger relative ml-2.5 border-l border-line pl-6">
          {trace(e).map((t, i) => (
            <li key={i} className="relative pb-4 text-[14.5px] leading-snug text-ink-2 last:pb-0">
              <span className="num absolute top-0 -left-[35px] inline-flex size-5 items-center justify-center rounded-full bg-surface-2 text-[13px] text-ink-2">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>

        {e.result === 'sent to human' && (
          <button className="btn btn-primary mt-6" onClick={() => leave('/inbox')}>
            <Hand size={15} /> See what is waiting in the inbox
          </button>
        )}
        <p className="muted mt-6 text-[13px] leading-snug">This record is append-only. Agents cannot edit or remove it, and neither can the person who reads it.</p>
      </SheetBody>
    </>
  )
}

export function ActivityPage() {
  const s = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<AuditEvent | null>(null)
  const rows = audit.filter((e) => filter === 'all' || e.result === filter)
  const runsToday = runsByHour.reduce((n, r) => n + r.auto + r.human, 0)
  const toHuman = runsByHour.reduce((n, r) => n + r.human, 0)
  const maxCost = Math.max(...s.agents.map((a) => a.budgetMonth))

  return (
    <>
      <PageHeader
        eyebrow={`${runsToday.toLocaleString('en-US')} runs today · ${toHuman} went to a person`}
        title={
          <>
            What the herd <em>is doing</em>
          </>
        }
        lead="What the herd is doing, what it costs and what the guardrails stopped. Every line can be traced to the exact step and data."
      />

      <StatBand>
        <Stat label="Runs today" value={runsToday.toLocaleString('en-US')} sub={`${toHuman} went to a person`} />
        <Stat label="Without a person" value={pct(1 - toHuman / runsToday, 1)} tone="ok" sub="target 98%" />
        <Stat label="Median time to decide" value={totals.medianDecisionTime} sub="when a person is asked" />
        <Stat label="Spend this month" value={usd(totals.spendMonth)} sub={`of ${usd(totals.budgetMonth)} budget`} />
      </StatBand>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Section title="Runs per hour, today" hint="Violet: finished by agents. Saffron: sent to a person.">
          <div className="card p-4 lg:p-6">
            <StackedBars data={runsByHour} />
          </div>
        </Section>
        <Section title="Spend by agent" hint="This month, against each cap.">
          <div className="card stagger divide-y divide-line">
            {[...s.agents]
              .sort((a, b) => b.costMonth - a.costMonth)
              .map((a) => (
                <Link key={a.id} to={`/agents/${a.id}`} dir="forward" className="row">
                  <Avatar who={{ kind: 'agent', id: a.id }} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2 text-[14.5px]">
                      <span className="font-medium">{a.name}</span>
                      <span className="muted text-[13px] tabular-nums">
                        <span className="font-medium text-ink">{usd(a.costMonth)}</span> of {usd(a.budgetMonth)}
                      </span>
                    </span>
                    <span className="mt-1.5 block" style={{ maxWidth: `${Math.max(30, (a.budgetMonth / maxCost) * 100)}%` }}>
                      <Meter value={a.costMonth} max={a.budgetMonth} tone={a.costMonth / a.budgetMonth > 0.8 ? 'human' : 'agent'} />
                    </span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-ink-3" />
                </Link>
              ))}
          </div>
        </Section>
      </div>

      <Section title="Audit trail" hint="Append-only. Agents cannot edit it. Open any line to see its steps.">
        <div className="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <Seg
            label="Outcome"
            value={filter}
            onChange={setFilter}
            options={[
              { id: 'all', label: <>Everything <span className="opacity-60">{audit.length}</span></> },
              { id: 'sent to human', label: <>Sent to a person <span className="opacity-60">{audit.filter((e) => e.result === 'sent to human').length}</span></> },
              { id: 'blocked', label: <>Stopped <span className="opacity-60">{audit.filter((e) => e.result === 'blocked').length}</span></> },
            ]}
          />
        </div>
        <div key={filter} className="card stagger divide-y divide-line">
          {rows.map((e) => {
            const o = outcome[e.result]
            return (
              <button key={e.at} className="row items-start lg:items-center" onClick={() => setOpen(e)}>
                <Avatar who={e.actor} size={32} />
                {/* Phone: a stacked row. */}
                <span className="min-w-0 flex-1 lg:hidden">
                  <span className="flex items-center gap-2 text-[12.5px]">
                    <span className="font-medium">{whoName(e.actor)}</span>
                    <span className="mono muted">{e.at}</span>
                  </span>
                  <span className="mt-0.5 block text-[14.5px] leading-snug font-medium">{e.action}</span>
                  <span className="muted block text-[13px] leading-snug break-words">{e.target}</span>
                  <span className={cx('chip mt-2', o.chip)}>
                    <o.icon size={11} /> {o.label}
                  </span>
                </span>
                {/* Desk: the same event as one line. */}
                <span className="hidden min-w-0 flex-1 grid-cols-[84px_92px_minmax(0,1fr)_minmax(0,1.3fr)_150px_150px] items-center gap-3 text-[14px] lg:grid">
                  <span className="mono muted">{e.at}</span>
                  <span className="truncate font-medium">{whoName(e.actor)}</span>
                  <span className="truncate font-medium">{e.action}</span>
                  <span className="truncate text-ink-2">{e.target}</span>
                  <span>
                    <ZoneChip zone={e.zone} />
                  </span>
                  <span>
                    <span className={cx('chip', o.chip)}>
                      <o.icon size={11} /> {o.label}
                    </span>
                  </span>
                </span>
                <ChevronRight size={17} className="mt-1.5 shrink-0 text-ink-3 lg:mt-0" />
              </button>
            )
          })}
          {rows.length === 0 && <div className="muted px-4 py-8 text-center text-[14px]">Nothing of this kind today.</div>}
        </div>
      </Section>

      {open && <EventSheet e={open} onClose={() => setOpen(null)} />}
    </>
  )
}
