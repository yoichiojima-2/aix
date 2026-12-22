import { useState } from 'react'
import { ArrowRight, Lock } from 'lucide-react'
import { agents, bridges, datasets, humanById, zoneName, zones } from '../data/mock'
import type { ZoneId } from '../data/types'
import { AvatarStack, PageHeader, Section, SensitivityChip, Stat, ZoneChip, cx, zoneColor } from '../components/ui'
import { useStore } from '../lib/store'

const pos: Record<ZoneId, [number, number]> = {
  finance: [40, 30],
  sales: [350, 30],
  ops: [660, 30],
  platform: [40, 190],
  support: [350, 190],
  people: [660, 190],
}
const W = 200
const H = 84

// Start and end points of each bridge arrow on the zone map.
const routes: Record<string, [number, number, number, number]> = {
  b1: [240, 60, 350, 60],
  b2: [660, 52, 550, 52],
  b3: [550, 92, 660, 92],
  b4: [450, 114, 450, 190],
  b5: [140, 114, 140, 190],
}

function ZoneMap({ selected, onSelect }: { selected: ZoneId | null; onSelect: (z: ZoneId | null) => void }) {
  return (
    <svg viewBox="0 0 900 304" className="w-full" role="img" aria-label="Map of data zones and the bridges between them">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--agent)" />
        </marker>
      </defs>
      {bridges.map((b) => {
        const [x1, y1, x2, y2] = routes[b.id]
        const dim = selected && selected !== b.from && selected !== b.to
        return (
          <g key={b.id} opacity={dim ? 0.2 : 1}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--agent)" strokeWidth={1.6} className="flow" markerEnd="url(#arrow)" />
            <title>{`${zoneName(b.from)} to ${zoneName(b.to)}: ${b.what}`}</title>
          </g>
        )
      })}
      {zones.map((z) => {
        const [x, y] = pos[z.id]
        const on = selected === z.id
        const nData = datasets.filter((d) => d.zone === z.id).length
        const nAgents = agents.filter((a) => a.zone === z.id).length
        return (
          <g
            key={z.id}
            transform={`translate(${x},${y})`}
            onClick={() => onSelect(on ? null : z.id)}
            className="cursor-pointer"
            opacity={selected && !on ? 0.55 : 1}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(on ? null : z.id)}
            aria-label={`${z.name} zone`}
          >
            <rect
              width={W}
              height={H}
              rx={12}
              fill="var(--surface)"
              stroke={on ? 'var(--ink)' : z.sealed ? 'var(--line-strong)' : 'var(--line)'}
              strokeWidth={on ? 2 : 1.2}
              strokeDasharray={z.sealed ? '5 4' : undefined}
            />
            <circle cx={18} cy={24} r={4} fill={zoneColor(z.id)} />
            <text x={30} y={28.5} fontSize="14" fontWeight={600} fill="var(--ink)">
              {z.name}
            </text>
            <text x={16} y={49} fontSize="11" fill="var(--ink-3)" fontFamily="ui-monospace, monospace">
              {z.project}
            </text>
            <text x={16} y={68} fontSize="11.5" fill="var(--ink-2)">
              {z.sealed ? 'Sealed. No agents, no bridges' : `${nData} data ${nData === 1 ? 'set' : 'sets'} · ${nAgents} ${nAgents === 1 ? 'agent' : 'agents'}`}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function Data() {
  const s = useStore()
  const [zone, setZone] = useState<ZoneId | null>(null)
  const rows = datasets.filter((d) => !zone || d.zone === zone)
  const shownBridges = bridges.filter((b) => !zone || b.from === zone || b.to === zone)

  return (
    <>
      <PageHeader
        title="Data"
        lead="Company data lives in zones. An agent sees its own zone and nothing else. Bridges are the only doors between zones, and each one was opened by a named person."
      />

      <div className="card mb-6 grid grid-cols-2 gap-5 p-5 md:grid-cols-4">
        <Stat label="Zones" value={zones.length} sub="one cloud project and perimeter each" />
        <Stat label="Governed data sets" value={datasets.length} sub="3.4 billion rows, 1.9 TB" />
        <Stat label="Bridges" value={bridges.length} sub="every one read-only and narrowed" />
        <Stat label="Crossings stopped, 7 days" value="3" sub="none reached the data" tone="ok" />
      </div>

      <Section title="Zones and bridges" hint="Select a zone to focus on it" right={zone && <button className="btn h-7 text-[12.5px]" onClick={() => setZone(null)}>Show all</button>}>
        <div className="card overflow-x-auto p-4">
          <div className="mx-auto max-w-[900px] min-w-[640px]">
            <ZoneMap selected={zone} onSelect={setZone} />
          </div>
        </div>
        <p className="muted mt-2 px-1 text-[12.5px]">
          This is why approvals stay rare: inside a zone an agent cannot reach anything it should not, so its work does not need to be checked step by step.
        </p>
      </Section>

      <Section title={zone ? `Data in ${zoneName(zone)}` : 'Catalog'} hint="Classified at the column level. Sensitive columns are masked before an agent reads them.">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11.5px] tracking-wide text-ink-3 uppercase">
                <th className="px-4 py-2.5 font-semibold">Data set</th>
                <th className="px-3 py-2.5 font-semibold">Zone</th>
                <th className="px-3 py-2.5 font-semibold">Sensitivity</th>
                <th className="px-3 py-2.5 text-right font-semibold">Rows</th>
                <th className="px-3 py-2.5 text-right font-semibold">Size</th>
                <th className="px-3 py-2.5 font-semibold">Fresh</th>
                <th className="px-3 py-2.5 font-semibold">Owner</th>
                <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Agents</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((d) => (
                <tr key={d.id} className="row-hover">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{d.name}</div>
                    <div className="mono muted whitespace-nowrap">
                      {d.store} · {d.path}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <ZoneChip zone={d.zone} />
                  </td>
                  <td className="px-3 py-2.5">
                    <SensitivityChip level={d.sensitivity} />
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium tabular-nums">{d.rows}</td>
                  <td className="muted px-3 py-2.5 text-right tabular-nums">{d.size}</td>
                  <td className="muted px-3 py-2.5 whitespace-nowrap">{d.freshness}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{humanById(d.ownerId).name.split(' ')[0]}</td>
                  <td className="px-4 py-2.5">
                    {d.readers.length ? (
                      <AvatarStack whos={d.readers.map((id) => ({ kind: 'agent' as const, id }))} size={20} />
                    ) : (
                      <span className="muted inline-flex items-center gap-1 text-[12px]">
                        <Lock size={11} /> None
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Bridges" hint="Declared once by the owner of the data, then used without asking">
        <div className="grid gap-3 md:grid-cols-2">
          {shownBridges.map((b) => (
            <div key={b.id} className="card-flat p-4">
              <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium">
                <ZoneChip zone={b.from} /> <ArrowRight size={13} className="text-ink-3" /> <ZoneChip zone={b.to} />
              </div>
              <div className="mt-2 text-[14px] font-medium">{b.what}</div>
              <div className="muted mt-0.5 text-[12.5px]">{b.shape}</div>
              <div className="muted mt-2 text-[12px]">
                Opened by {humanById(b.approvedBy).name}, {b.since}
              </div>
            </div>
          ))}
          <button
            className={cx('flex cursor-pointer flex-col items-start justify-center rounded-xl border border-dashed border-line-strong p-4 text-left hover:bg-surface-2')}
            onClick={() => s.toast('Opening a bridge is always a decision for the data owner', 'agent')}
          >
            <span className="text-[13.5px] font-medium">Request a new bridge</span>
            <span className="muted text-[12.5px]">Describe the smallest view that would do. The owner of the data decides.</span>
          </button>
        </div>
      </Section>
    </>
  )
}
