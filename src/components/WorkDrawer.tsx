import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, CircleDashed, Hand, MessageSquare, ShieldCheck, X } from 'lucide-react'
import { datasetById, goalById } from '../data/mock'
import { useStore } from '../lib/store'
import { Avatar, SensitivityChip, ZoneChip, cx, usd, whoName } from './ui'
import { statusMeta } from '../lib/status'

/** The single place where a piece of work is explained: what, why, who, on which data, and what it produced. */
export function WorkDrawer() {
  const s = useStore()
  const item = s.work.find((w) => w.key === s.openWorkKey)
  const [reply, setReply] = useState('')

  useEffect(() => {
    setReply('')
    if (!item) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && s.openWork(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.key])

  if (!item) return null
  const goal = goalById(item.goalId)
  const meta = statusMeta[item.status]
  const decision = s.decisions.find((d) => d.id === item.decisionId)

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${item.key} ${item.title}`}>
      <div className="absolute inset-0 bg-black/30" onClick={() => s.openWork(null)} />
      <aside className="slide-in absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col border-l border-line bg-surface shadow-pop">
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span className="mono text-ink-3">{item.key}</span>
              <span className={cx('chip', meta.chip)}>{meta.label}</span>
              <ZoneChip zone={item.zone} />
            </div>
            <h2 className="text-[17px] leading-snug font-semibold tracking-[-0.01em]">{item.title}</h2>
            <Link to={`/goals/${goal.id}`} onClick={() => s.openWork(null)} className="muted mt-1 inline-flex items-center gap-1 text-[12.5px] hover:text-ink">
              For the goal: {goal.title}
            </Link>
          </div>
          <button className="btn btn-ghost h-8 px-2" onClick={() => s.openWork(null)} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="text-[14px] text-ink-2">{item.summary}</p>

          {(decision?.status === 'open' || item.ask) && item.status === 'needs-human' && (
            <div className="mt-4 rounded-xl bg-human-soft p-3.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-human">
                <Hand size={15} /> {decision ? 'Waiting for a decision' : 'Waiting for an answer'}
              </div>
              <p className="mt-1 text-[13.5px] text-ink">{decision ? decision.recommendation : item.ask}</p>
              {decision ? (
                <Link to={`/decisions?d=${decision.id}`} onClick={() => s.openWork(null)} className="btn btn-primary mt-3">
                  Open the decision <ArrowUpRight size={14} />
                </Link>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      s.answerAsk(item.key, 'Yes, go ahead.')
                      s.toast('Answer sent. The agent has picked it up again.')
                    }}
                  >
                    Yes, go ahead
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      s.answerAsk(item.key, 'No, leave it as it is.')
                      s.toast('Answer sent')
                    }}
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px] sm:grid-cols-4">
            <div>
              <div className="eyebrow mb-1">Owner</div>
              <span className="inline-flex items-center gap-1.5">
                <Avatar who={item.assignee} size={20} /> {whoName(item.assignee)}
              </span>
            </div>
            <div>
              <div className="eyebrow mb-1">Peer check</div>
              {item.checkedBy ? (
                <span className="inline-flex items-center gap-1.5">
                  <Avatar who={{ kind: 'agent', id: item.checkedBy }} size={20} /> {whoName({ kind: 'agent', id: item.checkedBy })}
                </span>
              ) : (
                <span className="muted">Not needed</span>
              )}
            </div>
            <div>
              <div className="eyebrow mb-1">Spent</div>
              {usd(item.cost)}
            </div>
            <div>
              <div className="eyebrow mb-1">Updated</div>
              {item.updated}
            </div>
          </div>

          <h3 className="h-section mt-6 mb-2">Plan</h3>
          <ol className="flex flex-col gap-1.5">
            {item.plan.map((p, i) => (
              <li key={i} className="flex items-start gap-2.5 text-[13.5px]">
                <span
                  className={cx(
                    'mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-full',
                    p.done ? 'bg-ok-soft text-ok' : 'text-ink-3',
                  )}
                >
                  {p.done ? <Check size={12} strokeWidth={3} /> : <CircleDashed size={15} />}
                </span>
                <span className={cx('flex-1', p.done && 'text-ink-2')}>{p.text}</span>
                {p.by && <Avatar who={{ kind: 'agent', id: p.by }} size={18} />}
              </li>
            ))}
          </ol>

          <h3 className="h-section mt-6 mb-2">Data it touched</h3>
          <div className="flex flex-col gap-1.5">
            {item.datasetIds.map((id) => {
              const d = datasetById(id)
              const crosses = d.zone !== item.zone
              return (
                <div key={id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{d.name}</span>
                    <span className="mono muted block truncate">{d.path}</span>
                  </span>
                  {crosses && (
                    <span className="chip chip-agent" title="Read through a declared bridge between zones">
                      <ShieldCheck size={11} /> via bridge
                    </span>
                  )}
                  <SensitivityChip level={d.sensitivity} />
                </div>
              )
            })}
          </div>

          {item.output && (
            <>
              <h3 className="h-section mt-6 mb-2">Output</h3>
              <button
                className="row-hover flex w-full cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left text-[13.5px]"
                onClick={() => s.toast(`In the real product this opens ${item.output!.where}`, 'agent')}
              >
                <span className="flex-1 font-medium">{item.output.title}</span>
                <span className="muted inline-flex items-center gap-1 text-[12.5px]">
                  Open in {item.output.where} <ArrowUpRight size={13} />
                </span>
              </button>
            </>
          )}

          <h3 className="h-section mt-6 mb-2">Conversation</h3>
          {item.thread.length === 0 && <p className="muted text-[13px]">Nobody had to say anything. The work went through on its own.</p>}
          <div className="flex flex-col gap-3">
            {item.thread.map((m, i) => (
              <div key={i} className="flex gap-2.5">
                <Avatar who={m.from} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 text-[12.5px]">
                    <span className="font-semibold">{whoName(m.from)}</span>
                    <span className="muted">{m.at}</span>
                    {m.via === 'Slack' && (
                      <span className="muted inline-flex items-center gap-1">
                        <MessageSquare size={11} /> in Slack
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13.5px] text-ink-2">{m.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          className="flex items-center gap-2 border-t border-line px-5 py-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!reply.trim()) return
            s.answerAsk(item.key, reply.trim())
            setReply('')
            s.toast('Sent. It also appears in the Slack thread.')
          }}
        >
          <input
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={`Message ${whoName(item.assignee)} about this work`}
            aria-label="Message about this work"
            className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-[13.5px] outline-none placeholder:text-ink-3 focus:border-agent"
          />
          <button className="btn btn-primary h-9" disabled={!reply.trim()}>
            Send
          </button>
        </form>
      </aside>
    </div>
  )
}
