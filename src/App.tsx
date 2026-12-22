import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import { Overlays } from './components/Overlays'
import { Today } from './pages/Today'
import { Inbox } from './pages/Inbox'
import { GoalDetail, Goals } from './pages/Goals'
import { Board } from './pages/Board'
import { AgentDetail, Agents } from './pages/Agents'
import { Person } from './pages/Person'
import { Data } from './pages/Data'
import { DatasetDetail } from './pages/Dataset'
import { Guardrails } from './pages/Guardrails'
import { ActivityPage } from './pages/ActivityPage'
import { Improve } from './pages/Improve'
import { ImproveDetail } from './pages/ImproveDetail'
import { ConnectionDetail, Connections } from './pages/Connections'
import { OutputPage } from './pages/Output'
import { Settings } from './pages/Settings'
import { Directions } from './directions/Directions'
import { Briefing } from './directions/Briefing'
import { Floor } from './directions/Floor'

/** One address for every kind of screen. The tests render each of these. */
export const routes = [
  '/',
  '/inbox',
  '/inbox/dec-1',
  '/inbox/SAL-63',
  '/inbox/n-budget',
  '/goals',
  '/goals/g-dso',
  '/board',
  '/agents',
  '/agents/ledger',
  '/people/aya',
  '/data',
  '/data/d-invoices',
  '/guardrails',
  '/activity',
  '/improve',
  '/improve/214',
  '/connections',
  '/connections/slack',
  '/outputs/o1',
  '/outputs/w-PLT-19',
  '/settings',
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
    <>
      <Routes>
        {/* The two alternative directions bring their own chrome, so they sit outside the shell. */}
        <Route path="/directions/briefing" element={<Briefing />} />
        <Route path="/directions/floor" element={<Floor />} />
        <Route element={<InShell />}>
          <Route path="/" element={<Today />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/inbox/:id" element={<Inbox />} />
          <Route path="/decisions" element={<Navigate to="/inbox" replace />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/goals/:id" element={<GoalDetail />} />
          <Route path="/board" element={<Board />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/agents/:id" element={<AgentDetail />} />
          <Route path="/people/:id" element={<Person />} />
          <Route path="/data" element={<Data />} />
          <Route path="/data/:id" element={<DatasetDetail />} />
          <Route path="/guardrails" element={<Guardrails />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/improve" element={<Improve />} />
          <Route path="/improve/:pr" element={<ImproveDetail />} />
          <Route path="/connections" element={<Connections />} />
          <Route path="/connections/:id" element={<ConnectionDetail />} />
          <Route path="/outputs/:id" element={<OutputPage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/directions" element={<Directions />} />
          <Route path="*" element={<Today />} />
        </Route>
      </Routes>
      <Overlays />
    </>
  )
}
