import { Check, CircleDashed, GitMerge, GitPullRequest, Hand, Lightbulb, ShieldAlert } from 'lucide-react'
import { improvements } from '../data/mock'
import type { Improvement } from '../data/types'
import { useStore } from '../lib/store'
import { Avatar, PageHeader, Section, Sparkline, cx } from '../components/ui'

const stages: { id: Improvement['stage']; label: string; hint: string }[] = [
  { id: 'observed', label: 'Noticed', hint: 'Friction seen in run history' },
  { id: 'proposed', label: 'Proposed', hint: 'A written plan, no code yet' },
  { id: 'checks', label: 'Checks', hint: 'Tests and replay of recorded runs' },
  { id: 'human-review', label: 'Human review', hint: 'Only for guardrail code' },
  { id: 'merged', label: 'Merged', hint: 'Canary first, then everywhere' },
]

export function Improve() {
  const s = useStore()
  return (
    <>
      <PageHeader
        title="Improve"
        lead="aix repairs itself. Forge, the software engineer agent, reads where other agents got stuck and fixes the platform through pull requests on GitHub."
      />

      <div className="card mb-6 flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
        <div className="flex items-center gap-3">
          <Avatar who={{ kind: 'agent', id: 'forge' }} size={40} />
          <div>
            <div className="text-[15px] font-semibold">Forge</div>
            <div className="muted text-[13px]">Software engineer for aix</div>
          </div>
        </div>
        <div>
          <div className="eyebrow">Work finished without a person</div>
          <div className="mt-1 flex items-end gap-3">
            <span className="text-[26px] leading-none font-semibold tracking-[-0.02em]">88% → 96.4%</span>
            <Sparkline data={[88, 89.5, 91, 92.2, 93, 93.8, 94.6, 95.1, 95.7, 96.0, 96.4]} color="var(--ok)" />
          </div>
        </div>
        <div>
          <div className="eyebrow">Merged in 10 weeks</div>
          <div className="mt-1 text-[26px] leading-none font-semibold tracking-[-0.02em]">31</div>
        </div>
        <div>
          <div className="eyebrow">Rolled back</div>
          <div className="mt-1 text-[26px] leading-none font-semibold tracking-[-0.02em]">2</div>
        </div>
      </div>

      <Section title="The loop" hint="Each fix removes a reason for an agent to stop and ask">
        <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <div className="grid min-w-[900px] grid-cols-5 gap-3">
            {stages.map((st) => {
              const items = improvements.filter((i) => i.stage === st.id)
              const human = st.id === 'human-review'
              return (
                <div key={st.id} className={cx('rounded-xl border p-2', human ? 'border-human/25 bg-human-soft/50' : 'border-line bg-surface-2/60')}>
                  <div className="mb-2 px-1.5 pt-1">
                    <div className={cx('flex items-center gap-2 text-[13px] font-semibold', human && 'text-human')}>
                      {human && <Hand size={13} />} {st.label} <span className="muted font-normal">{items.length}</span>
                    </div>
                    <div className="muted text-[11.5px]">{st.hint}</div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {items.map((i) => (
                      <button
                        key={i.title}
                        className="cursor-pointer rounded-lg border border-line bg-surface p-3 text-left shadow-card hover:shadow-pop"
                        onClick={() => (i.pr === 214 ? s.openWork('PLT-19') : i.pr === 216 ? s.openWork('PLT-20') : s.toast('In the real product this opens the pull request on GitHub', 'agent'))}
                      >
                        <div className="muted flex items-center gap-1.5 text-[11.5px]">
                          {i.stage === 'merged' ? <GitMerge size={12} /> : i.pr ? <GitPullRequest size={12} /> : <Lightbulb size={12} />}
                          {i.pr ? `#${i.pr}` : 'Idea'} · {i.at}
                        </div>
                        <div className="mt-1 text-[13px] leading-snug font-medium">{i.title}</div>
                        <div className="mt-1.5 text-[12px] text-ok">{i.impact}</div>
                        {i.touchesGuardrails && (
                          <div className="mt-2 flex items-center gap-1.5 text-[11.5px] font-medium text-human">
                            <ShieldAlert size={12} /> Touches guardrail code
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Section>

      <Section title="In detail" hint="What was seen, what changes, and how it was checked">
        <div className="flex flex-col gap-3">
          {improvements
            .filter((i) => i.pr > 0 && i.checks.length > 0)
            .map((i) => (
              <article key={i.pr} className="card-flat grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_280px]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mono muted">#{i.pr}</span>
                    <h3 className="text-[14.5px] font-semibold">{i.title}</h3>
                    {i.stage === 'merged' && <span className="chip chip-ok">Merged</span>}
                    {i.stage === 'human-review' && <span className="chip chip-human">Waiting for Marcus</span>}
                    {i.stage === 'checks' && <span className="chip chip-agent">Checks running</span>}
                  </div>
                  <dl className="mt-2.5 grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-[84px_minmax(0,1fr)]">
                    <dt className="muted">Seen</dt>
                    <dd>{i.origin}</dd>
                    <dt className="muted">Change</dt>
                    <dd>{i.change}</dd>
                    <dt className="muted">Effect</dt>
                    <dd className="font-medium text-ok">{i.impact}</dd>
                  </dl>
                </div>
                <ul className="flex flex-col gap-1.5 border-line md:border-l md:pl-4">
                  {i.checks.map((c) => (
                    <li key={c.name} className="flex items-start gap-2 text-[12.5px]">
                      {c.ok === true ? (
                        <Check size={14} className="mt-0.5 shrink-0 text-ok" />
                      ) : c.ok === null ? (
                        <CircleDashed size={14} className="mt-0.5 shrink-0 text-human" />
                      ) : (
                        <span className="mt-0.5 size-3.5 shrink-0 rounded-full bg-bad" />
                      )}
                      <span className={cx(c.ok === null && 'font-medium')}>{c.name}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
        </div>
      </Section>
    </>
  )
}
