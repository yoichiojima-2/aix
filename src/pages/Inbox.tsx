import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUp, Bell, Check, ChevronRight, CircleHelp, Hand, MessageSquare, ShieldCheck, Undo2, X } from 'lucide-react'
import { agentById, goalById, humanById, ruleById, totals } from '../data/mock'
import type { Decision, Notice, WorkItem } from '../data/types'
import { useStore } from '../lib/store'
import { Link, useGo } from '../lib/nav'
import { Avatar, BackLink, PageHeader, ZoneChip, cx, dueText, firstName, pct } from '../components/ui'

// The exception inbox. Exactly three kinds of thing may land here:
//   decide  an agent wants to do something only a person should approve
//   answer  an agent is missing a fact or a judgment and asks instead of guessing
//   know    something happened that a person should be aware of, with nothing to do
// Everything else the herd does stays out of the way.
//
// On a phone the list and the item are two screens. On a desk they sit side by side.

type Item =
  | { kind: 'decide'; id: string; d: Decision }
  | { kind: 'answer'; id: string; w: WorkItem }
  | { kind: 'know'; id: string; n: Notice }

const kinds = {
  decide: { label: 'Decide', hint: 'An agent wants to act, and a rule says a person approves first', icon: Hand },
  answer: { label: 'Answer', hint: 'An agent is missing something and asks instead of guessing', icon: CircleHelp },
  know: { label: 'Know', hint: 'Worth your attention, nothing to do', icon: Bell },
} as const

const isDesk = () => typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1024px)').matches

function Row({ item, selected }: { item: Item; selected: boolean }) {
  const agentId = item.kind === 'decide' ? item.d.agentId : item.kind === 'answer' ? item.w.askBy : item.n.agentId
  const forId = item.kind === 'decide' ? item.d.forId : item.kind === 'answer' ? item.w.assignee.id : item.n.forId
  const title = item.kind === 'decide' ? item.d.title : item.kind === 'answer' ? (item.w.ask ?? item.w.title) : item.n.title
  const meta = item.kind === 'decide' ? dueText(item.d.due) : item.kind === 'answer' ? item.w.updated : item.n.at
  return (
    <Link
      to={`/inbox/${item.id}`}
      dir={isDesk() ? 'none' : 'forward'}
      className={cx(
        'press flex items-start gap-3 rounded-[22px] border p-4 text-left',
        selected ? 'border-line bg-surface shadow-card lg:border-ink' : 'border-line bg-surface hover:bg-surface-2/60',
      )}
    >
      {agentId ? (
        <Avatar who={{ kind: 'agent', id: agentId }} size={36} />
      ) : (
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-3">
          <Bell size={16} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[12.5px]">
          <span className="font-medium">{agentId ? agentById(agentId).name : 'aix'}</span>
          <span className="muted truncate">for {firstName(forId)}</span>
          <span className={cx('ml-auto shrink-0', item.kind === 'decide' ? 'font-medium text-human' : 'muted')}>{meta}</span>
        </span>
        <span className="mt-1 line-clamp-3 block text-[15px] leading-snug font-medium">{title}</span>
      </span>
      <ChevronRight size={17} className="mt-2.5 shrink-0 text-ink-3 lg:hidden" />
    </Link>
  )
}

function Panel({ chips, title, children }: { chips: ReactNode; title: string; children: ReactNode }) {
  return (
    <article className="card min-w-0 p-5 lg:p-8">
      <div className="flex flex-wrap items-center gap-1.5">{chips}</div>
      <h2 className="font-display mt-4 text-[31px] leading-[1.06] tracking-[-0.015em] lg:text-[38px]">{title}</h2>
      {children}
    </article>
  )
}

/** After an item is dealt with: where to go next, so the thumb never has to hunt. */
function NextUp({ next }: { next?: Item }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {next && (
        <Link to={`/inbox/${next.id}`} dir={isDesk() ? 'none' : 'forward'} className="btn btn-primary">
          Next in the inbox <ArrowRight size={15} />
        </Link>
      )}
      <Link to="/inbox" dir="back" className="btn lg:hidden">
        Back to the inbox
      </Link>
    </div>
  )
}

function DecideDetail({ d, next }: { d: Decision; next?: Item }) {
  const s = useStore()
  const [choice, setChoice] = useState(0)
  const [asking, setAsking] = useState(false)
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState<string[]>([])
  useEffect(() => setChoice(Math.max(0, d.options.findIndex((o) => o.recommended))), [d.id, d.options])
  const agent = agentById(d.agentId)
  const rule = ruleById(d.ruleId)

  return (
    <Panel
      title={d.title}
      chips={
        <>
          <span className="chip chip-human">
            <Hand size={11} /> Decide
          </span>
          <ZoneChip zone={d.zone} />
          <button className="chip mono cursor-pointer hover:bg-surface-3" onClick={() => s.openWork(d.workKey)}>
            {d.workKey}
          </button>
          {d.reversible ? (
            <span className="chip chip-ok">
              <Undo2 size={11} /> Can be undone
            </span>
          ) : (
            <span className="chip">Cannot be undone</span>
          )}
        </>
      }
    >
      <p className="muted mt-2 text-[13.5px]">
        For {humanById(d.forId).name} · {dueText(d.due)}
      </p>

      <Link to="/guardrails" className="press mt-5 flex items-start gap-3 rounded-[20px] bg-human-soft p-4">
        <Hand size={18} className="mt-0.5 shrink-0 text-human" />
        <span className="text-[14.5px] leading-snug">
          <span className="font-semibold text-human">Why this reached a person:</span> {rule.name.toLowerCase()}. <span className="text-ink-2">{rule.detail}</span>
        </span>
      </Link>

      <div className="mt-6 flex items-start gap-3.5">
        <Link to={`/agents/${agent.id}`} dir="forward" className="press shrink-0">
          <Avatar who={{ kind: 'agent', id: d.agentId }} size={44} />
        </Link>
        <div className="min-w-0">
          <div className="text-[13.5px]">
            <span className="font-semibold">{agent.name}</span> <span className="muted">· {agent.role} · recommends</span>
          </div>
          <p className="font-display mt-1.5 text-[23px] leading-[1.18]">{d.recommendation}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {d.why.map((w) => (
              <li key={w} className="flex gap-2.5 text-[14.5px] leading-snug text-ink-2">
                <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ink-3" /> {w}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line">
        {d.evidence.map((e) => (
          <div key={e.label} className="bg-surface px-4 py-3.5">
            <div className="muted text-[12px] leading-tight">{e.label}</div>
            <div className="num mt-1.5 text-[24px]">{e.value}</div>
          </div>
        ))}
      </div>

      {d.status === 'open' ? (
        <>
          <div className="eyebrow mt-8 mb-3">Your call</div>
          <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Options">
            {d.options.map((o, i) => (
              <button
                key={o.label}
                role="radio"
                aria-checked={choice === i}
                onClick={() => setChoice(i)}
                className={cx(
                  'press flex items-start gap-3.5 rounded-[20px] border p-4 text-left',
                  choice === i ? 'border-ink bg-surface-2/70' : 'border-line hover:bg-surface-2/50',
                )}
              >
                <span className={cx('mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors', choice === i ? 'border-ink bg-ink' : 'border-line-strong')}>
                  {choice === i && <Check size={12} strokeWidth={3} className="pop-in text-bg" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-[15.5px] font-medium">
                    {o.label}
                    {o.recommended && <span className="chip chip-agent">Recommended</span>}
                  </span>
                  <span className="muted mt-1 block text-[14px] leading-snug">{o.effect}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-start gap-2.5 text-[13.5px] leading-snug text-ink-2">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-ink-3" />
            <span>
              <span className="font-medium text-ink">What happens next:</span> {d.ifApproved}
            </span>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 border-t border-line pt-5 sm:flex-row sm:items-center">
            <button
              className="btn btn-primary h-12 px-6 text-[15px]"
              onClick={() => {
                const o = d.options[choice]
                const declined = /^(decline|close|stay)/i.test(o.label)
                s.resolveDecision(d.id, declined ? 'declined' : 'approved', o.label)
                s.toast(`Decided. ${agent.name} carries on from here.`)
              }}
            >
              <Check size={17} /> Confirm: {d.options[choice]?.label}
            </button>
            <button className="btn h-12" onClick={() => setAsking((a) => !a)} aria-expanded={asking}>
              <MessageSquare size={16} /> Ask a question first
            </button>
          </div>

          {asked.map((q) => (
            <div key={q} className="rise mt-4 flex justify-end">
              <div className="max-w-[86%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[14.5px] text-bg">{q}</div>
            </div>
          ))}
          {asked.length > 0 && (
            <div className="rise mt-2.5 flex items-start gap-2.5 text-[13.5px] text-ink-2">
              <Avatar who={{ kind: 'agent', id: agent.id }} size={24} />
              <span>
                {agent.name} is answering in the Slack thread for this decision. The decision waits for you.{' '}
                <button className="cursor-pointer font-medium text-ink underline underline-offset-2" onClick={() => s.openWork(d.workKey)}>
                  Open the conversation
                </button>
              </span>
            </div>
          )}
          {asking && (
            <form
              className="rise relative mt-4"
              onSubmit={(e) => {
                e.preventDefault()
                const q = question.trim()
                if (!q) return
                s.messageWork(d.workKey, q)
                setAsked((a) => [...a, q])
                setQuestion('')
                setAsking(false)
              }}
            >
              <input autoFocus value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={`Ask ${agent.name} anything about this`} aria-label="Your question" className="field h-12 rounded-full pr-14" />
              <button className="absolute top-1.5 right-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-ink text-bg disabled:opacity-40" disabled={!question.trim()} aria-label="Send the question">
                <ArrowUp size={17} />
              </button>
            </form>
          )}
          <p className="muted mt-4 text-[12.5px]">The same decision can be made from its Slack thread.</p>
        </>
      ) : (
        <div className="pop-in mt-8 rounded-[20px] bg-surface-2/80 p-5">
          <div className="flex items-center gap-3">
            <span className={cx('inline-flex size-10 shrink-0 items-center justify-center rounded-full', d.status === 'approved' ? 'bg-ok-soft text-ok' : 'bg-surface-3 text-ink-2')}>
              {d.status === 'approved' ? <Check size={19} /> : <X size={19} />}
            </span>
            <span className="text-[15px] leading-snug">
              You {d.status === 'approved' ? 'approved' : 'declined'} this just now. {agent.name} has picked it up again.
            </span>
          </div>
          <NextUp next={next} />
        </div>
      )}
    </Panel>
  )
}

function AnswerDetail({ w, next }: { w: WorkItem; next?: Item }) {
  const s = useStore()
  const go = useGo()
  const [text, setText] = useState('')
  const asker = w.askBy ? agentById(w.askBy) : null
  const send = (answer: string) => {
    s.answerAsk(w.key, answer)
    s.toast(`Answer sent. ${asker?.name ?? 'The agent'} carries on.`)
    go(next ? `/inbox/${next.id}` : '/inbox', { dir: isDesk() ? 'none' : next ? 'forward' : 'back' })
  }
  return (
    <Panel
      title={w.ask ?? w.title}
      chips={
        <>
          <span className="chip chip-human">
            <CircleHelp size={11} /> Answer
          </span>
          <ZoneChip zone={w.zone} />
          <button className="chip mono cursor-pointer hover:bg-surface-3" onClick={() => s.openWork(w.key)}>
            {w.key}
          </button>
        </>
      }
    >
      <p className="muted mt-2 text-[13.5px]">For {humanById(w.assignee.id).name}</p>
      <div className="mt-5 flex items-start gap-3.5">
        {asker && (
          <Link to={`/agents/${asker.id}`} dir="forward" className="press shrink-0">
            <Avatar who={{ kind: 'agent', id: asker.id }} size={44} />
          </Link>
        )}
        <div className="min-w-0">
          {asker && (
            <div className="text-[13.5px]">
              <span className="font-semibold">{asker.name}</span> <span className="muted">· {asker.role}</span>
            </div>
          )}
          <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{w.summary}</p>
          <p className="muted mt-3 text-[13.5px] leading-snug">
            Part of “{w.title}”, for the goal{' '}
            <Link to={`/goals/${w.goalId}`} dir="forward" className="font-medium text-ink underline underline-offset-2">
              {goalById(w.goalId).title}
            </Link>
            . Everything else on this work carries on while the question waits.
          </p>
        </div>
      </div>

      <div className="eyebrow mt-8 mb-3">Your answer</div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        {(w.askOptions ?? ['Yes, go ahead', 'No']).map((o, i) => (
          <button key={o} className={cx('btn h-12 px-6 text-[15px]', i === 0 && 'btn-primary')} onClick={() => send(o)}>
            {o}
          </button>
        ))}
      </div>
      <form
        className="relative mt-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) send(text.trim())
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Or answer in your own words" aria-label="Answer in your own words" className="field h-12 rounded-full pr-14" />
        <button className="absolute top-1.5 right-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-ink text-bg disabled:opacity-40" disabled={!text.trim()} aria-label="Send">
          <ArrowUp size={17} />
        </button>
      </form>
      <p className="muted mt-4 text-[12.5px]">Also answerable in the Slack thread. An answer here shows up there too.</p>
    </Panel>
  )
}

function KnowDetail({ n, next }: { n: Notice; next?: Item }) {
  const s = useStore()
  const go = useGo()
  const leave = () => go(next ? `/inbox/${next.id}` : '/inbox', { dir: isDesk() ? 'none' : next ? 'forward' : 'back' })
  return (
    <Panel
      title={n.title}
      chips={
        <>
          <span className="chip">
            <Bell size={11} /> Know
          </span>
          <span className="chip">Today, {n.at}</span>
        </>
      }
    >
      <p className="muted mt-2 text-[13.5px]">For {humanById(n.forId).name}</p>
      <p className="mt-5 text-[16px] leading-relaxed text-ink-2">{n.detail}</p>
      {n.agentId && (
        <Link to={`/agents/${n.agentId}`} dir="forward" className="press mt-5 flex items-center gap-3 rounded-[20px] border border-line p-3.5 hover:bg-surface-2/60">
          <Avatar who={{ kind: 'agent', id: n.agentId }} size={36} />
          <span className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-medium">{agentById(n.agentId).name}</span>
            <span className="muted block truncate text-[13px]">{agentById(n.agentId).role}</span>
          </span>
          <ChevronRight size={17} className="text-ink-3" />
        </Link>
      )}
      <div className="mt-6 flex flex-col gap-2.5 border-t border-line pt-5 sm:flex-row sm:items-center">
        <button
          className="btn btn-primary h-12 px-6 text-[15px]"
          onClick={() => {
            s.dismissNotice(n.id)
            s.toast('Cleared from the inbox')
            leave()
          }}
        >
          <Check size={17} /> Got it
        </button>
        {n.action && (
          <button
            className="btn h-12"
            onClick={() => {
              s.dismissNotice(n.id)
              s.toast(`Done: ${n.action!.charAt(0).toLowerCase()}${n.action!.slice(1)}`)
              leave()
            }}
          >
            {n.action}
          </button>
        )}
        <span className="muted text-[12.5px] sm:ml-auto">Nothing waits on this</span>
      </div>
    </Panel>
  )
}

export function Inbox() {
  const s = useStore()
  const { id } = useParams()
  const [params] = useSearchParams()
  const legacy = params.get('i') ?? params.get('d')

  const open: Item[] = [
    ...s.decisions.filter((d) => d.status === 'open').map((d) => ({ kind: 'decide' as const, id: d.id, d })),
    ...s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask).map((w) => ({ kind: 'answer' as const, id: w.key, w })),
    ...s.notices.map((n) => ({ kind: 'know' as const, id: n.id, n })),
  ]
  const settled = s.decisions.filter((d) => d.status !== 'open')
  const settledItem = (d: Decision): Item => ({ kind: 'decide', id: d.id, d })
  const wanted = open.find((i) => i.id === id) ?? (settled.find((d) => d.id === id) ? settledItem(settled.find((d) => d.id === id)!) : undefined)
  // On a desk something is always selected. On a phone the bare address is the list.
  const selected = wanted ?? open[0] ?? (settled[0] ? settledItem(settled[0]) : undefined)
  const next = open.find((i) => i.id !== selected?.id)
  const share = totals.decisionsThisWeek / totals.finishedThisWeek

  if (legacy) return <Navigate to={`/inbox/${legacy}`} replace />

  return (
    <>
      <div className={cx(id && 'hidden lg:block')}>
        <PageHeader
          eyebrow={open.length === 0 ? 'Nothing waiting' : `${open.filter((i) => i.kind !== 'know').length} waiting on a person · ${open.filter((i) => i.kind === 'know').length} to know`}
          title={
            <>
              Inbox <em className="text-ink-3">by exception</em>
            </>
          }
          lead={
            <>
              Only three kinds of thing may land here: a decision, a question, or something worth knowing. This week people decided {totals.decisionsThisWeek} times across{' '}
              {totals.finishedThisWeek.toLocaleString('en-US')} pieces of work ({pct(share, 1)}).{' '}
              <Link to="/guardrails" className="font-medium text-ink underline underline-offset-2">
                See the rules that decide
              </Link>
              .
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[390px_minmax(0,1fr)]">
        <div className={cx('min-w-0 flex-col gap-2', id ? 'hidden lg:flex' : 'flex')}>
          {open.length === 0 && (
            <div className="card flex items-center gap-4 p-5">
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-ok-soft text-ok">
                <Check size={20} />
              </span>
              <span>
                <span className="h-card block">Inbox clear</span>
                <span className="muted text-[14px]">Nothing needs a person.</span>
              </span>
            </div>
          )}
          {(Object.keys(kinds) as (keyof typeof kinds)[]).map((k) => {
            const items = open.filter((i) => i.kind === k)
            if (items.length === 0) return null
            const Icon = kinds[k].icon
            return (
              <section key={k} className="mb-5" aria-label={kinds[k].label}>
                <div className="mb-2.5 px-1">
                  <div className={cx('flex items-center gap-2 text-[13px] font-semibold tracking-wide', k !== 'know' ? 'text-human' : 'text-ink-2')}>
                    <Icon size={14} /> {kinds[k].label} · {items.length}
                  </div>
                  <div className="muted mt-0.5 text-[12.5px] leading-snug">{kinds[k].hint}</div>
                </div>
                <div className="stagger flex flex-col gap-2.5">
                  {items.map((i) => (
                    <Row key={i.id} item={i} selected={selected?.id === i.id} />
                  ))}
                </div>
              </section>
            )
          })}
          {settled.length > 0 && (
            <section aria-label="Settled">
              <div className="eyebrow mb-2.5 px-1">Settled</div>
              <div className="flex flex-col gap-2.5 opacity-70">
                {settled.map((d) => (
                  <Row key={d.id} item={settledItem(d)} selected={selected?.id === d.id} />
                ))}
              </div>
            </section>
          )}
        </div>

        <div className={cx('min-w-0', !id && 'hidden lg:block')}>
          <div className="lg:hidden">
            <BackLink to="/inbox">Inbox</BackLink>
          </div>
          <div key={selected?.id} className="desk-rise">
            {selected?.kind === 'decide' && <DecideDetail d={selected.d} next={next} />}
            {selected?.kind === 'answer' && <AnswerDetail w={selected.w} next={next} />}
            {selected?.kind === 'know' && <KnowDetail n={selected.n} next={next} />}
            {!selected && (
              <div className="card p-8 text-center">
                <div className="font-display text-[28px]">All settled.</div>
                <p className="muted mt-1">The herd is working inside its guardrails.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
