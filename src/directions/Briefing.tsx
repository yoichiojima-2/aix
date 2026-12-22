import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUp, ArrowUpRight, Check, Hand } from 'lucide-react'
import { agentById, humanById, me, ruleById } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Avatar, Meter, Sparkline, cx, dueText, healthChip } from '../components/ui'
import { Toasts } from '../components/Shell'

// Direction B: conversation first. The company is something you talk to.
// The feed carries the same decisions, goals and outputs as the board,
// but in the order a person would want to hear them.

type Msg = { from: 'aix' | 'me' | string; body: ReactNode }

function Bubble({ m }: { m: Msg }) {
  const mine = m.from === 'me'
  const agent = m.from !== 'aix' && !mine
  return (
    <div className={cx('rise flex gap-3', mine && 'justify-end')}>
      {!mine &&
        (agent ? (
          <Avatar who={{ kind: 'agent', id: m.from }} size={30} />
        ) : (
          <span className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[28%] bg-ink text-[13px] font-semibold text-bg">a</span>
        ))}
      <div className={cx('min-w-0', mine ? 'max-w-[80%]' : 'flex-1')}>
        {!mine && <div className="mb-1 text-[12.5px] font-semibold">{agent ? `${agentById(m.from).name} · ${agentById(m.from).role}` : 'aix'}</div>}
        <div className={cx('text-[14.5px] leading-relaxed', mine ? 'rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-bg' : 'text-ink')}>{m.body}</div>
      </div>
    </div>
  )
}

const canned: Record<string, { from: string; text: string }> = {
  plywood: {
    from: 'relay',
    text: 'One supplier was late on five of its last eight deliveries. I have a second supplier ready at 3% more per sheet with a written on-time commitment. It needs Kenji, because changing a contract cannot be undone.',
  },
  cash: {
    from: 'ledger',
    text: 'We collected ¥62.3M this week, 8% above plan. Days outstanding are at 41.2, heading for 38 by the end of March if the Tsubame plan is agreed.',
  },
  default: {
    from: 'atlas',
    text: 'Here is what I can see from the data in my zone. For anything outside it I would need a bridge, and I will tell you which one before asking.',
  },
}

export function Briefing() {
  const s = useStore()
  const open = s.decisions.filter((d) => d.status === 'open')
  const [extra, setExtra] = useState<Msg[]>([])
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const first = humanById(me).name.split(' ')[0]

  useEffect(() => {
    if (extra.length) end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [extra.length])

  const ask = (text: string) => {
    if (!text.trim()) return
    const key = /plywood|stock|supplier/i.test(text) ? 'plywood' : /cash|paid|invoice|money/i.test(text) ? 'cash' : 'default'
    setExtra((x) => [...x, { from: 'me', body: text.trim() }])
    setDraft('')
    setTimeout(() => setExtra((x) => [...x, { from: canned[key].from, body: canned[key].text }]), 700)
  }

  return (
    <div className="flex h-full flex-col bg-bg">
      <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line px-4 lg:px-6">
        <Link to="/directions" className="btn btn-ghost h-8 px-2">
          <ArrowLeft size={15} /> Directions
        </Link>
        <span className="chip chip-agent">Direction B · Briefing</span>
        <span className="muted hidden text-[12.5px] sm:inline">Conversation first: you talk to the company</span>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[720px] flex-col gap-7 px-4 py-8">
            <div className="text-center">
              <div className="muted text-[12.5px]">Tuesday 22 December</div>
              <h1 className="mt-1 text-[28px] leading-tight font-semibold tracking-[-0.025em]">Good morning, {first}.</h1>
            </div>

            <Bubble
              m={{
                from: 'aix',
                body: (
                  <>
                    Overnight the company finished <b>212 pieces of work</b> without anyone being asked. Cash collection is 8% ahead of plan and quotes
                    are going out in 2.6 hours.{' '}
                    {open.length > 0 ? (
                      <>
                        <b>{open.length === 1 ? 'One thing needs' : `${open.length} things need`} a person today.</b>
                      </>
                    ) : (
                      <b>Nothing needs you today.</b>
                    )}
                  </>
                ),
              }}
            />

            {open.map((d) => (
              <Bubble
                key={d.id}
                m={{
                  from: d.agentId,
                  body: (
                    <div className="card mt-1 p-4">
                      <div className="flex items-center gap-1.5 text-[12px] font-medium text-human">
                        <Hand size={12} /> {ruleById(d.ruleId).name} · {dueText(d.due).toLowerCase()}
                      </div>
                      <div className="mt-1.5 text-[15px] leading-snug font-semibold">{d.title}</div>
                      <p className="mt-1 text-[13.5px] text-ink-2">{d.recommendation}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            const o = d.options.find((x) => x.recommended) ?? d.options[0]
                            s.resolveDecision(d.id, 'approved', o.label)
                            s.toast(`Decided. ${agentById(d.agentId).name} carries on.`)
                          }}
                        >
                          <Check size={14} /> {d.options.find((x) => x.recommended)?.label ?? 'Approve'}
                        </button>
                        <Link to={`/inbox?i=${d.id}`} className="btn">
                          See the evidence <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </div>
                  ),
                }}
              />
            ))}

            <Bubble
              m={{
                from: 'aix',
                body: (
                  <>
                    Two goals are worth a look. The rest are on track.
                    <div className="mt-2 flex flex-col gap-2">
                      {s.goals
                        .filter((g) => g.health !== 'on-track')
                        .map((g) => (
                          <Link key={g.id} to={`/goals/${g.id}`} className="card flex items-center gap-3 p-3 hover:shadow-pop">
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[13.5px] font-medium">{g.title}</div>
                              <div className="mt-1.5 flex items-center gap-2">
                                <span className="w-24">
                                  <Meter value={progress(g)} max={1} tone="human" />
                                </span>
                                <span className="muted text-[12px]">
                                  {fmt(g.metric.now, g.metric.unit)} of {fmt(g.metric.target, g.metric.unit)}
                                </span>
                              </div>
                            </div>
                            <Sparkline data={g.history} width={72} height={26} color="var(--human)" />
                            {healthChip(g.health)}
                          </Link>
                        ))}
                    </div>
                  </>
                ),
              }}
            />

            {extra.map((m, i) => (
              <Bubble key={i} m={m} />
            ))}
            <div ref={end} />
          </div>
        </main>

        <aside className="hidden w-[280px] shrink-0 overflow-y-auto border-l border-line p-5 xl:block">
          <div className="eyebrow mb-3">The herd, right now</div>
          <div className="flex flex-col gap-3">
            {s.agents.map((a) => (
              <div key={a.id} className="flex items-center gap-2.5">
                <Avatar who={{ kind: 'agent', id: a.id }} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{a.name}</div>
                  <div className="muted truncate text-[12px]">{a.role}</div>
                </div>
                <span
                  className={cx('size-2 rounded-full', a.state === 'working' ? 'live-dot bg-ok' : a.state === 'waiting' ? 'bg-human' : a.state === 'paused' ? 'bg-bad' : 'bg-ink-3')}
                  title={a.state}
                />
              </div>
            ))}
          </div>
        </aside>
      </div>

      <div className="shrink-0 border-t border-line bg-bg px-4 py-3">
        <div className="mx-auto max-w-[720px]">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {['Why is plywood still at risk?', 'How is cash collection going?', 'Set a goal: win back lapsed customers'].map((q) => (
              <button key={q} className="chip h-7 cursor-pointer px-2.5 hover:bg-surface-3" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault()
              ask(draft)
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask the company anything, or give it a goal"
              aria-label="Ask the company"
              className="h-12 w-full rounded-full border border-line-strong bg-surface pr-14 pl-5 text-[15px] shadow-card outline-none placeholder:text-ink-3 focus:border-agent"
            />
            <button className="absolute top-1.5 right-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-ink text-bg disabled:opacity-40" disabled={!draft.trim()} aria-label="Send">
              <ArrowUp size={17} />
            </button>
          </form>
        </div>
      </div>
      <Toasts />
    </div>
  )
}
