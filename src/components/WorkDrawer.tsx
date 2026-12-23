import { useEffect, useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, ChevronRight, CircleDashed, Hand, MessageSquare, ShieldCheck } from 'lucide-react'
import { datasetById } from '../data/mock'
import type { WorkItem } from '../data/types'
import { useStore } from '../lib/store'
import { useGo } from '../lib/nav'
import { statusMeta, statusOrder } from '../lib/status'
import { holdOn, refusalText } from '../lib/work'
import { Avatar, Seg, SensitivityChip, ZoneChip, cx, usd, whoName, whoPath } from './ui'
import { Sheet, SheetBody, SheetFooter, SheetHeader, useSheetClose } from './Sheet'

/** The single place where a piece of work is explained: what, why, who, on which data, and what it produced. */
export function WorkDrawer() {
  const s = useStore()
  const item = s.work.find((w) => w.key === s.openWorkKey)
  if (!item) return null
  return (
    <Sheet onClose={() => s.openWork(null)} label={`${item.key} ${item.title}`}>
      <Inside item={item} />
    </Sheet>
  )
}

function Inside({ item }: { item: WorkItem }) {
  const s = useStore()
  const go = useGo()
  const close = useSheetClose()
  const [reply, setReply] = useState('')
  useEffect(() => setReply(''), [item.key])

  const goal = s.goals.find((g) => g.id === item.goalId)
  const meta = statusMeta[item.status]
  const decision = s.decisions.find((d) => d.id === item.decisionId)
  const hold = holdOn(item, s.decisions)
  // Leave the sheet first, then travel, so the two motions read as one.
  const leave = (to: string) => {
    close()
    window.setTimeout(() => go(to, { dir: 'forward' }), 200)
  }

  return (
    <>
      <SheetHeader
        eyebrow={
          <>
            <span className="mono normal-case">{item.key}</span>
            <span className={cx('chip normal-case tracking-normal', meta.chip)}>{meta.label}</span>
            <ZoneChip zone={item.zone} />
          </>
        }
      >
        <h2 className="font-display text-[28px] leading-[1.08] tracking-[-0.012em]">{item.title}</h2>
        {goal && (
          <button onClick={() => leave(`/goals/${goal.id}`)} className="muted mt-2 inline-flex cursor-pointer items-center gap-1 text-left text-[13.5px] hover:text-ink">
            <span className="line-clamp-1">For the goal: {goal.title}</span> <ChevronRight size={14} className="shrink-0" />
          </button>
        )}
      </SheetHeader>

      <SheetBody>
        <p className="text-[15.5px] leading-relaxed text-ink-2">{item.summary}</p>

        {(decision?.status === 'open' || item.ask) && item.status === 'needs-human' && (
          <div className="mt-5 rounded-[20px] bg-human-soft p-4">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-human">
              <Hand size={16} /> {decision ? 'Waiting for a decision' : 'Waiting for an answer'}
            </div>
            <p className="mt-1.5 text-[15px] leading-snug text-ink">{decision ? decision.recommendation : item.ask}</p>
            {decision ? (
              <button onClick={() => leave(`/inbox/${decision.id}`)} className="btn btn-primary mt-3.5">
                Open the decision <ArrowUpRight size={15} />
              </button>
            ) : (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {(item.askOptions ?? ['Yes, go ahead', 'No']).map((o, i) => (
                  <button
                    key={o}
                    className={cx('btn', i === 0 && 'btn-primary')}
                    onClick={() => {
                      s.answerAsk(item.key, o)
                      s.toast('Answer sent. The agent has picked it up again.')
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line">
          <button className="row-hover cursor-pointer bg-surface px-4 py-3 text-left" onClick={() => leave(whoPath(item.assignee))}>
            <div className="eyebrow mb-1.5">Owner</div>
            <span className="inline-flex items-center gap-2 text-[14.5px] font-medium">
              <Avatar who={item.assignee} size={24} /> {whoName(item.assignee)}
            </span>
          </button>
          {item.checkedBy ? (
            <button className="row-hover cursor-pointer bg-surface px-4 py-3 text-left" onClick={() => leave(`/agents/${item.checkedBy}`)}>
              <div className="eyebrow mb-1.5">Peer check</div>
              <span className="inline-flex items-center gap-2 text-[14.5px] font-medium">
                <Avatar who={{ kind: 'agent', id: item.checkedBy }} size={24} /> {whoName({ kind: 'agent', id: item.checkedBy })}
              </span>
            </button>
          ) : (
            <div className="bg-surface px-4 py-3">
              <div className="eyebrow mb-1.5">Peer check</div>
              <span className="muted text-[14.5px]">Not needed</span>
            </div>
          )}
          <div className="bg-surface px-4 py-3">
            <div className="eyebrow mb-1.5">Spent</div>
            <span className="num text-[24px]">{usd(item.cost)}</span>
          </div>
          <div className="bg-surface px-4 py-3">
            <div className="eyebrow mb-1.5">Updated</div>
            <span className="text-[14.5px] font-medium">{item.updated}</span>
          </div>
        </div>

        <h3 className="eyebrow mt-7 mb-2.5">Where it stands</h3>
        {hold ? (
          // Waiting work has one way out, and it is the panel above, not a lane picker.
          <p className="text-[14.5px] leading-snug text-ink-2">
            <span className="font-medium text-ink">{meta.label}.</span>{' '}
            {hold.kind === 'decision' ? 'It moves on when the decision is settled.' : 'It moves on when the question is answered.'}
          </p>
        ) : (
          <>
            <div className="no-scrollbar -mx-5 overflow-x-auto px-5 lg:-mx-7 lg:px-7">
              <Seg
                label="Move to a lane"
                value={item.status}
                onChange={(st) => {
                  const moved = s.moveWork(item.key, st)
                  if (moved.ok) {
                    if (moved.changed) s.toast(`${item.key} moved to ${statusMeta[st].label}`)
                  } else s.toast(refusalText(item.key, moved.reason), 'bad')
                }}
                options={statusOrder.filter((st) => st !== 'needs-human' || st === item.status).map((st) => ({ id: st, label: statusMeta[st].label }))}
              />
            </div>
            <p className="muted mt-2.5 text-[13px] leading-snug">Work reaches {statusMeta['needs-human'].label} only when a rule or an agent’s question sends it there.</p>
          </>
        )}

        <h3 className="eyebrow mt-7 mb-3">Plan</h3>
        <ol className="flex flex-col gap-2.5">
          {item.plan.map((p, i) => (
            <li key={i} className="flex items-start gap-3 text-[14.5px] leading-snug">
              <span className={cx('mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full', p.done ? 'bg-ok-soft text-ok' : 'text-ink-3')}>
                {p.done ? <Check size={12} strokeWidth={3} /> : <CircleDashed size={16} />}
              </span>
              <span className={cx('flex-1', p.done && 'text-ink-2')}>{p.text}</span>
              {p.by && <Avatar who={{ kind: 'agent', id: p.by }} size={20} />}
            </li>
          ))}
        </ol>

        <h3 className="eyebrow mt-7 mb-3">Data it touched</h3>
        <div className="flex flex-col gap-2">
          {item.datasetIds.map((id) => {
            const d = datasetById(id)
            const crosses = d.zone !== item.zone
            return (
              <button key={id} onClick={() => leave(`/data/${d.id}`)} className="press flex items-center gap-2 rounded-[18px] border border-line px-4 py-3 text-left hover:bg-surface-2/60">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium">{d.name}</span>
                  <span className="mono muted block truncate">{d.path}</span>
                </span>
                {crosses && (
                  <span className="chip chip-agent" title="Read through a declared bridge between zones">
                    <ShieldCheck size={11} /> via bridge
                  </span>
                )}
                <SensitivityChip level={d.sensitivity} />
              </button>
            )
          })}
        </div>

        {item.output && (
          <>
            <h3 className="eyebrow mt-7 mb-3">Output</h3>
            <button className="press flex w-full items-center gap-3 rounded-[18px] border border-line px-4 py-3.5 text-left hover:bg-surface-2/60" onClick={() => leave(`/outputs/w-${item.key}`)}>
              <span className="min-w-0 flex-1">
                <span className="font-display block text-[20px] leading-tight">{item.output.title}</span>
                <span className="muted text-[13px]">Kept in {item.output.where}</span>
              </span>
              <ArrowUpRight size={17} className="shrink-0 text-ink-3" />
            </button>
          </>
        )}

        <h3 className="eyebrow mt-7 mb-3">Conversation</h3>
        {item.thread.length === 0 && <p className="muted text-[14px]">Nobody had to say anything. The work went through on its own.</p>}
        <div className="flex flex-col gap-4">
          {item.thread.map((m, i) => (
            <div key={i} className={cx('flex gap-3', m.at === 'Now' && 'rise')}>
              <Avatar who={m.from} size={30} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                  <span className="font-semibold">{whoName(m.from)}</span>
                  <span className="muted">{m.at}</span>
                  {m.via === 'Slack' && (
                    <span className="muted inline-flex items-center gap-1">
                      <MessageSquare size={11} /> in Slack
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[14.5px] leading-relaxed text-ink-2">{m.text}</p>
              </div>
            </div>
          ))}
        </div>
      </SheetBody>

      <SheetFooter>
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault()
            if (!reply.trim()) return
            s.messageWork(item.key, reply.trim())
            setReply('')
            s.toast('Sent. It also appears in the Slack thread.')
          }}
        >
          <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Message ${whoName(item.assignee)} about this work`} aria-label="Message about this work" className="field h-12 rounded-full pr-14" />
          <button className="absolute top-1.5 right-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-ink text-bg disabled:opacity-40" disabled={!reply.trim()} aria-label="Send">
            <ArrowUp size={17} />
          </button>
        </form>
      </SheetFooter>
    </>
  )
}
