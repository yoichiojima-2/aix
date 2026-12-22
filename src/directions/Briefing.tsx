import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUp, ArrowUpRight, Check, ChevronLeft, Hand } from 'lucide-react'
import { agentById, humanById, me, ruleById } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt, progress } from '../lib/goal'
import { Link } from '../lib/nav'
import { Aurora, GoalPlate, HerdField } from '../components/art'
import { Avatar, Dot, Meter, cx, dueText, healthChip } from '../components/ui'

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
          <Link to={`/agents/${m.from}`} dir="forward" className="press shrink-0 self-start">
            <Avatar who={{ kind: 'agent', id: m.from }} size={34} />
          </Link>
        ) : (
          <span className="font-display inline-flex size-[34px] shrink-0 items-center justify-center rounded-[30%] bg-ink text-[20px] text-bg italic">a</span>
        ))}
      <div className={cx('min-w-0', mine ? 'max-w-[84%]' : 'flex-1')}>
        {!mine && <div className="mb-1 text-[13px] font-semibold">{agent ? `${agentById(m.from).name} · ${agentById(m.from).role}` : 'aix'}</div>}
        <div className={cx('text-[16px] leading-relaxed', mine ? 'rounded-[22px] rounded-br-md bg-ink px-4 py-2.5 text-bg' : 'text-ink')}>{m.body}</div>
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

const prompts = ['Why is plywood still at risk?', 'How is cash collection going?', 'Set a goal: win back lapsed customers']

export function Briefing() {
  const s = useStore()
  const open = s.decisions.filter((d) => d.status === 'open')
  const [extra, setExtra] = useState<Msg[]>([])
  const [typing, setTyping] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const first = humanById(me).name.split(' ')[0]

  useEffect(() => {
    if (extra.length || typing) end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [extra.length, typing])

  const ask = (text: string) => {
    const t = text.trim()
    if (!t) return
    setDraft('')
    const goal = t.match(/^set a goal:?\s*(.+)$/i)
    if (goal) {
      setExtra((x) => [...x, { from: 'me', body: t }, { from: 'aix', body: 'Here is how I would plan that. Change anything before it starts.' }])
      s.composeGoal(goal[1].charAt(0).toUpperCase() + goal[1].slice(1))
      return
    }
    const key = /plywood|stock|supplier/i.test(t) ? 'plywood' : /cash|paid|invoice|money/i.test(t) ? 'cash' : 'default'
    setExtra((x) => [...x, { from: 'me', body: t }])
    setTyping(canned[key].from)
    setTimeout(() => {
      setTyping(null)
      setExtra((x) => [...x, { from: canned[key].from, body: canned[key].text }])
    }, 900)
  }

  return (
    <div className="vt-page relative flex h-full flex-col bg-bg">
      <header className="glass absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-2 border-b border-line px-3 lg:px-6">
        <Link to="/directions" dir="back" className="muted inline-flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1 text-[14px] font-medium hover:bg-surface-2 hover:text-ink">
          <ChevronLeft size={18} /> Directions
        </Link>
        <span className="chip chip-agent ml-auto">B · Briefing</span>
      </header>

      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex max-w-[720px] flex-col gap-7 px-4 pt-[72px] pb-8">
            <section className="stage grain relative overflow-hidden rounded-[32px]">
              <Aurora className="opacity-80" />
              <HerdField seed="briefing" className="absolute inset-0 size-full opacity-60" waiting={open.length} paused={s.herdPaused} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0d] via-[#0b0b0d]/40 to-transparent" />
              <div className="stagger relative flex min-h-[300px] flex-col justify-end p-6 lg:p-8">
                <div className="eyebrow text-ink-2">Tuesday 22 December</div>
                <h1 className="h-hero mt-2">
                  Good morning, <em>{first}.</em>
                </h1>
                <p className="mt-3 text-[17px] leading-relaxed text-ink-2">
                  Overnight the company finished <span className="text-ink">212 pieces of work</span> without anyone being asked. Cash collection is 8% ahead of plan and quotes are going out in 2.6
                  hours.{' '}
                  {open.length > 0 ? (
                    <span className="text-human">{open.length === 1 ? 'One thing needs' : `${open.length} things need`} a person today.</span>
                  ) : (
                    <span className="text-ok">Nothing needs you today.</span>
                  )}
                </p>
              </div>
            </section>

            {open.map((d) => (
              <Bubble
                key={d.id}
                m={{
                  from: d.agentId,
                  body: (
                    <div className="card relative mt-1 overflow-hidden p-5">
                      <span className="absolute inset-x-0 top-0 h-1 bg-human-bright" />
                      <div className="flex flex-wrap items-center gap-x-2 text-[12.5px] font-medium text-human">
                        <Hand size={13} /> {ruleById(d.ruleId).name} · {dueText(d.due).toLowerCase()}
                      </div>
                      <div className="font-display mt-2.5 text-[23px] leading-[1.12]">{d.title}</div>
                      <p className="mt-2 text-[14.5px] leading-snug text-ink-2">{d.recommendation}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            const o = d.options.find((x) => x.recommended) ?? d.options[0]
                            s.resolveDecision(d.id, 'approved', o.label)
                            s.toast(`Decided. ${agentById(d.agentId).name} carries on.`)
                          }}
                        >
                          <Check size={15} /> {d.options.find((x) => x.recommended)?.label ?? 'Approve'}
                        </button>
                        <Link to={`/inbox/${d.id}`} dir="forward" className="btn">
                          See the evidence <ArrowUpRight size={15} />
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
                    {s.goals.filter((g) => g.health !== 'on-track').length === 0 ? 'Every goal is on track.' : 'Two goals are worth a look. The rest are on track.'}
                    <div className="mt-3 flex flex-col gap-2.5">
                      {s.goals
                        .filter((g) => g.health !== 'on-track')
                        .map((g) => (
                          <Link key={g.id} to={`/goals/${g.id}`} dir="forward" className="card press lift flex items-center gap-3.5 p-3">
                            <GoalPlate seed={g.id} tone={g.zone} progress={progress(g)} className="size-14 shrink-0 rounded-2xl" style={{ viewTransitionName: `plate-${g.id}` }} />
                            <div className="min-w-0 flex-1">
                              <div className="line-clamp-2 text-[14.5px] leading-snug font-medium">{g.title}</div>
                              <div className="mt-1.5 flex items-center gap-2">
                                <span className="w-20">
                                  <Meter value={progress(g)} max={1} tone="human" />
                                </span>
                                <span className="muted text-[12.5px]">
                                  {fmt(g.metric.now, g.metric.unit)} of {fmt(g.metric.target, g.metric.unit)}
                                </span>
                              </div>
                            </div>
                            <span className="hidden sm:block">{healthChip(g.health)}</span>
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
            {typing && (
              <div className="rise flex items-center gap-3">
                <Avatar who={{ kind: 'agent', id: typing }} size={34} />
                <span className="inline-flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="live-dot size-2 rounded-full bg-ink-3" style={{ animationDelay: `${i * 0.18}s` }} />
                  ))}
                </span>
              </div>
            )}
            <div ref={end} />
          </div>
        </main>

        <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l border-line px-5 pt-[76px] pb-6 xl:block">
          <div className="eyebrow mb-3">The herd, right now</div>
          <div className="-mx-2 flex flex-col">
            {s.agents.map((a) => (
              <Link key={a.id} to={`/agents/${a.id}`} dir="forward" className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-2">
                <Avatar who={{ kind: 'agent', id: a.id }} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-medium">{a.name}</div>
                  <div className="muted truncate text-[12.5px]">{a.role}</div>
                </div>
                <Dot
                  tone={s.herdPaused || a.state === 'paused' ? 'bad' : a.state === 'working' ? 'ok' : a.state === 'waiting' ? 'human' : 'idle'}
                  live={!s.herdPaused && a.state === 'working'}
                />
              </Link>
            ))}
          </div>
        </aside>
      </div>

      <div className="glass shrink-0 border-t border-line px-4 pt-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto max-w-[720px]">
          <div className="no-scrollbar -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4">
            {prompts.map((q) => (
              <button key={q} className="chip press h-9 shrink-0 px-3.5 text-[13.5px] hover:bg-surface-3" onClick={() => ask(q)}>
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
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask the company anything, or give it a goal" aria-label="Ask the company" className="field h-[52px] rounded-full pr-14 pl-5" />
            <button className="absolute top-1.5 right-1.5 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-ink text-bg transition-transform active:scale-90 disabled:opacity-40" disabled={!draft.trim()} aria-label="Send">
              <ArrowUp size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
