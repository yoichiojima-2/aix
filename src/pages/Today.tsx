import { useState } from 'react'
import { ArrowUp, ArrowUpRight, Bell, Check, ChevronRight, CircleHelp, Hand, Undo2 } from 'lucide-react'
import { agentById, autoActions, humanById, me, org, overnight, ruleById, totals, zoneName } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Link, useGo } from '../lib/nav'
import { GoalField, Level } from '../components/art'
import { zoneBand, zoneOrder } from '../lib/dusk'
import { Avatar, Figure, Meter, More, Section, cx, dueText, healthChip, pct, usd } from '../components/ui'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function Today() {
  const s = useStore()
  const go = useGo()
  const [draft, setDraft] = useState('')
  const open = s.decisions.filter((d) => d.status === 'open')
  const asks = s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask)
  const unread = s.outputs.filter((o) => !o.read)
  const share = totals.withoutHuman / totals.finishedThisWeek
  const first = humanById(me).name.split(' ')[0]
  const clear = open.length === 0 && asks.length === 0
  // The work finished since yesterday evening: a band per team for what agents carried on their own,
  // and the pale space for the few pieces that needed a person on the way.
  const finished = Object.values(overnight.own).reduce((n, v) => n + v, 0) + overnight.neededPerson
  const carried = zoneOrder
    .map((z) => ({ id: z, label: zoneName(z).split(' ')[0], color: zoneBand(z), amount: overnight.own[z] ?? 0 }))
    .filter((t) => t.amount > 0)
    .map((t) => ({ ...t, share: t.amount / finished }))
  const own = finished - overnight.neededPerson
  const most = [...carried].sort((x, y) => y.amount - x.amount)[0]
  const spent = s.agents.reduce((n, x) => n + x.costMonth, 0)

  return (
    <>
      {/* The morning, in the order the eye takes it: one light figure, the one line that matters, then the same work as a shape filled by the teams. */}
      <section className="mb-11 grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
        <div className="min-w-0">
          <h1 className="h-hero">
            {greeting()}, {first}.
          </h1>
          <div className="mt-8 text-[13.5px] text-ink-3 lg:mt-10">Tuesday 22 December · {org.name}</div>
          <div className="num mt-1 -ml-[3px] text-[84px] lg:text-[112px]">{finished}</div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:justify-start">
            <span className="text-[15px]">pieces of work finished since yesterday evening</span>
            {clear ? (
              <span className="chip chip-ok h-8 gap-[7px] pr-[13px] pl-[11px] text-[12.5px]">
                <span className="state-mark" /> Nothing needs you
              </span>
            ) : (
              <Link to="/inbox" className="chip chip-human press h-8 gap-[7px] pr-[13px] pl-[11px] text-[12.5px]">
                <span className="state-mark" />
                {open.length > 0 && `${open.length} ${open.length === 1 ? 'decision' : 'decisions'}`}
                {open.length > 0 && asks.length > 0 && ' and '}
                {asks.length > 0 && `${asks.length} ${asks.length === 1 ? 'question' : 'questions'}`} wait for a person
              </Link>
            )}
          </div>
        </div>

        {/* The one gradation on this screen, and it is the same amount as the figure: the work finished, a band per team. */}
        <figure className="mt-7 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <Link to="/board" className="press block" aria-label="Work finished since yesterday evening, by team. Open the board.">
            <GoalField
              bands={carried}
              unit={(v) => String(v)}
              caption="Needed a person"
              figure={overnight.neededPerson}
              label={`${finished} pieces of work finished since yesterday evening: ${own} without a person, in ${carried.length} bands, one per team, and ${overnight.neededPerson} that needed a person`}
              className="h-[330px] lg:h-[370px]"
            />
          </Link>
          <figcaption className="mt-4 text-[15px] text-balance">
            <b className="font-semibold tabular-nums">{own}</b> of them were finished without a person. {most.label} carried the most, {most.amount}.
          </figcaption>
        </figure>

        <div className="mt-10 min-w-0 lg:col-start-1 lg:row-start-2 lg:mt-12">
          {/* Three figures on the ground, each a way into its page. */}
          <div className="grid grid-cols-2 items-end gap-x-4 gap-y-7 sm:grid-cols-4 lg:max-w-2xl">
            <Link to="/activity" className="press min-w-0">
              <span className="block text-[12px] leading-snug font-medium text-ink-3">Without a person, this week</span>
              <span className="num mt-1.5 block text-[30px] lg:text-[36px]">
                <Figure>{pct(share, 1)}</Figure>
              </span>
            </Link>
            <Link to="/guardrails" className="press min-w-0">
              <span className="block text-[12px] leading-snug font-medium text-ink-3">Stopped by a guardrail</span>
              <span className="num mt-1.5 block text-[30px] lg:text-[36px]">{totals.blockedThisWeek}</span>
            </Link>
            <Link to="/inbox" className="press min-w-0">
              <span className="block text-[12px] leading-snug font-medium text-ink-3">Time to a decision</span>
              <span className="num mt-1.5 block text-[30px] lg:text-[36px]">
                <Figure>{totals.medianDecisionTime}</Figure>
              </span>
            </Link>
            <Link to="/activity" className="press min-w-0">
              <span className="block text-[12px] leading-snug font-medium text-ink-3">Spent this month</span>
              <span className="num mt-1.5 block text-[30px] lg:text-[36px]">
                <Figure>{usd(spent)}</Figure>
              </span>
            </Link>
          </div>

          {/* On a desk the same line sits in the top bar. */}
          <form
            className="relative mt-8 max-w-xl lg:hidden"
            onSubmit={(e) => {
              e.preventDefault()
              s.composeGoal(draft)
              setDraft('')
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Give the herd a goal…"
              aria-label="Give the herd a goal"
              className="h-[52px] w-full rounded-full bg-[var(--control)] pr-14 pl-5 text-[16px] text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none transition-shadow placeholder:text-ink-4 focus:shadow-[inset_0_0_0_2px_var(--band-deep)]"
            />
            <button className="absolute top-1.5 right-1.5 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-ink text-bg transition-transform active:scale-90" aria-label="Plan this goal">
              <ArrowUp size={18} />
            </button>
          </form>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <Section title="Needs you" hint="Decisions first, then questions, then what is worth knowing." right={<More to="/inbox">Inbox</More>}>
            {clear && s.notices.length === 0 ? (
              <div className="card flex items-center gap-4 p-5">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-ok-soft text-ok">
                  <Check size={20} />
                </span>
                <div>
                  <div className="h-card">You are clear</div>
                  <div className="muted text-[14px]">Agents reach you in Slack and here the moment a rule sends something your way.</div>
                </div>
              </div>
            ) : (
              <>
                {open.length > 0 && (
                  <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-5 pb-0.5 lg:mx-0 lg:px-0 lg:[mask-image:linear-gradient(90deg,#000_calc(100%-56px),transparent)]">
                    {open.map((d) => (
                      <Link
                        key={d.id}
                        to={`/inbox/${d.id}`}
                        dir="forward"
                        className="hero-human press flex w-[84%] shrink-0 snap-center flex-col rounded-[26px] p-5 sm:w-[330px] lg:snap-start"
                      >
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-human">
                          <Hand size={13} /> {ruleById(d.ruleId).name}
                        </div>
                        <div className="mt-2.5 text-[17px] leading-[1.25] font-semibold tracking-[-0.012em]">{d.title}</div>
                        <div className="mt-3 flex items-start gap-2.5 text-[13.5px] leading-snug text-ink-2">
                          <Avatar who={{ kind: 'agent', id: d.agentId }} size={24} />
                          <span className="line-clamp-3">
                            <span className="font-semibold text-ink">{agentById(d.agentId).name} recommends:</span> {d.recommendation}
                          </span>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-5">
                          <span className={cx('text-[13px] font-medium', /^due/i.test(dueText(d.due)) ? 'text-human' : 'text-ink-3')}>{dueText(d.due)}</span>
                          <span className="btn btn-primary btn-sm">
                            Decide <ArrowUpRight size={14} />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                {(asks.length > 0 || s.notices.length > 0) && (
                  <div className="card-flat mt-2">
                    {asks.map((w) => (
                      <Link key={w.key} to={`/inbox/${w.key}`} dir="forward" className="row">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-human-soft text-human">
                          <CircleHelp size={17} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[15px] leading-snug font-medium">{w.ask}</span>
                          <span className="muted text-[12.5px]">
                            {w.askBy ? agentById(w.askBy).name : 'An agent'} asks {humanById(w.assignee.id).name.split(' ')[0]}
                          </span>
                        </span>
                        <ChevronRight size={17} className="shrink-0 text-ink-3" />
                      </Link>
                    ))}
                    {s.notices.map((n) => (
                      <Link key={n.id} to={`/inbox/${n.id}`} dir="forward" className="row">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-tint text-ink-3">
                          <Bell size={16} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[15px] leading-snug text-ink-2">{n.title}</span>
                          <span className="muted text-[12.5px]">Worth knowing · {n.at}</span>
                        </span>
                        <ChevronRight size={17} className="shrink-0 text-ink-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </Section>

          <Section title="Goals" hint="What the company is trying to make true." right={<More to="/goals">All goals</More>}>
            <div className="card">
              {s.goals.slice(0, 6).map((g) => (
                <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="row gap-4">
                  <Level value={progress(g)} color={zoneBand(g.zone)} className="size-14 shrink-0 rounded-[18px]" style={{ viewTransitionName: `plate-${g.id}` }} />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-[15.5px] leading-snug font-medium">{g.title}</div>
                    <div className="mt-1.5 sm:hidden">{healthChip(g.health)}</div>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="w-20 shrink-0 sm:w-28">
                        <Meter value={progress(g)} max={1} tone={g.health === 'on-track' ? 'agent' : 'human'} />
                      </span>
                      <span className="muted truncate text-[12.5px]">
                        <span className="font-semibold text-ink">{fmt(g.metric.now, g.metric.unit)}</span> of {fmt(g.metric.target, g.metric.unit)}
                      </span>
                    </div>
                  </div>
                  <div className="hidden shrink-0 sm:block">{healthChip(g.health)}</div>
                  <ChevronRight size={17} className="shrink-0 text-ink-3" />
                </Link>
              ))}
            </div>
          </Section>

          <Section title="Done without you" hint="A sample from this morning. Reversible ones can be undone for 24 hours." right={<More to="/activity">Activity</More>}>
            <ol className="card">
              {autoActions.slice(0, 6).map((a) => {
                const undone = s.undone.includes(a.id)
                return (
                  <li key={a.id} className="flex items-start gap-3 py-3.5">
                    <Avatar who={{ kind: 'agent', id: a.agentId }} size={28} />
                    <div className="flex min-w-0 flex-1 items-start gap-3 pt-0.5">
                      <button
                        className="min-w-0 flex-1 cursor-pointer text-left text-[14.5px] leading-snug"
                        onClick={() => (a.workKey ? s.openWork(a.workKey) : go('/activity'))}
                      >
                        <span className="muted mono mr-2">{a.at}</span>
                        <span className={cx(undone && 'text-ink-3 line-through')}>
                          <span className="font-semibold">{agentById(a.agentId).name}</span>{' '}
                          <span className={undone ? '' : 'text-ink-2'}>{a.text.charAt(0).toLowerCase() + a.text.slice(1)}</span>
                        </span>
                      </button>
                      {a.undoable &&
                        (undone ? (
                          <span className="chip pop-in shrink-0">Undone</span>
                        ) : (
                          <button
                            className="btn btn-sm shrink-0"
                            onClick={() => {
                              s.undoAction(a.id)
                              s.toast(`Undone. ${agentById(a.agentId).name} has been told why it was reversed.`)
                            }}
                          >
                            <Undo2 size={13} /> Undo
                          </button>
                        ))}
                    </div>
                  </li>
                )
              })}
            </ol>
          </Section>
        </div>

        <aside className="min-w-0">
          <Section title="Ready to read" hint={unread.length > 0 ? `${unread.length} unread. Nothing waits on these.` : 'All read. Nothing waits on these.'}>
            <div className="flex flex-col gap-3">
              {s.outputs.map((o) => (
                <Link key={o.id} to={`/outputs/${o.id}`} dir="forward" className="card-flat press lift block p-5">
                  <div className="flex items-center gap-2">
                    {!o.read && <span className="size-2 shrink-0 rounded-full bg-human-bright" />}
                    <span className="eyebrow min-w-0 flex-1 truncate">
                      {o.kind} · {o.at}
                    </span>
                    <ArrowUpRight size={15} className="shrink-0 text-ink-3" />
                  </div>
                  <div className="mt-1.5 text-[15.5px] leading-snug font-semibold tracking-[-0.008em]">{o.title}</div>
                  <p className="muted mt-1 line-clamp-2 text-[13px] leading-snug">{o.blurb}</p>
                  <div className="mt-3 flex items-center gap-2 text-[12.5px] text-ink-2">
                    <Avatar who={{ kind: 'agent', id: o.agentId }} size={20} /> {agentById(o.agentId).name}
                  </div>
                </Link>
              ))}
            </div>
          </Section>
        </aside>
      </div>
    </>
  )
}
