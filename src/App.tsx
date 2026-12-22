import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import { Today } from './pages/Today'
import { Inbox } from './pages/Inbox'
import { GoalDetail, Goals } from './pages/Goals'
import { Board } from './pages/Board'
import { AgentDetail, Agents } from './pages/Agents'
import { Data } from './pages/Data'
import { Guardrails } from './pages/Guardrails'
import { ActivityPage } from './pages/ActivityPage'
import { Improve } from './pages/Improve'
import { Connections } from './pages/Connections'
import { Directions } from './directions/Directions'
import { Briefing } from './directions/Briefing'
import { Floor } from './directions/Floor'

export const routes = [
  '/',
  '/inbox',
  '/goals',
  '/goals/g-dso',
  '/board',
  '/agents',
  '/agents/ledger',
  '/data',
  '/guardrails',
  '/activity',
  '/improve',
  '/connections',
  '/directions',
  '/directions/briefing',
  '/directions/floor',
]

function InShell() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  )
}

export function App() {
  return (
    <Routes>
      {/* The two alternative directions bring their own chrome, so they sit outside the shell. */}
      <Route path="/directions/briefing" element={<Briefing />} />
      <Route path="/directions/floor" element={<Floor />} />
      <Route element={<InShell />}>
        <Route path="/" element={<Today />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/decisions" element={<Navigate to="/inbox" replace />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/goals/:id" element={<GoalDetail />} />
        <Route path="/board" element={<Board />} />
        <Route path="/agents" element={<Agents />} />
        <Route path="/agents/:id" element={<AgentDetail />} />
        <Route path="/data" element={<Data />} />
        <Route path="/guardrails" element={<Guardrails />} />
        <Route path="/activity" element={<ActivityPage />} />
        <Route path="/improve" element={<Improve />} />
        <Route path="/connections" element={<Connections />} />
        <Route path="/directions" element={<Directions />} />
        <Route path="*" element={<Today />} />
      </Route>
    </Routes>
  )
}
