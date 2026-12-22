import { useState } from 'react'
import { Check, ChevronRight, CircleDashed, GitMerge, GitPullRequest, Hand, Lightbulb, ShieldAlert } from 'lucide-react'
import { agentById, humanById, improvements } from '../data/mock'
import { guardrailReviewer, improveKey, stageOf, stages } from '../data/improve'
import type { Improvement } from '../data/types'
import { useStore } from '../lib/store'
import { Link } from '../lib/nav'
import { Aurora } from '../components/art'
import { Avatar, PageHeader, Section, Seg, Sparkline, cx } from '../components/ui'

const reviewer = humanById(guardrailReviewer).name.split(' ')[0]

function stageChip(stage: Improvement['stage'], flag: unknown) {
  if (stage === 'merged') return <span className="chip chip-ok">Merged</span>
  if (flag === 'changes') return <span className="chip chip-human">Changes asked</span>
  if (stage === 'human-review') return <span className="chip chip-human">Waiting for {reviewer}</span>
  if (stage === 'checks') return <span className="chip chip-agent">Checks running</span>
  if (stage === 'proposed') return <span className="chip">Proposed</span>
  return <span className="chip">Noticed</span>
}

function Card({ i, stage }: { i: Improvement; stage: Improvement['stage'] }) {
  return (
    <Link to={`/improve/${improveKey(i)}`} dir="forward" className="press lift block rounded-[18px] border border-line bg-surface p-4 text-left shadow-card">
      <div className="muted flex items-center gap-1.5 text-[12.5px]">
        {stage === 'merged' ? <GitMerge size={13} /> : i.pr ? <GitPullRequest size={13} /> : <Lightbulb size={13} />}
        <span className="mono">{i.pr ? `#${i.pr}` : 'Idea'}</span>
        <span className="ml-auto">{i.at}</span>
      </div>
      <div className="mt-2 text-[15px] leading-snug font-medium lg:text-[14px]">{i.title}</div>
      <div className="mt-2 text-[13px] leading-snug text-ok">{i.impact}</div>
      {i.touchesGuardrails && (
        <div className="mt-3 flex items-center gap-1.5 rounded-2xl bg-human-soft px-3 py-2 text-[12.5px] font-medium text-human">
          <ShieldAlert size={13} /> Touches guardrail code
        </div>
      )}
    </Link>
  )
}

export function Improve() {
  const s = useStore()
  const [lane, setLane] = useState<Improvement['stage']>('human-review')
  const forge = agentById('forge')
  const at = (st: Improvement['stage']) => improvements.filter((i) => stageOf(i, s.flags) === st)
  const merged = 31 + improvements.filter((i) => i.stage !== 'merged' && stageOf(i, s.flags) === 'merged').length

  return (
    <>
      <PageHeader
        eyebrow={`${improvements.length - at('merged').length} in the loop · ${at('human-review').length} waiting for a person`}
        title={
          <>
            aix <em>repairs itself</em>
          </>
        }
        lead="Forge, the software engineer agent, reads where other agents got stuck and fixes the platform through pull requests on GitHub."
      />

      <Link to="/agents/forge" dir="forward" className="stage grain press relative mb-10 block overflow-hidden rounded-[32px] p-6 lg:p-9">
        <Aurora tone="platform" className="opacity-70" />
        <div className="relative">
          <div className="flex items-center gap-3.5">
            <Avatar who={{ kind: 'agent', id: 'forge' }} size={52} />
            <div className="min-w-0 flex-1">
              <div className="font-display text-[28px] leading-none">{forge.name}</div>
              <div className="mt-1 text-[14px] text-ink-2">{forge.role}</div>
            </div>
            <ChevronRight size={20} className="shrink-0 text-ink-3" />
          </div>
          <div className="mt-7 flex flex-wrap items-end gap-x-10 gap-y-5">
            <div>
              <div className="eyebrow text-ink-2">Work finished without a person</div>
              <div className="mt-2 flex items-end gap-4">
                <span className="num text-[52px] lg:text-[64px]">
                  88% <span className="text-ink-3">to</span> 96.4%
                </span>
              </div>
            </div>
            <Sparkline data={[88, 89.5, 91, 92.2, 93, 93.8, 94.6, 95.1, 95.7, 96.0, 96.4]} width={160} height={56} color="#7fe3ab" />
            <div className="flex gap-10">
              <div>
                <div className="eyebrow text-ink-2">Merged in 10 weeks</div>
                <div className="num mt-2 text-[40px]">{merged}</div>
              </div>
              <div>
                <div className="eyebrow text-ink-2">Rolled back</div>
                <div className="num mt-2 text-[40px]">2</div>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <Section title="The loop" hint="Each fix removes a reason for an agent to stop and ask.">
        {/* Phone: one stage at a time, chosen with the thumb. */}
        <div className="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 lg:hidden">
          <Seg
            label="Stage"
            value={lane}
            onChange={setLane}
            options={stages.map((st) => ({
              id: st.id,
              label: (
                <>
                  {st.id === 'human-review' && <Hand size={13} />}
                  {st.label} <span className="opacity-60">{at(st.id).length}</span>
                </>
              ),
            }))}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
          {stages.map((st) => {
            const items = at(st.id)
            const human = st.id === 'human-review'
            return (
              <section
                key={st.id}
                aria-label={st.label}
                className={cx(
                  'min-h-[220px] flex-col rounded-[24px] border p-2.5 lg:flex lg:min-h-[340px]',
                  lane === st.id ? 'flex' : 'hidden',
                  human ? 'border-human-bright/30 bg-human-soft/60' : 'border-line bg-surface-2/50',
                )}
              >
                <header className="mb-3 px-2 pt-1.5">
                  <div className="flex items-center gap-2">
                    {human && <Hand size={14} className="text-human" />}
                    <h3 className={cx('font-display text-[21px] leading-none', human && 'text-human')}>{st.label}</h3>
                    <span className="muted text-[13px]">{items.length}</span>
                  </div>
                  <div className="muted mt-1 text-[12.5px]">{st.hint}</div>
                </header>
                <div className="stagger flex flex-col gap-2.5">
                  {items.map((i) => (
                    <Card key={improveKey(i)} i={i} stage={st.id} />
                  ))}
                  {items.length === 0 && <div className="muted px-2 py-8 text-center text-[13.5px]">{human ? 'Nothing is waiting for a person' : 'Nothing here'}</div>}
                </div>
              </section>
            )
          })}
        </div>
      </Section>

      <Section title="In detail" hint="What was seen, what changes, and how it was checked.">
        <div className="stagger flex flex-col gap-3">
          {improvements
            .filter((i) => i.pr > 0 && i.checks.length > 0)
            .map((i) => {
              const stage = stageOf(i, s.flags)
              const flag = s.flags[`improve:${improveKey(i)}`]
              return (
                <Link key={i.pr} to={`/improve/${improveKey(i)}`} dir="forward" className="card press lift grid grid-cols-1 gap-4 p-5 md:grid-cols-[minmax(0,1fr)_280px]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono muted">#{i.pr}</span>
                      {stageChip(stage, flag)}
                    </div>
                    <h3 className="font-display mt-2 text-[23px] leading-[1.12]">{i.title}</h3>
                    <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-[14px] leading-snug sm:grid-cols-[72px_minmax(0,1fr)]">
                      <dt className="muted">Seen</dt>
                      <dd className="text-ink-2">{i.origin}</dd>
                      <dt className="muted">Change</dt>
                      <dd className="text-ink-2">{i.change}</dd>
                      <dt className="muted">Effect</dt>
                      <dd className="font-medium text-ok">{i.impact}</dd>
                    </dl>
                  </div>
                  <ul className="flex flex-col gap-2 border-line md:border-l md:pl-5">
                    {i.checks.map((c) => {
                      const ok = stage === 'merged' ? true : c.ok
                      return (
                        <li key={c.name} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
                          {ok === true ? (
                            <Check size={15} className="mt-0.5 shrink-0 text-ok" />
                          ) : ok === null ? (
                            <CircleDashed size={15} className="mt-0.5 shrink-0 text-human" />
                          ) : (
                            <span className="mt-1 size-3 shrink-0 rounded-full bg-bad" />
                          )}
                          <span className={cx(ok === null && 'font-medium')}>{c.name}</span>
                        </li>
                      )
                    })}
                  </ul>
                </Link>
              )
            })}
        </div>
      </Section>
    </>
  )
}
