// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react-dom/test-utils'
import { createRoot } from 'react-dom/client'
import App from '../App.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

function renderApp() {
  const container = document.createElement('div')
  document.body.appendChild(container)
  act(() => {
    createRoot(container).render(<App />)
  })
  return container
}

function clickButton(label) {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes(label))
  if (!btn) throw new Error(`button not found: ${label}`)
  act(() => {
    btn.click()
  })
  return btn
}

describe('App smoke flow', () => {
  it('renders the menu', () => {
    renderApp()
    expect(document.body.textContent).toContain('Host a Room')
    expect(document.body.textContent).toContain('Room code')
  })

  it('opens the host lobby and runs the solo flow past useReducer', () => {
    renderApp()
    clickButton('Host a Room')
    expect(document.body.textContent).toContain('Host Lobby')
    expect(document.body.textContent).toContain('Quick Solo Test')

    clickButton('Add Mock Bots')
    expect(document.body.textContent).toContain('PyBoi')

    clickButton('Start 5-Round Qualifier')
    expect(document.body.textContent).toMatch(/Get ready|Round 1\/5/)
  })
})
