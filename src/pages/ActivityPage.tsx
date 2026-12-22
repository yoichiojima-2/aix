import { useState } from 'react'
import { audit, runsByHour, totals } from '../data/mock'
import { useStore } from '../lib/store'
import { StackedBars } from '../components/charts'
import { Avatar, Meter, PageHeader, Section, Stat, ZoneChip, cx, pct, usd, whoName } from '../components/ui'

type Filter = 'all' | 'sent to human' | 'blocked'

export function ActivityPage() {
  const s = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const rows = audit.filter((e) => filter === 'all' || e.result === filter)
  const runsToday = runsByHour.reduce((n, r) => n + r.auto + r.human, 0)
  const toHuman = runsByHour.reduce((n, r) => n + r.human, 0)
  const maxCost = Math.max(...s.agents.map((a) => a.budgetMonth))

  return (
    <>
      <PageHeader title="Activity" lead="What the herd is doing, what it costs and what the guardrails stopped. Every line can be traced to the exact step and data." />

      <div className="card mb-6 grid grid-cols-2 gap-5 p-5 md:grid-cols-4">
        <Stat label="Runs today" value={runsToday.toLocaleString('en-US')} sub={`${toHuman} went to a person`} />
        <Stat label="Without a person" value={pct(1 - toHuman / runsToday, 1)} tone="ok" sub="target 98%" />
        <Stat label="Median time to decide" value={totals.medianDecisionTime} sub="when a person is asked" />
        <Stat label="Spend this month" value={usd(totals.spendMonth)} sub={`of ${usd(totals.budgetMonth)} budget`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Section title="Runs per hour, today" hint="Iris: finished by agents. Amber: sent to a person.">
          <div className="card p-4">
            <StackedBars data={runsByHour} />
          </div>
        </Section>
        <Section title="Spend by agent" hint="This month, against each cap">
          <div className="card flex flex-col gap-2.5 p-4">
            {[...s.agents]
              .sort((a, b) => b.costMonth - a.costMonth)
              .map((a) => (
                <div key={a.id} className="flex items-center gap-2.5 text-[12.5px]">
                  <Avatar who={{ kind: 'agent', id: a.id }} size={20} />
                  <span className="w-[52px] shrink-0 font-medium">{a.name}</span>
                  <span className="flex-1" style={{ maxWidth: `${(a.budgetMonth / maxCost) * 100}%` }}>
                    <Meter value={a.costMonth} max={a.budgetMonth} tone={a.costMonth / a.budgetMonth > 0.8 ? 'human' : 'agent'} />
                  </span>
                  <span className="muted ml-auto w-[44px] shrink-0 text-right tabular-nums">{usd(a.costMonth)}</span>
                </div>
              ))}
          </div>
        </Section>
      </div>

      <Section
        title="Audit trail"
        hint="Append-only. Agents cannot edit it."
        right={
          <div className="inline-flex gap-1 rounded-lg border border-line bg-surface p-0.5">
            {(
              [
                ['all', 'Everything'],
                ['sent to human', 'Sent to a person'],
                ['blocked', 'Stopped'],
              ] as [Filter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={cx('h-7 cursor-pointer rounded-md px-2.5 text-[12.5px] font-medium', filter === id ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-surface-2')}
              >
                {label}
              </button>
            ))}
          </div>
        }
      >
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11.5px] tracking-wide text-ink-3 uppercase">
                <th className="px-4 py-2.5 font-semibold">Time</th>
                <th className="px-3 py-2.5 font-semibold">Who</th>
                <th className="px-3 py-2.5 font-semibold">Did</th>
                <th className="px-3 py-2.5 font-semibold">On</th>
                <th className="px-3 py-2.5 font-semibold">Zone</th>
                <th className="px-4 py-2.5 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((e, i) => (
                <tr key={i} className="row-hover">
                  <td className="mono muted px-4 py-2.5 whitespace-nowrap">{e.at}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <Avatar who={e.actor} size={20} /> {whoName(e.actor)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-medium whitespace-nowrap">{e.action}</td>
                  <td className="px-3 py-2.5 text-ink-2">{e.target}</td>
                  <td className="px-3 py-2.5">
                    <ZoneChip zone={e.zone} />
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={cx('chip', e.result === 'allowed' ? 'chip-ok' : e.result === 'blocked' ? 'chip-bad' : 'chip-human')}>
                      {e.result === 'allowed' ? 'Allowed' : e.result === 'blocked' ? 'Stopped' : 'Sent to a person'}
                    </span>
                    {e.rule && <div className="muted mt-1 text-[12px]">{e.rule}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  )
}
