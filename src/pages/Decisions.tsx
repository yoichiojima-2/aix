import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Hand, MessageSquare, ShieldCheck, Undo2, X } from 'lucide-react'
import { agentById, ruleById, totals } from '../data/mock'
import { useStore } from '../lib/store'
import { Avatar, PageHeader, ZoneChip, cx, pct } from '../components/ui'

export function Decisions() {
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const open = s.decisions.filter((d) => d.status === 'open')
  const closed = s.decisions.filter((d) => d.status !== 'open')
  const selected = s.decisions.find((d) => d.id === params.get('d')) ?? open[0] ?? s.decisions[0]
  const [choice, setChoice] = useState(0)

  useEffect(() => {
    setChoice(Math.max(0, selected?.options.findIndex((o) => o.recommended) ?? 0))
  }, [selected?.id])

  const share = totals.decisionsThisWeek / totals.finishedThisWeek

  return (
    <>
      <PageHeader
        title="Decisions"
        lead={
          <>
            The short list of things only a person should settle. This week that was {totals.decisionsThisWeek} of{' '}
            {totals.finishedThisWeek.toLocaleString('en-US')} pieces of work ({pct(share, 1)}).{' '}
            <Link to="/guardrails" className="underline underline-offset-2 hover:text-ink">
              See the rules that decide
            </Link>
            .
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="eyebrow px-1">Open · {open.length}</div>
          {open.length === 0 && <div className="card-flat muted p-4 text-[13px]">Nothing is waiting for a decision.</div>}
          {[...open, ...closed].map((d, i) => (
            <div key={d.id}>
              {i === open.length && closed.length > 0 && <div className="eyebrow mt-3 mb-2 px-1">Settled</div>}
              <button
                onClick={() => setParams({ d: d.id })}
                className={cx(
                  'block w-full cursor-pointer rounded-xl border p-3 text-left transition-colors',
                  selected?.id === d.id ? 'border-ink bg-surface shadow-card' : 'border-line bg-surface hover:bg-surface-2',
                  d.status !== 'open' && 'opacity-70',
                )}
              >
                <div className="flex items-center gap-1.5 text-[12px]">
                  <Avatar who={{ kind: 'agent', id: d.agentId }} size={18} />
                  <span className="font-medium">{agentById(d.agentId).name}</span>
                  <span className="muted">· {d.raised}</span>
                  {d.status !== 'open' && <span className={cx('chip ml-auto', d.status === 'approved' ? 'chip-ok' : '')}>{d.status === 'approved' ? 'Approved' : 'Declined'}</span>}
                </div>
                <div className="mt-1.5 text-[13.5px] leading-snug font-medium">{d.title}</div>
                <div className="muted mt-1.5 flex items-center justify-between text-[12px]">
                  <span>{d.stake}</span>
                  {d.status === 'open' && <span>Due {d.due}</span>}
                </div>
              </button>
            </div>
          ))}
        </div>

        {selected && (
          <article className="card min-w-0 p-5 lg:p-6" key={selected.id}>
            <div className="flex flex-wrap items-center gap-1.5">
              <ZoneChip zone={selected.zone} />
              <button className="chip mono cursor-pointer hover:bg-surface-3" onClick={() => s.openWork(selected.workKey)}>
                {selected.workKey}
              </button>
              {selected.reversible ? (
                <span className="chip chip-ok">
                  <Undo2 size={11} /> Can be undone
                </span>
              ) : (
                <span className="chip chip-human">Cannot be undone</span>
              )}
            </div>
            <h2 className="mt-3 text-[20px] leading-snug font-semibold tracking-[-0.015em]">{selected.title}</h2>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-human-soft px-3.5 py-3">
              <Hand size={16} className="mt-0.5 shrink-0 text-human" />
              <div className="text-[13.5px]">
                <span className="font-semibold text-human">Why this reached you:</span> {ruleById(selected.ruleId).name.toLowerCase()}.{' '}
                <span className="text-ink-2">{ruleById(selected.ruleId).detail}</span>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-3">
              <Avatar who={{ kind: 'agent', id: selected.agentId }} size={32} />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold">
                  {agentById(selected.agentId).name} <span className="muted font-normal">· {agentById(selected.agentId).role}</span>
                </div>
                <p className="mt-0.5 text-[15px] font-medium">{selected.recommendation}</p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {selected.why.map((w) => (
                    <li key={w} className="flex gap-2 text-[13.5px] text-ink-2">
                      <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ink-3" /> {w}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
              {selected.evidence.map((e) => (
                <div key={e.label} className="bg-surface px-3 py-2.5">
                  <div className="muted text-[11.5px]">{e.label}</div>
                  <div className="mt-0.5 text-[13px] font-semibold">{e.value}</div>
                </div>
              ))}
            </div>

            {selected.status === 'open' ? (
              <>
                <div className="eyebrow mt-6 mb-2">Your call</div>
                <div className="flex flex-col gap-2" role="radiogroup" aria-label="Options">
                  {selected.options.map((o, i) => (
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
                    <span className="font-medium text-ink">What happens next:</span> {selected.ifApproved}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <button
                    className="btn btn-primary h-9 px-4"
                    onClick={() => {
                      const o = selected.options[choice]
                      const declined = /^(decline|close|stay)/i.test(o.label)
                      s.resolveDecision(selected.id, declined ? 'declined' : 'approved', o.label)
                      s.toast(`Decided. ${agentById(selected.agentId).name} carries on from here.`)
                    }}
                  >
                    <Check size={15} /> Confirm: {selected.options[choice]?.label}
                  </button>
                  <button className="btn h-9" onClick={() => s.toast('Your question went to the Slack thread for this decision', 'agent')}>
                    <MessageSquare size={14} /> Ask a question first
                  </button>
                  <span className="muted ml-auto text-[12px]">Also answerable from Slack</span>
                </div>
              </>
            ) : (
              <div className="mt-6 flex items-center gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[13.5px]">
                {selected.status === 'approved' ? <Check size={16} className="text-ok" /> : <X size={16} className="text-ink-3" />}
                <span>
                  You {selected.status === 'approved' ? 'approved' : 'declined'} this just now. {agentById(selected.agentId).name} has picked it up again.
                </span>
              </div>
            )}
          </article>
        )}
      </div>
    </>
  )
}
