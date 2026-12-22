import { Fingerprint, Hand, Lock, Power, ScrollText, ShieldCheck, Waypoints } from 'lucide-react'
import { bridges, totals, zones } from '../data/mock'
import { useStore } from '../lib/store'
import { Avatar, PageHeader, Section, cx, pct, zoneColor } from '../components/ui'

const layers = [
  { icon: Fingerprint, name: 'Its own identity', text: 'Every agent is a separate cloud identity with no shared keys. It can only be granted what its zone holds.' },
  { icon: Lock, name: 'A sealed zone', text: 'Each zone is its own cloud project inside a service perimeter. Data cannot be copied out, even by mistake.' },
  { icon: Waypoints, name: 'One gateway', text: 'Every tool call and every model call passes one gateway, where the six rules are checked before anything happens.' },
  { icon: ScrollText, name: 'A record of everything', text: 'Each step is written to an append-only log that agents cannot edit, so any action can be traced and replayed.' },
]

export function Guardrails() {
  const s = useStore()
  const share = totals.withoutHuman / totals.finishedThisWeek

  return (
    <>
      <PageHeader
        title="Guardrails"
        lead={
          <>
            Agents are free inside their zone. Six rules decide what reaches a person, and nothing else may interrupt you. Last week that left{' '}
            {pct(share, 1)} of work finished without anyone being asked.
          </>
        }
        actions={
          <button
            className={cx('btn', !s.herdPaused && 'btn-danger')}
            onClick={() => {
              s.setHerdPaused(!s.herdPaused)
              s.toast(s.herdPaused ? 'Agents resumed where they stopped' : 'Every agent is paused. Nothing is running.', s.herdPaused ? 'ok' : 'bad')
            }}
          >
            <Power size={14} /> {s.herdPaused ? 'Resume all agents' : 'Pause all agents'}
          </button>
        }
      />

      <Section title="The six rules" hint="A person is asked only when one of these is true">
        <div className="grid gap-3 md:grid-cols-2">
          {s.rules.map((r) => (
            <div key={r.id} className={cx('card-flat p-4', !r.enabled && 'opacity-60')}>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-human-soft text-human">
                  <Hand size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[14.5px] font-semibold">{r.name}</h3>
                    {r.threshold && <span className="chip">over {r.threshold}</span>}
                  </div>
                  <p className="mt-0.5 text-[13px] text-ink-2">{r.detail}</p>
                  <p className="muted mt-1.5 text-[12.5px]">For example: {r.example}</p>
                </div>
                {r.locked ? (
                  <span className="chip shrink-0" title="Part of the platform. It cannot be switched off.">
                    <Lock size={10} /> Always on
                  </span>
                ) : (
                  <button
                    role="switch"
                    aria-checked={r.enabled}
                    aria-label={r.name}
                    onClick={() => {
                      s.toggleRule(r.id)
                      s.toast(r.enabled ? 'Rule switched off. This change is in the audit log.' : 'Rule switched on')
                    }}
                    className={cx('relative h-[22px] w-[38px] shrink-0 cursor-pointer rounded-full transition-colors', r.enabled ? 'bg-ink' : 'bg-surface-3')}
                  >
                    <span className={cx('absolute top-[3px] size-4 rounded-full bg-surface transition-all', r.enabled ? 'left-[19px]' : 'left-[3px]')} />
                  </button>
                )}
              </div>
              <div className="muted mt-3 border-t border-line pt-2.5 text-[12px]">Sent {r.hits30d} things to a person in the last 30 days</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Who can see what" hint="Rows are agents, columns are zones. An empty cell means the zone is invisible to that agent.">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead>
              <tr className="border-b border-line">
                <th className="px-4 py-2.5 text-left text-[11.5px] font-semibold tracking-wide text-ink-3 uppercase">Agent</th>
                {zones.map((z) => (
                  <th key={z.id} className="px-2 py-2.5 text-center text-[12px] font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full" style={{ background: zoneColor(z.id) }} />
                      {z.name.split(' ')[0]}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {s.agents.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2">
                    <span className="inline-flex items-center gap-2">
                      <Avatar who={{ kind: 'agent', id: a.id }} size={22} />
                      <span className="font-medium">{a.name}</span>
                      <span className="muted hidden sm:inline">{a.role}</span>
                    </span>
                  </td>
                  {zones.map((z) => {
                    const home = a.zone === z.id
                    const bridge = bridges.some((b) => b.from === z.id && b.to === a.zone)
                    return (
                      <td key={z.id} className="px-2 py-2 text-center">
                        {home ? (
                          <span className="chip chip-agent">Home</span>
                        ) : bridge && !z.sealed ? (
                          <span className="chip" title="Read-only, through a declared bridge">
                            Bridge
                          </span>
                        ) : z.sealed ? (
                          <Lock size={12} className="mx-auto text-ink-3" aria-label="Sealed" />
                        ) : (
                          <span className="text-ink-3" aria-label="No access">
                            ·
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Why this is safe without asking you" hint="Four layers, each enforced by the cloud and not by the agent’s good behaviour">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {layers.map((l, i) => (
            <div key={l.name} className="card-flat p-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-surface-2 text-ink-2">
                  <l.icon size={16} />
                </span>
                <span className="muted font-mono text-[12px]">0{i + 1}</span>
              </div>
              <h3 className="mt-3 text-[14px] font-semibold">{l.name}</h3>
              <p className="mt-1 text-[13px] text-ink-2">{l.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-start gap-2 px-1 text-[12.5px] text-ink-2">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-ok" />
          <span>
            The rules live in code that agents cannot change on their own. A pull request that touches them always goes to a named person, whatever its
            size.
          </span>
        </div>
      </Section>
    </>
  )
}
