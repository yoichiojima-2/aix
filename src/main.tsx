import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, MemoryRouter } from 'react-router-dom'
import { App } from './App'
import { StoreProvider, type Snapshot } from './lib/store'
import './index.css'
import { applyLook, readLook } from './lib/look'

// Dress the page before the first paint, so a chosen look never flashes in.
applyLook(readLook())

// HashRouter keeps deep links working on any static host without rewrite rules.
// Set VITE_ROUTER=memory when the app is embedded in a frame that does not allow
// path-style hashes.
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : HashRouter

// Optional host hook. A page that embeds the prototype and reloads it on update can
// ask for the current state before the reload and hand it back afterwards.
interface HostReload {
  ready?: (start: (saved: unknown) => void) => void
  snapshot?: (read: () => unknown) => void
  data?: unknown
}
const host = (window as unknown as { claude?: { hot?: HostReload } }).claude?.hot

let latest: Snapshot | undefined
const remember = (snapshot: Snapshot) => {
  latest = snapshot
}
host?.snapshot?.(() => latest ?? {})

const start = (saved: unknown) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <StoreProvider initial={saved && typeof saved === 'object' ? (saved as Partial<Snapshot>) : undefined} onChange={remember}>
        <Router>
          <App />
        </Router>
      </StoreProvider>
    </StrictMode>,
  )
}

if (host?.ready) host.ready(start)
else start(host?.data)
