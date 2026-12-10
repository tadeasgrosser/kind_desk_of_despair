import { describe, expect, it } from 'vitest'
import { computeStandings, evaluateClick, isInsideZones, timeoutResult } from '../game/scoring.js'

const zones = [{ x: 0.5, y: 0.5, w: 0.1, h: 0.1 }]

describe('isInsideZones', () => {
  it('accepts points inside and within tolerance', () => {
    expect(isInsideZones(0.55, 0.55, zones)).toBe(true)
    expect(isInsideZones(0.48, 0.52, zones)).toBe(true)
    expect(isInsideZones(0.2, 0.2, zones)).toBe(false)
  })
})

describe('evaluateClick', () => {
  it('records elapsed time on a correct click', () => {
    const r = evaluateClick({ x: 0.55, y: 0.55, zones, elapsedSec: 4.21, now: 0 })
    expect(r.correct).toBe(true)
    expect(r.finished).toBe(true)
    expect(r.timeSec).toBe(4.21)
  })

  it('adds accrued penalties to a correct click', () => {
    const r = evaluateClick({ x: 0.55, y: 0.55, zones, elapsedSec: 4.0, penaltySec: 3, misclicks: 1, now: 0 })
    expect(r.timeSec).toBe(7.0)
    expect(r.misclicks).toBe(1)
  })

  it('applies +3s penalty and 1.5s lockout on a miss', () => {
    const r = evaluateClick({ x: 0.1, y: 0.1, zones, elapsedSec: 2, now: 1000 })
    expect(r.correct).toBe(false)
    expect(r.finished).toBe(false)
    expect(r.penaltySec).toBe(3)
    expect(r.misclicks).toBe(1)
    expect(r.lockedUntil).toBe(2500)
  })

  it('caps the round when the misclick limit is hit', () => {
    const r = evaluateClick({ x: 0.1, y: 0.1, zones, elapsedSec: 5, penaltySec: 6, misclicks: 2, now: 0 })
    expect(r.finished).toBe(true)
    expect(r.reason).toBe('max-misclicks')
    expect(r.timeSec).toBe(24)
  })

  it('caps the round when penalty time exceeds the timer', () => {
    const r = evaluateClick({ x: 0.1, y: 0.1, zones, elapsedSec: 13, penaltySec: 0, misclicks: 0, now: 0 })
    expect(r.finished).toBe(true)
    expect(r.reason).toBe('penalty-cap')
    expect(r.timeSec).toBe(18)
  })

  it('assigns the timer cap on timeout', () => {
    const r = timeoutResult(3, 1)
    expect(r.finished).toBe(true)
    expect(r.timeSec).toBe(18)
    expect(r.reason).toBe('timeout')
  })
})

describe('computeStandings', () => {
  it('ranks by total time, tie-breaks on misclicks', () => {
    const players = [
      { id: 'a', name: 'Ana' },
      { id: 'b', name: 'Bo' },
      { id: 'c', name: 'Cy' },
    ]
    const results = {
      a: { 0: { timeSec: 5, misclicks: 2, correct: true }, 1: { timeSec: 5, misclicks: 0, correct: true } },
      b: { 0: { timeSec: 10, misclicks: 0, correct: true }, 1: { timeSec: 0, misclicks: 0, correct: true } },
      c: { 0: { timeSec: 10, misclicks: 1, correct: true }, 1: { timeSec: 0, misclicks: 0, correct: true } },
    }
    const rows = computeStandings(players, results, 2)
    expect(rows.map((r) => r.name)).toEqual(['Bo', 'Cy', 'Ana'])
    expect(rows.map((r) => r.seed)).toEqual([1, 2, 3])
  })

  it('treats a missing round as DNF cap time', () => {
    const players = [{ id: 'a', name: 'Ana' }]
    const rows = computeStandings(players, {}, 1)
    expect(rows[0].totalSec).toBeGreaterThan(15)
  })
})
