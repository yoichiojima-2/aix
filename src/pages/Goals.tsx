import { useParams } from 'react-router-dom'
import { ArrowRight, ChevronRight, Hand, Plus, ShieldCheck } from 'lucide-react'
import { agentById, autonomyLevels, datasetById, humanById, rules, zoneName } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { statusMeta, statusOrder } from '../lib/status'
import { Link } from '../lib/nav'
import { GoalPlate } from '../components/art'
import { LineChart } from '../components/charts'
import { AutonomyDial, Avatar, AvatarStack, BackLink, Meter, PageHeader, Section, Seg, SensitivityChip, ZoneChip, cx, dueText, firstName, healthChip, usd } from '../components/ui'

export function Goals() {
  const s = useStore()
  return (
    <>
      <PageHeader
        eyebrow={`${s.goals.length} goals · ${s.goals.filter((g) => g.health !== 'on-track').length} at risk`}
        title={
          <>
            What should <em>be true</em>
          </>
        }
        lead="You say what should be true. Agents work out the how, inside the freedom and the budget you give each goal."
        actions={
          <button className="btn btn-primary" onClick={() => s.composeGoal()}>
            <Plus size={16} /> New goal
          </button>
        }
      />
      <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
        {s.goals.map((g) => {
          const waiting = s.work.filter((w) => w.goalId === g.id && w.status === 'needs-human').length
          const active = s.work.filter((w) => w.goalId === g.id && (w.status === 'working' || w.status === 'peer-check')).length
          return (
            <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="card press lift group flex flex-col overflow-hidden">
              <div className="stage relative h-44 overflow-hidden">
                <GoalPlate seed={g.id} tone={g.zone} progress={progress(g)} className="absolute inset-0 size-full transition-transform duration-700 group-hover:scale-105" style={{ viewTransitionName: `plate-${g.id}` }} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                <div className="absolute inset-x-4 top-4 flex items-center gap-1.5">
                  <ZoneChip zone={g.zone} />
                  {healthChip(g.health)}
                </div>
                <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3">
                  <div>
                    <div className="text-[12.5px] text-ink-2">{g.metric.label}</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="num text-[44px]">{fmt(g.metric.now, g.metric.unit)}</span>
                      <span className="inline-flex items-center gap-1 text-[13.5px] text-ink-2">
                        <ArrowRight size={13} /> {fmt(g.metric.target, g.metric.unit)}
                      </span>
                    </div>
                  </div>
                  <span className="text-[12.5px] text-ink-2">{dueText(g.due)}</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-[25px] leading-[1.1] tracking-[-0.01em]">{g.title}</h2>
                <p className="muted mt-2 line-clamp-2 text-[14px] leading-snug">{g.why}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 text-[13px]">
                  <AvatarStack whos={[{ kind: 'human', id: g.ownerId }, ...g.agentIds.map((id) => ({ kind: 'agent' as const, id }))]} size={26} />
                  <span className="muted">{active} in progress</span>
                  {waiting > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-human">
                      <Hand size={13} /> {waiting} waiting
                    </span>
                  )}
                  <ChevronRight size={18} className="ml-auto text-ink-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          )
        })}
        <button className="press flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-line-strong p-6 text-center hover:bg-surface-2/50" onClick={() => s.composeGoal()}>
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-ink text-bg">
            <Plus size={22} />
          </span>
          <span>
            <span className="font-display block text-[22px]">Set a new goal</span>
            <span className="muted block text-[14px]">One sentence is enough. The herd plans the rest.</span>
          </span>
        </button>
      </div>
    </>
  )
}

const caps = [1000, 2000, 4000]

export function GoalDetail() {
  const s = useStore()
  const { id } = useParams()
  const g = s.goals.find((x) => x.id === id)
  if (!g) {
    return (
      <div className="py-24 text-center">
        <div className="font-display text-[32px]">This goal does not exist.</div>
        <Link to="/goals" className="btn mt-5">
          Back to goals
        </Link>
      </div>
    )
  }
  const items = s.work.filter((w) => w.goalId === g.id)
  const owner = humanById(g.ownerId)
  // The data this goal draws on, taken from the work done for it. Home zone first, then what comes over a bridge.
  const data = [...new Set(items.flatMap((w) => w.datasetIds))].map(datasetById).sort((a, b) => Number(a.zone !== g.zone) - Number(b.zone !== g.zone))
  const bridged = data.filter((d) => d.zone !== g.zone)
  const p = progress(g)
  const capOptions = [...new Set([...caps, g.budget.cap])].sort((a, b) => a - b)

  return (
    <>
      <BackLink to="/goals">Goals</BackLink>

      <section className="stage grain relative mb-8 overflow-hidden rounded-[32px]">
        <GoalPlate seed={g.id} tone={g.zone} progress={p} rings={18} className="absolute inset-0 size-full" style={{ viewTransitionName: `plate-${g.id}` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0d] via-[#0b0b0d]/70 to-black/25" />
        <div className="relative flex min-h-[400px] flex-col justify-between p-6 lg:min-h-[380px] lg:p-10">
          <div className="flex flex-wrap items-center gap-1.5">
            <ZoneChip zone={g.zone} />
            {healthChip(g.health)}
            <span className="chip">{dueText(g.due)}</span>
          </div>
          <div className="stagger">
            <h1 className="font-display max-w-3xl text-[36px] leading-[1.03] tracking-[-0.018em] lg:text-[52px]">{g.title}</h1>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-2">{g.why}</p>
            <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4">
              <div>
                <div className="eyebrow text-ink-2">{g.metric.label}</div>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="num text-[68px] lg:text-[84px]">{fmt(g.metric.now, g.metric.unit)}</span>
                  <span className="text-[14px] text-ink-2">
                    from {fmt(g.metric.start, g.metric.unit)}
                    <br />
                    target {fmt(g.metric.target, g.metric.unit)}
                  </span>
                </div>
              </div>
              <div className="min-w-[160px] flex-1 pb-2">
                <div className="mb-2 flex items-baseline justify-between text-[13px] text-ink-2">
                  <span>
                    <span className="font-medium text-ink">{Math.round(p * 100)}%</span> of the way
                  </span>
                  <span>{Math.round(p * 18)} of 18 rings</span>
                </div>
                <Meter value={p} max={1} tone={g.health === 'on-track' ? 'ok' : 'human'} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section title="How it is going" hint={g.note}>
            <div className="card p-4 lg:p-6">
              <LineChart data={g.history} target={g.metric.target} unit={g.metric.unit} color={g.health === 'on-track' ? 'var(--agent)' : 'var(--human-bright)'} />
            </div>
          </Section>

          <Section title="Work toward this goal" hint={items.length > 0 ? `${items.length} pieces of work. Agents planned these from the goal.` : undefined} right={items.length > 0 ? <Link to="/board" className="btn btn-sm">Board</Link> : undefined}>
            {items.length === 0 ? (
              <div className="card-flat p-6">
                <div className="flex items-center gap-2.5 text-[15px] font-medium">
                  <span className="live-dot size-2.5 rounded-full bg-agent" /> The team is planning
                </div>
                <p className="muted mt-1.5 text-[14px]">First work items appear here and on the board in a few minutes.</p>
                <div className="mt-4 flex flex-col gap-2">
                  <div className="shimmer h-11 rounded-2xl" />
                  <div className="shimmer h-11 w-[86%] rounded-2xl" />
                  <div className="shimmer h-11 w-[64%] rounded-2xl" />
                </div>
              </div>
            ) : (
              <div className="card stagger divide-y divide-line">
                {statusOrder
                  .flatMap((st) => items.filter((w) => w.status === st))
                  .sort((a, b) => Number(b.status === 'needs-human') - Number(a.status === 'needs-human'))
                  .map((w) => (
                    <button key={w.key} onClick={() => s.openWork(w.key)} className="row">
                      <Avatar who={w.assignee} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{w.title}</span>
                        <span className="muted mono">{w.key}</span>
                      </span>
                      <span className={cx('chip shrink-0', statusMeta[w.status].chip)}>
                        {w.status === 'needs-human' && <Hand size={11} />}
                        {statusMeta[w.status].label}
                      </span>
                    </button>
                  ))}
              </div>
            )}
          </Section>
        </div>

        <aside className="stagger flex min-w-0 flex-col gap-4 pb-4">
          <div className="card p-5">
            <div className="eyebrow mb-3">Team</div>
            <div className="-mx-2 flex flex-col">
              <Link to={`/people/${owner.id}`} dir="forward" className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-2">
                <Avatar who={{ kind: 'human', id: owner.id }} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] font-medium">{owner.name}</div>
                  <div className="muted truncate text-[12.5px]">Owns the goal · {owner.title}</div>
                </div>
                <ChevronRight size={16} className="text-ink-3" />
              </Link>
              {g.agentIds.map((aid) => {
                const a = agentById(aid)
                return (
                  <Link key={aid} to={`/agents/${aid}`} dir="forward" className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-2">
                    <Avatar who={{ kind: 'agent', id: aid }} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-medium">{a.name}</div>
                      <div className="muted truncate text-[12.5px]">{a.role}</div>
                    </div>
                    <ChevronRight size={16} className="text-ink-3" />
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">Data it draws on</span>
              <ZoneChip zone={g.zone} />
            </div>
            {data.length === 0 ? (
              <p className="muted text-[14px]">Nothing yet. The team asks for data as it plans.</p>
            ) : (
              <div className="-mx-2 flex flex-col">
                {data.map((d) => (
                  <Link key={d.id} to={`/data/${d.id}`} dir="forward" className="flex items-center gap-2 rounded-2xl px-2 py-2 text-[14px] transition-colors hover:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{d.name}</span>
                      {d.zone !== g.zone && (
                        <span className="inline-flex items-center gap-1 text-[12.5px] text-agent">
                          <ShieldCheck size={12} /> over a bridge from {zoneName(d.zone)}
                        </span>
                      )}
                    </span>
                    <SensitivityChip level={d.sensitivity} />
                  </Link>
                ))}
              </div>
            )}
            <p className="muted mt-3 text-[13px] leading-snug">
              {bridged.length === 0 ? `Everything stays inside the ${zoneName(g.zone)} zone.` : 'The rest of the company’s data is invisible to this team.'}
            </p>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-1">Freedom on this goal</div>
            <AutonomyDial
              value={g.autonomy}
              onChange={(v) => {
                s.updateGoal(g.id, { autonomy: v })
                s.toast(`Freedom set to “${autonomyLevels[v - 1].name}” for this goal`)
              }}
            />
            <p className="muted text-[13px] leading-snug">{autonomyLevels[g.autonomy - 1].detail}</p>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-3">Budget this month</div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="num text-[34px]">{usd(g.budget.spent)}</span>
              <span className="muted text-[13px]">of {usd(g.budget.cap)}</span>
            </div>
            <Meter value={g.budget.spent} max={g.budget.cap} tone={g.budget.spent / g.budget.cap > 0.8 ? 'human' : 'agent'} />
            <div className="mt-4">
              <Seg
                label="Monthly cap"
                value={String(g.budget.cap)}
                onChange={(v) => {
                  s.updateGoal(g.id, { budget: { ...g.budget, cap: Number(v) } })
                  s.toast(`Cap set to ${usd(Number(v))} a month`)
                }}
                options={capOptions.map((c) => ({ id: String(c), label: usd(c) }))}
              />
            </div>
            <p className="muted mt-3 text-[13px] leading-snug">{firstName(owner.id)} hears at 80%. Work on this goal pauses at 100%.</p>
          </div>

          <Link to="/guardrails" className="card press lift block p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">What will reach a person</span>
              <ChevronRight size={16} className="text-ink-3" />
            </div>
            <ul className="flex flex-col gap-2.5">
              {rules
                .filter((r) => r.enabled)
                .map((r) => (
                  <li key={r.id} className="flex items-start gap-2.5 text-[14px] leading-snug">
                    <Hand size={14} className="mt-0.5 shrink-0 text-human" />
                    <span>
                      {r.name}
                      {r.threshold && <span className="muted"> (over {r.threshold})</span>}
                    </span>
                  </li>
                ))}
            </ul>
            <p className="muted mt-3 text-[13px]">Nothing else interrupts {firstName(owner.id)}.</p>
          </Link>
        </aside>
      </div>
    </>
  )
}
