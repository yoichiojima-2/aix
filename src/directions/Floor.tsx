import { useState } from 'react'
import { Link } from '../lib/nav'
import { ChevronLeft, Hand } from 'lucide-react'
import { humans, zones } from '../data/mock'
import { useStore } from '../lib/store'
import { fmt } from '../lib/goal'
import { agentState } from '../lib/status'
import { Aurora, sigil } from '../components/art'
import { Avatar, Dot, cx, zoneColor } from '../components/ui'

// Direction C: a live map. People on top, goals under them, agents under the
// goals, data zones at the bottom. Lines show who is working for what, and
// which zone each agent lives in. Always dark: this is the wall-screen view.

type Sel = { kind: 'goal' | 'agent' | 'zone' | 'human'; id: string } | null

const W = 1200
const H = 660
const spread = (n: number, i: number, pad = 90) => pad + (i * (W - pad * 2)) / (n - 1)
const short = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t)

export function Floor() {
  const store = useStore()
  // The map shows what each agent is doing now, not what the seed data said.
  const s = { ...store, agents: store.agents.map((a) => ({ ...a, state: agentState(store, a) })) }
  const [sel, setSel] = useState<Sel>(null)

  const hx = (id: string) => spread(humans.length, humans.findIndex((h) => h.id === id))
  const gx = (id: string) => spread(s.goals.length, s.goals.findIndex((g) => g.id === id), 110)
  const ax = (id: string) => spread(s.agents.length, s.agents.findIndex((a) => a.id === id), 80)
  const zx = (id: string) => spread(zones.length, zones.findIndex((z) => z.id === id))
  const Y = { human: 64, goal: 214, agent: 410, zone: 580 }

  const related = (kind: NonNullable<Sel>['kind'], id: string) => {
    if (!sel) return true
    if (sel.kind === kind && sel.id === id) return true
    const goalsOf = (agentId: string) => s.goals.filter((g) => g.agentIds.includes(agentId)).map((g) => g.id)
    if (sel.kind === 'goal') {
      const g = s.goals.find((x) => x.id === sel.id)!
      return (kind === 'agent' && g.agentIds.includes(id)) || (kind === 'human' && g.ownerId === id) || (kind === 'zone' && g.zone === id)
    }
    if (sel.kind === 'agent') {
      const a = s.agents.find((x) => x.id === sel.id)!
      return (kind === 'goal' && goalsOf(a.id).includes(id)) || (kind === 'zone' && a.zone === id) || (kind === 'human' && a.sponsorId === id)
    }
    if (sel.kind === 'zone') return (kind === 'agent' && s.agents.find((a) => a.id === id)?.zone === sel.id) || (kind === 'goal' && s.goals.find((g) => g.id === id)?.zone === sel.id)
    if (sel.kind === 'human') return (kind === 'goal' && s.goals.find((g) => g.id === id)?.ownerId === sel.id) || (kind === 'agent' && s.agents.find((a) => a.id === id)?.sponsorId === sel.id)
    return false
  }
  const dim = (kind: NonNullable<Sel>['kind'], id: string) => (related(kind, id) ? 1 : 0.18)
  const pick = (kind: NonNullable<Sel>['kind'], id: string) => setSel((c) => (c && c.kind === kind && c.id === id ? null : { kind, id }))

  const waitingAgents = s.agents.filter((a) => a.state === 'waiting')
  const selGoal = sel?.kind === 'goal' ? s.goals.find((g) => g.id === sel.id) : null
  const selAgent = sel?.kind === 'agent' ? s.agents.find((a) => a.id === sel.id) : null
  const selZone = sel?.kind === 'zone' ? zones.find((z) => z.id === sel.id) : null
  const selHuman = sel?.kind === 'human' ? humans.find((h) => h.id === sel.id) : null

  return (
    <div className="stage vt-page relative flex h-full flex-col">
      <Aurora className="opacity-25" />
      <header className="relative z-10 flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 lg:px-6">
        <Link to="/directions" dir="back" className="muted inline-flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1 text-[14px] font-medium hover:bg-surface-2 hover:text-ink">
          <ChevronLeft size={18} /> Directions
        </Link>
        <span className="ml-auto inline-flex items-center gap-2 text-[13px] text-ink-2">
          <Dot tone={s.herdPaused ? 'bad' : 'ok'} live={!s.herdPaused} /> {s.herdPaused ? 'Paused' : 'Live'}
        </span>
        <span className="chip chip-agent">C · Floor</span>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <div className="no-scrollbar min-w-0 shrink-0 overflow-x-auto p-3 lg:flex-1 lg:shrink lg:overflow-auto lg:p-6">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-[1100px] max-w-none lg:mx-auto lg:h-full lg:max-h-[760px] lg:w-full lg:min-w-[820px]" role="img" aria-label="Live map of the company">
            <defs>
              {s.agents.map((a) => {
                const g = sigil(a.id)
                return (
                  <linearGradient key={a.id} id={`fl-${a.id}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor={g.from} />
                    <stop offset="1" stopColor={g.to} />
                  </linearGradient>
                )
              })}
            </defs>
            {[
              ['People', Y.human],
              ['Goals', Y.goal],
              ['Agents', Y.agent],
              ['Data zones', Y.zone],
            ].map(([label, y]) => (
              <text key={label} x={8} y={(y as number) - 44} fontSize="11" fontWeight={600} letterSpacing="1" fill="var(--ink-3)">
                {(label as string).toUpperCase()}
              </text>
            ))}

            {/* Owner to goal */}
            {s.goals.map((g) => (
              <line
                key={`o-${g.id}`}
                x1={hx(g.ownerId)}
                y1={Y.human + 22}
                x2={gx(g.id)}
                y2={Y.goal - 36}
                stroke="var(--line-strong)"
                strokeWidth={1.2}
                opacity={Math.min(dim('goal', g.id), dim('human', g.ownerId))}
              />
            ))}
            {/* Goal to agent */}
            {s.goals.flatMap((g) =>
              g.agentIds.map((id) => {
                const a = s.agents.find((x) => x.id === id)!
                const waiting = a.state === 'waiting'
                const live = a.state === 'working' && !s.herdPaused
                return (
                  <line
                    key={`${g.id}-${id}`}
                    x1={gx(g.id)}
                    y1={Y.goal + 36}
                    x2={ax(id)}
                    y2={Y.agent - 24}
                    stroke={waiting ? 'var(--human)' : live ? 'var(--agent)' : 'var(--line-strong)'}
                    strokeWidth={waiting || live ? 1.8 : 1.2}
                    className={live ? 'flow' : undefined}
                    opacity={Math.min(dim('goal', g.id), dim('agent', id))}
                  />
                )
              }),
            )}
            {/* Agent to its home zone */}
            {s.agents.map((a) => (
              <line
                key={`z-${a.id}`}
                x1={ax(a.id)}
                y1={Y.agent + 44}
                x2={zx(a.zone)}
                y2={Y.zone - 20}
                stroke={zoneColor(a.zone)}
                strokeWidth={1.4}
                strokeDasharray="2 5"
                opacity={Math.min(dim('agent', a.id), dim('zone', a.zone)) * 0.9}
              />
            ))}

            {humans.map((h) => (
              <g key={h.id} transform={`translate(${hx(h.id)},${Y.human})`} opacity={dim('human', h.id)} className="cursor-pointer" onClick={() => pick('human', h.id)}>
                <circle r={20} fill="var(--surface-3)" stroke={sel?.id === h.id ? 'var(--ink)' : 'none'} strokeWidth={2} />
                <text textAnchor="middle" y={4.5} fontSize="12" fontWeight={600} fill="var(--ink)">
                  {h.name.split(' ').map((p) => p[0]).join('')}
                </text>
                <text textAnchor="middle" y={-28} fontSize="11.5" fill="var(--ink-2)">
                  {h.name.split(' ')[0]}
                </text>
              </g>
            ))}

            {s.goals.map((g) => {
              const risk = g.health !== 'on-track'
              return (
                <g key={g.id} transform={`translate(${gx(g.id) - 82},${Y.goal - 36})`} opacity={dim('goal', g.id)} className="cursor-pointer" onClick={() => pick('goal', g.id)}>
                  <rect width={164} height={72} rx={16} fill="var(--surface)" stroke={sel?.id === g.id ? 'var(--ink)' : risk ? 'var(--human)' : 'var(--line-strong)'} strokeWidth={sel?.id === g.id ? 2 : 1.2} />
                  <text x={12} y={22} fontSize="11.5" fill="var(--ink-2)">
                    {short(g.metric.label, 25)}
                  </text>
                  <text x={12} y={50} fontSize="27" fontFamily="var(--font-display)" fill="var(--ink)">
                    {fmt(g.metric.now, g.metric.unit)}
                  </text>
                  <circle cx={146} cy={41} r={4.5} fill={risk ? 'var(--human)' : 'var(--ok)'}>
                    <title>{risk ? 'At risk' : 'On track'}</title>
                  </circle>
                  <rect x={12} y={58} width={140} height={4} rx={2} fill="var(--surface-3)" />
                  <rect
                    x={12}
                    y={58}
                    width={140 * Math.max(0.04, Math.min(1, (g.metric.now - g.metric.start) / (g.metric.target - g.metric.start || 1)))}
                    height={4}
                    rx={2}
                    fill={risk ? 'var(--human)' : 'var(--ok)'}
                  />
                </g>
              )
            })}

            {s.agents.map((a) => {
              const waiting = a.state === 'waiting'
              const paused = a.state === 'paused' || s.herdPaused
              return (
                <g key={a.id} transform={`translate(${ax(a.id)},${Y.agent})`} opacity={dim('agent', a.id)} className="cursor-pointer" onClick={() => pick('agent', a.id)}>
                  {waiting && <rect x={-29} y={-29} width={58} height={58} rx={17} fill="none" stroke="var(--human)" strokeWidth={2} className="live-dot" style={{ transformOrigin: 'center', transformBox: 'fill-box' }} />}
                  <rect x={-22} y={-22} width={44} height={44} rx={13} fill={paused ? 'var(--surface-3)' : `url(#fl-${a.id})`} stroke={sel?.id === a.id ? 'var(--ink)' : 'none'} strokeWidth={2} />
                  <text textAnchor="middle" y={8} fontSize="26" fontFamily="var(--font-display)" fill={paused ? 'var(--ink-3)' : '#fff'}>
                    {a.name[0]}
                  </text>
                  <text textAnchor="middle" y={40} fontSize="12" fontWeight={600} fill="var(--ink)">
                    {a.name}
                  </text>
                </g>
              )
            })}

            {zones.map((z) => (
              <g key={z.id} transform={`translate(${zx(z.id) - 78},${Y.zone - 20})`} opacity={dim('zone', z.id)} className="cursor-pointer" onClick={() => pick('zone', z.id)}>
                <rect width={156} height={40} rx={20} fill="var(--surface)" stroke={sel?.id === z.id ? 'var(--ink)' : 'var(--line-strong)'} strokeDasharray={z.sealed ? '5 4' : undefined} strokeWidth={sel?.id === z.id ? 2 : 1.2} />
                <circle cx={20} cy={20} r={4.5} fill={zoneColor(z.id)} />
                <text x={32} y={24.5} fontSize="12.5" fontWeight={600} fill="var(--ink)">
                  {z.name.split(' ')[0]}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <aside key={sel ? sel.kind + sel.id : 'none'} className="rise w-full shrink-0 border-t border-line p-5 pb-10 lg:min-h-0 lg:w-[340px] lg:flex-none lg:overflow-y-auto lg:border-t-0 lg:border-l">
          {!sel && (
            <>
              <div className="eyebrow mb-3">Needs a person</div>
              <h2 className="font-display mb-4 text-[26px] leading-[1.1]">{waitingAgents.length === 0 ? 'Every line is flowing' : `${waitingAgents.length} ${waitingAgents.length === 1 ? 'agent is' : 'agents are'} waiting`}</h2>
              {waitingAgents.length === 0 && <p className="muted text-[13px]">Nothing. Every line on the map is flowing.</p>}
              <div className="flex flex-col gap-2.5">
                {waitingAgents.map((a) => {
                  const d = s.decisions.find((x) => x.agentId === a.id && x.status === 'open')
                  return (
                    <Link key={a.id} to={d ? `/inbox/${d.id}` : '/inbox'} dir="forward" className="press block rounded-[20px] border border-human/40 bg-human-soft p-4">
                      <div className="flex items-center gap-2 text-[12.5px] font-semibold text-human">
                        <Hand size={13} /> {a.name} is waiting
                      </div>
                      <div className="mt-1 text-[13.5px] font-medium">{d?.title ?? `Work item ${a.currentWork}`}</div>
                    </Link>
                  )
                })}
              </div>
              <p className="muted mt-5 text-[13.5px] leading-snug">
                Tap anything on the map to see what it is connected to. Moving lines are agents at work. A saffron ring is an agent waiting for a person. On a phone, drag the map to look around.
              </p>
            </>
          )}
          {selGoal && (
            <>
              <div className="eyebrow mb-2">Goal</div>
              <h2 className="font-display text-[26px] leading-[1.1]">{selGoal.title}</h2>
              <p className="mt-2 text-[13.5px] text-ink-2">{selGoal.note}</p>
              <Link to={`/goals/${selGoal.id}`} dir="forward" className="btn btn-primary mt-4">
                Open the goal
              </Link>
            </>
          )}
          {selAgent && (
            <>
              <div className="eyebrow mb-2">Agent</div>
              <div className="flex items-center gap-3">
                <Avatar who={{ kind: 'agent', id: selAgent.id }} size={36} />
                <div>
                  <div className="text-[16px] font-semibold">{selAgent.name}</div>
                  <div className="muted text-[13px]">{selAgent.role}</div>
                </div>
              </div>
              <p className="mt-3 text-[13.5px] text-ink-2">{selAgent.charter}</p>
              <div className={cx('mt-3 text-[13px]', selAgent.state === 'waiting' && 'text-human')}>
                {selAgent.state === 'working' ? `Working on ${selAgent.currentWork}` : selAgent.state === 'waiting' ? `Waiting for a person on ${selAgent.currentWork}` : selAgent.state === 'paused' ? 'Paused' : 'Idle'}
              </div>
              <Link to={`/agents/${selAgent.id}`} dir="forward" className="btn btn-primary mt-4">
                Open the agent
              </Link>
            </>
          )}
          {selZone && (
            <>
              <div className="eyebrow mb-2">Data zone</div>
              <h2 className="text-[16px] font-semibold">{selZone.name}</h2>
              <div className="mono muted mt-0.5">{selZone.project}</div>
              <p className="mt-2 text-[13.5px] text-ink-2">{selZone.summary}</p>
              <Link to="/data" dir="forward" className="btn btn-primary mt-4">
                Open the data map
              </Link>
            </>
          )}
          {selHuman && (
            <>
              <div className="eyebrow mb-2">Person</div>
              <div className="flex items-center gap-3">
                <Avatar who={{ kind: 'human', id: selHuman.id }} size={36} />
                <div>
                  <div className="text-[16px] font-semibold">{selHuman.name}</div>
                  <div className="muted text-[13px]">{selHuman.title}</div>
                </div>
              </div>
              <p className="mt-3 text-[13.5px] text-ink-2">
                Owns {s.goals.filter((g) => g.ownerId === selHuman.id).length} goals and sponsors {s.agents.filter((a) => a.sponsorId === selHuman.id).length} agents.
              </p>
              <Link to={`/people/${selHuman.id}`} dir="forward" className="btn btn-primary mt-4">
                Open the person
              </Link>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
