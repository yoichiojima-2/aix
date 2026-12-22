import { useState } from 'react'
import { ArrowUpRight, Hand, ShieldCheck } from 'lucide-react'
import { zones } from '../data/mock'
import type { WorkItem, WorkStatus, ZoneId } from '../data/types'
import { useStore } from '../lib/store'
import { statusMeta, statusOrder } from '../lib/status'
import { Avatar, PageHeader, cx, zoneColor } from '../components/ui'

type WhoFilter = 'all' | 'agent' | 'human'

function Card({ w, onDragStart }: { w: WorkItem; onDragStart: () => void }) {
  const s = useStore()
  const needs = w.status === 'needs-human'
  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && s.openWork(w.key)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', w.key)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart()
      }}
      onClick={() => s.openWork(w.key)}
      className={cx(
        'block w-full cursor-pointer rounded-lg border bg-surface p-3 text-left shadow-card transition-shadow hover:shadow-pop',
        needs ? 'border-human/40' : 'border-line',
      )}
    >
      <div className="flex items-center gap-1.5">
        <span className="size-1.5 rounded-full" style={{ background: zoneColor(w.zone) }} />
        <span className="mono muted">{w.key}</span>
        {w.priority === 'high' && <span className="chip h-[18px] px-1 text-[10.5px]">High</span>}
        <span className="muted ml-auto text-[11.5px]">{w.updated}</span>
      </div>
      <div className="mt-1.5 text-[13.5px] leading-snug font-medium">{w.title}</div>
      {needs && (
        <div className="mt-2 flex items-start gap-1.5 rounded-md bg-human-soft px-2 py-1.5 text-[12px] text-ink">
          <Hand size={12} className="mt-0.5 shrink-0 text-human" />
          <span className="line-clamp-2">{w.ask ?? 'A decision is waiting'}</span>
        </div>
      )}
      <div className="mt-2.5 flex items-center gap-1.5">
        <Avatar who={w.assignee} size={20} />
        {w.checkedBy && (
          <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-3" title="Peer check by a second agent">
            <ShieldCheck size={12} />
            <Avatar who={{ kind: 'agent', id: w.checkedBy }} size={16} />
          </span>
        )}
        {w.output && (
          <span className="muted ml-auto inline-flex items-center gap-0.5 text-[11.5px]">
            {w.output.where} <ArrowUpRight size={11} />
          </span>
        )}
      </div>
    </div>
  )
}

export function Board() {
  const s = useStore()
  const [zone, setZone] = useState<ZoneId | 'all'>('all')
  const [who, setWho] = useState<WhoFilter>('all')
  const [over, setOver] = useState<WorkStatus | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)

  const visible = s.work.filter((w) => (zone === 'all' || w.zone === zone) && (who === 'all' || w.assignee.kind === who))

  return (
    <>
      <PageHeader
        title="Board"
        lead="Every piece of work, whoever does it. Agents plan and move their own cards. You can move any card too."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-0.5">
          {[{ id: 'all' as const, name: 'All zones' }, ...zones.filter((z) => s.work.some((w) => w.zone === z.id))].map((z) => (
            <button
              key={z.id}
              onClick={() => setZone(z.id)}
              className={cx('inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium', zone === z.id ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-surface-2')}
            >
              {z.id !== 'all' && <span className="size-1.5 rounded-full" style={{ background: zoneColor(z.id) }} />}
              {z.name}
            </button>
          ))}
        </div>
        <div className="inline-flex gap-1 rounded-lg border border-line bg-surface p-0.5">
          {(
            [
              ['all', 'Everyone'],
              ['agent', 'Agents'],
              ['human', 'People'],
            ] as [WhoFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setWho(id)}
              className={cx('h-7 cursor-pointer rounded-md px-2.5 text-[12.5px] font-medium', who === id ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-surface-2')}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="muted ml-auto text-[12.5px]">{visible.length} items</span>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 pb-4 lg:-mx-8 lg:px-8">
        <div className="grid min-w-[1080px] grid-cols-5 gap-3">
          {statusOrder.map((st) => {
            const items = visible.filter((w) => w.status === st)
            const human = st === 'needs-human'
            return (
              <section
                key={st}
                aria-label={statusMeta[st].label}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(st)
                }}
                onDragLeave={() => setOver((o) => (o === st ? null : o))}
                onDrop={(e) => {
                  e.preventDefault()
                  const key = e.dataTransfer.getData('text/plain') || dragging
                  setOver(null)
                  setDragging(null)
                  if (key) {
                    s.moveWork(key, st)
                    s.toast(`${key} moved to ${statusMeta[st].label}`)
                  }
                }}
                className={cx(
                  'flex min-h-[420px] flex-col rounded-xl border p-2 transition-colors',
                  human ? 'border-human/25 bg-human-soft/50' : 'border-line bg-surface-2/60',
                  over === st && 'border-agent bg-agent-soft',
                )}
              >
                <header className="mb-2 px-1.5 pt-1">
                  <div className="flex items-center gap-2">
                    {human && <Hand size={13} className="text-human" />}
                    <h2 className={cx('text-[13px] font-semibold', human && 'text-human')}>{statusMeta[st].label}</h2>
                    <span className="muted text-[12px]">{items.length}</span>
                  </div>
                  <div className="muted text-[11.5px]">{statusMeta[st].hint}</div>
                </header>
                <div className="flex flex-col gap-2">
                  {items.map((w) => (
                    <Card key={w.key} w={w} onDragStart={() => setDragging(w.key)} />
                  ))}
                  {items.length === 0 && <div className="muted px-1.5 py-6 text-center text-[12.5px]">{human ? 'Nobody is being asked for anything' : 'Empty'}</div>}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}
