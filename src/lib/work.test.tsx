import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { App } from '../App'
import * as seed from '../data/mock'
import { StoreProvider, useStore } from './store'
import { checkMove, holdOn, lanesOpenTo, repairWork } from './work'

afterEach(cleanup)

type StoreApi = ReturnType<typeof useStore>

/** Renders the app at an address and hands back the live store, so a test can call it the way an API client would. */
function mount(path: string, initial?: Parameters<typeof StoreProvider>[0]['initial']) {
  const ref: { current: StoreApi | null } = { current: null }
  function Probe() {
    ref.current = useStore()
    return null
  }
  render(
    <StoreProvider initial={initial}>
      <Probe />
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StoreProvider>,
  )
  return () => ref.current!
}

const item = (store: StoreApi, key: string) => store.work.find((w) => w.key === key)!
const inInbox = (store: StoreApi, key: string) => store.work.some((w) => w.key === key && w.status === 'needs-human' && !w.decisionId && w.ask)

describe('the rule itself', () => {
  const work = (key: string) => seed.work.find((w) => w.key === key)!

  it('knows what a piece of work is waiting on', () => {
    expect(holdOn(work('FIN-131'), seed.decisions)?.kind).toBe('decision')
    expect(holdOn(work('FIN-132'), seed.decisions)?.kind).toBe('question')
    expect(holdOn(work('FIN-127'), seed.decisions)).toBeNull()
  })

  it('refuses every lane for waiting work and offers none', () => {
    for (const to of ['queued', 'working', 'peer-check', 'done'] as const) {
      expect(checkMove(work('FIN-131'), to, seed.decisions)).toMatchObject({ ok: false, reason: 'open-decision' })
      expect(checkMove(work('FIN-132'), to, seed.decisions)).toMatchObject({ ok: false, reason: 'open-question' })
    }
    expect(lanesOpenTo(work('FIN-131'), seed.decisions)).toEqual([])
    expect(lanesOpenTo(work('FIN-132'), seed.decisions)).toEqual([])
  })

  it('leaves free work free, except that nobody is put in front of a person by hand', () => {
    expect(checkMove(work('FIN-127'), 'done', seed.decisions)).toEqual({ ok: true, changed: true })
    expect(checkMove(work('FIN-127'), work('FIN-127').status, seed.decisions)).toEqual({ ok: true, changed: false })
    expect(checkMove(work('FIN-127'), 'needs-human', seed.decisions)).toMatchObject({ ok: false, reason: 'person-lane' })
    expect(lanesOpenTo(work('FIN-127'), seed.decisions)).not.toContain('needs-human')
  })

  it('every seeded card in the person lane is waiting on something', () => {
    for (const w of seed.work.filter((x) => x.status === 'needs-human')) expect(holdOn(w, seed.decisions), w.key).not.toBeNull()
  })

  // What the earlier build could leave behind: it changed the lane and nothing else.
  const movedByOldBuild = seed.work.map((w) =>
    w.key === 'FIN-131' || w.key === 'FIN-132' ? { ...w, status: 'done' as const } : w.key === 'FIN-127' ? { ...w, status: 'needs-human' as const } : w,
  )

  it('repairs state saved by a build that let waiting work be moved', () => {
    const fixed = repairWork(movedByOldBuild, seed.decisions)
    const at = (key: string) => fixed.find((w) => w.key === key)!
    expect(at('FIN-131').status).toBe('needs-human')
    expect(at('FIN-132').status).toBe('needs-human')
    expect(at('FIN-132').ask).toBe(work('FIN-132').ask)
    expect(at('FIN-127').status).toBe('working')
  })

  it('a question still on the work counts as open, whatever lane it shows', () => {
    const stale = movedByOldBuild.find((w) => w.key === 'FIN-132')!
    expect(holdOn(stale, seed.decisions)?.kind).toBe('question')
    expect(checkMove(stale, 'working', seed.decisions)).toMatchObject({ ok: false, reason: 'open-question' })
  })

  it('a host that hands back such a snapshot gets the question back in the inbox', () => {
    const store = mount('/inbox', { work: movedByOldBuild, decisions: seed.decisions })
    expect(inInbox(store(), 'FIN-132')).toBe(true)
    expect(item(store(), 'FIN-131').status).toBe('needs-human')
    expect(screen.getByText('Answer · 3')).toBeTruthy()
    act(() => store().answerAsk('FIN-132', 'Yes, open the bridge'))
    expect(item(store(), 'FIN-132')).toMatchObject({ status: 'working', ask: undefined })
  })
})

describe('the store enforces it, whoever calls', () => {
  it('an unanswered question cannot be moved to Done and stays in the inbox', () => {
    const store = mount('/board')
    let result!: ReturnType<StoreApi['moveWork']>
    act(() => {
      result = store().moveWork('FIN-132', 'done')
    })
    expect(result).toMatchObject({ ok: false, reason: 'open-question' })
    expect(item(store(), 'FIN-132').status).toBe('needs-human')
    expect(inInbox(store(), 'FIN-132')).toBe(true)
  })

  it('work with an open decision cannot be moved to Done', () => {
    const store = mount('/board')
    let result!: ReturnType<StoreApi['moveWork']>
    act(() => {
      result = store().moveWork('FIN-131', 'done')
    })
    expect(result).toMatchObject({ ok: false, reason: 'open-decision' })
    expect(item(store(), 'FIN-131').status).toBe('needs-human')
    expect(store().decisions.find((d) => d.id === 'dec-1')!.status).toBe('open')
  })

  it('work that waits on nobody moves as before', () => {
    const store = mount('/board')
    let result!: ReturnType<StoreApi['moveWork']>
    act(() => {
      result = store().moveWork('FIN-127', 'done')
    })
    expect(result).toEqual({ ok: true, changed: true })
    expect(item(store(), 'FIN-127').status).toBe('done')
  })

  it('answering or deciding is what frees the work', () => {
    const store = mount('/board')
    act(() => store().answerAsk('FIN-132', 'Yes, declare it'))
    act(() => store().resolveDecision('dec-1', 'approved', 'Approve the 60-day plan'))
    expect(item(store(), 'FIN-132').status).toBe('working')
    expect(item(store(), 'FIN-131').status).toBe('working')
    act(() => {
      expect(store().moveWork('FIN-132', 'done').ok).toBe(true)
      expect(store().moveWork('FIN-131', 'peer-check').ok).toBe(true)
    })
    expect(item(store(), 'FIN-132').status).toBe('done')
    expect(item(store(), 'FIN-131').status).toBe('peer-check')
  })

  it('answering is not a side door past an open decision', () => {
    const store = mount('/board')
    act(() => store().answerAsk('FIN-131', 'Just do it'))
    expect(item(store(), 'FIN-131').status).toBe('needs-human')
  })

  it('a settled decision cannot be settled again', () => {
    const store = mount('/board')
    act(() => store().resolveDecision('dec-1', 'declined', 'Decline'))
    act(() => store().resolveDecision('dec-1', 'approved', 'Approve the 60-day plan'))
    expect(store().decisions.find((d) => d.id === 'dec-1')!.status).toBe('declined')
    expect(item(store(), 'FIN-131').status).toBe('queued')
  })
})

describe('the screens say what happened', () => {
  const lane = (name: string) => screen.getByRole('region', { name })
  const drop = (key: string, onto: string) => fireEvent.drop(lane(onto), { dataTransfer: { getData: () => key } })

  it('dropping a waiting question on Done moves nothing, says why, and opens the way to answer', () => {
    mount('/board')
    drop('FIN-132', 'Done')
    expect(within(lane('Needs a person')).getByText('FIN-132')).toBeTruthy()
    expect(within(lane('Done')).queryByText('FIN-132')).toBeNull()
    expect(screen.queryByText(/FIN-132 moved to/)).toBeNull()
    expect(screen.getByText('FIN-132 stays put until its question is answered')).toBeTruthy()
    const drawer = screen.getByRole('dialog', { name: /FIN-132/ })
    expect(within(drawer).getByText('Waiting for an answer')).toBeTruthy()
  })

  it('dropping work with an open decision on Done moves nothing and points at the decision', () => {
    mount('/board')
    drop('FIN-131', 'Done')
    expect(within(lane('Needs a person')).getByText('FIN-131')).toBeTruthy()
    expect(screen.getByText('FIN-131 stays put until its decision is settled')).toBeTruthy()
    const drawer = screen.getByRole('dialog', { name: /FIN-131/ })
    expect(within(drawer).getByRole('button', { name: /Open the decision/ })).toBeTruthy()
  })

  it('dropping free work on Done moves it and says so', () => {
    mount('/board')
    drop('FIN-127', 'Done')
    expect(within(lane('Done')).getByText('FIN-127')).toBeTruthy()
    expect(screen.getByText('FIN-127 moved to Done')).toBeTruthy()
  })

  it('free work cannot be dropped in front of a person', () => {
    mount('/board')
    drop('FIN-127', 'Needs a person')
    expect(within(lane('Needs a person')).queryByText('FIN-127')).toBeNull()
    expect(screen.getByText(/Only a rule or an agent’s question/)).toBeTruthy()
  })

  it('the work sheet offers no lane picker while work waits, and no person lane otherwise', () => {
    const store = mount('/board')
    act(() => store().openWork('FIN-132'))
    expect(screen.queryByRole('group', { name: 'Move to a lane' })).toBeNull()
    expect(screen.getByText('It moves on when the question is answered.')).toBeTruthy()
    act(() => store().openWork('FIN-127'))
    const picker = screen.getByRole('group', { name: 'Move to a lane' })
    expect(within(picker).queryByRole('button', { name: 'Needs a person' })).toBeNull()
    fireEvent.click(within(picker).getByRole('button', { name: 'Done' }))
    expect(item(store(), 'FIN-127').status).toBe('done')
  })
})
