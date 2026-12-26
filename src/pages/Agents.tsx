import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Check, ChevronRight, Fingerprint, Hand, Pause, Play, ShieldCheck, Wrench, X } from 'lucide-react'
import { autonomyLevels, bridges, datasets, humanById, humans, zoneName } from '../data/mock'
import { toolInfo } from '../data/tools'
import type { Agent } from '../data/types'
import { useStore } from '../lib/store'
import { statusMeta, agentState } from '../lib/status'
import { Link, useGo } from '../lib/nav'
import { Sheet, SheetBody, SheetHeader, useSheetClose } from '../components/Sheet'
import {
  AutonomyDial,
  Avatar,
  BackLink,
  Dot,
  Meter,
  PageHeader,
  Section,
  Seg,
  SensitivityChip,
  Sparkline,
  Stat,
  StatBand,
  Switch,
  ZoneChip,
  cx,
  firstName,
  pct,
  usd,
  Figure,
} from '../components/ui'
import { agentBand, zoneBand, zoneOrder } from '../lib/dusk'
import { GoalField, ShareBar } from '../components/art'

/** One line that says what an agent is doing this minute. */
function StateLine({ a }: { a: Agent }) {
  const s = useStore()
  const state = agentState(s, a)
  const item = s.work.find((w) => w.key === a.currentWork)
  if (state === 'paused')
    return (
      <span className="flex min-w-0 items-center gap-2 text-bad">
        <Dot tone="bad" /> <span className="truncate">Paused. Its work is parked.</span>
      </span>
    )
  if (state === 'working')
    return (
      <span className="flex min-w-0 items-center gap-2">
        <Dot tone="ok" live />
        <span className="truncate">Now: {item ? item.title : a.currentWork}</span>
      </span>
    )
  if (state === 'waiting')
    return (
      <span className="flex min-w-0 items-center gap-2 text-human">
        <Dot tone="human" />
        <span className="truncate">Waiting for a person on {a.currentWork}</span>
      </span>
    )
  return (
    <span className="muted flex min-w-0 items-center gap-2">
      <Dot tone="idle" /> <span className="truncate">Idle, watching for new work</span>
    </span>
  )
}

export function Agents() {
  const s = useStore()
  const totalCost = s.agents.reduce((n, a) => n + a.costMonth, 0)
  const done = s.agents.reduce((n, a) => n + a.done7d, 0)
  const working = s.herdPaused ? 0 : s.agents.filter((a) => a.state === 'working').length
  return (
    <>
      <PageHeader
        eyebrow={`${s.agents.length} agents · ${working} working right now`}
        title={
          <>
            Your <em>AI employees</em>
          </>
        }
        lead="Each has a job, a human sponsor, a zone it lives in and a budget. Squares are agents, circles are people."
      />

      <StatBand>
        <Stat label="On the team" value={s.agents.length} sub={`${working} working right now`} />
        <Stat label="Finished, 7 days" value={done.toLocaleString('en-US')} sub="pieces of work" />
        <Stat label="Passed peer check" value="96.2%" sub="first time, by a second agent" tone="ok" />
        <Stat label="Cost this month" value={usd(totalCost)} sub="about 3% of the same work by hand" />
      </StatBand>

      {/* The one gradation on this screen: the week's finished work, a band per team. */}
      <ShareBar
        className="mb-11"
        title="Finished in 7 days, by team"
        total={done.toLocaleString('en-US')}
        parts={zoneOrder.map((z) => ({ id: z, label: zoneName(z).split(' ')[0], color: zoneBand(z), value: s.agents.filter((a) => a.zone === z).reduce((n, a) => n + a.done7d, 0) }))}
      />

      <div className="mb-10 grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {s.agents.map((a) => {
          const paused = s.herdPaused || a.state === 'paused'
          return (
            <Link key={a.id} to={`/agents/${a.id}`} dir="forward" className={cx('card press lift group flex flex-col p-5', paused && 'opacity-75')}>
              <div className="flex items-start gap-4">
                <Avatar who={{ kind: 'agent', id: a.id }} size={48} style={{ viewTransitionName: `agent-${a.id}` }} />
                <div className="min-w-0 flex-1">
                  <div className="text-[17px] leading-none font-semibold tracking-[-0.015em]">{a.name}</div>
                  <div className="muted mt-1.5 truncate text-[13.5px]">{a.role}</div>
                </div>
                <ChevronRight size={18} className="mt-1 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="mt-4 flex min-w-0 items-center gap-2 text-[13.5px]">
                <div className="min-w-0 flex-1">
                  <StateLine a={a} />
                </div>
                <ZoneChip zone={a.zone} />
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                <div>
                  <div className="num text-[26px]">{a.done7d}</div>
                  <div className="muted mt-1 text-[12px] leading-tight">done in 7 days</div>
                </div>
                <div>
                  <div className="num text-[26px]"><Figure>{pct(a.selfServed)}</Figure></div>
                  <div className="muted mt-1 text-[12px] leading-tight">without a person</div>
                </div>
                <div>
                  <div className={cx('num text-[26px]', a.costMonth / a.budgetMonth > 0.8 && 'text-human')}>{pct(a.costMonth / a.budgetMonth)}</div>
                  <div className="muted mt-1 text-[12px] leading-tight">of its budget</div>
                </div>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                <AutonomyDial value={a.autonomy} compact />
                <span className="muted inline-flex shrink-0 items-center gap-2 text-[12.5px]">
                  {firstName(a.sponsorId)} <Avatar who={{ kind: 'human', id: a.sponsorId }} size={24} />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      <Section title="People" hint="Every agent answers to one of them. Open a person to see what they own and what waits on them.">
        <div className="card">
          {humans.map((h) => {
            const sponsored = s.agents.filter((a) => a.sponsorId === h.id)
            const waiting =
              s.decisions.filter((d) => d.status === 'open' && d.forId === h.id).length +
              s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask && w.assignee.kind === 'human' && w.assignee.id === h.id).length
            return (
              <Link key={h.id} to={`/people/${h.id}`} dir="forward" className="row">
                <Avatar who={{ kind: 'human', id: h.id }} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{h.name}</span>
                  <span className="muted block truncate text-[13px]">
                    {h.title}
                    {sponsored.length > 0 && ` · sponsors ${sponsored.map((a) => a.name).join(', ')}`}
                  </span>
                </span>
                {waiting > 0 && (
                  <span className="chip chip-human shrink-0">
                    <Hand size={11} /> {waiting}
                  </span>
                )}
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </Link>
            )
          })}
        </div>
      </Section>
    </>
  )
}

/** What one tool lets this agent do, what is checked on every call, and the switch to withhold it. */
function ToolSheet({ agent, name, onClose }: { agent: Agent; name: string; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={`${name}, a tool ${agent.name} may use`} kind="modal">
      <ToolInside agent={agent} name={name} />
    </Sheet>
  )
}

function ToolInside({ agent, name }: { agent: Agent; name: string }) {
  const s = useStore()
  const go = useGo()
  const close = useSheetClose()
  const t = toolInfo(name)
  const key = `agent:${agent.id}:tool:${name}`
  const allowed = s.flags[key] !== false
  return (
    <>
      <SheetHeader eyebrow={`${t.kind} · tool for ${agent.name}`}>
        <h2 className="text-[19px] leading-[1.2] font-semibold tracking-[-0.015em]">{name}</h2>
      </SheetHeader>
      <SheetBody>
        <div className="card-flat flex items-center gap-4 p-4">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">{allowed ? `${agent.name} may use this tool` : `Withheld from ${agent.name}`}</span>
            <span className="muted block text-[13px] leading-snug">
              {allowed ? 'Switch it off and work that needs it waits for a person.' : 'Work that needs it now stops and asks. Switch it back on at any time.'}
            </span>
          </span>
          <Switch
            checked={allowed}
            label={`Allow ${name} for ${agent.name}`}
            onChange={(v) => {
              s.setFlag(key, v)
              s.toast(v ? `${agent.name} may use ${name} again` : `${name} is withheld from ${agent.name}`, v ? 'ok' : 'bad')
            }}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6">
          <div className="py-2.5 pr-4">
            <div className="eyebrow mb-1.5">Last used</div>
            <div className="text-[15px] font-medium">{t.lastUsed}</div>
          </div>
          <div className="py-2.5 pr-4">
            <div className="eyebrow mb-1.5">Calls, 7 days</div>
            <div className="num text-[26px]">{t.calls7d.toLocaleString('en-US')}</div>
          </div>
        </div>

        <h3 className="eyebrow mt-7 mb-3">What it may do</h3>
        <ul className="flex flex-col gap-2.5">
          {t.may.map((m) => (
            <li key={m} className="flex items-start gap-3 text-[15px] leading-snug">
              <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                <Check size={12} strokeWidth={3} />
              </span>
              {m}
            </li>
          ))}
          <li className="flex items-start gap-3 text-[15px] leading-snug text-ink-2">
            <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-3 text-ink-2">
              <X size={12} strokeWidth={3} />
            </span>
            <span>
              <span className="font-medium text-ink">Never:</span> {t.mayNot.charAt(0).toLowerCase() + t.mayNot.slice(1)}
            </span>
          </li>
        </ul>

        <h3 className="eyebrow mt-7 mb-3">What the gateway checks</h3>
        <div className="flex items-start gap-3 rounded-[20px] bg-agent-soft p-4 text-[14.5px] leading-snug">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-agent" />
          <span>{t.gateway}</span>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {t.connectionId && (
            <button
              className="btn"
              onClick={() => {
                close()
                window.setTimeout(() => go(`/connections/${t.connectionId}`, { dir: 'forward' }), 200)
              }}
            >
              Open the connection <ChevronRight size={15} />
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              close()
              window.setTimeout(() => go('/guardrails', { dir: 'forward' }), 200)
            }}
          >
            See the six rules <ChevronRight size={15} />
          </button>
        </div>
      </SheetBody>
    </>
  )
}

const caps = [300, 600, 900, 1200, 1800]

export function AgentDetail() {
  const s = useStore()
  const { id } = useParams()
  const [tool, setTool] = useState<string | null>(null)
  const a = s.agents.find((x) => x.id === id)
  if (!a) {
    return (
      <div className="py-24 text-center">
        <div className="h-section">This agent does not exist.</div>
        <Link to="/agents" className="btn mt-5">
          Back to agents
        </Link>
      </div>
    )
  }
  const sponsor = humanById(a.sponsorId)
  const paused = a.state === 'paused'
  const reads = datasets.filter((d) => d.readers.includes(a.id))
  const viaBridge = reads.filter((d) => d.zone !== a.zone)
  const usedBridges = bridges.filter((b) => b.to === a.zone && viaBridge.some((d) => d.zone === b.from))
  const myWork = s.work.filter((w) => w.assignee.kind === 'agent' && w.assignee.id === a.id)
  const capOptions = [...new Set([...caps, a.budgetMonth])].sort((x, y) => x - y)
  const over = a.costMonth / a.budgetMonth > 0.8
  // The week's finished work as one shape: what the agent carried on its own, and the pale space that needed a person.
  const ownDone = Math.round(a.done7d * a.selfServed)
  const ownShare = a.done7d ? ownDone / a.done7d : 0

  return (
    <>
      <BackLink to="/agents">Agents</BackLink>

      {/* The agent sits on the ground. Its colour is in its mark and in the shape its week of work fills. */}
      <section className="mb-11 grid grid-cols-1 gap-x-10 gap-y-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <Avatar who={{ kind: 'agent', id: a.id }} size={64} style={{ viewTransitionName: `agent-${a.id}` }} />
            <button
              className={cx('btn shrink-0', paused && 'btn-primary')}
              onClick={() => {
                s.toggleAgentPaused(a.id)
                s.toast(paused ? `${a.name} resumed where it stopped` : `${a.name} is paused. Its work is parked.`, paused ? 'ok' : 'bad')
              }}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />} {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <ZoneChip zone={a.zone} />
              <span className="chip">{autonomyLevels[a.autonomy - 1].name}</span>
            </div>
            <h1 className="h-hero mt-3">{a.name}</h1>
            <div className="mt-1.5 text-[15px] text-ink-3">
              {a.role} · sponsored by {sponsor.name}
            </div>
            <div className="mt-3 flex min-w-0 text-[14px]">
              <StateLine a={a} />
            </div>
            <p className="mt-5 max-w-xl text-[15.5px] leading-[1.5] text-ink-2">“{a.charter}”</p>
          </div>
        </div>
        <GoalField
          bands={[{ id: a.id, label: 'Finished on its own', share: ownShare, color: agentBand(a.id), amount: ownDone }]}
          unit={(v) => String(v)}
          caption="Needed a person"
          figure={a.done7d - ownDone}
          label={`${a.name} finished ${a.done7d} pieces of work in 7 days: ${ownDone} on its own, ${a.done7d - ownDone} that needed a person`}
          className="h-[230px] lg:h-[250px]"
        />
      </section>

      <StatBand>
        <Stat label="Done, 7 days" value={a.done7d} sub="pieces of work" />
        <Stat label="Without a person" value={pct(a.selfServed)} tone={a.selfServed > 0.9 ? 'ok' : undefined} sub="finished on its own" />
        <Stat label="Passed peer check" value={pct(a.quality)} sub="first time" />
        <div className="min-w-0">
          <div className="eyebrow">Trend, 10 weeks</div>
          <div className="mt-3">
            <Sparkline data={a.trend} width={120} height={44} />
          </div>
        </div>
      </StatBand>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section title="What it can see" hint={`Lives in ${zoneName(a.zone)}. Everything outside is invisible unless a bridge says otherwise.`}>
            {reads.length === 0 ? (
              <div className="card-flat muted p-5 text-[14.5px]">No data access. {a.name} works only with what people hand it.</div>
            ) : (
              <div className="card">
                {reads.map((d) => (
                  <Link key={d.id} to={`/data/${d.id}`} dir="forward" className="row items-start">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{d.name}</span>
                      <span className="mono muted block truncate">{d.path}</span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        <span className="chip">{d.writers.includes(a.id) ? 'Read and write' : 'Read only'}</span>
                        <SensitivityChip level={d.sensitivity} />
                        {d.zone !== a.zone && (
                          <span className="chip chip-agent">
                            <ShieldCheck size={11} /> bridge from {zoneName(d.zone)}
                          </span>
                        )}
                      </span>
                    </span>
                    <ChevronRight size={17} className="mt-1 shrink-0 text-ink-3" />
                  </Link>
                ))}
              </div>
            )}
            {usedBridges.length > 0 && (
              <p className="muted mt-3 text-[13.5px] leading-snug">
                Bridges in use: {usedBridges.map((b) => b.what.toLowerCase()).join('; ')}.{' '}
                <Link to="/data" className="font-medium text-ink underline underline-offset-2">
                  See the zone map
                </Link>
              </p>
            )}
          </Section>

          <Section title="Recent work" hint={myWork.length > 0 ? `${myWork.length} pieces of work on the board.` : undefined}>
            {myWork.length === 0 ? (
              <div className="card-flat muted p-5 text-[14.5px]">Nothing on the board right now. {a.name} is watching for new work.</div>
            ) : (
              <div className="card">
                {myWork.map((w) => (
                  <button key={w.key} onClick={() => s.openWork(w.key)} className="row">
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{w.title}</span>
                      <span className="muted mono">
                        {w.key} · {w.updated}
                      </span>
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

        <aside className="flex min-w-0 flex-col gap-4 pb-4">
          <div className="card p-5">
            <div className="eyebrow mb-1">Freedom</div>
            <AutonomyDial
              value={a.autonomy}
              onChange={(v) => {
                s.setAgentAutonomy(a.id, v)
                s.toast(`${a.name} is now on “${autonomyLevels[v - 1].name}”`)
              }}
            />
            <p className="muted text-[13px] leading-snug">{autonomyLevels[a.autonomy - 1].detail}</p>
            <div className="-mx-2 mt-3 flex flex-col">
              {autonomyLevels.map((l) => (
                <button
                  key={l.level}
                  aria-pressed={l.level === a.autonomy}
                  onClick={() => {
                    if (l.level === a.autonomy) return
                    s.setAgentAutonomy(a.id, l.level)
                    s.toast(`${a.name} is now on “${l.name}”`)
                  }}
                  className={cx(
                    'flex min-h-[44px] cursor-pointer items-center gap-3 rounded-2xl px-2 text-left text-[13.5px] transition-colors hover:bg-tint',
                    l.level === a.autonomy ? 'text-ink' : 'text-ink-3',
                  )}
                >
                  <span className="num w-4 shrink-0 text-[18px]">{l.level}</span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{l.name}</span> <span className="text-ink-3">· {l.short}</span>
                  </span>
                  {l.level === a.autonomy && <Check size={15} className="shrink-0 text-agent" />}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-3">Sponsor</div>
            <Link to={`/people/${sponsor.id}`} dir="forward" className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-tint">
              <Avatar who={{ kind: 'human', id: sponsor.id }} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-medium">{sponsor.name}</span>
                <span className="muted block truncate text-[12.5px]">{sponsor.title}</span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-ink-3" />
            </Link>
            <p className="muted mt-3 text-[13px] leading-snug">
              Accountable for what {a.name} does. If {firstName(sponsor.id)} changes role or leaves, {a.name} pauses until a new sponsor is named.
            </p>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-2">Tools it may use</div>
            <div className="-mx-2 flex flex-col">
              {a.tools.map((t) => {
                const allowed = s.flags[`agent:${a.id}:tool:${t}`] !== false
                return (
                  <button
                    key={t}
                    onClick={() => setTool(t)}
                    className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-2xl px-2 py-1.5 text-left text-[14.5px] transition-colors hover:bg-tint"
                  >
                    <Wrench size={15} className={cx('shrink-0', allowed ? 'text-ink-3' : 'text-bad')} />
                    <span className={cx('min-w-0 flex-1 truncate', !allowed && 'text-ink-3 line-through')}>{t}</span>
                    {!allowed && <span className="chip chip-bad shrink-0">Withheld</span>}
                    <ChevronRight size={16} className="shrink-0 text-ink-3" />
                  </button>
                )
              })}
            </div>
            <p className="muted mt-3 text-[13px] leading-snug">Every tool call passes the gateway, where the six rules are checked.</p>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-3">Budget this month</div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className={cx('num text-[34px]', over && 'text-human')}><Figure>{usd(a.costMonth)}</Figure></span>
              <span className="muted text-[13px]">of {usd(a.budgetMonth)}</span>
            </div>
            <Meter value={a.costMonth} max={a.budgetMonth} tone={over ? 'human' : 'agent'} />
            <div className="seg-tight mt-4">
              <Seg
                label="Monthly cap"
                value={String(a.budgetMonth)}
                onChange={(v) => {
                  s.updateAgent(a.id, { budgetMonth: Number(v) })
                  s.toast(`${a.name} may now spend up to ${usd(Number(v))} a month`)
                }}
                options={capOptions.map((c) => ({ id: String(c), label: usd(c) }))}
              />
            </div>
            <p className="muted mt-3 text-[13px] leading-snug">
              {firstName(sponsor.id)} hears at 80%. {a.name} pauses by itself at 100% until the cap is raised.
            </p>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-3">Identity</div>
            <div className="flex items-start gap-3 text-[14px] leading-snug">
              <Fingerprint size={17} className="mt-0.5 shrink-0 text-ink-3" />
              <span>Its own service account, with no shared keys. It can only be granted what {zoneName(a.zone)} holds.</span>
            </div>
            <div className="muted mt-3 text-[13px]">Model: {a.model}</div>
          </div>
        </aside>
      </div>

      {tool && <ToolSheet agent={a} name={tool} onClose={() => setTool(null)} />}
    </>
  )
}
