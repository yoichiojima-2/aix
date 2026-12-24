import { useParams } from 'react-router-dom'
import { ArrowRight, ChevronRight, Hand, Plus, ShieldCheck } from 'lucide-react'
import { agentById, autonomyLevels, datasetById, humanById, rules, zoneName } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { statusMeta, statusOrder } from '../lib/status'
import { Link } from '../lib/nav'
import { GoalField, Level } from '../components/art'
import { goalBands, zoneBand } from '../lib/dusk'
import { LineChart } from '../components/charts'
import { AutonomyDial, Avatar, AvatarStack, BackLink, Figure, Meter, PageHeader, Section, Seg, SensitivityChip, ZoneChip, cx, dueText, firstName, healthChip, usd } from '../components/ui'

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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {s.goals.map((g) => {
          const waiting = s.work.filter((w) => w.goalId === g.id && w.status === 'needs-human').length
          const active = s.work.filter((w) => w.goalId === g.id && (w.status === 'working' || w.status === 'peer-check')).length
          return (
            <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="card press lift group flex flex-col overflow-hidden">
              <Level value={progress(g)} color={zoneBand(g.zone)} className="m-2 mb-0 h-44 rounded-[22px]" style={{ viewTransitionName: `plate-${g.id}` }}>
                <div className="absolute inset-x-4 top-4 flex items-center gap-1.5">
                  {healthChip(g.health)}
                  <span className="ml-auto text-[12.5px] font-semibold opacity-75">{dueText(g.due)}</span>
                </div>
                <div className="absolute inset-x-5 bottom-4">
                  <div className="text-[12.5px] font-semibold opacity-75">{g.metric.label}</div>
                  <div className="mt-1.5 flex items-baseline gap-2.5">
                    <span className="num text-[44px]"><Figure>{fmt(g.metric.now, g.metric.unit)}</Figure></span>
                    <span className="inline-flex items-center gap-1 text-[13.5px] font-medium opacity-75">
                      <ArrowRight size={13} /> {fmt(g.metric.target, g.metric.unit)}
                    </span>
                  </div>
                </div>
              </Level>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-[19px] leading-[1.22] font-semibold tracking-[-0.015em]">{g.title}</h2>
                <p className="muted mt-2 line-clamp-2 text-[14px] leading-snug">{g.why}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 text-[13px]">
                  <ZoneChip zone={g.zone} />
                  <AvatarStack whos={[{ kind: 'human', id: g.ownerId }, ...g.agentIds.map((id) => ({ kind: 'agent' as const, id }))]} size={26} />
                  <span className="muted">{active} in progress</span>
                  {waiting > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-human">
                      <Hand size={13} /> {waiting} waiting
                    </span>
                  )}
                  <ChevronRight size={18} className="ml-auto text-ink-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          )
        })}
        <button className="press flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-[24px] border border-dashed border-line-strong p-6 text-center hover:bg-tint" onClick={() => s.composeGoal()}>
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-[var(--control)] text-ink shadow-[inset_0_0_0_1px_var(--line)]">
            <Plus size={22} />
          </span>
          <span>
            <span className="block text-[15.5px] font-semibold tracking-[-0.006em]">Set a new goal</span>
            <span className="muted block text-[13px]">One sentence is enough. The herd plans the rest.</span>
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
        <div className="h-section">This goal does not exist.</div>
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
  const bands = goalBands(g, s.work, (aid) => agentById(aid).name)
  const span = Math.abs(g.metric.target - g.metric.start)
  const moved = Math.abs(g.metric.now - g.metric.start)
  const left = Math.max(0, span - moved)
  const names = bands.map((b) => b.label).join(bands.length === 2 ? ' and ' : ', ')

  return (
    <>
      <BackLink to="/goals">Goals</BackLink>

      {/* The goal as one shape that fills toward its target. Each agent's share of the way so far is a band. */}
      <section className="mb-10 grid grid-cols-1 gap-x-10 gap-y-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <ZoneChip zone={g.zone} />
            {healthChip(g.health)}
            <span className="chip">{dueText(g.due)}</span>
          </div>
          <h1 className="h-hero mt-4 max-w-3xl">{g.title}</h1>
          <p className="mt-2.5 max-w-2xl text-[16px] leading-relaxed text-ink-2">{g.why}</p>
          <div className="eyebrow mt-7">{g.metric.label}</div>
          <div className="mt-1 flex flex-wrap items-end gap-x-4 gap-y-1">
            <span className="num -ml-[3px] text-[76px] whitespace-nowrap lg:text-[92px]"><Figure>{fmt(g.metric.now, g.metric.unit)}</Figure></span>
            <span className="pb-2 text-[14.5px] leading-snug text-ink-2 lg:pb-3.5">
              from {fmt(g.metric.start, g.metric.unit)}, target {fmt(g.metric.target, g.metric.unit)}
              <br />
              <span className="font-semibold text-ink">{Math.round(p * 100)}%</span> of the way
            </span>
          </div>
        </div>
        <figure>
          <GoalField
            bands={bands}
            unit={(v) => fmt(v, g.metric.unit)}
            caption={`to go, of ${fmt(Number(span.toFixed(1)), g.metric.unit)}`}
            figure={fmt(Number(left.toFixed(1)), g.metric.unit)}
            label={`Goal progress: ${Math.round(p * 100)}% of the way, in ${bands.length} ${bands.length === 1 ? 'band' : 'bands'}, one per agent`}
            className="h-[300px] lg:h-[330px]"
            style={{ viewTransitionName: `plate-${g.id}` }}
          />
          <figcaption className="mt-3 text-[13.5px] leading-snug text-ink-2">
            {moved > 0 ? (
              <>
                {names} {bands.length === 1 ? 'has' : 'have'} moved it <span className="font-semibold text-ink">{fmt(Number(moved.toFixed(1)), g.metric.unit)}</span> so far, split by the work each has taken on.
                The pale space is what is left.
              </>
            ) : (
              'Nothing has moved yet. The shape fills from the bottom as the goal advances.'
            )}
          </figcaption>
        </figure>
      </section>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section title="How it is going" hint={g.note}>
            <div className="card p-4 lg:p-6">
              <LineChart data={g.history} target={g.metric.target} unit={g.metric.unit} tint={zoneBand(g.zone)} />
            </div>
          </Section>

          <Section title="Work toward this goal" hint={items.length > 0 ? `${items.length} pieces of work. Agents planned these from the goal.` : undefined} right={items.length > 0 ? <Link to="/board" className="btn btn-sm">Board</Link> : undefined}>
            {items.length === 0 ? (
              <div className="card-flat p-6">
                <div className="flex items-center gap-2.5 text-[15px] font-medium">
                  <span className="live-dot size-2.5 rounded-full bg-agent-bright" /> The team is planning
                </div>
                <p className="muted mt-1.5 text-[14px]">First work items appear here and on the board in a few minutes.</p>
                <div className="mt-4 flex flex-col gap-2">
                  <div className="shimmer h-11 rounded-2xl" />
                  <div className="shimmer h-11 w-[86%] rounded-2xl" />
                  <div className="shimmer h-11 w-[64%] rounded-2xl" />
                </div>
              </div>
            ) : (
              <div className="card">
                {statusOrder
                  .flatMap((st) => items.filter((w) => w.status === st))
                  .sort((a, b) => Number(b.status === 'needs-human') - Number(a.status === 'needs-human'))
                  .map((w) => (
                    <button key={w.key} onClick={() => s.openWork(w.key)} className="row">
                      <Avatar who={w.assignee} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[14.5px] leading-snug font-semibold">{w.title}</span>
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

        <aside className="flex min-w-0 flex-col gap-2.5 pb-4">
          <div className="card p-5">
            <div className="eyebrow mb-3">Team</div>
            <div className="-mx-2 flex flex-col">
              <Link to={`/people/${owner.id}`} dir="forward" className="flex items-center gap-3 rounded-[18px] px-2 py-2 transition-colors hover:bg-tint">
                <Avatar who={{ kind: 'human', id: owner.id }} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] font-semibold">{owner.name}</div>
                  <div className="muted truncate text-[12.5px]">Owns the goal · {owner.title}</div>
                </div>
                <ChevronRight size={16} className="text-ink-3" />
              </Link>
              {g.agentIds.map((aid) => {
                const a = agentById(aid)
                return (
                  <Link key={aid} to={`/agents/${aid}`} dir="forward" className="flex items-center gap-3 rounded-[18px] px-2 py-2 transition-colors hover:bg-tint">
                    <Avatar who={{ kind: 'agent', id: aid }} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-semibold">{a.name}</div>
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
                  <Link key={d.id} to={`/data/${d.id}`} dir="forward" className="flex items-center gap-2 rounded-2xl px-2 py-2 text-[14px] transition-colors hover:bg-tint">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{d.name}</span>
                      {d.zone !== g.zone && (
                        <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-3">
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
              <span className="num text-[34px]"><Figure>{usd(g.budget.spent)}</Figure></span>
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
