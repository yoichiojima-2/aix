import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowRight, Bell, Check, ChevronRight, CircleHelp, Hand, Moon, Settings2, ShieldCheck, Sun } from 'lucide-react'
import { agentById, bridges, datasets, humans, me, org, zoneName } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Link } from '../lib/nav'
import { Aurora, GoalPlate } from '../components/art'
import { Avatar, BackLink, Dot, Meter, Section, SensitivityChip, ZoneChip, dueText, healthChip } from '../components/ui'

// A person, seen through what they answer for: the goals they own, the agents
// they sponsor, the data they keep, and whatever is waiting on them right now.

function Empty({ children }: { children: ReactNode }) {
  return <div className="card-flat muted p-5 text-[14.5px] leading-snug">{children}</div>
}

export function Person() {
  const s = useStore()
  const { id } = useParams()
  const h = humans.find((x) => x.id === id)
  if (!h) {
    return (
      <div className="py-24 text-center">
        <div className="font-display text-[32px]">This person does not exist.</div>
        <Link to="/agents" className="btn mt-5">
          Back to agents and people
        </Link>
      </div>
    )
  }
  const first = h.name.split(' ')[0]
  const isMe = h.id === me
  const decisions = s.decisions.filter((d) => d.status === 'open' && d.forId === h.id)
  const asks = s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask && w.assignee.kind === 'human' && w.assignee.id === h.id)
  const notices = s.notices.filter((n) => n.forId === h.id)
  const waiting = decisions.length + asks.length
  const goals = s.goals.filter((g) => g.ownerId === h.id)
  const sponsored = s.agents.filter((a) => a.sponsorId === h.id)
  const owned = datasets.filter((d) => d.ownerId === h.id)
  const opened = bridges.filter((b) => b.approvedBy === h.id)

  return (
    <>
      <BackLink to="/agents">Agents and people</BackLink>

      <header className="stage grain relative mb-8 overflow-hidden rounded-[32px] p-6 lg:mb-10 lg:p-10">
        <Aurora tone="human" className="opacity-55" />
        <div className="stagger relative">
        <Avatar who={{ kind: 'human', id: h.id }} size={84} />
        <div className="eyebrow mt-5">
          {org.name}
          {isMe && ' · signed in as you'}
        </div>
        <h1 className="h-page mt-2">{h.name}</h1>
        <p className="lead mt-2">{h.title}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <span className={waiting > 0 ? 'chip chip-human h-8 px-3 text-[13px]' : 'chip chip-ok h-8 px-3 text-[13px]'}>
            {waiting > 0 ? <Hand size={12} /> : <Check size={12} />}
            {waiting > 0 ? `${waiting} waiting on ${first}` : 'Nothing waiting'}
          </span>
          <span className="chip h-8 px-3 text-[13px]">
            {goals.length} {goals.length === 1 ? 'goal' : 'goals'}
          </span>
          <span className="chip h-8 px-3 text-[13px]">
            {sponsored.length} {sponsored.length === 1 ? 'agent' : 'agents'}
          </span>
          <span className="chip h-8 px-3 text-[13px]">
            {owned.length} data {owned.length === 1 ? 'set' : 'sets'}
          </span>
        </div>
      </div>
      </header>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <Section title={`Waiting on ${first}`} hint="Decisions first, then questions, then what is worth knowing.">
            {waiting === 0 && notices.length === 0 ? (
              <div className="card flex items-center gap-4 p-5">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                  <Check size={20} />
                </span>
                <div>
                  <div className="h-card">{first} is clear</div>
                  <div className="muted text-[14px] leading-snug">Agents reach {first} in Slack and in the inbox the moment a rule sends something their way.</div>
                </div>
              </div>
            ) : (
              <div className="card stagger divide-y divide-line">
                {decisions.map((d) => (
                  <Link key={d.id} to={`/inbox/${d.id}`} dir="forward" className="row">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-human-soft text-human">
                      <Hand size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{d.title}</span>
                      <span className="muted text-[12.5px]">
                        {agentById(d.agentId).name} asks for a decision · <span className="text-human">{dueText(d.due)}</span>
                      </span>
                    </span>
                    <ChevronRight size={17} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
                {asks.map((w) => (
                  <Link key={w.key} to={`/inbox/${w.key}`} dir="forward" className="row">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-human-soft text-human">
                      <CircleHelp size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{w.ask}</span>
                      <span className="muted text-[12.5px]">{w.askBy ? agentById(w.askBy).name : 'An agent'} asks a question</span>
                    </span>
                    <ChevronRight size={17} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
                {notices.map((n) => (
                  <Link key={n.id} to={`/inbox/${n.id}`} dir="forward" className="row">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-3">
                      <Bell size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[14.5px] leading-snug text-ink-2">{n.title}</span>
                      <span className="muted text-[12.5px]">Worth knowing · {n.at}</span>
                    </span>
                    <ChevronRight size={17} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section title={`Goals ${first} owns`} hint="The outcomes this person answers for.">
            {goals.length === 0 ? (
              <Empty>
                {first} owns no goal yet.{' '}
                <button className="cursor-pointer font-medium text-ink underline underline-offset-2" onClick={() => s.composeGoal()}>
                  Set a new goal
                </button>
              </Empty>
            ) : (
              <div className="card stagger divide-y divide-line">
                {goals.map((g) => (
                  <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="row gap-4">
                    <GoalPlate seed={g.id} tone={g.zone} progress={progress(g)} className="size-14 shrink-0 rounded-2xl" style={{ viewTransitionName: `plate-${g.id}` }} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[15px] leading-snug font-medium">{g.title}</span>
                      <span className="mt-1.5 flex items-center gap-2.5">
                        <span className="w-20 shrink-0 sm:w-28">
                          <Meter value={progress(g)} max={1} tone={g.health === 'on-track' ? 'ok' : 'human'} />
                        </span>
                        <span className="muted truncate text-[12.5px]">
                          <span className="font-medium text-ink">{fmt(g.metric.now, g.metric.unit)}</span> of {fmt(g.metric.target, g.metric.unit)}
                        </span>
                      </span>
                    </span>
                    <span className="hidden shrink-0 sm:block">{healthChip(g.health)}</span>
                    <ChevronRight size={17} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section title={`Data ${first} owns`} hint="The owner of a data set decides who may read it and which bridges are opened.">
            {owned.length === 0 ? (
              <Empty>{first} owns no data set. Nothing here can be bridged on their word.</Empty>
            ) : (
              <div className="card stagger divide-y divide-line">
                {owned.map((d) => (
                  <Link key={d.id} to={`/data/${d.id}`} dir="forward" className="row items-start">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{d.name}</span>
                      <span className="mono muted block truncate">{d.path}</span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        <ZoneChip zone={d.zone} />
                        <SensitivityChip level={d.sensitivity} />
                        <span className="chip">{d.rows}</span>
                      </span>
                    </span>
                    <ChevronRight size={17} className="mt-1 shrink-0 text-ink-3" />
                  </Link>
                ))}
              </div>
            )}
          </Section>
        </div>

        <aside className="min-w-0">
          <Section title={`Agents ${first} sponsors`} hint="An agent never runs without a person who answers for it.">
            {sponsored.length === 0 ? (
              <Empty>{first} sponsors no agent.</Empty>
            ) : (
              <div className="stagger flex flex-col gap-3">
                {sponsored.map((a) => {
                  const paused = s.herdPaused || a.state === 'paused'
                  return (
                    <Link key={a.id} to={`/agents/${a.id}`} dir="forward" className="card-flat press lift flex items-center gap-3.5 p-4">
                      <Avatar who={{ kind: 'agent', id: a.id }} size={48} style={{ viewTransitionName: `agent-${a.id}` }} />
                      <span className="min-w-0 flex-1">
                        <span className="font-display block text-[23px] leading-none">{a.name}</span>
                        <span className="muted mt-1 block truncate text-[13px]">{a.role}</span>
                      </span>
                      <Dot tone={paused ? 'bad' : a.state === 'working' ? 'ok' : a.state === 'waiting' ? 'human' : 'idle'} live={!paused && a.state === 'working'} />
                      <ChevronRight size={17} className="shrink-0 text-ink-3" />
                    </Link>
                  )
                })}
              </div>
            )}
          </Section>

          <Section title={`Bridges ${first} opened`} hint="Each one is a narrow, read-only door between two zones.">
            {opened.length === 0 ? (
              <Empty>{first} has opened no bridge.</Empty>
            ) : (
              <div className="stagger flex flex-col gap-3">
                {opened.map((b) => (
                  <Link key={b.id} to="/data" dir="forward" className="card-flat press lift block p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ZoneChip zone={b.from} /> <ArrowRight size={13} className="text-ink-3" /> <ZoneChip zone={b.to} />
                    </div>
                    <div className="mt-2.5 text-[14.5px] leading-snug font-medium">{b.what}</div>
                    <div className="muted mt-1 flex items-start gap-1.5 text-[13px] leading-snug">
                      <ShieldCheck size={13} className="mt-0.5 shrink-0" /> {b.shape}
                    </div>
                    <div className="muted mt-2 text-[12.5px]">
                      From {zoneName(b.from)} to {zoneName(b.to)}, since {b.since}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Section>

          {isMe && (
            <Section title="Your settings">
              <div className="card divide-y divide-line">
                <button className="row" onClick={s.toggleTheme}>
                  {s.theme === 'light' ? <Moon size={19} className="shrink-0 text-ink-2" /> : <Sun size={19} className="shrink-0 text-ink-2" />}
                  <span className="flex-1 text-[15px] font-medium">{s.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}</span>
                  <span className="muted text-[13px]">{s.theme === 'light' ? 'Paper' : 'Ink'}</span>
                </button>
                <Link to="/settings" dir="forward" className="row">
                  <Settings2 size={19} className="shrink-0 text-ink-2" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">Workspace settings</span>
                    <span className="muted block truncate text-[13px]">People, defaults and the workspace</span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-ink-3" />
                </Link>
              </div>
            </Section>
          )}
        </aside>
      </div>
    </>
  )
}
