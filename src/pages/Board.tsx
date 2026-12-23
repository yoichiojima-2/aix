import { useState } from 'react'
import { ArrowUpRight, Hand, ShieldCheck } from 'lucide-react'
import { zones } from '../data/mock'
import type { WorkItem, WorkStatus, ZoneId } from '../data/types'
import { useStore } from '../lib/store'
import { statusMeta, statusOrder } from '../lib/status'
import { checkMove, refusalText } from '../lib/work'
import { Avatar, PageHeader, Seg, cx, zoneColor } from '../components/ui'

type WhoFilter = 'all' | 'agent' | 'human'

// Short lane names, so all five fit a phone without scrolling far.
const laneShort: Record<WorkStatus, string> = { queued: 'Queued', working: 'Doing', 'peer-check': 'Check', 'needs-human': 'Needs you', done: 'Done' }

function Card({ w, onDragStart, onDragEnd }: { w: WorkItem; onDragStart: () => void; onDragEnd: () => void }) {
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
      onDragEnd={onDragEnd}
      onClick={() => s.openWork(w.key)}
      className={cx('press lift block w-full rounded-[18px] border bg-surface p-4 text-left shadow-card', needs ? 'border-human-bright/50' : 'border-line')}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="size-2 shrink-0 rounded-full" style={{ background: zoneColor(w.zone) }} />
        <span className="mono muted whitespace-nowrap">{w.key}</span>
        {w.priority === 'high' && <span className="chip h-5 px-2 text-[11px]">High</span>}
        <span className="muted ml-auto text-[12px] whitespace-nowrap">{w.updated}</span>
      </div>
      <div className="mt-2 text-[15px] leading-snug font-medium lg:text-[14px]">{w.title}</div>
      {needs && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-human-soft px-3 py-2 text-[13px] leading-snug text-ink">
          <Hand size={13} className="mt-0.5 shrink-0 text-human" />
          <span className="line-clamp-2">{w.ask ?? 'A decision is waiting'}</span>
        </div>
      )}
      <div className="mt-3 flex items-center gap-2">
        <Avatar who={w.assignee} size={24} />
        {w.checkedBy && (
          <span className="inline-flex items-center gap-1 text-[12px] text-ink-3" title="Peer check by a second agent">
            <ShieldCheck size={13} />
            <Avatar who={{ kind: 'agent', id: w.checkedBy }} size={18} />
          </span>
        )}
        {w.output && (
          <span className="muted ml-auto inline-flex items-center gap-0.5 text-[12px]">
            {w.output.where} <ArrowUpRight size={12} />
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
  const [lane, setLane] = useState<WorkStatus>('needs-human')
  const [over, setOver] = useState<WorkStatus | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)

  const visible = s.work.filter((w) => (zone === 'all' || w.zone === zone) && (who === 'all' || w.assignee.kind === who))
  const count = (st: WorkStatus) => visible.filter((w) => w.status === st).length

  return (
    <>
      <PageHeader
        eyebrow={`${visible.length} pieces of work`}
        title={
          <>
            The <em>board</em>
          </>
        }
        lead="Every piece of work, whoever does it. Agents plan and move their own cards. You can move a card too, unless it is waiting on a person."
      />

      <div className="mb-3 flex flex-col gap-2 lg:mb-6 lg:flex-row lg:flex-wrap lg:items-center">
        <Seg
          label="Zone"
          value={zone}
          onChange={setZone}
          options={[
            { id: 'all' as const, label: 'All zones' },
            ...zones
              .filter((z) => s.work.some((w) => w.zone === z.id))
              .map((z) => ({
                id: z.id,
                label: (
                  <>
                    <span className="size-1.5 rounded-full" style={{ background: zoneColor(z.id) }} />
                    {z.name}
                  </>
                ),
              })),
          ]}
        />
        <Seg
          label="Who"
          value={who}
          onChange={setWho}
          options={[
            { id: 'all', label: 'Everyone' },
            { id: 'agent', label: 'Agents' },
            { id: 'human', label: 'People' },
          ]}
        />
      </div>

      {/* Phone: one lane at a time, chosen with the thumb. */}
      <div className="mb-4 lg:hidden">
        <Seg
          label="Lane"
          value={lane}
          onChange={setLane}
          options={statusOrder.map((st) => ({
            id: st,
            label: (
              <>
                {st === 'needs-human' && <Hand size={13} />}
                {laneShort[st]} <span className="opacity-60">{count(st)}</span>
              </>
            ),
          }))}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        {statusOrder.map((st) => {
          const items = visible.filter((w) => w.status === st)
          const human = st === 'needs-human'
          // A lane only lights up for a card it would actually take.
          const takes = (key: string | null) => {
            const r = checkMove(s.work.find((w) => w.key === key), st, s.decisions)
            return r.ok && r.changed
          }
          return (
            <section
              key={st}
              aria-label={statusMeta[st].label}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                setOver(takes(dragging) ? st : null)
              }}
              onDragLeave={() => setOver((o) => (o === st ? null : o))}
              onDrop={(e) => {
                e.preventDefault()
                const key = e.dataTransfer.getData('text/plain') || dragging
                setOver(null)
                setDragging(null)
                if (!key) return
                const moved = s.moveWork(key, st)
                if (moved.ok) {
                  if (moved.changed) s.toast(`${key} moved to ${statusMeta[st].label}`)
                  return
                }
                // Say why nothing moved, and put the way forward in front of the person.
                s.toast(refusalText(key, moved.reason), 'bad')
                if (moved.hold) s.openWork(key)
              }}
              className={cx(
                'min-h-[300px] flex-col rounded-[24px] border p-2.5 transition-colors lg:flex lg:min-h-[460px]',
                lane === st ? 'flex' : 'hidden',
                human ? 'border-human-bright/30 bg-human-soft/60' : 'border-line bg-surface-2/50',
                over === st && 'border-agent bg-agent-soft',
              )}
            >
              <header className="mb-3 px-2 pt-1.5">
                <div className="flex items-center gap-2">
                  {human && <Hand size={14} className="text-human" />}
                  <h2 className={cx('font-display text-[21px] leading-none', human && 'text-human')}>{statusMeta[st].label}</h2>
                  <span className="muted text-[13px]">{items.length}</span>
                </div>
                <div className="muted mt-1 text-[12.5px]">{statusMeta[st].hint}</div>
              </header>
              <div key={`${zone}-${who}`} className="stagger flex flex-col gap-2.5">
                {items.map((w) => (
                  <Card
                    key={w.key}
                    w={w}
                    onDragStart={() => setDragging(w.key)}
                    onDragEnd={() => {
                      setDragging(null)
                      setOver(null)
                    }}
                  />
                ))}
                {items.length === 0 && <div className="muted px-2 py-8 text-center text-[13.5px]">{human ? 'Nobody is being asked for anything' : 'Nothing here'}</div>}
              </div>
            </section>
          )
        })}
      </div>
      <p className="muted mt-4 text-[13px] lg:hidden">Open a card to move it to another lane. A card waiting on a person moves when it is answered.</p>
    </>
  )
}
