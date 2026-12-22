import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowUp, Check, ChevronRight, CircleDashed, Layers, MessageSquare } from 'lucide-react'
import { agentById, datasetById, datasets } from '../data/mock'
import { outputPages } from '../data/outputs'
import { useStore } from '../lib/store'
import { Link } from '../lib/nav'
import { Aurora } from '../components/art'
import { Avatar, BackLink, cx, whoName } from '../components/ui'

// A finished page, written by an agent for a person. The same page lives in
// Notion (or GitHub, or Slack); reading it here means nobody has to leave.

export function OutputPage() {
  const s = useStore()
  const { id = '' } = useParams()
  const [note, setNote] = useState('')
  const [notes, setNotes] = useState<string[]>([])
  const out = s.outputs.find((o) => o.id === id)
  const fromWork = id.startsWith('w-') ? s.work.find((w) => w.key === id.slice(2)) : undefined

  useEffect(() => {
    if (out && !out.read) s.markRead(out.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out?.id])

  if (!out && !fromWork?.output) {
    return (
      <div className="py-24 text-center">
        <div className="font-display text-[32px]">This page does not exist.</div>
        <Link to="/" className="btn mt-5">
          Back to today
        </Link>
      </div>
    )
  }

  const page = out ? outputPages[out.id] : undefined
  const work = fromWork ?? s.work.find((w) => w.key === page?.workKey)
  const agentId = out?.agentId ?? (work?.assignee.kind === 'agent' ? work.assignee.id : 'forge')
  const agent = agentById(agentId)
  const title = out?.title ?? fromWork!.output!.title
  const where = out?.where ?? fromWork!.output!.where
  const place = page?.place ?? [where, work ? work.key : 'aix']

  return (
    <article className="mx-auto max-w-[760px]">
      <BackLink to="/">Today</BackLink>

      <header className="stage grain relative mb-8 overflow-hidden rounded-[32px] p-6 lg:p-10">
        <Aurora tone={work?.zone ?? 'herd'} className="opacity-60" />
        <div className="stagger relative">
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-2">
            {place.map((p, i) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={12} className="text-ink-3" />}
                {p}
              </span>
            ))}
          </div>
          <div className="eyebrow mt-8 text-ink-2">
            {out ? `${out.kind} · ${out.at}` : `Kept in ${where}`}
          </div>
          <h1 className="font-display mt-2 text-[42px] leading-[1.02] tracking-[-0.02em] lg:text-[60px]">{title}</h1>
          <Link to={`/agents/${agent.id}`} dir="forward" className="press mt-6 inline-flex items-center gap-3">
            <Avatar who={{ kind: 'agent', id: agent.id }} size={40} />
            <span>
              <span className="block text-[15px] font-medium">Written by {agent.name}</span>
              <span className="block text-[13px] text-ink-2">{agent.role}</span>
            </span>
          </Link>
        </div>
      </header>

      {page ? (
        <>
          <div className="stagger mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-4">
            {page.figures.map((f) => (
              <div key={f.label} className="bg-surface px-4 py-4">
                <div className="muted text-[12.5px] leading-tight">{f.label}</div>
                <div className={cx('num mt-2 text-[34px]', f.tone === 'ok' && 'text-ok', f.tone === 'human' && 'text-human')}>{f.value}</div>
              </div>
            ))}
          </div>

          {page.sections.map((sec) => (
            <section key={sec.heading} className="mb-10">
              <h2 className="h-section">{sec.heading}</h2>
              {sec.body.map((p) => (
                <p key={p} className="mt-3 text-[17px] leading-[1.7] text-ink-2">
                  {p}
                </p>
              ))}
              {sec.rows && (
                <div className="card-flat mt-4 divide-y divide-line">
                  {sec.rows.map(([a, b, c]) => (
                    <div key={a} className="px-4 py-3.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-[15px] font-medium">{a}</span>
                        <span className="mono muted">{b}</span>
                      </div>
                      <div className="mt-0.5 text-[14px] leading-snug text-ink-2">{c}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}

          <section className="mb-10">
            <h2 className="h-section">Where the numbers come from</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {page.sources.map((src) => {
                const d = datasets.find((x) => src.startsWith(x.name))
                return (
                  <Link key={src} to={d ? `/data/${d.id}` : '/data'} dir="forward" className="chip h-8 px-3 text-[13px] hover:bg-surface-3">
                    <Layers size={12} /> {src}
                  </Link>
                )
              })}
            </div>
          </section>
        </>
      ) : (
        work && (
          <>
            <p className="mb-8 text-[18px] leading-[1.7] text-ink-2">{work.summary}</p>
            <section className="mb-10">
              <h2 className="h-section">What was done</h2>
              <ol className="mt-4 flex flex-col gap-3">
                {work.plan.map((p, i) => (
                  <li key={i} className="flex items-start gap-3 text-[16px] leading-snug">
                    <span className={cx('mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full', p.done ? 'bg-ok-soft text-ok' : 'text-ink-3')}>
                      {p.done ? <Check size={12} strokeWidth={3} /> : <CircleDashed size={16} />}
                    </span>
                    <span className={p.done ? 'text-ink-2' : ''}>{p.text}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section className="mb-10">
              <h2 className="h-section">Where the numbers come from</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {work.datasetIds.map((d) => (
                  <Link key={d} to={`/data/${d}`} dir="forward" className="chip h-8 px-3 text-[13px] hover:bg-surface-3">
                    <Layers size={12} /> {datasetById(d).name}
                  </Link>
                ))}
              </div>
            </section>
          </>
        )
      )}

      {work && (
        <button className="card press lift mb-10 flex w-full items-center gap-4 p-5 text-left" onClick={() => s.openWork(work.key)}>
          <span className="min-w-0 flex-1">
            <span className="eyebrow">The work behind this page</span>
            <span className="mt-1.5 block text-[16px] leading-snug font-medium">{work.title}</span>
            <span className="muted mono">{work.key}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-ink-3" />
        </button>
      )}

      <section>
        <h2 className="h-section">Say something back</h2>
        <p className="muted mt-1 text-[14px]">A comment here reaches {agent.name}, and shows up on the page in {where}.</p>
        <div className="mt-4 flex flex-col gap-3">
          {notes.map((n, i) => (
            <div key={i} className="rise flex flex-col gap-2.5">
              <div className="ml-auto max-w-[86%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[15px] text-bg">{n}</div>
              <div className="flex items-start gap-2.5 text-[14.5px] text-ink-2">
                <Avatar who={{ kind: 'agent', id: agent.id }} size={26} />
                <span className="pt-0.5">
                  <span className="font-medium text-ink">{whoName({ kind: 'agent', id: agent.id })}</span> has your comment and will update the page.
                </span>
              </div>
            </div>
          ))}
        </div>
        <form
          className="relative mt-4"
          onSubmit={(e) => {
            e.preventDefault()
            const t = note.trim()
            if (!t) return
            setNotes((n) => [...n, t])
            setNote('')
            if (work) s.messageWork(work.key, t)
          }}
        >
          <MessageSquare size={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Comment for ${agent.name}`} aria-label="Comment" className="field h-12 rounded-full pr-14 pl-11" />
          <button className="absolute top-1.5 right-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-ink text-bg disabled:opacity-40" disabled={!note.trim()} aria-label="Send the comment">
            <ArrowUp size={17} />
          </button>
        </form>
      </section>
    </article>
  )
}
