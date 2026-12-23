import { useState } from 'react'
import { ArrowUp, ArrowUpRight, Bell, Check, ChevronRight, CircleHelp, Hand, Undo2 } from 'lucide-react'
import { agentById, autoActions, humanById, me, org, ruleById, totals, zoneName } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Link, useGo } from '../lib/nav'
import { GoalField, Level } from '../components/art'
import { zoneBand, zoneOrder } from '../lib/dusk'
import { Avatar, Meter, More, Section, cx, dueText, healthChip, pct, usd } from '../components/ui'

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
  // Spend so far this month, by team, against the month's budget.
  const spend = zoneOrder
    .map((z) => ({ id: z, label: zoneName(z).split(' ')[0], color: zoneBand(z), amount: s.agents.filter((x) => x.zone === z).reduce((n, x) => n + x.costMonth, 0) }))
    .filter((t) => t.amount > 0)
    .map((t) => ({ ...t, share: t.amount / totals.budgetMonth }))
  const spent = spend.reduce((n, t) => n + t.amount, 0)

  return (
    <>
      {/* The morning: one figure, the one sentence that matters, and the month's budget as a shape that fills. */}
      <section className="mb-9 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
        <div className="min-w-0 px-1">
          <div className="eyebrow">Tuesday 22 December · {org.name}</div>
          <h1 className="h-hero mt-2">
            {greeting()}, {first}.
          </h1>
          <div className="mt-6 flex items-end gap-4">
            <span className="num -ml-1 text-[88px] lg:text-[120px]">212</span>
            <span className="pb-2.5 text-[15px] leading-snug text-ink-2 lg:pb-5 lg:text-[16px]">
              pieces of work finished
              <br />
              since yesterday evening
            </span>
          </div>
          {clear ? (
            <p className="chip chip-ok mt-5 h-9 px-4 text-[13.5px]">
              <Check size={14} strokeWidth={2.5} /> Nothing needs you right now
            </p>
          ) : (
            <Link to="/inbox" className="chip chip-human press mt-5 h-9 px-4 text-[13.5px]">
              <Hand size={14} />
              {open.length > 0 && `${open.length} ${open.length === 1 ? 'decision' : 'decisions'}`}
              {open.length > 0 && asks.length > 0 && ' and '}
              {asks.length > 0 && `${asks.length} ${asks.length === 1 ? 'question' : 'questions'}`} wait for a person
            </Link>
          )}

          {/* On a desk the same line sits in the top bar. */}
          <form
            className="relative mt-7 max-w-xl lg:hidden"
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
              className="h-14 w-full rounded-full bg-surface pr-16 pl-6 text-[16px] text-ink outline-none transition-shadow placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--band-deep)]"
            />
            <button className="absolute top-2 right-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-ink text-bg transition-transform active:scale-90" aria-label="Plan this goal">
              <ArrowUp size={19} />
            </button>
          </form>

          <div className="no-scrollbar -mx-5 mt-7 flex gap-2.5 overflow-x-auto px-5 lg:mx-0 lg:mt-9 lg:px-0">
            <Link to="/activity" className="card press lift flex shrink-0 items-center gap-3 px-5 py-4">
              <span className="num text-[34px]">{pct(share, 1)}</span>
              <span className="text-[13px] leading-tight text-ink-2">
                finished without
                <br />a person, this week
              </span>
            </Link>
            <Link to="/guardrails" className="card press lift flex shrink-0 items-center gap-3 px-5 py-4">
              <span className="num text-[34px]">{totals.blockedThisWeek}</span>
              <span className="text-[13px] leading-tight text-ink-2">
                attempts stopped
                <br />
                by a guardrail
              </span>
            </Link>
            <Link to="/inbox" className="card press lift flex shrink-0 items-center gap-3 px-5 py-4">
              <span className="num text-[34px]">{totals.medianDecisionTime.replace(' min', '')}</span>
              <span className="text-[13px] leading-tight text-ink-2">
                minutes, the median
                <br />
                time to a decision
              </span>
            </Link>
          </div>
        </div>

        {/* The one gradation on this screen: this month's budget, a band per team, and the pale space still unspent. */}
        <Link to="/activity" className="press block" aria-label="Spend this month, by team. Open activity.">
          <GoalField
            bands={spend}
            unit={(v) => usd(Math.round(v))}
            caption={`left of ${usd(totals.budgetMonth)} this month`}
            figure={usd(totals.budgetMonth - spent)}
            label={`Budget this month: ${usd(spent)} of ${usd(totals.budgetMonth)} spent, in ${spend.length} bands, one per team`}
            className="h-[320px] lg:h-[370px]"
          />
        </Link>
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
                  <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:px-0 lg:[mask-image:linear-gradient(90deg,#000_calc(100%-56px),transparent)]">
                    {open.map((d) => (
                      <Link
                        key={d.id}
                        to={`/inbox/${d.id}`}
                        dir="forward"
                        className="hero-human press flex w-[84%] shrink-0 snap-center flex-col rounded-[28px] p-5 sm:w-[340px] lg:w-[44%] lg:snap-start"
                      >
                        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-human">
                          <Hand size={13} /> {ruleById(d.ruleId).name}
                        </div>
                        <div className="mt-2.5 text-[19px] leading-[1.22] font-semibold tracking-[-0.015em]">{d.title}</div>
                        <div className="mt-3 flex items-start gap-2.5 text-[14px] leading-snug text-ink-2">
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
                  <div className="card-flat mt-2.5">
                    {asks.map((w) => (
                      <Link key={w.key} to={`/inbox/${w.key}`} dir="forward" className="row">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-human-soft text-human">
                          <CircleHelp size={17} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{w.ask}</span>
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
                          <span className="line-clamp-2 text-[14.5px] leading-snug text-ink-2">{n.title}</span>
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
                    <div className="line-clamp-2 text-[15px] leading-snug font-medium">{g.title}</div>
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
                  <li key={a.id} className="flex items-start gap-3 px-5 py-3.5">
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
                  <div className="mt-1.5 text-[17px] leading-snug font-semibold tracking-[-0.012em]">{o.title}</div>
                  <p className="muted mt-1.5 line-clamp-2 text-[13.5px] leading-snug">{o.blurb}</p>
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
