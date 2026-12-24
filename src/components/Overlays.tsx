import { RouteCommit } from '../lib/nav'
import { NewGoal } from './NewGoal'
import { Toasts } from './Shell'
import { WorkDrawer } from './WorkDrawer'

/** Everything that floats above a screen, mounted once so any screen can call on it. */
export function Overlays() {
  return (
    <>
      <RouteCommit />
      <WorkDrawer />
      <NewGoal />
      <Toasts />
    </>
  )
}
