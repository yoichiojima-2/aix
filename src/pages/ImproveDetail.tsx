import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowRight, Check, ChevronRight, CircleDashed, FileText, GitMerge, GitPullRequest, Hand, Lightbulb, MessageSquare, ShieldAlert, Undo2 } from 'lucide-react'
import { agentById, humanById } from '../data/mock'
import { findImprovement, guardrailReviewer, improveKey, prFiles, prWork, stageOf, stages } from '../data/improve'
import { useStore } from '../lib/store'
import { Link } from '../lib/nav'
import { Aurora } from '../components/art'
import { Avatar, BackLink, Section, cx } from '../components/ui'

export function ImproveDetail() {
  const s = useStore()
  const { pr = '' } = useParams()
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const i = findImprovement(pr)

  if (!i) {
    return (
      <div className="py-24 text-center">
        <div className="font-display text-[32px]">This improvement does not exist.</div>
        <p className="muted mt-2">It may have been merged and tidied away.</p>
        <Link to="/improve" dir="back" className="btn mt-5">
          Back to the loop
        </Link>
      </div>
    )
  }

  const key = improveKey(i)
  const flagKey = `improve:${key}`
  const flag = s.flags[flagKey]
  const stage = stageOf(i, s.flags)
  const at = stages.findIndex((st) => st.id === stage)
  const forge = agentById('forge')
  const reviewer = humanById(guardrailReviewer)
  const files = prFiles[i.pr] ?? []
  const added = files.reduce((n, f) => n + f.add, 0)
  const removed = files.reduce((n, f) => n + f.del, 0)
  const workKey = prWork[i.pr]
  const work = s.work.find((w) => w.key === workKey)
  const waiting = stage === 'human-review'
  const changesNote = s.flags[`${flagKey}:note`]

  return (
    <>
      <BackLink to="/improve">Improve</BackLink>

      <section className="stage grain relative mb-8 overflow-hidden rounded-[32px] p-6 lg:p-10">
        <Aurora tone={waiting ? 'human' : stage === 'merged' ? 'finance' : 'platform'} className="opacity-60" />
        <div className="stagger relative">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="chip">
              {stage === 'merged' ? <GitMerge size={12} /> : i.pr ? <GitPullRequest size={12} /> : <Lightbulb size={12} />}
              <span className="mono">{i.pr ? `#${i.pr}` : 'Idea'}</span>
            </span>
            <span className="chip">{i.at}</span>
            {i.touchesGuardrails && (
              <span className="chip chip-human">
                <ShieldAlert size={11} /> Guardrail code
              </span>
            )}
          </div>
          <h1 className="font-display mt-5 max-w-3xl text-[36px] leading-[1.03] tracking-[-0.018em] lg:text-[52px]">{i.title}</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-ok">{i.impact}</p>

          {/* Where it stands in the loop. */}
          <ol className="mt-8 grid grid-cols-5" aria-label="Stage">
            {stages.map((st, n) => {
              const done = n < at
              const here = n === at
              return (
                <li key={st.id} className="relative flex flex-col items-center text-center" aria-current={here ? 'step' : undefined}>
                  {n > 0 && <span className={cx('absolute top-[11px] right-1/2 h-px w-full', n <= at ? 'bg-ink' : 'bg-line-strong')} />}
                  <span
                    className={cx(
                      'relative inline-flex size-[23px] items-center justify-center rounded-full border text-[11px]',
                      done ? 'border-ink bg-ink text-[#0b0b0d]' : here ? (st.id === 'human-review' ? 'border-human-bright bg-human-bright text-[#2a1800]' : 'border-ink bg-ink text-[#0b0b0d]') : 'border-line-strong bg-[#0b0b0d] text-ink-3',
                    )}
                  >
                    {done ? <Check size={12} strokeWidth={3} /> : here && stage === 'merged' ? <Check size={12} strokeWidth={3} /> : n + 1}
                  </span>
                  <span className={cx('mt-2 px-0.5 text-[12px] leading-tight sm:text-[13px]', here ? 'font-medium text-ink' : 'text-ink-2')}>{st.label}</span>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {i.touchesGuardrails && stage !== 'merged' && (
            <Link to="/guardrails" className="press mb-8 flex items-start gap-3 rounded-[20px] bg-human-soft p-4">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-human" />
              <span className="text-[14.5px] leading-snug">
                <span className="font-semibold text-human">This changes guardrail code.</span>{' '}
                <span className="text-ink-2">A change to the rules themselves always goes to a named person, whatever its size. Forge cannot merge it.</span>
              </span>
            </Link>
          )}

          {waiting && (
            <div className="card mb-8 p-5 lg:p-6">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-human">
                <Hand size={16} /> Waiting for a person
              </div>
              <p className="mt-2 text-[15px] leading-snug text-ink-2">
                Every automatic check passed. {reviewer.name} is the named reviewer for guardrail code, and an owner of the workspace can decide too.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  className="btn btn-primary h-12 px-6 text-[15px]"
                  onClick={() => {
                    s.setFlag(flagKey, 'merged')
                    s.toast('Merged. It runs for one zone first, then everywhere.')
                  }}
                >
                  <GitMerge size={17} /> Approve and merge
                </button>
                <button className="btn h-12" onClick={() => setAsking((a) => !a)} aria-expanded={asking}>
                  <MessageSquare size={16} /> Ask for changes
                </button>
              </div>
              {asking && (
                <form
                  className="rise mt-4 flex flex-col gap-2.5 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault()
                    s.setFlag(`${flagKey}:note`, note.trim() || 'Please take another look.')
                    s.setFlag(flagKey, 'changes')
                    setAsking(false)
                    setNote('')
                    s.toast('Sent back to Forge with your note')
                  }}
                >
                  <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change" className="field h-12 rounded-full" />
                  <button className="btn btn-primary h-12 shrink-0">Send back to Forge</button>
                </form>
              )}
            </div>
          )}

          {flag === 'merged' && i.stage !== 'merged' && (
            <div className="pop-in card mb-8 flex items-start gap-3.5 p-5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                <Check size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="h-card">You approved this just now</div>
                <p className="muted mt-0.5 text-[14px] leading-snug">It is merged. The change runs for one zone for 24 hours, then everywhere.</p>
                <button className="btn btn-sm mt-3" onClick={() => s.setFlag(flagKey, '')}>
                  <Undo2 size={13} /> Take it back
                </button>
              </div>
            </div>
          )}

          {flag === 'changes' && (
            <div className="pop-in card mb-8 p-5">
              <div className="ml-auto w-fit max-w-[86%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[14.5px] text-bg">{String(changesNote ?? 'Please take another look.')}</div>
              <div className="mt-3 flex items-start gap-2.5 text-[14px] leading-snug text-ink-2">
                <Avatar who={{ kind: 'agent', id: 'forge' }} size={26} />
                <span className="pt-0.5">
                  <span className="font-medium text-ink">Forge</span> has your note and is reworking the change. The checks run again before it comes back to you.
                </span>
              </div>
            </div>
          )}

          {stage === 'proposed' && flag !== 'plan' && (
            <div className="card mb-8 p-5 lg:p-6">
              <p className="text-[15px] leading-snug text-ink-2">This is a written plan. No code exists yet. Forge starts when there is room in its week, or now if you say so.</p>
              <button
                className="btn btn-primary mt-4"
                onClick={() => {
                  s.setFlag(flagKey, 'go')
                  s.toast('Forge started. The pull request appears under Checks.', 'agent')
                }}
              >
                Build it now <ArrowRight size={15} />
              </button>
            </div>
          )}

          {stage === 'observed' && (
            <div className="card mb-8 p-5 lg:p-6">
              <p className="text-[15px] leading-snug text-ink-2">Forge has noticed this in the run history but has not designed a fix. You can ask for a plan.</p>
              <button
                className="btn btn-primary mt-4"
                onClick={() => {
                  s.setFlag(flagKey, 'plan')
                  s.toast('Forge is writing a plan. It appears under Proposed.', 'agent')
                }}
              >
                Ask Forge for a plan <ArrowRight size={15} />
              </button>
            </div>
          )}

          {(flag === 'go' || flag === 'plan') && (
            <div className="pop-in card mb-8 flex items-center gap-3 p-5 text-[15px]">
              <span className="live-dot size-2.5 shrink-0 rounded-full bg-agent" />
              {flag === 'go' ? 'Forge is building this now. Checks run as soon as the pull request is open.' : 'Forge is writing a plan for this.'}
            </div>
          )}

          <Section title="What and why">
            <div className="card divide-y divide-line">
              {(
                [
                  ['Seen', i.origin, ''],
                  ['Change', i.change, ''],
                  ['Effect', i.impact, 'font-medium text-ok'],
                ] as const
              ).map(([label, text, tone]) => (
                <div key={label} className="px-5 py-4">
                  <div className="eyebrow">{label}</div>
                  <p className={cx('mt-1.5 text-[16px] leading-relaxed', tone || 'text-ink-2')}>{text}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Files changed"
            hint={files.length > 0 ? `${files.length} files. Every line was written by Forge and read by the checks.` : undefined}
            right={
              files.length > 0 ? (
                <span className="mono">
                  <span className="text-ok">+{added}</span> <span className="text-bad">−{removed}</span>
                </span>
              ) : undefined
            }
          >
            {files.length === 0 ? (
              <div className="card-flat p-5 text-[14.5px] text-ink-2">No code yet. Files appear here once Forge opens the pull request.</div>
            ) : (
              <div className="card stagger divide-y divide-line">
                {files.map((f) => (
                  <div key={f.path} className="flex items-center gap-3 px-4 py-3.5">
                    <FileText size={16} className="shrink-0 text-ink-3" />
                    <span className="mono min-w-0 flex-1 text-[13px] break-all">{f.path}</span>
                    <span className="mono shrink-0">
                      <span className="text-ok">+{f.add}</span> <span className="text-bad">−{f.del}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        <aside className="stagger flex min-w-0 flex-col gap-4 pb-4">
          <div className="card p-5">
            <div className="eyebrow mb-3">Checks</div>
            {i.checks.length === 0 ? (
              <p className="muted text-[14px] leading-snug">Checks start when there is code to check.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {i.checks.map((c) => {
                  const ok = stage === 'merged' ? true : c.ok
                  return (
                    <li key={c.name} className="flex items-start gap-2.5 text-[14.5px] leading-snug">
                      {ok === true ? (
                        <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      ) : ok === null ? (
                        <CircleDashed size={19} className="mt-0.5 shrink-0 text-human" />
                      ) : (
                        <span className="mt-1 size-4 shrink-0 rounded-full bg-bad" />
                      )}
                      <span className={cx(ok === null && 'font-medium')}>{c.name}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="card p-5">
            <div className="eyebrow mb-3">People and agents</div>
            <div className="-mx-2 flex flex-col">
              <Link to="/agents/forge" dir="forward" className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-2">
                <Avatar who={{ kind: 'agent', id: 'forge' }} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] font-medium">{forge.name}</div>
                  <div className="muted truncate text-[12.5px]">{i.pr > 0 ? 'Wrote it' : 'Noticed it'} · {forge.role}</div>
                </div>
                <ChevronRight size={16} className="text-ink-3" />
              </Link>
              {i.touchesGuardrails && (
                <Link to={`/people/${reviewer.id}`} dir="forward" className="flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-2">
                  <Avatar who={{ kind: 'human', id: reviewer.id }} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14.5px] font-medium">{reviewer.name}</div>
                    <div className="muted truncate text-[12.5px]">Named reviewer · {reviewer.title}</div>
                  </div>
                  <ChevronRight size={16} className="text-ink-3" />
                </Link>
              )}
            </div>
          </div>

          {work && (
            <button className="card press lift flex w-full items-center gap-4 p-5 text-left" onClick={() => s.openWork(work.key)}>
              <span className="min-w-0 flex-1">
                <span className="eyebrow">The work behind it</span>
                <span className="mt-1.5 block text-[15px] leading-snug font-medium">{work.title}</span>
                <span className="muted mono">{work.key}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-ink-3" />
            </button>
          )}

          <Link to="/connections/github" dir="forward" className="card press lift flex items-center gap-4 p-5">
            <GitPullRequest size={20} className="shrink-0 text-ink-2" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">Kept in GitHub</span>
              <span className="muted mono block truncate">hinoki/aix-platform</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-ink-3" />
          </Link>
        </aside>
      </div>
    </>
  )
}
