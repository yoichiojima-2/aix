import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowRight, ChevronRight, Eye, EyeOff, Hand, Lock, ShieldCheck } from 'lucide-react'
import { agentById, bridges, datasets, humanById, zoneName, zones } from '../data/mock'
import { columnsFor } from '../data/columns'
import { useStore } from '../lib/store'
import { statusMeta } from '../lib/status'
import { Link } from '../lib/nav'
import { Avatar, BackLink, Section, Seg, SensitivityChip, ZoneChip, cx, firstName, zoneColor, bandTint } from '../components/ui'
import { BridgeSheet, bridgeClosedKey } from './Data'

// One governed data set: what it holds, who answers for it, exactly which
// columns an agent may read, and every piece of work that has touched it.

type ColFilter = 'all' | 'readable' | 'masked'

export function DatasetDetail() {
  const s = useStore()
  const { id } = useParams()
  const [filter, setFilter] = useState<ColFilter>('all')
  const [bridge, setBridge] = useState<string | null>(null)
  const d = datasets.find((x) => x.id === id)

  if (!d) {
    return (
      <div className="py-24 text-center">
        <div className="h-section">This data set does not exist.</div>
        <Link to="/data" dir="back" className="btn mt-5">
          Back to data
        </Link>
      </div>
    )
  }

  const zone = zones.find((z) => z.id === d.zone)!
  const owner = humanById(d.ownerId)
  const columns = columnsFor(d.id)
  const masked = columns.filter((c) => c.masked).length
  const shown = columns.filter((c) => filter === 'all' || (filter === 'masked' ? c.masked : !c.masked))
  const readers = d.readers.map(agentById)
  const exposing = bridges.filter((b) => b.from === d.zone && readers.some((a) => a.zone === b.to))
  const used = s.work.filter((w) => w.datasetIds.includes(d.id))
  const sealed = zone.sealed === true

  return (
    <>
      <BackLink to="/data">Data</BackLink>

      <section className="hero mb-9" style={{ background: bandTint(zoneColor(d.zone)) }}>
        <div className="p-6 lg:p-9">
          <div className="flex flex-wrap items-center gap-1.5">
            <ZoneChip zone={d.zone} />
            <SensitivityChip level={d.sensitivity} />
            <span className="chip">{d.store}</span>
            {d.pii && <span className="chip">Holds personal data</span>}
          </div>
          <h1 className="mt-4 max-w-3xl text-[28px] leading-[1.14] font-semibold tracking-[-0.022em] lg:text-[36px]">{d.name}</h1>
          <div className="mono mt-2.5 break-all text-ink-2">{d.path}</div>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-2">{d.about}</p>
          <div className="mt-6 grid grid-cols-3 gap-0.5 overflow-hidden rounded-[22px]">
            <div className="bg-bg px-4 py-3.5">
              <div className="eyebrow">Rows</div>
              <div className="num mt-2 text-[30px] lg:text-[40px]">{d.rows}</div>
            </div>
            <div className="bg-bg px-4 py-3.5">
              <div className="eyebrow">Size</div>
              <div className="num mt-2 text-[30px] lg:text-[40px]">{d.size}</div>
            </div>
            <div className="bg-bg px-4 py-3.5">
              <div className="eyebrow">Fresh</div>
              <div className="mt-2.5 text-[17px] leading-[1.2] font-semibold lg:mt-4 lg:text-[20px]">{d.freshness}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section
            title="Columns"
            hint={
              sealed
                ? 'This zone is sealed, so every column is closed to every agent.'
                : `${columns.length - masked} readable by agents, ${masked} masked. A masked column reaches an agent as a token it can count and join on, never the value.`
            }
          >
            <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4 lg:mx-0 lg:px-0">
              <Seg
                label="Columns"
                value={filter}
                onChange={setFilter}
                options={[
                  { id: 'all', label: `All ${columns.length}` },
                  { id: 'readable', label: `Readable ${columns.length - masked}` },
                  { id: 'masked', label: `Masked ${masked}` },
                ]}
              />
            </div>
            <div key={filter} className="card">
              {shown.map((c) => (
                <div key={c.name} className="flex items-start gap-3 px-4 py-3.5 lg:px-5">
                  <span className={cx('mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full', c.masked ? 'bg-surface-2 text-ink-3' : 'bg-agent-soft text-agent')}>
                    {c.masked ? <EyeOff size={16} /> : <Eye size={16} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="mono text-[13.5px] font-medium break-all text-ink">{c.name}</span>
                      <span className="mono muted text-[11px]">{c.type}</span>
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-ink-2">{c.note}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5">
                      <SensitivityChip level={c.level} />
                      <span className={cx('chip', !c.masked && 'chip-agent')}>{c.masked ? 'Masked for agents' : 'Agents can read it'}</span>
                    </span>
                  </span>
                </div>
              ))}
              {shown.length === 0 && <div className="muted px-5 py-6 text-[14px]">No column matches.</div>}
            </div>
          </Section>

          <Section title="Work that used it" hint={used.length > 0 ? 'Every read is tied to a piece of work, so it can always be traced.' : undefined}>
            {used.length === 0 ? (
              <div className="card-flat flex items-start gap-3 p-5 text-[14.5px] leading-snug">
                <Lock size={17} className="mt-0.5 shrink-0 text-ink-3" />
                <span className="text-ink-2">{sealed ? 'No agent can reach this zone, so no work has ever touched this data.' : 'No work has read this data in the last week.'}</span>
              </div>
            ) : (
              <div className="card">
                {used.map((w) => (
                  <button key={w.key} className="row" onClick={() => s.openWork(w.key)}>
                    <Avatar who={w.assignee} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{w.title}</span>
                      <span className="muted mono">
                        {w.key}
                        {w.zone !== d.zone && ` · read from ${zoneName(w.zone)}`}
                      </span>
                    </span>
                    <span className={cx('chip shrink-0', statusMeta[w.status].chip)}>
                      {w.status === 'needs-human' && <Hand size={11} />}
                      {statusMeta[w.status].label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4 pb-4">
          <Link to={`/people/${owner.id}`} dir="forward" className="card press lift block p-5">
            <div className="eyebrow mb-3">Owner</div>
            <div className="flex items-center gap-3">
              <Avatar who={{ kind: 'human', id: owner.id }} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{owner.name}</div>
                <div className="muted truncate text-[13px]">{owner.title}</div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-ink-3" />
            </div>
            <p className="muted mt-3 text-[13px] leading-snug">{firstName(owner.id)} decides who may see this data, and is the only person who can open a bridge to it.</p>
          </Link>

          <div className="card p-5">
            <div className="eyebrow mb-3">Agents with access</div>
            {readers.length === 0 ? (
              <div className="flex items-start gap-3 text-[14px] leading-snug">
                <Lock size={16} className="mt-0.5 shrink-0 text-ink-3" />
                <span className="text-ink-2">None. {sealed ? 'The zone is sealed.' : 'No agent has been granted this data.'}</span>
              </div>
            ) : (
              <div className="-mx-2 flex flex-col">
                {readers.map((a) => (
                  <Link key={a.id} to={`/agents/${a.id}`} dir="forward" className="flex min-h-[52px] items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-tint">
                    <Avatar who={{ kind: 'agent', id: a.id }} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-medium">{a.name}</div>
                      <div className="muted truncate text-[12.5px]">
                        {d.writers.includes(a.id) ? 'Reads and writes' : 'Reads only'}
                        {a.zone !== d.zone && ` · lives in ${zoneName(a.zone)}, reads over a bridge`}
                      </div>
                    </div>
                    <ChevronRight size={16} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">Where it lives</span>
              <ZoneChip zone={d.zone} />
            </div>
            <dl className="flex flex-col gap-2.5 text-[13.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="muted shrink-0">Project</dt>
                <dd className="mono truncate">{zone.project}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="muted shrink-0">Perimeter</dt>
                <dd className="mono truncate">{zone.perimeter}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="muted shrink-0">Store</dt>
                <dd className="font-medium">{d.store}</dd>
              </div>
            </dl>
            <p className="muted mt-3 text-[13px] leading-snug">{zone.summary}</p>
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-3">Bridges that carry it out</div>
            {exposing.length === 0 ? (
              <p className="text-[14px] leading-snug text-ink-2">
                {sealed ? 'None, and none can be opened. This zone is sealed.' : `None. Only agents that live in ${zoneName(d.zone)} can read it.`}
              </p>
            ) : (
              <div className="-mx-2 flex flex-col">
                {exposing.map((b) => {
                  const off = s.flags[bridgeClosedKey(b.id)] === true
                  return (
                    <button key={b.id} onClick={() => setBridge(b.id)} className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-tint">
                      <span className={cx('inline-flex size-9 shrink-0 items-center justify-center rounded-full', off ? 'bg-surface-2 text-ink-3' : 'bg-agent-soft text-agent')}>
                        {off ? <Lock size={15} /> : <ArrowRight size={16} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] leading-snug font-medium">To {zoneName(b.to)}</span>
                        <span className="muted line-clamp-2 block text-[12.5px] leading-snug">{off ? 'Closed' : b.shape}</span>
                      </span>
                      <ChevronRight size={16} className="shrink-0 text-ink-3" />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <Link to="/guardrails" className="card press lift flex items-start gap-3 p-5">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" />
            <span className="min-w-0 flex-1 text-[14px] leading-snug">
              <span className="font-medium">An agent outside this zone that asks for this data is stopped, and a person is told.</span>{' '}
              <span className="text-ink-2">See the rule that does it.</span>
            </span>
            <ChevronRight size={17} className="mt-0.5 shrink-0 text-ink-3" />
          </Link>
        </aside>
      </div>

      {bridge && <BridgeSheet id={bridge} onClose={() => setBridge(null)} />}
    </>
  )
}
