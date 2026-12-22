import { ChevronRight, Pause, Play, Plug, ShieldCheck, Squircle } from 'lucide-react'
import { autonomyLevels, humans, me, org } from '../data/mock'
import type { Autonomy } from '../data/types'
import { useStore } from '../lib/store'
import { Link } from '../lib/nav'
import { AutonomyDial, Avatar, AvatarStack, PageHeader, Section, Seg, Switch, usd } from '../components/ui'

const notifications = [
  { key: 'slack', label: 'Decisions and questions in Slack', hint: 'The moment a rule sends something to a person.', on: true },
  { key: 'digest', label: 'A morning summary', hint: 'What the herd finished overnight, once a day.', on: true },
  { key: 'budget', label: 'Budget at 80%', hint: 'The sponsor hears before an agent pauses at 100%.', on: true },
  { key: 'know', label: 'Things worth knowing', hint: 'Off keeps them in the inbox without a ping.', on: false },
]

const caps = [1000, 2000, 4000, 8000]

export function Settings() {
  const s = useStore()
  const bool = (key: string, fallback: boolean) => {
    const v = s.flags[`settings:${key}`]
    return typeof v === 'boolean' ? v : fallback
  }
  const num = (key: string, fallback: number) => {
    const v = s.flags[`settings:${key}`]
    return typeof v === 'number' ? v : fallback
  }
  const autonomy = num('autonomy', 3) as Autonomy
  const cap = num('cap', 2000)

  return (
    <>
      <PageHeader
        eyebrow={org.name}
        title={
          <>
            The <em>workspace</em>
          </>
        }
        lead="Who is here, how it looks, and what a new goal starts with. Rules about what reaches a person live under Guardrails."
      />

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
        <div className="min-w-0">
          <Section title="Workspace">
            <div className="card divide-y divide-line">
              {(
                [
                  ['Company', org.name, false],
                  ['Plan', org.plan, false],
                  ['Region', org.region, true],
                ] as const
              ).map(([label, value, mono]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 px-5 py-4">
                  <span className="muted text-[14px]">{label}</span>
                  <span className={mono ? 'mono text-right' : 'text-right text-[15px] font-medium'}>{value}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="People" hint="Every agent answers to one of them.">
            <div className="card stagger divide-y divide-line">
              {humans.map((h) => {
                const sponsored = s.agents.filter((a) => a.sponsorId === h.id)
                return (
                  <Link key={h.id} to={`/people/${h.id}`} dir="forward" className="row">
                    <Avatar who={{ kind: 'human', id: h.id }} size={38} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">
                        {h.name}
                        {h.id === me && <span className="muted font-normal"> · you</span>}
                      </span>
                      <span className="muted block truncate text-[13px]">{h.title}</span>
                    </span>
                    {sponsored.length > 0 && <AvatarStack whos={sponsored.slice(0, 3).map((a) => ({ kind: 'agent' as const, id: a.id }))} size={22} />}
                    <ChevronRight size={17} className="shrink-0 text-ink-3" />
                  </Link>
                )
              })}
              <Link to="/agents" className="row">
                <span className="inline-flex size-[38px] shrink-0 items-center justify-center rounded-[12px] bg-agent-soft text-agent">
                  <Squircle size={19} strokeWidth={1.7} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{s.agents.length} agents</span>
                  <span className="muted block text-[13px]">Your AI employees, each with a sponsor</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </Link>
            </div>
          </Section>

          <Section title="Appearance" hint="Paper for the day, ink for the night.">
            <div className="card flex items-center justify-between gap-4 px-5 py-4">
              <span className="text-[15px] font-medium">Theme</span>
              <Seg
                label="Theme"
                value={s.theme}
                onChange={(v) => v !== s.theme && s.toggleTheme()}
                options={[
                  { id: 'light', label: 'Paper' },
                  { id: 'dark', label: 'Ink' },
                ]}
              />
            </div>
          </Section>
        </div>

        <div className="min-w-0">
          <Section title="A new goal starts with" hint="Each goal can change these for itself.">
            <div className="card p-5">
              <div className="eyebrow mb-1">Freedom</div>
              <AutonomyDial
                value={autonomy}
                onChange={(v) => {
                  s.setFlag('settings:autonomy', v)
                  s.toast(`New goals start on “${autonomyLevels[v - 1].name}”`)
                }}
              />
              <p className="muted text-[13.5px] leading-snug">{autonomyLevels[autonomy - 1].detail}</p>
              <div className="eyebrow mt-6 mb-2.5">Monthly spending cap</div>
              <div className="no-scrollbar -mx-5 overflow-x-auto px-5">
                <Seg
                  label="Monthly cap"
                  value={String(cap)}
                  onChange={(v) => {
                    s.setFlag('settings:cap', Number(v))
                    s.toast(`New goals start with a cap of ${usd(Number(v))} a month`)
                  }}
                  options={caps.map((c) => ({ id: String(c), label: usd(c) }))}
                />
              </div>
              <p className="muted mt-2.5 text-[13.5px] leading-snug">The owner hears at 80%. Work on the goal pauses at 100%.</p>
            </div>
          </Section>

          <Section title="What reaches you" hint="Only the six rules can interrupt a person. These choose how.">
            <div className="card divide-y divide-line">
              {notifications.map((n) => (
                <div key={n.key} className="flex items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">{n.label}</div>
                    <div className="muted mt-0.5 text-[13.5px] leading-snug">{n.hint}</div>
                  </div>
                  <Switch
                    label={n.label}
                    checked={bool(`notify:${n.key}`, n.on)}
                    onChange={(v) => {
                      s.setFlag(`settings:notify:${n.key}`, v)
                      s.toast(`${n.label}: ${v ? 'on' : 'off'}`)
                    }}
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section title="Elsewhere">
            <div className="card divide-y divide-line">
              <Link to="/connections" className="row">
                <Plug size={19} strokeWidth={1.7} className="shrink-0 text-ink-2" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">Connections</span>
                  <span className="muted block text-[13px]">Slack, Notion, GitHub and Google Cloud</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </Link>
              <Link to="/guardrails" className="row">
                <ShieldCheck size={19} strokeWidth={1.7} className="shrink-0 text-ink-2" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">Guardrails</span>
                  <span className="muted block text-[13px]">The six rules and who can see what</span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-ink-3" />
              </Link>
            </div>
          </Section>

          <Section title="The one switch" hint="Stops every agent at once. Work in flight is parked, nothing is lost.">
            <div className="card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <span className="min-w-0 flex-1 text-[15px] font-medium">{s.herdPaused ? 'Every agent is paused' : `${s.agents.filter((a) => a.state === 'working').length} of ${s.agents.length} agents are working`}</span>
              {s.herdPaused ? (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    s.setHerdPaused(false)
                    s.toast('Agents resumed where they stopped')
                  }}
                >
                  <Play size={15} /> Resume everyone
                </button>
              ) : (
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    s.setHerdPaused(true)
                    s.toast('Every agent is paused. Nothing is running.', 'bad')
                  }}
                >
                  <Pause size={15} /> Stop everyone
                </button>
              )}
            </div>
          </Section>
        </div>
      </div>
    </>
  )
}
