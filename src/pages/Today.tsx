import { useState } from 'react'
import { ArrowUp, ArrowUpRight, Bell, Check, ChevronRight, CircleHelp, Hand, Undo2 } from 'lucide-react'
import { agentById, autoActions, humanById, me, org, ruleById, totals } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Link, useGo } from '../lib/nav'
import { Aurora, GoalPlate, HerdField } from '../components/art'
import { Avatar, Meter, More, Section, Sparkline, cx, dueText, healthChip, pct } from '../components/ui'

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

  return (
    <>
      {/* The morning: the herd drawn as a field of work in motion, and the one sentence that matters. */}
      <section className="stage grain relative mb-10 overflow-hidden rounded-[32px] lg:mb-12">
        <Aurora tone={clear ? 'finance' : 'herd'} className="opacity-80" />
        <HerdField className="absolute inset-0 size-full opacity-70" waiting={open.length + asks.length} paused={s.herdPaused} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0d] via-[#0b0b0d]/55 to-transparent" />
        <div className="stagger relative flex min-h-[470px] flex-col justify-end p-6 lg:min-h-[440px] lg:p-10">
          <div className="eyebrow text-ink-2">Tuesday 22 December · {org.name}</div>
          <h1 className="h-hero mt-3">
            {greeting()}, <em>{first}.</em>
          </h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-2 lg:text-[19px]">
            The herd finished <span className="text-ink">212 pieces of work</span> since yesterday evening.{' '}
            {clear ? (
              <span className="text-ok">Nothing needs you right now.</span>
            ) : (
              <span className="text-human">
                {open.length > 0 && `${open.length} ${open.length === 1 ? 'decision' : 'decisions'}`}
                {open.length > 0 && asks.length > 0 && ' and '}
                {asks.length > 0 && `${asks.length} ${asks.length === 1 ? 'question' : 'questions'}`} wait for a person.
              </span>
            )}
          </p>

          <form
            className="relative mt-6 max-w-xl"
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
              className="glass h-14 w-full rounded-full border border-line-strong pr-16 pl-6 text-[16px] text-ink outline-none placeholder:text-ink-2 focus:border-agent"
            />
            <button className="absolute top-2 right-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-ink text-[#0b0b0d] transition-transform active:scale-90" aria-label="Plan this goal">
              <ArrowUp size={19} />
            </button>
          </form>

          <div className="no-scrollbar -mx-6 mt-6 flex gap-2.5 overflow-x-auto px-6 lg:mx-0 lg:px-0">
            <Link to="/activity" className="glass press flex shrink-0 items-center gap-3 rounded-[20px] border border-line px-4 py-3">
              <span className="num text-[30px]">{pct(share, 1)}</span>
              <span className="text-[12.5px] leading-tight text-ink-2">
                finished without
                <br />a person, this week
              </span>
            </Link>
            <Link to="/guardrails" className="glass press flex shrink-0 items-center gap-3 rounded-[20px] border border-line px-4 py-3">
              <span className="num text-[30px]">{totals.blockedThisWeek}</span>
              <span className="text-[12.5px] leading-tight text-ink-2">
                attempts stopped
                <br />
                by a guardrail
              </span>
            </Link>
            <Link to="/activity" className="glass press flex shrink-0 items-center gap-3 rounded-[20px] border border-line px-4 py-3">
              <span className="num text-[30px]">${(totals.spendMonth / 1000).toFixed(1)}k</span>
              <span className="text-[12.5px] leading-tight text-ink-2">
                spent of ${(totals.budgetMonth / 1000).toFixed(1)}k
                <br />
                this month
              </span>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_360px]">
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
                  <div className="no-scrollbar stagger -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0 xl:grid-cols-3">
                    {open.map((d) => (
                      <Link
                        key={d.id}
                        to={`/inbox/${d.id}`}
                        dir="forward"
                        className="card press lift relative flex w-[84%] shrink-0 snap-center flex-col overflow-hidden p-5 sm:w-[60%] lg:w-auto"
                      >
                        <span className="absolute inset-x-0 top-0 h-1 bg-human-bright" />
                        <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-human">
                          <Hand size={13} /> {ruleById(d.ruleId).name}
                        </div>
                        <div className="font-display mt-3 text-[24px] leading-[1.12] tracking-[-0.01em]">{d.title}</div>
                        <div className="mt-3 flex items-start gap-2.5 text-[14px] leading-snug text-ink-2">
                          <Avatar who={{ kind: 'agent', id: d.agentId }} size={24} />
                          <span className="line-clamp-3">
                            <span className="font-medium text-ink">{agentById(d.agentId).name} recommends:</span> {d.recommendation}
                          </span>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-5">
                          <span className="muted text-[13px]">{dueText(d.due)}</span>
                          <span className="btn btn-primary btn-sm">
                            Decide <ArrowUpRight size={14} />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                {(asks.length > 0 || s.notices.length > 0) && (
                  <div className="card-flat mt-3 divide-y divide-line">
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
              </>
            )}
          </Section>

          <Section title="Goals" hint="What the company is trying to make true." right={<More to="/goals">All goals</More>}>
            <div className="card stagger divide-y divide-line">
              {s.goals.slice(0, 6).map((g) => (
                <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="row gap-4">
                  <GoalPlate
                    seed={g.id}
                    tone={g.zone}
                    progress={progress(g)}
                    className="size-14 shrink-0 rounded-2xl"
                    style={{ viewTransitionName: `plate-${g.id}` }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-[15px] leading-snug font-medium">{g.title}</div>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <span className="w-20 shrink-0 sm:w-28">
                        <Meter value={progress(g)} max={1} tone={g.health === 'on-track' ? 'ok' : 'human'} />
                      </span>
                      <span className="muted truncate text-[12.5px]">
                        <span className="font-medium text-ink">{fmt(g.metric.now, g.metric.unit)}</span> of {fmt(g.metric.target, g.metric.unit)}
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
            <ol className="stagger relative ml-1.5 border-l border-line pl-6">
              {autoActions.slice(0, 6).map((a) => {
                const undone = s.undone.includes(a.id)
                return (
                  <li key={a.id} className="relative pb-5 last:pb-0">
                    <span className="absolute top-1 -left-[37px] inline-flex">
                      <Avatar who={{ kind: 'agent', id: a.agentId }} size={24} ring />
                    </span>
                    <div className="flex items-start gap-3">
                      <button
                        className="min-w-0 flex-1 cursor-pointer text-left text-[14.5px] leading-snug"
                        onClick={() => (a.workKey ? s.openWork(a.workKey) : go('/activity'))}
                      >
                        <span className="muted mono mr-2">{a.at}</span>
                        <span className={cx(undone && 'text-ink-3 line-through')}>
                          <span className="font-medium">{agentById(a.agentId).name}</span>{' '}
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
          <Link to="/activity" className="card press lift mb-10 block p-6">
            <div className="eyebrow">Finished without a person, this week</div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="num text-[64px]">{pct(share, 1)}</div>
              <Sparkline data={[88, 89.5, 91, 92.2, 93, 93.8, 94.6, 95.1, 95.7, 96.0, 96.4]} width={120} height={44} color="var(--ok)" />
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
              {totals.withoutHuman.toLocaleString('en-US')} of {totals.finishedThisWeek.toLocaleString('en-US')} pieces of work. A person decided {totals.decisionsThisWeek} times, in a
              median of {totals.medianDecisionTime}.
            </p>
          </Link>

          <Section title="Ready to read" hint={unread.length > 0 ? `${unread.length} unread. Nothing waits on these.` : 'All read. Nothing waits on these.'}>
            <div className="stagger flex flex-col gap-3">
              {s.outputs.map((o) => (
                <Link key={o.id} to={`/outputs/${o.id}`} dir="forward" className="card-flat press lift block p-4">
                  <div className="flex items-center gap-2">
                    {!o.read && <span className="size-2 shrink-0 rounded-full bg-agent" />}
                    <span className="eyebrow min-w-0 flex-1 truncate">
                      {o.kind} · {o.at}
                    </span>
                    <ArrowUpRight size={15} className="shrink-0 text-ink-3" />
                  </div>
                  <div className="font-display mt-2 text-[21px] leading-tight">{o.title}</div>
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
