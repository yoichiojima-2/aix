import { useParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, ChevronRight, Cloud, GitPullRequest, MessageSquare, Plug, Unplug } from 'lucide-react'
import { connections, zoneName } from '../data/mock'
import { connectionDetail } from '../data/connections-detail'
import { useStore } from '../lib/store'
import { Link } from '../lib/nav'
import { Aurora } from '../components/art'
import { BackLink, Dot, PageHeader, Section, Switch, cx, zoneColor } from '../components/ui'

const icons = { slack: MessageSquare, notion: BookOpen, github: GitPullRequest, gcp: Cloud } as const
const tones = { slack: 'support', notion: 'platform', github: 'herd', gcp: 'sales' } as const

const onward: Record<string, { to: string; label: string; hint: string }> = {
  slack: { to: '/inbox', label: 'The inbox', hint: 'The same decisions and questions, answerable here too.' },
  notion: { to: '/outputs/o1', label: 'A finished page', hint: 'Read one of the pages agents keep in Notion.' },
  github: { to: '/improve', label: 'The improvement loop', hint: 'Every pull request Forge has open.' },
  gcp: { to: '/data', label: 'Zones and bridges', hint: 'What lives in each project and what may cross.' },
}

export function Connections() {
  const s = useStore()
  const off = (id: string) => s.flags[`conn:${id}:off`] === true
  const live = connections.filter((c) => !off(c.id)).length
  return (
    <>
      <PageHeader
        eyebrow={`${live} of ${connections.length} connected`}
        title={
          <>
            Where people <em>already work</em>
          </>
        }
        lead="aix meets people where they already work. Nobody has to learn a new tool to manage an agent."
      />
      <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
        {connections.map((c) => {
          const Icon = icons[c.id as keyof typeof icons] ?? Plug
          const isOff = off(c.id)
          return (
            <Link key={c.id} to={`/connections/${c.id}`} dir="forward" className={cx('card press lift group flex flex-col p-5', isOff && 'opacity-70')}>
              <div className="flex items-start gap-3.5">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink-2">
                  <Icon size={22} strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[26px] leading-none">{c.name}</h2>
                  <div className="mt-1.5 text-[14.5px] leading-snug text-ink-2">{c.role}</div>
                </div>
                {isOff ? (
                  <span className="chip shrink-0">Disconnected</span>
                ) : (
                  <span className="chip chip-ok shrink-0">
                    <Check size={11} strokeWidth={3} /> Connected
                  </span>
                )}
              </div>
              <div className="mono muted mt-3 truncate">{c.detail}</div>
              <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                {c.items.slice(0, 3).map((i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[14px] leading-snug text-ink-2">
                    <span className="mt-[8px] size-1 shrink-0 rounded-full bg-ink-3" /> {i}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center justify-between pt-5 text-[13.5px] font-medium">
                <span>Settings and what flows through</span>
                <ChevronRight size={18} className="text-ink-3 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}

export function ConnectionDetail() {
  const s = useStore()
  const { id = '' } = useParams()
  const c = connections.find((x) => x.id === id)
  const d = connectionDetail[id]
  if (!c || !d) {
    return (
      <div className="py-24 text-center">
        <div className="font-display text-[32px]">This connection does not exist.</div>
        <Link to="/connections" dir="back" className="btn mt-5">
          Back to connections
        </Link>
      </div>
    )
  }
  const Icon = icons[c.id as keyof typeof icons] ?? Plug
  const flag = (key: string, fallback: boolean) => {
    const v = s.flags[`conn:${c.id}:${key}`]
    return typeof v === 'boolean' ? v : fallback
  }
  const off = flag('off', false)
  const next = onward[c.id]

  return (
    <>
      <BackLink to="/connections">Connections</BackLink>

      <section className="stage grain relative mb-8 overflow-hidden rounded-[32px] p-6 lg:p-10">
        <Aurora tone={tones[c.id as keyof typeof tones] ?? 'herd'} className={cx('transition-opacity duration-500', off ? 'opacity-15' : 'opacity-60')} />
        <div className="stagger relative">
          <div className="flex items-center gap-2 text-[13.5px] font-medium">
            <Dot tone={off ? 'idle' : 'ok'} live={!off} />
            {off ? 'Disconnected' : 'Connected'}
          </div>
          <div className="mt-6 flex items-center gap-4">
            <span className="glass inline-flex size-14 shrink-0 items-center justify-center rounded-[20px] border border-line">
              <Icon size={26} strokeWidth={1.6} />
            </span>
            <h1 className="font-display text-[48px] leading-none tracking-[-0.02em] lg:text-[64px]">{c.name}</h1>
          </div>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-2">{c.role}</p>
          <div className="mono mt-2 text-ink-3">{c.detail}</div>
          <div className="mt-6">
            {off ? (
              <button
                className="btn btn-primary"
                onClick={() => {
                  s.setFlag(`conn:${c.id}:off`, false)
                  s.toast(`${c.name} is connected again`)
                }}
              >
                <Plug size={15} /> Reconnect
              </button>
            ) : (
              <button
                className="btn"
                onClick={() => {
                  s.setFlag(`conn:${c.id}:off`, true)
                  s.toast(`${c.name} is disconnected. Agents keep working and hold what they would have sent.`, 'bad')
                }}
              >
                <Unplug size={15} /> Disconnect
              </button>
            )}
          </div>
        </div>
      </section>

      {off && (
        <div className="pop-in mb-8 rounded-[20px] bg-bad-soft px-4 py-3.5 text-[14.5px] leading-snug text-bad">
          Nothing flows through {c.name} while it is disconnected. Agents keep working, and what they would have sent waits here in aix.
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <Section title="What flows through it">
            <ul className="card stagger divide-y divide-line">
              {c.items.map((i, n) => (
                <li key={i} className="flex items-start gap-3.5 px-5 py-4 text-[15.5px] leading-snug">
                  <span className="num mt-px w-4 shrink-0 text-[20px] text-ink-3">{n + 1}</span>
                  <span className={off ? 'text-ink-3' : ''}>{i}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Settings" hint="Each change is written to the audit trail.">
            <div className="card divide-y divide-line">
              {d.settings.map((st) => {
                const on = flag(st.key, st.on)
                return (
                  <div key={st.key} className="flex items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium">{st.label}</div>
                      <div className="muted mt-0.5 text-[13.5px] leading-snug">{st.hint}</div>
                    </div>
                    <Switch
                      label={st.label}
                      checked={on}
                      onChange={(v) => {
                        s.setFlag(`conn:${c.id}:${st.key}`, v)
                        s.toast(`${st.label}: ${v ? 'on' : 'off'}`)
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </Section>
        </div>

        <aside className="min-w-0">
          <Section title={`${d.noun} for each zone`} hint="A zone never shares one with another zone.">
            <div className="card divide-y divide-line">
              {d.mapping.map((m) => (
                <Link key={m.zone} to="/data" className="row">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: zoneColor(m.zone) }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-medium">{zoneName(m.zone)}</span>
                    <span className="mono muted block truncate">{m.target}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-ink-3" />
                </Link>
              ))}
            </div>
          </Section>

          <Section title="Lately">
            <ol className="relative ml-1.5 border-l border-line pl-5">
              {d.activity.map((a) => (
                <li key={a.text} className="relative pb-4 text-[14.5px] leading-snug last:pb-0">
                  <span className="absolute top-[7px] -left-[24px] size-2 rounded-full bg-line-strong" />
                  <span className="mono muted mr-2">{a.at}</span>
                  <span className="text-ink-2">{a.text}</span>
                </li>
              ))}
            </ol>
            <Link to="/activity" className="btn btn-sm mt-4">
              The full audit trail <ArrowRight size={14} />
            </Link>
          </Section>

          {next && (
            <Link to={next.to} dir="forward" className="card press lift mb-10 flex items-center gap-4 p-5">
              <span className="min-w-0 flex-1">
                <span className="eyebrow">See it in aix</span>
                <span className="font-display mt-1.5 block text-[22px] leading-tight">{next.label}</span>
                <span className="muted mt-1 block text-[13.5px] leading-snug">{next.hint}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-ink-3" />
            </Link>
          )}
        </aside>
      </div>
    </>
  )
}
