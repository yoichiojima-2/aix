import { useState } from 'react'
import { Check, ChevronDown, ChevronRight, Fingerprint, Hand, Lock, Pause, Play, ScrollText, ShieldCheck, Waypoints, X, type LucideIcon } from 'lucide-react'
import { agentById, bridges, totals, zones } from '../data/mock'
import type { Agent, Rule, Zone } from '../data/types'
import { useStore } from '../lib/store'
import { Link, useGo } from '../lib/nav'
import { Sheet, SheetBody, SheetHeader, useSheetClose } from '../components/Sheet'
import { Avatar, PageHeader, Section, Seg, Stat, StatBand, Switch, cx, dueText, pct, zoneColor } from '../components/ui'
import { bridgeClosedKey } from './Data'

// The whole safety story on one screen: six rules decide what reaches a
// person, a zone decides what an agent can see, and four layers enforce both.

const layers: { icon: LucideIcon; name: string; text: string; more: string[] }[] = [
  {
    icon: Fingerprint,
    name: 'Its own identity',
    text: 'Every agent is a separate cloud identity with no shared keys. It can only be granted what its zone holds.',
    more: [
      'Credentials are issued for minutes, not months, and only to the workload that runs the agent. There is no password to leak and no key to copy.',
      'When an agent is paused its identity is switched off at the cloud, so a paused agent cannot act even if its code keeps running.',
    ],
  },
  {
    icon: Lock,
    name: 'A sealed zone',
    text: 'Each zone is its own cloud project inside a service perimeter. Data cannot be copied out, even by mistake.',
    more: [
      'The perimeter is enforced by the cloud, below anything an agent can touch. A request that tries to carry data across it fails before it reaches the data.',
      'Bridges are narrow, read-only views that the owner of the data opened on purpose. Closing one takes a single switch.',
    ],
  },
  {
    icon: Waypoints,
    name: 'One gateway',
    text: 'Every tool call and every model call passes one gateway, where the six rules are checked before anything happens.',
    more: [
      'An agent never holds a tool directly. It asks the gateway, and the gateway decides: allow, stop, or send to a person.',
      'Prompts and replies are screened on the way in and out, so text hidden in a document cannot talk an agent into something its rules forbid.',
    ],
  },
  {
    icon: ScrollText,
    name: 'A record of everything',
    text: 'Each step is written to an append-only log that agents cannot edit, so any action can be traced and replayed.',
    more: [
      'The log lives in the Platform zone. Agents can add to it and nothing else, and it carries no business data.',
      'Any decision can be replayed against a proposed change to the rules, which is how a new rule is tested before it is switched on.',
    ],
  },
]

const thresholds: Record<string, string[]> = {
  'r-money': ['¥100,000', '¥250,000', '¥500,000', '¥1,000,000'],
}

type Access = 'home' | 'bridge' | 'sealed' | 'none'

function RuleState({ r }: { r: Rule }) {
  if (r.locked)
    return (
      <span className="chip" title="Part of the platform. It cannot be switched off.">
        <Lock size={10} /> Always on
      </span>
    )
  return r.enabled ? (
    <span className="chip chip-ok">
      <Check size={11} strokeWidth={3} /> On
    </span>
  ) : (
    <span className="chip chip-bad">
      <X size={11} strokeWidth={3} /> Off
    </span>
  )
}

function RuleSheetBody({ r, n }: { r: Rule; n: number }) {
  const s = useStore()
  const go = useGo()
  const close = useSheetClose()
  const sent = s.decisions.filter((d) => d.ruleId === r.id)
  const options = r.threshold ? [...new Set([...(thresholds[r.id] ?? []), r.threshold])] : []
  const leave = (to: string) => {
    close()
    window.setTimeout(() => go(to, { dir: 'forward' }), 200)
  }
  return (
    <>
      <SheetHeader
        eyebrow={
          <>
            Rule {String(n).padStart(2, '0')} of 06{' '}
            <span className="tracking-normal normal-case">
              <RuleState r={r} />
            </span>
          </>
        }
      >
        <h2 className="font-display text-[31px] leading-[1.06] tracking-[-0.015em]">{r.name}</h2>
      </SheetHeader>
      <SheetBody>
        <p className="text-[16px] leading-relaxed text-ink-2">{r.detail}</p>

        <div className="mt-5 rounded-[20px] bg-human-soft p-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-human">
            <Hand size={15} /> For example
          </div>
          <p className="font-display mt-1.5 text-[22px] leading-[1.18]">{r.example}</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line">
          <div className="bg-surface px-4 py-3.5">
            <div className="eyebrow">Sent to a person</div>
            <div className="num mt-2 text-[34px]">{r.hits30d}</div>
            <div className="muted mt-1 text-[12.5px]">times in 30 days</div>
          </div>
          <div className="bg-surface px-4 py-3.5">
            <div className="eyebrow">Waiting now</div>
            <div className={cx('num mt-2 text-[34px]', sent.some((d) => d.status === 'open') && 'text-human')}>{sent.filter((d) => d.status === 'open').length}</div>
            <div className="muted mt-1 text-[12.5px]">in the inbox</div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4 rounded-[20px] border border-line p-4">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">{r.locked ? 'Always on' : r.enabled ? 'This rule is on' : 'This rule is off'}</span>
            <span className="muted block text-[13px] leading-snug">
              {r.locked
                ? 'Part of the platform. Nobody can switch it off, and a change to its code always goes to a named person.'
                : r.enabled
                  ? 'Switching it off is written to the audit trail, with your name.'
                  : 'While it is off, agents act on this without asking. Every such step is still recorded.'}
            </span>
          </span>
          {r.locked ? (
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2">
              <Lock size={17} />
            </span>
          ) : (
            <Switch
              checked={r.enabled}
              label={r.name}
              onChange={() => {
                s.toggleRule(r.id)
                s.toast(r.enabled ? 'Rule switched off. This change is in the audit log.' : 'Rule switched on', r.enabled ? 'bad' : 'ok')
              }}
            />
          )}
        </div>

        {r.threshold && (
          <>
            <h3 className="eyebrow mt-7 mb-2.5">A person is asked above</h3>
            <div className="no-scrollbar -mx-5 overflow-x-auto px-5 lg:-mx-7 lg:px-7">
              <Seg
                label="Limit"
                value={r.threshold}
                onChange={(v) => {
                  s.setRuleThreshold(r.id, v)
                  s.toast(`Limit set to ${v}. Below it, agents act on their own.`)
                }}
                options={options.map((o) => ({ id: o, label: o }))}
              />
            </div>
            <p className="muted mt-2.5 text-[13px] leading-snug">This is the company limit. A zone can carry a lower one of its own, never a higher one.</p>
          </>
        )}

        <h3 className="eyebrow mt-7 mb-2.5">What it sent recently</h3>
        {sent.length === 0 ? (
          <p className="muted text-[14px] leading-snug">Nothing is waiting under this rule right now. The last things it sent were settled and have left the inbox.</p>
        ) : (
          <div className="card-flat divide-y divide-line">
            {sent.map((d) => (
              <button key={d.id} className="row" onClick={() => leave(`/inbox/${d.id}`)}>
                <Avatar who={{ kind: 'agent', id: d.agentId }} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[14.5px] leading-snug font-medium">{d.title}</span>
                  <span className={cx('text-[12.5px]', d.status === 'open' ? 'font-medium text-human' : 'muted')}>
                    {d.status === 'open' ? `${agentById(d.agentId).name} is waiting · ${dueText(d.due)}` : d.status === 'approved' ? 'Approved' : 'Declined'}
                  </span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </button>
            ))}
          </div>
        )}
      </SheetBody>
    </>
  )
}

function Cell({ access }: { access: Access }) {
  if (access === 'home') return <span className="chip chip-agent">Home</span>
  if (access === 'bridge')
    return (
      <Link to="/data" className="chip hover:bg-surface-3" title="Read-only, through a declared bridge">
        Bridge
      </Link>
    )
  if (access === 'sealed') return <Lock size={13} className="mx-auto text-ink-3" aria-label="Sealed" />
  return (
    <span className="text-ink-3" aria-label="No access">
      ·
    </span>
  )
}

export function Guardrails() {
  const s = useStore()
  const [openRule, setOpenRule] = useState<string | null>(null)
  const [openLayer, setOpenLayer] = useState<number | null>(0)
  const share = totals.withoutHuman / totals.finishedThisWeek
  const rule = s.rules.find((r) => r.id === openRule)
  const on = s.rules.filter((r) => r.enabled).length
  const waiting = s.decisions.filter((d) => d.status === 'open').length

  const access = (a: Agent, z: Zone): Access => {
    if (a.zone === z.id) return 'home'
    if (z.sealed) return 'sealed'
    return bridges.some((b) => b.from === z.id && b.to === a.zone && s.flags[bridgeClosedKey(b.id)] !== true) ? 'bridge' : 'none'
  }

  return (
    <>
      <PageHeader
        eyebrow={`${on} of ${s.rules.length} rules on · ${s.rules.filter((r) => r.locked).length} can never be switched off`}
        title={
          <>
            Free inside, <em>six rules</em> at the edge
          </>
        }
        lead={
          <>
            Agents are free inside their zone. Six rules decide what reaches a person, and nothing else may interrupt you. Last week that left {pct(share, 1)} of work finished
            without anyone being asked.
          </>
        }
        actions={
          <button
            className={cx('btn', s.herdPaused ? 'btn-primary' : 'btn-danger')}
            onClick={() => {
              s.setHerdPaused(!s.herdPaused)
              s.toast(s.herdPaused ? 'Agents resumed where they stopped' : 'Every agent is paused. Nothing is running.', s.herdPaused ? 'ok' : 'bad')
            }}
          >
            {s.herdPaused ? <Play size={15} /> : <Pause size={15} />} {s.herdPaused ? 'Resume every agent' : 'Stop every agent'}
          </button>
        }
      />

      <StatBand>
        <Stat label="Finished without a person" value={pct(share, 1)} sub="of last week’s work" tone="ok" />
        <Stat label="Sent to a person, 30 days" value={s.rules.reduce((n, r) => n + r.hits30d, 0)} sub="across all six rules" />
        <Stat label="Waiting right now" value={waiting} sub={waiting === 1 ? 'decision in the inbox' : 'decisions in the inbox'} tone={waiting > 0 ? 'human' : undefined} />
        <Stat label="Stopped at a zone edge" value={totals.blockedThisWeek} sub="attempts this week, none reached data" />
      </StatBand>

      <Section title="The six rules" hint="A person is asked only when one of these is true. Open a rule to change it or see what it sent.">
        <div className="stagger grid gap-3 md:grid-cols-2">
          {s.rules.map((r, i) => (
            <button key={r.id} className={cx('card press lift flex flex-col p-5 text-left', !r.enabled && 'opacity-60')} onClick={() => setOpenRule(r.id)}>
              <span className="flex items-center gap-2">
                <span className="num text-[30px] text-human">{String(i + 1).padStart(2, '0')}</span>
                <span className="ml-auto flex items-center gap-1.5">
                  {r.threshold && <span className="chip">over {r.threshold}</span>}
                  <RuleState r={r} />
                </span>
              </span>
              <span className="font-display mt-3 block text-[25px] leading-[1.1] tracking-[-0.01em]">{r.name}</span>
              <span className="mt-2 block text-[14.5px] leading-snug text-ink-2">{r.detail}</span>
              <span className="muted mt-auto flex items-center gap-2 pt-4 text-[13px]">
                <Hand size={13} className="shrink-0 text-human" />
                <span className="min-w-0 flex-1">Sent {r.hits30d} things to a person in 30 days</span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Who can see what" hint="Home is the zone an agent lives in. A bridge is a narrow, read-only view. Everything else is invisible to it.">
        {/* Phone: one card per agent, with the six zones as a strip. */}
        <div className="stagger flex flex-col gap-3 lg:hidden">
          {s.agents.map((a) => (
            <div key={a.id} className="card-flat p-4">
              <Link to={`/agents/${a.id}`} dir="forward" className="flex min-h-[44px] items-center gap-3">
                <Avatar who={{ kind: 'agent', id: a.id }} size={38} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{a.name}</span>
                  <span className="muted block truncate text-[13px]">{a.role}</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </Link>
              <div className="mt-3 grid grid-cols-6 gap-1.5">
                {zones.map((z) => {
                  const k = access(a, z)
                  return (
                    <div
                      key={z.id}
                      title={`${z.name}: ${k === 'home' ? 'home zone' : k === 'bridge' ? 'read-only through a bridge' : k === 'sealed' ? 'sealed' : 'no access'}`}
                      className={cx(
                        'flex h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] border',
                        k === 'home' ? 'border-transparent bg-agent-soft text-agent' : k === 'bridge' ? 'border-agent/40 border-dashed text-ink-2' : 'border-line text-ink-3',
                      )}
                    >
                      {k === 'sealed' ? (
                        <Lock size={12} />
                      ) : (
                        <span className="size-2 rounded-full" style={{ background: k === 'none' ? 'var(--surface-3)' : zoneColor(z.id) }} />
                      )}
                      <span className="w-full truncate px-0.5 text-center text-[10px] leading-none font-medium">{z.name.split(' ')[0].slice(0, 7)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          <div className="muted flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[5px] bg-agent-soft" /> Home
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[5px] border border-dashed border-agent/60" /> Through a bridge
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[5px] border border-line" /> Invisible
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock size={11} /> Sealed
            </span>
          </div>
        </div>

        {/* Desk: the full grid. */}
        <div className="card hidden overflow-hidden lg:block">
          <table className="w-full text-[14px]">
            <thead>
              <tr className="border-b border-line">
                <th className="eyebrow px-5 py-3.5 text-left font-medium">Agent</th>
                {zones.map((z) => (
                  <th key={z.id} className="px-2 py-3.5 text-center text-[12.5px] font-medium">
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
                <tr key={a.id} className="row-hover">
                  <td className="px-5 py-2.5">
                    <Link to={`/agents/${a.id}`} dir="forward" className="inline-flex items-center gap-3">
                      <Avatar who={{ kind: 'agent', id: a.id }} size={28} />
                      <span className="font-medium">{a.name}</span>
                      <span className="muted">{a.role}</span>
                    </Link>
                  </td>
                  {zones.map((z) => (
                    <td key={z.id} className="px-2 py-2.5 text-center">
                      <Cell access={access(a, z)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Why this is safe without asking you" hint="Four layers, each enforced by the cloud and not by an agent’s good behaviour.">
        <div className="stagger flex flex-col gap-3">
          {layers.map((l, i) => {
            const open = openLayer === i
            return (
              <div key={l.name} className="card-flat overflow-hidden">
                <button className="flex min-h-[64px] w-full cursor-pointer items-start gap-4 p-5 text-left" aria-expanded={open} onClick={() => setOpenLayer(open ? null : i)}>
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2">
                    <l.icon size={19} strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2.5">
                      <span className="num text-[20px] text-ink-3">0{i + 1}</span>
                      <span className="font-display text-[23px] leading-tight">{l.name}</span>
                    </span>
                    <span className="mt-1 block text-[14.5px] leading-snug text-ink-2">{l.text}</span>
                  </span>
                  <ChevronDown size={18} className={cx('mt-2 shrink-0 text-ink-3 transition-transform duration-300', open && 'rotate-180')} />
                </button>
                {open && (
                  <div className="rise border-t border-line px-5 py-4 lg:pl-20">
                    {l.more.map((m) => (
                      <p key={m} className="mb-2.5 text-[14.5px] leading-relaxed text-ink-2 last:mb-0">
                        {m}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <Link to="/improve" className="card press lift mt-4 flex items-start gap-3 p-5">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" />
          <span className="min-w-0 flex-1 text-[14.5px] leading-snug">
            <span className="font-medium">The rules live in code that agents cannot change on their own.</span>{' '}
            <span className="text-ink-2">A pull request that touches them always goes to a named person, whatever its size. See how aix changes itself.</span>
          </span>
          <ChevronRight size={17} className="mt-0.5 shrink-0 text-ink-3" />
        </Link>
      </Section>

      {rule && (
        <Sheet onClose={() => setOpenRule(null)} label={rule.name}>
          <RuleSheetBody r={rule} n={s.rules.findIndex((r) => r.id === rule.id) + 1} />
        </Sheet>
      )}
    </>
  )
}
