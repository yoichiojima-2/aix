import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Bell, Check, CircleHelp, Hand, Undo2 } from 'lucide-react'
import { agentById, autoActions, humanById, me, ruleById, totals } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Avatar, Meter, PageHeader, Section, Sparkline, dueText, healthChip, pct } from '../components/ui'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function Today() {
  const s = useStore()
  const open = s.decisions.filter((d) => d.status === 'open')
  const asks = s.work.filter((w) => w.status === 'needs-human' && !w.decisionId)
  const unread = s.outputs.filter((o) => !o.read)
  const share = totals.withoutHuman / totals.finishedThisWeek
  const first = humanById(me).name.split(' ')[0]

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${first}`}
        lead={
          open.length > 0 ? (
            <>
              The herd finished <b className="font-semibold text-ink">212 pieces of work</b> since yesterday evening.{' '}
              <b className="font-semibold text-human">
                {open.length} {open.length === 1 ? 'decision' : 'decisions'}
                {asks.length > 0 && ` and ${asks.length} ${asks.length === 1 ? 'question' : 'questions'}`} wait for a person
              </b>
              . Everything else stayed inside its guardrails.
            </>
          ) : (
            <>Nothing needs you right now. The herd finished 212 pieces of work since yesterday evening, all inside their guardrails.</>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section
            title="Needs a person"
            hint="Decisions first, then questions, then what is worth knowing"
            right={
              <Link to="/inbox" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-2 hover:text-ink">
                Open the inbox <ArrowRight size={13} />
              </Link>
            }
          >
            {open.length === 0 ? (
              <div className="card flex items-center gap-3 p-5">
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-ok-soft text-ok">
                  <Check size={18} />
                </span>
                <div>
                  <div className="font-semibold">You are clear</div>
                  <div className="muted text-[13px]">Agents will reach you in Slack and here the moment a rule sends something your way.</div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {open.map((d) => (
                  <Link key={d.id} to={`/inbox?i=${d.id}`} className="card group block p-4 transition-shadow hover:shadow-pop">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="chip chip-human">
                        <Hand size={11} /> {ruleById(d.ruleId).name}
                      </span>
                      <span className="muted text-[12px]">{dueText(d.due)}</span>
                    </div>
                    <div className="mt-2 flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-[15.5px] leading-snug font-semibold tracking-[-0.01em]">{d.title}</div>
                        <div className="mt-1.5 flex items-start gap-2 text-[13.5px] text-ink-2">
                          <Avatar who={{ kind: 'agent', id: d.agentId }} size={20} />
                          <span>
                            <span className="font-medium text-ink">{agentById(d.agentId).name} recommends:</span> {d.recommendation}
                          </span>
                        </div>
                      </div>
                      <span className="btn mt-0.5 shrink-0 group-hover:bg-surface-2">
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
                  <Link key={w.key} to={`/inbox?i=${w.key}`} className="row-hover flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] first:rounded-t-xl last:rounded-b-xl">
                    <CircleHelp size={14} className="shrink-0 text-human" />
                    <span className="min-w-0 flex-1 truncate">{w.ask}</span>
                    <span className="muted hidden shrink-0 text-[12px] sm:inline">question for</span>
                    <Avatar who={w.assignee} size={20} />
                  </Link>
                ))}
                {s.notices.map((n) => (
                  <Link key={n.id} to={`/inbox?i=${n.id}`} className="row-hover flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] first:rounded-t-xl last:rounded-b-xl">
                    <Bell size={14} className="shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1 truncate text-ink-2">{n.title}</span>
                    <span className="muted hidden shrink-0 text-[12px] sm:inline">worth knowing</span>
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section
            title="Goals"
            hint="What the company is trying to make true"
            right={
              <Link to="/goals" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-2 hover:text-ink">
                All goals <ArrowRight size={13} />
              </Link>
            }
          >
            <div className="card divide-y divide-line">
              {s.goals.slice(0, 6).map((g) => (
                <Link key={g.id} to={`/goals/${g.id}`} className="row-hover flex items-center gap-4 px-4 py-3 first:rounded-t-xl last:rounded-b-xl">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium">{g.title}</div>
                    <div className="muted mt-0.5 truncate text-[12.5px]">{g.note}</div>
                  </div>
                  <div className="hidden w-[150px] shrink-0 sm:block">
                    <div className="mb-1 flex items-baseline justify-between text-[12px]">
                      <span className="font-semibold">{fmt(g.metric.now, g.metric.unit)}</span>
                      <span className="muted">target {fmt(g.metric.target, g.metric.unit)}</span>
                    </div>
                    <Meter value={progress(g)} max={1} tone={g.health === 'on-track' ? 'ok' : 'human'} />
                  </div>
                  <div className="w-[70px] shrink-0 text-right">{healthChip(g.health)}</div>
                </Link>
              ))}
            </div>
          </Section>

          <Section title="Done without you" hint="A sample from this morning. Reversible ones can be undone for 24 hours.">
            <div className="card divide-y divide-line">
              {autoActions.slice(0, 6).map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
                  <span className="muted w-10 shrink-0 font-mono text-[12px]">{a.at}</span>
                  <Avatar who={{ kind: 'agent', id: a.agentId }} size={22} />
                  <button className="min-w-0 flex-1 cursor-pointer truncate text-left hover:underline" onClick={() => a.workKey && s.openWork(a.workKey)}>
                    <span className="font-medium">{agentById(a.agentId).name}</span> <span className="text-ink-2">{a.text.charAt(0).toLowerCase() + a.text.slice(1)}</span>
                  </button>
                  {a.undoable && (
                    <button className="btn btn-ghost h-7 px-2 text-[12.5px] text-ink-2" onClick={() => s.toast('Undone. The agent has been told why it was reversed.')}>
                      <Undo2 size={13} /> Undo
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Section>
        </div>

        <aside className="min-w-0">
          <div className="card mb-6 p-5">
            <div className="eyebrow">Finished without a person, this week</div>
            <div className="mt-1.5 flex items-end justify-between gap-3">
              <div className="text-[40px] leading-none font-semibold tracking-[-0.03em]">{pct(share, 1)}</div>
              <Sparkline data={[88, 89.5, 91, 92.2, 93, 93.8, 94.6, 95.1, 95.7, 96.0, 96.4]} width={110} height={36} color="var(--ok)" />
            </div>
            <p className="mt-2 text-[13px] text-ink-2">
              {totals.withoutHuman.toLocaleString('en-US')} of {totals.finishedThisWeek.toLocaleString('en-US')} pieces of work. A person decided{' '}
              {totals.decisionsThisWeek} times, in a median of {totals.medianDecisionTime}.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[13px]">
              <div>
                <div className="muted text-[12px]">Stopped by a guardrail</div>
                <div className="font-semibold">{totals.blockedThisWeek} attempts</div>
              </div>
              <div>
                <div className="muted text-[12px]">Spend this month</div>
                <div className="font-semibold">
                  ${totals.spendMonth.toLocaleString('en-US')} <span className="muted font-normal">of ${totals.budgetMonth.toLocaleString('en-US')}</span>
                </div>
              </div>
            </div>
          </div>

          <Section title="Ready to read" hint="In Notion">
            <div className="card divide-y divide-line">
              {s.outputs.map((o) => (
                <button
                  key={o.id}
                  className="row-hover block w-full cursor-pointer px-4 py-3 text-left first:rounded-t-xl last:rounded-b-xl"
                  onClick={() => {
                    s.markRead(o.id)
                    s.toast('In the real product this opens the page in Notion', 'agent')
                  }}
                >
                  <div className="flex items-center gap-2">
                    {!o.read && <span className="size-1.5 shrink-0 rounded-full bg-agent" />}
                    <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{o.title}</span>
                    <ArrowUpRight size={13} className="shrink-0 text-ink-3" />
                  </div>
                  <p className="muted mt-0.5 line-clamp-2 text-[12.5px]">{o.blurb}</p>
                  <div className="muted mt-1.5 flex items-center gap-1.5 text-[12px]">
                    <Avatar who={{ kind: 'agent', id: o.agentId }} size={16} /> {agentById(o.agentId).name} · {o.kind} · {o.at}
                  </div>
                </button>
              ))}
            </div>
            <p className="muted mt-2 px-1 text-[12px]">
              {unread.length > 0 ? `${unread.length} unread. Reading is optional: nothing waits on these.` : 'All read. Nothing waits on these.'}
            </p>
          </Section>
        </aside>
      </div>
    </>
  )
}
