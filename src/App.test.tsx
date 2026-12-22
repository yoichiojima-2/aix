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
    renderAt('/decisions?d=dec-1')
    expect(screen.getByText('Open · 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Confirm: Approve the 60-day plan/ }))
    expect(screen.getByText('Open · 2')).toBeTruthy()
    expect(screen.getByText(/You approved this just now/)).toBeTruthy()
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
})
