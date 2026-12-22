import { useState, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronRight, Hourglass, Lock, Plus, ShieldCheck } from 'lucide-react'
import { agents, bridges, datasets, humanById, zoneName, zones } from '../data/mock'
import type { Bridge, Zone, ZoneId } from '../data/types'
import { useStore } from '../lib/store'
import { Link, useGo } from '../lib/nav'
import { Aurora } from '../components/art'
import { Sheet, SheetBody, SheetFooter, SheetHeader, useSheetClose } from '../components/Sheet'
import { Avatar, AvatarStack, PageHeader, Section, Seg, SensitivityChip, Stat, StatBand, Switch, ZoneChip, cx, firstName, zoneColor } from '../components/ui'

// Data lives in zones. The map is the argument for the whole product: inside a
// zone an agent cannot reach what it should not, so its work does not have to
// be checked step by step. Bridges are the only doors, and each has an owner.

const shortName = (id: ZoneId) => zoneName(id).split(' ')[0]

export const bridgeClosedKey = (id: string) => `data:bridge:${id}:closed`
const requestKey = 'data:bridge-request'

interface BridgeRequest {
  from: ZoneId
  to: ZoneId
  what: string
  why: string
}

const readRequest = (raw: unknown): BridgeRequest | null => {
  if (typeof raw !== 'string' || !raw) return null
  try {
    return JSON.parse(raw) as BridgeRequest
  } catch {
    return null
  }
}

/** The person who decides about data leaving a zone: whoever owns the data there. */
const zoneOwner = (z: ZoneId) => datasets.find((d) => d.zone === z)?.ownerId ?? 'marcus'

/** Agents in the receiving zone that read something from the giving zone. */
const bridgeReaders = (b: Bridge) => agents.filter((a) => a.zone === b.to && datasets.some((d) => d.zone === b.from && d.readers.includes(a.id)))

/* ------------------------------------------------------------------ The map */

interface Layout {
  id: string
  W: number
  H: number
  tw: number
  th: number
  short: boolean
  pos: Record<ZoneId, [number, number]>
}

// Tall for a phone, wide for a desk. In both, every bridge runs straight
// between two neighbours, so the doors are easy to count.
const portrait: Layout = {
  id: 'p',
  W: 360,
  H: 544,
  tw: 152,
  th: 128,
  short: true,
  pos: { platform: [8, 10], ops: [200, 10], finance: [8, 208], sales: [200, 208], people: [8, 406], support: [200, 406] },
}
const landscape: Layout = {
  id: 'l',
  W: 960,
  H: 384,
  tw: 252,
  th: 128,
  short: false,
  pos: { finance: [22, 22], sales: [354, 22], ops: [686, 22], platform: [22, 234], support: [354, 234], people: [686, 234] },
}

function route(l: Layout, from: ZoneId, to: ZoneId, twin: boolean): { line: [number, number, number, number]; aligned: boolean } {
  const [ax, ay] = l.pos[from]
  const [bx, by] = l.pos[to]
  const off = twin ? (from < to ? -1 : 1) * (l.short ? 24 : 20) : 0
  if (ay === by) {
    const y = ay + l.th / 2 + off
    return { line: ax < bx ? [ax + l.tw + 4, y, bx - 8, y] : [ax - 4, y, bx + l.tw + 8, y], aligned: true }
  }
  if (ax === bx) {
    const x = ax + l.tw / 2 + off
    return { line: ay < by ? [x, ay + l.th + 4, x, by - 8] : [x, ay - 4, x, by + l.th + 8], aligned: true }
  }
  return { line: [ax + l.tw / 2, ay + l.th / 2, bx + l.tw / 2, by + l.th / 2], aligned: false }
}

/** A small arrowhead at the end of a line, drawn by hand so it looks the same in every browser. */
function arrowHead(x1: number, y1: number, x2: number, y2: number) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const ux = (x2 - x1) / len
  const uy = (y2 - y1) / len
  const tip = [x2 + ux * 6, y2 + uy * 6]
  const bx = x2 - ux * 3
  const by = y2 - uy * 3
  return `${tip[0]},${tip[1]} ${bx - uy * 4.5},${by + ux * 4.5} ${bx + uy * 4.5},${by - ux * 4.5}`
}

function ZoneMap({
  layout: l,
  className,
  closed,
  request,
  onZone,
  onBridge,
}: {
  layout: Layout
  className?: string
  closed: (id: string) => boolean
  request: BridgeRequest | null
  onZone: (z: ZoneId) => void
  onBridge: (id: string) => void
}) {
  const pending = request ? route(l, request.from, request.to, false) : null
  return (
    <svg viewBox={`0 0 ${l.W} ${l.H}`} className={className} role="group" aria-label="Map of data zones and the bridges between them">
      <defs>
        {zones.map((z) => (
          <clipPath key={z.id} id={`${l.id}-clip-${z.id}`}>
            <rect width={l.tw} height={l.th} rx={20} />
          </clipPath>
        ))}
      </defs>

      {pending && (
        <line
          x1={pending.line[0]}
          y1={pending.line[1]}
          x2={pending.line[2]}
          y2={pending.line[3]}
          stroke="#ffb347"
          strokeWidth={1.6}
          strokeDasharray="2 6"
          strokeLinecap="round"
          opacity={0.9}
        />
      )}

      {bridges.map((b) => {
        const twin = bridges.some((o) => o.from === b.to && o.to === b.from)
        const [x1, y1, x2, y2] = route(l, b.from, b.to, twin).line
        const off = closed(b.id)
        return (
          <g
            key={b.id}
            role="button"
            tabIndex={0}
            aria-label={`Bridge from ${zoneName(b.from)} to ${zoneName(b.to)}: ${b.what}`}
            className="cursor-pointer outline-none"
            onClick={() => onBridge(b.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onBridge(b.id)}
          >
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={26} />
            {off ? (
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-3)" strokeWidth={1.4} strokeDasharray="1 7" strokeLinecap="round" />
            ) : (
              <>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8a7bff" strokeWidth={5} strokeLinecap="round" opacity={0.16} />
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b3a8ff" strokeWidth={1.8} strokeLinecap="round" className="flow" />
                <polygon points={arrowHead(x1, y1, x2, y2)} fill="#b3a8ff" />
              </>
            )}
          </g>
        )
      })}

      {zones.map((z) => {
        const [x, y] = l.pos[z.id]
        const nData = datasets.filter((d) => d.zone === z.id).length
        const nAgents = agents.filter((a) => a.zone === z.id).length
        const c = zoneColor(z.id)
        return (
          <g
            key={z.id}
            transform={`translate(${x},${y})`}
            role="button"
            tabIndex={0}
            aria-label={`${z.name} zone`}
            className="cursor-pointer outline-none transition-opacity hover:opacity-90 focus-visible:opacity-80"
            onClick={() => onZone(z.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onZone(z.id)}
          >
            <rect width={l.tw} height={l.th} rx={20} fill="#151518" />
            {/* Each zone carries the same rings as a goal plate, in its own colour. */}
            <g clipPath={`url(#${l.id}-clip-${z.id})`}>
              {[26, 48, 70, 92, 114, 136, 158].map((r, i) => (
                <circle key={r} cx={l.tw - 14} cy={l.th + 4} r={r} fill="none" stroke={c} strokeWidth={1.1} opacity={z.sealed ? 0.12 : 0.42 - i * 0.05} />
              ))}
              <circle cx={l.tw - 14} cy={l.th + 4} r={60} fill={c} opacity={z.sealed ? 0.04 : 0.1} />
            </g>
            <rect
              x={0.6}
              y={0.6}
              width={l.tw - 1.2}
              height={l.th - 1.2}
              rx={19.4}
              fill="none"
              stroke={z.sealed ? 'var(--line-strong)' : c}
              strokeOpacity={z.sealed ? 1 : 0.6}
              strokeWidth={1.2}
              strokeDasharray={z.sealed ? '5 5' : undefined}
            />
            <circle cx={19} cy={25} r={9} fill={c} opacity={0.22} />
            <circle cx={19} cy={25} r={4.5} fill={c} />
            <text x={35} y={l.short ? 31.5 : 32.5} fontSize={l.short ? 20 : 23} fill="var(--ink)" style={{ fontFamily: 'var(--font-display)' }}>
              {l.short ? shortName(z.id) : z.name}
            </text>
            <text x={14} y={l.short ? 54 : 57} fontSize={l.short ? 9.5 : 11.5} fill="var(--ink-3)" style={{ fontFamily: 'var(--font-mono)' }}>
              {z.project}
            </text>
            {z.sealed ? (
              <>
                <Lock x={14} y={l.th - 30} size={l.short ? 13 : 14} color="var(--ink-2)" />
                <text x={33} y={l.th - 18.5} fontSize={l.short ? 11.5 : 13} fill="var(--ink-2)">
                  Sealed. No bridges.
                </text>
              </>
            ) : (
              <>
                <text x={14} y={l.th - 36} fontSize={l.short ? 11.5 : 13} fill="var(--ink-2)">
                  {nData} data {nData === 1 ? 'set' : 'sets'}
                </text>
                <text x={14} y={l.th - 18.5} fontSize={l.short ? 11.5 : 13} fill="var(--ink-2)">
                  {nAgents} {nAgents === 1 ? 'agent lives' : 'agents live'} here
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/* ------------------------------------------------------------------ Sheets */

/** Inside a sheet: close it, then travel, so the two motions read as one. */
function useLeave() {
  const close = useSheetClose()
  const go = useGo()
  return (to: string) => {
    close()
    window.setTimeout(() => go(to, { dir: 'forward' }), 200)
  }
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 bg-surface px-4 py-3.5">
      <div className="eyebrow mb-1.5">{label}</div>
      <div className="truncate text-[14.5px] font-medium">{children}</div>
    </div>
  )
}

function ZoneSheetBody({ z, closed, onBridge, onShowCatalog }: { z: Zone; closed: (id: string) => boolean; onBridge: (id: string) => void; onShowCatalog: () => void }) {
  const s = useStore()
  const leave = useLeave()
  const close = useSheetClose()
  const data = datasets.filter((d) => d.zone === z.id)
  const live = s.agents.filter((a) => a.zone === z.id)
  const inn = bridges.filter((b) => b.to === z.id)
  const out = bridges.filter((b) => b.from === z.id)
  // Swap this sheet for the bridge sheet once it has left the screen.
  const openBridge = (id: string) => {
    close()
    window.setTimeout(() => onBridge(id), 260)
  }
  return (
    <>
      <SheetHeader
        eyebrow={
          <>
            <span className="size-2 rounded-full" style={{ background: zoneColor(z.id) }} /> Data zone
          </>
        }
      >
        <h2 className="font-display text-[32px] leading-[1.05] tracking-[-0.015em]">{z.name}</h2>
      </SheetHeader>
      <SheetBody>
        <p className="text-[16px] leading-relaxed text-ink-2">{z.summary}</p>

        <div className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-2">
          <Fact label="Cloud project">
            <span className="mono">{z.project}</span>
          </Fact>
          <Fact label="Service perimeter">
            <span className="mono">{z.perimeter}</span>
          </Fact>
        </div>

        {z.sealed && (
          <div className="mt-4 flex items-start gap-3 rounded-[20px] bg-surface-2/80 p-4 text-[14.5px] leading-snug">
            <Lock size={17} className="mt-0.5 shrink-0 text-ink-2" />
            <span>This zone is sealed. No agent lives here and no bridge may be opened, so nothing an agent does can reach this data.</span>
          </div>
        )}

        <h3 className="eyebrow mt-7 mb-2.5">Data kept here</h3>
        <div className="card-flat divide-y divide-line">
          {data.map((d) => (
            <button key={d.id} className="row" onClick={() => leave(`/data/${d.id}`)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{d.name}</span>
                <span className="muted block truncate text-[12.5px]">
                  {/files/.test(d.rows) ? d.rows : `${d.rows} rows`} · {d.freshness}
                </span>
              </span>
              <SensitivityChip level={d.sensitivity} />
              <ChevronRight size={17} className="shrink-0 text-ink-3" />
            </button>
          ))}
          {data.length === 0 && <div className="muted px-4 py-4 text-[14px]">Nothing is catalogued here yet.</div>}
        </div>

        <h3 className="eyebrow mt-7 mb-2.5">Agents that live here</h3>
        {live.length === 0 ? (
          <p className="muted text-[14px]">No agent lives in this zone.</p>
        ) : (
          <div className="card-flat divide-y divide-line">
            {live.map((a) => (
              <button key={a.id} className="row" onClick={() => leave(`/agents/${a.id}`)}>
                <Avatar who={{ kind: 'agent', id: a.id }} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{a.name}</span>
                  <span className="muted block truncate text-[12.5px]">{a.role}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </button>
            ))}
          </div>
        )}

        {!z.sealed && (
          <>
            <h3 className="eyebrow mt-7 mb-2.5">Bridges</h3>
            {inn.length + out.length === 0 ? (
              <p className="muted text-[14px]">No bridge touches this zone.</p>
            ) : (
              <div className="card-flat divide-y divide-line">
                {[...inn, ...out].map((b) => {
                  const incoming = b.to === z.id
                  return (
                    <button key={b.id} className="row" onClick={() => openBridge(b.id)}>
                      <span className={cx('inline-flex size-9 shrink-0 items-center justify-center rounded-full', closed(b.id) ? 'bg-surface-2 text-ink-3' : 'bg-agent-soft text-agent')}>
                        <ArrowRight size={16} className={incoming ? 'rotate-180' : ''} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] leading-snug font-medium">{b.what}</span>
                        <span className="muted block truncate text-[12.5px]">
                          {incoming ? `Comes in from ${zoneName(b.from)}` : `Goes out to ${zoneName(b.to)}`}
                          {closed(b.id) && ' · closed'}
                        </span>
                      </span>
                      <ChevronRight size={17} className="shrink-0 text-ink-3" />
                    </button>
                  )
                })}
              </div>
            )}
          </>
        )}
      </SheetBody>
      <SheetFooter>
        <button
          className="btn btn-primary w-full"
          onClick={() => {
            onShowCatalog()
            close()
          }}
        >
          Show this zone in the catalog
        </button>
      </SheetFooter>
    </>
  )
}

function BridgeSheetBody({ b }: { b: Bridge }) {
  const s = useStore()
  const leave = useLeave()
  const closed = s.flags[bridgeClosedKey(b.id)] === true
  const readers = bridgeReaders(b)
  const opener = humanById(b.approvedBy)
  return (
    <>
      <SheetHeader
        eyebrow={
          <>
            Bridge
            {closed ? <span className="chip tracking-normal normal-case">Closed</span> : <span className="chip chip-agent tracking-normal normal-case">Open</span>}
          </>
        }
      >
        <h2 className="font-display text-[30px] leading-[1.08] tracking-[-0.015em]">{b.what}</h2>
      </SheetHeader>
      <SheetBody>
        <div className="stage grain relative overflow-hidden rounded-[22px] p-5">
          <Aurora tone={b.from} className="opacity-50" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="eyebrow">From</div>
              <div className="font-display mt-1 truncate text-[24px] leading-tight">{shortName(b.from)}</div>
            </div>
            <svg viewBox="0 0 120 20" className="h-5 min-w-[72px] flex-1" aria-hidden>
              <line x1="4" y1="10" x2="108" y2="10" stroke={closed ? 'var(--ink-3)' : '#b3a8ff'} strokeWidth="2" strokeLinecap="round" className={closed ? undefined : 'flow'} strokeDasharray={closed ? '1 7' : undefined} />
              {!closed && <path d="M106,4 L116,10 L106,16 z" fill="#b3a8ff" />}
            </svg>
            <div className="min-w-0 text-right">
              <div className="eyebrow">To</div>
              <div className="font-display mt-1 truncate text-[24px] leading-tight">{shortName(b.to)}</div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-3 text-[15px] leading-snug">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-agent" />
          <span>
            <span className="font-medium">The shape of the door:</span> <span className="text-ink-2">{b.shape}. Data only moves one way, and nothing can be written back.</span>
          </span>
        </div>

        <h3 className="eyebrow mt-7 mb-2.5">Opened by</h3>
        <button className="row rounded-[20px]! border border-line" onClick={() => leave(`/people/${opener.id}`)}>
          <Avatar who={{ kind: 'human', id: opener.id }} size={36} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">{opener.name}</span>
            <span className="muted block truncate text-[12.5px]">
              {opener.title} · since {b.since}
            </span>
          </span>
          <ChevronRight size={17} className="shrink-0 text-ink-3" />
        </button>

        <h3 className="eyebrow mt-7 mb-2.5">Agents that read through it</h3>
        {readers.length === 0 ? (
          <p className="muted text-[14px]">No agent has read through this bridge this week.</p>
        ) : (
          <div className="card-flat divide-y divide-line">
            {readers.map((a) => (
              <button key={a.id} className="row" onClick={() => leave(`/agents/${a.id}`)}>
                <Avatar who={{ kind: 'agent', id: a.id }} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{a.name}</span>
                  <span className="muted block truncate text-[12.5px]">{a.role}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </button>
            ))}
          </div>
        )}

        <div className="mt-7 flex items-center gap-4 rounded-[20px] border border-line p-4">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">{closed ? 'This bridge is closed' : 'This bridge is open'}</span>
            <span className="muted block text-[13px] leading-snug">
              {closed
                ? `Agents in ${zoneName(b.to)} can no longer see this view. Work that needs it stops and asks.`
                : `Closing it takes effect at once. ${firstName(b.approvedBy)} is told, and it is written to the audit trail.`}
            </span>
          </span>
          <Switch
            checked={!closed}
            label={`Bridge from ${zoneName(b.from)} to ${zoneName(b.to)} is open`}
            onChange={(open) => {
              s.setFlag(bridgeClosedKey(b.id), !open)
              s.toast(open ? 'Bridge opened again' : `Bridge closed. ${firstName(b.approvedBy)} has been told.`, open ? 'ok' : 'bad')
            }}
          />
        </div>
      </SheetBody>
    </>
  )
}

/** A bridge, explained. Used from the map, the bridge list and a data set's own page. */
export function BridgeSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const b = bridges.find((x) => x.id === id)
  if (!b) return null
  return (
    <Sheet onClose={onClose} label={`Bridge: ${b.what}`}>
      <BridgeSheetBody b={b} />
    </Sheet>
  )
}

function RequestSheetBody({ existing }: { existing: BridgeRequest | null }) {
  const s = useStore()
  const close = useSheetClose()
  const leave = useLeave()
  const open = zones.filter((z) => !z.sealed)
  const [from, setFrom] = useState<ZoneId>('finance')
  const [to, setTo] = useState<ZoneId>('support')
  const [what, setWhat] = useState('')
  const [why, setWhy] = useState('')
  const [sent, setSent] = useState<BridgeRequest | null>(existing)
  const zoneOptions = open.map((z) => ({
    id: z.id,
    label: (
      <>
        <span className="size-1.5 rounded-full" style={{ background: zoneColor(z.id) }} />
        {shortName(z.id)}
      </>
    ),
  }))
  const exists = bridges.some((b) => b.from === from && b.to === to)
  const ok = from !== to && what.trim().length > 3

  if (sent) {
    const owner = humanById(zoneOwner(sent.from))
    return (
      <>
        <SheetHeader eyebrow="Bridge request">
          <h2 className="font-display text-[30px] leading-[1.08] tracking-[-0.015em]">
            Sent to <em>{owner.name.split(' ')[0]}</em>
          </h2>
        </SheetHeader>
        <SheetBody>
          <div className="pop-in flex items-start gap-4 rounded-[22px] bg-ok-soft p-5">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ok text-on-accent">
              <Check size={19} />
            </span>
            <span className="text-[15px] leading-snug">
              Opening a bridge changes what agents can see, so it is always a decision for the owner of the data. It now waits for {owner.name}, who also sees it in Slack.
            </span>
          </div>
          <div className="mt-4 grid gap-px overflow-hidden rounded-[20px] border border-line bg-line">
            <Fact label="From and to">
              {zoneName(sent.from)} to {zoneName(sent.to)}
            </Fact>
            <div className="bg-surface px-4 py-3.5">
              <div className="eyebrow mb-1.5">The view asked for</div>
              <div className="text-[14.5px] leading-snug font-medium">{sent.what}</div>
            </div>
            {sent.why && (
              <div className="bg-surface px-4 py-3.5">
                <div className="eyebrow mb-1.5">Why</div>
                <div className="text-[14.5px] leading-snug text-ink-2">{sent.why}</div>
              </div>
            )}
          </div>
          <p className="muted mt-4 text-[13.5px] leading-snug">Until {owner.name.split(' ')[0]} decides, nothing changes. Agents that need this data stop and ask, as they do today.</p>
        </SheetBody>
        <SheetFooter>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button className="btn" onClick={() => leave(`/people/${owner.id}`)}>
              Open {owner.name.split(' ')[0]}
            </button>
            <button
              className="btn"
              onClick={() => {
                s.setFlag(requestKey, '')
                s.toast('Request withdrawn')
                close()
              }}
            >
              Withdraw the request
            </button>
            <button className="btn btn-primary" onClick={close}>
              Done
            </button>
          </div>
        </SheetFooter>
      </>
    )
  }

  return (
    <>
      <SheetHeader eyebrow="New bridge">
        <h2 className="font-display text-[30px] leading-[1.08] tracking-[-0.015em]">
          Ask for the <em>smallest view</em> that would do
        </h2>
      </SheetHeader>
      <SheetBody>
        <form
          id="bridge-request"
          onSubmit={(e) => {
            e.preventDefault()
            if (!ok) return
            const req = { from, to, what: what.trim(), why: why.trim() }
            s.setFlag(requestKey, JSON.stringify(req))
            setSent(req)
            s.toast(`Request sent to ${firstName(zoneOwner(from))}`, 'agent')
          }}
        >
          <div className="eyebrow mb-2">Data comes from</div>
          <div className="no-scrollbar -mx-5 overflow-x-auto px-5 lg:-mx-7 lg:px-7">
            <Seg label="From zone" value={from} onChange={setFrom} options={zoneOptions} />
          </div>
          <div className="eyebrow mt-5 mb-2">And is read in</div>
          <div className="no-scrollbar -mx-5 overflow-x-auto px-5 lg:-mx-7 lg:px-7">
            <Seg label="To zone" value={to} onChange={setTo} options={zoneOptions} />
          </div>
          {from === to && <p className="mt-2.5 text-[13.5px] text-human">A bridge joins two different zones. Inside one zone agents already see the data.</p>}
          {from !== to && exists && (
            <p className="mt-2.5 text-[13.5px] text-ink-2">
              One bridge already runs from {zoneName(from)} to {zoneName(to)}. A second one is fine if it carries a different view.
            </p>
          )}

          <label className="eyebrow mt-6 mb-2 block" htmlFor="bridge-what">
            What should be visible
          </label>
          <input id="bridge-what" className="field" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="For example: credit limit per account, nothing else" />

          <label className="eyebrow mt-5 mb-2 block" htmlFor="bridge-why">
            Why it is needed
          </label>
          <textarea id="bridge-why" className="field h-28 resize-none py-3" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Which work stops today because this is missing?" />

          <div className="mt-5 flex items-start gap-3 rounded-[20px] bg-surface-2/80 p-4 text-[14px] leading-snug">
            <Avatar who={{ kind: 'human', id: zoneOwner(from) }} size={30} />
            <span>
              <span className="font-medium">{humanById(zoneOwner(from)).name} decides.</span> <span className="text-ink-2">Every bridge is read-only, narrowed to the columns asked for, and can be closed again with one switch.</span>
            </span>
          </div>
        </form>
      </SheetBody>
      <SheetFooter>
        <div className="flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={close}>
            Cancel
          </button>
          <button className="btn btn-primary" form="bridge-request" disabled={!ok}>
            Send the request <ArrowRight size={15} />
          </button>
        </div>
      </SheetFooter>
    </>
  )
}

/* -------------------------------------------------------------------- Page */

type Open = { kind: 'zone'; id: ZoneId } | { kind: 'bridge'; id: string } | { kind: 'request' } | null

export function Data() {
  const s = useStore()
  const [open, setOpen] = useState<Open>(null)
  const [zone, setZone] = useState<ZoneId | 'all'>('all')
  const closed = (id: string) => s.flags[bridgeClosedKey(id)] === true
  const request = readRequest(s.flags[requestKey])
  const rows = datasets.filter((d) => zone === 'all' || d.zone === zone)
  const openBridges = bridges.filter((b) => !closed(b.id)).length
  const z = open?.kind === 'zone' ? zones.find((x) => x.id === open.id) : undefined

  const showCatalog = (id: ZoneId) => {
    setZone(id)
    window.setTimeout(() => document.getElementById('catalog')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 320)
  }

  const mapProps = {
    closed,
    request,
    onZone: (id: ZoneId) => setOpen({ kind: 'zone', id }),
    onBridge: (id: string) => setOpen({ kind: 'bridge', id }),
  }

  return (
    <>
      <PageHeader
        eyebrow={`${zones.length} zones · ${openBridges} of ${bridges.length} bridges open`}
        title={
          <>
            Data lives in <em>zones</em>
          </>
        }
        lead="An agent sees its own zone and nothing else. Bridges are the only doors between zones, and each one was opened by a named person."
        actions={
          <button className="btn btn-primary" onClick={() => setOpen({ kind: 'request' })}>
            <Plus size={16} /> {request ? 'Bridge request' : 'Request a bridge'}
          </button>
        }
      />

      <StatBand>
        <Stat label="Zones" value={zones.length} sub="one cloud project and perimeter each" />
        <Stat label="Governed data sets" value={datasets.length} sub="3.4 billion rows, 1.9 TB" />
        <Stat label="Bridges" value={openBridges} sub="every one read-only and narrowed" />
        <Stat label="Crossings stopped, 7 days" value="3" sub="none reached the data" tone="ok" />
      </StatBand>

      <section className="stage grain relative mb-4 overflow-hidden rounded-[32px]">
        <Aurora tone="herd" className="opacity-30" />
        <div className="relative p-4 lg:p-8">
          <div className="mb-4 flex items-end justify-between gap-4 px-1 lg:mb-6">
            <div>
              <div className="eyebrow">The map</div>
              <h2 className="font-display mt-1.5 text-[28px] leading-[1.05] tracking-[-0.012em] lg:text-[36px]">
                Six rooms, <em>{openBridges === 1 ? 'one door' : `${openBridges} doors`}</em>
              </h2>
            </div>
            <span className="hidden items-center gap-2 text-[13px] text-ink-2 sm:inline-flex">
              <svg width="34" height="8" aria-hidden>
                <line x1="1" y1="4" x2="33" y2="4" stroke="#b3a8ff" strokeWidth="1.8" className="flow" />
              </svg>
              A bridge, and the way data flows
            </span>
          </div>
          <ZoneMap layout={portrait} className="mx-auto block w-full max-w-[460px] lg:hidden" {...mapProps} />
          <ZoneMap layout={landscape} className="hidden w-full lg:block" {...mapProps} />
          <p className="mt-4 px-1 text-[13.5px] leading-snug text-ink-2 lg:mt-6 lg:max-w-2xl lg:text-[14.5px]">
            Tap a room or a door to look inside. This is why approvals stay rare: inside a zone an agent cannot reach anything it should not, so its work does not need to be
            checked step by step.
          </p>
        </div>
      </section>
      {request && (
        <button className="press mb-4 flex w-full items-center gap-3 rounded-[22px] bg-human-soft p-4 text-left" onClick={() => setOpen({ kind: 'request' })}>
          <Hourglass size={18} className="shrink-0 text-human" />
          <span className="min-w-0 flex-1 text-[14.5px] leading-snug">
            <span className="font-medium text-human">A new bridge is waiting for {firstName(zoneOwner(request.from))}:</span> {request.what}
          </span>
          <ChevronRight size={17} className="shrink-0 text-ink-3" />
        </button>
      )}
      <div className="mb-10" />

      <div id="catalog" className="scroll-mt-20">
        <Section title="Catalog" hint="Classified at the column level. Sensitive columns are masked before an agent reads them.">
          <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <Seg
              label="Zone"
              value={zone}
              onChange={setZone}
              options={[
                { id: 'all' as const, label: 'All zones' },
                ...zones
                  .filter((x) => datasets.some((d) => d.zone === x.id))
                  .map((x) => ({
                    id: x.id,
                    label: (
                      <>
                        <span className="size-1.5 rounded-full" style={{ background: zoneColor(x.id) }} />
                        {shortName(x.id)}
                      </>
                    ),
                  })),
              ]}
            />
          </div>
          <div className="card divide-y divide-line">
            <div className="eyebrow hidden grid-cols-[minmax(0,1fr)_150px_120px_80px_110px_96px_20px] items-center gap-4 px-5 py-3 lg:grid">
              <span>Data set</span>
              <span>Zone</span>
              <span>Sensitivity</span>
              <span className="text-right">Rows</span>
              <span>Fresh</span>
              <span>Agents</span>
              <span />
            </div>
            <div key={zone} className="stagger divide-y divide-line">
              {rows.map((d) => (
                <Link
                  key={d.id}
                  to={`/data/${d.id}`}
                  dir="forward"
                  className="row-hover flex min-h-[64px] items-center gap-3 px-4 py-3.5 last:rounded-b-[22px] lg:grid lg:grid-cols-[minmax(0,1fr)_150px_120px_80px_110px_96px_20px] lg:gap-4 lg:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{d.name}</span>
                    <span className="mono muted block truncate">
                      {d.store} · {d.path}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5 lg:hidden">
                      <ZoneChip zone={d.zone} />
                      <SensitivityChip level={d.sensitivity} />
                    </span>
                  </span>
                  <span className="hidden lg:block">
                    <ZoneChip zone={d.zone} />
                  </span>
                  <span className="hidden lg:block">
                    <SensitivityChip level={d.sensitivity} />
                  </span>
                  <span className="shrink-0 text-right lg:text-right">
                    <span className="num block text-[22px] lg:text-[20px]">{d.rows}</span>
                    <span className="muted block text-[12px] whitespace-nowrap lg:hidden">{d.freshness}</span>
                  </span>
                  <span className="muted hidden text-[13.5px] whitespace-nowrap lg:block">{d.freshness}</span>
                  <span className="hidden lg:block">
                    {d.readers.length ? (
                      <AvatarStack whos={d.readers.map((id) => ({ kind: 'agent' as const, id }))} size={24} />
                    ) : (
                      <span className="muted inline-flex items-center gap-1 text-[12.5px]">
                        <Lock size={12} /> None
                      </span>
                    )}
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-ink-3" />
                </Link>
              ))}
            </div>
          </div>
        </Section>
      </div>

      <Section title="Bridges" hint="Declared once by the owner of the data, then used without asking.">
        <div className="stagger grid grid-cols-1 gap-3 md:grid-cols-2">
          {bridges.map((b) => {
            const off = closed(b.id)
            return (
              <button key={b.id} className={cx('card-flat press lift flex flex-col p-5 text-left', off && 'opacity-60')} onClick={() => setOpen({ kind: 'bridge', id: b.id })}>
                <span className="flex flex-wrap items-center gap-1.5">
                  <ZoneChip zone={b.from} /> <ArrowRight size={14} className="text-ink-3" /> <ZoneChip zone={b.to} />
                  {off && <span className="chip ml-auto">Closed</span>}
                </span>
                <span className="font-display mt-3.5 block text-[23px] leading-[1.12] tracking-[-0.01em]">{b.what}</span>
                <span className="muted mt-1.5 block text-[14px] leading-snug">{b.shape}</span>
                <span className="mt-auto flex items-center gap-2.5 pt-4 text-[13px] text-ink-2">
                  <Avatar who={{ kind: 'human', id: b.approvedBy }} size={24} />
                  <span className="min-w-0 flex-1 truncate">
                    Opened by {humanById(b.approvedBy).name}, {b.since}
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-ink-3" />
                </span>
              </button>
            )
          })}
          {request && (
            <button className="press flex flex-col rounded-[22px] border border-dashed border-human-bright/60 bg-human-soft/60 p-5 text-left" onClick={() => setOpen({ kind: 'request' })}>
              <span className="flex flex-wrap items-center gap-1.5">
                <ZoneChip zone={request.from} /> <ArrowRight size={14} className="text-ink-3" /> <ZoneChip zone={request.to} />
                <span className="chip chip-human ml-auto">
                  <Hourglass size={11} /> Waiting for the owner
                </span>
              </span>
              <span className="font-display mt-3.5 block text-[23px] leading-[1.12] tracking-[-0.01em]">{request.what}</span>
              <span className="mt-auto flex items-center gap-2.5 pt-4 text-[13px] text-ink-2">
                <Avatar who={{ kind: 'human', id: zoneOwner(request.from) }} size={24} />
                <span className="min-w-0 flex-1 truncate">{humanById(zoneOwner(request.from)).name} decides</span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </span>
            </button>
          )}
          {!request && (
            <button
              className="press flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-line-strong p-6 text-center hover:bg-surface-2/50"
              onClick={() => setOpen({ kind: 'request' })}
            >
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-ink text-bg">
                <Plus size={22} />
              </span>
              <span>
                <span className="font-display block text-[22px]">Request a new bridge</span>
                <span className="muted block text-[14px] leading-snug">Describe the smallest view that would do. The owner of the data decides.</span>
              </span>
            </button>
          )}
        </div>
      </Section>

      {z && (
        <Sheet onClose={() => setOpen((o) => (o?.kind === 'zone' && o.id === z.id ? null : o))} label={`${z.name} zone`}>
          <ZoneSheetBody z={z} closed={closed} onBridge={(id) => setOpen({ kind: 'bridge', id })} onShowCatalog={() => showCatalog(z.id)} />
        </Sheet>
      )}
      {open?.kind === 'bridge' && <BridgeSheet key={open.id} id={open.id} onClose={() => setOpen((o) => (o?.kind === 'bridge' ? null : o))} />}
      {open?.kind === 'request' && (
        <Sheet onClose={() => setOpen((o) => (o?.kind === 'request' ? null : o))} label="Request a new bridge" kind="modal">
          <RequestSheetBody existing={request} />
        </Sheet>
      )}
    </>
  )
}
