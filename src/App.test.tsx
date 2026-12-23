import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { App, routes } from './App'
import { StoreProvider } from './lib/store'

const renderAt = (path: string) =>
  render(
    <StoreProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StoreProvider>,
  )

afterEach(cleanup)

describe('every screen renders on mock data', () => {
  for (const path of routes) {
    it(path, () => {
      const { container } = renderAt(path)
      expect(container.textContent?.length ?? 0).toBeGreaterThan(200)
    })
  }
})

describe('core flows', () => {
  it('a decision can be settled and leaves the open list', () => {
    renderAt('/inbox/dec-1')
    expect(screen.getByText('Decide · 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Confirm: Approve the 60-day plan/ }))
    expect(screen.getByText('Decide · 2')).toBeTruthy()
    expect(screen.getByText(/You approved this just now/)).toBeTruthy()
  })

  it('a question can be answered with one press and leaves the inbox', () => {
    renderAt('/inbox/SAL-63')
    expect(screen.getByText('Answer · 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tier B' }))
    expect(screen.getByText('Answer · 2')).toBeTruthy()
  })

  it('a notice can be acknowledged', () => {
    renderAt('/inbox/n-budget')
    expect(screen.getByText('Know · 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Got it/ }))
    expect(screen.getByText('Know · 2')).toBeTruthy()
  })

  it('the old addresses still land on the inbox', () => {
    renderAt('/decisions')
    expect(screen.getByRole('heading', { name: /Inbox/ })).toBeTruthy()
    cleanup()
    renderAt('/inbox?i=dec-2')
    expect(screen.getByRole('button', { name: /^Confirm:/ })).toBeTruthy()
  })

  it('a card on the board opens the work drawer', () => {
    renderAt('/board')
    fireEvent.click(screen.getByText('Reconcile the December bank statements'))
    expect(screen.getByRole('dialog', { name: /FIN-127/ })).toBeTruthy()
    expect(screen.getByText('Data it touched')).toBeTruthy()
  })

  it('pausing all agents shows the banner everywhere', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: /Pause all/ }))
    expect(screen.getByText(/All agents are paused. Work in flight is parked/)).toBeTruthy()
  })

  it('a goal written in plain words becomes a planned goal', async () => {
    renderAt('/goals')
    fireEvent.click(screen.getByRole('button', { name: /New goal/ }))
    fireEvent.change(screen.getByLabelText(/What should be true/), { target: { value: 'Cut late deliveries to customers by half' } })
    fireEvent.click(screen.getByRole('button', { name: /See the plan/ }))
    const start = await screen.findByRole('button', { name: /Start the goal/ }, { timeout: 3000 })
    fireEvent.click(start)
    expect(await screen.findByText('The team is planning')).toBeTruthy()
  })

  it('the look switcher changes colour, type and corners without leaving the screen', () => {
    renderAt('/goals')
    fireEvent.click(screen.getByRole('button', { name: 'Compare looks' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tide' }))
    fireEvent.click(screen.getByRole('button', { name: 'Inter' }))
    fireEvent.click(screen.getByRole('button', { name: 'Crisp' }))
    const root = document.documentElement.dataset
    expect([root.look, root.type, root.shape]).toEqual(['tide', 'inter', 'crisp'])
    expect(screen.getByRole('heading', { name: /What should be true/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Back to Dusk/ }))
    expect([root.look, root.type, root.shape]).toEqual(['dusk', 'figtree', 'round'])
  })
})
