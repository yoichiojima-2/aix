// The look switcher: variations of the visual language to compare on real
// screens. A look is three independent choices (colour, type, corners). Each is
// an attribute on <html> that src/index.css answers to, so switching costs one
// attribute change and nothing is drawn again by hand.
//
// A look can also be named in the address, before the #, so one can be shared:
//   ?look=tide&type=inter&shape=crisp

import { useSyncExternalStore } from 'react'

export interface Look {
  colour: string
  type: string
  shape: string
}

export const colours = [
  { id: 'dusk', name: 'Dusk', note: 'Lilac to pale gold, on porcelain', bands: ['#b3a6d9', '#edbbae', '#efe0b6'] },
  { id: 'deep', name: 'Dusk, deeper', note: 'The same rise with more colour in it', bands: ['#9f8fd6', '#ee9f93', '#f0d78f'] },
  { id: 'tide', name: 'Tide', note: 'Cool: blue through sea green to sand', bands: ['#97b4dc', '#a9dcc6', '#eadfa6'] },
  { id: 'ember', name: 'Ember', note: 'Warm: plum rose through coral to butter', bands: ['#c998b6', '#f0ad92', '#f2dc9c'] },
  { id: 'moss', name: 'Moss', note: 'Sage through leaf green to straw', bands: ['#93b59a', '#cbdaa2', '#efd9ad'] },
  { id: 'stone', name: 'Stone', note: 'Nearly without colour: graphite to sand', bands: ['#a3a2a8', '#cbc5c0', '#e7dccb'] },
] as const

export const types = [
  { id: 'figtree', name: 'Figtree', note: 'Friendly and geometric, thin Outfit figures' },
  { id: 'inter', name: 'Inter', note: 'Neutral and exact, the workhorse' },
  { id: 'manrope', name: 'Manrope', note: 'Modern, a little more character' },
  { id: 'editorial', name: 'Editorial', note: 'DM Sans, with soft serif figures' },
] as const

export const shapes = [
  { id: 'round', name: 'Round', note: 'Large corners and pills' },
  { id: 'soft', name: 'Soft', note: 'Medium corners, pills kept' },
  { id: 'crisp', name: 'Crisp', note: 'Small corners, squared controls' },
] as const

export const defaultLook: Look = { colour: 'dusk', type: 'figtree', shape: 'round' }

const KEY = 'aix-look'
const known = (list: readonly { id: string }[], id: unknown, fallback: string) => (typeof id === 'string' && list.some((x) => x.id === id) ? id : fallback)
const clean = (l: Partial<Look>): Look => ({
  colour: known(colours, l.colour, defaultLook.colour),
  type: known(types, l.type, defaultLook.type),
  shape: known(shapes, l.shape, defaultLook.shape),
})

/** The address wins, then what was chosen last time, then Dusk. */
export function readLook(): Look {
  let saved: Partial<Look> = {}
  try {
    saved = JSON.parse(window.localStorage?.getItem(KEY) ?? '{}') as Partial<Look>
  } catch {
    // Storage can be unavailable or hold something else. The default look still applies.
  }
  let q: URLSearchParams | null = null
  try {
    q = new URLSearchParams(window.location.search)
  } catch {
    q = null
  }
  return clean({ colour: q?.get('look') ?? saved.colour, type: q?.get('type') ?? saved.type, shape: q?.get('shape') ?? saved.shape })
}

let current: Look = defaultLook
const listeners = new Set<() => void>()

export function applyLook(l: Look) {
  current = clean(l)
  const root = document.documentElement
  root.dataset.look = current.colour
  root.dataset.type = current.type
  root.dataset.shape = current.shape
  listeners.forEach((f) => f())
}

export function setLook(patch: Partial<Look>) {
  applyLook({ ...current, ...patch })
  try {
    window.localStorage?.setItem(KEY, JSON.stringify(current))
  } catch {
    // Not saved. The look still applies until the page is closed.
  }
}

export const useLook = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => current,
  )

/** The address that opens the app in a given look, on the screen that is open now. */
export const lookAddress = (l: Look) => {
  const q = new URLSearchParams({ look: l.colour, type: l.type, shape: l.shape })
  return `${window.location.origin}${window.location.pathname}?${q.toString()}${window.location.hash}`
}
