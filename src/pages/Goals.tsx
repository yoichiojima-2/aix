import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Hand, Plus, ShieldCheck } from 'lucide-react'
import { agentById, autonomyLevels, datasetById, humanById, rules, zoneName } from '../data/mock'
import type { Autonomy } from '../data/types'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { statusMeta, statusOrder } from '../lib/status'
import { openNewGoal } from '../components/Shell'
import { LineChart } from '../components/charts'
import { AutonomyDial, Avatar, AvatarStack, Meter, PageHeader, Section, SensitivityChip, Sparkline, ZoneChip, cx, healthChip, usd, whoName } from '../components/ui'

export function Goals() {
  const s = useStore()
  return (
    <>
      <PageHeader
        title="Goals"
        lead="You say what should be true. Agents work out the how, inside the freedom and the budget you give each goal."
        actions={
          <button className="btn btn-primary" onClick={openNewGoal}>
            <Plus size={15} /> New goal
          </button>
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        {s.goals.map((g) => {
          const waiting = s.work.filter((w) => w.goalId === g.id && w.status === 'needs-human').length
          const active = s.work.filter((w) => w.goalId === g.id && (w.status === 'working' || w.status === 'peer-check')).length
          return (
            <Link key={g.id} to={`/goals/${g.id}`} className="card flex flex-col p-5 transition-shadow hover:shadow-pop">
              <div className="flex items-center gap-1.5">
                <ZoneChip zone={g.zone} />
                {healthChip(g.health)}
                <span className="muted ml-auto text-[12px]">Due {g.due}</span>
              </div>
              <h2 className="mt-3 text-[16px] leading-snug font-semibold tracking-[-0.01em]">{g.title}</h2>
              <p className="muted mt-1 text-[13px]">{g.why}</p>

              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <div className="muted text-[12px]">{g.metric.label}</div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-[28px] leading-none font-semibold tracking-[-0.02em]">{fmt(g.metric.now, g.metric.unit)}</span>
                    <span className="muted inline-flex items-center gap-1 text-[12.5px]">
                      <ArrowRight size={12} /> {fmt(g.metric.target, g.metric.unit)}
                    </span>
                  </div>
                </div>
                <Sparkline data={g.history} width={120} height={38} color={g.health === 'on-track' ? 'var(--ok)' : 'var(--human)'} />
              </div>
              <div className="mt-3">
                <Meter value={progress(g)} max={1} tone={g.health === 'on-track' ? 'ok' : 'human'} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3.5 text-[12.5px]">
                <AvatarStack whos={[{ kind: 'human', id: g.ownerId }, ...g.agentIds.map((id) => ({ kind: 'agent' as const, id }))]} />
                <AutonomyDial value={g.autonomy} compact />
                <span className="muted ml-auto">
                  {active} in progress
                  {waiting > 0 && (
                    <span className="ml-2 font-medium text-human">
                      {waiting} waiting on a person
                    </span>
                  )}
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}

export function GoalDetail() {
  const s = useStore()
  const { id } = useParams()
  const g = s.goals.find((x) => x.id === id)
  const [autonomy, setAutonomy] = useState<Autonomy>(g?.autonomy ?? 3)
  if (!g) {
    return (
      <div className="muted py-20 text-center">
        This goal does not exist.{' '}
        <Link to="/goals" className="underline">
          Back to goals
        </Link>
      </div>
    )
  }
  const items = s.work.filter((w) => w.goalId === g.id)
  const owner = humanById(g.ownerId)
  // The data this goal draws on, taken from the work done for it. Home zone first, then what comes over a bridge.
  const data = [...new Set(items.flatMap((w) => w.datasetIds))]
    .map(datasetById)
    .sort((a, b) => Number(a.zone !== g.zone) - Number(b.zone !== g.zone))
  const bridged = data.filter((d) => d.zone !== g.zone)

  return (
    <>
      <Link to="/goals" className="muted mb-4 inline-flex items-center gap-1.5 text-[13px] hover:text-ink">
        <ArrowLeft size={14} /> Goals
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        <ZoneChip zone={g.zone} />
        {healthChip(g.health)}
        <span className="muted text-[12.5px]">Due {g.due}</span>
      </div>
      <h1 className="max-w-3xl text-[26px] leading-tight font-semibold tracking-[-0.02em]">{g.title}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-ink-2">{g.why}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="card mb-8 p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="eyebrow">{g.metric.label}</div>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="text-[36px] leading-none font-semibold tracking-[-0.03em]">{fmt(g.metric.now, g.metric.unit)}</span>
                  <span className="muted text-[13px]">
                    from {fmt(g.metric.start, g.metric.unit)}, target {fmt(g.metric.target, g.metric.unit)}
                  </span>
                </div>
              </div>
              <div className="text-right text-[13px]">
                <div className="font-semibold">{Math.round(progress(g) * 100)}% of the way</div>
                <div className="muted">{g.note}</div>
              </div>
            </div>
            <div className="mt-4">
              <LineChart data={g.history} target={g.metric.target} unit={g.metric.unit} color={g.health === 'on-track' ? 'var(--agent)' : 'var(--human)'} />
            </div>
          </div>

          <Section title="Work toward this goal" hint={`${items.length} items. Agents planned these from the goal.`}>
            {items.length === 0 ? (
              <div className="card-flat p-5 text-[13.5px]">
                <div className="flex items-center gap-2 font-medium">
                  <span className="live-dot size-2 rounded-full bg-agent" /> The team is planning
                </div>
                <p className="muted mt-1">First work items appear here and on the board in a few minutes.</p>
              </div>
            ) : (
              <div className="card divide-y divide-line">
                {statusOrder
                  .flatMap((st) => items.filter((w) => w.status === st))
                  .sort((a, b) => Number(b.status === 'needs-human') - Number(a.status === 'needs-human'))
                  .map((w) => (
                    <button
                      key={w.key}
                      onClick={() => s.openWork(w.key)}
                      className="row-hover flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left first:rounded-t-xl last:rounded-b-xl"
                    >
                      <span className="mono muted w-[62px] shrink-0">{w.key}</span>
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{w.title}</span>
                      <span className={cx('chip hidden sm:inline-flex', statusMeta[w.status].chip)}>
                        {w.status === 'needs-human' && <Hand size={11} />}
                        {statusMeta[w.status].label}
                      </span>
                      <Avatar who={w.assignee} size={22} />
                    </button>
                  ))}
              </div>
            )}
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <div className="card p-4">
            <div className="eyebrow mb-3">Team</div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <Avatar who={{ kind: 'human', id: owner.id }} size={28} />
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium">{owner.name}</div>
                  <div className="muted truncate text-[12px]">Owns the goal · {owner.title}</div>
                </div>
              </div>
              {g.agentIds.map((id) => {
                const a = agentById(id)
                return (
                  <Link key={id} to={`/agents/${id}`} className="flex items-center gap-2.5 hover:opacity-80">
                    <Avatar who={{ kind: 'agent', id }} size={28} />
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium">{a.name}</div>
                      <div className="muted truncate text-[12px]">{a.role}</div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">Data it draws on</span>
              <ZoneChip zone={g.zone} />
            </div>
            {data.length === 0 ? (
              <p className="muted text-[13px]">Nothing yet. The team asks for data as it plans.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.map((d) => (
                  <li key={d.id} className="flex items-center gap-2 text-[13px]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{d.name}</span>
                      {d.zone !== g.zone && (
                        <span className="inline-flex items-center gap-1 text-[12px] text-agent">
                          <ShieldCheck size={11} /> over a bridge from {zoneName(d.zone)}
                        </span>
                      )}
                    </span>
                    <SensitivityChip level={d.sensitivity} />
                  </li>
                ))}
              </ul>
            )}
            <p className="muted mt-2.5 text-[12.5px]">
              {bridged.length === 0
                ? `Everything stays inside the ${zoneName(g.zone)} zone.`
                : `The rest of the company’s data is invisible to this team.`}
            </p>
          </div>

          <div className="card p-4">
            <div className="eyebrow mb-3">Freedom on this goal</div>
            <AutonomyDial
              value={autonomy}
              onChange={(v) => {
                setAutonomy(v)
                s.toast(`Freedom set to “${autonomyLevels[v - 1].name}” for this goal`)
              }}
            />
            <p className="muted mt-2 text-[12.5px]">{autonomyLevels[autonomy - 1].detail}</p>
          </div>

          <div className="card p-4">
            <div className="eyebrow mb-3">Budget this month</div>
            <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
              <span className="font-semibold">{usd(g.budget.spent)}</span>
              <span className="muted">cap {usd(g.budget.cap)}</span>
            </div>
            <Meter value={g.budget.spent} max={g.budget.cap} tone={g.budget.spent / g.budget.cap > 0.8 ? 'human' : 'agent'} />
            <p className="muted mt-2 text-[12.5px]">{owner.name.split(' ')[0]} hears at 80%. Work on this goal pauses at 100%.</p>
          </div>

          <div className="card p-4">
            <div className="eyebrow mb-3">What will reach a person</div>
            <ul className="flex flex-col gap-2">
              {rules
                .filter((r) => r.enabled)
                .map((r) => (
                  <li key={r.id} className="flex items-start gap-2 text-[13px]">
                    <Hand size={13} className="mt-0.5 shrink-0 text-human" />
                    <span>
                      {r.name}
                      {r.threshold && <span className="muted"> (over {r.threshold})</span>}
                    </span>
                  </li>
                ))}
            </ul>
            <p className="muted mt-2.5 text-[12.5px]">Nothing else interrupts {whoName({ kind: 'human', id: owner.id }).split(' ')[0]}.</p>
          </div>
        </aside>
      </div>
    </>
  )
}
