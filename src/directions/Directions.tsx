import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PageHeader, cx } from '../components/ui'

// Three ways the same product could feel. Direction A is the app around this
// page. B and C are single-screen mocks on the same data, so they can be
// compared honestly.

function ThumbBoard() {
  return (
    <div className="grid h-full grid-cols-5 gap-1.5 p-3">
      {[3, 4, 2, 2, 4].map((n, i) => (
        <div key={i} className={cx('flex flex-col gap-1.5 rounded-md p-1.5', i === 3 ? 'bg-human-soft' : 'bg-surface-2')}>
          {Array.from({ length: n }).map((_, j) => (
            <div key={j} className="h-5 rounded bg-surface shadow-card" />
          ))}
        </div>
      ))}
    </div>
  )
}

function ThumbBriefing() {
  return (
    <div className="mx-auto flex h-full max-w-[200px] flex-col justify-end gap-2 p-3">
      <div className="h-10 w-[85%] rounded-lg rounded-bl-sm bg-surface-2" />
      <div className="h-14 w-[85%] rounded-lg border border-human/40 bg-human-soft" />
      <div className="ml-auto h-6 w-[55%] rounded-lg rounded-br-sm bg-ink" />
      <div className="h-8 w-[70%] rounded-lg rounded-bl-sm bg-surface-2" />
      <div className="mt-1 h-7 rounded-full border border-line-strong bg-surface" />
    </div>
  )
}

function ThumbFloor() {
  return (
    <svg viewBox="0 0 240 130" className="h-full w-full rounded-lg bg-[#0f1114]">
      {[40, 100, 160, 210].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={34} x2={x - 14} y2={86} stroke="#9d9bff" strokeWidth={1} className="flow" />
          <line x1={x} y1={34} x2={x + 14} y2={86} stroke={i === 2 ? '#f2a654' : '#9d9bff'} strokeWidth={1} className="flow" />
          <rect x={x - 22} y={22} width={44} height={22} rx={6} fill="#1e2228" stroke="#39404b" />
          <rect x={x - 22} y={80} width={14} height={14} rx={4} fill="#9d9bff" />
          <rect x={x + 8} y={80} width={14} height={14} rx={4} fill={i === 2 ? '#f2a654' : '#9d9bff'} />
        </g>
      ))}
      <rect x={14} y={108} width={212} height={10} rx={5} fill="#1e2228" />
    </svg>
  )
}

const directions = [
  {
    id: 'A',
    name: 'Board',
    to: '/board',
    cta: 'Open the app',
    idea: 'Work first. Goals break into cards that agents and people move across lanes.',
    bestFor: 'Managers who already think in tickets and want to see every piece of work.',
    risk: 'Shows more than an executive needs. The Today page has to do the summarising.',
    thumb: <ThumbBoard />,
  },
  {
    id: 'B',
    name: 'Briefing',
    to: '/directions/briefing',
    cta: 'Open the mock',
    idea: 'Conversation first. You talk to the company and it answers with decisions, numbers and work.',
    bestFor: 'Owners and executives who want ten minutes a day and nothing to learn.',
    risk: 'Hard to see everything at once. Power users will ask for the board back.',
    thumb: <ThumbBriefing />,
  },
  {
    id: 'C',
    name: 'Floor',
    to: '/directions/floor',
    cta: 'Open the mock',
    idea: 'A live map. People, goals, agents and data on one canvas, with work flowing between them.',
    bestFor: 'Operations rooms, demos and the moment a buyer first understands the product.',
    risk: 'Beautiful at twenty agents, crowded at two hundred. Needs zooming and grouping.',
    thumb: <ThumbFloor />,
  },
]

export function Directions() {
  return (
    <>
      <PageHeader
        title="UI directions"
        lead="Three ways the same product could feel, on the same company and the same data. The app you are in is direction A."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {directions.map((d) => (
          <Link key={d.id} to={d.to} className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-pop">
            <div className="h-[170px] border-b border-line bg-bg">{d.thumb}</div>
            <div className="flex flex-1 flex-col p-5">
              <div className="eyebrow">Direction {d.id}</div>
              <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.015em]">{d.name}</h2>
              <p className="mt-1.5 text-[14px] text-ink-2">{d.idea}</p>
              <dl className="mt-4 flex flex-col gap-2.5 text-[13px]">
                <div>
                  <dt className="font-semibold text-ok">Best for</dt>
                  <dd className="text-ink-2">{d.bestFor}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-human">Watch out</dt>
                  <dd className="text-ink-2">{d.risk}</dd>
                </div>
              </dl>
              <span className="btn mt-5 self-start group-hover:bg-surface-2">
                {d.cta} <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="card-flat mt-6 p-5">
        <h2 className="h-section">A recommendation to argue with</h2>
        <p className="mt-1.5 max-w-3xl text-[14px] text-ink-2">
          Ship A as the working surface and make B its front door: the Today page becomes the briefing, with the board one click behind it. Keep C as a
          view inside Activity for the moments when people ask “what is everything doing right now”. The three are layers of one product more than
          rivals.
        </p>
      </div>
    </>
  )
}
