import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowRight, Bell, Check, ChevronRight, CircleHelp, Hand, Moon, Settings2, ShieldCheck, Sun } from 'lucide-react'
import { agentById, bridges, datasets, humans, me, org, zoneName } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Link } from '../lib/nav'
import { GoalField, Level } from '../components/art'
import { agentBand, agentRank, zoneBand, zoneOrder } from '../lib/dusk'
import { Avatar, AvatarStack, BackLink, Dot, Meter, Section, SensitivityChip, ZoneChip, cx, dueText, healthChip } from '../components/ui'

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
        <div className="h-section">This person does not exist.</div>
        <Link to="/agents" className="btn mt-5">
          Back to agents and people
        </Link>
      </div>
    )
  }
  const first = h.name.split(' ')[0]
  const isMe = h.id === me
  const openFor = (id: string) => s.decisions.filter((d) => d.status === 'open' && d.forId === id)
  const asksFor = (id: string) => s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask && w.assignee.kind === 'human' && w.assignee.id === id)
  const decisions = openFor(h.id)
  const asks = asksFor(h.id)
  const notices = s.notices.filter((n) => n.forId === h.id)
  const waiting = decisions.length + asks.length
  const goals = s.goals.filter((g) => g.ownerId === h.id)
  const sponsored = s.agents.filter((a) => a.sponsorId === h.id)
  const owned = datasets.filter((d) => d.ownerId === h.id)
  const opened = bridges.filter((b) => b.approvedBy === h.id)
  const boss = h.reportsTo ? humans.find((x) => x.id === h.reportsTo) : undefined
  // The people who answer to this one, each with what they hold and what is waiting on them.
  const team = humans
    .filter((x) => x.reportsTo === h.id)
    .map((x) => ({
      human: x,
      goals: s.goals.filter((g) => g.ownerId === x.id),
      agents: s.agents.filter((a) => a.sponsorId === x.id),
      waiting: openFor(x.id).length + asksFor(x.id).length,
    }))
  const below = team.reduce((n, t) => n + t.waiting, 0)
  // The week's finished work of the agents this person answers for: a band for what each carried on its own,
  // and the pale space for what needed a person. For someone others answer to, a band per person, in that person's team colour.
  const byPerson = sponsored.length === 0
  const working = byPerson ? team.flatMap((t) => t.agents) : sponsored
  const done = working.reduce((n, a) => n + a.done7d, 0)
  const ownOf = (list: typeof working) => list.reduce((n, a) => n + Math.round(a.done7d * a.selfServed), 0)
  const spend = byPerson
    ? team
        .filter((t) => t.agents.length > 0)
        .sort((a, b) => zoneOrder.indexOf(a.agents[0].zone) - zoneOrder.indexOf(b.agents[0].zone))
        .map((t) => {
          const amount = ownOf(t.agents)
          return { id: t.human.id, label: t.human.name.split(' ')[0], color: zoneBand(t.agents[0].zone), amount, share: done ? amount / done : 0 }
        })
    : [...sponsored]
        .sort((a, b) => agentRank(a.id) - agentRank(b.id))
        .map((a) => ({ id: a.id, label: a.name, color: agentBand(a.id), amount: ownOf([a]), share: done ? ownOf([a]) / done : 0 }))
  const own = spend.reduce((n, b) => n + b.amount, 0)
  const dataAside = byPerson && team.length > 0
  const tag = 'chip h-8 px-3 text-[13px]'

  const dataSection = owned.length > 0 && (
          <Section title={`Data ${first} owns`} hint="The owner of a data set decides who may read it and which bridges are opened.">
              <div className="card">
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
          </Section>
            )

  return (
    <>
      <BackLink to="/agents">Agents and people</BackLink>

      <header className={cx('mb-10 grid grid-cols-1 gap-x-10 gap-y-8', spend.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start')}>
        <div className="min-w-0">
          <Avatar who={{ kind: 'human', id: h.id }} size={84} />
          <div className="eyebrow mt-5">
            {org.name}
            {isMe && ' · signed in as you'}
            {boss && ` · answers to ${boss.name.split(' ')[0]}`}
          </div>
          <h1 className="h-page mt-2">{h.name}</h1>
          <p className="lead mt-2">{h.title}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className={cx(tag, waiting > 0 ? 'chip-human' : 'chip-ok')}>
              {waiting > 0 ? <Hand size={12} /> : <Check size={12} />}
              {waiting > 0 ? `${waiting} waiting on ${first}` : 'Nothing waiting'}
            </span>
            {team.length > 0 && <span className={tag}>{team.length} {team.length === 1 ? 'person' : 'people'}</span>}
            {goals.length > 0 && <span className={tag}>{goals.length} {goals.length === 1 ? 'goal' : 'goals'}</span>}
            {sponsored.length > 0 && <span className={tag}>{sponsored.length} {sponsored.length === 1 ? 'agent' : 'agents'}</span>}
            {owned.length > 0 && <span className={tag}>{owned.length} data {owned.length === 1 ? 'set' : 'sets'}</span>}
          </div>
        </div>

        {/* The one gradation on this screen: the work this person's agents finished this week, a band per agent. */}
        {spend.length > 0 && (
          <figure>
            <GoalField
              bands={spend}
              unit={(v) => String(v)}
              caption="Needed a person"
              figure={done - own}
              label={`Work finished in 7 days by the agents ${byPerson ? `of the people who answer to ${first}` : `${first} sponsors`}: ${own} of ${done} without a person, in ${spend.length} ${spend.length === 1 ? 'band' : 'bands'}, one per ${byPerson ? 'person' : 'agent'}`}
              className="h-[290px] lg:h-[330px]"
            />
            <figcaption className="muted mt-3 text-[13.5px] leading-snug">
              {byPerson ? (
                <>
                  The agents of {first}&rsquo;s people finished <span className="font-semibold text-ink">{done.toLocaleString('en-US')}</span> pieces of work in 7 days, {own.toLocaleString('en-US')} without a person. One band per person.
                </>
              ) : (
                <>
                  {first}&rsquo;s {sponsored.length === 1 ? 'agent' : 'agents'} finished <span className="font-semibold text-ink">{done.toLocaleString('en-US')}</span> pieces of work in 7 days, {own.toLocaleString('en-US')} without a person.
                </>
              )}
            </figcaption>
          </figure>
        )}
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
              <div className="card">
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

          {team.length > 0 && (
            <Section title={`People who answer to ${first}`} hint={below > 0 ? `${below} ${below === 1 ? 'thing is' : 'things are'} waiting on them. Each is their call, not ${first}'s.` : 'Nothing is waiting on any of them.'}>
              <div className="card">
                {team.map((t) => (
                  <Link key={t.human.id} to={`/people/${t.human.id}`} dir="forward" className="row gap-3.5">
                    <Avatar who={{ kind: 'human', id: t.human.id }} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{t.human.name}</span>
                      <span className="muted block truncate text-[12.5px]">
                        {t.human.title} · {t.goals.length} {t.goals.length === 1 ? 'goal' : 'goals'}
                      </span>
                    </span>
                    <span className="hidden shrink-0 sm:block">
                      <AvatarStack whos={t.agents.map((a) => ({ kind: 'agent' as const, id: a.id }))} size={28} />
                    </span>
                    <span className={cx('chip shrink-0', t.waiting > 0 ? 'chip-human' : 'chip-ok')}>
                      {t.waiting > 0 ? <Hand size={11} /> : <Check size={11} />}
                      {t.waiting > 0 ? `${t.waiting} waiting` : 'Clear'}
                    </span>
                    <ChevronRight size={17} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
              </div>
            </Section>
          )}

          {(goals.length > 0 || team.length === 0) && (
          <Section title={`Goals ${first} owns`} hint="The outcomes this person answers for.">
            {goals.length === 0 ? (
              <Empty>
                {first} owns no goal yet.{' '}
                <button className="cursor-pointer font-medium text-ink underline underline-offset-2" onClick={() => s.composeGoal()}>
                  Set a new goal
                </button>
              </Empty>
            ) : (
              <div className="card">
                {goals.map((g) => (
                  <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="row gap-4">
                    <Level value={progress(g)} color={zoneBand(g.zone)} className="size-14 shrink-0 rounded-[18px]" style={{ viewTransitionName: `plate-${g.id}` }} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[15px] leading-snug font-medium">{g.title}</span>
                      <span className="mt-1.5 block sm:hidden">{healthChip(g.health)}</span>
                      <span className="mt-1.5 flex items-center gap-2.5">
                        <span className="w-20 shrink-0 sm:w-28">
                          <Meter value={progress(g)} max={1} tone={g.health === 'on-track' ? 'agent' : 'human'} />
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
          )}

          {!dataAside && dataSection}
        </div>

        <aside className="min-w-0">
          {dataAside && dataSection}
          {sponsored.length > 0 && (
          <Section title={`Agents ${first} sponsors`} hint="An agent never runs without a person who answers for it.">
              <div className="flex flex-col gap-3">
                {sponsored.map((a) => {
                  const paused = s.herdPaused || a.state === 'paused'
                  return (
                    <Link key={a.id} to={`/agents/${a.id}`} dir="forward" className="card-flat press lift flex items-center gap-3.5 p-4">
                      <Avatar who={{ kind: 'agent', id: a.id }} size={48} style={{ viewTransitionName: `agent-${a.id}` }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] leading-none font-semibold tracking-[-0.015em]">{a.name}</span>
                        <span className="muted mt-1 block truncate text-[13px]">{a.role}</span>
                      </span>
                      <Dot tone={paused ? 'bad' : a.state === 'working' ? 'ok' : a.state === 'waiting' ? 'human' : 'idle'} live={!paused && a.state === 'working'} />
                      <ChevronRight size={17} className="shrink-0 text-ink-3" />
                    </Link>
                  )
                })}
              </div>
          </Section>
          )}

          {opened.length > 0 && (
          <Section title={`Bridges ${first} opened`} hint="Each one is a narrow, read-only door between two zones.">
              <div className="flex flex-col gap-3">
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
          </Section>
          )}

          {isMe && (
            <Section title="Your settings">
              <div className="card">
                <button className="row" onClick={s.toggleTheme}>
                  {s.theme === 'light' ? <Moon size={19} className="shrink-0 text-ink-2" /> : <Sun size={19} className="shrink-0 text-ink-2" />}
                  <span className="flex-1 text-[15px] font-medium">{s.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}</span>
                  <span className="muted text-[13px]">{s.theme === 'light' ? 'Light' : 'Dark'}</span>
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
