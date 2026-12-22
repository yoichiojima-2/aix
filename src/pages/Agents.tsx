import { useParams } from 'react-router-dom'
import { Link } from '../lib/nav'
import { ArrowLeft, Pause, Play, Wrench } from 'lucide-react'
import { autonomyLevels, bridges, datasets, humanById, zoneName } from '../data/mock'
import type { Agent } from '../data/types'
import { useStore } from '../lib/store'
import { statusMeta } from '../lib/status'
import { AutonomyDial, Avatar, Meter, PageHeader, Section, SensitivityChip, Sparkline, Stat, ZoneChip, cx, pct, usd } from '../components/ui'

function StateLine({ a }: { a: Agent }) {
  const s = useStore()
  const paused = s.herdPaused || a.state === 'paused'
  const item = s.work.find((w) => w.key === a.currentWork)
  if (paused) return <span className="inline-flex items-center gap-1.5 text-bad"><span className="size-1.5 rounded-full bg-bad" /> Paused</span>
  if (a.state === 'working')
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <span className="live-dot size-1.5 shrink-0 rounded-full bg-ok" />
        <span className="truncate">Now: {item ? item.title : a.currentWork}</span>
      </span>
    )
  if (a.state === 'waiting')
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5 text-human">
        <span className="size-1.5 shrink-0 rounded-full bg-human" />
        <span className="truncate">Waiting for a person on {a.currentWork}</span>
      </span>
    )
  return <span className="muted inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-ink-3" /> Idle, watching for new work</span>
}

export function Agents() {
  const s = useStore()
  const totalCost = s.agents.reduce((n, a) => n + a.costMonth, 0)
  const done = s.agents.reduce((n, a) => n + a.done7d, 0)
  return (
    <>
      <PageHeader
        title="Agents"
        lead="Your AI employees. Each has a job, a human sponsor, a zone it lives in and a budget. Squares are agents, circles are people."
      />
      <div className="card mb-6 grid grid-cols-2 gap-5 p-5 md:grid-cols-4">
        <Stat label="On the team" value={s.agents.length} sub={`${s.agents.filter((a) => a.state === 'working').length} working right now`} />
        <Stat label="Finished, 7 days" value={done.toLocaleString('en-US')} sub="pieces of work" />
        <Stat label="Passed peer check first time" value="96.2%" sub="a second agent verified it" />
        <Stat label="Cost this month" value={usd(totalCost)} sub="about 3% of the same work done by hand" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {s.agents.map((a) => {
          const paused = s.herdPaused || a.state === 'paused'
          return (
            <Link key={a.id} to={`/agents/${a.id}`} className={cx('card flex flex-col p-4 transition-shadow hover:shadow-pop', paused && 'opacity-75')}>
              <div className="flex items-start gap-3">
                <Avatar who={{ kind: 'agent', id: a.id }} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold tracking-[-0.01em]">{a.name}</span>
                    <ZoneChip zone={a.zone} />
                  </div>
                  <div className="muted truncate text-[13px]">{a.role}</div>
                </div>
                <Sparkline data={a.trend} width={64} height={26} />
              </div>
              <div className="mt-3 min-w-0 text-[12.5px]">
                <StateLine a={a} />
              </div>
              <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[12.5px]">
                <div>
                  <div className="muted text-[11.5px]">Done, 7 days</div>
                  <div className="font-semibold">{a.done7d}</div>
                </div>
                <div>
                  <div className="muted text-[11.5px]">Without a person</div>
                  <div className="font-semibold">{pct(a.selfServed)}</div>
                </div>
                <div>
                  <div className="muted text-[11.5px]">Budget used</div>
                  <div className="font-semibold">{pct(a.costMonth / a.budgetMonth)}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-[12px]">
                <AutonomyDial value={a.autonomy} compact />
                <span className="muted inline-flex items-center gap-1.5">
                  Sponsor <Avatar who={{ kind: 'human', id: a.sponsorId }} size={18} />
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}

export function AgentDetail() {
  const s = useStore()
  const { id } = useParams()
  const a = s.agents.find((x) => x.id === id)
  if (!a) {
    return (
      <div className="muted py-20 text-center">
        This agent does not exist.{' '}
        <Link to="/agents" className="underline">
          Back to agents
        </Link>
      </div>
    )
  }
  const sponsor = humanById(a.sponsorId)
  const paused = a.state === 'paused'
  const reads = datasets.filter((d) => d.readers.includes(a.id))
  const viaBridge = reads.filter((d) => d.zone !== a.zone)
  const myWork = s.work.filter((w) => w.assignee.kind === 'agent' && w.assignee.id === a.id)

  return (
    <>
      <Link to="/agents" className="muted mb-4 inline-flex items-center gap-1.5 text-[13px] hover:text-ink">
        <ArrowLeft size={14} /> Agents
      </Link>
      <div className="mb-6 flex flex-wrap items-start gap-4">
        <Avatar who={{ kind: 'agent', id: a.id }} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="h-page">{a.name}</h1>
            <ZoneChip zone={a.zone} />
          </div>
          <div className="text-[14px] text-ink-2">
            {a.role} · sponsored by {sponsor.name}
          </div>
          <div className="mt-1.5 text-[13px]">
            <StateLine a={a} />
          </div>
        </div>
        <button
          className={cx('btn', !paused && 'btn-danger')}
          onClick={() => {
            s.toggleAgentPaused(a.id)
            s.toast(paused ? `${a.name} resumed` : `${a.name} is paused. Its work is parked.`, paused ? 'ok' : 'bad')
          }}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Resume' : 'Pause this agent'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="card mb-8 p-5">
            <div className="eyebrow mb-1.5">Job</div>
            <p className="text-[16px] leading-relaxed font-medium tracking-[-0.005em]">{a.charter}</p>
            <div className="mt-5 grid grid-cols-2 gap-5 border-t border-line pt-5 md:grid-cols-4">
              <Stat label="Done, 7 days" value={a.done7d} />
              <Stat label="Without a person" value={pct(a.selfServed)} tone={a.selfServed > 0.9 ? 'ok' : undefined} />
              <Stat label="Passed peer check" value={pct(a.quality)} />
              <Stat label="Cost this month" value={usd(a.costMonth)} sub={`cap ${usd(a.budgetMonth)}`} />
            </div>
          </div>

          <Section title="What it can see" hint={`Lives in ${zoneName(a.zone)}. Everything outside is invisible unless a bridge says otherwise.`}>
            <div className="card divide-y divide-line">
              {reads.map((d) => (
                <div key={d.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{d.name}</div>
                    <div className="mono muted truncate">{d.path}</div>
                  </div>
                  {d.zone !== a.zone && <span className="chip chip-agent">via bridge from {zoneName(d.zone)}</span>}
                  <span className="chip">{d.writers.includes(a.id) ? 'Read and write' : 'Read only'}</span>
                  <SensitivityChip level={d.sensitivity} />
                </div>
              ))}
              {reads.length === 0 && <div className="muted px-4 py-4 text-[13px]">No data access.</div>}
            </div>
            {viaBridge.length > 0 && (
              <p className="muted mt-2 px-1 text-[12.5px]">
                Bridges in use:{' '}
                {bridges
                  .filter((b) => b.to === a.zone && viaBridge.some((d) => d.zone === b.from))
                  .map((b) => b.what.toLowerCase())
                  .join('; ')}
                .
              </p>
            )}
          </Section>

          <Section title="Recent work">
            <div className="card divide-y divide-line">
              {myWork.map((w) => (
                <button key={w.key} onClick={() => s.openWork(w.key)} className="row-hover flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left first:rounded-t-xl last:rounded-b-xl">
                  <span className="mono muted w-[62px] shrink-0">{w.key}</span>
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{w.title}</span>
                  <span className={cx('chip', statusMeta[w.status].chip)}>{statusMeta[w.status].label}</span>
                </button>
              ))}
            </div>
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <div className="card p-4">
            <div className="eyebrow mb-3">Freedom</div>
            <AutonomyDial
              value={a.autonomy}
              onChange={(v) => {
                s.setAgentAutonomy(a.id, v)
                s.toast(`${a.name} is now on “${autonomyLevels[v - 1].name}”`)
              }}
            />
            <p className="muted mt-2 text-[12.5px]">{autonomyLevels[a.autonomy - 1].detail}</p>
            <div className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3">
              {autonomyLevels.map((l) => (
                <div key={l.level} className={cx('flex items-baseline gap-2 text-[12.5px]', l.level === a.autonomy ? 'text-ink' : 'text-ink-3')}>
                  <span className="w-3 font-mono">{l.level}</span>
                  <span className="font-medium">{l.name}</span>
                  <span className="truncate">{l.short}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <div className="eyebrow mb-3">Sponsor</div>
            <div className="flex items-center gap-2.5">
              <Avatar who={{ kind: 'human', id: sponsor.id }} size={28} />
              <div className="min-w-0">
                <div className="truncate text-[13.5px] font-medium">{sponsor.name}</div>
                <div className="muted truncate text-[12px]">{sponsor.title}</div>
              </div>
            </div>
            <p className="muted mt-2.5 text-[12.5px]">
              Accountable for what {a.name} does. If {sponsor.name.split(' ')[0]} changes role or leaves, {a.name} pauses until a new sponsor is named.
            </p>
          </div>
          <div className="card p-4">
            <div className="eyebrow mb-3">Tools it may use</div>
            <ul className="flex flex-col gap-2">
              {a.tools.map((t) => (
                <li key={t} className="flex items-center gap-2 text-[13px]">
                  <Wrench size={13} className="text-ink-3" /> {t}
                </li>
              ))}
            </ul>
            <p className="muted mt-2.5 text-[12.5px]">Every tool call passes the gateway, where the six rules are checked.</p>
          </div>
          <div className="card p-4">
            <div className="eyebrow mb-3">Budget this month</div>
            <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
              <span className="font-semibold">{usd(a.costMonth)}</span>
              <span className="muted">cap {usd(a.budgetMonth)}</span>
            </div>
            <Meter value={a.costMonth} max={a.budgetMonth} tone={a.costMonth / a.budgetMonth > 0.8 ? 'human' : 'agent'} />
            <p className="muted mt-2 text-[12.5px]">
              {sponsor.name.split(' ')[0]} hears at 80%. {a.name} pauses by itself at 100% until the cap is raised.
            </p>
            <div className="muted mt-3 text-[12.5px]">Model: {a.model}</div>
            <div className="muted text-[12.5px]">Identity: its own service account, no shared keys</div>
          </div>
        </aside>
      </div>
    </>
  )
}
