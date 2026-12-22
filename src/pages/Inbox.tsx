import { useEffect, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, Check, CircleHelp, Hand, MessageSquare, ShieldCheck, Undo2, X } from 'lucide-react'
import { agentById, goalById, humanById, ruleById, totals } from '../data/mock'
import type { Decision, Notice, WorkItem } from '../data/types'
import { useStore } from '../lib/store'
import { Avatar, PageHeader, ZoneChip, cx, dueText, pct } from '../components/ui'

// The exception inbox. Exactly three kinds of thing may land here:
//   decide  an agent wants to do something only a person should approve
//   answer  an agent is missing a fact or a judgment and asks instead of guessing
//   know    something happened that a person should be aware of, with nothing to do
// Everything else the herd does stays out of the way.

type Item =
  | { kind: 'decide'; id: string; d: Decision }
  | { kind: 'answer'; id: string; w: WorkItem }
  | { kind: 'know'; id: string; n: Notice }

const kinds = {
  decide: { label: 'Decide', hint: 'An agent wants to act and a rule says a person approves first', icon: Hand },
  answer: { label: 'Answer', hint: 'An agent is missing something and asks instead of guessing', icon: CircleHelp },
  know: { label: 'Know', hint: 'Worth your attention, nothing to do', icon: Bell },
} as const

const first = (id: string) => humanById(id).name.split(' ')[0]

function Row({ item, selected, onSelect }: { item: Item; selected: boolean; onSelect: () => void }) {
  const agentId = item.kind === 'decide' ? item.d.agentId : item.kind === 'answer' ? item.w.askBy : item.n.agentId
  const forId = item.kind === 'decide' ? item.d.forId : item.kind === 'answer' ? item.w.assignee.id : item.n.forId
  const title = item.kind === 'decide' ? item.d.title : item.kind === 'answer' ? (item.w.ask ?? item.w.title) : item.n.title
  const meta = item.kind === 'decide' ? dueText(item.d.due) : item.kind === 'answer' ? item.w.updated : item.n.at
  return (
    <button
      onClick={onSelect}
      className={cx(
        'block w-full cursor-pointer rounded-xl border p-3 text-left transition-colors',
        selected ? 'border-ink bg-surface shadow-card' : 'border-line bg-surface hover:bg-surface-2',
      )}
    >
      <div className="flex items-center gap-1.5 text-[12px]">
        {agentId ? <Avatar who={{ kind: 'agent', id: agentId }} size={18} /> : <Bell size={14} className="text-ink-3" />}
        <span className="font-medium">{agentId ? agentById(agentId).name : 'aix'}</span>
        <span className="muted">· for {first(forId)}</span>
        <span className="muted ml-auto">{meta}</span>
      </div>
      <div className="mt-1.5 text-[13.5px] leading-snug font-medium">{title}</div>
    </button>
  )
}

function Shell({ chips, title, children }: { chips: ReactNode; title: string; children: ReactNode }) {
  return (
    <article className="card min-w-0 p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-1.5">{chips}</div>
      <h2 className="mt-3 text-[20px] leading-snug font-semibold tracking-[-0.015em]">{title}</h2>
      {children}
    </article>
  )
}

function DecideDetail({ d }: { d: Decision }) {
  const s = useStore()
  const [choice, setChoice] = useState(0)
  useEffect(() => setChoice(Math.max(0, d.options.findIndex((o) => o.recommended))), [d.id, d.options])
  const agent = agentById(d.agentId)

  return (
    <Shell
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
          <span className="muted ml-auto text-[12px]">For {humanById(d.forId).name}</span>
        </>
      }
    >
      <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-human-soft px-3.5 py-3">
        <Hand size={16} className="mt-0.5 shrink-0 text-human" />
        <div className="text-[13.5px]">
          <span className="font-semibold text-human">Why this reached a person:</span> {ruleById(d.ruleId).name.toLowerCase()}.{' '}
          <span className="text-ink-2">{ruleById(d.ruleId).detail}</span>
        </div>
      </div>

      <div className="mt-5 flex items-start gap-3">
        <Avatar who={{ kind: 'agent', id: d.agentId }} size={32} />
        <div className="min-w-0">
          <div className="text-[13px] font-semibold">
            {agent.name} <span className="muted font-normal">· {agent.role}</span>
          </div>
          <p className="mt-0.5 text-[15px] font-medium">{d.recommendation}</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {d.why.map((w) => (
              <li key={w} className="flex gap-2 text-[13.5px] text-ink-2">
                <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ink-3" /> {w}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
        {d.evidence.map((e) => (
          <div key={e.label} className="bg-surface px-3 py-2.5">
            <div className="muted text-[11.5px]">{e.label}</div>
            <div className="mt-0.5 text-[13px] font-semibold">{e.value}</div>
          </div>
        ))}
      </div>

      {d.status === 'open' ? (
        <>
          <div className="eyebrow mt-6 mb-2">Your call</div>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Options">
            {d.options.map((o, i) => (
              <button
                key={o.label}
                role="radio"
                aria-checked={choice === i}
                onClick={() => setChoice(i)}
                className={cx(
                  'flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors',
                  choice === i ? 'border-ink bg-surface-2' : 'border-line hover:bg-surface-2',
                )}
              >
                <span className={cx('mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border', choice === i ? 'border-ink bg-ink' : 'border-line-strong')}>
                  {choice === i && <span className="size-1.5 rounded-full bg-bg" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                    {o.label}
                    {o.recommended && <span className="chip chip-agent">Recommended</span>}
                  </span>
                  <span className="muted mt-0.5 block text-[13px]">{o.effect}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2 text-[12.5px] text-ink-2">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-ink-3" />
            <span>
              <span className="font-medium text-ink">What happens next:</span> {d.ifApproved}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <button
              className="btn btn-primary h-9 px-4"
              onClick={() => {
                const o = d.options[choice]
                const declined = /^(decline|close|stay)/i.test(o.label)
                s.resolveDecision(d.id, declined ? 'declined' : 'approved', o.label)
                s.toast(`Decided. ${agent.name} carries on from here.`)
              }}
            >
              <Check size={15} /> Confirm: {d.options[choice]?.label}
            </button>
            <button className="btn h-9" onClick={() => s.toast('Your question went to the Slack thread for this decision', 'agent')}>
              <MessageSquare size={14} /> Ask a question first
            </button>
            <span className="muted ml-auto text-[12px]">Also answerable from Slack</span>
          </div>
        </>
      ) : (
        <div className="mt-6 flex items-center gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[13.5px]">
          {d.status === 'approved' ? <Check size={16} className="text-ok" /> : <X size={16} className="text-ink-3" />}
          <span>
            You {d.status === 'approved' ? 'approved' : 'declined'} this just now. {agent.name} has picked it up again.
          </span>
        </div>
      )}
    </Shell>
  )
}

function AnswerDetail({ w }: { w: WorkItem }) {
  const s = useStore()
  const [text, setText] = useState('')
  const asker = w.askBy ? agentById(w.askBy) : null
  const send = (answer: string) => {
    s.answerAsk(w.key, answer)
    s.toast(`Answer sent. ${asker?.name ?? 'The agent'} carries on.`)
  }
  return (
    <Shell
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
          <span className="muted ml-auto text-[12px]">For {humanById(w.assignee.id).name}</span>
        </>
      }
    >
      <div className="mt-4 flex items-start gap-3">
        {asker && <Avatar who={{ kind: 'agent', id: asker.id }} size={32} />}
        <div className="min-w-0">
          {asker && (
            <div className="text-[13px] font-semibold">
              {asker.name} <span className="muted font-normal">· {asker.role}</span>
            </div>
          )}
          <p className="mt-0.5 text-[14.5px] text-ink-2">{w.summary}</p>
          <p className="muted mt-2 text-[12.5px]">
            Part of “{w.title}”, for the goal “{goalById(w.goalId).title}”. Everything else on this work carries on while the question waits.
          </p>
        </div>
      </div>

      <div className="eyebrow mt-6 mb-2">Your answer</div>
      <div className="flex flex-wrap gap-2">
        {(w.askOptions ?? ['Yes, go ahead', 'No']).map((o, i) => (
          <button key={o} className={cx('btn h-9 px-4', i === 0 && 'btn-primary')} onClick={() => send(o)}>
            {o}
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) send(text.trim())
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or answer in your own words"
          aria-label="Answer in your own words"
          className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-[13.5px] outline-none placeholder:text-ink-3 focus:border-agent"
        />
        <button className="btn h-9" disabled={!text.trim()}>
          Send
        </button>
      </form>
      <p className="muted mt-3 text-[12px]">Also answerable in the Slack thread. An answer here shows up there too.</p>
    </Shell>
  )
}

function KnowDetail({ n }: { n: Notice }) {
  const s = useStore()
  return (
    <Shell
      title={n.title}
      chips={
        <>
          <span className="chip">
            <Bell size={11} /> Know
          </span>
          <span className="muted text-[12px]">Today, {n.at}</span>
          <span className="muted ml-auto text-[12px]">For {humanById(n.forId).name}</span>
        </>
      }
    >
      <p className="mt-3 text-[14.5px] text-ink-2">{n.detail}</p>
      {n.agentId && (
        <Link to={`/agents/${n.agentId}`} className="mt-3 inline-flex items-center gap-2 text-[13px] font-medium hover:underline">
          <Avatar who={{ kind: 'agent', id: n.agentId }} size={20} /> Open {agentById(n.agentId).name}
        </Link>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <button
          className="btn btn-primary h-9 px-4"
          onClick={() => {
            s.dismissNotice(n.id)
            s.toast('Cleared from the inbox')
          }}
        >
          <Check size={15} /> Got it
        </button>
        {n.action && (
          <button
            className="btn h-9"
            onClick={() => {
              s.dismissNotice(n.id)
              s.toast(`Done: ${n.action!.charAt(0).toLowerCase()}${n.action!.slice(1)}`)
            }}
          >
            {n.action}
          </button>
        )}
        <span className="muted ml-auto text-[12px]">Nothing waits on this</span>
      </div>
    </Shell>
  )
}

export function Inbox() {
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const open: Item[] = [
    ...s.decisions.filter((d) => d.status === 'open').map((d) => ({ kind: 'decide' as const, id: d.id, d })),
    ...s.work.filter((w) => w.status === 'needs-human' && !w.decisionId && w.ask).map((w) => ({ kind: 'answer' as const, id: w.key, w })),
    ...s.notices.map((n) => ({ kind: 'know' as const, id: n.id, n })),
  ]
  const settled = s.decisions.filter((d) => d.status !== 'open')
  const wanted = params.get('i') ?? params.get('d')
  const selected: Item | undefined =
    open.find((i) => i.id === wanted) ??
    (settled.find((d) => d.id === wanted) ? { kind: 'decide', id: wanted!, d: settled.find((d) => d.id === wanted)! } : undefined) ??
    open[0] ??
    (settled[0] ? { kind: 'decide', id: settled[0].id, d: settled[0] } : undefined)
  const share = totals.decisionsThisWeek / totals.finishedThisWeek

  return (
    <>
      <PageHeader
        title="Inbox"
        lead={
          <>
            Only three kinds of thing may land here: a decision, a question, or something worth knowing. This week people decided{' '}
            {totals.decisionsThisWeek} times across {totals.finishedThisWeek.toLocaleString('en-US')} pieces of work ({pct(share, 1)}).{' '}
            <Link to="/guardrails" className="underline underline-offset-2 hover:text-ink">
              See the rules that decide
            </Link>
            .
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          {open.length === 0 && (
            <div className="card-flat flex items-center gap-3 p-4">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-ok-soft text-ok">
                <Check size={16} />
              </span>
              <span className="text-[13.5px] font-medium">Inbox clear. Nothing needs a person.</span>
            </div>
          )}
          {(Object.keys(kinds) as (keyof typeof kinds)[]).map((k) => {
            const items = open.filter((i) => i.kind === k)
            if (items.length === 0) return null
            const Icon = kinds[k].icon
            return (
              <section key={k} className="mb-2" aria-label={kinds[k].label}>
                <div className="mb-1.5 px-1">
                  <div className={cx('flex items-center gap-1.5 text-[12.5px] font-semibold', k !== 'know' && 'text-human')}>
                    <Icon size={13} /> {kinds[k].label} · {items.length}
                  </div>
                  <div className="muted text-[11.5px]">{kinds[k].hint}</div>
                </div>
                <div className="flex flex-col gap-2">
                  {items.map((i) => (
                    <Row key={i.id} item={i} selected={selected?.id === i.id} onSelect={() => setParams({ i: i.id })} />
                  ))}
                </div>
              </section>
            )
          })}
          {settled.length > 0 && (
            <section aria-label="Settled">
              <div className="eyebrow mb-1.5 px-1">Settled</div>
              <div className="flex flex-col gap-2 opacity-70">
                {settled.map((d) => (
                  <Row key={d.id} item={{ kind: 'decide', id: d.id, d }} selected={selected?.id === d.id} onSelect={() => setParams({ i: d.id })} />
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="min-w-0" key={selected?.id}>
          {selected?.kind === 'decide' && <DecideDetail d={selected.d} />}
          {selected?.kind === 'answer' && <AnswerDetail w={selected.w} />}
          {selected?.kind === 'know' && <KnowDetail n={selected.n} />}
        </div>
      </div>
    </>
  )
}
