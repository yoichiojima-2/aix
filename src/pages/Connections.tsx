import { BookOpen, Check, Cloud, GitPullRequest, MessageSquare } from 'lucide-react'
import { connections } from '../data/mock'
import { useStore } from '../lib/store'
import { PageHeader } from '../components/ui'

const icons = { slack: MessageSquare, notion: BookOpen, github: GitPullRequest, gcp: Cloud } as const

export function Connections() {
  const s = useStore()
  return (
    <>
      <PageHeader
        title="Connections"
        lead="aix meets people where they already work. Nobody has to learn a new tool to manage an agent."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {connections.map((c) => {
          const Icon = icons[c.id as keyof typeof icons]
          return (
            <div key={c.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2">
                  <Icon size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15.5px] font-semibold">{c.name}</h2>
                    <span className="chip chip-ok">
                      <Check size={11} strokeWidth={3} /> Connected
                    </span>
                  </div>
                  <div className="text-[13.5px] text-ink-2">{c.role}</div>
                  <div className="mono muted mt-0.5">{c.detail}</div>
                </div>
              </div>
              <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                {c.items.map((i) => (
                  <li key={i} className="flex items-start gap-2 text-[13px]">
                    <span className="mt-[8px] size-1 shrink-0 rounded-full bg-ink-3" /> {i}
                  </li>
                ))}
              </ul>
              <button className="btn mt-4" onClick={() => s.toast('Settings are not part of this prototype', 'agent')}>
                Manage
              </button>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function ConnectionDetail() {
  return <PageHeader title="Connection" lead="This screen is being built. It will show the full detail for this connection, with its settings and what flows through it, so that nothing in the product is a dead end." />
}
