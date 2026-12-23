import { Link } from '../lib/nav'
import { ArrowRight } from 'lucide-react'
import { PageHeader, cx } from '../components/ui'

// Three ways the same product could feel. Direction A is the app around this
// page. B and C are single-screen mocks on the same data, so they can be
// compared honestly.

function ThumbBoard() {
  return (
    <div className="grid h-full grid-cols-5 gap-2 bg-bg p-4">
      {[3, 4, 2, 2, 4].map((n, i) => (
        <div key={i} className={cx('flex flex-col gap-1.5 rounded-xl p-1.5', i === 3 ? 'bg-human-soft' : 'bg-surface')}>
          {Array.from({ length: n }).map((_, j) => (
            <div key={j} className="h-6 rounded-lg bg-bg" />
          ))}
        </div>
      ))}
    </div>
  )
}

function ThumbBriefing() {
  return (
    <div className="relative h-full overflow-hidden bg-agent-soft">
      <div className="relative mx-auto flex h-full max-w-[230px] flex-col justify-end gap-2 p-4">
        <div className="h-10 w-[85%] rounded-2xl rounded-bl-md bg-bg" />
        <div className="h-14 w-[85%] rounded-2xl bg-human-soft" />
        <div className="ml-auto h-7 w-[55%] rounded-2xl rounded-br-md bg-ink" />
        <div className="mt-1 h-8 rounded-full bg-bg" />
      </div>
    </div>
  )
}

function ThumbFloor() {
  return (
    <svg viewBox="0 0 240 130" preserveAspectRatio="xMidYMid slice" className="h-full w-full bg-bg">
      {[40, 100, 160, 210].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={34} x2={x - 14} y2={86} stroke="var(--surface-3)" strokeWidth={1.4} />
          <line x1={x} y1={34} x2={x + 14} y2={86} stroke={i === 2 ? 'var(--human-bright)' : 'var(--surface-3)'} strokeWidth={1.4} />
          <rect x={x - 22} y={22} width={44} height={22} rx={9} fill="var(--surface)" />
          <rect x={x - 22} y={80} width={14} height={14} rx={5} fill={`var(--band-${i + 1})`} />
          <rect x={x + 8} y={80} width={14} height={14} rx={5} fill={i === 2 ? 'var(--human-bright)' : `var(--band-${i + 2})`} />
        </g>
      ))}
      <rect x={14} y={108} width={212} height={10} rx={5} fill="var(--surface)" />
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
        eyebrow="Design study"
        title={
          <>
            Three ways this <em>could feel</em>
          </>
        }
        lead="The same company and the same data, seen three ways. The app you are in is direction A."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {directions.map((d) => (
          <Link key={d.id} to={d.to} dir="forward" className="card press lift group flex flex-col overflow-hidden">
            <div className="m-2 mb-0 h-[190px] overflow-hidden rounded-[22px]">{d.thumb}</div>
            <div className="flex flex-1 flex-col p-6">
              <div className="eyebrow">Direction {d.id}</div>
              <h2 className="mt-1 text-[24px] leading-none font-semibold tracking-[-0.02em]">{d.name}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{d.idea}</p>
              <dl className="mt-5 mb-6 flex flex-col gap-3 text-[14px] leading-snug">
                <div>
                  <dt className="font-semibold text-ok">Best for</dt>
                  <dd className="text-ink-2">{d.bestFor}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-human">Watch out</dt>
                  <dd className="text-ink-2">{d.risk}</dd>
                </div>
              </dl>
              <span className="btn btn-primary mt-auto self-start">
                {d.cta} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="card-flat mt-6 p-6">
        <h2 className="h-section">A recommendation to argue with</h2>
        <p className="mt-2.5 max-w-3xl text-[15.5px] leading-relaxed text-ink-2">
          Ship A as the working surface and make B its front door: the Today page becomes the briefing, with the board one tap behind it. Keep C as a view inside Activity for the moments when
          people ask “what is everything doing right now”. The three are layers of one product more than rivals.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/" className="btn btn-sm">
            Today
          </Link>
          <Link to="/board" className="btn btn-sm">
            Board
          </Link>
          <Link to="/activity" className="btn btn-sm">
            Activity
          </Link>
        </div>
      </div>
    </>
  )
}
