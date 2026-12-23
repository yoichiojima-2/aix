import { useEffect, useState } from 'react'
import { Check, Link2, RotateCcw, X } from 'lucide-react'
import { applyLook, colours, defaultLook, lookAddress, readLook, setLook, shapes, types, useLook } from '../lib/look'
import { useStore } from '../lib/store'
import { cx } from './ui'

// A design-study tool, not part of the product: it floats above every screen so
// the same screen can be seen in each variation. It is drawn in ink so it reads
// as a tool lying on top of the design, whatever the design is at the moment.

function Swatch({ bands, size = 18 }: { bands: readonly string[]; size?: number }) {
  return (
    <span
      className="keep-round inline-block shrink-0 rounded-full"
      style={{ width: size, height: size, background: `linear-gradient(to top, ${bands[0]} 0 34%, ${bands[1]} 34% 67%, ${bands[2]} 67% 100%)` }}
    />
  )
}

function Row<T extends string>({ label, value, options, onPick }: { label: string; value: string; options: readonly { id: T; name: string; note: string; bands?: readonly string[] }[]; onPick: (id: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <div className="mb-1.5 text-[12px] font-semibold opacity-60">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = o.id === value
          return (
            <button
              key={o.id}
              title={o.note}
              aria-pressed={on}
              onClick={() => onPick(o.id)}
              className={cx(
                'keep-round inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors',
                on ? 'bg-bg text-ink' : 'bg-bg/10 text-bg hover:bg-bg/20',
              )}
            >
              {o.bands && <Swatch bands={o.bands} size={16} />}
              {o.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function LookBar() {
  const look = useLook()
  const s = useStore()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  // Outside the entry file (tests, an embedding page) nothing has dressed the page yet.
  useEffect(() => {
    if (!document.documentElement.dataset.look) applyLook(readLook())
  }, [])

  const colour = colours.find((c) => c.id === look.colour) ?? colours[0]
  const isDefault = look.colour === defaultLook.colour && look.type === defaultLook.type && look.shape === defaultLook.shape
  const place = { bottom: 'calc(max(0.75rem, env(safe-area-inset-bottom)) + 76px)' }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Compare looks"
        title="Compare looks"
        className="keep-round fixed right-3 z-40 inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-ink pr-3.5 pl-2.5 text-[13px] font-semibold text-bg transition-transform active:scale-95 lg:right-5 lg:!bottom-5"
        style={place}
      >
        <Swatch bands={colour.bands} />
        Look
      </button>
    )
  }

  return (
    <div
      role="region"
      aria-label="Compare looks"
      className="fixed right-3 left-3 z-40 rounded-[24px] bg-ink p-4 text-bg lg:right-5 lg:!bottom-5 lg:left-auto lg:w-[392px]"
      style={{ ...place, borderRadius: 24 }}
    >
      <div className="mb-3 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold">Compare looks</div>
          <div className="truncate text-[12.5px] opacity-60">{colour.note}</div>
        </div>
        <button
          className="keep-round inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-bg/10 hover:bg-bg/20"
          onClick={() => setOpen(false)}
          aria-label="Close the look switcher"
        >
          <X size={17} />
        </button>
      </div>
      <div className="flex flex-col gap-3">
        <Row label="Colour" value={look.colour} options={colours} onPick={(id) => setLook({ colour: id })} />
        <Row label="Type" value={look.type} options={types} onPick={(id) => setLook({ type: id })} />
        <Row label="Corners" value={look.shape} options={shapes} onPick={(id) => setLook({ shape: id })} />
        <Row
          label="Mode"
          value={s.theme}
          options={[
            { id: 'light', name: 'Light', note: 'Light ground' },
            { id: 'dark', name: 'Dark', note: 'Dark ground' },
          ]}
          onPick={(id) => id !== s.theme && s.toggleTheme()}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <button
          className="keep-round inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-bg/10 px-3 text-[13px] font-semibold hover:bg-bg/20"
          onClick={() => {
            const done = () => {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1600)
            }
            // Where the clipboard is closed to the page, the address bar still shows nothing of the look, so say so by not claiming a copy.
            navigator.clipboard?.writeText?.(lookAddress(look)).then(done, () => {})
          }}
        >
          {copied ? <Check size={14} /> : <Link2 size={14} />} {copied ? 'Copied' : 'Copy a link to this look'}
        </button>
        {!isDefault && (
          <button className="keep-round inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold opacity-80 hover:bg-bg/10" onClick={() => setLook(defaultLook)}>
            <RotateCcw size={13} /> Back to Dusk
          </button>
        )}
      </div>
    </div>
  )
}
